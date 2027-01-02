/** Damage types: what their tags are, and how much of a damage gets through, as the code of the game has it (LivingEntity, Player and CombatRules of 26.4). Nothing of VS Code here. */
import { full } from '../../item/core/data.ts';
import { isObj, type Obj, type Val } from '../../item/core/value.ts';
import GAME from '../../../data/world/damage.json';
import { preset, type Presets } from '../presets.ts';

const all = GAME as unknown as Presets;
/** The damage types of the game, and its tags of them by their names. */
export const TYPES: Presets = Object.fromEntries(Object.entries(all).filter(([n]) => n[0] !== '#'));
export const TAGS: Presets = Object.fromEntries(Object.entries(all).filter(([n]) => n[0] === '#').map(([n, x]) => [n.slice(1), x]));

/** The tags by what they are about; the rest of those of a version comes last. */
export const GROUPS = {
  defense: ['bypasses_armor', 'bypasses_shield', 'bypasses_resistance', 'bypasses_enchantments', 'bypasses_effects', 'bypasses_cooldown', 'bypasses_invulnerability', 'bypasses_wolf_armor', 'damages_helmet'],
  kind: ['is_fire', 'is_projectile', 'is_explosion', 'is_freezing', 'is_fall', 'is_lightning', 'is_drowning', 'is_player_attack', 'mace_smash'],
  reaction: ['no_knockback', 'no_impact', 'no_hurt_sound', 'no_anger', 'no_wolf_retaliation', 'panic_causes', 'panic_environmental_causes', 'avoids_guardian_thorns', 'always_most_significant_fall', 'burn_from_stepping'],
  target: ['witch_resistant_to', 'wither_immune_to', 'sulfur_cube_with_block_immune_to', 'always_hurts_ender_dragons', 'cannot_hurt_perching_ender_dragon', 'always_triggers_silverfish', 'can_break_armor_stand', 'always_kills_armor_stands', 'burns_armor_stands', 'ignites_armor_stands'],
} as const;
export type Group = keyof typeof GROUPS;

/** A file of a tag in a data pack; `own`: of the pack the damage type is in. */
export interface TagFile { own: boolean; replace: boolean; values: string[] }
/** By the IDs of the tags, in the order in which they are loaded. */
export type TagFiles = Record<string, TagFile[]>;
/** What is to be in a tag, or not any more, once it is saved. */
export type Changes = Record<string, boolean>;
/** The values of a tag file, those with more than an ID too. */
export const valuesIn = (json: unknown): string[] => { const v = isObj(json as Val) ? (json as Obj).values : undefined; return Array.isArray(v) ? v.map((x) => full(String(isObj(x) ? x.id : x))) : []; };

/** `own`: its pack has it in the tag; else what has it there: another tag, the game or another pack. */
export type Membership = 'own' | { by: 'game' | 'pack' | `#${string}` };
export function memberOf(tag: string, id: string, version: string, files: TagFiles, changes: Changes, seen = new Set<string>()): Membership | undefined {
  if (seen.has(tag)) return undefined;
  seen = new Set(seen).add(tag);
  let list: { value: string; from: 'game' | 'pack' | 'own' }[] = tag.startsWith('minecraft:') ? valuesIn(preset(TAGS, tag.slice(10), version)).map((value) => ({ value, from: 'game' })) : [];
  for (const f of files[tag] ?? []) list = [...(f.replace ? [] : list), ...f.values.map((value) => ({ value, from: f.own ? 'own' as const : 'pack' as const }))];
  if (tag in changes) { list = list.filter((x) => x.from !== 'own' || x.value !== id); if (changes[tag]) list.push({ value: id, from: 'own' }); }
  const there = list.find((x) => x.value === id && x.from !== 'own');
  if (there) return { by: there.from as 'game' | 'pack' };
  for (const x of list) if (x.value[0] === '#' && memberOf(x.value.slice(1), id, version, files, changes, seen)) return { by: x.value as `#${string}` };
  return list.some((x) => x.value === id) ? 'own' : undefined;
}
/** Whether its pack has it in the tag as the files are. */
export const isOwn = (tag: string, id: string, files: TagFiles) => (files[tag] ?? []).some((f) => f.own && f.values.includes(id));

/** What is to change for it to be in the tags of the game that one of the game is in; what is there because of another tag comes by itself. */
export function changesFor(name: string | undefined, id: string, version: string, files: TagFiles, changes: Changes): Changes {
  const next = { ...changes };
  for (const t of Object.keys(TAGS)) {
    const game = preset(TAGS, t, version), tag = 'minecraft:' + t, is = name !== undefined && valuesIn(game).includes('minecraft:' + name);
    if (!game) continue;
    if (is === isOwn(tag, id, files)) delete next[tag]; else next[tag] = is;
  }
  return next;
}

export type Difficulty = 'easy' | 'normal' | 'hard';
export interface Hit { base: number; armor: number; toughness: number; /** Levels of Resistance, 0 for none. */ resistance: number; protection: number; difficulty: Difficulty }
export interface Result { scaled: number; armor: number; resistance: number; final: number; /** How much of the damage is gone, 0 to 1. */ less: number }
/** What is left of a damage that hits a player; `is`: whether the damage type is in a tag of the game. One that scales when a mob caused it is taken as caused by one. */
export function hit({ base, armor, toughness, resistance, protection, difficulty }: Hit, scaling: unknown, is: (tag: string) => boolean): Result {
  const f = Math.fround, clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b), scales = scaling === 'always' || scaling === 'when_caused_by_living_non_player';
  const scaled = f(!scales || difficulty === 'normal' ? base : difficulty === 'easy' ? Math.min(base / 2 + 1, base) : base * 1.5);
  const afterArmor = is('bypasses_armor') ? scaled : f(scaled * f(1 - f(clamp(f(armor - f(scaled / f(2 + f(toughness / 4)))), f(armor * f(0.2)), 20) / 25)));
  // What bypasses effects bypasses enchantments too: the game goes no further then.
  const none = is('bypasses_effects'), afterResistance = none || is('bypasses_resistance') ? afterArmor : f(Math.max(f(afterArmor * (25 - resistance * 5)) / 25, 0));
  const final = none || is('bypasses_enchantments') ? afterResistance : f(afterResistance * f(1 - clamp(protection, 0, 20) / 25));
  return { scaled, armor: afterArmor, resistance: afterResistance, final, less: scaled > 0 ? 1 - final / scaled : 0 };
}
/** Icons of a bar of ten for a number of halves: 2 for a whole one, 1 for a half, 0 for none. */
export const icons = (halves: number): (0 | 1 | 2)[] => Array.from({ length: 10 }, (_, i) => clampIcon(halves - i * 2));
const clampIcon = (n: number) => Math.min(2, Math.max(0, n)) as 0 | 1 | 2;
