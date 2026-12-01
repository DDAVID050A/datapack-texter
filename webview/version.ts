import { LATEST, supports, type Feature } from '../src/text/versions.ts';

/** The Minecraft version that is being written for. */

let version = LATEST;
const listeners = new Set<() => void>();

export const currentVersion = () => version;
export const has = (feature: Feature) => supports(version, feature);

export function setVersion(to: string) {
  if (to === version) return;
  version = to;
  for (const l of [...listeners]) l();
}

export function onVersion(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
