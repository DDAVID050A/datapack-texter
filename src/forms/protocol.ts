// Messages between an editor of forms and its page.
import type { RawData } from '../item/core/data.ts';

/** The file as it is now. */
export interface FileState {
  /** Its address, which the page keeps to be opened again after a restart. */
  uri: string;
  /** What may stand there, when it is a condition inside of another file. */
  root?: 'predicate' | 'ref' | 'list' | 'item' | 'components' | 'modifier' | 'functions' | 'dialog' | 'loot';
  /** The condition is in a command, whose parts the other editors cannot open. */
  inCommand?: boolean;
  /** `line`: its line starts with $, so $(name) is filled when the function runs; `head`: there is one before the part. */
  macro?: { line: boolean; head: boolean };
  /** The JSON of the file; undefined when it is empty or cannot be read. */
  saved?: unknown;
  /** The text of the file, shown below the editor. */
  text: string;
  empty: boolean;
  /** Why the file cannot be edited: the file is not JSON, or it is gone. */
  error?: string;
  /** Where the file is, such as data/example/enchantment/lifesteal.json. */
  file: string;
  /** The ID of the file, such as example:lifesteal. */
  id: string;
  /** The Minecraft version the datapack is for, as the version picker shows it. */
  version: string;
  choice: { setting: string; auto: { version: string; fromPack: boolean } };
}

export type ToPage =
  | ({ type: 'init'; texts: { lang: string; own: Record<string, string>; english: Record<string, string> }; raw: RawData; namespacedIds: boolean; pending?: unknown; conflict: boolean } & FileState)
  | ({ type: 'update'; conflict: boolean } & FileState)
  | ({ type: 'saved' } & FileState)
  | { type: 'saveFailed' }
  /** What the datapacks of the workspace name (see projectLists.ts), for the forms to suggest. */
  | { type: 'names'; names: Record<string, string[]> };

export type ToExtension =
  | { type: 'ready' }
  /** The file as the page has it, while it differs from the file. */
  | { type: 'dirty'; dirty: boolean; json?: unknown }
  | { type: 'save' }
  | { type: 'showSource' }
  /** Sets datapackTexter.minecraftVersion, as the other editors do. */
  | { type: 'version'; version: string };
