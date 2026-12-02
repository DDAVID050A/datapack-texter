import * as vscode from 'vscode';
import { initLanguage } from './l10n.ts';
import { registerTextComponents } from './text/feature.ts';

export function activate(context: vscode.ExtensionContext) {
  initLanguage(context.extensionUri);
  registerTextComponents(context);
}

export function deactivate() {}
