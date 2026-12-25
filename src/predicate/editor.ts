/**
 * PredicatER: predicates of a data pack (JSON in a predicate folder) as a tree of conditions, with the form of the
 * chosen one beside it.
 */
import * as vscode from 'vscode';
import * as path from 'node:path';
import type { FormEditorSpec } from '../forms/editor.ts';
import { t } from '../lang.ts';
import type { OpenPredicate } from './protocol.ts';

export const VIEW_TYPE = 'datapackTexter.predicates';
/** Predicate files: JSON in a predicate folder of a namespace, which was predicates before 1.21. */
export const PREDICATE_PATH = /\/data\/[^/]+\/predicates?\/(?:[^/]+\/)*[^/]+\.json$/i;
export const predicateSetting = <T>(name: 'openIn' | 'codeLens', fallback: T) => vscode.workspace.getConfiguration('datapackTexter.predicates').get<T>(name, fallback);

/** namespace:path of a predicate file. */
export function predicateId(file: string): string {
  const m = /\/data\/([^/]+)\/predicates?\/(.+)\.json$/i.exec(file.replace(/\\/g, '/'));
  return m ? `${m[1]}:${m[2]}` : path.basename(file, '.json');
}

/** The file of a predicate in the folders that are open. */
async function fileOf(id: string): Promise<vscode.Uri | undefined> {
  const [, namespace, name] = /^(?:([a-z0-9_.-]+):)?([a-z0-9_./-]+)$/.exec(id) ?? [];
  if (!name) return undefined;
  const found = await vscode.workspace.findFiles(`**/data/${namespace ?? 'minecraft'}/{predicate,predicates}/${name}.json`, '**/node_modules/**', 2);
  return found[0];
}

export const predicates: FormEditorSpec<OpenPredicate> = {
  viewType: VIEW_TYPE,
  section: 'datapackTexter.predicates',
  icon: 'predicates',
  page: 'predicate',
  files: '**/{predicate,predicates}/**/*.json',
  id: predicateId,
  // Before 26.3, a predicate may be a list of conditions.
  accepts: (json) => typeof json === 'object' && json !== null,
  refuses: (json) => (json === null || json === undefined ? t('predicate.needsOne') : undefined),
  // The texts of what all editors have are those of the enchantment editor.
  prefixes: ['enchant.', 'predicate.'],
  texts: () => ({
    tabTitle: t('predicate.tabTitle'), removed: t('predicate.removed'), removedSave: t('predicate.removedSave'), notJson: t('predicate.notJson'), saveFailed: t('predicate.saveFailed'),
    askSave: (id) => t('predicate.askSave', id),
  }),
  async receive({ id }) {
    const uri = await fileOf(id);
    if (uri) await vscode.commands.executeCommand('datapackTexter.predicates.edit', uri);
    else void vscode.window.showInformationMessage(t('predicate.notFound', id));
  },
};
