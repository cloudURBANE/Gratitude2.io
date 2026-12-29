// Every map but the first is the same game built again: only the file that says what the world is changes, and the one that draws its walls and air.
import { build } from 'esbuild';
const root = new URL('../', import.meta.url).pathname;
// dir: address and folder in maps/. world, scenery: what stands in for shared/world.js and client/scenery.js. at: where its rooms answer. label: its name in the menu
export const MAPS = {
  frostbell: { world: 'shared/school.js', scenery: 'client/school.js', at: '/frost', label: 'Frostbell' },
  zenith: { world: 'shared/zenith.js', scenery: 'client/zenith.js', at: '/zen', label: 'Zenith City' },
};
export const plugin = id => { const m = MAPS[id]; return { name: id, setup(b) { b.onResolve({ filter: /\/world\.js$/ }, a => (/shared|client|worker|\.mjs$/.test(a.importer) && !/tools\/bake/.test(a.importer) ? { path: root + m.world } : null)); b.onResolve({ filter: /^\.\/scenery\.js$/ }, () => ({ path: root + m.scenery })); } }; };
// __SCHOOL__: a map of rooms and floors, built and lit by the newer tools. __ZENITH__: the city. __WIRE__: the grappling wire, which only the school has
export const defines = id => ({ __SCHOOL__: String(!!id), __ZENITH__: String(id === 'zenith'), __WIRE__: String(id === 'frostbell'), __HERE__: JSON.stringify(id || ''), __AT__: JSON.stringify(id ? MAPS[id].at : '') });
// The rules of one map as one module, for the Worker, the tests and the tools
export const bundle = (entry, out, id = 'frostbell') => build({ entryPoints: [entry[0] === '/' ? entry : root + entry], outfile: out, bundle: true, format: 'esm', target: 'es2022', plugins: [plugin(id)], define: { ...defines(id), __TAGS__: '{}', __BUILD__: '""' }, legalComments: 'none', logLevel: 'error' });
