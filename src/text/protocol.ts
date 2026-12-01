import type { Run } from './component.ts';
import type { Layout } from './format.ts';

/** Messages between the extension and the text component editor. */

/** Chosen heights of the output in lines, for commands and for JSON. */
export interface OutputLines { inline?: number; json?: number }
export const MAX_OUTPUT_LINES = 8;
/** How far it grows with its content while no height is chosen. */
export const AUTO_OUTPUT_LINES: Required<OutputLines> = { inline: 4, json: 6 };

export interface SpriteList {
  version: string;
  atlases: { atlas: string; sprites: string[] }[];
  /** Whether pictures can be had: they come from the installed game. */
  images: boolean;
  /** How many to show at once; -1 for all. */
  limit: number;
}
export interface SpriteImage { uri: string; animated: boolean }

export interface TextState {
  /** Changes whenever the extension replaces the content; stale writes are dropped. */
  revision: number;
  title: string;
  detail: string;
  runs: Run[];
  layout: Layout;
  /** Each line of the page is an element of a list, as in item lore. */
  lines: boolean;
  keybinds: string[];
  /** The component as it is in the file, not indented as a whole. */
  source: string;
  /** Unsaved content to show instead, when the page is reloaded. */
  draft?: Run[];
  /** The file's component was changed elsewhere while there is a draft. */
  conflict: boolean;
  outputLines: OutputLines;
  /** True when the user just opened this component. */
  opened: boolean;
}

export type ToTextWebview =
  /** The component moved to another line; nothing else changed. */
  | { type: 'moved'; detail: string }
  | { type: 'state'; state: TextState }
  /** The component was written to the file as this (on one line). */
  | { type: 'saved'; source: string }
  /** The way the component is laid out was changed in the settings. */
  | { type: 'layout'; layout: Layout }
  | { type: 'outputLines'; outputLines: OutputLines }
  | { type: 'sprites'; list: SpriteList }
  /** By "atlas sprite". */
  | { type: 'spriteImages'; images: Record<string, SpriteImage | null> }
  | { type: 'copied' }
  | { type: 'conflict' }
  /** The component is gone from the file or no longer readable. */
  | { type: 'lost' };

export type FromTextWebview =
  | { type: 'ready' }
  /** The page's content, on one line; null when it is the same as in the file. */
  | { type: 'draft'; revision: number; source: string | null }
  | { type: 'save'; revision: number; source: string | null }
  | { type: 'sprites' }
  | { type: 'spriteImages'; sprites: string[] }
  | { type: 'copy'; text: string }
  | { type: 'outputLines'; outputLines: OutputLines }
  | { type: 'showSource' };
