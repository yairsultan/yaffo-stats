// Builds league.json from the IBBA SportsPress data (ibasketball.co.il, league 2026-16).
// Usage: node scripts/update-league.mjs raw.json
// raw.json = {"names": {teamId: name}, "games": [{id,d,t,h,a,hs,as,s}], "standings": [{name,rank,pts,gp,w,l}]}, fetched in a browser session
// (the site blocks plain server requests). See scripts/README.md.
import { readFileSync, writeFileSync } from 'node:fs';
const TECH_IDS = new Set([1507677]); // technical results (confirmed by Yair): 28.10 Beerot vs Yafo Tzeirim, 42-8
const raw = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!raw.names || !Array.isArray(raw.games)) throw new Error('Unexpected input shape');
if (Object.keys(raw.names).length !== 10 || raw.games.length < 80) throw new Error('League looks incomplete, refusing to overwrite');
const teams = Object.entries(raw.names).map(([id, name]) => ({ id: Number(id), name })).sort((a, b) => a.id - b.id);
const games = raw.games.map(g => {
  const done = g.hs !== null && g.as !== null && g.s === 'finished';
  const out = { d: g.d, t: g.t, h: g.h, a: g.a };
  if (done) { out.hs = g.hs; out.as = g.as; if (TECH_IDS.has(g.id)) out.tech = true; }
  return out;
}).sort((x, y) => `${x.d}T${x.t}`.localeCompare(`${y.d}T${y.t}`) || x.h - y.h);
const byName = new Map(teams.map(t => [t.name.normalize('NFC').trim(), t.id]));
const records = new Map(teams.map(t => [t.id, { w: 0, l: 0 }]));
for (const g of games) if (g.hs !== undefined) {
  if (g.hs === g.as || !records.has(g.h) || !records.has(g.a)) throw new Error('Unusable official result');
  records.get(g.h)[g.hs > g.as ? 'w' : 'l']++;
  records.get(g.a)[g.as > g.hs ? 'w' : 'l']++;
}
if (!Array.isArray(raw.standings) || raw.standings.length !== teams.length) throw new Error('Missing or incomplete official standings; no league update written');
const standings = raw.standings.map(r => {
  const id = byName.get(r.name?.normalize('NFC').trim()), record = records.get(id);
  if (!record || ![r.rank, r.pts, r.gp, r.w, r.l].every(Number.isInteger) || r.pts < 0 || r.gp !== r.w + r.l || r.w !== record.w || r.l !== record.l) throw new Error('Official standings and results do not match; no league update written');
  return { id, rank: r.rank, pts: r.pts, w: r.w, l: r.l };
}).sort((a,b) => a.rank - b.rank);
if (new Set(standings.map(r => r.id)).size !== teams.length || standings.some((r, i) => r.rank !== i + 1)) throw new Error('Duplicate or missing official rank; no league update written');
const now = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date()).replace(' ', 'T');
writeFileSync(new URL('../league.json', import.meta.url), JSON.stringify({ updated: now, source: 'https://ibasketball.co.il/league/2026-16/', teams, standings, games }) .replace(/\},\{"d"/g, '},\n{"d"').replace('"games":[', '"games":[\n') + '\n');
console.log(`teams ${teams.length}, games ${games.length}, played ${games.filter(g => g.hs !== undefined).length}`);
