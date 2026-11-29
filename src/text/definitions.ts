import * as vscode from 'vscode';
import fs from 'node:fs';
import { Schema } from './schema.ts';

/** Definitions are one file per Minecraft version; see tools/update-definitions.mjs. */

const SETTING = 'datapackTexter.minecraftVersion';
const DEFAULT = '26.3';
const loaded = new Map<string, Schema>();

export function definitionsFor(extensionUri: vscode.Uri): Schema {
  const version = vscode.workspace.getConfiguration().get<string>(SETTING, DEFAULT);
  return load(extensionUri, version) ?? load(extensionUri, DEFAULT)!;
}

function load(extensionUri: vscode.Uri, version: string): Schema | undefined {
  const known = loaded.get(version);
  if (known) return known;
  // The setting is free text in settings.json; only accept a version.
  if (/^\d+(\.\d+)+$/.test(version)) {
    try {
      const file = vscode.Uri.joinPath(extensionUri, 'definitions', version + '.json').fsPath;
      const schema = new Schema(JSON.parse(fs.readFileSync(file, 'utf8')));
      loaded.set(version, schema);
      return schema;
    } catch (e) {
      if (version === DEFAULT) throw e;
    }
  }
  void vscode.window.showWarningMessage(vscode.l10n.t('The definitions for Minecraft {0} could not be loaded.', version));
  loaded.set(version, load(extensionUri, DEFAULT)!); // say it once
  return loaded.get(version);
}

export function onDidChangeVersion(listener: () => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration(e => { if (e.affectsConfiguration(SETTING)) listener(); });
}
