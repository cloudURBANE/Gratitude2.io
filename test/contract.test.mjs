// Every method one part of the client calls on another must exist. In December 2026 a clean-up deleted seven methods of View; the build was happy, every rules test
// passed, and no gun made a sound or did any damage. This test would have said so in a second. tools/smoke.mjs checks the same thing by playing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../client/', import.meta.url), src = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(f, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '')]));
// class, its file, and the names other files (or the class itself, as this) know it by
const PARTS = [
  ['View', 'view.js', ['view', 'this\\.v', 'G\\.view']], ['Zoo', 'creatures.js', ['zoo', 'view\\.zoo', 'this\\.zoo']], ['Arms', 'arms.js', ['arms']], ['PowerUps', 'powerups.js', ['view\\.power', 'this\\.power', 'v\\.power']],
  ['Wonders', 'fx.js', ['view\\.wonders', 'this\\.wonders', 'v\\.wonders']], ['Frost', 'frost.js', ['view\\.frost', 'this\\.frost', 'v\\.frost']], ['MysteryBox', 'box.js', ['view\\.mbox', 'this\\.mbox']], ['Input', 'input.js', ['inp']], ['Post', 'post.js', ['this\\.post', 'view\\.post']],
];
const PLAIN = new Set(['push', 'forEach', 'set']);      // some classes keep a list or a vector in this.v
const bodyOf = (name, s) => { const at = s.search(new RegExp(`class ${name}\\b`)); assert.ok(at >= 0, `class ${name} is gone`); const next = s.slice(at + 10).search(/^(?:export )?(?:class|function|const|let) /m); return s.slice(at, next < 0 ? undefined : at + 10 + next); };
const owns = body => new Set([...body.matchAll(/^\s+(?:static |async |get |set )*\*?([A-Za-z_$][\w$]*)\s*\(/gm), ...body.matchAll(/[;}]\s*(?:async |get |set )?([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*\{/g), ...body.matchAll(/this\.([A-Za-z_$][\w$]*)\s*(?:\|\||\?\?)?=(?!=)/g), ...body.matchAll(/([A-Za-z_$][\w$]*)\s*:/g)].map(m => m[1]));
for (const [name, file, known] of PARTS) test(`everything called on ${name} exists`, () => {
  const body = bodyOf(name, src[file]), has = owns(body), missing = [];
  // `x.foo?.()` says it may be missing. Anything assigned from outside (view.onThud = ...) counts as there
  const calls = (text, who, f) => { for (const m of text.matchAll(new RegExp(`(?<![\\w$.])(?:${who})\\.([A-Za-z_$][\\w$]*)\\s*\\(`, 'g'))) if (!has.has(m[1]) && !PLAIN.has(m[1]) && !new RegExp(`(?:${who})\\.${m[1].replace('$', '\\$')}\\s*=(?!=)`).test(text)) missing.push(`${f}: ${m[0]}`); };
  calls(body, 'this', file); for (const [f, text] of Object.entries(src)) for (const who of known) calls(text, who, f); assert.deepEqual([...new Set(missing)], []);
});
