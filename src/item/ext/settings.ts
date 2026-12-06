import * as vscode from 'vscode';

/**
 * The settings of the item component editor, `datapackTexter.items.*`. Someone who set one in Item ComponentER,
 * which this editor came from, keeps that value until they set the new one.
 */
export type ItemSetting = 'version' | 'openIn' | 'codeLens' | 'completion' | 'hover' | 'diagnostics' | 'hints' | 'tooltipFont';

/** Where each one was in Item ComponentER. */
const OLD: Record<ItemSetting, string> = {
	version: 'version', openIn: 'openLocation', codeLens: 'codeLens.enable', completion: 'completion.enable',
	hover: 'hover.enable', diagnostics: 'diagnostics.enable', hints: 'diagnostics.hints', tooltipFont: 'tooltipFont',
};

export const SECTION = 'datapackTexter.items';

export function itemSetting<T>(name: ItemSetting, fallback: T, uri?: vscode.Uri): T {
	const config = vscode.workspace.getConfiguration(SECTION, uri);
	const set = config.inspect<T>(name);
	if (set?.workspaceFolderValue !== undefined || set?.workspaceValue !== undefined || set?.globalValue !== undefined) return config.get<T>(name, fallback);
	const old = vscode.workspace.getConfiguration('itemComponenter', uri).get<unknown>(OLD[name]);
	if (name === 'openIn' && (old === 'newWindow' || old === 'beside')) return (old === 'newWindow' ? 'window' : 'beside') as T;
	if (name !== 'openIn' && old !== undefined && typeof old === typeof fallback) return old as T;
	return config.get<T>(name, fallback);
}

export const affectsItems = (e: vscode.ConfigurationChangeEvent) => e.affectsConfiguration(SECTION) || e.affectsConfiguration('itemComponenter');
