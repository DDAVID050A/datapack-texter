import { spread, type Stop } from './gradient.ts';

/** A gradient that is offered ready-made. What it is like is told by the language files, by its `id`. */
export interface Preset { id: string; name: string; colors: string[] }

export const PRESETS: Record<string, Preset[]> = {
  Basic: [
    { id: 'rainbow', name: 'Rainbow', colors: ['#ff0000', '#ff9900', '#ffff00', '#00dd66', '#00aaff', '#6633ff', '#ff44cc'] },
    { id: 'pastelRainbow', name: 'Pastel Rainbow', colors: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#a0c4ff', '#bdb2ff'] },
    { id: 'monochrome', name: 'Monochrome', colors: ['#ffffff', '#888888', '#222222'] },
    { id: 'sunset', name: 'Sunset', colors: ['#ff512f', '#f09819', '#ffdb80'] },
    { id: 'ocean', name: 'Ocean', colors: ['#00e5ff', '#0077ff', '#172a88'] },
    { id: 'aurora', name: 'Aurora', colors: ['#00ffa3', '#00b8d9', '#7856ff', '#e879f9'] },
  ],
  Nature: [
    { id: 'fire', name: 'Fire', colors: ['#ffeb3b', '#ff9800', '#ff3300', '#990000'] },
    { id: 'ice', name: 'Ice', colors: ['#f0ffff', '#8debff', '#3399ff'] },
    { id: 'forest', name: 'Forest', colors: ['#b6e35b', '#45a049', '#14532d'] },
    { id: 'lightning', name: 'Lightning', colors: ['#ffffff', '#fff176', '#ffc400'] },
    { id: 'earth', name: 'Earth', colors: ['#d7b98e', '#a07850', '#604020'] },
    { id: 'poison', name: 'Poison', colors: ['#d4ff00', '#65c900', '#245500'] },
    { id: 'cherryBlossom', name: 'Cherry Blossom', colors: ['#fff0f5', '#ffb7c5', '#e75480'] },
    { id: 'deepSea', name: 'Deep Sea', colors: ['#5ce1e6', '#0b6fa4', '#031b4e'] },
  ],
  Minecraft: [
    { id: 'diamond', name: 'Diamond', colors: ['#d5ffff', '#55ffff', '#16b8b0'] },
    { id: 'emerald', name: 'Emerald', colors: ['#b8ffce', '#35e875', '#00994c'] },
    { id: 'gold', name: 'Gold', colors: ['#fff5b0', '#ffd700', '#da9100'] },
    { id: 'copper', name: 'Copper', colors: ['#ffd0a0', '#e77c45', '#a64b28'] },
    { id: 'amethyst', name: 'Amethyst', colors: ['#f3d5ff', '#bf80ff', '#8645d1'] },
    { id: 'netherite', name: 'Netherite', colors: ['#c6b8b5', '#78656a', '#463940'] },
    { id: 'redstone', name: 'Redstone', colors: ['#ffaaaa', '#ff3333', '#aa0000'] },
    { id: 'nether', name: 'Nether', colors: ['#ffaa55', '#e53935', '#67152b'] },
    { id: 'theEnd', name: 'The End', colors: ['#f5f5b5', '#c49cff', '#7946c7'] },
    { id: 'sculk', name: 'Sculk', colors: ['#71fff1', '#008b8b', '#063d50'] },
  ],
  Rarity: [
    { id: 'common', name: 'Common', colors: ['#ffffff', '#aaaaaa'] },
    { id: 'uncommon', name: 'Uncommon', colors: ['#d4ffb2', '#55dd55'] },
    { id: 'rare', name: 'Rare', colors: ['#a5e5ff', '#4488ff'] },
    { id: 'epic', name: 'Epic', colors: ['#f2b5ff', '#aa44ff'] },
    { id: 'legendary', name: 'Legendary', colors: ['#fff5aa', '#ffaa00'] },
    { id: 'mythic', name: 'Mythic', colors: ['#ffb0b0', '#ff3333', '#ff66aa'] },
    { id: 'divine', name: 'Divine', colors: ['#ffffff', '#ffe9a0', '#ffffff'] },
    { id: 'transcendent', name: 'Transcendent', colors: ['#00ffff', '#aa88ff', '#ff55cc', '#ffd700'] },
    { id: 'eternal', name: 'Eternal', colors: ['#ffd700', '#ffffff', '#66ddff', '#ffffff', '#ffd700'] },
  ],
  Fantasy: [
    { id: 'celestial', name: 'Celestial & Special', colors: ['#ffffff', '#a9d6ff', '#bca7ff'] },
    { id: 'galaxy', name: 'Galaxy', colors: ['#4559cc', '#9945ff', '#ff75c3'] },
    { id: 'bloodMoon', name: 'Blood Moon', colors: ['#ff6666', '#cc0033', '#660022'] },
    { id: 'holy', name: 'Holy', colors: ['#ffffff', '#fff4b0', '#ffcc55'] },
    { id: 'void', name: 'Void', colors: ['#302040', '#743cbf', '#d580ff'] },
    { id: 'soul', name: 'Soul', colors: ['#d0ffff', '#44dddd', '#226688'] },
    { id: 'cyberpunk', name: 'Cyberpunk', colors: ['#00ffff', '#7655ff', '#ff00aa'] },
    { id: 'candy', name: 'Candy', colors: ['#ff99cc', '#ddaaff', '#99ddff'] },
    { id: 'royal', name: 'Royal', colors: ['#d8a0ff', '#8855cc', '#ffd700'] },
    { id: 'phoenix', name: 'Phoenix', colors: ['#cc2244', '#ff6633', '#ffdd55', '#ffffff'] },
  ],
};

/** Its colors, the same distance from each other. */
export const stopsOf = (preset: Preset): Stop[] => spread(preset.colors.map((color, i) => ({ color, at: i })));
