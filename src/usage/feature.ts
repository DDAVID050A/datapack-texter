/**
 * Usage statistics: the country, the language and how much each editor is used, every half an hour of use, without anything that tells
 * who sent them. Follows the telemetry of VS Code: nothing is counted or sent while that is off, or while
 * `datapackTexter.telemetry` is.
 */
import * as vscode from 'vscode';
import { editorKind } from '../editorTabs.ts';
import { language, t } from '../lang.ts';
import { post } from '../net.ts';
import { type Editor, EDITORS, Usage } from './core.ts';

/** The server of telemetry/. Without one, nothing is counted or sent. */
const SERVER: string = 'https://datapack-texter-usage.datapack-texter.workers.dev/';
const ABOUT = 'https://github.com/DDAVID050A/datapack-texter#usage-statistics';
const STEP = 15;

export function registerUsage(ctx: vscode.ExtensionContext) {
  // What is tried out while the extension is developed is no use of it.
  if (!SERVER || ctx.extensionMode !== vscode.ExtensionMode.Production) return;
  const setting = () => vscode.workspace.getConfiguration('datapackTexter');
  /** What the user set, if anything. */
  const chosen = () => setting().inspect<boolean>('telemetry')?.globalValue;
  // 1.9.0 asked first, and said that closing the question is no yes: that still holds.
  const allowed = () => vscode.env.isTelemetryEnabled && (chosen() ?? !ctx.globalState.get('usageAsked'));
  const usage = new Usage(ctx.globalState, () => ({ version: String(ctx.extension.packageJSON.version), language: language() }), async (report) => {
    const { status } = await post(SERVER, JSON.stringify(report));
    // Refused as it is (400): sending it again would not help.
    return (status >= 200 && status < 300) || status === 400;
  });

  /** Said once, when an editor opens for the first time, and before anything is sent. Up to 1.11.1 it said once a day. */
  const NOTICE = 'usageNotice30';
  const told = () => chosen() === true || !!ctx.globalState.get(NOTICE);
  async function notice() {
    if (told()) return;
    await ctx.globalState.update(NOTICE, true);
    const more = t('usage.more'), off = t('usage.turnOff');
    const answer = await vscode.window.showInformationMessage(t('usage.notice'), more, off);
    if (answer === more) await vscode.env.openExternal(vscode.Uri.parse(ABOUT));
    if (answer === off) await setting().update('telemetry', false, vscode.ConfigurationTarget.Global);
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
      if (!allowed()) return;
      for (const [editor, n] of opened) await usage.add(editor, n, 0);
      if (opened.length) void notice();
    }, 1000);
  };

  /** Seconds not written down yet. */
  const spent = new Map<Editor, number>();
  let steps = 0;
  const tick = async () => {
    if (!allowed()) { spent.clear(); return; }
    const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
    const editor = vscode.window.state.focused && tab ? EDITORS.find((e) => e === editorKind(tab)) : undefined;
    if (editor) spent.set(editor, (spent.get(editor) ?? 0) + STEP);
    if (++steps % (60 / STEP)) return;
    for (const [e, seconds] of [...spent]) { spent.delete(e); await usage.add(e, 0, seconds); }
    if (told()) await usage.sendPast();
  };
  const timer = setInterval(() => void tick().catch(console.error), STEP * 1000);

  const forget = () => { if (!allowed()) { spent.clear(); void usage.forget(); } };
  forget();
  ctx.subscriptions.push(
    new vscode.Disposable(() => { clearInterval(timer); clearTimeout(settle); }),
    vscode.window.tabGroups.onDidChangeTabs((e) => { if (e.opened.length || e.closed.length) tabsChanged(); }),
    vscode.window.tabGroups.onDidChangeTabGroups(tabsChanged),
    vscode.env.onDidChangeTelemetryEnabled(forget),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('datapackTexter.telemetry')) return;
      // An answer of its own, also when it is the default again.
      void ctx.globalState.update('usageAsked', undefined);
      forget();
    }),
  );
}
