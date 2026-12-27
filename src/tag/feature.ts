/** TagER, the tag editor, opened and saved as the other editors of Datapack EditER are. */
import * as vscode from 'vscode';
import { FormEditor } from '../forms/editor.ts';
import { onDidChangeLanguage, t } from '../lang.ts';
import type { Maximizer } from '../text/maximize.ts';
import type { ProjectIndex } from '../text/projectIndex.ts';
import { isTagFile, tags, tagSetting, VIEW_TYPE } from './editor.ts';
import { TagResources } from './resources.ts';

export function registerTags(ctx: vscode.ExtensionContext, shared: { maximizer: Maximizer; project: ProjectIndex }) {
  const resources = new TagResources(ctx.extensionPath);
  const editor = new FormEditor(ctx, shared.maximizer, shared.project, tags(resources));

  // A tab that was open when VS Code was closed comes back, with its unsaved changes.
  ctx.subscriptions.push(vscode.window.registerWebviewPanelSerializer(VIEW_TYPE, {
    async deserializeWebviewPanel(panel, state: unknown) {
      const kept = state as { uri?: unknown; pending?: unknown; base?: unknown } | undefined;
      try {
        if (typeof kept?.uri !== 'string') throw new Error('nothing kept');
        await editor.open(vscode.Uri.parse(kept.uri), { restored: panel, pending: kept.pending, base: typeof kept.base === 'string' ? kept.base : undefined });
      } catch (e) {
        console.error(e);
        panel.dispose();
      }
    },
  }));

  const lenses = new vscode.EventEmitter<void>();
  const watcher = vscode.workspace.createFileSystemWatcher('**/assets/**/*.{json,png}');
  ctx.subscriptions.push(
    lenses, watcher, { dispose: () => resources.forget() },
    watcher.onDidChange(() => resources.forget()), watcher.onDidCreate(() => resources.forget()), watcher.onDidDelete(() => resources.forget()),
    vscode.commands.registerCommand('datapackTexter.tags.edit', async (arg?: unknown) => {
      const uri = arg instanceof vscode.Uri ? arg : vscode.window.activeTextEditor?.document.uri;
      if (!uri || !isTagFile(uri.path)) {
        void vscode.window.showInformationMessage(t('tag.openFirst'));
        return;
      }
      await editor.open(uri);
    }),
    vscode.languages.registerCodeLensProvider([{ language: 'json' }, { language: 'jsonc' }], {
      onDidChangeCodeLenses: lenses.event,
      provideCodeLenses(doc) {
        if (!tagSetting('codeLens', true) || !isTagFile(doc.uri.path)) return [];
        return [new vscode.CodeLens(new vscode.Range(0, 0, 0, 0), { title: t('tag.lens'), command: 'datapackTexter.tags.edit', arguments: [doc.uri] })];
      },
    }),
    onDidChangeLanguage(() => { resources.forget(); editor.reloadAll(); lenses.fire(); }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('datapackTexter.tags.codeLens')) lenses.fire();
      if (e.affectsConfiguration('datapackTexter.minecraftFolder')) resources.forget();
      if (e.affectsConfiguration('datapackTexter.minecraftVersion')) void editor.versionsChanged();
    }),
    // A datapack may say another version now.
    vscode.workspace.onDidSaveTextDocument((d) => { if (d.uri.path.endsWith('/pack.mcmeta')) void editor.versionsChanged(); }),
  );
}
