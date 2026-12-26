import * as vscode from 'vscode';

/** The font of the previews that draw as the game does: that of VS Code, or that of the installed game. */
export type PreviewFont = 'editor' | 'minecraft';

const isFont = (v: unknown): v is PreviewFont => v === 'editor' || v === 'minecraft';

/**
 * `datapackTexter.universal.font`, for every editor. Until it is set, what was chosen when it was for the tooltip of an
 * item alone still holds (`datapackTexter.items.tooltipFont`, and that of Item ComponentER before).
 */
export function previewFont(uri?: vscode.Uri): PreviewFont {
  const config = vscode.workspace.getConfiguration('datapackTexter', uri);
  const set = config.inspect<unknown>('universal.font');
  const chosen = [set?.workspaceFolderValue, set?.workspaceValue, set?.globalValue].find(isFont);
  if (chosen) return chosen;
  const old = [config.get<unknown>('items.tooltipFont'), vscode.workspace.getConfiguration('itemComponenter', uri).get<unknown>('tooltipFont')].find(isFont);
  return old ?? 'editor';
}
export const affectsPreviewFont = (e: vscode.ConfigurationChangeEvent) => e.affectsConfiguration('datapackTexter.universal.font') || e.affectsConfiguration('datapackTexter.items.tooltipFont');
