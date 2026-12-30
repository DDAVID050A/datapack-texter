/** The settings that the pictures of WorldER have in common, for each of their pages: one for all editors. */
import * as vscode from 'vscode';

export const DRAWING = ['datapackTexter.3d', 'datapackTexter.2d', 'datapackTexter.seeds.processors', 'datapackTexter.seeds.gpu'];
export function drawing() {
  const own = vscode.workspace.getConfiguration('datapackTexter');
  return { type: 'settings', inverted3d: own.get<boolean>('3d.inverted', false),
    renderDistance: own.get<number>('3d.renderDistance', 16), moveSpeed2d: own.get<number>('2d.moveSpeed', 1), processors: processorsOf(own.get<unknown>('seeds.processors', 'Max')), gpu: own.get<boolean>('seeds.gpu', true) };
}
/** How many processors World AnalyzER may use: 0 for all of them. */
export function processorsOf(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\s*\d+\s*$/.test(v) ? Number(v) : 0;
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 0;
}
