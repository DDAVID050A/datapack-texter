/**
 * What the editors have and have not saved yet, by file. An editor of a part of a file (a number of a predicate, a
 * condition of an enchantment) learns from it at once that its part was removed in the editor of the whole, before
 * that is saved, and that it is back when the removal is undone.
 */
import { followPart, type JsonPath } from './computer/part.ts';

const held = new Map<object, Record<string, unknown>>();
const listeners = new Set<(key: string) => void>();

/** The key of a file, or of the command on a line of it. */
export const draftKey = (file: { toString(): string }, line?: number) => file.toString() + (line === undefined ? '' : `#${line}`);

export const drafts = {
  /** The unsaved JSON of an editor, by key; nothing when it is saved or closed. */
  set(owner: object, files: Record<string, unknown>) {
    const before = held.get(owner) ?? {};
    if (Object.keys(files).length) held.set(owner, files); else held.delete(owner);
    for (const key of new Set([...Object.keys(before), ...Object.keys(files)])) for (const f of listeners) f(key);
  },
  onDidChange(f: (key: string) => void) {
    listeners.add(f);
    return { dispose: () => { listeners.delete(f); } };
  },
  has: (key: string) => [...held.values()].some((files) => key in files),
  /** Whether the part at a path, which is `known` in the file, is gone in what another editor has not saved. */
  gone: (key: string, path: JsonPath, known: unknown, valid?: (v: unknown) => boolean, self?: object) =>
    [...held].some(([owner, files]) => owner !== self && key in files && !followPart(files[key], path, known, valid)),
};
