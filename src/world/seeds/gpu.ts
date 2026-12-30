/**
 * The search by the lower bits on the graphics card, where there is one that the page may use (WebGPU): it does what `Cracker` does, but
 * millions of numbers at once. Each piece of work goes through some numbers of a run with additions only, which a graphics card does fast;
 * 48 bits are two numbers of 32 there. Nothing of the page here.
 */
import { cellOf, isPower, lowNumber, netOf, rowsOf, runOf, type Net, type Plan } from './crack.ts';

/** So many numbers one piece of work goes through, and from so many to so many pieces at once; at most so many seeds that fit are kept of one go. */
const EACH = 512, FEW = 1 << 14, MOST = 1 << 24, /** How long one go should take, in ms: the screen is drawn in between. */ LONG = 60, ROOM = 1 << 14, GROUP = 64;
const SHADER = /* wgsl */ `
struct Run { s1: vec2<u32>, d1: vec2<u32>, s2: vec2<u32>, d2: vec2<u32>, count: u32, row: u32, first: u32, pad: u32 }
struct Setup { n: u32, power: u32, pad: u32, clues: u32, c: vec2<u32>, x: vec2<u32>, pieces: u32, runs: u32, net: u32, pad2: u32, u: vec2<i32>, v: vec2<i32>, by: vec2<u32>, along: vec2<u32> }
@group(0) @binding(0) var<storage, read> runs: array<Run>;
@group(0) @binding(1) var<storage, read> clues: array<u32>;
@group(0) @binding(2) var<storage, read> tables: array<u32>;
@group(0) @binding(3) var<storage, read_write> found: array<atomic<u32>>;
@group(0) @binding(4) var<uniform> setup: Setup;

const M = vec2<u32>(0xdeece66du, 0x5u);
const BACK = vec2<u32>(0x5bcb1365u, 0xdfe0u);
fn add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> { let lo = a.x + b.x; return vec2<u32>(lo, (a.y + b.y + select(0u, 1u, lo < a.x)) & 0xffffu); }
fn mul(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let a0 = a.x & 0xffffu; let a1 = a.x >> 16u; let a2 = a.y & 0xffffu;
  let b0 = b.x & 0xffffu; let b1 = b.x >> 16u; let b2 = b.y & 0xffffu;
  let p0 = a0 * b0; let t1 = a0 * b1; let t2 = a1 * b0;
  let s1 = (t1 & 0xffffu) + (t2 & 0xffffu) + (p0 >> 16u);
  let r2 = ((s1 >> 16u) + (t1 >> 16u) + (t2 >> 16u) + a0 * b2 + a1 * b1 + a2 * b0) & 0xffffu;
  return vec2<u32>((p0 & 0xffffu) | ((s1 & 0xffffu) << 16u), r2);
}
fn step(s: vec2<u32>) -> vec2<u32> { return add(mul(s, M), vec2<u32>(11u, 0u)); }
fn below(s: vec2<u32>, n: u32, power: u32) -> u32 {
  let r = (s.x >> 17u) | ((s.y & 0xffffu) << 15u);
  if (power != 0u) { return r >> (31u - firstTrailingBit(n)); }
  return r % n;
}
var<private> state: vec2<u32>;
fn next(n: u32, power: u32) -> u32 { state = step(state); return below(state, n, power); }
fn place(at: u32) -> u32 {
  let n = clues[at + 4u]; let flags = clues[at + 5u];
  let one = next(n, flags & 1u);
  if ((flags & 2u) != 0u) { return (one + next(n, flags & 1u)) >> 1u; }
  return one;
}
// Whether a seed has a clue: as check() of the WebAssembly of the processors.
fn has(seed: vec2<u32>, at: u32) -> bool {
  let c = vec2<u32>(clues[at], clues[at + 1u]); let x = vec2<u32>(clues[at + 2u], clues[at + 3u]);
  let s = add(seed, c);
  state = vec2<u32>(s.x ^ x.x, (s.y ^ x.y) & 0xffffu);
  let flags = clues[at + 5u];
  if ((flags & 8u) != 0u) { let t = step(state); return ((t.x >> 24u) | ((t.y & 0xffffu) << 8u)) < clues[at + 6u]; }
  if ((flags & 16u) != 0u) { _ = next(1u, 0u); }
  let a = place(at);
  if ((flags & 4u) != 0u) { return a == 0u; }
  let b = place(at);
  return tables[clues[at + 6u] + a * clues[at + 4u] + b] != 0u;
}
// Whether all clues are there, and then it is kept: from the first number of the first clue back to the seed.
fn look(s1: vec2<u32>) {
  let back = mul(add(s1, vec2<u32>(0xfffffff5u, 0xffffu)), BACK);
  let x = vec2<u32>(back.x ^ setup.x.x, (back.y ^ setup.x.y) & 0xffffu);
  let c = add(vec2<u32>(~setup.c.x, ~setup.c.y & 0xffffu), vec2<u32>(1u, 0u));
  let seed = add(x, c);
  var all = true;
  for (var r = 0u; r < setup.clues && all; r++) { all = has(seed, r * 8u); }
  if (all) { let at = atomicAdd(&found[0], 1u); if (at < ${ROOM}u) { atomicStore(&found[1u + at * 2u], seed.x); atomicStore(&found[2u + at * 2u], seed.y); } }
}
fn down(a: i32, b: i32) -> i32 { let q = a / b; return select(q, q - 1, a % b != 0 && ((a < 0) != (b < 0))); }
fn up(a: i32, b: i32) -> i32 { return -down(-a, b); }
// From which to which step along a line one of its two places is in the box.
fn span(at: i32, by: i32, end: i32) -> vec2<i32> {
  if (by == 0) { if (at < 0 || at > end) { return vec2<i32>(0, -1); } return vec2<i32>(-2147483647, 2147483647); }
  if (by > 0) { return vec2<i32>(up(-at, by), down(end - at, by)); }
  return vec2<i32>(up(end - at, by), down(-at, by));
}
@compute @workgroup_size(${GROUP})
fn main(@builtin(global_invocation_id) id: vec3<u32>, @builtin(num_workgroups) groups: vec3<u32>) {
  let k = id.x + id.y * groups.x * ${GROUP}u;
  if (k >= setup.pieces) { return; }
  // Its run: the last one that begins at it or before.
  var low = 0u; var high = setup.runs;
  while (high - low > 1u) { let middle = (low + high) / 2u; if (runs[middle].first <= k) { low = middle; } else { high = middle; } }
  let run = runs[low];
  if (setup.net != 0u) {
    // One line of a cell: s2 has where its first one begins, and d2 how far it goes, as in cellOf.
    let k2 = i32(k - run.first); let i = bitcast<i32>(run.s2.x) + k2 * setup.u.x; let q = bitcast<i32>(run.s2.y) + k2 * setup.u.y;
    let a = span(i, setup.v.x, i32(run.d2.x) - 1); let b = span(q, setup.v.y, i32(run.d2.y) - 1);
    let first = max(a.x, b.x); let last = min(a.y, b.y);
    if (first > last) { return; }
    var s = add(run.s1, mul(vec2<u32>(u32(i + first * setup.v.x), 0u), setup.by));
    for (var j = first; j <= last; j++) { look(s); s = add(s, setup.along); }
    return;
  }
  let begin = (k - run.first) * ${EACH}u;
  var s1 = add(run.s1, mul(vec2<u32>(begin, 0u), run.d1));
  var s2 = add(run.s2, mul(vec2<u32>(begin, 0u), run.d2));
  let left = min(${EACH}u, run.count - begin);
  for (var i = 0u; i < left; i++) {
    if (tables[run.row + below(s2, setup.n, setup.power)] != 0u) {
      look(s1);
    }
    s1 = add(s1, run.d1); s2 = add(s2, run.d2);
  }
}`;

const lo = (n: bigint) => Number(n & 0xffffffffn), hi = (n: bigint) => Number((n >> 32n) & 0xffffn), M = 0x5deece66dn, cut = (n: bigint) => BigInt.asUintN(48, n);
/** `line`: the first of the lines of a cell, whose number is the count then, and how far they go. */
interface Run { s1: bigint; d1: bigint; count: number; row: number; line?: [number, number, number, number] }
interface Go { runs: Run[]; numbers: number }
type Gpu = { requestAdapter(o?: unknown): Promise<GPUAdapterLike | null> };
type GPUAdapterLike = { requestDevice(): Promise<any> };
/** The same as `Cracker` for all parts at once, on the graphics card; it is made with `make`, and may fail. */
export class GpuCracker {
  /** So many numbers it went through. */
  done = 0;
  private lowAt = 0;
  private rowAt = 0;
  private at = 0;
  private readonly rows: number[];
  private room = FEW;
  private readonly net?: Net;
  private again: Go[] = [];
  private row = 0;
  private lost?: Error;
  private constructor(private readonly plan: Plan, private readonly device: any, private readonly pipeline: any, private readonly fixed: { clues: any; tables: any; setup: any }) { this.rows = rowsOf(plan.first); this.net = netOf(plan.first, plan.bits); }
  static async make(plan: Plan): Promise<GpuCracker> {
    const gpu = (globalThis.navigator as unknown as { gpu?: Gpu }).gpu, adapter = await gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('no graphics card');
    const device = await adapter.requestDevice(), U = (globalThis as any).GPUBufferUsage;
    const module = device.createShaderModule({ code: SHADER }), pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main' } });
    // The clues, eight numbers each, and their tables, one number for each place; the first one's table comes last.
    const { clues, first } = plan, table: number[] = [], words: number[] = [];
    for (const c of clues) {
      const flags = (isPower(c.n) ? 1 : 0) + (c.triangular ? 2 : 0) + (c.single ? 4 : 0) + (c.limit !== undefined ? 8 : 0) + (c.skip ? 16 : 0);
      words.push(lo(c.c), hi(c.c), lo(c.x), hi(c.x), c.n, flags, c.limit ?? table.length, 0);
      if (c.ok) table.push(...c.ok);
    }
    const row = table.length;
    table.push(...(first.ok ?? [1]));
    const buffer = (data: Uint32Array, usage: number) => { const b = device.createBuffer({ size: Math.max(16, data.byteLength), usage: usage | U.COPY_DST }); device.queue.writeBuffer(b, 0, data); return b; };
    const net = netOf(first, plan.bits), by = net ? BigInt(net.step) << BigInt(plan.bits) : 0n, along = net ? cut(BigInt(net.v[0]) * by) : 0n;
    const n = first.single ? 1 : first.n, setup = new Uint32Array([n, !first.single && isPower(n) ? 1 : 0, 0, clues.length, lo(first.c), hi(first.c), lo(first.x), hi(first.x), 0, 0, net ? 1 : 0, 0, ...(net ? [...net.u, ...net.v, lo(by), hi(by), lo(along), hi(along)] : [0, 0, 0, 0, 0, 0, 0, 0])]);
    const own = new GpuCracker(plan, device, pipeline, { clues: buffer(Uint32Array.from(words.length ? words : [0]), U.STORAGE), tables: buffer(Uint32Array.from(table), U.STORAGE), setup: buffer(setup, U.UNIFORM) });
    own.row = row;
    device.lost?.then((why: { message?: string }) => { own.lost ??= new Error(why?.message || 'the graphics card is gone'); });
    device.onuncapturederror = (e: { error?: { message?: string } }) => { own.lost ??= new Error(e.error?.message || 'the graphics card'); };
    return own;
  }
  get over(): boolean { return this.lowAt >= this.plan.lows.length && !this.again.length; }
  /** What is there to go through next: runs as `Cracker` has them. */
  private gather(): Go | undefined {
    const { first, bits, lows } = this.plan, far = 1n << BigInt(bits), go: Go = { runs: [], numbers: 0 }, n = first.single ? 1 : first.n;
    let pieces = 0;
    const { net } = this;
    while (net && this.lowAt < lows.length && pieces < this.room && go.runs.length < 16384) {
      const low = lowNumber(first, bits, lows[this.lowAt]), c = cellOf(net, first, bits, low, net.cells[this.rowAt]);
      if (c) { go.runs.push({ s1: cut(BigInt(low) + BigInt(c.from) * far), d1: 0n, count: c.lines, row: 0, line: [c.i, c.q, c.wide, c.high] }); pieces += c.lines; go.numbers += net.each; }
      if (++this.rowAt >= net.cells.length) { this.rowAt = 0; this.lowAt++; }
    }
    while (!net && this.lowAt < lows.length && pieces < this.room && go.runs.length < 16384) {
      const low = lowNumber(first, bits, lows[this.lowAt]), a = this.rows[this.rowAt], run = runOf(first, bits, low, a), left = run ? run.count - this.at : 0;
      if (!run || left <= 0) { this.at = 0; if (++this.rowAt >= this.rows.length) { this.rowAt = 0; this.lowAt++; } continue; }
      const take = Math.min(left, (this.room - pieces) * EACH, 2 ** 31);
      go.runs.push({ s1: cut(BigInt(low) + BigInt(run.from + run.step * this.at) * far), d1: cut(BigInt(run.step) * far), count: take, row: this.row + (first.single ? 0 : a * n) });
      pieces += Math.ceil(take / EACH);
      go.numbers += take;
      this.at += take;
    }
    return go.runs.length ? go : undefined;
  }
  /** Goes on for a moment, and gives the lower bits of the seeds that have all clues. */
  async run(): Promise<bigint[]> {
    const go = this.again.pop() ?? this.gather();
    if (!go) return [];
    const { device, pipeline, fixed } = this, U = (globalThis as any).GPUBufferUsage, began = performance.now(), runs = new Uint32Array(go.runs.length * 12), size = (1 + ROOM * 2) * 4;
    let count = 0;
    go.runs.forEach((r, i) => { if (r.line) { runs.set([lo(r.s1), hi(r.s1), 0, 0, ...r.line, r.count, 0, count, 0], i * 12); count += r.count; return; } const s2 = cut(r.s1 * M + 11n), d2 = cut(r.d1 * M); runs.set([lo(r.s1), hi(r.s1), lo(r.d1), hi(r.d1), lo(s2), hi(s2), lo(d2), hi(d2), r.count, r.row, count, 0], i * 12); count += Math.ceil(r.count / EACH); });
    const table = device.createBuffer({ size: runs.byteLength, usage: U.STORAGE | U.COPY_DST }), found = device.createBuffer({ size, usage: U.STORAGE | U.COPY_SRC }), back = device.createBuffer({ size, usage: U.COPY_DST | U.MAP_READ });
    device.queue.writeBuffer(table, 0, runs);
    device.queue.writeBuffer(fixed.setup, 32, new Uint32Array([count, go.runs.length]));
    const bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [table, fixed.clues, fixed.tables, found, fixed.setup].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    const enc = device.createCommandEncoder(), pass = enc.beginComputePass(), groups = Math.ceil(count / GROUP), wide = Math.min(groups, 65535);
    pass.setPipeline(pipeline); pass.setBindGroup(0, bind); pass.dispatchWorkgroups(wide, Math.ceil(groups / wide)); pass.end();
    enc.copyBufferToBuffer(found, 0, back, 0, size);
    device.queue.submit([enc.finish()]);
    await back.mapAsync((globalThis as any).GPUMapMode.READ);
    const out = new Uint32Array(back.getMappedRange().slice(0)), took = performance.now() - began;
    back.unmap(); for (const b of [table, found, back]) b.destroy();
    if (this.lost) throw this.lost;
    // More than there is room for: the same again, in halves.
    if (out[0] > ROOM) { this.room = Math.max(1, this.room >> 1); this.again.push(...halves(go, this.net)); return []; }
    if (count >= this.room / 2) this.room = Math.round(Math.max(Math.min(this.room, FEW), Math.min(MOST, this.room * 4, this.room * Math.max(0.25, LONG / took))));
    this.done += go.numbers;
    return Array.from({ length: out[0] }, (_, i) => BigInt(out[1 + i * 2]) | (BigInt(out[2 + i * 2]) << 32n));
  }
  rest() { this.lost ??= new Error('stopped'); this.device.destroy(); }
}
/** Each run in halves: all first ones, and all second ones. */
function halves(go: Go, net?: Net): Go[] {
  const all: [Run[], Run[]] = [[], []];
  for (const r of go.runs) { const a = Math.ceil(r.count / 2); all[0].push({ ...r, count: a }); if (r.count > a) all[1].push(r.line && net ? { ...r, line: [r.line[0] + a * net.u[0], r.line[1] + a * net.u[1], r.line[2], r.line[3]], count: r.count - a } : { ...r, s1: cut(r.s1 + BigInt(a) * r.d1), count: r.count - a }); }
  return all.filter((x) => x.length).map((x) => ({ runs: x, numbers: net ? go.numbers / 2 : x.reduce((n, r) => n + r.count, 0) }));
}
