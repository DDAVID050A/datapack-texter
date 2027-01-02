/**
 * datapackTexter.openJsonInER: a JSON file of a data pack that one of the editors edits is shown by that editor, where
 * its text would be. The editors are a custom editor of VS Code for it, so that their tab is as that of a text: one that
 * was only looked at, with its name in italics, gives way to the next. VS Code lets an extension not choose the editor
 * by a setting, so the text is opened first and then shown anew.
 */
import * as jsonc from 'jsonc-parser';
import * as vscode from 'vscode';
import { JSON_VIEW } from './editorTabs.ts';
import { editorOf } from './erLinks.ts';

const SETTING = 'datapackTexter.openJsonInER', KEPT = 'jsonPending';
const isOn = () => vscode.workspace.getConfiguration().get<boolean>(SETTING) === true;

/** What was changed and not saved when VS Code was closed, with the text of the file it was changed from. */
export interface Kept { pending?: unknown; base?: string }
/** Shows a file in a tab that is there already; `pending` tells its unsaved changes as `open` takes them. */
export interface Host { open(uri: vscode.Uri, panel: vscode.WebviewPanel, kept: Kept): Promise<void> | void; pending(message: Record<string, unknown>): unknown }
/** The editors, by the command that opens a file in them. */
export const jsonHosts = new Map<string, Host>();

/** Files whose text was asked for in an editor: that is what is to be seen, until its tab is closed. */
const asText = new Set<string>();
/** Shows a file as text, also while the editors take the place of it. */
export function showText(uri: vscode.Uri, options: vscode.TextDocumentShowOptions): Thenable<vscode.TextEditor> {
  if (isOn()) asText.add(uri.toString());
  return vscode.window.showTextDocument(uri, options);
}

const textOf = (tab: vscode.Tab) => (tab.input instanceof vscode.TabInputText ? tab.input.uri : undefined);
const allTabs = () => vscode.window.tabGroups.all.flatMap((g) => g.tabs);

function registerView(ctx: vscode.ExtensionContext) {
  const all = () => ctx.workspaceState.get<Record<string, Kept>>(KEPT, {});
  const keep = (key: string, kept?: Kept) => { const { [key]: was, ...rest } = all(); if (was || kept) void ctx.workspaceState.update(KEPT, kept ? { ...rest, [key]: kept } : rest); };
  ctx.subscriptions.push(vscode.window.registerCustomEditorProvider(JSON_VIEW, {
    openCustomDocument: (uri: vscode.Uri) => ({ uri, dispose() {} }),
    async resolveCustomEditor({ uri }: vscode.CustomDocument, panel: vscode.WebviewPanel) {
      const key = uri.toString(), target = editorOf(uri.path), host = target && jsonHosts.get(target.command);
      if (!host) throw new Error(uri.path);
      let dirty = false, late: ReturnType<typeof setTimeout> | undefined, base: string | undefined;
      panel.webview.onDidReceiveMessage(async (m: Record<string, unknown>) => {
        if (m?.type !== 'dirty') return;
        const first = !!m.dirty && !dirty;
        dirty = !!m.dirty;
        clearTimeout(late);
        if (!dirty) { base = undefined; keep(key); return; }
        late = setTimeout(() => keep(key, { pending: host.pending(m), base }), 400);
        // As with a text: what was changed does not give way to another file.
        if (first && panel.active) void vscode.commands.executeCommand('workbench.action.keepEditor');
        if (first) base ??= (await vscode.workspace.openTextDocument(uri)).getText();
      });
      // The editor itself asks whether to save then.
      panel.onDidDispose(() => { clearTimeout(late); keep(key); });
      const kept = all()[key];
      if (kept) { dirty = true; base = kept.base; }
      await host.open(uri, panel, kept ?? {});
    },
  }, { webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: false }));
}

export function registerReplaceJson(ctx: vscode.ExtensionContext) {
  registerView(ctx);
  const going = new Set<string>();
  async function replace(tab: vscode.Tab) {
    const uri = textOf(tab), key = uri?.toString() ?? '', target = uri && /^(file|vscode-remote)$/.test(uri.scheme) ? editorOf(uri.path) : undefined;
    if (!uri || !target || !tab.isActive || tab.isDirty || asText.has(key) || going.has(key)) return;
    const column = tab.group.viewColumn, now = () => allTabs().find((t) => t.group.viewColumn === column && textOf(t)?.toString() === key);
    let shown = false;
    going.add(key);
    try {
      const doc = await vscode.workspace.openTextDocument(uri), text = doc.getText(), errors: jsonc.ParseError[] = [];
      // What an editor cannot show, or would show over unsaved changes, stays text.
      if (doc.isDirty || (text.trim() ? (jsonc.parse(text, errors, { allowTrailingComma: true }), errors.length > 0) : !target.blank)) return;
      // Another tab may have taken its place meanwhile.
      const old = now();
      if (!old?.isActive) return;
      // In the place of a text that was only looked at, which is gone with that; one that is kept is closed.
      await vscode.commands.executeCommand('vscode.openWith', uri, JSON_VIEW, { viewColumn: column, preview: old.isPreview, preserveFocus: old.isPreview });
      shown = true;
      const left = now();
      if (left && !left.isActive && !left.isDirty) await vscode.window.tabGroups.close(left, true);
    } catch (e) {
      console.error(e);
    } finally {
      going.delete(key);
      // A double click opens it once more, to keep it.
      const again = shown ? now() : undefined;
      if (again?.isActive) void replace(again);
    }
  }
  const look = () => { if (isOn()) for (const g of vscode.window.tabGroups.all) if (g.activeTab) void replace(g.activeTab); };
  ctx.subscriptions.push(
    vscode.window.tabGroups.onDidChangeTabs((e) => {
      for (const t of e.closed) { const key = textOf(t)?.toString(); if (key && !allTabs().some((x) => textOf(x)?.toString() === key)) asText.delete(key); }
      if (isOn()) for (const t of [...e.opened, ...e.changed]) void replace(t);
    }),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration(SETTING)) look(); }),
  );
  // The file that made VS Code start the extension.
  look();
}
