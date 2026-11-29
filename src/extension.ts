import * as vscode from 'vscode';
import { registerTextComponents } from './text/feature.ts';

export function activate(context: vscode.ExtensionContext) {
  registerTextComponents(context);
}

export function deactivate() {}
