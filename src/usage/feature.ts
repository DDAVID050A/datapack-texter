/**
 * Usage statistics: the country, the language and how much each editor is used, once a day, without anything that tells
 * who sent them. Only of those who agreed (`datapackTexter.telemetry`), and not while the telemetry of VS Code is off:
 * nothing is counted before.
 */
import * as vscode from 'vscode';
import { editorKind } from '../editorTabs.ts';
import { language, t } from '../lang.ts';
import { type Editor, EDITORS, Usage } from './core.ts';

/** The server of telemetry/. Without one, nothing is counted or sent. */
const SERVER: string = 'https://datapack-texter-usage.datapack-texter.workers.dev/';
const ABOUT = 'https://github.com/DDAVID050A/datapack-texter#usage-statistics';
const STEP = 15;

export function registerUsage(ctx: vscode.ExtensionContext) {
  // What is tried out while the extension is developed is no use of it.
  if (!SERVER || ctx.extensionMode !== vscode.ExtensionMode.Production) return;
  const setting = () => vscode.workspace.getConfiguration('datapackTexter');
  const allowed = () => vscode.env.isTelemetryEnabled && setting().get<boolean>('telemetry', false) === true;
  const usage = new Usage(ctx.globalState, () => ({ version: String(ctx.extension.packageJSON.version), language: language() }), async (report) => {
    const answer = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(report), signal: AbortSignal.timeout(10_000) });
    // Refused as it is: sending it again would not help.
    return answer.ok || answer.status === 400;
  });

  /** Asked once, when an editor opens for the first time. Closing the question is no yes. */
  const ASKED = 'usageAsked';
  async function ask() {
    if (!vscode.env.isTelemetryEnabled || ctx.globalState.get(ASKED) || setting().inspect('telemetry')?.globalValue !== undefined) return;
    await ctx.globalState.update(ASKED, true);
    const yes = t('usage.agree'), no = t('usage.decline'), more = t('usage.more');
    let answer: string | undefined;
    do {
      answer = await vscode.window.showInformationMessage(t('usage.ask'), yes, no, more);
      if (answer === more) await vscode.env.openExternal(vscode.Uri.parse(ABOUT));
    } while (answer === more);
    if (answer) await setting().update('telemetry', answer === yes, vscode.ConfigurationTarget.Global);
  }

  const count = () => {
    const tabs = vscode.window.tabGroups.all.flatMap((g) => g.tabs).map(editorKind);
    return new Map(EDITORS.map((e) => [e, tabs.filter((x) => x === e).length]));
  };
  let open = count();
  let settle: ReturnType<typeof setTimeout> | undefined;
  /** Counted a moment later: a tab that moves to another window closes and opens. */
  const tabsChanged = () => {
    clearTimeout(settle);
    settle = setTimeout(async () => {
      const before = open;
      open = count();
      const opened = [...open].map(([editor, n]) => [editor, n - (before.get(editor) ?? 0)] as const).filter(([, n]) => n > 0);
      if (!allowed()) { if (opened.length) void ask(); return; }
      for (const [editor, n] of opened) await usage.add(editor, n, 0);
    }, 1000);
  };

  /** Seconds not written down yet. */
  const spent = new Map<Editor, number>();
  let steps = 0;
  const tick = async () => {
    if (!allowed()) { spent.clear(); return; }
    const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
    const editor = vscode.window.state.focused && tab ? editorKind(tab) : undefined;
    if (editor) spent.set(editor, (spent.get(editor) ?? 0) + STEP);
    if (++steps % (60 / STEP)) return;
    for (const [e, seconds] of [...spent]) { spent.delete(e); await usage.add(e, 0, seconds); }
    await usage.sendPast();
  };
  const timer = setInterval(() => void tick().catch(console.error), STEP * 1000);

  const forget = () => { if (!allowed()) { spent.clear(); void usage.forget(); } };
  forget();
  ctx.subscriptions.push(
    new vscode.Disposable(() => { clearInterval(timer); clearTimeout(settle); }),
    vscode.window.tabGroups.onDidChangeTabs((e) => { if (e.opened.length || e.closed.length) tabsChanged(); }),
    vscode.window.tabGroups.onDidChangeTabGroups(tabsChanged),
    vscode.env.onDidChangeTelemetryEnabled(forget),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('datapackTexter.telemetry')) forget(); }),
  );
}
