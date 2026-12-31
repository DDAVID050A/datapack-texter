/**
 * How much each editor is used: kept on the computer for half an hour, and sent then. Nothing of VS Code
 * here. The server (telemetry/worker.ts) reads reports with the same code, so what is written here is all there is.
 */
export const EDITORS = ['text', 'calculator', 'items', 'recipes', 'advancements', 'enchantments', 'predicates', 'modifiers', 'filters', 'dialogs', 'loots', 'tags', 'dimensionTypes', 'noises', 'densities', 'noiseSettings', 'dimensions', 'biomes', 'features', 'carvers', 'structures', 'presets', 'timelines', 'seeds', 'worldPredicates', 'perf'] as const;
export type Editor = (typeof EDITORS)[number];

/** All that is sent. The server adds the country the request came from, and the day. */
export interface Report {
  /** Of the extension. */
  version: string;
  /** Of the extension, as ko_kr. */
  language: string;
  /** The first report of the day: only that one counts as a day of use. Before 1.11.2 there was one a day, without it. */
  first?: boolean;
  /** `first`: the first report of the day with that editor. */
  editors: Partial<Record<Editor, { opens: number; minutes: number; first?: boolean }>>;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const flag = (v: unknown) => v === undefined || typeof v === 'boolean';
const only = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).every((k) => keys.includes(k));

/** A report, when it is one and nothing else is in it. */
export function readReport(v: unknown): Report | undefined {
  if (!isObject(v) || !only(v, ['version', 'language', 'first', 'editors']) || !flag(v.first) || !isObject(v.editors) || !only(v.editors, EDITORS)) return undefined;
  if (typeof v.version !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v.version)) return undefined;
  if (typeof v.language !== 'string' || !/^[a-z]{2,3}_[a-z]{2,4}$/.test(v.language)) return undefined;
  const uses = Object.values(v.editors);
  if (!uses.length || !uses.every((u) => isObject(u) && only(u, ['opens', 'minutes', 'first']) && flag(u.first) && count(u.opens, 10_000) && count(u.minutes, 1440))) return undefined;
  return v as unknown as Report;
}

/** `day`: when it began, as 2026-12-25T14:07; a day alone was kept before 1.11.2. */
interface Part { day: string; editors: Partial<Record<Editor, { opens: number; seconds: number }>> }
interface Memory { get<T>(key: string, fallback: T): T; update(key: string, value: unknown): Thenable<void> }

const KEY = 'usage';
/** What was told today: the day, and the editors in it. */
const TOLD = 'usageTold';
/** Sent after this long, from the first use on: not at the same minute for all. */
export const EVERY = 30 * 60_000;
/** What could not be sent is given up after a week. */
const KEPT = 7 * 86_400_000;

export class Usage {
  constructor(
    private readonly memory: Memory,
    private readonly about: () => { version: string; language: string },
    /** True when the server has it, or will never take it. */
    private readonly send: (report: Report) => Promise<boolean>,
    private readonly now = () => Date.now(),
  ) {}

  private parts(): Part[] {
    const v = this.memory.get<unknown>(KEY, []);
    return Array.isArray(v) ? (v as Part[]).filter((d) => isObject(d) && typeof d.day === 'string' && isObject(d.editors) && this.now() - this.began(d) < KEPT) : [];
  }
  private began(p: Part) { return Date.parse(p.day.length > 10 ? p.day + 'Z' : p.day) || 0; }
  private over(p: Part) { return this.now() - this.began(p) >= EVERY; }

  async add(editor: Editor, opens: number, seconds: number) {
    const parts = this.parts();
    let now = parts.find((p) => !this.over(p));
    if (!now) parts.push((now = { day: new Date(this.now()).toISOString().slice(0, 16), editors: {} }));
    const use = now.editors[editor] ?? { opens: 0, seconds: 0 };
    now.editors = { ...now.editors, [editor]: { opens: use.opens + opens, seconds: use.seconds + seconds } };
    await this.memory.update(KEY, parts);
  }

  async forget() { await this.memory.update(KEY, undefined); await this.memory.update(TOLD, undefined); }

  private sending = false;
  /** Sends what is half an hour old, together with what could not be sent before. */
  async sendPast() {
    if (this.sending) return;
    this.sending = true;
    try {
      const past = this.parts().filter((p) => this.over(p));
      if (!past.length) return;
      // Taken out first: another window of VS Code does not send it too.
      await this.memory.update(KEY, this.parts().filter((p) => !this.over(p)));
      const all: Part = { day: past[0].day, editors: {} };
      for (const p of past) for (const [k, u] of Object.entries(p.editors) as [Editor, { opens: number; seconds: number }][]) {
        const sum = all.editors[k] ?? { opens: 0, seconds: 0 };
        all.editors[k] = { opens: sum.opens + u.opens, seconds: sum.seconds + u.seconds };
      }
      const day = new Date(this.now()).toISOString().slice(0, 10);
      const before = this.memory.get<{ day?: unknown; editors?: unknown }>(TOLD, {});
      const told = before.day === day && Array.isArray(before.editors) ? before.editors as string[] : undefined;
      const editors = Object.fromEntries(Object.entries(all.editors).map(([k, u]) => [k, { opens: Math.min(10_000, u.opens), minutes: Math.min(1440, Math.round(u.seconds / 60)), first: !told?.includes(k) }]));
      const report = readReport({ ...this.about(), first: !told, editors });
      if (!report || await this.send(report).catch(() => false)) {
        if (report) await this.memory.update(TOLD, { day, editors: [...new Set([...(told ?? []), ...Object.keys(editors)])] });
        return;
      }
      await this.memory.update(KEY, [all, ...this.parts()]);
    } finally {
      this.sending = false;
    }
  }
}
