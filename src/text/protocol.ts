import type { Run } from './component.ts';
import type { Layout } from './format.ts';

/** Messages between the extension and the text component editor. */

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
  | { type: 'copied' }
  | { type: 'conflict' }
  /** The component is gone from the file or no longer readable. */
  | { type: 'lost' };

export type FromTextWebview =
  | { type: 'ready' }
  /** The page's content, on one line; null when it is the same as in the file. */
  | { type: 'draft'; revision: number; source: string | null }
  | { type: 'save'; revision: number; source: string | null }
  | { type: 'copy'; text: string }
  | { type: 'showSource' };
