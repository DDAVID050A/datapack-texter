// Messages of the page of the predicate editor, beside those of every editor of forms.
import type { ToExtension as Common } from '../forms/protocol.ts';
export type { FileState, ToPage } from '../forms/protocol.ts';

/** Opens another predicate, one that a condition refers to. */
export interface OpenPredicate { type: 'openPredicate'; id: string }
export type ToExtension = Common | OpenPredicate;
