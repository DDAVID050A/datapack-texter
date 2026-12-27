# Datapack EditER

*Formerly Datapack TextER. TextER is now the name of its text component editor.*

**The best tool for editing Minecraft datapacks — WYSIWYG: what you see is what you get in the game.**

| TextER · Text components | Item ComponentER · Item components |
|:---|:---|
| [![TextER: Text components](images/texter.png)](images/texter.png) | [![Item ComponentER: Item components](images/item-componenter.png)](images/item-componenter.png) |
| **AdvancementER · Advancements**<br>[![AdvancementER: Advancements](images/advancementer.png)](images/advancementer.png) | **AdvancementER · Tree View**<br>[![AdvancementER: Tree View](images/advancement-tree.png)](images/advancement-tree.png) |
| **EnchantER · Enchantments**<br>[![EnchantER: Enchantments](images/enchanter.png)](images/enchanter.png) | **PredicatER · Predicates**<br>[![PredicatER: Predicates](images/predicater.png)](images/predicater.png) |
| **ModifiER · Item modifiers**<br>[![ModifiER: Item modifiers](images/modifier.png)](images/modifier.png) | **DialogER · Dialogs**<br>[![DialogER: Dialogs](images/dialoger.png)](images/dialoger.png) |

Edit the text components of Minecraft: Java Edition datapacks like a document, their context providers and `/compute` commands like a calculator, their item components with forms, their crafting recipes on a crafting table, their advancements as a graph, their enchantments with forms, their predicates as a tree, their item modifiers as a list of functions, their loot tables with chances and a simulation, and their tags with everything of their registry beside them.

[한국어](#한국어)

![Editing text components of a datapack with Datapack EditER](gif.gif)

▶ [Watch the full video on YouTube](https://youtu.be/ZB28Wy_q8oI)

## How to use

1. Open an `.mcfunction` file or a datapack JSON file. Text components are underlined with dots.
2. **Ctrl+click** or **Ctrl+Alt+click** one. It opens in a new window.
3. Write and format the text.
4. Press **Ctrl+S**. Nothing is written to the file before that.
5. To work on several at once, Ctrl+click another one or press **+** at the top right of the window. Each opens in its own tab.

You can also right-click and choose **Edit Text Component**. Use this for a command whose text is not written yet, such as `tellraw @a ` (with a space at the end).

Bold text in the middle of a sentence becomes:

```json
[{"text":"","bold":false,"italic":false,"underlined":false,"strikethrough":false,"obfuscated":false,"color":"white"},{"text":"abc"},{"text":"de","bold":true},{"text":"fgh"}]
```

The first element turns off formatting that the game adds by itself, such as the italics and the color of item lore.

## Features

- Bold, italic, underline, strikethrough, obfuscated, the 16 named colors, custom colors, gradients and shadow colors (also as gradients)
- Insert Translate, Score, Selector, Keybind, Block, Entity, Storage, Atlas and Player. Double-click one to change it; the list at the top left of the form turns it into another kind. Sprites for Atlas can be chosen from a searchable list, with pictures if this version of Minecraft is installed; those of the resource packs in the open folders are under their namespace, beside the atlases. A red border means the game has no such sprite. What you write in the forms is completed: commands, selectors, score holders, objectives, tags, NBT paths, IDs of items, entities and dialogs, translation keys and more, from the game's data of your version and from your datapack's own files. No other extension is needed. Score and Entity get a red border when their selector can mean more than one target. A dark red capsule is one that Minecraft refuses, so that the whole file or function is not loaded.
- Item lore is edited as a whole, one line per lore line
- Find and replace with match case, whole word and regular expressions, and pasting without formatting
- The form for click events explains allow_op_features: since 26.3, a command, dialog or custom action on a sign only works when the sign has allow_op_features:true.
- Click and hover events. The text shown on hover is edited the same way, with everything the page can do.
- Fonts, and insertion (text put into the chat box on Shift+click)
- Other properties are kept
- The pages of a written book are in one tab: arrows below the page turn it, or add a page past either end, and ✕ deletes it. Saving writes all pages
- Commands are written on one line, JSON files over several lines

### Where it works

- Commands: `tellraw`, `title`, `bossbar`, `scoreboard`, `team`, item components (`give`, `item`, `clear`, ...), entity and block data (`summon`, `setblock`, `data`, ...), `dialog` and more
- JSON: advancements, loot tables, item modifiers, dialogs, enchantments, recipes, `pack.mcmeta` and more

In command storage, which can hold anything, only the components of items (`{id: …, components: {…}}`) and what is written as a text component (`{text: …, color: …}`) are detected. Other strings (`data merge storage test {text:""}`) have a blue wavy underline: hover over one to treat it as a text component and edit it. Function arguments, NBT path filters and commands inside strings are not detected.

## Calculator

For Minecraft 26.3 and later: **`context_float_provider`** / **`context_int_provider`** files, **`/compute`** commands and the **`compute`** source of `data modify` are edited like a calculator. You type math, and it writes the JSON.

| You type | Written |
|---|---|
| `(1+1)` | `{"type": "minecraft:add", "inputs": [1, 1]}` |
| `(2+7)*3` | `{"type": "minecraft:mul", "inputs": [{"type": "minecraft:add", "inputs": [2, 7]}, 3]}` |
| `8/2(2)` | `8 / (2 * 2)` → `= 2` |

- Open it with the **Open Float/Int calculator** CodeLens above a provider file or a `compute` line, by Ctrl+Alt+click or Ctrl+click on a value, with **Ctrl+Alt+Enter**, or from the **Context Providers** view in the Explorer. It opens like the text component editor: in its own window, or beside (`datapackTexter.calculator.openIn`). The calculator and the text component editor share one window: whichever opens first makes it, the other opens its tabs there, and closing the window closes them all.
- Plain math: `+ - * /`, `%`, `//` (floor_div), `^`, `|a|`, `sqrt`, `sin`, `cos`, `tan`, `cot`, `sec`, `csc` (written with `sin` and `cos`, as providers have no others), `ceil`, `floor`, `round`, `truncate`, `max`, `min`, `avg`, `length`, `floor_mod`, `uniform`, `binomial`, `constant`, `weighted_list`, `conditional`, `number_dispatcher`, `from_int`, `from_float`. Any two values with no operator between them multiply (numbers, capsules, functions, constants and brackets, on either side): `5(2)` is `5 * 2`, `5sin(5)` is `5 * sin(5)`, `sin(5)2` is `sin(5) * 2`, `2pi` is `2 * pi`, and `2[Score]`, `[Score](1+2)` or two capsules side by side are products too. These bind tighter than `*` and `/`.
- Game data are capsules: Storage, Score, Environment, Enchantment, Reference and conditions (Chance, Predicate). Double-click one to edit it. As in the text component editor, a dark red capsule is one Minecraft refuses (and with it the whole provider or function), and a red edge means it may give nothing, such as a storage nothing in the datapack writes or an objective it does not create; the mouse over it says why. Copying keeps capsules as capsules, so they come back as they were when pasted. Score and Storage suggest the objectives, score holders and storages of your datapack, the same as the text component editor.
- Every function is a button with a description; buttons that cannot be used where the cursor is are turned off. Mistakes are shown in red and cannot be saved.
- The result is shown next to the output (`= 27`, or the average and range of random values). It is a preview: `from_float` rounding, conditions other than `random_chance`, tags and macros may differ from the game.
- `/compute`: `float` or `integer` is chosen beside the command. Only that, the provider and the scale are replaced when saving; `execute … run compute …` works too. Broken `compute` lines are underlined in red.
- `data modify … set|append|merge|prepend|insert <index> compute …`: the same, without a scale, as the game has none there.
- Macros such as `$(base) * 2` are written as they are and count as 0 in the result. They are allowed only on lines starting with `$`, which is added or removed when saving.
- Find and replace work as in the text component editor (Ctrl+F, Ctrl+H, match case, whole word, regular expressions, in selection); a capsule counts as one thing that is not text. Save, undo, redo and the find keys follow `datapackTexter.shortcuts.*`.
- As in the text component editor, changes are written only with Ctrl+S and closing with unsaved changes asks first. Unlike the text component editor, whose tabs do not come back after a restart, an open calculator comes back with its unsaved changes.

The calculator was the extension Datapack ComputER, which is now part of Datapack EditER. Its settings (`datapackComputer.*`) are still read until the new ones are set; uninstall Datapack ComputER, or both do everything twice.

## Item components

For Minecraft 1.20.5 to 26.4: the **item components** of items in your datapack are edited with forms that know their required values, dependencies and versions.

| Goal | How |
|---|---|
| Edit an item in a document | The **Edit components** CodeLens above the item, the context menu, or **Ctrl+Alt+C** |
| Create a new item | Command palette → **Datapack EditER: Create New Item** (export as `/give`, recipe, loot table and more) |
| Add a single component | Command palette → **Datapack EditER: Quickly Add Item Component** |
| Change the version | `MC x.y.z` in the status bar |

- Items are found in `.mcfunction` files (`give`, `item replace … with`, the tool of `loot … mine/fish`, items inside SNBT such as `summon` and `data`, macros and line continuations) and in `data/**/*.json` (recipe results, advancement icons, `set_components`, villager trades, `components` of item predicates and more).
- The top of the editor shows the item as the game does in the inventory: its picture, its name below it, and, with the mouse over it, its tooltip drawn as in the game, with every line it shows (enchantments, attribute modifiers, potion effects, trim, banner patterns, lore, …; none when the game hides it). The picture follows `item_model`, item definitions, tints, trims, banner patterns and the enchantment glint; blocks, chests, heads, banners and shields are drawn in 3D, and a texture that is not there is shown as the magenta and black squares of the game. Textures come from the installed game of the version of the editor and from the resource packs of the workspace.
- The `container` component is shown in the window of its block (chest, shulker box, furnace, hopper, brewing stand, …) with the items in their slots. Double-click a slot to edit its item in a tab of its own; the changes go back into the container. Drag items between slots, copy them with Ctrl+C and Ctrl+V, and empty a slot with Delete.
- Changes in the editor are written to the document at once, and the editor follows changes in the document. Ctrl+S in the editor saves the document; to undo, click into the document and press Ctrl+Z. Each item opens in its own tab; the `+` button opens another item of the open files, or a new one.
- It opens like the text component editor and the calculator, and shares their window (`datapackTexter.items.openIn`). Its tabs do not come back after a restart.
- Adding a component fills in its required values and the components it needs (`food` → `consumable`, `max_damage` → `damage`, …), and keeps conflicting ones apart (`max_stack_size` of items with durability). Values are checked: types, ranges, counts, choices, IDs of vanilla and of your workspace, and the components and values of the version, which comes from `pack.mcmeta`. Problems are shown in the editor and in the document, with quick fixes (Ctrl+.).
- A text component of the item (custom name, item name, the lore, …) has **Edit in TextER** at the bottom of its card, which starts folded: the text component editor opens on it in the file.
- Rules between components are written by hand and do not cover all hard-coded behaviour. Item predicates of commands such as `clear` and `execute if items` cannot be edited, and editing `components` in JSON reformats that object.

The item component editor was the extension Item ComponentER, which is now part of Datapack EditER. Its settings (`itemComponenter.*`) are still read until the new ones are set; uninstall Item ComponentER, or both do everything twice.

## Recipes

Recipes (JSON in a `recipe` or `recipes` folder) are edited in the window of the block they are made in, drawn with the texture of the installed game: crafting on a crafting table, smelting, blasting and smoking in their furnaces, campfire cooking, stonecutting, smithing (transform and trim) on a smithing table, and brewing on a brewing stand, with the pictures and names of the items. The type is chosen at the top, among the types of the Minecraft version of the datapack; the other fields of a type (experience, cooking time, recipe book group and category, trim pattern, …) are below the window.

| Goal | How |
|---|---|
| Edit a recipe | The **Edit Recipe** CodeLens at the top of the file, the context menu, or the button at the top right of the text editor |
| Change a slot | Double-click it, or press Enter on it; type an item ID, a `#tag`, or alternatives joined by `\|` |
| Copy, paste, empty a slot | Click it to choose it (arrow keys move), then Ctrl+C, Ctrl+V or Delete |
| Edit the components of the result | **Edit components of the result** in the toolbar or in the dialog of the result: the item component editor opens on it (unsaved changes are saved first) |
| Change the Minecraft version | **Minecraft** at the top right, as in the text component editor (`datapackTexter.minecraftVersion`) |
| Write a new recipe | Open the editor on an empty file: an empty crafting table. Fill in the slots and the result and save; the recipe is written as the version of the datapack reads recipes |

- Every recipe type of Java Edition (crafting shaped, shapeless, transmute, dye, imbue, decorated pot and the special ones; smelting, blasting, smoking, campfire cooking; stonecutting; smithing transform and trim; brewing), each written as its version writes it (ingredients as IDs or as `{item}` objects, results with or without a count), and shaped and shapeless recipes of Bedrock Edition. Each recipe keeps the way it is written; the editor warns when the Minecraft version of the datapack does not read it. A tag takes turns showing its items, from the datapack and the game. Items stay in the slots they are put in, while the file keeps the pattern as small as the game does.
- Item IDs are completed as the fields of the text component editor are: the items of the version of the datapack, and for ingredients the item tags of the game and of the workspace (`#planks` or `#minecraft:planks`). Arrow keys choose, Enter or Tab puts one in (in the part between `|`), Escape closes the list.
- It opens and saves as the text component editor does: in the window it shares with the other editors (`datapackTexter.recipes.openIn`), changes stay in the editor until Ctrl+S, with undo and redo (the shortcuts of `datapackTexter.shortcuts`), and ● marks unsaved changes. Closing it with unsaved changes asks whether to save them, and after a restart the tab comes back with them. When the file is changed elsewhere the editor follows it, or, with unsaved changes, says that saving replaces that change. Saving changes only what differs, so comments and the layout of the rest stay.

The recipe editor was RecipER, which is now part of Datapack EditER; uninstall RecipER, or both do everything twice.

## Advancements

Advancements (JSON in an `advancement` or `advancements` folder) are edited as a graph that flows from left to right: the parent and the display lead into the advancement itself, its criteria come out of it, the criteria meet in requirements (one criterion of a requirement is enough, every requirement is needed), and the rewards follow.

| Goal | How |
|---|---|
| Edit an advancement | The **Edit Advancement** CodeLens at the top of the file, the context menu of the explorer, the button at the top right of the text editor, or **Open Advancement Editor** in the command palette (choose one, or make a new one) |
| Add a part | **+ Parent**, **+ Display**, **+ Criterion** (common triggers and a search) and **+ Rewards** in the toolbar, or the right-click menu |
| Link parts | Drag the right dot of a part onto another, or onto empty space for a new one; click a link and press Delete to cut it |
| Edit a part | Double-click it: its form opens. Changes show in the graph and the output at once; **OK** keeps them, **Cancel** (Esc) takes them back |
| Move around | Left drag selects, wheel-button drag pans, the wheel zooms, F fits; Ctrl+Z, Ctrl+Y, Ctrl+D duplicates criteria |
| Change the Minecraft version | **Minecraft** at the top right, as in the other editors (`datapackTexter.minecraftVersion`) |
| See how advancements are linked | **View as Tree** in the toolbar or above the file: the trees of the datapack, as in the game. Double-click one to edit it |
| Make a child | In the tree, drag the dot at the right of an advancement onto empty space |
| Arrange the tree | Drag advancements anywhere (Shift: with all under them), or a whole tree by its name. **Auto layout** places them as the game does again |

- The conditions of a criterion are a form made per trigger and per Minecraft version from the definitions of [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc): conditions that are set are rows, those that are not yet are `+ name` chips, and entities, items, blocks and their components have forms of their own. What the game would refuse (missing or unknown keys, wrong values) is pointed out as Spyglass does; **Raw** edits the JSON as it is.
- IDs are completed as in the other editors: items, triggers, parents, functions, recipes, loot tables and the other registries of the version, with what the datapack has. Several IDs are joined by commas; `datapackTexter.namespacedIds` says whether `minecraft:` is written.
- The tab background can be chosen from the pictures of the installed game with **Choose a picture**, as the Atlas of the text component editor (`datapackTexter.spriteLimit` pictures at once).
- **Edit** next to a parent opens it in its own window; a parent that is not in the datapack is made first, from the game's own for `minecraft:` advancements.
- It opens and saves as the other editors do: in the window it shares with them (`datapackTexter.advancements.openIn`), changes stay in the editor until Ctrl+S, ● marks unsaved changes, closing it with unsaved changes asks whether to save them, and after a restart the tab comes back with them. Where the parts are drawn is kept per file, not in the file.

The advancement editor was AdvancementER, which is now part of Datapack EditER; uninstall AdvancementER, or both do everything twice.

## Enchantments

EnchantER edits the enchantments of a datapack (JSON in an `enchantment` folder, Minecraft 1.21 and later) with the forms of the item component editor, made from the definitions of [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc) for the Minecraft version of the datapack.

| Goal | How |
|---|---|
| Edit an enchantment | The **Edit Enchantment** CodeLens at the top of the file, the context menu of the explorer, or the button at the top right of the text editor |
| Add an effect | The list of effects in the **Effects** tab, as the list of components of the item component editor: a click adds the effect, or one more of it (an enchantment, unlike an item, may have an effect more than once) |
| Change the name, items, weight, level and slots | The **General** tab; the name (`description`) also opens in the text component editor with **Edit in TextER** |
| Change the experience costs | The **Costs** tab: the cost at level 1 and its increase per level |

- Each effect component is a card with its form, as the components of the item component editor are: entity effects, level-based values and conditions are chosen from what the version has, and **Raw** edits the JSON as it is. What the game would refuse is pointed out at the top.
- It opens and saves as the other editors do: in their window (`datapackTexter.enchantments.openIn`), changes stay until Ctrl+S with undo and redo, ● marks unsaved changes, closing it with unsaved changes asks whether to save them, and after a restart the tab comes back with them. Saving changes only what differs, so comments and the layout of the rest stay.

## Predicates

PredicatER edits the predicates of a datapack (JSON in a `predicate` folder, `predicates` before 1.21) as a tree of conditions, with the values of the chosen condition beside it. The forms are made from the definitions of [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc) for the Minecraft version of the datapack.

| Goal | How |
|---|---|
| Edit a predicate | The **Edit Predicate** CodeLens at the top of the file, the context menu of the explorer, or the button at the top right of the text editor |
| Add a condition | **+** on an AND, OR or empty NOT, or **Add condition** below the tree; the list can be searched. An empty file starts with the first one |
| Change a condition | Click it: its values are on the right, and those it may also have below them under **Optional properties**. The type can be changed, and values both types have stay |
| Group conditions | **AND**, **OR** and **NOT** put the chosen condition into a new group; **Ungroup** takes the only one out of it |
| Move conditions | Drag them before, after or into others, or Alt+↑ / Alt+↓. The arrow keys choose, Delete deletes |
| Write a number as a formula | Choose the object with a `type` for a score, a chance or another number (26.3 and later); **Edit in ComputER** beside it opens it in the calculator, which saves it into the predicate |
| Edit a condition of another file | **Edit in PredicatER** in the advancement editor, the enchantment editor (requirements) and the calculator (conditions); it is saved into that file |
| Use another predicate | **Another predicate** in the list; **Open this predicate** opens it |

- What the game would refuse is marked in the tree and told beside the value, with fixes. **No problems** or the number of them is at the top.
- Conditions written for another version (`condition` and lists before 26.3, `type` and IDs since) can be rewritten for that of the datapack with one click.
- It opens and saves as the enchantment editor does (`datapackTexter.predicates.openIn`).

## Item modifiers

ModifiER edits the item modifiers of a datapack (JSON in an `item_modifier` folder, `item_modifiers` before 1.21) as the functions they apply. The functions there are in the Minecraft version of the datapack are listed at the left; those of the modifier are cards at the right, with forms made from the definitions of [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc).

| Goal | How |
|---|---|
| Edit an item modifier | The **Edit Item Modifier** CodeLens at the top of the file, the context menu of the explorer, or the button at the top right of the text editor |
| Add a function | Click it in the list, which can be searched. Clicking it again adds another one |
| Apply several functions | Just add them: two or more are put into a `sequence` and applied from the top down |
| Change their order | Drag a card by its head, or **↑** and **↓** |
| Apply one only sometimes | **+ condition** in its card (**+ conditions** before 26.3), then **Edit in PredicatER**. **+ Condition for all** is for all of them (26.3 and later) |
| Edit names, components, numbers | **Edit in TextER**, **Edit in Item ComponentER** and **Edit in ComputER** open them in the editor made for them |
| Edit the functions inside of a function | **Edit in ModifiER** opens them in a tab of their own |

- Functions written for another version (`function`, `conditions` and lists before 26.3, `type` and `condition` since) can be rewritten for that of the datapack with one click.
- It opens and saves as the enchantment editor does (`datapackTexter.modifiers.openIn`).

## Loot tables

LootER edits the loot tables of a datapack (JSON in a `loot_table` folder, `loot_tables` before 1.21): the pools and their entries at the left, the properties of the chosen one beside them, chances and a simulation at the right.

| Goal | How |
|---|---|
| Edit a loot table | The **Edit Loot Table** CodeLens at the top of the file, the context menu of the explorer, or the button at the top right of the text editor |
| Set up a pool or an entry | Click it. Drag it to move it, also into a group or another pool. **Delete** removes it, **Ctrl+C** and **Ctrl+V** copy it, also to another table |
| Set the chances | Move the slider of an entry, or type its weight |
| Edit conditions, functions, components | **Edit in PredicatER**, **ModifiER**, **Item ComponentER** |
| See what drops | Choose the runs and the luck, then **Run Simulation** |

- The simulation follows the rolls, weights, quality, conditions and counts of the game, and opens tags and other loot tables. Conditions only the game can test, such as who killed the mob, are listed to choose whether they pass.
- Tables written for another version can be rewritten for that of the datapack with one click.
- It opens and saves as the enchantment editor does (`datapackTexter.loots.openIn`).

## Tags

TagER edits the tags of a datapack (JSON in a `tags` folder). It knows the registry from the folder, such as `tags/item` or `tags/worldgen/biome`, and lists only what is in it: the IDs of the Minecraft version, and those of the open folders.

| Goal | How |
|---|---|
| Edit a tag | The **Edit Tag** CodeLens at the top of the file, the context menu of the explorer, or the button at the top right of the text editor |
| Add something | Search it by ID or by its name in the game and click **+**, or double-click it. **Add All** adds everything that is listed |
| Select several | Click one, then another with **Shift** for all between them, or with **Ctrl** for one more. **Add Selected** or Enter adds those at the left, **Delete** removes them from the tag |
| See more at once | The button at the top right of the tag values shows each in one line |
| Add an ID of another pack | **+ Add custom entry** |
| Add or remove what is found | **Ctrl+F**, as in VS Code, with regular expressions: **Add** and **Remove** do it with all results, **+** and **−** with the current one |
| Let it be missing | Turn **Required** off |
| Change the order | Drag the cards |

- Tags that contain each other are found, also over other tags of the game and the open folders, and shown with their way. Tags that would make a circle cannot be added from the list.
- Pictures come from the installed game and the resource packs of the workspace; registries without pictures have icons.
- It opens and saves as the enchantment editor does (`datapackTexter.tags.openIn`).

## Dialogs

DialogER shows a dialog (Minecraft 1.21.6 and later) as the game does, and edits it. **Edit Dialog** is above files in a `dialog` folder and above `dialog show` commands of functions.

| To | Do |
|---|---|
| Add a message, item, input or button | **+ Add element** at the lower left |
| Choose what to edit | Click it in the list or in the preview |
| Change the order | Drag it in the list |
| Style a text, change an item | **Edit in TextER**, **Edit in Item ComponentER** |
| Try the dialog | **Try** above the preview; a click on a button says what it runs |
| Use a macro (functions only) | Write `$(name)` in a text or number; the line gets its `$` when it is saved |

The preview is drawn with the installed game and the resource packs of the workspace. In a line that starts with `$`, the function fills every `$(name)` first, those of a command template too, so inputs of the player need a dialog in a JSON file.

## pack.mcmeta

**Auto Fill** at the top of a `pack.mcmeta` writes the formats of a version: choose **Data pack** or **Resource pack**, enter the version (`26.4`, or a snapshot such as `26.4-snapshot-3` or `25w31a`) and press Enter. An empty file gets this:

```json
{ "pack": { "pack_format": 129, "min_format": 129, "max_format": 129, "description": "" } }
```

- `min_format` and `max_format` are written since 1.21.9 (25w31a), as the game takes no pack without them; before that only `pack_format` is.
- In a file that has something already, only its formats change. Ctrl+Z takes it back.
- The versions since 1.14 are part of the extension; newer ones are fetched from [misode/mcmeta](https://github.com/misode/mcmeta) when the popup opens.

**Edit Filter** beside it opens FiltER, which hides files of the packs loaded before yours, those of the game too (Minecraft 1.19 and later).

| Goal | How |
|---|---|
| Hide files | Click a kind at the left, such as Recipes; in its card, **Hide all**, or choose files and folders in the field |
| Find a file | Type its name in the search at the left; click it to hide it, and again to show it |
| Hide files of other packs | **Own pattern**: regular expressions for the namespace and the path |

- The files are those of the version the pack is for. A pack for versions both before and since 1.21 gets patterns for both folder names (`^recipes?/`).
- It opens and saves as the enchantment editor does (`datapackTexter.filters.openIn`).

## Settings

| Setting | Description |
|---|---|
| `datapackTexter.language` | The language of the editor: Auto (by default; the language of VS Code if `lang/` has a file for it, otherwise English), or one of the files in `lang/` (`en_us` English, `ko_kr` 한국어, `ja_jp` 日本語, `zh_cn` 简体中文, `es_es` Español) |
| `datapackTexter.telemetry` | Send [usage statistics](#usage-statistics) every 30 minutes of use while VS Code's telemetry is on (true by default) |
| `datapackTexter.minecraftVersion` | The Minecraft version you are making a datapack for: Auto (by default) or 1.20.5 to 26.4 |
| `datapackTexter.textEditor.openIn` | Open the editor in a new window or beside the text editor |
| `datapackTexter.calculator.openIn` | Open the calculator in a new window or beside the text editor |
| `datapackTexter.namespacedIds` | Write new IDs with `minecraft:` (`minecraft:stick`, `minecraft:add`) rather than without it (true by default), in every editor: what completion puts in, the types of the calculator, and the components and items the item component editor adds. It was `datapackTexter.calculator.namespacedTypes`, which is read until this one is set |
| `datapackTexter.calculator.codeLens` | Show the "Open calculator" CodeLens (true by default) |
| `datapackTexter.calculator.samples` | Random samples used to preview random values, 50 to 20000 (2000 by default) |
| `datapackTexter.items.openIn` | Open the item component editor in a new window or beside the text editor |
| `datapackTexter.items.version` | The Minecraft version of the item component editor: auto (by default; from `pack.mcmeta`) or 1.20.5 to 26.4 |
| `datapackTexter.items.codeLens` / `completion` / `hover` / `diagnostics` / `hints` | The item component links above items, completion (turn it off if it overlaps with Spyglass), documentation on hover, problems, and hints among them (all true by default) |
| `datapackTexter.recipes.openIn` | Open the recipe editor in a new window or beside the text editor |
| `datapackTexter.recipes.codeLens` | Show "Edit Recipe" above recipe files (true by default) |
| `datapackTexter.advancements.openIn` | Open the advancement editor in a new window or beside the text editor |
| `datapackTexter.advancements.codeLens` | Show "Edit Advancement" above advancement files (true by default) |
| `datapackTexter.enchantments.openIn` | Open the enchantment editor in a new window or beside the text editor |
| `datapackTexter.enchantments.codeLens` | Show "Edit Enchantment" above enchantment files (true by default) |
| `datapackTexter.predicates.openIn` | Open the predicate editor in a new window or beside the text editor |
| `datapackTexter.predicates.codeLens` | Show "Edit Predicate" above predicate files (true by default) |
| `datapackTexter.modifiers.openIn` | Open the item modifier editor in a new window or beside the text editor |
| `datapackTexter.modifiers.codeLens` | Show "Edit Item Modifier" above item modifier files (true by default) |
| `datapackTexter.filters.openIn` | Open the filter editor in a new window or beside the text editor |
| `datapackTexter.dialogs.openIn` | Open the dialog editor in a new window or beside the text editor |
| `datapackTexter.dialogs.codeLens` | Show "Edit Dialog" above dialog files and `dialog show` commands (true by default) |
| `datapackTexter.loots.openIn` | Open the loot table editor in a new window or beside the text editor |
| `datapackTexter.loots.codeLens` | Show "Edit Loot Table" above loot table files (true by default) |
| `datapackTexter.tags.openIn` | Open the tag editor in a new window or beside the text editor |
| `datapackTexter.tags.codeLens` | Show "Edit Tag" above tag files (true by default) |
| `datapackTexter.universal.font` | The font of the previews that show what the game shows (tooltips of items, the screen of DialogER): the font of VS Code (by default) or the font of Minecraft, read from the installed game. It was `datapackTexter.items.tooltipFont`, which is read until this one is set |
| `datapackTexter.tabIcons` | The icons of the tabs of the editors: the icon the file icon theme of VS Code gives the edited file (by default; themes drawn with a font, such as Seti, have none), or items of Minecraft read from the installed game: a book and quill (text components), a diamond pickaxe (item components), redstone dust (calculator), a crafting table (recipes), a grass block (advancements), an enchanted book (enchantments) |
| `datapackTexter.tabSize` | Spaces for each level of indentation in JSON files, 1 to 16 (4 by default) |
| `datapackTexter.maximizeDelay` | Seconds from when the editor window is created until it is maximized, 0.1 to 1.5 (0.2 by default, Windows only) |
| `datapackTexter.minecraftFolder` | The `.minecraft` folder, for the pictures of sprites (the usual place by default) |
| `datapackTexter.spriteLimit` | How many pictures the lists for Atlas and the tab background of the advancement editor show at once: 1 or more, or -1 for no limit (800 by default) |
| `datapackTexter.showLists` | Whether forms show lists below their fields, as for Score, Keybind and fonts (false by default). Completion while writing works either way |
| `datapackTexter.recentColors` | How many of the colors used last the color picker shows: 0 to 256 (16 by default) |

### Shortcuts

Every shortcut can be changed in the settings. Write it like `Ctrl+Shift+B`, separate several with `|`, or leave it empty for none. Opening with Ctrl+click and Ctrl+Alt+click is fixed.

| Setting | Action | Default |
|---|---|---|
| `datapackTexter.shortcuts.save` | Save | `Ctrl+S` |
| `datapackTexter.shortcuts.undo` | Undo | `Ctrl+Z` |
| `datapackTexter.shortcuts.redo` | Redo | `Ctrl+Y`, `Ctrl+Shift+Z` |
| `datapackTexter.shortcuts.bold` | Bold | `Ctrl+B` |
| `datapackTexter.shortcuts.italic` | Italic | `Ctrl+I` |
| `datapackTexter.shortcuts.underlined` | Underline | `Ctrl+U` |
| `datapackTexter.shortcuts.strikethrough` | Strikethrough | `Ctrl+Shift+X` |
| `datapackTexter.shortcuts.obfuscated` | Obfuscated | `Ctrl+Shift+O` |
| `datapackTexter.shortcuts.clear` | Clear formatting | `Ctrl+\` |
| `datapackTexter.shortcuts.pastePlain` | Paste without formatting | `Ctrl+Shift+V` |
| `datapackTexter.shortcuts.find` | Find | `Ctrl+F` |
| `datapackTexter.shortcuts.replace` | Find and replace | `Ctrl+H` |
| `datapackTexter.shortcuts.findNext` | Next match, in the find box | `Enter` |
| `datapackTexter.shortcuts.findPrevious` | Previous match, in the find box | `Shift+Enter` |
| `datapackTexter.shortcuts.replaceOne` | Replace one, in the replace box | `Enter` |
| `datapackTexter.shortcuts.replaceAll` | Replace all, in the find and the replace box, as in VS Code | `Ctrl+Alt+Enter` |
| `datapackTexter.shortcuts.closeFind` | Close the find widget | `Escape` |
| `datapackTexter.shortcuts.matchCase` | Match case | `Alt+C` |
| `datapackTexter.shortcuts.wholeWord` | Match whole word | `Alt+W` |
| `datapackTexter.shortcuts.regex` | Use regular expression | `Alt+R` |
| `datapackTexter.shortcuts.preserveCase` | Preserve case | `Alt+P` |
| `datapackTexter.shortcuts.findInSelection` | Find in selection | `Alt+L` |

### Minecraft versions

**Auto** takes the version from `pack_format` in the `pack.mcmeta` around the file. If that cannot be read, is not that of a release, or is older than 1.20.5, the newest version is used. You can choose another version at the top right of the editor or in the settings (`datapackTexter.minecraftVersion`).

- Before 1.21.5, components in items, entities and blocks are strings of JSON, and events are called `clickEvent` and `hoverEvent`. Both are read and written that way.
- Shadow colors need 1.21.4, the click events `show_dialog` and `custom` 1.21.6, Atlas and Player 1.21.9, and their fallback and NBT without coloring 26.1. What a version does not have is marked in red.
- The sprites of Atlas are those of the chosen version.

## Notes

- The editor window is maximized when it opens on Windows. For this, the extension runs a small PowerShell helper while VS Code is open.
- Data formats come from [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc), command syntax from [mcmeta](https://github.com/misode/mcmeta). The calculator follows `context_float.mcdoc` and `context_int.mcdoc` of vanilla-mcdoc, [misode's context provider generators](https://misode.github.io/context-float-provider/) and the [Minecraft Wiki on /compute](https://minecraft.wiki/w/Commands/compute).

- The texts of the extension are in `lang/` (`en_us.json`, `ko_kr.json`, `ja_jp.json`, `zh_cn.json`, `es_es.json`), under keys as Minecraft names them (`text.…`, `computer.…`, `component.…`, `recipe.…`, and `package.…` for the commands and settings). The names of the game (items, enchantments, …) come from the installed game, in the same language.
- Japanese, Simplified Chinese and Spanish were translated by AI and have not been checked by native speakers yet. If a text is wrong or reads oddly, please report it in the [issues](https://github.com/DDAVID050A/datapack-texter/issues) with the language, the text and a better one.
- To add a language, copy `lang/en_us.json` to `lang/<code>.json` with the code of the game (`ja_jp`, `de_de`, `zh_cn`, …), translate the texts, set `language.name` (as the language names itself) and `language.code`, and run `npm run build`. The build adds it to the `datapackTexter.language` setting and writes the `package.nls.<locale>.json` of the commands and settings; Auto picks it where VS Code is in that language. Keys left out stay English.

## Usage statistics

To see which editors are worth more work, Datapack EditER sends this every 30 minutes while an editor is used, **while the telemetry of VS Code is on**, and nothing else:

```json
{ "version": "1.11.2", "language": "en_us", "first": true, "editors": { "text": { "opens": 2, "minutes": 12, "first": true } } }
```

- `first` says whether it is the first report of the day (and the first with that editor), so that a day of use counts once. It is worked out on your computer.
- The server adds the **country** the request came from (told by Cloudflare) and the day. Reports are added to the sums of the day and not kept, and the sums are **deleted after a year**. Countries, languages, versions and editors are summed apart, so that no combination that may be yours is kept.
- The code of the server **neither reads nor stores IP addresses**, and its logs are off. Cloudflare, which runs it, sees the address of every request, as any server does ([its privacy policy](https://www.cloudflare.com/privacypolicy/)).
- There is **no ID** of you or your computer, and nothing of your files, their names or paths, your settings or your projects.
- It follows the telemetry setting of VS Code: nothing is counted or sent while `telemetry.telemetryLevel` is not `all`. A notice says so once, before anything is sent. To send nothing while VS Code's telemetry is on, turn off `datapackTexter.telemetry`. If you declined or closed the question that 1.9.0 asked, nothing is sent. What was counted but not sent is deleted when it is turned off. What was sent cannot be found again to delete it, as nothing tells whose it is.
- The code: [`src/usage`](https://github.com/DDAVID050A/datapack-texter/tree/main/src/usage) and the server in [`telemetry`](https://github.com/DDAVID050A/datapack-texter/tree/main/telemetry).

## Acknowledgements

Special thanks to [Spyglass](https://github.com/SpyglassMC/Spyglass) and its documentation for providing essential resources and references that made the development of this extension possible.

The Spyglass project has been an invaluable resource for Minecraft datapack development.

---

This is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.

---

## 한국어

*예전 이름은 Datapack TextER입니다. TextER는 이제 텍스트 편집 창의 이름입니다.*

**마인크래프트 데이터팩을 WYSIWYG(보이는 그대로 게임에 나오는) 방식으로 편집하는 최고의 도구.**

Minecraft: Java Edition 데이터팩의 Text Component를 문서처럼, context provider와 `/compute` 명령어를 계산기처럼, 아이템 구성 요소를 폼으로, 제작법을 제작대에서, 발전과제를 그래프로, 인챈트를 폼으로, 조건식을 트리로, 아이템 수정자를 함수 목록으로, 전리품 표를 확률과 시뮬레이션으로, 태그를 레지스트리의 목록에서 골라 편집합니다.

▶ [전체 영상 보기 (YouTube)](https://youtu.be/ZB28Wy_q8oI)

### 사용 방법

1. `.mcfunction` 파일이나 데이터팩 JSON 파일을 엽니다. 텍스트 구성 요소에 점선 밑줄이 표시됩니다.
2. **Ctrl+클릭** 또는 **Ctrl+Alt+클릭**하면 새 창에서 열립니다.
3. 글을 쓰고 서식을 지정합니다.
4. **Ctrl+S**를 누릅니다. 그 전에는 파일에 반영되지 않습니다.
5. 여러 개를 함께 다루려면 다른 것을 Ctrl+클릭하거나 창 오른쪽 위의 **+**를 누릅니다. 각각 별도의 탭으로 열립니다.

우클릭 메뉴의 **텍스트 구성 요소 편집**으로도 열 수 있습니다. `tellraw @a `(끝에 공백)처럼 아직 내용이 없는 명령어는 이 방법을 쓰세요.

### 기능

- 굵게, 기울임, 밑줄, 취소선, 난독화, 기본 16색, 사용자 지정 색, 그라데이션, 그림자 색(그라데이션 포함)
- Translate, Score, Selector, Keybind, Block, Entity, Storage, Atlas, Player 삽입. 더블클릭하면 수정할 수 있고, 창 왼쪽 위의 목록에서 다른 종류로 바꿀 수 있습니다. Atlas의 스프라이트는 목록에서 검색해 고를 수 있고, 해당 버전의 마인크래프트가 설치되어 있으면 그림도 보입니다. 열린 폴더에 리소스팩이 있으면 아틀라스 옆의 목록에서 네임스페이스를 골라 그 스프라이트도 쓸 수 있습니다. 테두리가 빨간색이면 게임에 없는 스프라이트입니다. 입력 칸은 자동 완성됩니다: 명령어, 선택자, 점수 이름, 스코어보드, 태그, NBT 경로, 아이템·엔티티·대화 상자 ID, 번역 키 등을 해당 버전의 게임 자료와 데이터팩의 파일에서 찾아 보여 줍니다. 다른 확장은 필요하지 않습니다. Score와 Entity는 선택자가 둘 이상을 가리킬 수 있으면 테두리가 빨간색이 됩니다. 진한 빨간색 캡슐은 마인크래프트가 받아들이지 않아 파일이나 함수 전체가 무시되는 것입니다.
- 아이템 lore는 한 줄이 lore 한 줄이 되도록 전체를 한 번에 편집
- 찾기와 바꾸기(대소문자, 단어 단위, 정규식), 서식 없이 붙여넣기
- 클릭 이벤트 창에서 allow_op_features를 설명합니다: 26.3부터 표지판의 명령어·대화 상자·사용자 지정 동작은 표지판에 allow_op_features:true가 있어야 작동합니다.
- 클릭 이벤트와 호버 이벤트. 호버할 때 보이는 글자도 본문과 똑같이 모든 기능으로 편집할 수 있습니다.
- 글꼴(`font`)과 삽입 텍스트(`insertion`, Shift+클릭하면 채팅창에 입력되는 텍스트)
- 다른 속성은 그대로 유지
- 쓰인 책의 페이지는 한 탭에서 수정합니다. 아래 화살표로 페이지를 넘기고, 양 끝에서는 페이지를 추가하며, ✕로 삭제합니다. 저장하면 모든 페이지가 함께 저장됩니다
- 명령어는 한 줄, JSON은 여러 줄로 출력

### 계산기

마인크래프트 26.3 이상: **`context_float_provider`** / **`context_int_provider`** 파일, **`/compute`** 명령어, `data modify`의 **`compute`** source를 계산기처럼 편집합니다. 수식을 입력하면 JSON으로 써 줍니다.

| 입력 | 결과 |
|---|---|
| `(1+1)` | `{"type": "minecraft:add", "inputs": [1, 1]}` |
| `(2+7)*3` | `{"type": "minecraft:mul", "inputs": [{"type": "minecraft:add", "inputs": [2, 7]}, 3]}` |
| `8/2(2)` | `8 / (2 * 2)` → `= 2` |

- provider 파일이나 `compute` 줄 위의 **Float/Int 계산기 열기** CodeLens, 값에서 Ctrl+Alt+클릭 또는 Ctrl+클릭, **Ctrl+Alt+Enter**, 탐색기의 **Context Providers** 뷰로 엽니다. 텍스트 구성 요소 편집 창처럼 새 창이나 옆에 열립니다 (`datapackTexter.calculator.openIn`). 계산기와 텍스트 구성 요소 편집 창은 한 창을 함께 씁니다: 먼저 연 쪽이 창을 만들고, 다른 쪽은 그 창에 탭으로 열리며, 창을 닫으면 모두 닫힙니다.
- 일반 수식: `+ - * /`, `%`, `//`(floor_div), `^`, `|a|`, `sqrt`, `sin`, `cos`, `tan`·`cot`·`sec`·`csc`(provider에 없어서 `sin`과 `cos`로 바꿔 씀), `ceil`, `floor`, `round`, `truncate`, `max`, `min`, `avg`, `length`, `floor_mod`, `uniform`, `binomial`, `constant`, `weighted_list`, `conditional`, `number_dispatcher`, `from_int`, `from_float`. 두 값이 연산자 없이 붙어 있으면 곱셈입니다(숫자, 캡슐, 함수, 상수, 괄호, 어느 쪽이든): `5(2)`는 `5 * 2`, `5sin(5)`는 `5 * sin(5)`, `sin(5)2`는 `sin(5) * 2`, `2pi`는 `2 * pi`이고, `2[Score]`, `[Score](1+2)`, 나란히 붙은 캡슐 두 개도 곱셈입니다. 이런 곱셈은 `*` `/`보다 먼저 계산합니다.
- 게임 데이터는 캡슐입니다: Storage, Score, Environment, Enchantment, Reference, 조건(Chance, Predicate). 더블클릭하면 편집합니다. 텍스트 구성 요소 편집 창처럼 진한 빨간색 캡슐은 마인크래프트가 받아들이지 않아 provider나 함수 전체가 무시되는 것이고, 빨간 테두리는 데이터팩에서 쓰지 않는 스토리지나 만들지 않는 목표처럼 아무 값도 나오지 않을 수 있는 것입니다. 마우스를 올리면 이유가 나옵니다. 복사해도 캡슐 그대로 복사되어, 붙여 넣으면 다시 캡슐이 됩니다. Score와 Storage는 텍스트 구성 요소 편집 창과 같이 데이터팩의 목표, 점수 소유자, 스토리지를 자동 완성합니다.
- 모든 함수가 설명이 달린 버튼으로 있고, 커서 자리에서 쓸 수 없는 버튼은 꺼집니다. 틀린 곳은 빨간색으로 보이고 저장되지 않습니다.
- Output 옆에 결과값이 보입니다(`= 27`, 랜덤이면 평균과 범위). 미리보기이므로 `from_float`의 반올림, `random_chance` 외의 조건, 태그, 매크로는 게임과 다를 수 있습니다.
- `/compute`: 명령어 옆에서 `float`와 `integer`를 고를 수 있습니다. 저장하면 이것과 provider, scale만 바뀝니다. `execute … run compute …`도 됩니다. 틀린 `compute` 줄에는 빨간 밑줄이 생깁니다.
- `data modify … set|append|merge|prepend|insert <index> compute …`: 같은 방식이며, 게임에 없으므로 scale은 없습니다.
- `$(base) * 2` 같은 매크로는 그대로 쓰고, 결과값에서는 0으로 봅니다. `$`로 시작하는 줄에서만 쓸 수 있으며, 저장할 때 `$`를 붙이거나 뗍니다.
- 텍스트 구성 요소 편집 창과 같은 찾기/바꾸기를 씁니다(Ctrl+F, Ctrl+H, 대소문자 구분, 단어 단위, 정규식, 선택 영역에서). 캡슐은 글자가 아닌 한 덩어리로 봅니다. 저장, 실행 취소, 다시 실행, 찾기 단축키는 `datapackTexter.shortcuts.*`를 따릅니다.
- 텍스트 구성 요소 편집 창처럼 Ctrl+S를 눌러야 저장되고, 저장하지 않고 닫으면 먼저 묻습니다. 다시 시작하면 돌아오지 않는 텍스트 구성 요소 편집 창과 달리, 열려 있던 계산기는 저장하지 않은 내용과 함께 돌아옵니다.

계산기는 원래 Datapack ComputER라는 확장이었고, 이제 Datapack EditER에 들어 있습니다. 새 설정을 정하기 전까지는 예전 설정(`datapackComputer.*`)도 읽습니다. 같은 기능이 두 번씩 동작하지 않도록 Datapack ComputER는 제거하세요.

### 아이템 구성 요소

마인크래프트 1.20.5 ~ 26.4: 데이터팩에 있는 아이템의 **아이템 구성 요소**를, 필수 값·의존 관계·버전을 아는 폼으로 편집합니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 문서의 아이템 편집 | 아이템 위의 **구성 요소 편집** CodeLens, 우클릭 메뉴, 또는 **Ctrl+Alt+C** |
| 새 아이템 만들기 | 명령 팔레트 → **Datapack EditER: 새 아이템 만들기** (`/give`, 조합법, 루트 테이블 등으로 내보내기) |
| 구성 요소 하나만 추가 | 명령 팔레트 → **Datapack EditER: 아이템 구성 요소 빠르게 추가** |
| 버전 바꾸기 | 상태 표시줄의 `MC x.y.z` |

- `.mcfunction` 파일(`give`, `item replace … with`, `loot … mine/fish`의 도구, `summon`·`data` 등의 SNBT 안에 있는 아이템, 매크로와 줄 이어쓰기)과 `data/**/*.json`(조합법 결과, 발전 과제 아이콘, `set_components`, 주민 거래, 아이템 조건의 `components` 등)에서 아이템을 찾습니다.
- 편집 창 맨 위에 게임 인벤토리에서 보이는 그대로 아이템을 보여 줍니다: 그림, 그 아래의 이름, 그림에 마우스를 올리면 게임에서 보이는 모든 줄이 들어간 게임 그대로의 툴팁(인챈트, 속성 수정자, 물약 효과, 갑옷 장식, 현수막 무늬, 설명 등; 게임에서 숨기면 나오지 않음). 그림은 `item_model`, 아이템 정의, 색조, 갑옷 장식, 현수막 무늬, 인챈트 반짝임을 따르고, 블록·상자·머리·현수막·방패는 입체로 그립니다. 없는 텍스처는 게임처럼 자홍색과 검은색 격자로 보입니다. 텍스처는 편집 창 버전의 설치된 게임과 작업 영역의 리소스 팩에서 읽습니다.
- `container` 구성 요소는 그 블록의 창(상자, 셜커 상자, 화로, 호퍼, 양조기 등)에 아이템이 칸마다 들어간 모습으로 보입니다. 칸을 더블 클릭하면 그 칸의 아이템을 새 탭에서 편집하고, 바꾼 내용은 컨테이너로 돌아갑니다. 아이템을 끌어 다른 칸으로 옮기거나 Ctrl+C와 Ctrl+V로 복사하고, Delete 키로 칸을 비웁니다.
- 편집 창에서 바꾼 내용은 문서에 바로 들어가고, 문서를 고치면 편집 창도 바뀝니다. 편집 창에서 Ctrl+S를 누르면 문서가 저장되고, 실행 취소는 문서 쪽을 클릭한 뒤 Ctrl+Z를 누르세요. 아이템마다 탭으로 열리며, `+` 버튼으로 열린 파일의 다른 아이템이나 새 아이템을 엽니다.
- 텍스트 구성 요소 편집 창·계산기처럼 열리고 그 창을 함께 씁니다(`datapackTexter.items.openIn`). 다시 시작하면 탭이 돌아오지 않습니다.
- 구성 요소를 추가하면 필수 값과 함께 필요한 구성 요소(`food` → `consumable`, `max_damage` → `damage` 등)를 채우고, 충돌하는 것(내구도가 있는 아이템의 `max_stack_size`)을 맞춥니다. 형식, 범위, 개수, 선택지, 바닐라와 작업 영역의 ID, 그리고 `pack.mcmeta`에서 읽은 버전의 구성 요소와 값을 검사합니다. 문제는 편집 창과 문서에 표시되고 빠른 수정(Ctrl+.)으로 고칠 수 있습니다.
- 아이템의 텍스트 구성 요소(사용자 지정 이름, 아이템 이름, 설명(로어) 등) 카드(처음에는 접혀 있음) 맨 아래의 **TextER에서 수정**을 누르면 파일 안의 그 구성 요소를 텍스트 구성 요소 편집 창으로 엽니다.
- 구성 요소 사이의 규칙은 직접 작성한 것이라 하드코딩된 동작을 모두 다루지는 않습니다. `clear`, `execute if items` 같은 명령의 아이템 조건은 편집할 수 없고, JSON의 `components`를 편집하면 그 객체의 형식이 다시 정리됩니다.

아이템 구성 요소 편집 창은 원래 Item ComponentER라는 확장이었고, 이제 Datapack EditER에 들어 있습니다. 새 설정을 정하기 전까지는 Item ComponentER의 설정(`itemComponenter.*`)도 읽습니다. 두 확장이 같은 일을 두 번 하지 않도록 Item ComponentER는 제거하세요.

### 제작법

제작법(`recipe` 또는 `recipes` 폴더의 JSON)을 그 제작법을 쓰는 블록의 창에서 편집합니다. 창은 설치된 게임의 텍스처로 그립니다: 제작은 제작대, 굽기·제련·훈연은 화로·용광로·훈연기, 모닥불 요리, 석재 절단기, 대장장이 작업대(강화·장식), 양조는 양조기이며, 아이템 그림·이름도 함께 보여 줍니다. 종류는 위에서 데이터팩 마인크래프트 버전에 있는 것 중에서 고르고, 그 종류의 다른 값(경험치, 요리 시간, 레시피 책 그룹·분류, 장식 무늬 등)은 창 아래에서 정합니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 제작법 편집 | 파일 맨 위의 **제작법 수정** CodeLens, 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 칸 바꾸기 | 더블 클릭하거나 Enter; 아이템 ID, `#태그`, 또는 `\|`로 이은 대체 재료를 입력 |
| 칸 복사·붙여넣기·비우기 | 클릭해 선택(방향키로 이동)한 뒤 Ctrl+C, Ctrl+V, Delete |
| 결과의 구성 요소 편집 | 도구 모음이나 결과 칸 대화 상자의 **결과 구성 요소 편집**: 아이템 구성 요소 편집 창이 결과 아이템으로 열립니다(저장하지 않은 변경은 먼저 저장) |
| 마인크래프트 버전 바꾸기 | 오른쪽 위의 **Minecraft**, 텍스트 구성 요소 편집 창과 같음(`datapackTexter.minecraftVersion`) |
| 새 제작법 쓰기 | 빈 파일에서 편집 창을 열면 빈 제작대가 나옵니다. 칸과 결과를 채우고 저장하면 데이터팩 버전이 읽는 형식으로 제작법이 기록됩니다 |

- Java Edition의 모든 제작법 종류(제작대 배치형·무배치형·변환·염색·효과 부여·장식된 항아리·특수 제작, 굽기·제련·훈연·모닥불 요리, 석재 절단, 대장장이 작업대 강화·장식, 양조)를 각 버전이 쓰는 형식(재료를 ID 또는 `{item}` 객체로, 결과에 개수가 있거나 없게)으로 다루고, Bedrock Edition의 배치형·무배치형 제작법도 다룹니다. 제작법은 쓰여 있던 형식을 그대로 지키고, 데이터팩의 마인크래프트 버전이 그 형식을 읽지 않으면 알려 줍니다. 태그는 데이터팩과 게임에서 찾은 아이템을 돌아가며 보여 줍니다. 아이템은 넣은 칸에 그대로 있고, 파일에는 게임처럼 가장 작은 패턴으로 기록됩니다.
- 아이템 ID는 텍스트 구성 요소 편집 창의 입력 칸처럼 자동 완성됩니다: 데이터팩 버전의 아이템과, 재료 칸에서는 게임·작업 영역의 아이템 태그(`#planks` 또는 `#minecraft:planks`)입니다. 방향키로 고르고 Enter나 Tab으로 넣으며(`|`로 나뉜 부분에), Escape로 목록을 닫습니다.
- 텍스트 구성 요소 편집 창처럼 열고 저장합니다: 다른 편집 창과 함께 쓰는 창에 열리고(`datapackTexter.recipes.openIn`), 바꾼 내용은 Ctrl+S를 누를 때까지 편집 창에만 있으며, 실행 취소·다시 실행(`datapackTexter.shortcuts`의 단축키)을 쓸 수 있고, 저장하지 않은 변경은 ●로 표시됩니다. 저장하지 않고 닫으면 저장할지 묻고, 다시 시작해도 그 변경과 함께 탭이 돌아옵니다. 다른 곳에서 파일이 바뀌면 따라가고, 저장하지 않은 변경이 있으면 저장할 때 그 변경을 덮어쓴다고 알려 줍니다. 저장할 때는 달라진 곳만 바꾸므로 주석과 나머지 모양은 그대로입니다.

제작법 편집 창은 원래 RecipER였고, 이제 Datapack EditER에 들어 있습니다. 두 확장이 같은 일을 두 번 하지 않도록 RecipER는 제거하세요.

### 발전과제

발전과제(`advancement` 또는 `advancements` 폴더의 JSON)를 왼쪽에서 오른쪽으로 흐르는 그래프로 편집합니다: 부모와 표시가 발전과제 자체로 들어가고, 거기서 기준이 나오며, 기준은 요구사항에서 만나고(요구사항 하나 안의 기준은 하나만 달성하면 되고, 모든 요구사항을 달성해야 함), 그 뒤에 보상이 옵니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 발전과제 편집 | 파일 맨 위의 **발전과제 수정** CodeLens, 탐색기 우클릭 메뉴, 텍스트 편집기 오른쪽 위의 버튼, 또는 명령 팔레트의 **Open Advancement Editor**(하나를 고르거나 새로 만들기) |
| 부분 추가 | 도구 모음의 **+ 부모**, **+ 표시**, **+ 기준**(자주 쓰는 트리거와 검색), **+ 보상**, 또는 우클릭 메뉴 |
| 연결 | 부분의 오른쪽 점을 다른 부분으로 끌거나, 빈 곳에 놓아 새로 만들기; 연결선을 클릭하고 Delete로 끊기 |
| 부분 수정 | 더블 클릭하면 폼이 열립니다. 바꾸는 동안 그래프와 출력에 바로 보이고, **확인**은 남기고 **취소**(Esc)는 되돌립니다 |
| 화면 다루기 | 좌클릭 드래그로 선택, 휠 버튼 드래그로 이동, 휠로 확대·축소, F로 화면 맞춤; Ctrl+Z, Ctrl+Y, Ctrl+D로 기준 복제 |
| 마인크래프트 버전 바꾸기 | 오른쪽 위의 **Minecraft**, 다른 편집 창과 같음(`datapackTexter.minecraftVersion`) |
| 발전과제들의 연결 보기 | 도구 모음이나 파일 위의 **Tree로 보기**: 데이터팩의 트리를 게임처럼 표시. 더블클릭하면 수정 |
| 자식 만들기 | 트리에서 발전과제 오른쪽의 점을 빈 곳으로 끌기 |
| 트리 배치 바꾸기 | 발전과제를 원하는 곳으로 끌기(Shift: 자식까지 함께). 트리 이름을 끌면 전체 이동. **자동 정렬**은 게임 배치로 되돌림 |

- 기준의 조건은 [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc)의 정의로 트리거·마인크래프트 버전마다 만든 폼입니다: 정한 조건은 줄로, 아직 없는 조건은 `+ 이름` 칩으로 나오고, 엔티티·아이템·블록과 그 구성 요소도 각자의 폼이 있습니다. 게임이 거부할 내용(빠진 키, 모르는 키, 잘못된 값)은 Spyglass처럼 알려 주고, **원본**으로 JSON을 그대로 고칠 수 있습니다.
- ID는 다른 편집 창처럼 자동 완성됩니다: 그 버전의 아이템, 트리거, 부모, 함수, 제작법, 전리품 테이블과 그 밖의 레지스트리, 그리고 데이터팩에 있는 것. 여러 ID는 쉼표로 잇고, `minecraft:`를 쓸지는 `datapackTexter.namespacedIds`를 따릅니다.
- 탭 배경은 **그림에서 고르기**로 설치된 게임의 그림에서 고를 수 있습니다. 텍스트 구성 요소 편집 창의 Atlas와 같습니다(한 번에 `datapackTexter.spriteLimit`개).
- 부모 옆의 **수정**은 부모를 따로 창에 엽니다. 데이터팩에 없는 부모는 먼저 만들며, `minecraft:` 발전과제는 게임의 원본 내용으로 만듭니다.
- 다른 편집 창처럼 열고 저장합니다: 함께 쓰는 창에 열리고(`datapackTexter.advancements.openIn`), 바꾼 내용은 Ctrl+S를 누를 때까지 편집 창에만 있으며, 저장하지 않은 변경은 ●로 표시됩니다. 저장하지 않고 닫으면 저장할지 묻고, 다시 시작해도 그 변경과 함께 탭이 돌아옵니다. 부분을 그린 위치는 파일마다 따로 기억하며 파일에는 쓰지 않습니다.

발전과제 편집 창은 원래 AdvancementER였고, 이제 Datapack EditER에 들어 있습니다. 두 확장이 같은 일을 두 번 하지 않도록 AdvancementER는 제거하세요.

### 인챈트

EnchantER는 데이터팩의 인챈트(`enchantment` 폴더의 JSON, 마인크래프트 1.21 이상)를 아이템 구성 요소 편집 창의 폼으로 편집합니다. 폼은 데이터팩의 마인크래프트 버전에 맞춰 [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc)의 정의로 만듭니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 인챈트 편집 | 파일 맨 위의 **인챈트 수정** CodeLens, 탐색기 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 효과 추가 | **효과** 탭의 효과 목록(아이템 구성 요소 편집 창의 구성 요소 목록과 같음): 클릭하면 효과를 추가하거나, 이미 있으면 하나 더 추가 (인챈트는 아이템과 달리 같은 효과를 여러 번 가질 수 있음) |
| 이름·아이템·가중치·레벨·슬롯 바꾸기 | **기본 설정** 탭. 이름(`description`)은 **TextER에서 수정**으로 텍스트 구성 요소 편집 창에서도 열 수 있음 |
| 경험치 비용 바꾸기 | **비용** 탭: 1레벨 비용과 레벨당 증가량 |

- 효과 구성 요소마다 아이템 구성 요소 편집 창처럼 폼이 있는 카드로 나옵니다. 엔티티 효과·레벨 기반 값·조건은 그 버전에 있는 것 중에서 고르고, **원본**으로 JSON을 그대로 고칠 수 있습니다. 게임이 거부할 내용은 위쪽에 알려 줍니다.
- 다른 편집 창처럼 열고 저장합니다: 함께 쓰는 창에 열리고(`datapackTexter.enchantments.openIn`), 바꾼 내용은 Ctrl+S를 누를 때까지 편집 창에만 있으며 실행 취소·다시 실행을 쓸 수 있고, 저장하지 않은 변경은 ●로 표시됩니다. 저장하지 않고 닫으면 저장할지 묻고, 다시 시작해도 그 변경과 함께 탭이 돌아옵니다. 저장할 때는 달라진 곳만 바꾸므로 주석과 나머지 모양은 그대로입니다.

### 조건식

PredicatER는 데이터팩의 조건식(`predicate` 폴더의 JSON, 1.21 전에는 `predicates`)을 조건의 트리로 보여 주고, 고른 조건의 값을 옆에서 편집합니다. 폼은 데이터팩의 마인크래프트 버전에 맞춰 [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc)의 정의로 만듭니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 조건식 편집 | 파일 맨 위의 **조건식 수정** CodeLens, 탐색기 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 조건 추가 | AND, OR, 빈 NOT의 **+** 또는 트리 아래의 **조건 추가**. 목록에서 검색할 수 있음. 빈 파일은 첫 조건부터 시작 |
| 조건 바꾸기 | 클릭하면 오른쪽에 값이 나오고, 더 넣을 수 있는 값은 그 아래 **선택 속성**에 있음. 종류를 바꾸면 양쪽에 다 있는 값은 남음 |
| 조건 묶기 | **AND**, **OR**, **NOT**은 고른 조건을 새 묶음에 넣고, **묶음 풀기**는 하나뿐인 조건을 꺼냄 |
| 조건 옮기기 | 다른 조건의 앞, 뒤, 안으로 끌어다 놓거나 Alt+↑ / Alt+↓. 화살표 키로 고르고 Delete로 삭제 |
| 숫자를 식으로 쓰기 | 점수, 확률 등의 숫자를 **객체 { type }** 으로 바꾸면 옆에 나오는 **ComputER에서 수정**(26.3 이상). 계산기에서 저장하면 조건식 파일에 들어감 |
| 다른 파일의 조건 편집 | 발전과제, 인챈트(`requirements`), 계산기의 조건에 있는 **PredicatER에서 수정**. 저장하면 그 파일에 들어감 |
| 다른 조건식 쓰기 | 목록의 **다른 조건식**. **이 조건식 열기**로 그 파일을 엶 |

- 게임이 거부할 내용은 트리에 표시하고 해당 값 옆에 고치는 방법과 함께 알려 줍니다. 위쪽에는 **문제 없음** 또는 문제 수가 나옵니다.
- 다른 버전의 형식으로 쓰인 조건(26.3 전의 `condition`과 목록, 26.3부터의 `type`과 ID)은 한 번에 데이터팩 버전의 형식으로 바꿀 수 있습니다.
- 인챈트 편집 창과 같은 방식으로 열고 저장합니다(`datapackTexter.predicates.openIn`).

### 아이템 수정자

ModifiER는 데이터팩의 아이템 수정자(`item_modifier` 폴더의 JSON, 1.21 전에는 `item_modifiers`)를 적용할 함수의 목록으로 편집합니다. 데이터팩의 마인크래프트 버전에 있는 함수가 왼쪽에 나오고, 추가한 함수는 오른쪽에 카드로 쌓입니다. 폼은 [vanilla-mcdoc](https://github.com/SpyglassMC/vanilla-mcdoc)의 정의로 만듭니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 아이템 수정자 편집 | 파일 맨 위의 **아이템 수정자 수정** CodeLens, 탐색기 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 함수 추가 | 왼쪽 목록에서 클릭. 검색할 수 있고, 다시 클릭하면 하나 더 추가됨 |
| 여러 함수 적용 | 그냥 추가하면 됨. 두 개 이상이면 `sequence`로 묶이고 위에서부터 차례로 적용됨 |
| 순서 바꾸기 | 카드의 머리를 끌어다 놓거나 **↑**, **↓** |
| 조건을 만족할 때만 적용 | 카드의 **+ condition**(26.3 전에는 **+ conditions**)을 누른 뒤 **PredicatER에서 수정**. **+ 전체 조건**은 모든 함수에 적용(26.3 이상) |
| 이름, 구성 요소, 숫자 편집 | **TextER에서 수정**, **Item ComponentER에서 수정**, **ComputER에서 수정**이 각각의 편집 창에서 엶 |
| 함수 안의 함수 편집 | **ModifiER에서 수정**이 따로 탭을 엶 |

- 다른 버전의 형식으로 쓰인 함수(26.3 전의 `function`, `conditions`, 목록과 26.3부터의 `type`, `condition`)는 한 번에 데이터팩 버전의 형식으로 바꿀 수 있습니다.
- 인챈트 편집 창과 같은 방식으로 열고 저장합니다(`datapackTexter.modifiers.openIn`).

### 전리품 표

LootER는 데이터팩의 전리품 표(`loot_table` 폴더의 JSON, 1.21 전에는 `loot_tables`)를 편집합니다. 왼쪽에 풀과 항목, 가운데에 고른 것의 설정, 오른쪽에 확률과 시뮬레이션이 나옵니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 전리품 표 편집 | 파일 맨 위의 **전리품 표 수정** CodeLens, 탐색기 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 풀이나 항목 설정 | 클릭. 끌면 묶음이나 다른 풀로도 옮겨지고, **Delete**로 삭제, **Ctrl+C**와 **Ctrl+V**로 복사(다른 전리품 표로도) |
| 확률 정하기 | 항목의 슬라이더를 움직이거나 가중치 입력 |
| 조건, 함수, 구성 요소 편집 | **PredicatER**, **ModifiER**, **Item ComponentER에서 수정** |
| 무엇이 나오는지 보기 | 횟수와 행운을 고르고 **시뮬레이션 실행** |

- 시뮬레이션은 게임의 뽑는 횟수, 가중치, 품질, 조건, 개수 계산을 따르고 태그와 다른 전리품 표도 펼칩니다. 누가 처치했는지처럼 게임 안에서만 알 수 있는 조건은 목록에서 만족 여부를 고릅니다.
- 다른 버전의 형식으로 쓰인 표는 한 번에 데이터팩 버전의 형식으로 바꿀 수 있습니다.
- 인챈트 편집 창과 같은 방식으로 열고 저장합니다(`datapackTexter.loots.openIn`).

### 태그

TagER는 데이터팩의 태그(`tags` 폴더의 JSON)를 편집합니다. `tags/item`, `tags/worldgen/biome` 같은 폴더에서 레지스트리를 인식해, 그 레지스트리에 속하는 것만 보여 줍니다. 마인크래프트 버전의 ID와 열려 있는 폴더의 ID가 함께 나옵니다.

| 하고 싶은 것 | 방법 |
|---|---|
| 태그 편집 | 파일 맨 위의 **태그 수정** CodeLens, 탐색기 우클릭 메뉴, 또는 텍스트 편집기 오른쪽 위의 버튼 |
| 추가 | ID나 게임 속 이름으로 검색해 **+**를 누르거나 더블클릭. **전체 추가**는 목록에 나온 것을 모두 추가 |
| 여러 개 선택 | 하나를 클릭하고 **Shift**+클릭하면 그 사이 전부, **Ctrl**+클릭하면 하나씩 더. 왼쪽에서는 **선택 추가**나 Enter로 추가, **Delete**로 태그에서 삭제 |
| 한 번에 더 많이 보기 | 태그 값 오른쪽 위의 버튼으로 한 줄씩 간단히 표시 |
| 다른 팩의 ID 추가 | **+ 직접 추가** |
| 찾은 것을 추가하거나 삭제 | VS Code와 같은 **Ctrl+F**(정규식 지원). **추가하기**와 **삭제하기**는 찾은 것 모두, **+**와 **−**는 현재 결과만 |
| 없어도 되게 하기 | **필수** 끄기 |
| 순서 바꾸기 | 카드를 끌기 |

- 서로를 포함하는 태그(순환 참조)를 게임과 열려 있는 폴더의 다른 태그까지 따라가며 찾아 경로와 함께 알려 줍니다. 순환이 되는 태그는 목록에서 추가할 수 없습니다.
- 그림은 설치된 게임과 작업 영역의 리소스팩에서 가져오며, 그림이 없는 레지스트리는 아이콘으로 표시합니다.
- 인챈트 편집 창과 같은 방식으로 열고 저장합니다(`datapackTexter.tags.openIn`).

### 대화창

DialogER는 대화창(마인크래프트 1.21.6 이상)을 게임에서 보이는 모습 그대로 보여 주며 편집합니다. **대화창 수정**은 `dialog` 폴더의 파일과 함수의 `dialog show` 명령어 위에 나옵니다.

| 하려는 일 | 방법 |
|---|---|
| 메시지, 아이템, 입력, 버튼 추가 | 왼쪽 아래의 **+ 요소 추가** |
| 고칠 부분 고르기 | 목록이나 미리보기에서 클릭 |
| 순서 바꾸기 | 목록에서 끌기 |
| 글 꾸미기, 아이템 바꾸기 | **TextER에서 수정**, **Item ComponentER에서 수정** |
| 대화창 시험 | 미리보기 위의 **사용해 보기**. 버튼을 누르면 실행될 내용이 나옴 |
| 매크로 쓰기 (함수만) | 글이나 숫자에 `$(이름)` 입력. 저장할 때 줄 앞에 `$`가 붙음 |

미리보기는 설치된 게임과 작업 영역의 리소스팩으로 그립니다. `$`로 시작하는 줄에서는 명령어 틀의 것까지 모든 `$(이름)`을 함수가 먼저 채우므로, 플레이어의 입력값을 쓰려면 대화창을 JSON 파일로 만드세요.

### pack.mcmeta

`pack.mcmeta` 맨 위의 **자동 채우기**가 버전에 맞는 값을 채웁니다. **데이터팩**이나 **리소스팩**을 고르고 버전(`26.4`, 스냅샷은 `26.4-snapshot-3`, `25w31a` 등)을 입력한 뒤 Enter를 누르세요. 빈 파일은 이렇게 채워집니다.

```json
{ "pack": { "pack_format": 129, "min_format": 129, "max_format": 129, "description": "" } }
```

- 1.21.9(25w31a)부터는 `min_format`과 `max_format`이 없으면 게임이 팩을 읽지 않으므로 함께 채웁니다. 그 전 버전은 `pack_format`만 채웁니다.
- 이미 내용이 있는 파일은 버전 값만 바뀝니다. Ctrl+Z로 되돌릴 수 있습니다.
- 1.14부터의 버전이 확장에 들어 있고, 그보다 새 버전은 팝업을 열 때 [misode/mcmeta](https://github.com/misode/mcmeta)에서 받아 옵니다.

옆의 **필터 수정**은 FiltER를 엽니다. 내 팩보다 먼저 불러온 팩의 파일을 숨기며, 게임의 파일도 숨길 수 있습니다(마인크래프트 1.19 이상).

| 하고 싶은 것 | 방법 |
|---|---|
| 파일 숨기기 | 왼쪽에서 제작법 같은 종류를 클릭하고, 카드에서 **모두 숨기기**를 체크하거나 칸에서 파일과 폴더를 고름 |
| 파일 찾기 | 왼쪽 검색 칸에 이름을 입력. 클릭하면 숨기고, 다시 클릭하면 되돌림 |
| 다른 팩의 파일 숨기기 | **직접 입력**: 네임스페이스와 경로를 정규식으로 입력 |

- 팩의 버전에 있는 파일이 나옵니다. 1.21 전과 후를 모두 지원하는 팩은 두 폴더 이름에 다 맞는 규칙(`^recipes?/`)이 들어갑니다.
- 인챈트 편집 창과 같은 방식으로 열고 저장합니다(`datapackTexter.filters.openIn`).

### 설정

| 설정 | 설명 |
|---|---|
| `datapackTexter.language` | 편집창의 언어: Auto(기본값; VS Code의 언어로 하되, `lang/`에 그 언어 파일이 없으면 영어) 또는 `lang/`의 파일 중 하나(`en_us` English, `ko_kr` 한국어, `ja_jp` 日本語, `zh_cn` 简体中文, `es_es` Español) |
| `datapackTexter.telemetry` | 쓰는 동안 30분마다 [사용 통계](#사용-통계) 보내기. VS Code의 원격 분석이 켜져 있을 때만 (기본값 true) |
| `datapackTexter.minecraftVersion` | 데이터팩을 만들 마인크래프트 버전: Auto(기본값) 또는 1.20.5~26.4 |
| `datapackTexter.textEditor.openIn` | 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.calculator.openIn` | 계산기를 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.namespacedIds` | 새로 쓰는 ID를 `minecraft:`와 함께(`minecraft:stick`, `minecraft:add`) 쓰기 (기본값 true). 모든 편집 창에 적용: 자동 완성으로 넣는 ID, 계산기의 type, 아이템 구성 요소 편집 창이 추가하는 구성 요소와 아이템. 예전 `datapackTexter.calculator.namespacedTypes`는 이 설정을 정하기 전까지 읽음 |
| `datapackTexter.calculator.codeLens` | "계산기 열기" CodeLens 표시 (기본값 true) |
| `datapackTexter.calculator.samples` | 랜덤 값을 미리 볼 때 쓰는 샘플 수, 50~20000 (기본값 2000) |
| `datapackTexter.items.openIn` | 아이템 구성 요소 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.items.version` | 아이템 구성 요소 편집 창의 마인크래프트 버전: auto(기본값; `pack.mcmeta`에서 읽음) 또는 1.20.5~26.4 |
| `datapackTexter.items.codeLens` / `completion` / `hover` / `diagnostics` / `hints` | 아이템 위의 구성 요소 편집 링크, 자동 완성(Spyglass와 겹치면 끄기), 호버 설명, 문제 표시, 그중 안내 표시 (모두 기본값 true) |
| `datapackTexter.recipes.openIn` | 제작법 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.recipes.codeLens` | 제작법 파일 위에 "제작법 수정" 표시 (기본값 true) |
| `datapackTexter.advancements.openIn` | 발전과제 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.advancements.codeLens` | 발전과제 파일 위에 "발전과제 수정" 표시 (기본값 true) |
| `datapackTexter.enchantments.openIn` | 인챈트 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.enchantments.codeLens` | 인챈트 파일 위에 "인챈트 수정" 표시 (기본값 true) |
| `datapackTexter.predicates.openIn` | 조건식 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.predicates.codeLens` | 조건식 파일 위에 "조건식 수정" 표시 (기본값 true) |
| `datapackTexter.modifiers.openIn` | 아이템 수정자 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.modifiers.codeLens` | 아이템 수정자 파일 위에 "아이템 수정자 수정" 표시 (기본값 true) |
| `datapackTexter.filters.openIn` | 필터 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.dialogs.openIn` | 대화창 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.dialogs.codeLens` | 대화창 파일과 `dialog show` 명령어 위에 "대화창 수정" 표시 (기본값 true) |
| `datapackTexter.loots.openIn` | 전리품 표 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.loots.codeLens` | 전리품 표 파일 위에 "전리품 표 수정" 표시 (기본값 true) |
| `datapackTexter.tags.openIn` | 태그 편집 창을 새 창 또는 텍스트 편집기 옆에 열기 |
| `datapackTexter.tags.codeLens` | 태그 파일 위에 "태그 수정" 표시 (기본값 true) |
| `datapackTexter.universal.font` | 게임 화면을 보여 주는 미리보기(아이템 툴팁, DialogER의 화면)의 글꼴: VS Code 글꼴(기본값) 또는 설치된 게임에서 읽은 마인크래프트 글꼴. 전에는 `datapackTexter.items.tooltipFont`였으며, 새 설정을 정하기 전까지는 그 값을 씀 |
| `datapackTexter.tabIcons` | 편집 창 탭의 아이콘: VS Code 파일 아이콘 테마가 편집 중인 파일에 주는 아이콘(기본값; Seti처럼 글꼴로 그리는 테마는 없음) 또는 설치된 게임에서 읽은 마인크래프트 아이템: 책과 깃펜(텍스트 구성 요소), 다이아몬드 곡괭이(아이템 구성 요소), 레드스톤 가루(계산기), 제작대(제작법), 잔디 블록(발전과제), 마법이 부여된 책(인챈트) |
| `datapackTexter.tabSize` | JSON 파일의 한 단계 들여쓰기 칸 수, 1~16 (기본값 4) |
| `datapackTexter.maximizeDelay` | 편집 창을 생성하고 최대화하기까지의 시간(초), 0.1~1.5 (기본값 0.2, Windows 전용) |
| `datapackTexter.minecraftFolder` | 스프라이트 그림을 읽을 `.minecraft` 폴더 (비워 두면 기본 위치) |
| `datapackTexter.spriteLimit` | Atlas 목록과 발전과제 탭 배경 목록에 한 번에 표시할 그림 수: 1 이상, -1이면 제한 없음 (기본값 800) |
| `datapackTexter.showLists` | Score, Keybind, 글꼴의 입력 칸 아래에 목록을 표시할지 여부 (기본값 false). 꺼도 입력 중 자동 완성은 작동 |
| `datapackTexter.recentColors` | 색 선택 창에 표시할 최근에 사용한 색의 개수: 0~256 (기본값 16) |

#### 단축키

모든 단축키를 설정에서 바꿀 수 있습니다. `Ctrl+Shift+B`처럼 쓰고, 여러 개는 `|`로 구분하며, 비워 두면 사용하지 않습니다. Ctrl+클릭과 Ctrl+Alt+클릭으로 여는 동작은 바꿀 수 없습니다.

| 설정 | 동작 | 기본값 |
|---|---|---|
| `datapackTexter.shortcuts.save` | 저장 | `Ctrl+S` |
| `datapackTexter.shortcuts.undo` | 실행 취소 | `Ctrl+Z` |
| `datapackTexter.shortcuts.redo` | 다시 실행 | `Ctrl+Y`, `Ctrl+Shift+Z` |
| `datapackTexter.shortcuts.bold` | 굵게 | `Ctrl+B` |
| `datapackTexter.shortcuts.italic` | 기울임 | `Ctrl+I` |
| `datapackTexter.shortcuts.underlined` | 밑줄 | `Ctrl+U` |
| `datapackTexter.shortcuts.strikethrough` | 취소선 | `Ctrl+Shift+X` |
| `datapackTexter.shortcuts.obfuscated` | 난독화 | `Ctrl+Shift+O` |
| `datapackTexter.shortcuts.clear` | 서식 지우기 | `Ctrl+\` |
| `datapackTexter.shortcuts.pastePlain` | 서식 없이 붙여넣기 | `Ctrl+Shift+V` |
| `datapackTexter.shortcuts.find` | 찾기 | `Ctrl+F` |
| `datapackTexter.shortcuts.replace` | 찾아 바꾸기 | `Ctrl+H` |
| `datapackTexter.shortcuts.findNext` | 다음 찾기(찾기 칸에서) | `Enter` |
| `datapackTexter.shortcuts.findPrevious` | 이전 찾기(찾기 칸에서) | `Shift+Enter` |
| `datapackTexter.shortcuts.replaceOne` | 하나 바꾸기(바꾸기 칸에서) | `Enter` |
| `datapackTexter.shortcuts.replaceAll` | 모두 바꾸기(VS Code처럼 찾기 칸과 바꾸기 칸에서) | `Ctrl+Alt+Enter` |
| `datapackTexter.shortcuts.closeFind` | 찾기 닫기 | `Escape` |
| `datapackTexter.shortcuts.matchCase` | 대소문자 구분 | `Alt+C` |
| `datapackTexter.shortcuts.wholeWord` | 단어 단위로 | `Alt+W` |
| `datapackTexter.shortcuts.regex` | 정규식 사용 | `Alt+R` |
| `datapackTexter.shortcuts.preserveCase` | 대소문자 보존 | `Alt+P` |
| `datapackTexter.shortcuts.findInSelection` | 선택 영역에서 찾기 | `Alt+L` |

#### 마인크래프트 버전

**Auto**는 파일이 속한 `pack.mcmeta`의 `pack_format`에서 버전을 읽습니다. 읽을 수 없거나, 정식 버전의 값이 아니거나, 1.20.5보다 낮으면 최신 버전을 씁니다. 편집기 오른쪽 위나 설정(`datapackTexter.minecraftVersion`)에서 다른 버전을 고를 수 있습니다.

- 1.21.5 이전에는 아이템, 엔티티, 블록의 구성 요소가 JSON 문자열이고 이벤트 이름이 `clickEvent`, `hoverEvent`입니다. 그 형식대로 읽고 씁니다.
- 그림자 색은 1.21.4, 클릭 이벤트 `show_dialog`와 `custom`은 1.21.6, Atlas와 Player는 1.21.9, 이들의 대체 텍스트와 NBT 색 없애기는 26.1부터 쓸 수 있습니다. 해당 버전에 없는 것은 빨간색으로 표시됩니다.
- Atlas에서 게임의 스프라이트는 선택한 버전의 것만 나옵니다.

### 알아둘 점

- Windows에서는 편집 창이 열릴 때 최대화됩니다. 이를 위해 VS Code가 켜져 있는 동안 작은 PowerShell 도우미를 실행합니다.
- 명령어 저장소에는 무엇이든 들어갈 수 있으므로 아이템(`{id: …, components: {…}}`)의 구성 요소와 텍스트 구성 요소 형태로 쓰인 값(`{text: …, color: …}`)만 감지합니다. 그 밖의 문자열(`data merge storage test {text:""}`)에는 파란 물결 밑줄이 표시되며, 마우스를 올리면 텍스트 구성 요소로 취급해 편집할 수 있습니다. 함수 인자, NBT 경로 필터, 문자열 안의 명령어는 감지하지 않습니다.
- 계산기는 vanilla-mcdoc의 `context_float.mcdoc`, `context_int.mcdoc`, [misode의 context provider 생성기](https://misode.github.io/context-float-provider/), [Minecraft Wiki의 /compute](https://minecraft.wiki/w/Commands/compute)를 따릅니다.

- 확장의 글은 마인크래프트처럼 `lang/`의 `en_us.json`, `ko_kr.json`, `ja_jp.json`, `zh_cn.json`, `es_es.json`에 키(`text.…`, `computer.…`, `component.…`, `recipe.…`, 명령·설정 이름은 `package.…`)별로 들어 있습니다. 아이템·인챈트 같은 게임 속 이름은 설치된 게임에서 같은 언어로 읽습니다.
- 일본어, 간체 중국어, 스페인어는 AI로 번역했으며 아직 원어민의 검토를 거치지 않았습니다. 틀리거나 어색한 번역은 [issues](https://github.com/DDAVID050A/datapack-texter/issues)에 언어, 해당 문장, 고친 문장과 함께 제보해 주세요.
- 언어를 추가하려면 `lang/en_us.json`을 게임의 언어 코드(`ja_jp`, `de_de`, `zh_cn` 등)로 `lang/<코드>.json`에 복사해 번역하고, `language.name`(그 언어로 쓴 이름)과 `language.code`를 정한 뒤 `npm run build`를 실행하면 됩니다. 빌드가 `datapackTexter.language` 설정에 추가하고 명령·설정 이름의 `package.nls.<로캘>.json`을 만듭니다. VS Code가 그 언어이면 Auto가 고릅니다. 빠진 키는 영어로 나옵니다.

### 사용 통계

어떤 편집 창에 더 힘을 쏟을지 알기 위해, Datapack EditER는 **VS Code의 원격 분석이 켜져 있을 때** 편집 창을 쓰는 동안 30분마다 아래 내용만 보냅니다.

```json
{ "version": "1.11.2", "language": "ko_kr", "first": true, "editors": { "text": { "opens": 2, "minutes": 12, "first": true } } }
```

- `first`는 그날의 첫 보고인지(그 편집 창으로는 처음인지)를 뜻합니다. 하루 사용을 한 번만 세기 위한 것이며, 컴퓨터 안에서 계산합니다.
- 서버는 요청이 온 **국가**(Cloudflare가 알려 줌)와 날짜를 더합니다. 보고는 그날의 합계에 더한 뒤 남기지 않고, 합계는 **1년이 지나면 지웁니다**. 국가, 언어, 버전, 편집 창을 따로따로 더하므로, 한 사람의 것일 수 있는 조합은 남지 않습니다.
- 서버 코드는 **IP 주소를 읽지도 저장하지도 않으며**, 로그도 꺼 두었습니다. 서버를 운영하는 Cloudflare는 다른 모든 서버처럼 요청의 IP를 보게 됩니다([Cloudflare 개인정보처리방침](https://www.cloudflare.com/privacypolicy/)).
- 사용자나 컴퓨터를 구분하는 **ID가 없고**, 파일 내용·이름·경로, 설정, 프로젝트에 관한 것은 보내지 않습니다.
- VS Code의 원격 분석 설정을 따릅니다. `telemetry.telemetryLevel`이 `all`이 아니면 세거나 보내지 않습니다. 보내기 전에 한 번 알림으로 알려 줍니다. VS Code의 원격 분석은 켜 두고 이것만 끄려면 `datapackTexter.telemetry`를 끄세요. 1.9.0에서 동의하지 않았거나 질문을 그냥 닫았다면 보내지 않습니다. 끄면 아직 보내지 않은 기록은 지워집니다. 이미 보낸 것은 누구 것인지 알 수 없어 따로 찾아 지울 수 없습니다.
- 코드: [`src/usage`](https://github.com/DDAVID050A/datapack-texter/tree/main/src/usage), 서버는 [`telemetry`](https://github.com/DDAVID050A/datapack-texter/tree/main/telemetry)

### 감사의 말

이 확장 프로그램을 개발하는 데 꼭 필요한 자료와 참고 문헌을 제공해 준 [Spyglass](https://github.com/SpyglassMC/Spyglass)와 그 문서에 깊이 감사드립니다.

Spyglass 프로젝트는 마인크래프트 데이터팩 개발에 더없이 소중한 자료입니다.

---

마인크래프트 공식 제품이 아니며 Mojang 및 Microsoft와 관련이 없습니다.
