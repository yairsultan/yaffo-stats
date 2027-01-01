import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareGames, playerFoulState, gameId, stats, seasonPlayers, quarterPoints, parseQuarter, createNavigationTracker, gameURL, teamGames, swishStats, swishQuarters, withScoresheetResults, teamProfile, prepInsights } from './pilot-data.js';
const source = JSON.parse(readFileSync(new URL('../games.json', import.meta.url)));
const games = prepareGames(source);
test('source is immutable, all game identities stable across reordering', () => {
  const before = JSON.stringify(source); prepareGames(source); assert.equal(JSON.stringify(source), before);
  assert.deepEqual(prepareGames([...source].reverse()).map(g => g.id).sort(), games.map(g => g.id).sort());
  assert.equal(new Set(games.map(g => g.id)).size, games.length);
  assert.throws(() => prepareGames([source[0], source[0]]), /Duplicate/);
});
test('scores and quarter points exactly match source', () => {
  for (const game of games) for (const team of game.t) {
    assert.equal(stats(team.ev).pts, team.end[3]);
    for (const quarter of [1, 2, 3, 4]) assert.equal(stats(team.ev, quarter).pts, quarterPoints(team, quarter));
    assert(team.ev.every(e => e.pts >= 1 && e.pts <= 3));
  }
});
test('every source roster member appears, no false appearances or average', () => {
  const rows = seasonPlayers(games);
  const roster = new Set(games.flatMap(g => g.us.pl.map(p => p.nm)));
  assert.equal(rows.length, roster.size);
  for (const row of rows) {
    const appearances = games.flatMap(g => g.us.pl.filter(p => p.nm === row.nm));
    assert.equal(row.gp, appearances.reduce((n, p) => n + p.gp, 0));
    assert.equal(row.avg, row.gp ? row.pts / row.gp : null);
  }
  assert.equal(rows.reduce((n, p) => n + p.pts, 0), games.reduce((n, g) => n + g.us.pts, 0));
});
test('all published player foul counts match source; unknown, zero and DNP stay distinct', () => {
  source.forEach((raw, i) => raw.t.forEach((team, j) => team.pl.forEach(([no, , gp, marks], k) => {
    const player = games[i].t[j].pl[k];
    assert.equal(player.n, no);
    assert.deepEqual(playerFoulState(player), gp === 0 && !marks.length
      ? { kind: 'dnp', count: null } : { kind: 'recorded', count: marks.length });
  })));
  const raw = structuredClone(source[0]);
  const first = raw.t[0].pl.find(p => p[2] === 1);
  first[3] = null;
  const g = prepareGames([raw])[0];
  assert.deepEqual(playerFoulState(g.t[0].pl.find(p => p.n === first[0])), { kind: 'unknown', count: null });
  assert.equal(seasonPlayers([g]).find(p => p.nm === first[1]).f, null);
  assert.deepEqual(playerFoulState({ gp: 1, f: [] }), { kind: 'recorded', count: 0 });
  assert.deepEqual(playerFoulState({ gp: 0, f: ['T1'] }), { kind: 'recorded', count: 1 });
});
test('invalid quarter routes safely default to full game', () => {
  for (const q of ['?q=0', '?q=7', '?q=-1', '?q=NaN', '?q=2.5', '?q=02', '']) assert.equal(parseQuarter(q), 0);
  for (const q of [1, 2, 3, 4]) assert.equal(parseQuarter(`?q=${q}`), q);
});
test('links encode stable game, tab and quarter, not array position', () => { assert.equal(gameURL(games[0], 'players', 4), `/games/${gameId(source[0])}/players?q=4`); });
test('aggregate adapter deduplicates renders/quarters and counts transitions once', () => {
  const events = [], track = createNavigationTracker((name, data) => events.push({ name, data }));
  track({ tab: 'משחקים' }); track({ tab: 'משחקים' });
  track({ game: games[1], tab: 'סקירה' }); track({ game: games[1], tab: 'סקירה' });
  track({ game: games[1], tab: 'שחקנים' }); track({ game: games[1], tab: 'סקירה' });
  assert.deepEqual(events.map(e => e.name), ['tab_view', 'game_open', 'tab_view', 'tab_view', 'tab_view']);
  assert.equal(events[1].data.date, '18/11/2026'); assert(events[1].data.game.includes('הפועל יפו צעירים'));
});

test('explicit published IDs survive name/date corrections', () => {
 for (const g of source) { const id=gameId(g); const edited=structuredClone(g); edited.id=id; edited.d='01/01/2030'; edited.t[0].n+=' correction'; assert.equal(gameId(edited),id); }
});
import { leagueTable, teamByName, balanceTone, normTeam, usTechLosses, US_ID } from './pilot-data.js';
const league = JSON.parse(readFileSync(new URL('../league.json', import.meta.url)));
const fixtures = JSON.parse(readFileSync(new URL('../fixtures.json', import.meta.url)));
test('league table: every game counted once per team, totals balance', () => {
  const table = leagueTable(league);
  const played = league.games.filter(g => g.hs !== undefined).length;
  assert.equal(table.reduce((s, r) => s + r.gp, 0), played * 2);
  assert.equal(table.reduce((s, r) => s + r.w, 0), played);
  assert.equal(table.reduce((s, r) => s + r.pf, 0), table.reduce((s, r) => s + r.pa, 0));
  for (const r of table) assert.equal(r.form.length, r.gp);
});
test('every fixture opponent resolves to a league team, never to our own team', () => {
  const table = leagueTable(league);
  for (const f of fixtures) { const t = teamByName(table, f.o); assert(t, f.o); assert.notEqual(t.id, US_ID); }
  assert.notEqual(teamByName(table, 'הפועל יפו').id, teamByName(table, 'הפועל יפו צעירים').id);
});
test('our scoresheet games match the official or clearly marked sheet results; technical loss is flagged', () => {
  const us = leagueTable(league).find(r => r.id === US_ID);
  const current = withScoresheetResults(league, swish);
  const pending = teamGames(current, US_ID).filter(g => g.scoreSrc === 'scoresheet');
  const tech = usTechLosses(league);
  assert.equal(tech.length, 1); assert.equal(tech[0].win, false);
  for (const g of games) {
    const [d, m, y] = g.d.split('/'); const lg = current.games.find(x => x.d === `${y}-${m}-${d}` && (x.h === US_ID || x.a === US_ID));
    assert(lg, g.d); assert.equal(lg.h === US_ID ? lg.hs : lg.as, g.us.pts); assert.equal(lg.h === US_ID ? lg.as : lg.hs, g.opponent.pts);
  }
  assert(us.gp + pending.length >= games.length + tech.length);
});
test('balance tone', () => { assert.equal(balanceTone({ gp: 3, w: 2, l: 1 }), 'pos'); assert.equal(balanceTone({ gp: 3, w: 1, l: 2 }), 'neg'); assert.equal(balanceTone({ gp: 2, w: 1, l: 1 }), 'even'); assert.equal(balanceTone({ gp: 0, w: 0, l: 0 }), 'even'); assert.equal(normTeam('מכבי שוהם-תל אביב ניצ'), normTeam('מכבי שהם/תל אביב ניצ')); });

test('team games list matches the league table record', () => {
  const league = JSON.parse(readFileSync(new URL('../league.json', import.meta.url)));
  for (const row of leagueTable(league)) {
    const list = teamGames(league, row.id);
    assert.equal(list.length, row.gp);
    assert.equal(list.filter(x => x.win).length, row.w);
    assert.equal(list.reduce((n, x) => n + x.f, 0), row.pf);
    assert(list.every((x, i) => i === 0 || `${list[i - 1].d}T${list[i - 1].t}` >= `${x.d}T${x.t}`));
  }
});

const swish = JSON.parse(readFileSync(new URL('../swish.json', import.meta.url)));
test('reconciled sheets fill missing finals without changing the official table or overriding an official score', () => {
  const pending = { d: '2000-01-01', h: 718096, a: US_ID };
  const sheet = { h: [15, 15, 11, 17], a: [11, 14, 4, 20], src: 'scoresheet', q: { h: [17, 26, 23, 12], a: [12, 17, 8, 14] } };
  const fixtures = { ...league, games: [...league.games, pending] };
  const snapshot = JSON.stringify(fixtures);
  const details = { games: { [`${pending.d}|${pending.h}|${pending.a}`]: sheet } };
  assert.deepEqual(withScoresheetResults(fixtures, details).games.at(-1), { ...pending, hs: 78, as: 51, scoreSrc: 'scoresheet' });
  const official = { ...pending, hs: 79, as: 51 };
  assert.equal(withScoresheetResults({ games: [official] }, details).games[0], official);
  assert.equal(JSON.stringify(fixtures), snapshot);
  sheet.q.a[3] = 13;
  assert.equal(withScoresheetResults(fixtures, details).games.at(-1), pending);
});
test('published Swish stats match official scores where both sources are available (one known app rounding gap)', () => {
  const discrepancies = [];
  for (const g of league.games.filter(x => x.hs !== undefined)) {
    const key = `${g.d}|${g.h}|${g.a}`;
    if (!Object.hasOwn(swish.games, key)) continue;
    const s = swishStats(swish, g); assert(s, `invalid stats ${key}`);
    const pts = x => x.ft + 2 * x.p2 + 3 * x.p3;
    if (pts(s.h) !== g.hs || pts(s.a) !== g.as) discrepancies.push(key);
  }
  assert.deepEqual(discrepancies, ['2026-11-25|1500158|881019']);
});
test('profiles and insights use only games with stats and skip technical results', () => {
  const scores = league.games.filter(g => !g.tech && Number.isFinite(g.hs) && Number.isFinite(g.as) && [g.h, g.a].includes(US_ID));
  const profile = teamProfile(league, swish, US_ID);
  assert.equal(profile.scoreN, scores.length);
  assert.equal(profile.n, scores.filter(g => swishStats(swish, g)).length);
  const { weak, strong } = prepInsights(league, swish, 171321);
  assert(weak.length + strong.length > 0); assert(weak.every(r => r.gap > 0));
});

test('league diff is a total that includes the technical game; averages exclude it', () => {
  const league = JSON.parse(readFileSync(new URL('../league.json', import.meta.url)));
  for (const row of leagueTable(league)) {
    assert.equal(row.diff, row.pf - row.pa);
    assert.equal(row.ppg, row.agp ? row.pfn / row.agp : 0);
  }
});

import { usPlayedList } from './pilot-data.js';
test('played list merges scoresheets and the technical result, chronological with rounds, home/away from the league', () => {
  const items = usPlayedList(games, league);
  assert.equal(items.length, games.length + usTechLosses(league).length);
  assert.deepEqual(items.map(i => i.round), items.map((i,n) => i.game?.r ?? n+1));
  assert(items[0].tech); assert.equal(items[0].game, null); assert.equal(items[0].home, false);
  assert.equal(items[0].oppName, 'הפועל מודיעין בארות'); assert.equal(items[0].usPts, 8); assert.equal(items[0].oppPts, 42);
  assert.equal(items[1].home, true); assert.equal(items[1].homePts, 62); assert.equal(items[1].awayPts, 72);
  assert.equal(items[1].homeName, 'הפועל יפו צעירים'); assert.equal(items[1].awayName, 'מכבי שהם/ת״א ניצ');
  const last = items.find(i => i.date === '2026-11-18');
  assert.equal(last.date, '2026-11-18'); assert.equal(last.home, false); assert.equal(last.win, false);
  assert.equal(last.homeName, 'הפועל אזור חממי'); assert.equal(last.awayName, 'הפועל יפו צעירים');
  assert.equal(last.homePts, 61); assert.equal(last.awayPts, 53); assert(last.game);
});


test('postponed round 4 keeps its official round and does not renumber round 6', () => {
  const items = usPlayedList(games, league, fixtures);
  assert.equal(items.find(i=>i.date==='2026-12-21').round, 4);
  assert.equal(items.find(i=>i.date==='2026-12-16').round, 6);
});

test('official league ranks and points match the complete IBBA snapshot, including tie order', () => {
  const ids = [718096,596646,881019,746415,171321,170124,1500181,990859,1218983,1500158];
  const points = [13,11,10,10,8,7,7,7,7,7];
  const base = leagueTable({ ...league, standings: undefined });
  const snapshot = { ...league, standings: ids.map((id, i) => {
    const { w, l } = base.find(r => r.id === id);
    return { id, rank: i + 1, pts: points[i], w, l };
  }).reverse() };
  const table = leagueTable(snapshot);
  assert.deepEqual(table.map(r => r.id), ids);
  assert.deepEqual(table.map(r => r.officialRank), ids.map((_, i) => i + 1));
  assert.deepEqual(table.map(r => r.leaguePoints), points);
  for (const { officialRank, leaguePoints, ...row } of table) assert.deepEqual(row, base.find(r => r.id === row.id));
  for (const bad of [snapshot.standings.slice(1), snapshot.standings.map((r, i) => i === 0 ? { ...r, w: r.w + 1 } : r), snapshot.standings.map(r => ({ ...r, rank: 1 }))]) {
    assert.deepEqual(leagueTable({ ...league, standings: bad }), base);
  }
});

test('quarter splits come from Swish only when the periods add up to the official score', async () => {
  const { readFile } = await import('node:fs/promises');
  const [league, swish] = await Promise.all(['league', 'swish'].map(async p => JSON.parse(await readFile(new URL(`../${p}.json`, import.meta.url)))));
  const find = (d, h, a) => league.games.find(g => g.d === d && g.h === h && g.a === a);
  assert.deepEqual(swishQuarters(swish, find('2026-12-27', 170124, 881019)), { h: [11, 15, 18, 10, 9], a: [20, 6, 20, 8, 10], ot: true });
  assert.deepEqual(swishQuarters(swish, find('2026-12-30', 1500181, 1500158)), { h: [19, 20, 26, 16], a: [22, 10, 17, 15], ot: false });
  assert.equal(swishQuarters(swish, find('2026-10-28', 596646, 1500181)), null, 'no split captured for this game');
  const plain = find('2026-12-30', 1500181, 1500158);
  assert.equal(swishQuarters(swish, { ...plain, hs: plain.hs + 1 }), null, 'a split that contradicts the official score is dropped');
  assert.equal(swishQuarters(swish, { d: plain.d, h: plain.h, a: plain.a }), null, 'a game without an official score has no split');
});
