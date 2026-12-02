import * as vscode from 'vscode';
import { emptyFacts, factsOfFunction, idOfFile, mergeFacts, type ProjectFacts } from './project.ts';

/** Keeps what the open folders' datapacks declare, as their files change. */

const FILES = '**/*.{mcfunction,json}';
/** Enough for any datapack; more would only slow down the start. */
const MOST_FILES = 20_000;
const DELAY = 300;

export class ProjectIndex implements vscode.Disposable {
  private readonly byFile = new Map<string, ProjectFacts>();
  private merged?: ProjectFacts;
  private readonly subscriptions: vscode.Disposable[] = [];
  private ready?: Promise<void>;
  private pending = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    const watcher = vscode.workspace.createFileSystemWatcher(FILES);
    this.subscriptions.push(
      watcher,
      watcher.onDidCreate(uri => this.readSoon(uri)),
      watcher.onDidChange(uri => this.readSoon(uri)),
      watcher.onDidDelete(uri => this.forget(uri)),
      // What is typed counts before it is saved.
      vscode.workspace.onDidChangeTextDocument(e => { if (e.document.uri.scheme === 'file') this.readSoon(e.document.uri, e.document); }),
      vscode.workspace.onDidChangeWorkspaceFolders(() => { this.ready = undefined; }),
    );
  }

  dispose() {
    for (const t of this.pending.values()) clearTimeout(t);
    vscode.Disposable.from(...this.subscriptions).dispose();
  }

  async facts(): Promise<ProjectFacts> {
    this.ready ??= this.readAll();
    await this.ready;
    return this.merged ??= mergeFacts(this.byFile.values());
  }

  private async readAll() {
    const uris = await vscode.workspace.findFiles(FILES, '**/{node_modules,.git}/**', MOST_FILES);
    await Promise.all(uris.map(uri => this.read(uri)));
  }

  private readSoon(uri: vscode.Uri, doc?: vscode.TextDocument) {
    if (!/\.(mcfunction|json)$/.test(uri.path)) return;
    const key = uri.toString();
    clearTimeout(this.pending.get(key));
    this.pending.set(key, setTimeout(() => {
      this.pending.delete(key);
      void this.read(uri, doc);
    }, DELAY));
  }

  private forget(uri: vscode.Uri) {
    this.byFile.delete(uri.toString());
    this.merged = undefined;
  }

  private async read(uri: vscode.Uri, doc?: vscode.TextDocument) {
    const path = uri.path;
    const id = idOfFile(path);
    const lang = /\/assets\/[^/]+\/lang\/en_us\.json$/.test(path);
    if (!path.endsWith('.mcfunction') && !id && !lang) return;
    let facts = emptyFacts();
    try {
      const text = doc?.getText() ?? new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
      if (path.endsWith('.mcfunction')) facts = factsOfFunction(text);
      if (lang) facts.lang = Object.keys(JSON.parse(text) as object);
    } catch {
      // Unreadable for now; the next change reads it again.
    }
    if (id) facts[id.kind].push(id.id);
    this.byFile.set(uri.toString(), facts);
    this.merged = undefined;
  }
}
