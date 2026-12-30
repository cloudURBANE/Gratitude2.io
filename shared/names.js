// What a name may be. On its own, so the list of friends can check one without loading the whole game.
export function cleanName(s, fallback = 'Ninja') {
  const n = String(s ?? '').replace(/[^\p{L}\p{N} _.'!-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
  return n || fallback;
}
// A name somebody chose, not the one a nameless player gets
export const realName = s => { const n = cleanName(s); return /[\p{L}\p{N}]/u.test(n) && !/^ninja( \d+)?$/i.test(n) ? n : ''; };
