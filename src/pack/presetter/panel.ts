/** Datapack PresettER: makes the folders of a data pack, by its pack.mcmeta. It only adds; what is there is never touched. */
import * as jsonc from 'jsonc-parser';
import * as vscode from 'vscode';
import { editorColumn } from '../../editorTabs.ts';
import { lockActiveGroup } from '../../groupLock.ts';
import { htmlLang, language, onDidChangeLanguage, textsFor } from '../../lang.ts';
import { attachTabIcon } from '../../tabIcons.ts';
import { maximizeDelay, type Maximizer } from '../../text/maximize.ts';
import { webviewHtml } from '../../webviewHtml.ts';
import { formatOf, type Version } from '../core.ts';
import { rangeOf, versionFor } from '../filter.ts';
import { isNamespace, presetsFor } from './core.ts';
import type { PackState, ToExtension, ToPage } from './protocol.ts';

const VIEW_TYPE = 'datapackTexter.packPresets', TITLE = 'PresettER';
const { joinPath } = vscode.Uri;

async function foldersIn(uri: vscode.Uri): Promise<string[]> {
  try { return (await vscode.workspace.fs.readDirectory(uri)).filter(([, type]) => type & vscode.FileType.Directory).map(([name]) => name).sort(); } catch { return []; }
}

function textsOfPage() {
  const own = textsFor('pack.'), tags = textsFor('tag.registry.');
  return { lang: own.lang, own: { ...own.own, ...tags.own }, english: { ...own.english, ...tags.english } };
}

export function registerPresetter(ctx: vscode.ExtensionContext, maximizer: Maximizer, versions: () => Promise<Version[]>) {
  const open = new Map<string, { panel: vscode.WebviewPanel; redraw(): void }>();

  async function stateOf(file: vscode.Uri): Promise<PackState> {
    const root = joinPath(file, '..'), known = await versions(), newest = formatOf(known[0], 'data')[0];
    let meta: unknown;
    try { meta = jsonc.parse(Buffer.from(await vscode.workspace.fs.readFile(file)).toString('utf8'), [], { allowTrailingComma: true }); } catch { /* It is as one without a version. */ }
    const range = rangeOf(meta) ?? [newest, newest], namespaces: PackState['namespaces'] = {};
    await Promise.all((await foldersIn(joinPath(root, 'data'))).filter(isNamespace).map(async (name) => {
      const at = joinPath(root, 'data', name);
      namespaces[name] = (await Promise.all(['', 'worldgen/', 'tags/', 'tags/worldgen/'].map(async (x) => (await foldersIn(joinPath(at, ...x.split('/').filter(Boolean)))).map((f) => x + f)))).flat();
    }));
    return { name: root.path.split('/').at(-1) || 'pack.mcmeta', file: file.scheme === 'file' ? file.fsPath : file.path, version: versionFor(known, 'data', range)?.[0] ?? known[0][0], presets: presetsFor(range), namespaces: Object.fromEntries(Object.entries(namespaces).sort(([a], [b]) => (a < b ? -1 : 1))) };
  }

  function show(panel: vscode.WebviewPanel, file: vscode.Uri) {
    const root = joinPath(file, '..'), key = file.toString();
    let ready = false, late: ReturnType<typeof setTimeout> | undefined;
    const post = (m: ToPage) => { if (ready) void panel.webview.postMessage(m); };
    const refresh = async (made?: string) => post({ type: 'state', state: await stateOf(file), made });
    const draw = () => { ready = false; panel.webview.html = webviewHtml(panel.webview, joinPath(ctx.extensionUri, 'dist'), 'presetter', {}, htmlLang(language())); };
    open.set(key, { panel, redraw: draw });
    attachTabIcon(panel, 'packPresets', () => file);
    // A folder that is deleted can be added again at once.
    const eye = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, '**')), soon = () => { clearTimeout(late); late = setTimeout(() => void refresh(), 200); };
    eye.onDidCreate(soon);
    eye.onDidDelete(soon);
    eye.onDidChange((uri) => { if (uri.path === file.path) soon(); });
    panel.onDidChangeViewState(() => { if (panel.visible) soon(); });
    panel.onDidDispose(() => { clearTimeout(late); eye.dispose(); if (open.get(key)?.panel === panel) open.delete(key); });
    panel.webview.onDidReceiveMessage(async (m: ToExtension) => {
      try {
        if (m.type === 'ready') { ready = true; post({ type: 'init', texts: textsOfPage(), uri: key, state: await stateOf(file) }); }
        if (m.type === 'reveal') await vscode.commands.executeCommand('revealInExplorer', file);
        if (m.type === 'namespace' && isNamespace(m.name)) { await vscode.workspace.fs.createDirectory(joinPath(root, 'data', m.name)); await refresh(m.name); }
        if (m.type === 'add' && isNamespace(m.namespace)) {
          // Those of this moment: the file may say another version by now.
          const { presets } = await stateOf(file);
          try { for (const p of presets) if (m.ids.includes(p.id)) for (const path of p.paths) await vscode.workspace.fs.createDirectory(joinPath(root, 'data', m.namespace, ...path.split('/'))); } finally { await refresh(); }
        }
      } catch (e) { post({ type: 'failed', why: e instanceof Error ? e.message : String(e) }); }
    });
    draw();
  }

  async function edit(file: vscode.Uri) {
    const there = open.get(file.toString());
    if (there) { there.panel.reveal(); return; }
    // Beside the other editors, in their window; else in a new maximized one.
    const shared = editorColumn();
    show(vscode.window.createWebviewPanel(VIEW_TYPE, TITLE, { viewColumn: shared ?? vscode.ViewColumn.Active, preserveFocus: false }, { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [joinPath(ctx.extensionUri, 'dist')] }), file);
    if (shared === undefined) {
      maximizer.windowOpening(maximizeDelay());
      await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow').then(undefined, () => undefined);
      await lockActiveGroup();
    }
    maximizer.maximize(TITLE);
  }

  ctx.subscriptions.push(
    vscode.window.registerWebviewPanelSerializer(VIEW_TYPE, {
      async deserializeWebviewPanel(panel, state: unknown) {
        const uri = (state as { uri?: unknown } | undefined)?.uri;
        if (typeof uri === 'string') show(panel, vscode.Uri.parse(uri)); else panel.dispose();
      },
    }),
    onDidChangeLanguage(() => { for (const p of open.values()) p.redraw(); }),
  );
  return edit;
}
