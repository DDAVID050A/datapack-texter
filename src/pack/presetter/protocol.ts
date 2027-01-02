import type { Language } from '../../langCodes.ts';
import type { Preset } from './core.ts';

export interface PackState {
  name: string;
  file: string;
  /** The newest version the pack is for. */
  version: string;
  presets: Preset[];
  /** The namespaces, and the folders each of them has. */
  namespaces: Record<string, string[]>;
}
export type ToPage =
  | { type: 'init'; texts: { lang: Language; own: Record<string, string>; english: Record<string, string> }; uri: string; state: PackState }
  | { type: 'state'; state: PackState; /** The namespace that was made just now. */ made?: string }
  | { type: 'failed'; why: string };
export type ToExtension = { type: 'ready' } | { type: 'namespace'; name: string } | { type: 'add'; namespace: string; ids: string[] } | { type: 'reveal' };
