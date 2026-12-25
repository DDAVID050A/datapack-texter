/** The types of conditions in the groups the list of new conditions shows them in. */
export const CATEGORIES: [string, string[]][] = [
  ['logic', ['all_of', 'any_of', 'inverted', 'alternative', 'reference']],
  ['entity', ['entity_properties', 'entity_scores', 'damage_source_properties', 'killed_by_player']],
  ['world', ['location_check', 'weather_check', 'time_check', 'environment_attribute_check', 'match_block', 'block_state_property', 'survives_explosion']],
  ['item', ['match_tool', 'table_bonus', 'enchantment_active_check']],
  ['number', ['random_chance', 'random_chance_with_looting', 'random_chance_with_enchanted_bonus', 'value_check', 'int_value_check', 'float_value_check']],
];
/** Conditions a newer version may have come last. */
export const OTHER = 'other';
export const categoryOf = (type: string) => CATEGORIES.find(([, types]) => types.includes(type))?.[0] ?? OTHER;
