import type { Language } from '../langCodes.ts';
import type { Tip } from './advice.ts';
import type { Report } from './core.ts';
import type { Attribution } from './functions.ts';

interface Texts { lang: Language; own: Record<string, string>; english: Record<string, string> }
/** A profile that was found on the computer. */
export interface Recent { file: string; /** Of the world, or of the file when it does not tell. */ name: string; time: number; size: number }
/** A profile that is open. `functions` is for each of its parts, and `tips` for each command. */
export interface Opened { file: string; name: string; time: number; report: Report; functions: Attribution[]; tips: Record<string, Tip[]>; /** Whether any function file is there. */ files: number }
export type ToPage = { type: 'init'; texts: Texts; recent: Recent[]; how: string } | { type: 'recent'; recent: Recent[] } | { type: 'opened'; as: 'main' | 'other'; is: Opened } | { type: 'loading'; as: 'main' | 'other' } | { type: 'failed'; as: 'main' | 'other'; why: string } | { type: 'copied' } | { type: 'code'; id: string; /** None when no file of it is there. */ text?: string };
export type ToExtension = { type: 'ready'; file?: string; other?: string } | { type: 'open'; as: 'main' | 'other'; file?: string } | { type: 'goto'; file: string; line: number } | { type: 'reveal'; file: string } | { type: 'copy'; text: string } | { type: 'code'; id: string };
