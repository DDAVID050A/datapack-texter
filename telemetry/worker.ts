/**
 * The server of the usage statistics: a Cloudflare Worker with a D1 database. A report is added to the sums of its day
 * and thrown away. Countries, languages, versions and editors are summed apart: no report, and no combination that may
 * be of one user, is stored. The IP address is never read here. Sums are deleted after a year.
 *   POST /  a report (src/usage/core.ts)
 *   GET  /  the statistics, with STATS_KEY as the password
 */
import { type Editor, readReport } from '../src/usage/core.ts';

interface Statement { bind(...values: unknown[]): Statement; all<T>(): Promise<{ results: T[] }> }
interface Limit { limit(o: { key: string }): Promise<{ success: boolean }> }
interface Env {
  DB: { prepare(sql: string): Statement; batch(all: Statement[]): Promise<unknown> };
  REPORTS: Limit;
  STATISTICS: Limit;
  STATS_KEY?: string;
}

/** The sums of a day: of each country, language, version and editor, and of all (`all`). */
const TABLES = [
  'CREATE TABLE IF NOT EXISTS sums (day TEXT, kind TEXT, name TEXT, reports INTEGER, opens INTEGER, minutes INTEGER, PRIMARY KEY (day, kind, name)) WITHOUT ROWID',
  // The first version kept combinations. They are summed apart and deleted, all at once or not at all.
  'CREATE TABLE IF NOT EXISTS reports (day TEXT, country TEXT, language TEXT, version TEXT, reports INTEGER)',
  'CREATE TABLE IF NOT EXISTS editors (day TEXT, editor TEXT, reports INTEGER, opens INTEGER, minutes INTEGER)',
  ...["'all', ''", "'country', country", "'language', language", "'version', version"].map((x) => `INSERT INTO sums SELECT day, ${x}, SUM(reports), 0, 0 FROM reports WHERE true GROUP BY 1, 3 ${add('excluded')}`),
  `INSERT INTO sums SELECT day, 'editor', editor, SUM(reports), SUM(opens), SUM(minutes) FROM editors WHERE true GROUP BY 1, 3 ${add('excluded')}`,
  'DROP TABLE reports',
  'DROP TABLE editors',
];
function add(x: string) { return `ON CONFLICT DO UPDATE SET reports = reports + ${x}.reports, opens = opens + ${x}.opens, minutes = minutes + ${x}.minutes`; }
let ready = false;
async function tables(env: Env) {
  if (!ready) await env.DB.batch(TABLES.map((x) => env.DB.prepare(x)));
  ready = true;
}

/** Told to anyone, so that it can be seen which reports the server reads: 2 has `first`, and FiltER and DialogER; 3 has LootER, 4 TagER, 5 Dimension TypER, NoisER, DensitER, Noise SettER and DimensionER. */
const FORMAT = '5';
const say = (status: number, text = '', headers: Record<string, string> = {}) => new Response(text || null, { status, headers });
const dayAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

async function take(request: Request, env: Env): Promise<Response> {
  const text = await request.text();
  if (text.length > 2000) return say(413);
  let json: unknown;
  try { json = JSON.parse(text); } catch { return say(400); }
  const report = readReport(json);
  if (!report) return say(400);
  const from = (request as { cf?: { country?: unknown } }).cf?.country;
  const country = typeof from === 'string' && /^[A-Z][A-Z0-9]$/.test(from) ? from : 'XX', day = dayAgo(0);
  // A day of use counts once, however many reports come of it: so the numbers mean the same as when there was one a day.
  const sum = env.DB.prepare(`INSERT INTO sums VALUES (?, ?, ?, ?, ?, ?) ${add('excluded')}`), once = (first?: boolean) => (first === false ? 0 : 1);
  await tables(env);
  await env.DB.batch([
    ...[['all', ''], ['country', country], ['language', report.language], ['version', report.version]].map(([kind, name]) => sum.bind(day, kind, name, once(report.first), 0, 0)),
    ...Object.entries(report.editors).map(([editor, use]) => sum.bind(day, 'editor', editor, once(use.first), use.opens, use.minutes)),
  ]);
  return say(204);
}

// ---- the statistics --------------------------------------------------------------------------------------

const NAMES: Record<Editor, string> = { text: 'TextER', calculator: 'ComputER', items: 'Item ComponentER', recipes: 'RecipER', advancements: 'AdvancementER', enchantments: 'EnchantER', predicates: 'PredicatER', modifiers: 'ModifiER', filters: 'FiltER', dialogs: 'DialogER', loots: 'LootER', tags: 'TagER', dimensionTypes: 'Dimension TypER', noises: 'NoisER', densities: 'DensitER', noiseSettings: 'Noise SettER', dimensions: 'DimensionER', biomes: 'BiomER', features: 'FeaturER', carvers: 'CarvER', structures: 'StructurER', presets: 'PresetER', timelines: 'TimelinER', seeds: 'World AnalyzER', worldPredicates: 'WorldER PredicatER', perf: 'PerfER' };
/** Days the sums are kept. */
const KEPT = 365;
const PERIODS = [7, 30, 90, KEPT];
const html = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const number = (n: number) => n.toLocaleString('ko');
const time = (minutes: number) => (minutes < 60 ? `${number(minutes)}분` : `${number(Math.floor(minutes / 60))}시간 ${minutes % 60}분`);
const regions = new Intl.DisplayNames(['ko'], { type: 'region' });
const country = (code: string) => { if (code === 'XX' || code === 'T1') return '알 수 없음'; try { return `${regions.of(code)} (${code})`; } catch { return code; } };

interface Row { name: string; value: number; more?: string[] }
/** A table whose first number is drawn as a bar too. */
function table(title: string, heads: string[], rows: Row[], text = number): string {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<section><h2>${title}</h2>${rows.length ? `<table><thead><tr>${heads.map((x, i) => `<th${i ? ' class="n"' : ''}${i === 1 ? ' colspan="2"' : ''}>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) =>
    `<tr><th scope="row">${html(r.name)}</th><td class="bar"><i style="width:${(r.value / max) * 100}%"></i></td><td class="n">${text(r.value)}</td>${(r.more ?? []).map((m) => `<td class="n">${m}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>아직 없습니다.</p>'}</section>`;
}

const STYLE = `
:root{color-scheme:light dark;--page:#f7f7f7;--card:#ffffff;--ink:#191919;--muted:#666666;--line:#e7e7e7;--bar:#2a78d6}
@media (prefers-color-scheme:dark){:root{--page:#0f0f0f;--card:#191919;--ink:#efefef;--muted:#9c9c9c;--line:#303030;--bar:#3987e5}}
*{box-sizing:border-box}body{margin:0 auto;max-width:1000px;padding:24px 16px;background:var(--page);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
h1{font-size:1.4em;margin:0 0 12px}h2{font-size:1em;margin:0 0 10px}p{color:var(--muted);margin:0}nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}
nav a{padding:3px 12px;border:1px solid var(--line);border-radius:14px;color:var(--muted);text-decoration:none}nav a[aria-current]{color:var(--ink);border-color:var(--bar)}
.tiles,.two{display:grid;gap:12px;margin-bottom:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}.two{grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
section,.tiles div{padding:14px 16px;border:1px solid var(--line);border-radius:8px;background:var(--card);min-width:0}section{margin-bottom:12px}.two section{margin:0}
.tiles b{display:block;font-size:1.7em;font-weight:600}.tiles span,thead{color:var(--muted)}
table{width:100%;border-collapse:collapse}th{font-weight:400;text-align:left}td,th{padding:4px 10px 4px 0}.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
tbody tr:hover{background:var(--page)}.bar{width:40%}.bar i{display:block;height:10px;min-width:2px;border-radius:0 4px 4px 0;background:var(--bar)}
.days{max-height:320px;overflow:auto}`;

/** The password of the statistics, compared without telling how much of it is right. */
async function mayRead(request: Request, env: Env): Promise<boolean> {
  const given = /^Basic (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!env.STATS_KEY || !given) return false;
  let password: string;
  try { password = atob(given).replace(/^[^:]*:/, ''); } catch { return false; }
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(password), hash(env.STATS_KEY)]);
  return a.reduce((n, x, i) => n | (x ^ b[i]), 0) === 0;
}

async function statistics(url: URL, env: Env): Promise<Response> {
  const asked = Number(url.searchParams.get('days'));
  const days = PERIODS.includes(asked) ? asked : 30, since = dayAgo(days - 1);
  await tables(env);
  interface Sum { name: string; reports: number; opens: number; minutes: number }
  const by = async (kind: string, name = 'name', order = 'reports DESC, name') => (await env.DB.prepare(
    `SELECT ${name} AS name, SUM(reports) AS reports, SUM(opens) AS opens, SUM(minutes) AS minutes FROM sums WHERE day >= ? AND kind = ? GROUP BY 1 ORDER BY ${order}`).bind(since, kind).all<Sum>()).results;
  const [editors, countries, languages, versions, byDay] = await Promise.all([by('editor', 'name', 'minutes DESC, opens DESC'), by('country'), by('language'), by('version'), by('all', 'day', 'name DESC')]);
  const rows = (list: Sum[]): Row[] => list.map((r) => ({ name: r.name, value: r.reports }));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const page = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Datapack EditER 사용 통계</title><style>${STYLE}</style>
<h1>Datapack EditER 사용 통계</h1><nav>${PERIODS.map((d) => `<a href="?days=${d}"${d === days ? ' aria-current="page"' : ''}>${d}일</a>`).join('')}</nav>
<div class="tiles"><div><span>보고 (사용자마다 쓴 날 하루에 1건)</span><b>${number(sum(byDay.map((r) => r.reports)))}</b></div><div><span>연 횟수</span><b>${number(sum(editors.map((r) => r.opens)))}</b></div><div><span>쓴 시간</span><b>${time(sum(editors.map((r) => r.minutes)))}</b></div></div>
${table('ER별 사용량', ['편집 창', '쓴 시간', '연 횟수', '보고'], editors.map((r) => ({ name: NAMES[r.name as Editor] ?? r.name, value: r.minutes, more: [number(r.opens), number(r.reports)] })), time)}
<div class="two">${table('국가', ['국가', '보고'], countries.map((r) => ({ name: country(r.name), value: r.reports })))}${table('언어', ['언어', '보고'], rows(languages))}${table('버전', ['버전', '보고'], rows(versions))}<div class="days">${table('받은 날 (UTC)', ['날짜', '보고'], rows(byDay))}</div></div></html>`;
  return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'x-robots-tag': 'noindex' } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/') return say(404);
    // Counted for all together, in the memory of Cloudflare: limiting each sender would take the address. The extension
    // sends again what is refused.
    if (request.method === 'POST') return (await env.REPORTS.limit({ key: 'all' })).success ? take(request, env) : say(429);
    if (request.method !== 'GET') return say(405);
    if (!(await env.STATISTICS.limit({ key: 'all' })).success) return say(429);
    if (!(await mayRead(request, env))) return say(401, 'STATS_KEY', { 'www-authenticate': 'Basic realm="statistics", charset="UTF-8"', 'x-reports': FORMAT });
    return statistics(url, env);
  },
  /** Once a day (wrangler.jsonc). */
  async scheduled(_event: unknown, env: Env) {
    await tables(env);
    await env.DB.batch([env.DB.prepare('DELETE FROM sums WHERE day < ?').bind(dayAgo(KEPT))]);
  },
};
