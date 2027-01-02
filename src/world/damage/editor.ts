/** DamagER: damage types of a data pack (JSON in a damage_type folder), the tags they are in, and how much of a damage gets through. */
import * as jsonc from 'jsonc-parser';
import * as vscode from 'vscode';
import { full } from '../../item/core/data.ts';
import { isObj, type Val } from '../../item/core/value.ts';
import { GameAssets } from '../../item/ext/assets.ts';
import { t } from '../../lang.ts';
import { writeNew } from '../../newFile.ts';
import type { WorldEditor } from '../feature.ts';
import { putInto } from '../tagList.ts';
import { type Changes, type TagFiles, valuesIn } from './core.ts';

const FOLDER = 'tags/damage_type', HUD = { heart: 'heart/full', heartHalf: 'heart/half', heartEmpty: 'heart/container', armor: 'armor_full', armorHalf: 'armor_half', armorEmpty: 'armor_empty' };
/** What is to change in tags once the file is saved, also after its tab was closed: then it is asked whether to. */
const changes = new Map<string, Changes>(), closed = new Set<string>();

const placeOf = (uri: vscode.Uri) => { const m = /^(.*?)\/data\/([^/]+)\/damage_type\/(.+)\.json$/.exec(uri.path); return m && { root: m[1], id: `${m[2]}:${m[3]}` }; };
async function filesBelow(uri: vscode.Uri): Promise<vscode.Uri[]> {
  try { return (await Promise.all((await vscode.workspace.fs.readDirectory(uri)).map(async ([name, type]) => { const at = vscode.Uri.joinPath(uri, name); return type & vscode.FileType.Directory ? filesBelow(at) : name.endsWith('.json') ? [at] : []; }))).flat(); } catch { return []; }
}
/** The tags of damage types in the data packs that are open, and in that of the file, which is loaded last. */
async function tagsNear(uri: vscode.Uri): Promise<TagFiles> {
  const root = placeOf(uri)?.root, data = root === undefined ? undefined : uri.with({ path: root + '/data' }), out: TagFiles = {};
  const own = data ? (await Promise.all((await vscode.workspace.fs.readDirectory(data).then((x) => x, () => [] as [string, vscode.FileType][])).filter(([, type]) => type & vscode.FileType.Directory).map(([ns]) => filesBelow(vscode.Uri.joinPath(data, ns, ...FOLDER.split('/')))))).flat() : [];
  const others = (await vscode.workspace.findFiles(`**/data/*/${FOLDER}/**/*.json`, '**/{node_modules,.git}/**', 2000)).filter((u) => root === undefined || !u.path.startsWith(root + '/data/')).sort((a, b) => (a.path < b.path ? -1 : 1));
  for (const [list, isOwn] of [[others, false], [own, true]] as const) for (const u of list) {
    const m = /\/data\/([^/]+)\/tags\/damage_type\/(.+)\.json$/.exec(u.path);
    if (!m) continue;
    try {
      const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === u.toString()), json = jsonc.parse(open?.getText() ?? Buffer.from(await vscode.workspace.fs.readFile(u)).toString('utf8'), [], { allowTrailingComma: true }) as Val;
      (out[`${m[1]}:${m[2]}`] ??= []).push({ own: isOwn, replace: isObj(json) && json.replace === true, values: valuesIn(json) });
    } catch { /* It is gone. */ }
  }
  return out;
}

export const damages: WorldEditor = {
  kind: 'damages',
  folder: 'damage_type',
  page: 'damage',
  prefix: 'damage.',
  lens: () => t('damage.lens'),
  openFirst: () => t('damage.openFirst'),
  texts: () => ({ tabTitle: t('damage.tabTitle'), removed: t('damage.removed'), removedSave: t('damage.removedSave'), notJson: t('damage.notJson'), saveFailed: t('damage.saveFailed'), askSave: (id) => t('damage.askSave', id) }),
  async receive(message, file) {
    const key = file.uri.toString();
    if (message.type === 'tags') {
      // Those of a tab that is gone, and was not saved, are not for the next one.
      if (closed.delete(key)) changes.delete(key);
      file.post({ type: 'tags', files: await tagsNear(file.uri), changes: changes.get(key) });
    }
    if (message.type === 'changes') { const now = message.changes as Changes | undefined; if (now) changes.set(key, now); else changes.delete(key); }
    if (message.type === 'openTag') await vscode.commands.executeCommand('datapackTexter.tags.editId', 'damage_type', String(message.id), file.uri);
    if (message.type === 'hud') {
      const game = await GameAssets.open(String(message.version));
      try { file.post({ type: 'hud', hud: Object.fromEntries(await Promise.all(Object.entries(HUD).map(async ([k, p]) => [k, (await game.texture(`assets/minecraft/textures/gui/sprites/hud/${p}.png`))?.uri]))) }); } finally { game.close(); }
    }
  },
  closed: (uri) => { closed.add(uri.toString()); },
  async saving({ uri, post }) {
    const key = uri.toString(), now = changes.get(key), place = placeOf(uri);
    if (!now || !place) return;
    for (const [tag, on] of Object.entries(now)) {
      const [ns, name] = full(tag).split(':'), at = uri.with({ path: `${place.root}/data/${ns}/${FOLDER}/${name}.json` });
      if (await vscode.workspace.fs.stat(at).then(() => true, () => false)) await putInto(at, place.id, on);
      else if (on) await writeNew(at, { values: [place.id] });
    }
    if (changes.get(key) === now) changes.delete(key);
    post({ type: 'tags', files: await tagsNear(uri) });
  },
};
