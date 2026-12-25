/**
 * How much each editor is used: kept on the computer for the day, and sent once the day is over. Nothing of VS Code
 * here. The server (telemetry/worker.ts) reads reports with the same code, so what is written here is all there is.
 */
export const EDITORS = ['text', 'calculator', 'items', 'recipes', 'advancements', 'enchantments', 'predicates', 'modifiers'] as const;
export type Editor = (typeof EDITORS)[number];

/** All that is sent. The server adds the country the request came from, and the day. */
export interface Report {
  /** Of the extension. */
  version: string;
  /** Of the extension, as ko_kr. */
  language: string;
  editors: Partial<Record<Editor, { opens: number; minutes: number }>>;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const only = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).every((k) => keys.includes(k));

/** A report, when it is one and nothing else is in it. */
export function readReport(v: unknown): Report | undefined {
  if (!isObject(v) || !only(v, ['version', 'language', 'editors']) || !isObject(v.editors) || !only(v.editors, EDITORS)) return undefined;
  if (typeof v.version !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v.version)) return undefined;
  if (typeof v.language !== 'string' || !/^[a-z]{2,3}_[a-z]{2,4}$/.test(v.language)) return undefined;
  const uses = Object.values(v.editors);
  if (!uses.length || !uses.every((u) => isObject(u) && only(u, ['opens', 'minutes']) && count(u.opens, 10_000) && count(u.minutes, 1440))) return undefined;
  return v as unknown as Report;
}

interface Day { day: string; editors: Partial<Record<Editor, { opens: number; seconds: number }>> }
interface Memory { get<T>(key: string, fallback: T): T; update(key: string, value: unknown): Thenable<void> }

const KEY = 'usage';
/** Days that could not be sent are given up after a week of use. */
const KEPT = 7;

export class Usage {
  constructor(
    private readonly memory: Memory,
    private readonly about: () => { version: string; language: string },
    /** True when the server has it, or will never take it. */
    private readonly send: (report: Report) => Promise<boolean>,
    private readonly today = () => new Date().toISOString().slice(0, 10),
  ) {}

  private days(): Day[] {
    const v = this.memory.get<unknown>(KEY, []);
    return Array.isArray(v) ? (v as Day[]).filter((d) => isObject(d) && typeof d.day === 'string' && isObject(d.editors)) : [];
  }

  async add(editor: Editor, opens: number, seconds: number) {
    const days = this.days(), day = this.today();
    let now = days.find((d) => d.day === day);
    if (!now) days.push((now = { day, editors: {} }));
    const use = now.editors[editor] ?? { opens: 0, seconds: 0 };
    now.editors = { ...now.editors, [editor]: { opens: use.opens + opens, seconds: use.seconds + seconds } };
    await this.memory.update(KEY, days.slice(-KEPT));
  }

  forget() { return this.memory.update(KEY, undefined); }

  private sending = false;
  /** Sends the days that are over. */
  async sendPast() {
    if (this.sending) return;
    this.sending = true;
    try {
      for (const past of this.days().filter((d) => d.day < this.today())) {
        // Taken out first: another window of VS Code does not send it too.
        await this.memory.update(KEY, this.days().filter((d) => d.day !== past.day));
        const editors = Object.fromEntries(Object.entries(past.editors).map(([k, u]) => [k, { opens: Math.min(10_000, u.opens), minutes: Math.min(1440, Math.round(u.seconds / 60)) }]));
        const report = readReport({ ...this.about(), editors });
        if (!report || await this.send(report).catch(() => false)) continue;
        await this.memory.update(KEY, [past, ...this.days()].slice(-KEPT));
        return;
      }
    } finally {
      this.sending = false;
    }
  }
}
