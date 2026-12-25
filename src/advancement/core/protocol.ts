/** Messages between the extension and the page. */
import type { Completions, Question } from '../../text/completions.ts';
import type { NodeData, Point } from './model.ts';

export interface VersionInfo {
  /** Auto or a version, as set. */
  setting: string;
  /** The version in use. */
  version: string;
  /** What Auto means here. */
  auto: string;
  versions: string[];
}

/** IDs the page offers as suggestions, by registry. */
export type Registries = Record<string, string[]>;

export interface Init {
  type: 'init';
  /** The folder of the data pack, for the header. */
  packName: string;
  packPath: string;
  version: VersionInfo;
  nodes: NodeData[];
  positions: Record<string, Point>;
  registries: Registries;
  focus?: string;
  /** The texts of the page (advancement.*) in the language set, and in English for what it does not have. */
  texts: { lang: string; own: Record<string, string>; english: Record<string, string> };
  /** How many pictures a list shows at once (datapackTexter.spriteLimit); -1 for all. */
  spriteLimit: number;
}

/** One file to write: text null removes it. `from` is the ID it had, when renamed. */
export interface Change { id: string; from?: string; text: string | null }

export type ToPage =
  | Init
  /** Files that changed on disk; null json and text '' with `removed` for files that are gone. */
  | { type: 'external'; nodes: NodeData[]; removed: string[] }
  | { type: 'saved'; ok: boolean; message?: string }
  | { type: 'icons'; icons: Record<string, string | null> }
  | { type: 'focus'; id: string }
  | { type: 'version'; version: VersionInfo; registries: Registries }
  | { type: 'command'; name: 'save' | 'undo' | 'redo' }
  | { type: 'completions'; id: number; answer: Completions }
  /** Pictures of tab backgrounds from the installed game, by value; null where there is none. */
  | { type: 'backgroundImages'; images: Record<string, { uri: string; animated: boolean } | null> }
  | { type: 'spriteLimit'; limit: number }
  /** What the datapacks name (scoreboards, storages, …), joined to the registries. */
  | { type: 'names'; names: Registries }
  /** The background of the root of a minecraft: advancement of the game; null when there is none. */
  | { type: 'vanillaRoot'; id: string; background: string | null }
  | { type: 'texts'; texts: { lang: string; own: Record<string, string>; english: Record<string, string> } };

export type FromPage =
  | { type: 'ready' }
  | { type: 'save'; changes: Change[] }
  /** With what would be saved, for the question when the window is closed. */
  | { type: 'dirty'; dirty: boolean; changes: Change[] }
  | { type: 'positions'; positions: Record<string, Point> }
  | { type: 'open'; id: string }
  /** Opens another advancement of the pack in a window of its own. */
  | { type: 'openAdvancement'; id: string }
  | { type: 'icons'; ids: string[] }
  | { type: 'setVersion'; version: string }
  | { type: 'copy'; text: string }
  | { type: 'error'; message: string }
  /** A list of IDs that inputs complete from. */
  | { type: 'ids'; name: string; ids: string[] }
  | { type: 'complete'; id: number; question: Question }
  /** Opens the icon of the advancement in the item component editor; after the save sent just before. */
  | { type: 'editIcon'; id: string }
  /** Opens conditions in the predicate editor, or exact components in the item component editor; after the save sent just before. */
  | { type: 'editPredicate'; id: string; path: (string | number)[]; root: 'predicate' | 'ref' | 'list' | 'item' | 'components' | 'exact' }
  /** Pictures of these tab backgrounds. */
  | { type: 'backgroundImages'; values: string[] }
  /** The tab background of a minecraft: advancement that is not in the datapack: that of its root in the game. */
  | { type: 'vanillaRoot'; id: string }
  /** These advancements, the parents of this one, are checked to be in the datapack still. */
  | { type: 'verify'; ids: string[] }
  /** Opens the title or the description of the display in the text component editor; after the save sent just before. */
  | { type: 'editText'; id: string; key: 'title' | 'description' };
