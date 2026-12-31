/** What makes a command slow, told by the command tree of the game (definitions/): its selectors, and what it reads. Nothing of VS Code here. */
import { matchCommand } from '../text/commands.ts';
import type { Schema } from '../text/schema.ts';

export type Tip = /** All entities are looked through, as no type is asked for. */ 'type' | /** The whole data of each entity is made for it. */ 'nbt' | /** The same, by `data` or `if data`. */ 'data';
/** The arguments of a selector, without what is in the brackets of others. */
export function selectorOf(token: string): { kind: string; args: [string, string][] } | undefined {
  const m = /^(@[a-z])(?:\[([^]*)\])?$/.exec(token);
  if (!m) return undefined;
  const args: [string, string][] = [];
  let deep = 0, quote = '', from = 0;
  const rest = m[2] ?? '', put = (to: number) => { const [k, ...v] = rest.slice(from, to).split('='); if (k.trim()) args.push([k.trim(), v.join('=').trim()]); from = to + 1; };
  for (let i = 0; i < rest.length; i++) { const c = rest[i]; if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if ('{['.includes(c)) deep++; else if ('}]'.includes(c)) deep--; else if (c === ',' && !deep) put(i); }
  put(rest.length);
  return { kind: m[1], args };
}
export function tipsOf(command: string, schema: Schema): Tip[] {
  const out = new Set<Tip>(), args = matchCommand(command, schema);
  args.forEach((a, i) => {
    if (a.parser !== 'entity') return;
    const s = selectorOf(command.slice(a.start, a.end));
    if (!s) { if (args[i - 1]?.name === 'entity' && args[i - 2] && /^(get|merge|modify|remove|data|from|entity)$/.test(args[i - 2].name)) out.add('data'); return; }
    if (s.args.some(([k]) => k === 'nbt')) out.add('nbt');
    if ((s.kind === '@e' || s.kind === '@n') && !s.args.some(([k, v]) => k === 'type' && !v.startsWith('!'))) out.add('type');
    // `data get entity`, `if data entity`, `from entity`
    if (args[i - 1]?.name === 'entity' && !args[i - 1].parser && args.slice(Math.max(0, i - 3), i).some((x) => !x.parser && x.name === 'data')) out.add('data');
    else if (args[i - 1]?.name === 'entity' && args[i - 2]?.name === 'from') out.add('data');
  });
  return [...out];
}
/** The function that a command calls, for the button beside it. */
export const callOf = (command: string) => /(?:^|\srun\s)function\s+(#?[a-z0-9_.:/-]+)/.exec(command)?.[1];
