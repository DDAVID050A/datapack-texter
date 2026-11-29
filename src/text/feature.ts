import * as vscode from 'vscode';
import { definitionsFor, onDidChangeVersion } from './definitions.ts';
import { detect, fileKind, type Found } from './detect.ts';
import { Maximizer } from './maximize.ts';
import { TextPanel } from './panel.ts';

const SELECTOR: vscode.DocumentSelector = [{ language: 'mcfunction' }, { pattern: '**/*.{mcfunction,json,mcmeta}' }];
const MAX_CLICK_DELAY = 250;
const MAX_LENGTH = 2_000_000;

export function registerTextComponents(context: vscode.ExtensionContext) {
  const feature = new TextFeature(context.extensionUri);
  context.subscriptions.push(feature);
}

class TextFeature implements vscode.Disposable {
  private panel?: TextPanel;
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
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private readonly extensionUri: vscode.Uri) {
    this.subscriptions.push(
      this.underline,
      vscode.commands.registerTextEditorCommand('datapackTexter.editTextComponent', e => this.openAtCursor(e)),
      vscode.window.onDidChangeTextEditorSelection(e => this.selectionChanged(e)),
      vscode.languages.registerDefinitionProvider(SELECTOR, { provideDefinition: (d, p) => this.definitionAsked(d, p) }),
      vscode.languages.registerHoverProvider(SELECTOR, { provideHover: (d, p) => this.hover(d, p) }),
      vscode.window.onDidChangeVisibleTextEditors(() => this.decorateSoon()),
      vscode.workspace.onDidChangeTextDocument(() => this.decorateSoon()),
      onDidChangeVersion(() => {
        this.cache = new WeakMap();
        this.decorateSoon();
      }),
    );
    this.decorateSoon();
  }

  dispose() {
    clearTimeout(this.timer);
    this.maximizer.dispose();
    this.panel?.dispose();
    vscode.Disposable.from(...this.subscriptions).dispose();
  }

  private find(doc: vscode.TextDocument): Found[] {
    const cached = this.cache.get(doc);
    if (cached?.version === doc.version) return cached.found;
    const found = this.detect(doc);
    this.cache.set(doc, { version: doc.version, found });
    return found;
  }

  private detect(doc: vscode.TextDocument): Found[] {
    const schema = definitionsFor(this.extensionUri);
    const kind = supported(doc) ? fileKind(doc.uri.path, schema) : undefined;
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
    else void vscode.window.showInformationMessage(vscode.l10n.t('There is no text component on this line.'));
  }

  private hover(doc: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const found = this.at(doc, doc.offsetAt(position));
    if (!found) return undefined;
    const text = found.runs
      ? vscode.l10n.t('Ctrl+Alt+click to edit this text like a document.')
      : vscode.l10n.t('This text component has a syntax error, so it cannot be opened in the editor.');
    return new vscode.Hover(text, new vscode.Range(doc.positionAt(found.start), doc.positionAt(found.end)));
  }

  private async open(doc: vscode.TextDocument, found: Found, editor?: vscode.TextEditor) {
    if (!found.runs) {
      void vscode.window.showWarningMessage(vscode.l10n.t('This text component has a syntax error, so it cannot be opened in the editor.'));
      return;
    }
    // Moves the cursor off the clicked spot: clicking where the cursor already is
    // does not move it and would go unnoticed next time.
    if (editor) {
      const start = doc.positionAt(found.start);
      editor.selection = new vscode.Selection(start, start);
    }
    const where = vscode.workspace.getConfiguration('datapackTexter').get<string>('textEditor.openIn', 'window');
    const current = this.panel;
    if (current) {
      if (!current.isShowing(doc, found)) {
        if (!(await current.confirmLeave())) {
          current.reveal();
          if (where === 'window') this.maximizer.maximize(current.title);
          return;
        }
        // Saving may have moved things around.
        const again = this.at(doc, doc.offsetAt(doc.positionAt(found.start))) ?? this.find(doc).find(f => f.label === found.label);
        if (!again?.runs) return;
        current.open(doc, again);
      }
      current.reveal();
      if (where === 'window') this.maximizer.maximize(current.title);
      return;
    }
    const panel = new TextPanel(this.extensionUri, d => this.find(d), () => definitionsFor(this.extensionUri).definitions.keybinds);
    this.panel = panel;
    panel.onDidDispose(() => { if (this.panel === panel) this.panel = undefined; });
    panel.open(doc, found);
    if (where === 'window') {
      this.maximizer.windowOpening();
      await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');
      // Keeps files opened meanwhile in the main window.
      await vscode.commands.executeCommand('workbench.action.lockEditorGroup');
      this.maximizer.maximize(panel.title);
    } else {
      await vscode.commands.executeCommand('workbench.action.moveEditorToRightGroup');
    }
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
