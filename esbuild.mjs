import * as esbuild from 'esbuild';
import { writeNls } from './tools/nls.mjs';

// package.nls*.json (the texts of package.json) and the choices of the language setting come from lang/.
writeNls();
const watch = process.argv.includes('--watch');
const common = { bundle: true, sourcemap: true, logLevel: 'info' };
const builds = [
  { ...common, entryPoints: ['src/extension.ts'], outfile: 'dist/extension.js', platform: 'node', format: 'cjs', target: 'node18', external: ['vscode'], mainFields: ['module', 'main'], charset: 'utf8' },
  { ...common, entryPoints: ['webview/text.ts'], outfile: 'dist/text.js', platform: 'browser', format: 'iife', target: 'es2022' },
  { ...common, entryPoints: ['webview/text.css'], outfile: 'dist/text.css' },
  // What the calculator takes from the text component editor; its CSS comes along as dist/calcFind.css.
  { ...common, entryPoints: ['webview/calcFind.ts'], outfile: 'dist/calcFind.js', platform: 'browser', format: 'iife', target: 'es2022' },
  // The item component editor, which came from Item ComponentER.
  { ...common, entryPoints: ['src/item/webview/main.ts'], outfile: 'dist/item.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/item/webview/style.css'], outfile: 'dist/item.css' },
  // The recipe editor, which came from RecipER.
  { ...common, entryPoints: ['src/recipe/webview/main.ts'], outfile: 'dist/recipe.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/recipe/webview/style.css'], outfile: 'dist/recipe.css' },
  // The advancement editor, which came from AdvancementER.
  { ...common, entryPoints: ['src/advancement/webview/main.ts'], outfile: 'dist/advancement.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/advancement/webview/page.css'], outfile: 'dist/advancement.css' },
  // EnchantER, the enchantment editor, with the forms of the item component editor.
  { ...common, entryPoints: ['src/enchantment/webview/main.ts'], outfile: 'dist/enchantment.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/enchantment/webview/page.css'], outfile: 'dist/enchantment.css' },
  // PredicatER, the predicate editor, with the same forms.
  { ...common, entryPoints: ['src/predicate/webview/main.ts'], outfile: 'dist/predicate.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/predicate/webview/page.css'], outfile: 'dist/predicate.css' },
  // ModifiER, the item modifier editor, with the same forms.
  { ...common, entryPoints: ['src/modifier/webview/main.ts'], outfile: 'dist/modifier.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/modifier/webview/page.css'], outfile: 'dist/modifier.css' },
  // DialogER, the dialog editor, with a picture of the screen of the game.
  { ...common, entryPoints: ['src/dialog/webview/main.ts'], outfile: 'dist/dialog.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/dialog/webview/page.css'], outfile: 'dist/dialog.css' },
  // LootER, the loot table editor, with the same forms.
  { ...common, entryPoints: ['src/loot/webview/main.ts'], outfile: 'dist/loot.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/loot/webview/page.css'], outfile: 'dist/loot.css' },
  // TagER, the tag editor.
  { ...common, entryPoints: ['src/tag/webview/main.ts'], outfile: 'dist/tag.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/tag/webview/page.css'], outfile: 'dist/tag.css' },
  // FiltER, the editor of the filter of a pack.mcmeta.
  { ...common, entryPoints: ['src/pack/webview/main.ts'], outfile: 'dist/filter.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/pack/webview/page.css'], outfile: 'dist/filter.css' },
];
for (const b of builds) {
  if (watch) await (await esbuild.context(b)).watch();
  else await esbuild.build(b);
}
