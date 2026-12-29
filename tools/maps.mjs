// The school is built from the same game: only the file that says what the world is changes, and the one that draws its walls and air.
import { build } from 'esbuild';
const root = new URL('../', import.meta.url).pathname;
export const school = { name: 'school', setup(b) { b.onResolve({ filter: /\/world\.js$/ }, a => (/shared|client|worker|\.mjs$/.test(a.importer) && !/tools\/bake/.test(a.importer) ? { path: root + 'shared/school.js' } : null)); b.onResolve({ filter: /^\.\/scenery\.js$/ }, () => ({ path: root + 'client/school.js' })); } };
// The rules of the school as one module, for the Worker, the tests and the tools
export const bundle = (entry, out) => build({ entryPoints: [entry[0] === '/' ? entry : root + entry], outfile: out, bundle: true, format: 'esm', target: 'es2022', plugins: [school], define: { __SCHOOL__: 'true', __TAGS__: '{}', __BUILD__: '""' }, legalComments: 'none', logLevel: 'error' });
