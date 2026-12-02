import * as vscode from 'vscode';
import { definitionsFor, onDidChangeVersion, setVersion, versionFor } from './definitions.ts';
import { detect, fileKind, type Found } from './detect.ts';
import { Maximizer } from './maximize.ts';
import { TextPanel, VIEW_TYPE, type OutputLinesStore, type SpriteSource, type VersionSource } from './panel.ts';
import type { OutputLines, Place } from './protocol.ts';
import { Sprites } from './sprites.ts';
import { onDidChangeLanguage, t } from '../l10n.ts';
import { Completer } from './completer.ts';

const SELECTOR: vscode.DocumentSelector = [{ language: 'mcfunction' }, { pattern: '**/*.{mcfunction,json,mcmeta}' }];
const MAX_CLICK_DELAY = 250;
const MAX_LENGTH = 2_000_000;

export function registerTextComponents(context: vscode.ExtensionContext) {
  const feature = new TextFeature(context.extensionUri, context.globalState);
  context.subscriptions.push(feature);
}

class TextFeature implements vscode.Disposable {
  /** The tabs of the editor window, the one opened last at the end. */
  private panels: TextPanel[] = [];
  private opening: Promise<void> = Promise.resolve();
  /** Where a command last put the cursor, and whether the mouse had already selected up to there. */
  private lastJump?: { uri: string; offset: number; time: number };
  private lastMouseSelection?: { uri: string; offset: number };
  private cache = new WeakMap<vscode.TextDocument, { version: number; found: Found[] }>();
  private readonly underline = vscode.window.createTextEditorDecorationType({
    textDecoration: 'underline dotted',
    rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
  });
  private readonly subscriptions: vscode.Disposable[] = [];
  private readonly maximizer = new Maximizer();
  private readonly sprites: Sprites;
  private readonly completer: Completer;
  private readonly spriteSource: SpriteSource = {
    list: version => this.sprites.list(version),
    images: (version, keys) => this.sprites.images(version, keys),
  };
  private readonly versions: VersionSource = {
    definitions: uri => definitionsFor(this.extensionUri, uri).definitions,
    choice: versionFor,
    set: setVersion,
  };
  private readonly outputLines: OutputLinesStore = {
    get: () => this.memory.get<OutputLines>('outputLines', {}),
    set: lines => {
      void this.memory.update('outputLines', lines);
      for (const panel of this.panels) panel.outputLinesChanged();
    },
  };
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private readonly extensionUri: vscode.Uri, private readonly memory: vscode.Memento) {
    this.sprites = new Sprites(extensionUri);
    this.completer = new Completer(extensionUri, version => this.sprites.list(version));
    this.subscriptions.push(
      this.underline,
      this.sprites,
      this.completer,
      vscode.commands.registerTextEditorCommand('datapackTexter.editTextComponent', e => this.openAtCursor(e)),
      vscode.commands.registerCommand('datapackTexter.addTextComponent', () => this.pick()),
      vscode.window.onDidChangeTextEditorSelection(e => this.selectionChanged(e)),
      // Pages are written in the language when they load.
      onDidChangeLanguage(() => { for (const panel of this.panels) panel.relocalize(); }),
      vscode.window.registerWebviewPanelSerializer(VIEW_TYPE, { deserializeWebviewPanel: (panel, state) => this.restore(panel, state) }),
      vscode.languages.registerDefinitionProvider(SELECTOR, { provideDefinition: (d, p) => this.definitionAsked(d, p) }),
      vscode.languages.registerHoverProvider(SELECTOR, { provideHover: (d, p) => this.hover(d, p) }),
      vscode.window.onDidChangeVisibleTextEditors(() => this.decorateSoon()),
      vscode.workspace.onDidChangeTextDocument(() => this.decorateSoon()),
      onDidChangeVersion(() => {
        this.cache = new WeakMap();
        this.decorateSoon();
        for (const panel of this.panels) panel.versionChanged();
        this.spritesChanged();
      }),
      vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('datapackTexter.minecraftFolder')) this.spritesChanged();
      }),
    );
    this.decorateSoon();
  }

  dispose() {
    clearTimeout(this.timer);
    this.maximizer.dispose();
    for (const panel of [...this.panels]) panel.dispose();
    vscode.Disposable.from(...this.subscriptions).dispose();
  }

  private spritesChanged() {
    for (const panel of this.panels) void panel.sendSprites();
  }

  private find(doc: vscode.TextDocument): Found[] {
    const cached = this.cache.get(doc);
    if (cached?.version === doc.version) return cached.found;
    const found = this.detect(doc);
    this.cache.set(doc, { version: doc.version, found });
    return found;
  }

  private detect(doc: vscode.TextDocument): Found[] {
    if (!supported(doc)) return [];
    const schema = definitionsFor(this.extensionUri, doc.uri);
    const kind = fileKind(doc.uri.path, schema);
    return kind ? detect(doc.getText(), kind, schema) : [];
  }

  private at(doc: vscode.TextDocument, offset: number): Found | undefined {
    return this.find(doc).find(f => f.start <= offset && offset <= f.end);
  }

  // ---------- Ctrl+Alt+click ----------
  // Extensions get no mouse events. On Ctrl+Alt+click ("open definition to the side") VS Code does
  // not move the cursor when the button goes down, as it does on Ctrl+click. It moves it by a command
  // when the button comes up, and asks for a definition there right after. Ctrl+Shift+click does the
  // same, but selects up to the spot with the mouse first.

  private selectionChanged(e: vscode.TextEditorSelectionChangeEvent) {
    const doc = e.textEditor.document;
    if (!supported(doc)) return;
    const uri = doc.uri.toString();
    const selection = e.selections[0];
    const offset = doc.offsetAt(selection.active);
    this.lastJump = undefined;
    if (e.kind === vscode.TextEditorSelectionChangeKind.Command && e.selections.length === 1 && selection.isEmpty) {
      const mouse = this.lastMouseSelection;
      if (mouse?.uri !== uri || mouse.offset !== offset) this.lastJump = { uri, offset, time: Date.now() };
    }
    this.lastMouseSelection = e.kind === vscode.TextEditorSelectionChangeKind.Mouse && !selection.isEmpty ? { uri, offset } : undefined;
  }

  private definitionAsked(doc: vscode.TextDocument, position: vscode.Position): undefined {
    const jump = this.lastJump;
    const offset = doc.offsetAt(position);
    if (!jump || jump.uri !== doc.uri.toString() || jump.offset !== offset || Date.now() - jump.time > MAX_CLICK_DELAY) return;
    this.lastJump = undefined;
    const found = this.at(doc, offset);
    if (!found) return;
    const editor = vscode.window.visibleTextEditors.find(e => e.document === doc);
    // Not awaited: the definition request should finish first.
    setTimeout(() => void this.open(doc, found, editor), 0);
  }

  // ---------- other ways in ----------

  private async openAtCursor(editor: vscode.TextEditor) {
    const doc = editor.document;
    const offset = doc.offsetAt(editor.selection.active);
    const found = this.at(doc, offset) ?? this.find(doc).find(f => f.lineStart <= offset && offset <= f.lineEnd);
    if (found) await this.open(doc, found, editor);
    else void vscode.window.showInformationMessage(t('There is no text component on this line.'));
  }

  private hover(doc: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const found = this.at(doc, doc.offsetAt(position));
    if (!found) return undefined;
    const text = found.runs
      ? t('Ctrl+Alt+click to edit this text like a document.')
      : t('This text component has a syntax error, so it cannot be opened in the editor.');
    return new vscode.Hover(text, new vscode.Range(doc.positionAt(found.start), doc.positionAt(found.end)));
  }

  /** Brings back a tab that was open when VS Code was closed; one whose component is gone is closed. */
  private async restore(panel: vscode.WebviewPanel, state: unknown) {
    const place = state as Partial<Place> | undefined;
    try {
      if (!place || typeof place.uri !== 'string' || typeof place.start !== 'number') throw new Error('nothing kept');
      const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(place.uri));
      // The file may have changed while VS Code was closed.
      const content = doc.getText();
      const all = this.find(doc).filter(f => f.runs && f.label === place.label);
      const nearest = (list: Found[]) => list.sort((a, b) => Math.abs(a.start - place.start!) - Math.abs(b.start - place.start!))[0];
      // Known by its text; tabs of older versions kept only the spot.
      const same = typeof place.text === 'string'
        ? nearest(all.filter(f => content.slice(f.start, f.end) === place.text))
        : all.find(f => f.start === place.start);
      const draft = typeof place.draft === 'string' ? place.draft : undefined;
      const found = same ?? all.find(f => f.start === place.start) ?? nearest(all);
      if (!found) throw new Error('component gone');
      const text = new TextPanel(this.extensionUri, d => this.find(d), this.versions, this.outputLines, this.spriteSource, this.completer, panel.viewColumn ?? vscode.ViewColumn.Active, panel);
      this.panels.push(text);
      text.onDidDispose(() => { this.panels = this.panels.filter(p => p !== text); });
      // Unsaved changes are never put on a component that may be another one.
      text.open(doc, found, draft, !same && draft !== undefined);
    } catch (e) {
      console.error(e);
      panel.dispose();
    }
  }

  /** One after the other, so that the second already finds the window of the first. */
  private open(doc: vscode.TextDocument, found: Found, editor?: vscode.TextEditor): Promise<void> {
    const result = this.opening.then(() => this.openNow(doc, found, editor));
    this.opening = result.catch(console.error);
    return result;
  }

  private async openNow(doc: vscode.TextDocument, found: Found, editor?: vscode.TextEditor) {
    if (!found.runs) {
      void vscode.window.showWarningMessage(t('This text component has a syntax error, so it cannot be opened in the editor.'));
      return;
    }
    // Moves the cursor off the clicked spot: clicking where the cursor already is
    // does not move it and would go unnoticed next time.
    if (editor) {
      const start = doc.positionAt(found.start);
      editor.selection = new vscode.Selection(start, start);
    }
    const where = vscode.workspace.getConfiguration('datapackTexter').get<string>('textEditor.openIn', 'window');
    const showing = this.panels.find(p => p.isShowing(doc, found));
    if (showing) {
      showing.reveal();
      if (where === 'window') this.maximizer.maximize(showing.title);
      return;
    }
    const column = editorColumn();
    const panel = new TextPanel(this.extensionUri, d => this.find(d), this.versions, this.outputLines, this.spriteSource, this.completer, column ?? vscode.ViewColumn.Active);
    this.panels.push(panel);
    panel.onDidDispose(() => { this.panels = this.panels.filter(p => p !== panel); });
    panel.open(doc, found);
    if (column !== undefined) {
      // Another tab beside the ones already open.
      panel.reveal();
      if (where === 'window') this.maximizer.maximize(panel.title);
      return;
    }
    if (where === 'window') {
      this.maximizer.windowOpening(maximizeDelay());
      await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');
      // Keeps files opened meanwhile in the main window.
      await vscode.commands.executeCommand('workbench.action.lockEditorGroup');
      this.maximizer.maximize(panel.title);
    } else {
      await vscode.commands.executeCommand('workbench.action.moveEditorToRightGroup');
    }
  }

  /** Offers every text component of the open files, for the + button. */
  private async pick() {
    interface Item extends vscode.QuickPickItem { doc?: vscode.TextDocument; found?: Found }
    const items: Item[] = [];
    for (const doc of await openDocuments()) {
      const found = this.find(doc).filter(f => f.runs);
      if (!found.length) continue;
      items.push({ label: vscode.workspace.asRelativePath(doc.uri), kind: vscode.QuickPickItemKind.Separator });
      for (const f of found) {
        const open = this.panels.some(p => p.isShowing(doc, f));
        items.push({
          label: (open ? '$(check) ' : '') + f.label,
          description: `${doc.uri.path.split('/').pop()}:${doc.positionAt(f.start).line + 1}`,
          detail: preview(f),
          doc, found: f,
        });
      }
    }
    if (!items.length) {
      void vscode.window.showInformationMessage(t('There are no text components in the open files.'));
      return;
    }
    const version = new Map(items.flatMap(i => (i.doc ? [[i.doc, i.doc.version] as const] : [])));
    const item = await vscode.window.showQuickPick(items, {
      placeHolder: t('Choose a text component to open in a new tab'), matchOnDescription: true, matchOnDetail: true,
    });
    if (!item?.doc || !item.found) return;
    // The file may have changed while the list was open.
    const found = version.get(item.doc) === item.doc.version ? item.found
      : this.find(item.doc).find(f => f.label === item.found!.label && f.start === item.found!.start);
    if (found) await this.open(item.doc, found);
  }

  // ---------- underline ----------

  private decorateSoon() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      for (const editor of vscode.window.visibleTextEditors) {
        const doc = editor.document;
        if (!supported(doc)) continue;
        const found = this.find(doc);
        if (found.length && vscode.workspace.getConfiguration('datapackTexter').get('textEditor.openIn', 'window') === 'window') this.maximizer.warm();
        editor.setDecorations(this.underline, found
          .filter(f => f.runs && f.end > f.start)
          .flatMap(f => lineRanges(doc, f)));
      }
    }, 100);
  }
}

/** Milliseconds from when the window appears. */
function maximizeDelay(): number {
  const seconds = vscode.workspace.getConfiguration('datapackTexter').get<unknown>('maximizeDelay');
  // settings.json is written by hand, so it may hold anything.
  return typeof seconds === 'number' && seconds >= 0.1 && seconds <= 1.5 ? seconds * 1000 : 200;
}

/** Where the tabs of the editor are, if there are any. */
function editorColumn(): vscode.ViewColumn | undefined {
  const groups = vscode.window.tabGroups.all.filter(g => g.tabs.some(isEditorTab));
  // Prefer one that shows an editor now.
  return (groups.find(g => g.isActive && g.activeTab && isEditorTab(g.activeTab))
    ?? groups.find(g => g.activeTab && isEditorTab(g.activeTab)) ?? groups[0])?.viewColumn;
}

function isEditorTab(tab: vscode.Tab): boolean {
  // VS Code puts a prefix of its own before the type.
  return tab.input instanceof vscode.TabInputWebview && tab.input.viewType.endsWith(VIEW_TYPE);
}

/** The documents of all text tabs, visible ones first. */
async function openDocuments(): Promise<vscode.TextDocument[]> {
  const uris = [
    ...vscode.window.visibleTextEditors.map(e => e.document.uri),
    ...vscode.window.tabGroups.all.flatMap(g => g.tabs).flatMap(t => (t.input instanceof vscode.TabInputText ? [t.input.uri] : [])),
  ];
  const unique = [...new Map(uris.map(u => [u.toString(), u])).values()].filter(u => /\.(mcfunction|json|mcmeta)$/.test(u.path));
  const documents = await Promise.all(unique.map(async u => {
    try { return await vscode.workspace.openTextDocument(u); } catch { return undefined; }
  }));
  return documents.filter(d => d !== undefined);
}

function preview(found: Found): string {
  const text = (found.runs ?? []).map(r => r.text ?? '[…]').join('').replace(/\s+/g, ' ').trim();
  return text.length > 80 ? text.slice(0, 80) + '…' : text;
}

function supported(doc: vscode.TextDocument): boolean {
  return /\.(mcfunction|json|mcmeta)$/.test(doc.uri.path) && doc.uri.scheme !== 'git' && doc.getText().length <= MAX_LENGTH;
}

/** The component's range without the indentation of its lines. */
function lineRanges(doc: vscode.TextDocument, found: Found): vscode.Range[] {
  const start = doc.positionAt(found.start);
  const end = doc.positionAt(found.end);
  const ranges: vscode.Range[] = [];
  for (let n = start.line; n <= end.line; n++) {
    const line = doc.lineAt(n);
    const from = n === start.line ? start.character : line.firstNonWhitespaceCharacterIndex;
    const to = n === end.line ? end.character : line.range.end.character;
    if (to > from) ranges.push(new vscode.Range(n, from, n, to));
  }
  return ranges;
}
