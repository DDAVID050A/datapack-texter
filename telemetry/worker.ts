/**
 * The server of the usage statistics: a Cloudflare Worker with a D1 database. A report is added to the sums of its day
 * and thrown away: no report, no IP address and nothing that tells users apart is stored. Sums are deleted after a year.
 *   POST /  a report (src/usage/core.ts)
 *   GET  /  the statistics, with STATS_KEY as the password
 */
import { type Editor, readReport } from '../src/usage/core.ts';

interface Statement { bind(...values: unknown[]): Statement; all<T>(): Promise<{ results: T[] }> }
interface Env {
  DB: { prepare(sql: string): Statement; batch(all: Statement[]): Promise<unknown> };
  LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
  STATS_KEY?: string;
}

const TABLES = [
  'CREATE TABLE IF NOT EXISTS reports (day TEXT, country TEXT, language TEXT, version TEXT, reports INTEGER, PRIMARY KEY (day, country, language, version)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS editors (day TEXT, country TEXT, language TEXT, version TEXT, editor TEXT, reports INTEGER, opens INTEGER, minutes INTEGER, PRIMARY KEY (day, country, language, version, editor)) WITHOUT ROWID',
];
let ready = false;
async function tables(env: Env) {
  if (!ready) await env.DB.batch(TABLES.map((x) => env.DB.prepare(x)));
  ready = true;
}

const say = (status: number, text = '', headers: Record<string, string> = {}) => new Response(text || null, { status, headers });
const dayAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

async function add(request: Request, env: Env): Promise<Response> {
  const text = await request.text();
  if (text.length > 2000) return say(413);
  let json: unknown;
  try { json = JSON.parse(text); } catch { return say(400); }
  const report = readReport(json);
  if (!report) return say(400);
  const from = (request as { cf?: { country?: unknown } }).cf?.country;
  const key = [dayAgo(0), typeof from === 'string' && /^[A-Z][A-Z0-9]$/.test(from) ? from : 'XX', report.language, report.version];
  await tables(env);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO reports VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET reports = reports + 1').bind(...key),
    ...Object.entries(report.editors).map(([editor, use]) => env.DB.prepare(
      'INSERT INTO editors VALUES (?, ?, ?, ?, ?, 1, ?, ?) ON CONFLICT DO UPDATE SET reports = reports + 1, opens = opens + excluded.opens, minutes = minutes + excluded.minutes').bind(...key, editor, use.opens, use.minutes)),
  ]);
  return say(204);
}

// ---- the statistics --------------------------------------------------------------------------------------

const NAMES: Record<Editor, string> = { text: 'TextER', calculator: 'ComputER', items: 'Item ComponentER', recipes: 'RecipER', advancements: 'AdvancementER', enchantments: 'EnchantER', predicates: 'PredicatER', modifiers: 'ModifiER' };
/** Days the sums are kept. */
const KEPT = 365;
const PERIODS = [7, 30, 90, KEPT];
const html = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const number = (n: number) => n.toLocaleString('ko');
const time = (minutes: number) => (minutes < 60 ? `${number(minutes)}분` : `${number(Math.floor(minutes / 60))}시간 ${minutes % 60}분`);
const countries = new Intl.DisplayNames(['ko'], { type: 'region' });
const country = (code: string) => { if (code === 'XX' || code === 'T1') return '알 수 없음'; try { return `${countries.of(code)} (${code})`; } catch { return code; } };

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
  const all = async <T>(sql: string) => (await env.DB.prepare(sql).bind(since).all<T>()).results;
  const by = (column: 'country' | 'language' | 'version' | 'day') => all<{ name: string; value: number }>(`SELECT ${column} AS name, SUM(reports) AS value FROM reports WHERE day >= ? GROUP BY ${column} ORDER BY ${column === 'day' ? 'name' : 'value'} DESC LIMIT 400`);
  const [editors, byCountry, byLanguage, byVersion, byDay] = await Promise.all([
    all<{ editor: Editor; reports: number; opens: number; minutes: number }>('SELECT editor, SUM(reports) AS reports, SUM(opens) AS opens, SUM(minutes) AS minutes FROM editors WHERE day >= ? GROUP BY editor ORDER BY minutes DESC, opens DESC'),
    by('country'), by('language'), by('version'), by('day'),
  ]);
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const page = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Datapack TextER 사용 통계</title><style>${STYLE}</style>
<h1>Datapack TextER 사용 통계</h1><nav>${PERIODS.map((d) => `<a href="?days=${d}"${d === days ? ' aria-current="page"' : ''}>${d}일</a>`).join('')}</nav>
<div class="tiles"><div><span>보고 (사용자마다 쓴 날 하루에 1건)</span><b>${number(sum(byDay.map((r) => r.value)))}</b></div><div><span>연 횟수</span><b>${number(sum(editors.map((r) => r.opens)))}</b></div><div><span>쓴 시간</span><b>${time(sum(editors.map((r) => r.minutes)))}</b></div></div>
${table('ER별 사용량', ['편집 창', '쓴 시간', '연 횟수', '보고'], editors.map((r) => ({ name: NAMES[r.editor] ?? r.editor, value: r.minutes, more: [number(r.opens), number(r.reports)] })), time)}
<div class="two">${table('국가', ['국가', '보고'], byCountry.map((r) => ({ ...r, name: country(r.name) })))}${table('언어', ['언어', '보고'], byLanguage)}${table('버전', ['버전', '보고'], byVersion)}<div class="days">${table('받은 날 (UTC)', ['날짜', '보고'], byDay)}</div></div></html>`;
  return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'x-robots-tag': 'noindex' } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== '/') return say(404);
    // The address only counts the requests of the last minute, in the memory of Cloudflare.
    if (!(await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) return say(429);
    if (request.method === 'POST') return add(request, env);
    if (request.method !== 'GET') return say(405);
    if (!(await mayRead(request, env))) return say(401, 'STATS_KEY', { 'www-authenticate': 'Basic realm="statistics", charset="UTF-8"' });
    return statistics(url, env);
  },
  /** Once a day (wrangler.jsonc). */
  async scheduled(_event: unknown, env: Env) {
    await tables(env);
    await env.DB.batch(['reports', 'editors'].map((x) => env.DB.prepare(`DELETE FROM ${x} WHERE day < ?`).bind(dayAgo(KEPT))));
  },
};
