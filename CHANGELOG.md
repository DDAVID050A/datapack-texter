# Changelog

## 2.6.1

- DialogER: <kbd>Ctrl</kbd>+<kbd>C</kbd> and <kbd>Ctrl</kbd>+<kbd>V</kbd> copy the chosen button, message, item or input, also into another dialog.

## 2.6.0

- **DamagER** edits damage types and the tags they are in, all of them as check boxes that tell what each does; those of the game are there as presets, with their tags. Its simulation tells how much of a damage gets through armor, Resistance and enchantments, as the game reckons it, with the armor and the health that is left. **Edit Damage Type (DamagER)** is above files in `damage_type`.
- Forms of other editors that name a damage type have a button that opens it in DamagER.

## 2.5.0

- **PresettER**, above a pack.mcmeta, makes the namespaces and folders of a data pack, tags of each kind included: those of the version in the pack.mcmeta, with the names of that version. It only adds.
- **Open JSON In ER** (`datapackTexter.openJsonInER`, off by default): opening a JSON file of a data pack shows the editor for it in place of its text, in a tab that is a preview as that of a text. Datapack EditER is in **Open With** too.
- The output of all editors is one line with its name and a button that copies it, until it is opened. The button does not move any more when it is clicked.
- BiomER: Exact or Light is marked from the beginning; it is Light until the other is chosen.
- PerfER keeps the function and the search when VS Code loads its page anew.

## 2.4.0

- TextER: 43 gradient presets, from Rainbow and Diamond to Legendary and Galaxy, above the colors used last. The mouse over one tells what it is like, and the kind that was chosen stays for the next time.

## 2.3.2

- The usage statistics count PerfER as the other editors: how often it is opened and for how long, and nothing of the profiles.

## 2.3.1

- PerfER: **Advanced** shows the code of a function in nearly all of the window, with the time each line takes in a tick, and a narrow list of the functions beside it. A click on a function in the code opens it, and Alt+Left goes back.

## 2.3.0

- **PerfER** reads the performance profiles of the game (F3+L or `/perf start`): how long each tick took and what it was spent on, a flame graph, the call tree, the hotspots, each kind of entity, and what changed since another profile. **Open PerfER** is in the command palette.
- Its Function Explorer tells how long each function of a data pack takes, and each command in it, though the game itself names only the first function. What makes a command slow is told beside it, and a click opens its line.
- Where the files are can be hidden, as for a screenshot.

## 2.2.2

- DialogER: Delete takes away the button, text or input that was clicked in the preview, and the number of columns is set above the preview.

## 2.2.1

- Seed ReversER: with several biomes in one condition all of them have to be in the chunk, not only one; all of the chunk is looked at, not only its middle. For a tag one of its biomes is enough.
- **Exact** begins although an enchantment, a recipe or another file that makes no world is wrong in a data pack; it goes on when the cache is emptied meanwhile, and tells why the game cannot read a file.

## 2.2.0

- Seed ReversER is much faster: only the places where both the X and the Z of the first structure are right are gone through, structures are computed on the graphics card too (WebGPU, where there is one), all processors are used, and biomes are computed in WebAssembly.
- Search power is chosen in Seed ReversER: Auto, CPU or CPU + GPU. `datapackTexter.seeds.processors` sets how many processors are used (`Max` by default), and `datapackTexter.seeds.gpu` whether the graphics card is.
- The conditions of Seed ReversER can be folded to one line each. A new one folds those before it, but for those that were opened by hand. The lists of seeds can be folded too, or have one line for each seed.
- The lists of structures and features show the name above the ID, with the kind, such as Village (Plains).
- What is chosen looks the same in all editors.

## 2.1.5

- The server of **Exact** keeps running when one goes back to Light, and after some minutes without use; it stops when World AnalyzER, or the editor, is closed.

## 2.1.4

- **Exact** keeps the last 5 worlds it made, not 20, which took up to some hundreds of MB; `datapackTexter.exact.keptWorlds` sets how many.

## 2.1.3

- In Seed ReversER structures and features show the biomes they are in, and are found by them: so the right kind of a ruined portal or an abandoned camp is chosen.

## 2.1.2

- Seed ReversER lists candidate seeds also when many places fit the structures (more than 15 Structure Seeds): those that miss one or two of the conditions, with which ones.

## 2.1.1

- On macOS the delete key removes what is chosen, texts name Cmd in place of Ctrl, and Cmd and the wheel zoom the timeline of TimelinER.
- Touchpads zoom the pictures of WorldER evenly, and in Biome SourcER and the graph of AdvancementER one moves with Space held while dragging.

## 2.1.0

- Biome SourcER, the editor of biome sources: **Edit in Biome SourcER** in DimensionER and PresetER opens a tab with all biomes, a large map of their climates, which is zoomed with the wheel and whose areas are dragged and resized, and the exact values. Biomes of the game and of data packs can be added. What is changed there is seen in DimensionER at once, and is saved with the file. The form for the values of an entry in DimensionER is now there.
- In DimensionER each biome in the list of a Multi Noise source has a button to BiomER.
- Saving a large file, such as a dimension with the whole biome list of the game, takes less than a second and no longer stops the extension for minutes. The previews of such a dimension are faster too.
- All buttons have the look of the standard buttons of VS Code, also in themes whose buttons have no color of their own.
- On the 2D map of World RenderER, the buttons of the structures take the place of the tabs when one scrolls down.

## 2.0.1

- **Edit in DialogER** in the event dialog of TextER looks like the other buttons.

## 2.0.0

- WorldER, the editors of world generation, begins with Dimension TypER: **Edit Dimension Type** above a file in a `dimension_type` folder shows its values in tabs beside a picture of the dimension, with the dimensions of the game as presets and all environment attributes.
- NoisER, the noise editor of WorldER: **Edit Noise** above a file in `worldgen/noise` shows the noise as a map, a waveform, its octaves, a landscape and the distribution of its values, with the values it has in a world of a seed, beside sliders for its octaves and amplitudes. A threshold brings out where the noise is above or below a value, and octaves can be hidden or shown alone without changing the file. Files in the form before or after 26.3 can be converted, keeping their values.
- DensitER, the density function editor of WorldER: **Edit Density Function** above a file in `worldgen/density_function` shows the functions as blocks within each other or as a formula, beside a section of the world with its ground and air as the game makes them. Each function can be looked at alone, the ground also in 3D, and splines have a curve editor that computes slopes, shows where the inputs are, and compares the world before and after.
- Noise SettER, the noise settings editor of WorldER: **Edit Noise Settings** above a file in `worldgen/noise_settings` shows its values, density functions and surface rules beside the world they make, with its blocks and water in 3D, as a section, from above, and as maps of the climate. Surface rules are a list that is read from above; a block of the section leads to its rule, and rules that never run are said. Density functions within the file open in DensitER. Surface rules and their conditions in files of their own (26.3 and later) are edited in it too.
- DimensionER, the dimension editor of WorldER: **Edit Dimension** above a file in a `dimension` folder shows its dimension type, its noise settings and where its biomes are, beside the world they make, a map of the biomes, and maps of the climate. Biomes by climate are edited on a chart of two of their values, from the lists of the game or of one’s own; flat worlds have an editor for their layers.
- BiomER, the biome editor of WorldER: **Edit Biome** above a file in `worldgen/biome` shows its climate, colors, sounds, mobs, features and carvers in tabs, beside a preview of the biome by day, at sunset and at night, in its weather: a world in 3D with its ground, trees, plants, snow and colors, or in 2D the same world where it is cut. It shows the share of each mob, and finds features whose order differs from other biomes, with which the game makes no world. DimensionER opens the biomes it names in it.
- FeaturER, the feature editor of WorldER: **Edit Feature** above a file in `worldgen/configured_feature`, `worldgen/feature` or `worldgen/placed_feature` shows a form made for its type, beside the feature in 3D with the textures of the installed game: trees as the game grows them, ores, geodes and most others. A placed feature shows how many tries are left after each step, one chunk with it, and at which heights it is. A block state provider (`worldgen/block_state_provider`) is shown on a square of ground, with the share of each block. BiomER says of each feature what it is and how often it is tried, and opens it in FeaturER; one of the game is copied into the pack first.
- CarvER, the carver editor of WorldER: **Edit Carver** above a file in `worldgen/carver` or `worldgen/configured_carver` shows its values beside what it carves, computed block by block as the game does: in 3D, from the side, from above, across a tunnel and by the height.
- StructurER, the structure editor of WorldER: **Edit Structure** above a file in `worldgen/structure` shows its values beside the structure in 3D, put together by its jigsaw blocks as the game does, from the structure files of the datapack and of the installed game. It is also shown from above, as a tree of its pieces, and as what many of them come to. **Edit Structure Set** above a file in `worldgen/structure_set` shows where they are for a seed, on a map with their grid or rings, and how many are tried on a square kilometre and on 64 chunks.
- TemplatER, for what structures are made of: **Edit Template Pool** (`worldgen/template_pool`) shows each entry in 3D with its share and its jigsaw blocks, and **Edit Processor List** (`worldgen/processor_list`) what the processors make of a structure file, before and after.
- PresetER, the preset editor of WorldER: **Edit World Preset** above a file in `worldgen/world_preset` shows its dimensions, each with its world and its settings as in DimensionER; **Edit Flat Preset** above one in `worldgen/flat_level_generator_preset` shows its layers beside their picture, with the code that the game takes. A checkbox puts a preset into the list where a world is created.
- TimelinER, the timeline editor of WorldER: **Edit Timeline** above a file in `timeline` shows its tracks over the time, colors as gradients, numbers as curves and others as blocks, with keyframes to drag, beside a place that plays its day as the game computes it. Time markers, easings and the dimensions it is used in are edited there too, and world clocks (`world_clock`) show what follows them.
- Fields that name a file which another editor edits have a button to it: loot tables, predicates, enchantments, dialogs, recipes, advancements, biomes, structures and more. One of the game is copied first, where you say. The links above files name their editor.
- World AnalyzER, a window of its own (**Open World AnalyzER** in the command palette, or its buttons in StructurER and DimensionER), for the worlds of the open data packs and of the game:
  - World RenderER shows the world of a seed in 3D, in the Overworld, the Nether, the End and dimensions of data packs, with the trees, plants, snow and colors of each biome. In 2D it is a map of the terrain, elevation, biomes, temperature, downfall, continentalness, erosion, weirdness or any density function, with structures and slime chunks on it. A screenshot of the game can be put beside it or over it, from the place and in the direction that F3+C copies.
  - Seed ReversER looks for seeds whose world has, or has not, a structure, a biome, a slime chunk or a feature such as sulfur springs, dungeons, pumpkins and desert wells at a place or within a radius of it, and the pillars of the End, on all processors at once. From the exact places of some structures it computes the seed of a world within seconds. It shows how many bits of the seed each condition tells, how many seeds are left and how long it takes at the most, and warns when a condition is likely wrong. For a world whose seed was left blank it looks only at the 2^48 seeds that the game makes itself. Each seed that is found can be looked at in World RenderER. Seeds that fit only a part of the conditions can be seen too, chosen by a slider.
  - Coordinate ResolvER tells where some blocks are by how they lie, as grass, stone, netherrack and others are turned by their coordinates alone: each block that is drawn leaves fewer places. It makes a resource pack that shows arrows on these blocks, and reads the arrows out of a screenshot by itself; with the textures of the game one clicks the corners of a block first, or gives an AI the text it makes for that.
- The 3D views of World RenderER, DimensionER, BiomER and Noise SettER have the textures of the installed game. In World RenderER and DimensionER structures stand in the world, put together as the game does it, and so do rare features.
- In World RenderER, DimensionER, Noise SettER and BiomER the official server of the game can make the chunks, after one has agreed to its EULA: every tree, flower, ore and block is that of the game, in all dimensions of the open data packs too. A click on a block tells its name, the world can be cut at a height, and a button goes to the place that F3+C copied.
- The map of World RenderER shows structures as pictures, and can be made as tall as one likes.
- The 3D views have Fullbright, which is on from the start, and a time of the day.
- For slower computers there is Light beside Exact: without the server, less far, and with fewer pixels while the computer cannot keep up.
- World RenderER opens worlds that were played, with what was built in them, and shows what changes when the game saves them. They are only read.
- In 3D the mouse wheel changes how fast one goes, from 1 to 64 blocks a second.
- In StructurER, Connected Pools lists the template pools that the jigsaw blocks of a structure lead to, each with a way to TemplatER. The entries of a pool can be folded, and have a compact view.
- The noises of the game are computed several times as fast.
- The suggestions of all editors have the files of the open data packs, also those that were made while an editor was open. Commands, RecipER and TextER suggest them too: loot tables, predicates, structures, dimensions, tags and more.
- WorldER has a PredicatER of its own: the conditions of features and the target rules of ores are edited as a tree of conditions, in a tab that is always the same as the file it is from. Noises that are written out in a feature or a density function open in NoisER in the same way, and the 3D picture of FeaturER uses them as the game does. It is moved with W, A, S, D, Space and Shift now.
- The coordinates below the previews of WorldER are changed by dragging them to the left and to the right, with Shift faster and with Alt slower; a click writes in them. The pictures glide from block to block, also with the keys and when they are dragged.
- Ctrl+Z and Ctrl+Y work in every editor wherever the focus is: in fields, on sliders, in formulas and in pictures. A value that could not be read is taken back first, and what is typed in one go is one step. Item ComponentER can undo now, and the tree of AdvancementER can redo.
- Where a tag is chosen, **Edit in TagER** opens it. One that has no file in the datapack is created: you are asked where, and it begins with the tag that was there. All editors ask for the path before they create a file, also for a copy of something of the game. Features written out within others open in FeaturER, in a tab of their own.
- Tags that are written without `#`, as in the rules of ores, are no longer taken for blocks that are not there.
- The 3D worlds of DensitER, Noise SettER and DimensionER are shown as the game shows them: in chunks of whole blocks, loaded from near to far by several processors at once, with light, shade, sky and haze. One is within them, looks around with the mouse, and goes up and down with Space, Shift and the wheel. How far one sees is set in `datapackTexter.3d.renderDistance`.
- All other pictures of WorldER are made in the same way: height maps, surfaces and slices in 3D, a cube cut out of the world, the landscape of NoisER, and in 2D the sections and the maps, in tiles from the middle on. What was computed once is kept, and always in full resolution.
- The 3D world of DimensionER has the sky, the haze and the light of its dimension type and, before them, of the biome one is in, also while they are changed in Dimension TypER and BiomER and not saved yet.
- Sounds of the resource packs in the open folders (`assets/<namespace>/sounds.json`) are suggested in the forms of all editors, and written as `{"sound_id": …}`, as the game finds them only so.
- The presets at the top of all editors of WorldER follow every change, say when the file is none of them, and have an empty JSON to begin from nothing.
- In the forms of all editors, adding, removing or moving a value of a list, or choosing another type, no longer takes back what was typed into it just before.
- The predicate of environment attributes has the field its attribute needs.
- Colors with an opacity (#AARRGGBB) have a color picker, and the arrow keys go to the next multiple where only multiples are right.
- In the usage statistics, which only the developer sees, countries with few reports are shown by their names and no longer together as "Other". What is sent stays the same.

## 1.13.0

- TagER, the tag editor: **Edit Tag** above a file in a `tags` folder shows what is in the tag beside everything its registry has, which it knows from the folder. IDs are searched by themselves or by their names in the game, and added one by one or all at once, with pictures of items, blocks, mobs, effects and paintings. Each can be required or not, and be dragged to another place.
- It finds tags that contain each other, also over other tags of the game and the open folders, and IDs that are not there, with which the game does not load the tag.
- Several can be selected with Shift and Ctrl, to be added, removed (Delete), dragged or made optional together. The values can also be shown in one line each.
- **Ctrl+F** in TagER opens a find box like that of VS Code, also with regular expressions, that adds or removes everything it finds.
- Usage statistics count TagER too.

## 1.12.2

- The icon of an advancement says how many components it has beside **Edit in Item ComponentER**, which edits them, in place of a field with their JSON; its count is always there.

## 1.12.1

- The advancement editor shows the ID and the file at its top as the other editors do: the file from the workspace, which a click opens, in place of the folder of the datapack.
- The README shows the editors in pictures at its top.

## 1.12.0

- LootER, the loot table editor: **Edit Loot Table** above a file in a `loot_table` folder shows its pools and entries with their pictures at the left, and the settings of the chosen one beside them. Entries are dragged to other places, groups and pools, and entries and pools are copied with **Ctrl+C** and **Ctrl+V**, also to another table. Conditions open in PredicatER, functions in ModifiER, components of an item in Item ComponentER, formulas in ComputER, and tables written out in an entry in a tab of their own.
- It shows how likely each entry is, with a slider for its weight, and simulates the table up to 100,000 times with luck, the level of an enchantment and the conditions that should pass. Rolls, weights, quality, groups, counts, tags and other loot tables are worked out as the game does.
- In the fields of every editor, the first suggestion that starts with what is typed is chosen already, and **Tab** or **Enter** writes it, as in TextER.
- Usage statistics count LootER too.

## 1.11.2

- **View as Tree** in the advancement editor (also above advancement files, in the context menu of the explorer, and as **Open Advancement Tree** in the command palette) shows how the advancements of a datapack are linked, as the tabs of the game do: a tree for each root on its background, with frames, icons and tooltips. A double click opens an advancement in its editor. The dot at the right of an advancement, dragged onto empty space, makes a child of it. Advancements can be dragged anywhere (with Shift all under them too, by the name of a tree all of it); their places are kept for the datapack, not in its files, and **Auto layout** places them as the game does again.
- The tree also shows what the game does not: advancements without a display, parents that are not in the datapack, files that are not JSON, and parents that go round in a circle.
- Usage statistics are sent every 30 minutes of use, before once a day, and count FiltER and DialogER too. Whether it is the first report of the day is sent with them, so that a day of use still counts once. The notice about them comes once more, as it said once a day.

## 1.11.1

- The extension is now called **Datapack EditER**, as it edits far more than text components. TextER stays the name of the text component editor. Its ID (`ddavid050a.datapack-texter`) and its settings (`datapackTexter.*`) are the same, so nothing has to be set again.

## 1.11.0

- DialogER, the dialog editor (Minecraft 1.21.6 and later): **Edit Dialog** above a file in a `dialog` folder, or above a `dialog show` command of a function, shows the dialog as the game does, with the parts it is made of at the left and the properties of the chosen part at the right. The five types, bodies, inputs, buttons and all their actions are there, after the definitions of [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc). **Try** makes the buttons and inputs of the preview work and says what a click runs. In a function, `$(name)` can stand for texts, numbers and switches: the line then gets its `$`, loses it with the last macro, and values can be tried in the preview. Problems such as an input that a command template asks for but is not there, or a macro in a JSON file, are said where they are. The commands of clicks are read to their end with the command tree of the version: a command that does not exist, is not finished, goes on too long or names an item that is not there is marked, and so are templates the game could not load.
- `datapackTexter.universal.font` is the font of every preview that shows what the game shows: the tooltips of items, and the screen of DialogER. It was `datapackTexter.items.tooltipFont`; what was chosen there still holds until the new one is set.
- Korean and other letters that the bitmaps of the game do not have are drawn with its Unifont in previews with the font of the game.

## 1.10.0

- **Auto Fill** above a `pack.mcmeta` (also at the top right of the editor): choose data pack or resource pack and enter a version of Minecraft, and its `pack_format` and a `description` are written. Since 1.21.9 (25w31a) the game asks for `min_format` and `max_format` too, so these are written with it. Snapshots, pre-releases and release candidates since 1.14 are there; new ones are fetched from [misode/mcmeta](https://github.com/misode/mcmeta). What the file has besides its formats stays.
- FiltER, the filter editor: **Edit Filter** above a `pack.mcmeta` (Minecraft 1.19 and later) shows what its `filter` hides of the packs loaded before it, the game too. The kinds of files of the game are at the left, with a search over all files; each has a card where all of it, folders or single files are chosen, and says how many are hidden. The folder names are those of the versions the pack is for, and rules with patterns of their own, also for other namespaces, have cards too. It opens in the window of the other editors (`datapackTexter.filters.openIn`).
- The suggestions of the fields in every editor go on to the last one: only the first 80 were shown.
- Requests to the internet (usage statistics, advancements of the game to copy) come to an end when no answer comes.

## 1.9.1

- The usage statistics follow the telemetry of VS Code: they are sent while that is on, without asking first, and not while it is off. A notice says so once before anything is sent, and `datapackTexter.telemetry` turns them off on their own. Those who declined or closed the question of 1.9.0 still send nothing.
- The server of the statistics reads no IP address, and sums countries, languages, versions and editors apart.

## 1.9.0

- Usage statistics, sent once a day by those who agree: country, language, version of the extension, and how often and how long each editor is used. There is no ID of the user or the computer, and nothing of files, names or paths. The question comes once, when an editor opens for the first time; until it is agreed to, nothing is counted or sent. The answer can be changed with `datapackTexter.telemetry`, and nothing is sent while the telemetry of VS Code is off. The server that takes them is in `telemetry/`; it deletes them after a year.

## 1.8.0

- ModifiER, the item modifier editor: item modifiers of a datapack (JSON in an `item_modifier` folder, `item_modifiers` before 1.21) are edited as the list of functions they apply. The functions of the Minecraft version are at the left, by what they are for and with a search, as the components of the item component editor; a click adds one as a card, in a form made from vanilla-mcdoc. One function is written alone; two or more are put into a `sequence` and applied from the top down. Cards are moved by dragging or with ↑ and ↓, copied, folded and shown as JSON, with undo and redo. The condition for all of them (26.3 and later), the ID of another item modifier, and functions written for another version (`function`, `conditions` and lists before 26.3, `type` and `condition` since), which are rewritten with one click, are supported.
- In it, numbers open in ComputER (26.3 and later), conditions and item filters in PredicatER, components in Item ComponentER, names and lore in TextER, and the functions inside of a function in a tab of ModifiER.
- The **Edit Item Modifier** CodeLens (`datapackTexter.modifiers.codeLens`), the explorer's context menu and the button above the text editor open it, in the window of the other editors (`datapackTexter.modifiers.openIn`).
- Item ComponentER says whether there are problems in its header, as PredicatER, ModifiER and now EnchantER do, and all of them say **No problems** in place of **Valid**.
- The JSON below the recipe in RecipER changes its height by dragging the bar above it (or with ↑ and ↓ on it), and the window of the game is drawn as large as the rest has room for. The height is kept for all recipes.
- The output of TextER (JSON and commands), RecipER and ComputER is one line high until another height is chosen; a double-click on the bar in TextER and RecipER goes back to it.
- EnchantER is titled with the ID of the enchantment (`namespace:path`).
- A number that is made a number provider starts as a constant of that number, not of 0.

## 1.7.0

- PredicatER, the predicate editor: predicates of a datapack (JSON in a `predicate` folder, `predicates` before 1.21) are edited as a tree of conditions (AND, OR and NOT with what is in them), with the values of the chosen condition beside it, in the forms made from vanilla-mcdoc for the version of the datapack. Conditions are added from a list that can be searched, dragged before, after or into others, grouped, copied and changed to another type, with undo and redo (Delete removes the chosen one, unless a field is being typed into); what the game would refuse is marked in the tree and told beside the value. Conditions written for another version (`condition` before 26.3, `type` since) are rewritten with one click. The **Edit Predicate** CodeLens (`datapackTexter.predicates.codeLens`), the explorer's context menu and the button above the text editor open it, in the window of the other editors (`datapackTexter.predicates.openIn`).
- **Edit in ComputER** in the predicate editor (Minecraft 26.3 and later) opens a number provider, such as that of a score or a chance, in the calculator, to write it as a formula (`(score + 1) * 2`) instead of form in form: an object with a `type` shows only this button. A plain number has none. The predicate is saved first, and the calculator writes only that number into the file; the predicate editor follows it.
- **Edit in Item ComponentER** in the predicate editor opens the exact `components` an item, a block or an entity has to have in the item component editor, as they are the same as those of an item.
- Items inside of an item (`use_remainder`, `bundle_contents`, `charged_projectiles`, …) and the `components` of `can_break` and `can_place_on` open in a tab of their own in the item component editor, as those of a container do. Their names and lore open in the text component editor, as those of the item itself do. The key of a `lock` and the `predicates` of `can_break` and `can_place_on` open in the predicate editor, also those of an item in a command.
- **Edit in PredicatER** opens a condition of another file as a tree, and saves it back into that file: the conditions of a criterion in the advancement editor, the requirements of an effect in the enchantment editor, and the condition of `conditional` and `number_dispatcher` in the calculator, also of a `/compute` command. The first two show this button in place of the form in form there was. What an item or the components of an entity or a block have to be in a criterion opens there as well, without a tree. In the predicate editor itself, the `predicates` of an item, an entity or a block open in a tab of their own.
- The top of the enchantment editor shows the path of the file instead of its ID, starting where the title does, with the controls in one row of the same height and no picture on the save button.
- A component asked for by the predicates of an item (1.21.11 and later) shows only what it can be asked for: its contents, or, for a component without a predicate of its own (such as `food`), that it is there. There is no choice of an empty object any more, which was written as the contents left empty are.
- Choosing another `type` of a number provider where a range is possible too (such as the scores of `entity_scores`) keeps it a provider, with what that type needs, instead of making it a range of `min` and `max`.
- Values that take a number or a number provider start as a number, not as the ID of a provider of the game (`minecraft:brewing/uses_default`).
- The suggestions of a field close when one is chosen, also when the form is drawn again for it.
- Scoreboard objectives of the project are suggested in the field a key is added with, as they are (`hello`, not `minecraft:hello`), and no longer as buttons above it too.
- The calculator writes conditions with `type`, as Minecraft 26.3 and later read them, not with `condition`; those written the older way are marked, as the game refuses them.
- What is written in the JSON tab of a condition in the advancement editor stays when another tab is chosen.
- When what an editor edits is removed or can no longer be read, all editors say so as the text component editor does: a yellow notice, and what was there stays, read-only, until it is back. An editor opened from another one says it as soon as its part is removed there, before that is saved.

## 1.6.9

- The sprite of a text component is checked against the sprites of the atlases, not the files of the textures: `container/furnace/lit_progress` and others whose names leave out their folder (of the interface, paintings, particles, …) are no longer said to be missing in the item component, advancement and enchantment editors, and their right names are suggested.

## 1.6.8

- The color picker of the text component editor (text, shadow and gradient colors) is one of its own: colors can be typed as a hex code (`#ff8800`, `ff8800` or `f80`) beside RGB, and those used last are below, in every tab and after a restart. Gradients that were applied are among them, and in the gradient window: a click puts one on the selected text again. `datapackTexter.recentColors` sets how many are shown (16). Enter or a click elsewhere takes the color, Esc gives it up.
- The list for Atlas also has the sprites of the resource packs in the folders that are open: a choice beside the atlases tells **minecraft:** and each namespace apart. The textures go into the atlases as in the game (such as `textures/item` into `items`), with what the packs write in `assets/minecraft/atlases`; pictures that replace those of the game are shown in their place, and the list follows the files as they change. Completion offers them too, and a sprite of a namespace that is not open is no longer said to be missing. Textures that are in no atlas, which the game cannot show in text, are counted below the list with what to do about them.
- In the calculator, a command of a `.mcfunction` file (`/compute` and the `compute` source of `data modify`) can be changed between `float` and `integer`, beside the command. What the other kind does not have (such as `sin`, or a score) is put into `from_float` / `from_int`, and taken out of it when changed back; the scale is written for `float` only. The kind of a JSON file stays that of its folder.
- The calculator in English shows its texts again instead of their keys (such as `w.command`).

## 1.6.7

- The text components of items in command storage are detected: the name, the lore, … of any `{id: …, components: {…}}` in the value of `data modify storage` and `data merge storage`, also inside of lists and other data, and values written into the components of an item (`data modify storage ns:s item.components."minecraft:lore" append value …`). **Edit in TextER** of the item component editor works for them too.
- Other values of command storage can be anything, so TextER asks: a string in quotes (`data merge storage test {text:""}`) has a blue wavy underline, and the hover on it offers to treat it as a text component and edit it in TextER. IDs with a namespace (`"minecraft:stone"`) are left alone. Before 1.21.5 the component is written into the string, as the game needs it there. An object or a list that is written as a text component, as such a string is once saved, is one without asking.
- The pages of a written book are edited in one tab: the arrows below the page turn to the previous and the next page, with the number of the page and of all pages (`(1/3)`) between them. On the first and the last page they add a page before or after it. The ✕ at the end of the toolbar deletes the page. Opening another page of the same book turns to it in its tab. Nothing is written until it is saved, and then all pages at once; only deleting the last page is written right away, and closes the tab.
- In the item component editor, the pages of a written book are only the button **Edit in TextER**, as the name and the lore are, which opens the book at its first page.

## 1.6.6

- The calculator also opens the `compute` source of `data modify` (`data modify storage ns:s path set compute entity @s integer …`, and `append`, `merge`, `prepend`, `insert <index>`, with `execute … run` and macro lines too): CodeLens, Ctrl+click, hover, the status bar and red underlines, as for `/compute`. It has no scale, as the game has none there: the scale field is hidden, and a scale written there is an error.

## 1.6.5

- EnchantER no longer loses what is typed into an ID field (such as a `type` or an item ID): the form is no longer drawn again at each key, which took the focus, the suggestions and a Korean syllable being composed away, and a type half typed no longer removes the values of the type there was. The form follows the value when it is chosen, entered or left.

## 1.6.4

- Custom data in the advancement editor (the `minecraft:custom_data` of an item predicate, and other values of any keys) is written as misode does: a key typed, then **+** (or Enter), and each value one of true/false, a number, text, a list or an object, which can be changed; a new key starts as an object.
- The **JSON** tab of a value that can be written in several ways stays chosen when clicked, even when what it holds fits another tab too (an object); going back to that tab keeps what was written.

## 1.6.3

- In the text component editor, the color that removes the color is plain white, as text is white unless it says otherwise, instead of white struck through in red; the white at the end of the colors, which did the same, is gone.

## 1.6.2

- The enchantment editor no longer stays blank when the enchantment does not reach its page (as when it opens in a window of its own): the page asks for it again; and an error while drawing it is said on the page.
- The editor group that an editor of Datapack TextER locks in its own window is unlocked again when none of its editors is left there (only files), instead of staying locked.
- The advancement editor suggests the IDs of every registry of the game its forms use, not only a chosen few: biomes, structures, fluids, the types of conditions and providers, … and the tags of the game (biome and structure tags, …); all three editors take the same lists.
- Inventory slots (`container.0`, `weapon.mainhand`, …), translation keys of the pack and entity selectors are suggested where those are written.
- The advancement, enchantment and item component editors suggest what the datapacks of the workspace name, as the text component editor does: scoreboard objectives (the keys of `scores` are chips), teams, tags, score holders, storages and their paths, functions; the enchantment editor also the IDs of the pack's files (predicates, loot tables, …).
- An ID or a name left empty (the `storage` and `path` of a storage provider, the objective of a score) is warned as empty, in all three editors.
- In the advancement editor, a provider of numbers told apart by its `type` (abs, score, storage, …) is an **Object** (객체), not a condition; only loot conditions are called conditions. The NBT path of a storage has no `minecraft:` placeholder.

## 1.6.1

- Opening the calculator of a `compute` line opens the command on that line, even when a calculator opened earlier on the same line number has followed its command to another line since (lines added above it).

## 1.6.0

- EnchantER, the enchantment editor: enchantments of a datapack (JSON in an `enchantment` folder, 1.21 and later) are edited with the forms of the item component editor, made from vanilla-mcdoc for the version of the datapack. The **General** tab has the name, the items, the weight, the level, the anvil cost and the slots; the **Costs** tab the experience costs; the **Effects** tab a card for each effect component (with names in every language of the extension), and beside them the list of effects as the item component editor lists components: a click adds an effect, or one more of it, as an enchantment may have an effect more than once. New effects start with a simple type of the version (such as `run_function` or `add`). What the game would refuse is pointed out. The **Edit Enchantment** CodeLens (`datapackTexter.enchantments.codeLens`), the explorer's context menu and the button above the text editor open it.
- It works as the other editors do: it shares their window (`datapackTexter.enchantments.openIn`), keeps changes until Ctrl+S with undo and redo, asks whether to save them when closed, brings them back after a restart, follows the file when it is changed elsewhere, takes the Minecraft version from `datapackTexter.minecraftVersion` and `pack.mcmeta`, and its tab has an icon as set in `datapackTexter.tabIcons` (an enchanted book with Minecraft items). The name opens in the text component editor with **Edit in TextER**; its card starts folded, as the text components of the item component editor do, and every card can be folded.
- **Edit in TextER** of the item component editor and of the enchantment editor is a button as those of the advancement editor, lighter under the mouse.
- Conditions (such as the `requirements` of an effect), number providers, block predicates and the other types the enchantment uses now have their full lists of types (from the game's registries), and a new condition starts as an entity check. Map keys that can be added, such as the sub predicates of an entity, show as `+ key` chips, as in the advancement editor.
- Changing a `type` in the enchantment editor removes the fields the old type had and the new one has not, and adds what the new one needs, instead of leaving them as unknown.
- Every value with something inside (such as `requirements` or `effect`) and every item of a list can be folded with ▾/▸, in the enchantment editor and the item component editor; a folded one shows its type or its keys, and stays folded while the page is open.
- The enchantment editor does not save while a value it could not take (an empty or wrong number) is on the page, and says so in red at the top. The warnings of the advancement editor (a link that cannot be made, the last requirement, a file changed on disk) show in a bar at the top too, as those of the recipe editor, until the next click or key.

## 1.5.8

- The title and the description of the display of an advancement have **Edit in TextER**, as the text components of the item component editor do: the form is confirmed and the advancement saved, then the text component editor opens on that component in the file.

## 1.5.7

- Advancement IDs cannot lead out of the folder of the advancements: a namespace or a part of the path that is `.` or `..` is refused, and no file is written outside of the `data` folder of the pack whatever the ID (it could be typed as a parent and made with **Make and edit**).
- An advancement whose save did not happen (the open document could not be changed or saved) is told so instead of being shown as saved.
- Changes made in the recipe editor while the file is being saved are kept as unsaved changes, instead of being replaced by what was saved.
- On file systems that tell names apart by case (Linux), advancements of two packs whose folders differ only by case open in windows of their own.
- The tests of the advancement editor work on a copy of the test pack, with a fixed advancement of the game instead of the installed game or the network, so that a slow run leaves nothing behind.

## 1.5.6

- The parents of an advancement in the datapack are checked on the disk when they change and whenever the editor window becomes active, as a file can be deleted without the file watcher telling. A parent that is gone is told with a warning; its node says it is not in the datapack, the advancement shows the problem, and the tab is drawn as without it (the usual work space for a parent that is not `minecraft:`). It comes back when the file does.
- When the file of an advancement being edited is deleted, the advancement editor says so, as the text component editor does: a warning, and the work space tells that the file was deleted or cannot be read. It is no more edited until the file is back, and then editing goes on.
- **Make and edit** next to a parent looks at the disk instead of what the editor saw before: a parent whose file was deleted is made again, instead of a window saying that there is no such file.

## 1.5.5

- The form of the advancement node is titled **Advancement** (with its ID beside it) instead of the title of its display. Its ID is shown faded with a disabled cursor and is no longer edited there: it is where the file is, so the file is renamed or moved to change it.
- An empty advancement file opens with only the node of the advancement itself, as an advancement with nothing in it yet, instead of a display and a criterion that were not in the file. Nothing is written until something is added and saved.

## 1.5.4

- An empty advancement file opens as a new advancement, the root of a tab (icon, title, tab background and a criterion), instead of saying it cannot be read: an unsaved change, which Ctrl+S writes and Ctrl+Z takes back. A file with something that is not JSON is still left to the text editor.
- Enter in a field of a form of the advancement editor confirms the form, as OK does and as in the text component editor; with a completion chosen in the list, Enter puts that in first.
- The work space of the advancement editor shows the background of the tab the advancement is in, tiled and darkened as in the game, without the grid: that of its root, found through its parents in the datapack, and for `minecraft:` parents that are not in it, through the advancements of the installed game. A parent that is neither, or a root without a background, leaves the usual work space.
- The form of a crafting recipe is chosen in the header of the recipe editor (Java · 1.20.4 and earlier, 1.20.5–1.21.1, 1.21.2 and later), and the JSON is written again in it: ingredients as `{item}`/`{tag}` objects or as strings, the result under `item` or `id`. It is an unsaved change, which Ctrl+S saves and Ctrl+Z takes back. What a form cannot say (components of the result before 1.20.5, a #tag among alternatives from 1.21.2, a count above 99) is refused with the reason.
- When the Minecraft version does not read the form of the recipe, the warning asks whether to change the form instead, with a button that writes it as the version reads recipes, and one that sets the newest version that reads this form.

## 1.5.3

- **Choose a picture** of the tab background opens the pictures in a popup of their own, in the middle above the display form: a click puts a picture in, **OK** or a double click keeps it, **Cancel** or Esc gives back what was there. Its folder list has the colors of VS Code, as the other lists.
- The components of the icon are on one line, as they are edited in the item component editor (**Edit in Item ComponentER**).

## 1.5.2

- **Choose a picture** next to the tab background of the advancement editor shows the textures of the installed game (the backgrounds of the game's tabs, blocks and items) as the Atlas of the text component editor shows sprites: with a search, a folder filter, and at most `datapackTexter.spriteLimit` pictures at once. A click puts it in, written as the version reads backgrounds; a double click also closes the list.
- The advancement editor shows **Tab background** in the display form of every advancement again. With a parent it is faded with a disabled cursor, as the slots a recipe does not use, and its tooltip says that the game does not use it, as such an advancement does not start a tab; before, the field disappeared without a word as soon as there was a parent.

## 1.5.1

- AdvancementER is now part of Datapack TextER: advancements (JSON in an `advancement` or `advancements` folder) are edited as a graph from left to right, parent and display → advancement → criteria → requirements → rewards, with forms made per trigger and per Minecraft version from vanilla-mcdoc and problems pointed out as Spyglass does. The **Edit Advancement** CodeLens (`datapackTexter.advancements.codeLens`), the explorer's context menu, the button above the text editor and **Open Advancement Editor** open it. When AdvancementER is installed, Datapack TextER offers to uninstall it, and until then leaves the CodeLens above advancement files to it, so that there is one. The same goes for RecipER and the **Edit Recipe** CodeLens.
- It works as the other editors do: it shares their window (`datapackTexter.advancements.openIn`), takes the Minecraft version from `datapackTexter.minecraftVersion` and `pack.mcmeta`, indents with `datapackTexter.tabSize`, and its tab has an icon as set in `datapackTexter.tabIcons` (a grass block with Minecraft items). Closing it with unsaved changes asks whether to save them (AdvancementER discarded them), and after a restart the tab comes back with them. The settings of AdvancementER (`advancementer.minecraftVersion`, `tabSize`, `openInNewWindow`) are read until those of Datapack TextER are set.
- ID fields are completed as in the other editors instead of with the browser's lists: items, triggers, parents (those of the datapack and, from the installed game, those of Minecraft, without the ones that unlock recipes), tab backgrounds (the textures of the installed game, as a texture ID or a path as the version reads them), functions, recipes, loot tables and the other registries of the version with what the datapack has, `minecraft:` written as `datapackTexter.namespacedIds` says, and several IDs joined by commas.
- Its texts are in the language files (`advancement.…` keys), so it is in every language of the extension, Japanese, Chinese and Spanish included (translated by AI), and follows `datapackTexter.language` without being opened again.
- **Edit in Item ComponentER** next to the icon of the display opens it in the item component editor, after saving the advancement, so that its components are edited with forms. **+ Parent** and **+ Display** in the toolbar put the part at the upper left and the lower left of the advancement, wherever that is.
- A criterion added by double-clicking empty space or dragging a link gets its new requirement node right beside it, at the same height, instead of in the column of the default layout far away. Requirement nodes keep their places by their criteria rather than by their index, so deleting a criterion no longer leaves the requirements after it in the places of others; the places of requirements kept by index before are dropped once, and those requirements are placed beside their criteria again.
- The item component editor has **Edit in TextER** once at the bottom of each card of a text component of an item in a file (custom name, item name, lore), also when the card is folded, as these cards are at first: the text component editor opens on it there, with what was changed last written first. The lines of a lore open together, as TextER edits them.
- The recipe editor: choosing Number or Range for material count (transmute) and allowed generations (book cloning), and the + min / + max chips, show their fields at once; before, the choice was kept but its fields appeared only after something else was changed. A range whose min is above its max is pointed out while it is written, as no count would match it.

## 1.4.0

- One setting, `datapackTexter.namespacedIds`, says for every editor whether new IDs are written with `minecraft:` (by default) or without it: what completion puts in (one entry per ID, found by either form), the types of the calculator, and the components and items the item component editor adds. It takes the place of `datapackTexter.calculator.namespacedTypes`, which is read until it is set.
- Every recipe type of Java Edition, in the window of its block drawn with the game's texture: crafting types on a crafting table (the items of special and dye, imbue or decorated pot recipes in their places), furnaces, the campfire, the stonecutter, the smithing table and the brewing stand. A type picker offers the types of the version of the datapack; changing the type keeps the result. Slots a type does not use are faded, with a disabled cursor. Fields that are no items are set below the window, and a recipe is saved once its items, result and required fields are there.
- The Minecraft version is chosen at the top right as in the text component editor. **Edit components of the result** opens the item component editor on the result (saving unsaved changes first); the output of a brewing recipe is now found as an item by the item component editor too.
- The fields below the window are completed as in the text component editor (the groups of the recipes of the workspace, trim patterns, potions), and objects are edited as in the item component editor: material count and allowed generations as a number or a range with + min and + max, potion contents with + potions and + effects.
- The tabs of all editors have icons, as set in `datapackTexter.tabIcons`: by default the icon the file icon theme of VS Code gives the edited file, or items of Minecraft from the installed game (a book and quill, a diamond pickaxe, redstone dust, a crafting table). The calculator no longer has an icon of its own.
- RecipER is now part of Datapack TextER: crafting recipes (JSON in a `recipe` or `recipes` folder) are edited on a crafting table, with the pictures and names of the items from the installed game, in every language of the extension. The **Edit Recipe** CodeLens, the context menu and the command palette open it.
- It works as the text component editor does: it shares the window of the other editors (`datapackTexter.recipes.openIn`), keeps changes until Ctrl+S with undo and redo, marks unsaved changes with ●, asks whether to save them when closed, brings them back after a restart, and follows the file when it is changed elsewhere. It takes the Minecraft version from `datapackTexter.minecraftVersion` and `pack.mcmeta`: an empty file shows an empty crafting table, and what is filled in is written as that version reads recipes, and a recipe written for other versions is pointed out.
- Item IDs and tags are completed as the fields of the text component editor are: the items of the version, and for ingredients the item tags of the game and the workspace.
- A click chooses a slot (arrow keys move): Ctrl+C copies what it holds, Ctrl+V puts that into another slot, and Delete empties it. Items stay in the slots they are put in; the file keeps the pattern as small as the game does.
- Changes from RecipER: files with comments or trailing commas are read, and saving changes only what differs so they stay; a replaced ingredient keeps its symbol in the pattern; `#tags` show their items from the game too.

## 1.3.7

- In Korean, "component" is now 구성 요소 instead of 컴포넌트, in the editors, the messages, the settings and the README.

## 1.3.6

- Japanese (`ja_jp`), Simplified Chinese (`zh_cn`) and Spanish (`es_es`): the editors, the calculator, the messages, and the command names and settings. Auto picks them where VS Code is in that language. They were translated by AI and not yet checked by native speakers; please report mistranslations in the [issues](https://github.com/DDAVID050A/datapack-texter/issues).
- All texts of the text component editor, the calculator and the item component editor are in two files, as the language files of Minecraft: `lang/en_us.json` and `lang/ko_kr.json`, under keys such as `text.save`, `computer.w.unsaved` and `component.info.lore.name`. A text missing in Korean falls back to English. The command names, settings and description of package.json are there too (`package.…`); the build writes the package.nls files that VS Code reads from them.
- A language is added by adding its file: `lang/<code>.json` with the code of the game (`ja_jp`, …), its `language.name` and `language.code`, and any of the keys of `en_us.json`. Nothing in the code names a language. The build lists every file in the `datapackTexter.language` setting (now `auto`, `en_us`, `ko_kr`; `en` and `ko` still work) and writes its `package.nls.<locale>.json`; Auto picks the file of the language of VS Code. The item component editor and the calculator get their texts from the extension instead of bundling them, and the names of items and enchantments are read from the game in that language as well.
- Minecraft 26.4 (data pack format 129) is supported everywhere. The text component editor has its commands, registries, sprites, keys and translation keys (`datapackTexter.minecraftVersion`: 26.4, and Auto finds it in `pack.mcmeta`); text in the new `sulfur_cube_archetype` files is found. The item component editor uses the data of the release instead of that of 26.4-pre-2. The calculator needed no change: context providers, `/compute` and the numeric environment attributes are the same as in 26.3.

## 1.3.4

- The calculator takes `tan`, `cot`, `sec` and `csc`, which providers do not have, and writes them with `sin` and `cos`: `tan(x)` is written as `sin(x) / cos(x)`, `cot(x)` as `cos(x) / sin(x)`, `sec(x)` as `1 / cos(x)` and `csc(x)` as `1 / sin(x)`.

## 1.3.3

- In the calculator, any two values with no operator between them multiply: numbers, pills, functions, constants and brackets, on either side. `2[Storage]`, `[Storage]2`, `[Storage]sin(1)`, `sin(1)[Storage]`, `[Storage](1+2)`, `(1+2)[Storage]` and `sqrt(4)3` are all products, which bind tighter than `*` and `/`. With a space between them an operator is still needed, except before `(`.

## 1.3.2

- The pills of the calculator are checked as the capsules of the text component editor are: a pill that Minecraft refuses, and with it the whole provider or function, is dark red and says why (an ID or a storage that is not written correctly, an NBT path that is not, a score holder or objective name the game does not take). One that the game takes but that may give nothing has a red edge and says why: a storage nothing in the datapack writes, an objective it does not create, a reference to a provider not found in the workspace, an environment attribute the calculator does not know.

## 1.3.1

- In the calculator, two pills (Score, Storage, references, …) with nothing between them multiply, as `5(2)` and `5sin(5)` do: [Storage][Storage] is `[Storage] * [Storage]`. A message about a missing operator names a pill by its JSON instead of "[object Object]".

## 1.3.0

- The top of the item component editor shows the item as the game does in the inventory: its picture in a slot with its name below. With the mouse over it, the slot lights up and the tooltip appears as in the game, beside the mouse: drawn with the tooltip sprites of the game (and those of `tooltip_style`), with colours, shadows, bold, italic, underlined, strikethrough and obfuscated text. It has every line the game shows: enchantments, attribute modifiers (with the default ones of the item, and the attack of the player added for weapons), potion effects, trims, banner patterns, dyes, lore, book authors, rocket flights and explosions, crossbow projectiles, container contents, instruments, music, pot sherds, Unbreakable, and the blocks it can break or be placed on. Its text is in the font of VS Code, or in the font of Minecraft with `datapackTexter.items.tooltipFont`. An item whose tooltip the game hides (`tooltip_display`, `hide_tooltip`) shows none.
- The picture follows `item_model`, the item definitions and their conditions (custom_model_data, trims, damage, block states, …), tints (dyes, potions, grass, map colours), trims made from their palettes, banner patterns and the enchantment glint. Blocks, chests, shulker boxes, heads, banners and shields are drawn in 3D; a texture that is not there is shown as the magenta and black squares of the game.
- The `container` component is shown in the window of its block, as in the game: chests, barrels, shulker boxes, dispensers, droppers, hoppers, furnaces, smokers, blast furnaces, brewing stands and crafters use the textures of the game; other blocks get slots of the same look. Each slot shows its item, count and tooltip. Double-click a slot to edit its item in a tab of its own: what is changed there goes into the container, and from there into the document (and containers inside containers work the same way). Drag an item to move it to another slot, copy it to another slot with Ctrl+C and Ctrl+V (also between tabs, and from text such as `{id:"minecraft:stone",count:64}` or just an item id), and empty a slot with Delete. "Tree" shows the component as before.
- Textures and names come from the installed game (the version of the editor, from `datapackTexter.minecraftFolder`) and from the resource packs of the workspace; nothing of the game comes with the extension. Korean names are read from the assets of the game as well.

## 1.2.0

- The item component editor of Item ComponentER is now part of Datapack TextER: item components of `.mcfunction` and JSON files of datapacks (Minecraft 1.20.5 to 26.4) are edited with forms that know required values, dependencies and versions. Open it with the **Edit components** CodeLens, the context menu or Ctrl+Alt+C; problems, quick fixes, completion and hover work in the text editor too.
- It shares the language (`datapackTexter.language`), the window and the maximizing with the text component editor and the calculator, and its tabs do not come back after a restart.
- Its settings are `datapackTexter.items.*`; those of Item ComponentER (`itemComponenter.*`) are still read until the new ones are set. If Item ComponentER is still installed, Datapack TextER offers to uninstall it.

## 1.1.8

- The text component editor no longer takes a component put in right before the one it edits, at the same spot, for its own: it moves along with its component, so saving never overwrites the new one.
- Names from a deleted file no longer come back in completions when the file was still being read, or waiting to be read, as it was deleted.
- Find counts up to 20,000 matches inside the selection it searches in, rather than cutting the list off first and then keeping those in the selection; Replace All replaces every match, past 20,000 too.
- Saving a provider file from the calculator changes only what differs, so its comments, trailing commas and layout stay.
- A regular expression with a line break written as `\x0A`, `\u000A`, `\u{A}` or `\cJ` (or the same for `\r`) searches across lines, as one with `\n` does.

## 1.1.7

- Pasting a copied capsule in the text component editor no longer adds `{"text":"  "}` after it. The Windows clipboard puts line breaks around what was copied, and they came in as two spaces.

## 1.1.6

- Copying from the text component editor puts each capsule (Score, Selector, …) into the plain text as the component it stands for, such as `{"score":{"name":"@s","objective":"o"}}`, instead of leaving it out with two spaces where it was. Pasting into the editor still gives the capsule back.

## 1.1.5

- Text component editor tabs no longer come back after VS Code is restarted, so no empty editor or window shows up. Save before quitting: unsaved changes in it are not kept.

## 1.1.4

- The Score and Storage dialogs of the calculator look like those of the text component editor: the same labels (Score holder, Objective, Storage ID, NBT path), hints, widths and buttons (Cancel, Insert, Apply, Delete), with Storage's fields one under another. Suggestions show while you write, not as soon as a field is entered (Ctrl+Space shows them).

## 1.1.3

- The calculator follows its compute command as the text component editor follows its text: when lines are added or removed above it, it stays on it and its title shows the new line. When the command is deleted or can no longer be read, what is written stays, read-only, and it never takes another command for it; undoing the deletion or fixing the line lets you go on. Saving is refused while the command is gone.
- Unsaved calculator changes come back after a restart only where their command is found for sure; otherwise they are shown read-only to copy from, as in the text component editor.

## 1.1.2

- In the text component editor, the mouse pointer turns into a hand over a capsule, and a chosen capsule is filled with the selection colour, as in the calculator.

## 1.1.1

- In the calculator, a double-click edits a Score, Storage or other capsule; a single click selects it. Ctrl+C and Ctrl+X copy capsules as capsules: pasted into a calculator, they come back as they were.

## 1.1.0

- Text components open with Ctrl+click too, not only Ctrl+Alt+click. Ctrl+hover shows the text, and it no longer matters where the cursor was.
- The calculator of Datapack ComputER is now part of Datapack TextER: `context_float_provider` / `context_int_provider` files and `/compute` commands (Minecraft 26.3+) are edited like a calculator. Open it with the CodeLens, Ctrl+Alt+click, Ctrl+Alt+Enter or the Context Providers view.
- It shares the language, the window, the maximizing and the datapack's names for Score and Storage with the text component editor, and comes back with its unsaved changes after a restart.
- It has the find widget of the text component editor (Ctrl+F, Ctrl+H, match case, whole word, regular expressions, in selection, replace one or all), and its save, undo, redo and find keys follow `datapackTexter.shortcuts.*`.
- A number right against a function or a constant multiplies, as `5(2)` does: `5sin(5)` = `5 * sin(5)`, `2sqrt(2)` = `2 * sqrt(2)`, `2pi` = `2 * pi`.
- The calculator and the text component editor share one window: whichever opens first makes it, the other opens its tabs there, and closing the window closes them all.
- Its settings are `datapackTexter.calculator.*`; those of Datapack ComputER are still read until the new ones are set. If Datapack ComputER is still installed, Datapack TextER offers to uninstall it.

## 1.0.10

- Find with regular expressions: `\s` now matches line breaks too, so `a\s+b` finds `a` and `b` on two lines, as `a\nb` does.
- The packaging tool no longer uses a version of minimatch with known vulnerabilities (only used to build the extension, not part of it).

## 1.0.9

- A damaged or foreign Minecraft jar can no longer make the extension allocate gigabytes or crash the extension host: the sizes and positions the jar gives are checked against the file before anything is read.

## 1.0.8

- After a restart, unsaved changes come back only on the text component they were written for, found by its text. When it cannot be found for sure (it was deleted or changed while VS Code was closed), they are shown but not linked to the file, so saving can no longer overwrite another component.
- When the file cannot be written to the disk (it is read-only, for example), the changes stay unsaved and keep their mark; saving again tries again.
- Completions no longer offer what is in a folder that was removed from the workspace.

## 1.0.7

- The language can be chosen in the settings (`datapackTexter.language`): Auto (English, or Korean where VS Code is in Korean), English or 한국어. It applies at once, also to open editors.

## 1.0.6

- Tabs of the editor that were open when VS Code was closed come back when it starts again, with unsaved content, instead of an empty window. A tab whose component is gone from its file is closed.
- More tags on the Marketplace, so that the extension is easier to find.

## 1.0.5

- The Marketplace page describes the extension as a WYSIWYG editor for text components, with tags to find it by.

## 1.0.4

- Replace all is Ctrl+Alt+Enter only by default; Shift+Enter no longer replaces all. It can be set again in `datapackTexter.shortcuts.replaceAll`.

## 1.0.3

- Ctrl+Alt+Enter replaces all, as in VS Code; it works in the find box, too.

## 1.0.2

- In macro lines of functions, $(name) can also stand for a value without quotes, such as "bold":$(b); such components can now be opened and are written back as they were.
- The editor warns when a macro line would make Minecraft refuse the function: a variable name with other than letters, digits and _, a $( that is not closed, or no variable at all.

## 1.0.1

- An inserted content can become another kind: choose it at the top left of its form when changing it, for example Score into Entity. What both kinds have, such as the target, is kept.

## 1.0.0

- The first full release. A new demonstration video and animation.

## 0.0.27

- Completion no longer needs Spyglass: the extension completes commands, selectors, score holders, objectives, tags, teams, storages, NBT paths, IDs of items, entities, blocks and dialogs, data components, translation keys and text components itself, from the data of each Minecraft version and from the datapack's own files.
- The fields of click and hover events are completed, too: the command, the dialog, the item and its components, the entity type, the count, the page, the address and the UUID of an entity.
- The click event form explains allow_op_features: since 26.3, run_command, show_dialog and custom on a sign only work when the sign allows them. The note stands out when the text is on a sign.

## 0.0.26

- Double-clicking a color on the bar of a gradient opens its color picker, as does Enter or Space.
- Shadow colors can be a gradient, too: the button after the opacity of the shadow.

## 0.0.25

- Clearer explanation of the rule for player names.

## 0.0.24

- Inserted contents that Minecraft refuses, so that it does not load the whole file or function, are shown as dark red capsules: wrong selectors, positions, NBT paths, IDs, player names and more, as each version reads them. The rules were found by reading components with the game itself.
- Keybind gets a red border for a key that the game does not have.
- No NBT coloring and interpreting can be chosen together again; it is marked instead.

## 0.0.23

- The forms of inserted contents complete what is written with [Spyglass](https://github.com/SpyglassMC/Spyglass), if it is installed: score holders and objectives, selectors, NBT paths, positions, storages, translation keys and more.
- Score, Keybind and fonts complete while writing. The setting `datapackTexter.showLists` shows lists below the fields, too (off by default).
- Score and Entity are shown with a red border when their selector can mean more than one target.

## 0.0.22

- Ctrl+Shift+V pastes without formatting.
- Find (Ctrl+F) and replace (Ctrl+H), with match case, whole word, regular expressions, find in selection and preserve case as in VS Code. In the replace box, Enter replaces one and Shift+Enter replaces all.
- All keyboard shortcuts can be changed in the settings (`datapackTexter.shortcuts.*`).
- Minecraft 1.20.5 and all later versions can be chosen (`datapackTexter.minecraftVersion`). Detection, the written format and what can be inserted follow the version.
- The version is `Auto` by default: it is taken from `pack_format` in `pack.mcmeta`. It can also be chosen at the top of the editor.

## 0.0.21

- Sprites for Atlas can be chosen from a searchable list of the game's sprites. The atlas is filled in by itself. Pictures are read from the installed game.
- The setting `datapackTexter.spriteLimit` sets how many sprites the list shows at once (800 by default, -1 for no limit).
- Added gradients: select text and press the rainbow button beside the colors. The colors can be moved with the mouse.
- Atlas is shown as its picture on the page, with its color as the background. A sprite the game does not have is shown as text with a red border.
- The text of a hover event can be edited like the page itself: shadow colors, gradients, inserted contents, fonts, insertions and further click and hover events.

## 0.0.20

- The mouse pointer is slanted over italic text.

## 0.0.19

- Added fonts and insertion.

## 0.0.18

- The height of the output can be changed with the mouse, from 1 to 8 lines. It is remembered, separately for commands and JSON.
- Until then, the output of JSON grows to six lines and scrolls beyond that.

## 0.0.17

- The slanted text cursor is now as thin as the upright one.

## 0.0.16

- The first element of the output now also sets the color to white, so that text without a color is white everywhere.
- The text cursor takes the color of what you type, and is slanted for italics.

## 0.0.15

- The output of commands shows at most four lines and scrolls beyond that.

## 0.0.14

- The editor window is maximized sooner: 0.2 seconds after it appears. The setting `datapackTexter.maximizeDelay` changes this from 0.1 to 1.5 seconds.

## 0.0.13

- Each text component now opens in its own tab of the editor window, instead of replacing the one before.
- Added a + button that opens another text component of the open files.
- The tab shows the line of the text component.

## 0.0.12

- New icon.

## 0.0.11

- The extension is now called Datapack TextER.

## 0.0.10

- Added the setting `datapackTexter.tabSize`: the number of spaces for indentation in JSON files. It is 4 by default, and no longer taken from the text editor.

## 0.0.9

- Added a button that copies the output.

## 0.0.8

- Hover events are now marked above the text, so they no longer overlap the mark of a click event below it.

## 0.0.7

- Underlines and strikethroughs in the editor now always have the color of their text.

## 0.0.6

- Added click events and hover events. Select text and choose Click event or Hover event.
- Events of the old format (clickEvent, hoverEvent) become the new one when you edit them.

## 0.0.5

- The first element of the output now turns off all formatting, so that item lore and custom names are no longer italic unless you make them so.

## 0.0.4

- Renamed the "Shadow" label to "Shadow Color".

## 0.0.3

- Added a demonstration and a link to the full video to the description.

## 0.0.2

- Added shadow colors: choose a color and opacity, or turn the shadow off.

## 0.0.1

- First release.
