/** PerfER: a window of its own that reads the profiles of the game, and tells which function of the data packs takes how long. */
import { watch, type FSWatcher } from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { editorColumn } from '../editorTabs.ts';
import { lockActiveGroup } from '../groupLock.ts';
import { htmlLang, language, onDidChangeLanguage, t, textsFor } from '../lang.ts';
import { attachTabIcon } from '../tabIcons.ts';
import { schemaOf } from '../text/definitions.ts';
import { maximizeDelay, type Maximizer } from '../text/maximize.ts';
import { gameFolder } from '../text/sprites.ts';
import { webviewHtml } from '../webviewHtml.ts';
import { tipsOf, type Tip } from './advice.ts';
import { attribute, type Attribution, type Node } from './functions.ts';
import type { Opened, ToExtension, ToPage } from './protocol.ts';
import { above, isFunction, packsBeside, put, readReport, recentIn, type Pack } from './read.ts';

const VIEW_TYPE = 'datapackTexter.perf', TITLE = 'PerfER';
/** The functions of the data packs that are open. */
async function packsHere(): Promise<Pack> {
  const out: Pack = { files: [], tags: {} }, all = await vscode.workspace.findFiles('**/data/*/{function,functions,tags/function,tags/functions}/**/*.{mcfunction,json}', '**/{node_modules,.git}/**', 40000), open = new Map(vscode.workspace.textDocuments.map((d) => [d.uri.toString(), d]));
  const texts = await Promise.all(all.sort((a, b) => (a.path < b.path ? -1 : 1)).map(async (uri) => { const name = uri.path.slice(uri.path.lastIndexOf('/data/') + 1); if (!isFunction(name)) return undefined; try { return { name, file: uri.fsPath, text: open.get(uri.toString())?.getText() ?? Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8') }; } catch { return undefined; } }));
  for (const f of texts) if (f) put(out, f.name, f.file, f.text);
  return out;
}
/** Where profiles may be: in the folder of the game, and in that of a server around an open folder. */
const roots = () => [...new Set([gameFolder(), ...(vscode.workspace.workspaceFolders ?? []).filter((f) => f.uri.scheme === 'file').flatMap((f) => above(f.uri.fsPath))])];

export function registerPerf(ctx: vscode.ExtensionContext, { maximizer }: { maximizer: Maximizer }) {
  let panel: vscode.WebviewPanel | undefined, ready = false, asked: string | undefined, eyes: FSWatcher[] = [], late: ReturnType<typeof setTimeout> | undefined, codes = new Map<string, string>();
  const post = (m: ToPage) => { if (ready) void panel?.webview.postMessage(m); };
  const look = async (as: 'main' | 'other', file: string): Promise<Opened> => {
    const report = await readReport(file), time = (await fs.stat(file)).mtimeMs;
    if (!report) throw new Error(t('perf.notOne', path.basename(file)));
    const each = (p: Pack) => report.parts.map((x) => attribute(x.profile.roots, p.files, p.tags)), found = (all: Attribution[]) => Math.max(0, ...all.map((a) => a.found));
    let pack = await packsHere(), functions = each(pack);
    // Those that are open may be of another world: then those of the world itself are read.
    if (found(functions) < 0.8) { const own = await packsBeside(file), other = own.files.length ? each(own) : []; if (found(other) > found(functions)) { pack = own; functions = other; } }
    if (as === 'main') codes = new Map(pack.files.map((f) => [f.id, f.text]));
    const schema = schemaOf(ctx.extensionUri, report.version), tips: Record<string, Tip[]> = {};
    const walk = (n: Node) => { for (const c of n.costs) if (!(c.text in tips)) { const is = tipsOf(c.text, schema); if (is.length) tips[c.text] = is; } n.kids.forEach(walk); };
    for (const a of functions) a.roots.forEach(walk);
    return { file, name: report.name, time, report, functions, tips, files: pack.files.length };
  };
  const load = async (as: 'main' | 'other', file: string) => { post({ type: 'loading', as }); try { post({ type: 'opened', as, is: await look(as, file) }); } catch (e) { post({ type: 'failed', as, why: e instanceof Error ? e.message : String(e) }); } };
  const refresh = async () => post({ type: 'recent', recent: await recentIn(roots()) });
  /** A profile that the game writes now is in the list at once. */
  const eye = () => {
    for (const e of eyes) e.close();
    eyes = [];
    for (const r of roots()) for (const f of ['debug/profiling', 'debug']) try { const e = watch(path.join(r, f), () => { clearTimeout(late); late = setTimeout(() => void refresh(), 500); }); e.on('error', () => e.close()); eyes.push(e); } catch { /* there is no such folder yet */ }
  };
  const blind = () => { for (const e of eyes) e.close(); eyes = []; clearTimeout(late); };
  const pick = async () => { const f = await vscode.window.showOpenDialog({ title: t('perf.pick'), filters: { [t('perf.profile')]: ['zip', 'txt'] }, defaultUri: vscode.Uri.file(path.join(gameFolder(), 'debug', 'profiling')) }); return f?.[0]?.fsPath; };
  const draw = (w: vscode.Webview) => webviewHtml(w, vscode.Uri.joinPath(ctx.extensionUri, 'dist'), 'perf', {}, htmlLang(language()));
  const show = (p: vscode.WebviewPanel) => {
    panel = p;
    ready = false;
    attachTabIcon(p, 'perf', () => undefined);
    p.onDidDispose(() => { if (panel === p) { panel = undefined; ready = false; blind(); } });
    p.webview.onDidReceiveMessage(async (m: ToExtension) => {
      if (m.type === 'ready') {
        ready = true;
        eye();
        post({ type: 'init', texts: textsFor('perf.'), recent: await recentIn(roots()), how: gameFolder() });
        const file = asked ?? m.file;
        asked = undefined;
        if (file) await load('main', file);
        if (file && m.other && file === m.file) await load('other', m.other);
      }
      if (m.type === 'open') { const file = m.file ?? await pick(); if (file) await load(m.as, file); }
      if (m.type === 'code') post({ type: 'code', id: m.id, text: codes.get(m.id) });
      if (m.type === 'reveal') await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(m.file));
      if (m.type === 'copy') { await vscode.env.clipboard.writeText(m.text); post({ type: 'copied' }); }
      if (m.type === 'goto') try {
        const at = new vscode.Range(m.line, 0, m.line, 0);
        await vscode.window.showTextDocument(vscode.Uri.file(m.file), { viewColumn: vscode.ViewColumn.One, selection: at });
      } catch (e) { void vscode.window.showErrorMessage(e instanceof Error ? e.message : String(e)); }
    });
    p.webview.html = draw(p.webview);
  };
  const open = async (file?: string) => {
    if (panel) { panel.reveal(); if (file) await load('main', file); return; }
    asked = file;
    // Beside the other editors, in their window; else in a new maximized one.
    const shared = editorColumn();
    show(vscode.window.createWebviewPanel(VIEW_TYPE, TITLE, { viewColumn: shared ?? vscode.ViewColumn.Active, preserveFocus: false }, { enableScripts: true, enableFindWidget: true, retainContextWhenHidden: true, localResourceRoots: [vscode.Uri.joinPath(ctx.extensionUri, 'dist')] }));
    if (shared === undefined) {
      maximizer.windowOpening(maximizeDelay());
      await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow').then(undefined, () => undefined);
      await lockActiveGroup();
    }
    maximizer.maximize(TITLE);
  };
  ctx.subscriptions.push(
    { dispose: blind },
    vscode.commands.registerCommand('datapackTexter.perf.open', (uri?: unknown) => open(uri instanceof vscode.Uri && uri.scheme === 'file' && /\.(zip|txt)$/i.test(uri.path) ? uri.fsPath : undefined)),
    vscode.window.registerWebviewPanelSerializer(VIEW_TYPE, { async deserializeWebviewPanel(p) { show(p); } }),
    onDidChangeLanguage(() => { if (panel) { ready = false; panel.webview.html = draw(panel.webview); } }),
  );
}
