import * as vscode from 'vscode';
import { editorOf } from './erLinks.ts';
import { type Editor, EDITORS } from './usage/core.ts';

/** The custom editor that shows a JSON file with the editor for it. */
export const JSON_VIEW = 'datapackTexter.json';

/**
 * The editors (text components, the calculator, items and recipes) share one window: whichever opens first makes it,
 * and the other opens its tabs beside.
 */

/** The editor of a tab. */
export function editorKind(tab: vscode.Tab): Editor | undefined {
  // VS Code puts a prefix of its own before the type.
  const input = tab.input;
  if (input instanceof vscode.TabInputCustom && input.viewType === JSON_VIEW) { const command = editorOf(input.uri.path)?.command; return command === 'datapackTexter.openCalculator' ? 'calculator' : EDITORS.find((e) => command === `datapackTexter.${e}.edit`); }
  // Biome SourcER is a part of DimensionER.
  if (input instanceof vscode.TabInputWebview && input.viewType.endsWith('datapackTexter.biomeSources')) return 'dimensions';
  return input instanceof vscode.TabInputWebview ? EDITORS.find(e => input.viewType.endsWith('datapackTexter.' + e)) : undefined;
}
/** These are among them, but are not counted: the server of the statistics does not know them. */
const UNCOUNTED = ['packPresets', 'damages'].map((e) => 'datapackTexter.' + e);
export const isEditorTab = (tab: vscode.Tab) => { const { input } = tab; return editorKind(tab) !== undefined || (input instanceof vscode.TabInputCustom && input.viewType === JSON_VIEW) || (input instanceof vscode.TabInputWebview && UNCOUNTED.some((e) => input.viewType.endsWith(e))); };

/** Where the tabs of the editors are, if there are any. */
export function editorColumn(): vscode.ViewColumn | undefined {
  const groups = vscode.window.tabGroups.all.filter(g => g.tabs.some(isEditorTab));
  // Prefer one that shows an editor now.
  return (groups.find(g => g.isActive && g.activeTab && isEditorTab(g.activeTab))
    ?? groups.find(g => g.activeTab && isEditorTab(g.activeTab)) ?? groups[0])?.viewColumn;
}
