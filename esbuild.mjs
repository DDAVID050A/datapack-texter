import * as esbuild from 'esbuild';
import path from 'node:path';
import { writeNls } from './tools/nls.mjs';

// package.nls*.json (the texts of package.json) and the choices of the language setting come from lang/.
writeNls();
const watch = process.argv.includes('--watch');
/** `x.ts?worker`: the script of a worker as text, as a page of VS Code may not load one from a file. */
const workers = { name: 'workers', setup(b) {
  b.onResolve({ filter: /\?worker$/ }, (a) => ({ path: path.join(a.resolveDir, a.path.replace(/\?worker$/, '')), namespace: 'worker' }));
  b.onLoad({ filter: /.*/, namespace: 'worker' }, async (a) => { const r = await esbuild.build({ entryPoints: [a.path], bundle: true, write: false, minify: true, metafile: true, platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8', logLevel: 'warning' }); return { contents: r.outputFiles[0].text, loader: 'text', watchFiles: Object.keys(r.metafile.inputs).map((f) => path.resolve(f)) }; });
} };
const common = { bundle: true, sourcemap: true, logLevel: 'info', plugins: [workers] };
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
  // WorldER: DensitER, NoisER and Dimension TypER.
  { ...common, entryPoints: ['src/world/ground/page.ts'], outfile: 'dist/noiseSettings.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/ground/page.css'], outfile: 'dist/noiseSettings.css' },
  { ...common, entryPoints: ['src/world/density/page.ts'], outfile: 'dist/density.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/density/page.css'], outfile: 'dist/density.css' },
  // DamagER, the editor of damage types.
  { ...common, entryPoints: ['src/world/damage/page.ts'], outfile: 'dist/damage.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/damage/page.css'], outfile: 'dist/damage.css' },
  { ...common, entryPoints: ['src/world/noise/page.ts'], outfile: 'dist/noise.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/noise/page.css'], outfile: 'dist/noise.css' },
  { ...common, entryPoints: ['src/world/dimension/page.ts'], outfile: 'dist/dimensionType.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/dimension/page.css'], outfile: 'dist/dimensionType.css' },
  { ...common, entryPoints: ['src/world/biome/page.ts'], outfile: 'dist/biome.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/feature/page.ts'], outfile: 'dist/feature.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/carver/page.ts'], outfile: 'dist/carver.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/carver/page.css'], outfile: 'dist/carver.css' },
  { ...common, entryPoints: ['src/world/timeline/page.ts'], outfile: 'dist/timeline.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/timeline/page.css'], outfile: 'dist/timeline.css' },
  { ...common, entryPoints: ['src/world/structure/page.ts'], outfile: 'dist/structure.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/seeds/page.ts'], outfile: 'dist/seeds.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/source/page.ts'], outfile: 'dist/biomeSource.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/world/source/page.css'], outfile: 'dist/biomeSource.css' },
  { ...common, entryPoints: ['src/world/biome/page.css'], outfile: 'dist/biome.css' },
  { ...common, entryPoints: ['src/world/feature/page.css'], outfile: 'dist/feature.css' },
  { ...common, entryPoints: ['src/world/structure/page.css'], outfile: 'dist/structure.css' },
  { ...common, entryPoints: ['src/world/seeds/page.css'], outfile: 'dist/seeds.css' },
  // PerfER, which reads what the profiler of the game writes.
  { ...common, entryPoints: ['src/perf/webview/main.ts'], outfile: 'dist/perf.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/perf/webview/page.css'], outfile: 'dist/perf.css' },
  // PresettER, which adds the folders of a data pack.
  { ...common, entryPoints: ['src/pack/presetter/main.ts'], outfile: 'dist/presetter.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/pack/presetter/page.css'], outfile: 'dist/presetter.css' },
  // FiltER, the editor of the filter of a pack.mcmeta.
  { ...common, entryPoints: ['src/pack/webview/main.ts'], outfile: 'dist/filter.js', platform: 'browser', format: 'iife', target: 'es2022', charset: 'utf8' },
  { ...common, entryPoints: ['src/pack/webview/page.css'], outfile: 'dist/filter.css' },
];
for (const b of builds) {
  if (watch) await (await esbuild.context(b)).watch();
  else await esbuild.build(b);
}
