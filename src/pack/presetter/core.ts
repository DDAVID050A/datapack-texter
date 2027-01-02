/**
 * The folders of a namespace of a data pack that the game reads, by the formats of the pack. Nothing of VS Code here.
 * From the report of the 26.4 server (reports/datapack.json), and the data packs of the game in each version since 1.14.
 */
export type Group = 'basic' | 'tag' | 'item' | 'mob' | 'world' | 'other';
interface Folder {
  folder: string;
  /** Its name before the format `renamed`; for most of them that is 1.21 (24w21a). */
  old?: string;
  renamed?: number;
  /** The first format with it. */
  since?: number;
}
const SINGULAR = 45, FLAT = 121, TAGS = 43;
const of = (since: number, ...folders: string[]): Folder[] => folders.map((folder) => ({ folder, since }));
export const FOLDERS: Record<Group, Folder[]> = {
  basic: [
    { folder: 'function', old: 'functions' }, { folder: 'item_modifier', old: 'item_modifiers', since: 7 }, { folder: 'advancement', old: 'advancements' },
    { folder: 'recipe', old: 'recipes' }, { folder: 'loot_table', old: 'loot_tables' }, { folder: 'predicate', old: 'predicates', since: 5 }, { folder: 'structure', old: 'structures' },
    ...of(80, 'dialog'), ...of(42, 'enchantment'), ...of(12, 'damage_type'),
  ],
  // Those the game has tags in, and functions. The game could take tags of any registry, but uses no others.
  tag: [
    { folder: 'tags/function', old: 'tags/functions', renamed: TAGS }, { folder: 'tags/block', old: 'tags/blocks', renamed: TAGS }, { folder: 'tags/item', old: 'tags/items', renamed: TAGS }, { folder: 'tags/entity_type', old: 'tags/entity_types', renamed: TAGS }, { folder: 'tags/fluid', old: 'tags/fluids', renamed: TAGS },
    { folder: 'tags/game_event', old: 'tags/game_events', renamed: TAGS, since: 7 }, ...of(12, 'tags/damage_type'), ...of(41, 'tags/enchantment'), ...of(10, 'tags/banner_pattern', 'tags/painting_variant', 'tags/instrument', 'tags/point_of_interest_type', 'tags/cat_variant'), ...of(80, 'tags/dialog'), ...of(94, 'tags/timeline'), ...of(101, 'tags/potion', 'tags/villager_trade'), ...of(129, 'tags/block_sound_set'),
    ...of(9, 'tags/worldgen/biome'), ...of(10, 'tags/worldgen/structure'), { folder: 'tags/worldgen/feature', old: 'tags/worldgen/configured_feature', renamed: FLAT, since: 101 }, ...of(10, 'tags/worldgen/world_preset', 'tags/worldgen/flat_level_generator_preset'),
  ],
  item: [...of(15, 'trim_material', 'trim_pattern'), ...of(41, 'banner_pattern'), ...of(121, 'decorated_pot_pattern'), ...of(48, 'jukebox_song', 'painting_variant', 'enchantment_provider'), ...of(57, 'instrument'), ...of(121, 'slot_source', 'context_float_provider', 'context_int_provider')],
  mob: [...of(101, 'villager_trade', 'trade_set'), ...of(57, 'trial_spawner'), ...of(71, 'cat_variant', 'chicken_variant', 'cow_variant', 'frog_variant', 'pig_variant'), ...of(41, 'wolf_variant'), ...of(94, 'zombie_nautilus_variant'), ...of(101, 'cat_sound_variant', 'chicken_sound_variant', 'cow_sound_variant', 'pig_sound_variant'), ...of(71, 'wolf_sound_variant'), ...of(107, 'sulfur_cube_archetype')],
  world: [
    ...of(5, 'dimension', 'dimension_type'), ...of(94, 'timeline'), ...of(101, 'world_clock'), ...of(6, 'worldgen/biome'),
    { folder: 'worldgen/feature', old: 'worldgen/configured_feature', renamed: FLAT, since: 6 }, ...of(8, 'worldgen/placed_feature'), { folder: 'worldgen/carver', old: 'worldgen/configured_carver', renamed: FLAT, since: 6 },
    ...of(6, 'worldgen/noise_settings'), ...of(8, 'worldgen/noise'), ...of(9, 'worldgen/density_function'), ...of(121, 'worldgen/material_rule', 'worldgen/material_condition', 'worldgen/block_state_provider'),
    ...of(10, 'worldgen/structure'), ...of(9, 'worldgen/structure_set'), ...of(6, 'worldgen/template_pool', 'worldgen/processor_list'), ...of(10, 'worldgen/world_preset', 'worldgen/flat_level_generator_preset'), ...of(12, 'worldgen/multi_noise_biome_source_parameter_list'),
  ],
  other: [...of(10, 'chat_type'), ...of(121, 'block_transformer'), ...of(129, 'block_sound_set', 'dispense_behavior'), ...of(71, 'test_environment', 'test_instance')],
};

/** What can be added to a namespace; its `name` is in English, so that it is found by it in all languages, and `paths` are two when the pack is also for versions in which it has its old name. */
export interface Preset { id: string; name: string; group: Group; paths: string[] }
const nameOf = (folder: string) => folder.split('/').at(-1)!.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
export function presetsFor([min, max]: [number, number]): Preset[] {
  return (Object.keys(FOLDERS) as Group[]).flatMap((group) => FOLDERS[group].filter((f) => max >= (f.since ?? 0)).map((f) => {
    const at = f.renamed ?? SINGULAR, paths = [...(f.old && min < at ? [f.old] : []), ...(!f.old || max >= at ? [f.folder] : [])];
    return { id: f.folder, name: nameOf(paths.at(-1)!), group, paths };
  }));
}

/** The key of the text with its name; those of tags are of TagER. */
export const textOf = ({ id, group }: Pick<Preset, 'id' | 'group'>) => (group === 'tag' ? `tag.registry.${id.slice(5)}` : `pack.folder.${id}`);

/** What the game takes as a namespace. */
export const isNamespace = (name: string) => /^[a-z0-9_.-]+$/.test(name) && !/^\.+$/.test(name);
