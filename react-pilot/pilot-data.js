export const US = 'הפועל יפו צעירים';
export const QUARTERS = ['כל המשחק', 'רבע 1', 'רבע 2', 'רבע 3', 'רבע 4'];
export const TABS = [['overview', 'סקירה'], ['players', 'שחקנים'], ['flow', 'מהלך'], ['court', 'מגרש']];
export const round1 = value => Math.round(value * 10) / 10;
export const average = (items, get) => items.length ? items.reduce((sum, item) => sum + get(item), 0) / items.length : 0;
export const quarterPoints = (team, quarter) => team.end[quarter - 1] - (quarter > 1 ? team.end[quarter - 2] : 0);
export function stats(events, quarter = 0) {
  const selected = events.filter(event => !quarter || event.q === quarter);
  const count = points => selected.filter(event => event.pts === points).length;
  return { pts: selected.reduce((sum, event) => sum + event.pts, 0), t3: count(3), t2: count(2), ft: count(1) };
}
// IDs depend on immutable game identity, never its array position.
export function gameId(game) {
  if (game.id) { if (!/^[a-zA-Z0-9_-]+$/.test(game.id)) throw new Error('Invalid stable game ID'); return game.id; }
  const date = game.d.split('/').reverse().join('-');
  const identity = game.t.map(team => team.n).join('|');
  let hash = 2166136261;
  for (const char of identity) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  return `${date}-${hash.toString(16).padStart(8, '0')}`;
}
export function playerFoulState(player) {
  if (player.gp === 0 && !player.f?.length) return { kind: 'dnp', count: null };
  if (!Array.isArray(player.f)) return { kind: 'unknown', count: null };
  return { kind: 'recorded', count: player.f.length };
}
export function prepareGames(source) {
  const ids = new Set();
  return source.map(raw => {
    const id = gameId(raw);
    if (ids.has(id)) throw new Error('Duplicate game identity');
    ids.add(id);
    const t = raw.t.map(team => {
      let previous = 0;
      const ev = team.m.split(',').map(item => {
        const [s, p] = item.split(':').map(Number);
        const event = { s, p, pts: s - previous, q: team.end.findIndex(end => s <= end) + 1 };
        previous = s;
        return event;
      });
      const us = team.n === US;
      const pl = team.pl.map(([n, nm, gp, f]) => ({ n, nm, gp, f: Array.isArray(f) ? [...f] : null, ev: ev.filter(event => event.p === n) }));
      return { ...team, us, ev, pl, col: us ? 'var(--usT)' : 'var(--themT)', hex: us ? 'var(--us)' : 'var(--them)', pts: team.end[3], t3: ev.filter(e => e.pts === 3).length, ft: ev.filter(e => e.pts === 1).length, fl: pl.reduce((sum, p) => sum + (p.f?.length ?? 0), 0) };
    });
    return { ...raw, id, t, us: t.find(team => team.us), opponent: t.find(team => !team.us) };
  });
}
export function seasonPlayers(games, key = 'pts') {
  const map = new Map();
  for (const game of games) for (const player of game.us.pl) {
    const row = map.get(player.nm) || { nm: player.nm, gp: 0, pts: 0, t2: 0, t3: 0, ft: 0, f: 0 };
    const s = stats(player.ev);
    row.gp += player.gp; row.pts += s.pts; row.t2 += s.t2; row.t3 += s.t3; row.ft += s.ft; if (row.f !== null) {
      if (player.f === null && player.gp !== 0) row.f = null;
      else row.f += player.f?.length ?? 0;
    }
    map.set(player.nm, row);
  }
  return [...map.values()].map(p => ({ ...p, avg: p.gp ? p.pts / p.gp : null })).sort((a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity) || b.pts - a.pts || a.nm.localeCompare(b.nm, 'he'));
}
export function parseQuarter(search) {
  const value = new URLSearchParams(search).get('q');
  return /^[1-4]$/.test(value || '') ? Number(value) : 0;
}
export const quarterSearch = q => q ? `?q=${q}` : '';
export function bestPlayer(game, quarter) {
  return game.t.flatMap(team => team.pl.map(player => ({ team, player, s: stats(player.ev, quarter) }))).reduce((best, p) => !best || p.s.pts > best.s.pts ? p : best, null);
}
export function minuteAt(event, team) {
  const start = event.q > 1 ? team.end[event.q - 2] : 0;
  return (event.q - 1) * 10 + (event.s - start) / (team.end[event.q - 1] - start) * 10;
}
export const scoreAt = (team, minute) => team.ev.reduce((score, event) => minuteAt(event, team) <= minute + 1e-9 ? event.s : score, 0);
// Emits only logical transitions. No tracker is loaded in this review-only pilot.
export function createNavigationTracker(track) {
  let previous = null;
  return ({ game, tab }) => {
    const gameKey = game?.id || '';
    const view = `${gameKey || 'season'}|${tab}`;
    if (previous?.view === view) return;
    const data = { scope: game ? 'game' : 'season', tab };
    if (game) {
      data.game = game.t.map(t => t.n).join(' מול '); data.date = game.d;
      if (previous?.gameKey !== gameKey) track('game_open', { game: data.game, date: data.date });
    }
    track('tab_view', data);
    previous = { view, gameKey };
  };
}

export const gameURL = (game, tab = 'overview', q = 0) => `/games/${game.id}/${tab}${quarterSearch(q)}`;

// League data (league.json, IBBA results). Names differ slightly between the league and fixtures.json, so match on a normalized name.
export const US_ID = 1500181;
export const normTeam = name => String(name).replace(/["״'׳”“]/g, '').replace(/[\/\-–]/g, ' ').replace(/שוהם/g, 'שהם').replace(/\s+/g, ' ').trim();
// Current streak from a chronological form list of 'W'/'L': how many consecutive games of the last result.
export function streakOf(form) {
  if (!Array.isArray(form) || !form.length) return null;
  const win = form[form.length - 1] === 'W';
  let n = 0;
  for (let i = form.length - 1; i >= 0 && (form[i] === 'W') === win; i -= 1) n += 1;
  return { win, n };
}
export function leagueTable(league) {
  if (!league?.teams || !league?.games) return [];
  const rows = new Map(league.teams.map(t => [t.id, { id: t.id, name: t.name, us: t.id === US_ID, w: 0, l: 0, hw: 0, hl: 0, aw: 0, al: 0, pf: 0, pa: 0, form: [], tech: 0, pfn: 0, pan: 0, agp: 0 }]));
  // Form, streaks and last-10 are only meaningful in the order the games were played.
  const ordered = [...league.games].sort((a, b) => `${a.d}T${a.t ?? ''}`.localeCompare(`${b.d}T${b.t ?? ''}`));
  for (const g of ordered) {
    if (g.hs === undefined || g.as === undefined) continue;
    for (const [id, f, a, home] of [[g.h, g.hs, g.as, true], [g.a, g.as, g.hs, false]]) {
      const row = rows.get(id); if (!row) continue;
      const win = f > a; row[win ? 'w' : 'l']++; row.pf += f; row.pa += a; row.form.push(win ? 'W' : 'L'); if (g.tech) row.tech++; else { row.pfn += f; row.pan += a; row.agp++; }
      if (home) { if (win) row.hw++; else row.hl++; } else if (win) row.aw++; else row.al++;
    }
  }
  const totals = [...rows.values()].map(r => {
    const gp = r.w + r.l, last10 = r.form.slice(-10);
    return { ...r, gp, pct: gp ? r.w / gp : 0, ppg: r.agp ? r.pfn / r.agp : 0, papg: r.agp ? r.pan / r.agp : 0, diff: r.pf - r.pa,
      // Average margin per game, on the same games as the averages: technical results excluded.
      diffPg: r.agp ? (r.pfn - r.pan) / r.agp : 0,
      l10: { w: last10.filter(x => x === 'W').length, l: last10.filter(x => x === 'L').length, n: last10.length }, streak: streakOf(r.form) };
  });
  // Gap in league points behind the leader. Null when the official points are not available.
  const withGap = list => {
    const points = list.map(r => r.leaguePoints).filter(Number.isFinite);
    const lead = points.length === list.length && points.length ? Math.max(...points) : null;
    return list.map(r => ({ ...r, gb: lead == null || !Number.isFinite(r.leaguePoints) ? null : lead - r.leaguePoints }));
  };
  const official = Array.isArray(league.standings) ? [...league.standings].sort((a, b) => a.rank - b.rank) : [];
  const unique = new Set(official.map(r => r.id));
  const valid = official.length === totals.length && unique.size === totals.length && official.every((r, i) => {
    const record = rows.get(r.id);
    return r.rank === i + 1 && Number.isInteger(r.pts) && r.pts >= 0 && record?.w === r.w && record?.l === r.l;
  });
  if (valid) {
    const totalsById = new Map(totals.map(row => [row.id, row]));
    return withGap(official.map(r => ({ ...totalsById.get(r.id), officialRank: r.rank, leaguePoints: r.pts })));
  }
  // An incomplete or mismatched snapshot is not an official table. Preserve records, but not guessed rankings.
  return withGap(totals.sort((a, b) => a.name.localeCompare(b.name, 'he')));
}
export const teamByName = (table, name) => table.find(r => normTeam(r.name) === normTeam(name));
// Tone of a record: green with more wins, red with more losses, neutral when level or no games yet.
export const balanceTone = row => !row || !row.gp || row.w === row.l ? 'even' : row.w > row.l ? 'pos' : 'neg';
export const usTechLosses = league => (league?.games || []).filter(g => g.tech && (g.h === US_ID || g.a === US_ID)).map(g => ({ ...g, win: (g.h === US_ID ? g.hs > g.as : g.as > g.hs) }));

// All played league games of one team, newest first, from that team's point of view.
export function teamGames(league, id) {
  return (league?.games || []).filter(g => g.hs !== undefined && g.as !== undefined && (g.h === id || g.a === id)).map(g => {
    const home = g.h === id, f = home ? g.hs : g.as, a = home ? g.as : g.hs;
    return { d: g.d, t: g.t, hid: g.h, aid: g.a, home, oppId: home ? g.a : g.h, f, a, win: f > a, tech: !!g.tech, scoreSrc: g.scoreSrc };
  }).sort((x, y) => `${y.d}T${y.t}`.localeCompare(`${x.d}T${x.t}`));
}

// Per-game team stats from the Swish app (swish.json): [ft made, 2-pointers, 3-pointers, fouls] for home and away.
const statObj = ([ft, p2, p3, fouls]) => ({ ft, p2, p3, fouls });
export function swishStats(swish, g) {
  const s = swish?.games?.[`${g.d}|${g.h}|${g.a}`];
  const valid = values => Array.isArray(values) && values.length === 4 && values.every(v => Number.isInteger(v) && v >= 0);
  return valid(s?.h) && valid(s?.a) ? { h: statObj(s.h), a: statObj(s.a) } : null;
}
// Period-by-period points from the Swish app, for the games where that split was captured.
// The fifth period is overtime. A split that does not add up to the official score is not shown.
export function swishQuarters(swish, g) {
  const q = swish?.games?.[`${g.d}|${g.h}|${g.a}`]?.q;
  if (!q || !Number.isInteger(g.hs) || !Number.isInteger(g.as)) return null;
  if (!Array.isArray(q.h) || !Array.isArray(q.a) || q.h.length !== q.a.length) return null;
  const addsUp = (periods, total) => (periods.length === 4 || periods.length === 5) && periods.every(n => Number.isInteger(n) && n >= 0) && periods.reduce((sum, n) => sum + n, 0) === total;
  return addsUp(q.h, g.hs) && addsUp(q.a, g.as) ? { h: [...q.h], a: [...q.a], ot: q.h.length === 5 } : null;
}
// When IBBA hasn't posted a final yet, use a reconciled scoresheet for played-game views only.
// The official table is always built from the untouched IBBA snapshot.
export function withScoresheetResults(league, swish) {
  if (!league?.games || !swish?.games) return league;
  const points = s => s.ft + s.p2 * 2 + s.p3 * 3;
  const valid = (q, total) => Array.isArray(q) && q.length === 4 && q.every(n => Number.isInteger(n) && n >= 0) && q.reduce((sum, n) => sum + n, 0) === total;
  return { ...league, games: league.games.map(g => {
    if (g.tech || g.hs !== undefined || g.as !== undefined) return g;
    const source = swish.games[`${g.d}|${g.h}|${g.a}`];
    if (source?.src !== 'scoresheet') return g;
    const s = swishStats(swish, g);
    if (!s) return g;
    const hs = points(s.h), as = points(s.a);
    if (hs === as || !valid(source.q?.h, hs) || !valid(source.q?.a, as)) return g;
    return { ...g, hs, as, scoreSrc: 'scoresheet' };
  }) };
}
// Official on-court scores and detailed team stats have independent coverage.
export function teamProfile(league, swish, id) {
  const scores = [], details = [];
  for (const g of league?.games || []) {
    if (g.tech || !Number.isFinite(g.hs) || !Number.isFinite(g.as) || (g.h !== id && g.a !== id)) continue;
    const home = g.h === id;
    scores.push({ pts: home ? g.hs : g.as, ptsA: home ? g.as : g.hs });
    const s = swishStats(swish, g);
    if (s) details.push({ f: home ? s.h : s.a, o: home ? s.a : s.h });
  }
  if (!scores.length) return null;
  const avg = (rows, pick) => rows.length ? rows.reduce((n, r) => n + pick(r), 0) / rows.length : null;
  return { n: details.length, scoreN: scores.length,
    pts: avg(scores, r => r.pts), ptsA: avg(scores, r => r.ptsA),
    p3: avg(details, r => r.f.p3), p2: avg(details, r => r.f.p2), ft: avg(details, r => r.f.ft), fouls: avg(details, r => r.f.fouls),
    p3A: avg(details, r => r.o.p3), p2A: avg(details, r => r.o.p2), ftA: avg(details, r => r.o.ft) };
}
// key, label, true when a higher number is worse for the team.
export const PREP_METRICS = [['ptsA', 'נקודות שספגו', true], ['p2A', 'סלי 2 שספגו', true], ['p3A', 'שלשות שספגו', true], ['ftA', 'עונשין שספגו', true], ['fouls', 'עבירות', true], ['pts', 'נקודות שקלעו', false], ['p2', 'סלי 2 שקלעו', false], ['p3', 'שלשות שקלעו', false], ['ft', 'עונשין שקלעו', false]];
const profileSample = key => key === 'pts' || key === 'ptsA' ? 'scoreN' : 'n';
const leagueTeamProfiles = (league, swish) => (league?.teams || []).map(t => teamProfile(league, swish, t.id)).filter(Boolean);
function weightedMean(profiles, key) {
  const size = profileSample(key);
  const available = profiles.filter(p => p[size] > 0 && Number.isFinite(p[key]));
  const observations = available.reduce((n, p) => n + p[size], 0);
  return observations ? available.reduce((n, p) => n + p[key] * p[size], 0) / observations : null;
}
export function teamLeagueBenchmark(league, swish, id) {
  const profiles = leagueTeamProfiles(league, swish);
  const teams = new Set((league?.teams || []).map(t => t.id));
  const finals = (league?.games || []).filter(g => !g.tech && Number.isFinite(g.hs) && Number.isFinite(g.as) && teams.has(g.h) && teams.has(g.a));
  const baseline = Object.fromEntries(PREP_METRICS.map(([key]) => [key, weightedMean(profiles, key)]));
  return {
    team: teamProfile(league, swish, id), baseline,
    scoreGames: finals.length, detailGames: finals.filter(g => swishStats(swish, g)).length,
  };
}
// Weak and strong points: biggest gaps from the same game-weighted league average.
export function prepInsights(league, swish, id) {
  const profiles = leagueTeamProfiles(league, swish);
  const mine = teamProfile(league, swish, id);
  if (!mine || profiles.length < 3) return { weak: [], strong: [] };
  const rows = PREP_METRICS.map(([key, label, highBad]) => {
    const size = profileSample(key);
    if (mine[size] === 0 || profiles.filter(p => p[size] > 0).length < 3) return null;
    const mean = weightedMean(profiles, key);
    if (!mean) return null;
    const gap = (mine[key] - mean) / mean * (highBad ? 1 : -1);
    return { key, label, value: mine[key], mean, gap, pct: Math.round(Math.abs(gap) * 100) };
  }).filter(Boolean).sort((a, b) => b.gap - a.gap);
  return { weak: rows.filter(r => r.gap > 0.05).slice(0, 3), strong: rows.filter(r => r.gap < -0.05).slice(-3).reverse() };
}
export function nextFixture(fixtures, nowText) {
  return [...(fixtures || [])].sort((a, b) => `${a.d}T${a.t}`.localeCompare(`${b.d}T${b.t}`)).find(f => `${f.d}T${f.t}` >= nowText) || null;
}

// All our played games (scoresheet games + technical results) in chronological order.
// Prefer round from the match or scheduled fixture rather than order played after a postponement.
// Home/away and the technical result come from league.json (IBBA data), matched by date.
export function usPlayedList(games, league, fixtures = []) {
  const toISO = d => d.split('/').reverse().join('-');
  const nameOf = id => league?.teams?.find(t => t.id === id)?.name;
  const items = [];
  for (const g of games) {
    const iso = toISO(g.d);
    const lg = (league?.games || []).find(x => x.d === iso && (x.h === US_ID || x.a === US_ID));
    const home = lg ? lg.h === US_ID : g.t[0].us;
    items.push({ key: g.id, date: iso, game: g, tech: false, home, win: g.us.pts > g.opponent.pts, usPts: g.us.pts, oppPts: g.opponent.pts, oppName: g.opponent.n, homeName: home ? US : g.opponent.n, awayName: home ? g.opponent.n : US, homePts: home ? g.us.pts : g.opponent.pts, awayPts: home ? g.opponent.pts : g.us.pts });
  }
  for (const t of usTechLosses(league)) {
    const home = t.h === US_ID;
    items.push({ key: `tech-${t.d}`, date: t.d, game: null, tech: true, home, win: t.win, usPts: home ? t.hs : t.as, oppPts: home ? t.as : t.hs, oppName: nameOf(home ? t.a : t.h), homeName: nameOf(t.h), awayName: nameOf(t.a), homePts: t.hs, awayPts: t.as });
  }
  items.sort((a, b) => a.date.localeCompare(b.date));
  items.forEach((item, i) => {
    const fixture = fixtures.find(f => f.d === item.date && f.h === item.home && normTeam(f.o) === normTeam(item.oppName));
    item.round = item.game?.r ?? fixture?.r ?? i + 1;
  });
  return items;
}

// ---------------------------------------------------------------------------
// League-wide ratings (our own metric, not an IBBA figure).
// Power rating: a simple SRS - each team's average margin, adjusted for the
// strength of its opponents and for home court, solved iteratively until the
// ratings are consistent with each other. Technical results are left out.
// Remaining SOS, ESPN-style: take a league-average reference team, work out the
// expected margin of each game still on the slate (opponent rating plus the
// venue swing), turn each margin into a win probability, and average those.
// A lower expected win% means a harder slate. Rank 1 is the hardest slate.
// Abramowitz-Stegun approximation of the error function, good to ~1e-7.
function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function powerRatings(league) {
  const teams = league?.teams || [];
  const played = (league?.games || []).filter(g => !g.tech && Number.isFinite(g.hs) && Number.isFinite(g.as));
  const future = (league?.games || []).filter(g => !Number.isFinite(g.hs) || !Number.isFinite(g.as));
  const rating = new Map(teams.map(t => [t.id, 0]));
  if (!teams.length) return { hca: 0, rating, sos: new Map(), sosRank: new Map(), played: 0, remaining: 0 };
  // Home court advantage measured from this season's own results, shrunk toward a
  // league-typical 3 points and capped, so a handful of lopsided home wins early in
  // the season cannot turn into a 15-point advantage and distort the ratings.
  const rawHca = played.length ? played.reduce((sum, g) => sum + g.hs - g.as, 0) / played.length : 3;
  const PRIOR_HCA = 3, PRIOR_GAMES = 10;
  const hca = Math.max(0, Math.min(6, (rawHca * played.length + PRIOR_HCA * PRIOR_GAMES) / (played.length + PRIOR_GAMES)));
  for (let pass = 0; pass < 40; pass += 1) {
    const next = new Map();
    for (const team of teams) {
      const mine = played.filter(g => g.h === team.id || g.a === team.id);
      if (!mine.length) { next.set(team.id, 0); continue; }
      const total = mine.reduce((sum, g) => {
        const home = g.h === team.id;
        const f = home ? g.hs : g.as, a = home ? g.as : g.hs;
        return sum + (f - a) - (home ? hca : -hca) + (rating.get(home ? g.a : g.h) || 0);
      }, 0);
      next.set(team.id, total / mine.length);
    }
    const mean = [...next.values()].reduce((sum, v) => sum + v, 0) / next.size;
    for (const [id, value] of next) rating.set(id, value - mean);
  }
  // Spread of the actual margins around what the ratings predict: the scale
  // that turns an expected margin into a win probability.
  const residuals = played.map(g => (g.hs - g.as) - ((rating.get(g.h) || 0) - (rating.get(g.a) || 0) + hca));
  // Floored: with a handful of games the residuals collapse and every win
  // probability would saturate at 0 or 1. 8 points is a conservative spread.
  const sd = Math.max(8, Math.sqrt(residuals.reduce((sum, r) => sum + r * r, 0) / Math.max(1, residuals.length)) || 11);
  const sos = new Map(), sosMargin = new Map(), sosLeft = new Map();
  for (const team of teams) {
    const left = future.filter(g => g.h === team.id || g.a === team.id);
    sosLeft.set(team.id, left.length);
    if (!left.length) { sos.set(team.id, null); sosMargin.set(team.id, null); continue; }
    let winP = 0, margin = 0;
    for (const g of left) {
      const home = g.h === team.id;
      const opp = rating.get(home ? g.a : g.h) || 0;
      const m = -opp + (home ? hca : -hca);
      margin += m;
      winP += 0.5 * (1 + erf(m / (sd * Math.SQRT2)));
    }
    sos.set(team.id, winP / left.length);
    sosMargin.set(team.id, margin / left.length);
  }
  // Hardest slate first: the lowest expected win% takes rank 1.
  const ranked = teams.filter(t => sos.get(t.id) != null).sort((a, b) => sos.get(a.id) - sos.get(b.id));
  return { hca, sd, rating, sos, sosMargin, sosLeft, sosRank: new Map(ranked.map((t, i) => [t.id, i + 1])), played: played.length, remaining: future.length };
}

// Points scored and conceded per quarter for one team, from the games with a
// captured split. Overtime is kept apart so it never inflates a regulation quarter.
export function teamQuarterProfile(league, swish, id) {
  const played = (league?.games || []).filter(g => !g.tech && Number.isFinite(g.hs) && Number.isFinite(g.as) && (g.h === id || g.a === id));
  const pf = [0, 0, 0, 0], pa = [0, 0, 0, 0];
  let n = 0, ot = 0, otf = 0, ota = 0;
  for (const g of played) {
    const split = swishQuarters(swish, g);
    if (!split) continue;
    const home = g.h === id;
    const mine = home ? split.h : split.a, theirs = home ? split.a : split.h;
    n += 1;
    for (let i = 0; i < 4; i += 1) { pf[i] += mine[i]; pa[i] += theirs[i]; }
    if (split.ot) { ot += 1; otf += mine[4]; ota += theirs[4]; }
  }
  return { n, played: played.length, pf, pa, ot, otf, ota };
}

// Scoresheet dates are d/m/yyyy, so they sort numerically, not as strings.
const dkey = d => { const [day, m, y] = d.split('/').map(Number); return y * 10000 + m * 100 + day; };

// One player across the scoresheet games: season totals, the team's estimated
// free-throw attempts, and the game-by-game log behind the detail screen.
export function playerDetail(games, name) {
  const log = [];
  let jersey = null, gp = 0, pts = 0, t2 = 0, t3 = 0, ft = 0, fouls = 0, foulsKnown = true, attempts = 0, attemptGames = 0;
  for (const g of games) {
    const player = g.us.pl.find(p => p.nm === name);
    if (!player) continue;
    const s = stats(player.ev);
    if (jersey == null && Number.isInteger(player.n)) jersey = player.n;
    log.push({ date: g.d, gameId: g.id, opp: g.opponent.n, usPts: g.us.pts, oppPts: g.opponent.pts, win: g.us.pts > g.opponent.pts, gp: player.gp, pts: s.pts, t2: s.t2, t3: s.t3, ft: s.ft, fouls: player.f ? player.f.length : null });
    if (!player.gp) continue;
    gp += player.gp; pts += s.pts; t2 += s.t2; t3 += s.t3; ft += s.ft;
    if (player.f) fouls += player.f.length; else foulsKnown = false;
    // fta is [our attempts, opponent attempts] for the games where it was reconstructed from the sheet.
    if (Array.isArray(g.fta) && Number.isFinite(g.fta[0])) { attempts += g.fta[0]; attemptGames += 1; }
  }
  return { nm: name, jersey, gp, pts, t2, t3, ft, fouls: foulsKnown ? fouls : null, attempts: attemptGames ? attempts : null, attemptGames, log: log.sort((a, b) => dkey(b.date) - dkey(a.date)) };
}
export const playerId = name => encodeURIComponent(name);
