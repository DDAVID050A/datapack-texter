import * as vscode from 'vscode';
import { fitting, plainSnippet, type Completion, type Completions, type Question } from './completions.ts';

/** Asks Spyglass, if it is installed, what could be written in a command. */

const SPYGLASS = 'spgoding.datapack-language-server';
const SCHEME = 'datapack-texter-commands';
/** Spyglass answers with nothing until it has read the project. */
const TRIES = 8;
const PAUSE = 700;
const MOST = 2000;

export class Spyglass implements vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<vscode.Uri>();
  private readonly uri = vscode.Uri.from({ scheme: SCHEME, path: '/command.mcfunction' });
  private readonly provider: vscode.Disposable;
  private content = '';
  /** There is one document for all questions, so they wait for each other. */
  private queue: Promise<unknown> = Promise.resolve();
  /** The last question of each input of each panel. */
  private readonly latest = new WeakMap<object, Map<number, Question>>();
  private answered = false;

  constructor() {
    this.provider = vscode.workspace.registerTextDocumentContentProvider(SCHEME, {
      onDidChange: this.changed.event,
      provideTextDocumentContent: () => this.content,
    });
  }

  dispose() {
    this.provider.dispose();
    this.changed.dispose();
  }

  /** Undefined when another question has been asked for the same input meanwhile. */
  complete(panel: object, question: Question): Promise<Completions | undefined> {
    let inputs = this.latest.get(panel);
    if (!inputs) this.latest.set(panel, inputs = new Map());
    inputs.set(question.input, question);
    const current = () => inputs.get(question.input) === question;
    const answer = this.queue.then(() => (current() ? this.ask(question, current) : undefined));
    this.queue = answer.catch(() => {});
    return answer;
  }

  private async ask(question: Question, current: () => boolean): Promise<Completions | undefined> {
    const extension = vscode.extensions.getExtension(SPYGLASS);
    if (!extension) return { items: [], installed: false };
    try {
      await extension.activate();
      const doc = await this.show(question.before + question.text + question.after);
      for (let i = 0; ; i++) {
        const items = await this.items(doc, question);
        if (items.length) this.answered = true;
        if (items.length || this.answered || i + 1 >= TRIES || !current()) return { items, installed: true };
        await new Promise(r => setTimeout(r, PAUSE));
      }
    } catch (e) {
      console.error(e);
      return { items: [], installed: true };
    } finally {
      // It is no complete command, and Spyglass would go on reporting that.
      await this.show('').catch(() => {});
    }
  }

  private async show(content: string): Promise<vscode.TextDocument> {
    this.content = content;
    const doc = await vscode.workspace.openTextDocument(this.uri);
    if (doc.getText() === content) return doc;
    await new Promise<void>(resolve => {
      const done = () => {
        clearTimeout(timer);
        listener.dispose();
        resolve();
      };
      const listener = vscode.workspace.onDidChangeTextDocument(e => { if (e.document === doc && doc.getText() === content) done(); });
      const timer = setTimeout(done, 2000);
      this.changed.fire(this.uri);
    });
    return doc;
  }

  private async items(doc: vscode.TextDocument, { before, text, cursor }: Question): Promise<Completion[]> {
    const position = doc.positionAt(before.length + cursor);
    const list = await vscode.commands.executeCommand<vscode.CompletionList>('vscode.executeCompletionItemProvider', doc.uri, position);
    const key = (i: vscode.CompletionItem) => i.sortText ?? label(i);
    const seen = new Set<string>();
    const all = list.items
      // Words of open files and snippets come from VS Code itself.
      .filter(i => i.kind !== vscode.CompletionItemKind.Text && i.kind !== vscode.CompletionItemKind.Snippet)
      .sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))
      .flatMap((i): Completion[] => {
        const range = i.textEdit?.range ?? (i.range instanceof vscode.Range ? i.range : i.range?.replacing);
        const start = range ? doc.offsetAt(range.start) - before.length : wordStart(text, cursor);
        const end = range ? doc.offsetAt(range.end) - before.length : cursor;
        if (start < 0 || end > text.length || end < start) return [];
        const insert = i.textEdit?.newText ?? i.insertText ?? label(i);
        const { text: put, cursor: at } = typeof insert === 'string' ? { text: insert, cursor: insert.length } : plainSnippet(insert.value);
        const id = `${start} ${end} ${put}`;
        if (/[\r\n]/.test(put) || seen.has(id)) return [];
        seen.add(id);
        return [{ label: label(i), filter: i.filterText ?? label(i), start, end, text: put, cursor: at }];
      });
    // Some lists, such as that of translation keys, are far too long to be sent.
    return fitting(all, text, cursor).slice(0, MOST);
  }
}

const label = (i: vscode.CompletionItem) => (typeof i.label === 'string' ? i.label : i.label.label);

function wordStart(text: string, cursor: number): number {
  return cursor - /[^\s,=[\]{}:"']*$/.exec(text.slice(0, cursor))![0].length;
}
