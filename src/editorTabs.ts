import * as vscode from 'vscode';

/**
 * The editors (text components, the calculator, items and recipes) share one window: whichever opens first makes it,
 * and the other opens its tabs beside.
 */

const VIEW_TYPES = ['datapackTexter.text', 'datapackTexter.calculator', 'datapackTexter.items', 'datapackTexter.recipes', 'datapackTexter.advancements', 'datapackTexter.enchantments', 'datapackTexter.predicates', 'datapackTexter.modifiers'];

export function isEditorTab(tab: vscode.Tab): boolean {
  // VS Code puts a prefix of its own before the type.
  return tab.input instanceof vscode.TabInputWebview && VIEW_TYPES.some(type => (tab.input as vscode.TabInputWebview).viewType.endsWith(type));
}

/** Where the tabs of the editors are, if there are any. */
export function editorColumn(): vscode.ViewColumn | undefined {
  const groups = vscode.window.tabGroups.all.filter(g => g.tabs.some(isEditorTab));
  // Prefer one that shows an editor now.
  return (groups.find(g => g.isActive && g.activeTab && isEditorTab(g.activeTab))
    ?? groups.find(g => g.activeTab && isEditorTab(g.activeTab)) ?? groups[0])?.viewColumn;
}
