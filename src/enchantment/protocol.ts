// Messages of the page of the enchantment editor, beside those of every editor of forms.
import type { ToExtension as Common } from '../forms/protocol.ts';
export type { FileState, ToPage } from '../forms/protocol.ts';

/** Opens the description in the text component editor; saved first if need be. */
export interface EditDescription { type: 'editDescription' }
export type ToExtension = Common | EditDescription;
