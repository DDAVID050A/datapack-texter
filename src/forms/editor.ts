/**
 * Editors of one kind of JSON file of a data pack, drawn with the forms of the item component editor (EnchantER and
 * PredicatER). It opens and saves as the other editors do: in their window, with changes kept until Ctrl+S, a
 * question when it is closed with unsaved changes, and those changes back after a restart.
 */
import * as vscode from 'vscode';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import * as jsonc from 'jsonc-parser';
import { editorColumn } from '../editorTabs.ts';
import { lockActiveGroup } from '../groupLock.ts';
import { joinNames, packFileIds, projectNames } from '../projectLists.ts';
import type { ProjectIndex } from '../text/projectIndex.ts';
import { htmlLang, language, t, textsFor } from '../lang.ts';
import { editJson } from '../computer/jsonEdit.ts';
import type { RawData } from '../item/core/data.ts';
import { namespacedIds } from '../namespacedIds.ts';
import { attachTabIcon, type EditorKind } from '../tabIcons.ts';
import { setVersion, versionFor } from '../text/definitions.ts';
import { maximizeDelay, type Maximizer } from '../text/maximize.ts';
import { addFormRegistries } from './registries.ts';
import type { FileState, ToExtension, ToPage } from './protocol.ts';

/** What one editor has of its own. `M`: messages of its page beside those all pages send. */
export interface FormEditorSpec<M = any> {
  viewType: string;
  /** Its section of the settings. */
  section: string;
  icon: EditorKind;
  /** dist/<page>.js and .css. */
  page: string;
  /** The files it edits, as a glob. */
  files: string;
  /** namespace:path of a file. */
  id(path: string): string;
  /** Whether JSON can be edited; other files are left to the text editor. */
  accepts(json: unknown): boolean;
  /** Why something cannot be written. */
  refuses?(json: unknown): string | undefined;
  /** The keys of lang/ its page asks for, beside those of the forms. */
  prefixes: string[];
  texts(): { tabTitle: string; removed: string; removedSave: string; notJson: string; saveFailed: string; askSave(id: string): string };
  /** `saved` saves what is unsaved, and says whether the file is as the page has it. */
  receive?(message: M, file: { uri: vscode.Uri; saved(): Promise<boolean> }): Promise<void>;
}

let raw: RawData | undefined;
/** The definitions of enchantments and predicates, with the registries and items of the item component editor. */
function formData(extensionPath: string): RawData {
  if (!raw) {
    const load = (folder: string, n: string) => JSON.parse(fs.readFileSync(path.join(extensionPath, 'data', folder, `${n}.json`), 'utf8'));
    raw = { schema: load('enchantment', 'schema'), registries: load('item', 'registries'), items: load('item', 'items'), blocks: load('item', 'blocks') };
    addFormRegistries(raw, load('enchantment', 'registries').reg);
  }
  return raw;
}

/** The texts of the forms, and of the editor itself. */
function pageTexts(prefixes: string[]) {
  const all = ['component.', ...prefixes].map((p) => textsFor(p));
  return { lang: all[0].lang, own: Object.assign({}, ...all.map((x) => x.own)) as Record<string, string>, english: Object.assign({}, ...all.map((x) => x.english)) as Record<string, string> };
}

async function readText(uri: vscode.Uri): Promise<string | undefined> {
  const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
  if (open) return open.getText();
  try { return Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8'); } catch { return undefined; }
}

class FormDocument {
  panel!: vscode.WebviewPanel;
  file!: FileState;
  dirty = false;
  pending: unknown;
  /** The text of the file the unsaved changes started from. */
  base = '';
  conflict = false;
  /** Being written by the editor itself: what changes in the file meanwhile is its own save. */
  saving = false;
  closed = false;
  refreshIcon?: () => void;
  constructor(public uri: vscode.Uri, private readonly spec: FormEditorSpec) {}
  get title() { return this.spec.id(this.uri.path) + ' - ' + this.spec.texts().tabTitle; }
}

export class FormEditor<M = never> {
  private readonly docs = new Map<string, FormDocument>();
  private questions: Promise<void> = Promise.resolve();

  constructor(private readonly ctx: vscode.ExtensionContext, private readonly maximizer: Maximizer, private readonly project: ProjectIndex, private readonly spec: FormEditorSpec<M>) {
    const watcher = vscode.workspace.createFileSystemWatcher(spec.files);
    ctx.subscriptions.push(
      watcher,
      // New names in the functions, new files: the forms suggest them.
      project.onDidChange(() => { this.names = undefined; for (const d of this.docs.values()) if (!d.closed) void this.sendNames(d); }),
      watcher.onDidChange((u) => void this.fileChanged(u)),
      watcher.onDidCreate((u) => void this.fileChanged(u)),
      watcher.onDidDelete((u) => void this.fileChanged(u)),
      vscode.workspace.onDidChangeTextDocument((e) => { if (e.contentChanges.length) void this.fileChanged(e.document.uri); }),
    );
  }

  async open(uri: vscode.Uri, opts: { restored?: vscode.WebviewPanel; pending?: unknown; base?: string } = {}) {
    const key = uri.toString();
    const existing = this.docs.get(key);
    if (existing && !existing.closed) {
      opts.restored?.dispose();
      existing.panel.reveal(undefined, false);
      return;
    }
    const inWindow = vscode.workspace.getConfiguration(this.spec.section).get<string>('openIn', 'window') === 'window';
    const shared = opts.restored ? undefined : editorColumn();
    const newWindow = !opts.restored && shared === undefined && inWindow;

    const doc = new FormDocument(uri, this.spec);
    await this.load(doc);
    if (opts.pending !== undefined) {
      doc.pending = opts.pending;
      doc.dirty = true;
      doc.base = opts.base ?? doc.file.text;
      // Kept from before a restart: the file may have been changed since.
      doc.conflict = doc.base !== doc.file.text;
    }
    const column = shared ?? (newWindow ? vscode.ViewColumn.Active : vscode.ViewColumn.Beside);
    const options = { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [vscode.Uri.joinPath(this.ctx.extensionUri, 'dist')] };
    const panel = opts.restored ?? vscode.window.createWebviewPanel(this.spec.viewType, doc.title, { viewColumn: column, preserveFocus: false }, options);
    if (opts.restored) panel.webview.options = options;
    doc.panel = panel;
    this.docs.set(key, doc);
    this.setTitle(doc);
    doc.refreshIcon = attachTabIcon(panel, this.spec.icon, () => doc.uri);
    panel.webview.html = this.html(panel.webview);
    panel.webview.onDidReceiveMessage((m: ToExtension | M) => void this.receive(doc, m).catch((e) => vscode.window.showErrorMessage(String(e instanceof Error ? e.message : e))));
    panel.onDidDispose(() => {
      doc.closed = true;
      if (this.docs.get(doc.uri.toString()) === doc) this.docs.delete(doc.uri.toString());
      // As the other editors do: asked after the tab is gone, one question at a time.
      if (doc.dirty) this.questions = this.questions.then(() => this.askToSave(doc)).catch(console.error);
    });
    if (shared !== undefined) {
      panel.reveal(shared, false);
      if (inWindow) this.maximizer.maximize(doc.title);
    } else if (newWindow) {
      this.maximizer.windowOpening(maximizeDelay());
      await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow').then(undefined, () => undefined);
      await lockActiveGroup();
      this.maximizer.maximize(doc.title);
    }
  }

  private async load(doc: FormDocument) {
    const text = await readText(doc.uri);
    const choice = versionFor(doc.uri);
    const base = { text: text ?? '', file: vscode.workspace.asRelativePath(doc.uri), id: this.spec.id(doc.uri.path), version: choice.version, choice: { setting: choice.setting, auto: choice.auto } };
    if (text === undefined) { doc.file = { ...base, empty: false, error: this.spec.texts().removed }; return; }
    if (!text.trim()) { doc.file = { ...base, empty: true }; return; }
    const errors: jsonc.ParseError[] = [];
    const saved: unknown = jsonc.parse(text, errors, { allowTrailingComma: true });
    doc.file = errors.length || !this.spec.accepts(saved)
      ? { ...base, empty: false, error: this.spec.texts().notJson }
      : { ...base, empty: false, saved };
  }

  private setTitle(doc: FormDocument) {
    if (!doc.closed) doc.panel.title = (doc.dirty ? '● ' : '') + doc.title;
  }

  private post(doc: FormDocument, m: ToPage) {
    if (!doc.closed) void doc.panel.webview.postMessage(m);
  }

  private async receive(doc: FormDocument, message: ToExtension | M) {
    const m = message as ToExtension;
    switch (m.type) {
      case 'ready':
        this.post(doc, { type: 'init', uri: doc.uri.toString(), texts: pageTexts(this.spec.prefixes), raw: formData(this.ctx.extensionPath), namespacedIds: namespacedIds(), pending: doc.dirty ? doc.pending : undefined, conflict: doc.conflict, ...doc.file });
        void this.sendNames(doc);
        break;
      case 'dirty':
        if (m.dirty && !doc.dirty) doc.base = doc.file.text;
        doc.dirty = m.dirty;
        doc.pending = m.dirty ? m.json : undefined;
        if (!m.dirty) doc.conflict = false;
        this.setTitle(doc);
        break;
      case 'save':
        await this.save(doc);
        break;
      case 'showSource':
        await vscode.window.showTextDocument(doc.uri, { viewColumn: vscode.ViewColumn.Beside, preview: false });
        break;
      case 'version':
        await setVersion(doc.uri, String(m.version)).then(undefined, (e) => vscode.window.showErrorMessage(String(e instanceof Error ? e.message : e)));
        await this.versionsChanged();
        break;
      default:
        await this.spec.receive?.(message as M, { uri: doc.uri, saved: async () => !doc.dirty || this.save(doc) });
    }
  }

  private names?: Promise<Record<string, string[]>>;
  /** What the project names, for the forms to suggest: once for every page, until it changes. */
  private async sendNames(doc: FormDocument) {
    this.names ??= Promise.all([projectNames(this.project), packFileIds()]).then(([a, b]) => joinNames(b, a));
    const names = await this.names.catch(() => ({}));
    if (!doc.closed) this.post(doc, { type: 'names', names });
  }

  /** The file changed on disk or in a text editor: the page follows it, unless it has unsaved changes. */
  private async fileChanged(uri: vscode.Uri) {
    const doc = this.docs.get(uri.toString());
    // Its own save: the save reads the file again and tells the page itself.
    if (!doc || doc.closed || doc.saving) return;
    await this.load(doc);
    if (doc.dirty) doc.conflict = doc.base !== doc.file.text;
    this.post(doc, { type: 'update', conflict: doc.conflict, ...doc.file });
  }

  /** The version of the game may be another now. */
  async versionsChanged() {
    for (const doc of [...this.docs.values()]) {
      await this.load(doc);
      this.post(doc, { type: 'update', conflict: doc.conflict, ...doc.file });
    }
  }

  /** Pages anew, in the language now set; unsaved changes come back with init. */
  reloadAll() { for (const d of this.docs.values()) if (!d.closed) { d.panel.webview.html = this.html(d.panel.webview); this.setTitle(d); } }

  private async save(doc: FormDocument): Promise<boolean> {
    // What is written; the page may change it again meanwhile.
    const sent = doc.pending;
    doc.saving = true;
    try {
      if (doc.dirty) {
        if (doc.file.error === this.spec.texts().removed) throw new Error(this.spec.texts().removedSave);
        const problem = this.spec.refuses?.(sent);
        if (problem) throw new Error(problem);
        await this.write(doc.uri, sent);
      }
      const newer = doc.dirty && doc.pending !== sent;
      doc.dirty = newer;
      if (!newer) doc.pending = undefined;
      doc.conflict = false;
      await this.load(doc);
      if (newer) doc.base = doc.file.text;
      this.setTitle(doc);
      this.post(doc, { type: 'saved', ...doc.file });
      return true;
    } catch (e) {
      void vscode.window.showErrorMessage((e as Error).message);
      this.post(doc, { type: 'saveFailed' });
      return false;
    } finally {
      doc.saving = false;
    }
  }

  /** Changes only what differs, so that comments and the layout of the rest stay. */
  private async write(uri: vscode.Uri, json: unknown) {
    const td = await vscode.workspace.openTextDocument(uri);
    const old = td.getText();
    const eol = td.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
    const m = /\n([ \t]+)\S/.exec(old);
    const indent: string | number = !m ? 4 : m[1].includes('\t') ? '\t' : m[1].length;
    let text = old.trim() ? editJson(old, json, indent, eol) : undefined;
    if (text === undefined) text = (JSON.stringify(json, null, indent) + '\n').replace(/\r?\n/g, eol);
    if (text !== old) {
      const edit = new vscode.WorkspaceEdit();
      edit.replace(uri, new vscode.Range(td.positionAt(0), td.positionAt(old.length)), text);
      if (!(await vscode.workspace.applyEdit(edit))) throw new Error(this.spec.texts().saveFailed);
    }
    if (td.isDirty && !(await td.save())) throw new Error(this.spec.texts().saveFailed);
  }

  /** A file with unsaved changes was closed: Save or Don't Save. */
  private async askToSave(doc: FormDocument) {
    const save: vscode.MessageItem = { title: t('enchant.save') };
    const answer = await vscode.window.showWarningMessage(this.spec.texts().askSave(this.spec.id(doc.uri.path)), { modal: true, detail: t('enchant.lostDetail') },
      save, { title: t('enchant.dontSave'), isCloseAffordance: true });
    if (answer === save) await this.save(doc);
  }

  private html(w: vscode.Webview): string {
    const nonce = randomBytes(16).toString('hex');
    const dist = (f: string) => w.asWebviewUri(vscode.Uri.joinPath(this.ctx.extensionUri, 'dist', f));
    return `<!DOCTYPE html>
<html lang="${htmlLang(language())}">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: ${w.cspSource}; style-src ${w.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${dist(this.spec.page + '.css')}">
</head>
<body>
<div id="app"></div>
<script nonce="${nonce}" src="${dist(this.spec.page + '.js')}"></script>
</body>
</html>`;
  }
}
