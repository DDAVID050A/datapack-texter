/**
 * EnchantER: enchantments of a data pack (JSON in an enchantment folder, Minecraft 1.21 and later) edited with
 * the forms of the item component editor, in tabs for the effects, the general values and the costs. It opens
 * and saves as the other editors do: in their window, with changes kept until Ctrl+S, a question when it is
 * closed with unsaved changes, and those changes back after a restart.
 */
import * as vscode from 'vscode';
import { lockActiveGroup } from '../groupLock.ts';
import { withExtraRegistries } from '../extraRegistries.ts';
import { joinNames, packFileIds, projectNames } from '../projectLists.ts';
import type { ProjectIndex } from '../text/projectIndex.ts';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import * as jsonc from 'jsonc-parser';
import { editorColumn } from '../editorTabs.ts';
import { htmlLang, language, t, textsFor } from '../lang.ts';
import { editJson } from '../computer/jsonEdit.ts';
import type { RawData } from '../item/core/data.ts';
import { namespacedIds } from '../namespacedIds.ts';
import { compareVersions } from '../text/versions.ts';
import { attachTabIcon } from '../tabIcons.ts';
import { setVersion, versionFor } from '../text/definitions.ts';
import { maximizeDelay, type Maximizer } from '../text/maximize.ts';
import type { FileState, ToExtension, ToPage } from './protocol.ts';

export const VIEW_TYPE = 'datapackTexter.enchantments';
/** Enchantment files: JSON in an enchantment folder of a namespace. */
export const ENCHANTMENT_PATH = /\/data\/[^/]+\/enchantment\/(?:[^/]+\/)*[^/]+\.json$/i;
export const enchantSetting = <T>(name: 'openIn' | 'codeLens', fallback: T) => vscode.workspace.getConfiguration('datapackTexter.enchantments').get<T>(name, fallback);

/** namespace:path of an enchantment file. */
export function enchantmentId(file: string): string {
  const m = /\/data\/([^/]+)\/enchantment\/(.+)\.json$/i.exec(file.replace(/\\/g, '/'));
  return m ? `${m[1]}:${m[2]}` : path.basename(file, '.json');
}

/**
 * The registries of the enchantment that the item data has not (data/enchantment/registries.json, from
 * mcmeta), under the names the schema uses too, and those of types that are only known as dispatches.
 */
export function addEnchantmentRegistries(raw: RawData, extra: RawData['registries']['reg']) {
  raw.registries.reg = withExtraRegistries(raw.registries.reg, extra);
  // mcmeta lists number providers in old versions only: the schema knows them in all.
  delete raw.registries.reg.loot_number_provider_type;
  addDispatchRegistries(raw);
}

/** The registries of the types of enchantment effects, which are the keys of their dispatches in the schema. */
const DISPATCH_REGISTRIES: Record<string, string> = {
  loot_number_provider_type: 'minecraft:number_provider',
  enchantment_effect_component_type: 'minecraft:effect_component',
  enchantment_entity_effect_type: 'minecraft:entity_effect',
  enchantment_value_effect_type: 'minecraft:value_effect',
  enchantment_level_based_value_type: 'minecraft:level_based_value',
  enchantment_location_based_effect_type: 'minecraft:location_based_effect',
};

/**
 * The item data has no registries of the types of enchantment effects: they are made from the schema, each
 * type in the versions that have it, so that a new effect has a real type and the types are suggested.
 */
export function addDispatchRegistries(raw: RawData) {
  const versions = raw.registries.versions.map((v) => v.id);
  const active = (x: { s?: string; u?: string }, v: string) => (!x.s || compareVersions(v, x.s) >= 0) && (!x.u || compareVersions(v, x.u) < 0);
  for (const [name, dispatch] of Object.entries(DISPATCH_REGISTRIES)) {
    const entries = raw.schema.disp[dispatch];
    if (raw.registries.reg[name] || !entries) continue;
    const groups: Record<string, string[]> = {};
    for (const [key, ds] of Object.entries(entries)) {
      if (key.startsWith('%')) continue;
      const on = versions.map((v) => ds.some((d) => active(d, v)));
      for (let i = 0; i < on.length; i++) {
        if (!on[i]) continue;
        let j = i;
        while (j + 1 < on.length && on[j + 1]) j++;
        (groups[`${i}-${j}`] ??= []).push(key);
        i = j;
      }
    }
    raw.registries.reg[name] = { v: `0-${versions.length - 1}`, g: Object.fromEntries(Object.entries(groups).map(([k, ids]) => [k, ids.sort().join(' ')])) };
  }
}

async function readText(uri: vscode.Uri): Promise<string | undefined> {
  const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
  if (open) return open.getText();
  try { return Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8'); } catch { return undefined; }
}

class EnchantmentDocument {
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
  constructor(public uri: vscode.Uri) {}
  get title() { return enchantmentId(this.uri.path) + ' - ' + t('enchant.tabTitle'); }
}

export class EnchantmentEditor {
  private readonly docs = new Map<string, EnchantmentDocument>();
  private questions: Promise<void> = Promise.resolve();
  private raw?: RawData;

  constructor(private readonly ctx: vscode.ExtensionContext, private readonly maximizer: Maximizer, private readonly project: ProjectIndex) {
    const watcher = vscode.workspace.createFileSystemWatcher('**/enchantment/**/*.json');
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

  /** The schema of enchantments, with the registries and items of the item component editor. */
  private data(): RawData {
    if (!this.raw) {
      const load = (folder: string, n: string) => JSON.parse(fs.readFileSync(path.join(this.ctx.extensionPath, 'data', folder, `${n}.json`), 'utf8'));
      this.raw = { schema: load('enchantment', 'schema'), registries: load('item', 'registries'), items: load('item', 'items'), blocks: load('item', 'blocks') };
      addEnchantmentRegistries(this.raw, load('enchantment', 'registries').reg);
    }
    return this.raw;
  }

  async open(uri: vscode.Uri, opts: { restored?: vscode.WebviewPanel; pending?: unknown; base?: string } = {}) {
    const key = uri.toString();
    const existing = this.docs.get(key);
    if (existing && !existing.closed) {
      opts.restored?.dispose();
      existing.panel.reveal(undefined, false);
      return;
    }
    const inWindow = enchantSetting('openIn', 'window') === 'window';
    const shared = opts.restored ? undefined : editorColumn();
    const newWindow = !opts.restored && shared === undefined && inWindow;

    const doc = new EnchantmentDocument(uri);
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
    const panel = opts.restored ?? vscode.window.createWebviewPanel(VIEW_TYPE, doc.title, { viewColumn: column, preserveFocus: false }, options);
    if (opts.restored) panel.webview.options = options;
    doc.panel = panel;
    this.docs.set(key, doc);
    this.setTitle(doc);
    doc.refreshIcon = attachTabIcon(panel, 'enchantments', () => doc.uri);
    panel.webview.html = this.html(panel.webview);
    panel.webview.onDidReceiveMessage((m: ToExtension) => void this.receive(doc, m).catch((e) => vscode.window.showErrorMessage(String(e instanceof Error ? e.message : e))));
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

  private async load(doc: EnchantmentDocument) {
    const text = await readText(doc.uri);
    const choice = versionFor(doc.uri);
    const base = { text: text ?? '', file: vscode.workspace.asRelativePath(doc.uri), id: enchantmentId(doc.uri.path), version: choice.version, choice: { setting: choice.setting, auto: choice.auto } };
    if (text === undefined) { doc.file = { ...base, empty: false, error: t('enchant.removed') }; return; }
    if (!text.trim()) { doc.file = { ...base, empty: true }; return; }
    const errors: jsonc.ParseError[] = [];
    const saved: unknown = jsonc.parse(text, errors, { allowTrailingComma: true });
    doc.file = errors.length || saved === null || typeof saved !== 'object' || Array.isArray(saved)
      ? { ...base, empty: false, error: t('enchant.notJson') }
      : { ...base, empty: false, saved };
  }

  private setTitle(doc: EnchantmentDocument) {
    if (!doc.closed) doc.panel.title = (doc.dirty ? '● ' : '') + doc.title;
  }

  private post(doc: EnchantmentDocument, m: ToPage) {
    if (!doc.closed) void doc.panel.webview.postMessage(m);
  }

  private async receive(doc: EnchantmentDocument, m: ToExtension) {
    switch (m.type) {
      case 'ready':
        this.post(doc, { type: 'init', uri: doc.uri.toString(), texts: { ...textsFor('enchant.'), own: { ...textsFor('component.').own, ...textsFor('enchant.').own }, english: { ...textsFor('component.').english, ...textsFor('enchant.').english } }, raw: this.data(), namespacedIds: namespacedIds(), pending: doc.dirty ? doc.pending : undefined, conflict: doc.conflict, ...doc.file });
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
      case 'editDescription': {
        if (doc.dirty && !(await this.save(doc))) return;
        // The text component editor finds the description in the file.
        await vscode.commands.executeCommand('datapackTexter.editTextComponentAt', doc.uri.toString(), 0, Number.MAX_SAFE_INTEGER, ['description']);
        break;
      }
    }
  }

  private names?: Promise<Record<string, string[]>>;
  /** What the project names, for the forms to suggest: once for every page, until it changes. */
  private async sendNames(doc: EnchantmentDocument) {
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

  private async save(doc: EnchantmentDocument): Promise<boolean> {
    // What is written; the page may change the enchantment again meanwhile.
    const sent = doc.pending;
    doc.saving = true;
    try {
      if (doc.dirty) {
        if (doc.file.error === t('enchant.removed')) throw new Error(t('enchant.removedSave'));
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
      if (!(await vscode.workspace.applyEdit(edit))) throw new Error(t('enchant.saveFailed'));
    }
    if (td.isDirty && !(await td.save())) throw new Error(t('enchant.saveFailed'));
  }

  /** An enchantment with unsaved changes was closed: Save or Don't Save. */
  private async askToSave(doc: EnchantmentDocument) {
    const save: vscode.MessageItem = { title: t('enchant.save') };
    const answer = await vscode.window.showWarningMessage(t('enchant.askSave', enchantmentId(doc.uri.path)), { modal: true, detail: t('enchant.lostDetail') },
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
<link rel="stylesheet" href="${dist('enchantment.css')}">
</head>
<body>
<div id="app"></div>
<script nonce="${nonce}" src="${dist('enchantment.js')}"></script>
</body>
</html>`;
  }
}
