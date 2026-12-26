import * as vscode from 'vscode';
import { type Editor, EDITORS } from './usage/core.ts';

/**
 * The editors (text components, the calculator, items and recipes) share one window: whichever opens first makes it,
 * and the other opens its tabs beside.
 */

/** The editor of a tab. */
export function editorKind(tab: vscode.Tab): Editor | 'filters' | 'dialogs' | undefined {
  // VS Code puts a prefix of its own before the type.
  const input = tab.input;
  return input instanceof vscode.TabInputWebview ? ([...EDITORS, 'filters', 'dialogs'] as const).find(e => input.viewType.endsWith('datapackTexter.' + e)) : undefined;
}
export const isEditorTab = (tab: vscode.Tab) => editorKind(tab) !== undefined;

/** Where the tabs of the editors are, if there are any. */
export function editorColumn(): vscode.ViewColumn | undefined {
  const groups = vscode.window.tabGroups.all.filter(g => g.tabs.some(isEditorTab));
  // Prefer one that shows an editor now.
  return (groups.find(g => g.isActive && g.activeTab && isEditorTab(g.activeTab))
    ?? groups.find(g => g.activeTab && isEditorTab(g.activeTab)) ?? groups[0])?.viewColumn;
}
