import { KIEZ } from './kiez.js'; import { PARK } from './park.js'; import { WALD } from './wald.js'; import { WASSER } from './wasser.js';
export const ZONES = { kiez: { name: 'Kiez', tipp: 'Wartet irgendwo im Kiez' }, park: { name: 'Park', tipp: 'Wartet irgendwo im Park' }, wald: { name: 'Wald', tipp: 'Wartet irgendwo im Wald' }, see: { name: 'See', tipp: 'Wartet irgendwo am See' }, hof: { name: 'Hof', tipp: 'Wartet auf dem Hof' } };
export const GAMES = [...KIEZ, ...PARK, ...WALD, ...WASSER]; export const byId = {}; GAMES.forEach(g => byId[g.id] = g);
