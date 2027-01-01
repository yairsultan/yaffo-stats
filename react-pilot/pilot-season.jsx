import React from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { stats, US, US_ID, average, round1, seasonPlayers, gameURL, teamByName, usTechLosses, usPlayedList, teamGames, leagueTable, swishStats, swishQuarters, teamLeagueBenchmark, powerRatings, teamQuarterProfile, playerId } from './pilot-data.js';
import { useData, NotFound, ScreenLink, Comparison, Balance, Form, Avatar } from './pilot-ui.jsx';
function SeasonHeader({ title, extra, hideRec = false, stats }) {
  const { games, league, table } = useData();
  const tech = usTechLosses(league);
  const official = table.find(row => row.id === US_ID);
  const pending = teamGames(league, US_ID).filter(g => g.scoreSrc === 'scoresheet');
  const total = official ? official.gp + pending.length : games.length + tech.length;
  const wins = official ? official.w + pending.filter(g => g.win).length : games.filter(g => g.us.pts > g.opponent.pts).length + tech.filter(g => g.win).length;
  // Three boxes per screen, chosen for that screen: the same three everywhere said nothing.
  const boxes = stats || [
    { v: total, l: official && !pending.length ? 'תוצאות רשמיות' : pending.length ? 'משחקים · כולל טופס' : 'משחקים' },
    { v: `${wins}–${total - wins}`, l: 'ניצחונות–הפסדים', ltr: true, aria: `${wins} ניצחונות, ${total - wins} הפסדים` },
    { v: round1(average(games, g => g.us.pts - g.opponent.pts)), l: 'הפרש ממוצע', ltr: true },
  ];
  return <header className="hero"><div className="top">ליגה ב׳ · עונת 2026/27</div><h1 id="screen-heading" tabIndex={-1}>{title}</h1>{hideRec ? null : <div className="rec">{boxes.map((b, i) => <div key={i}><b dir={b.ltr ? 'ltr' : undefined} aria-label={b.aria}>{b.v}</b><span>{b.l}</span></div>)}</div>}{extra}</header>;
}
const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const dateOf = f => new Date(`${f.d}T12:00:00Z`);
function nowText() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
function orderedFixtures(fixtures) {
  const now = nowText();
  const ordered = [...fixtures].sort((a, b) => `${a.d}T${a.t}`.localeCompare(`${b.d}T${b.t}`));
  const upcoming = ordered.filter(f => `${f.d}T${f.t}` >= now);
  return { ordered, upcoming, next: upcoming[0], now };
}
function Waze({ fixture, small = false }) { return fixture.a ? <a className={small ? 'wic' : 'wbtn'} href={`https://waze.com/ul?q=${encodeURIComponent(fixture.a)}&navigate=yes`} target="_blank" rel="noreferrer" aria-label={`ניווט ב־Waze אל ${fixture.v}`}>{small ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2 4.5 21l7.5-4.2 7.5 4.2z" transform="rotate(30 12 12)" /></svg> : <>🧭 ניווט ב־Waze</>}</a> : <span className="wic off" aria-hidden="true" />; }
// One fixture row. A future opponent with league data links to that club's season screen; past fixtures stay plain.
function FixtureRow({ fixture: f, next, now, table }) {
  const date = dateOf(f), row = teamByName(table, f.o);
  const future = `${f.d}T${f.t}` >= now;
  return <div className={`fxr${f === next ? ' next' : ''}`}><div className="fd"><b>{date.getUTCDate()}/{date.getUTCMonth() + 1}</b><span>{dayNames[date.getUTCDay()]}</span></div><div className="fm-main">{future && row ? <ScreenLink className="fn fnl" to={`/league/${row.id}`} aria-label={`${f.o} · כל משחקי הקבוצה העונה`}><span className="fn-t">{f.o}</span><svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="m14 6-6 6 6 6" /></svg></ScreenLink> : <div className="fn">{f.o}</div>}<div className="fs"><span className={`pill ha${f.h ? '' : ' away'}`}>{f.h ? 'בית' : 'חוץ'}</span><span className="ft2">{f.t}<span className="fv"> · {f.v}</span></span></div></div><div className="fb">{row ? <Balance row={row} /> : null}</div><Waze fixture={f} small /></div>;
}
const soonOf = d => { const days = Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${nowText().slice(0, 10)}T00:00:00Z`)) / 864e5); return days <= 0 ? 'היום' : days === 1 ? 'מחר' : `בעוד ${days} ימים`; };
const dm = iso => { const [, m, d] = iso.split('-'); return `${Number(d)}.${Number(m)}`; };
const rowChevron = <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="m14 6-6 6 6 6" /></svg>;
// Past results in timeline order: oldest at the top, most recent next to the last-game card, revealed by scrolling up above it. The W/L badge matches the league screen's team game history. A technical result has no scoresheet, so it stays a plain row like everywhere else in the app.
function PastRow({ item }) {
  const body = <><div className={`bdg ${item.win ? 'W' : 'L'}`} dir="ltr" aria-label={item.win ? 'ניצחון' : 'הפסד'}>{item.win ? 'W' : 'L'}</div><div className="gbody"><div className="gopp">{item.oppName}</div><div className="ginfo">מחזור {item.round} · {dm(item.date)} · {item.home ? 'בית' : 'חוץ'}{item.tech ? ' · טכני' : null}</div></div><div className={`gsc ${item.win ? 'gw' : 'gl'}`} dir="ltr">{item.usPts}:{item.oppPts}</div>{rowChevron}</>;
  if (!item.game) return <div className="grow past tech">{body}</div>;
  return <ScreenLink className="grow past link" to={gameURL(item.game)} aria-label={`${item.oppName} · נתוני המשחק המלאים`}>{body}</ScreenLink>;
}
// The featured last result: home team on the right with the score between the names, exactly as played.
function LastGame({ item }) {
  return <section className="glast" id="games-anchor" aria-label="המשחק האחרון"><div className="gtop"><span className="gkick">המשחק האחרון</span><span className="gtags flat"><span className={`gres ${item.win ? 'gw' : 'gl'}`}>{item.win ? 'ניצחון' : 'הפסד'}</span>{item.tech ? <span className="gres T">טכני</span> : null}</span></div><div className="gscore"><div className="gte hm">{item.homeName}</div><div className="gnum" dir="ltr">{item.awayPts}<span className="sep">:</span>{item.homePts}</div><div className="gte aw">{item.awayName}</div></div><div className="gsub">{dm(item.date)} · {item.home ? 'בית' : 'חוץ'} · מחזור {item.round}</div>{item.game ? <ScreenLink className="gstats" to={gameURL(item.game)}><span className="arr" aria-hidden="true">‹</span> לנתוני המשחק המלאים</ScreenLink> : null}</section>;
}
function NextHero({ fixture: f, table }) {
  const nd = dateOf(f), row = teamByName(table, f.o);
  return <section className="gnext" aria-label="המשחק הבא"><div className="gtop"><span className="gkick">המשחק הבא</span><span className="gsoon">{soonOf(f.d)}</span></div><h2 className="gwho">{f.o} <span className="gha">{f.h ? 'בית' : 'חוץ'}</span></h2><div className="gmeta">יום {dayNames[nd.getUTCDay()]}, {nd.getUTCDate()}.{nd.getUTCMonth() + 1} · {f.t}</div><div className="gvenue">{f.v}</div><div className="gacts">{row ? <ScreenLink className="gprep" to="/prep">הכנה למשחק</ScreenLink> : null}<Waze fixture={f} /></div></section>;
}
// One upcoming fixture row, linking to that opponent's club screen (same as the schedule screen).
function FutureRow({ fixture: f, table }) {
  const date = dateOf(f), row = teamByName(table, f.o);
  const body = <><div className="gdate"><span>{date.getUTCDate()}.{date.getUTCMonth() + 1}</span><b>{dayNames[date.getUTCDay()]}</b></div><div className="gbody"><div className="gopp">{f.o}</div><div className="ginfo">מחזור {f.r} · {f.h ? 'בית' : 'חוץ'}</div></div>{rowChevron}</>;
  if (!row) return <div className="grow future">{body}</div>;
  return <ScreenLink className="grow future link" to={`/league/${row.id}`} aria-label={`${f.o} · כל משחקי הקבוצה העונה`}>{body}</ScreenLink>;
}
export function Schedule() {
  const { fixtures, table } = useData();
  const hero = <header className="hero"><div className="top">ליגה ב׳ · עונת 2026/27</div><h1 id="screen-heading" tabIndex={-1}>כל המשחקים</h1></header>;
  if (!fixtures.length) return <>{hero}<main className="card"><p className="empty">לוח המשחקים אינו זמין כרגע.</p></main></>;
  const { ordered, next, now } = orderedFixtures(fixtures);
  return <>{hero}<main><section className="card fx schedule"><h2>משחקים קרובים</h2>{ordered.map(f => <FixtureRow key={`${f.d}-${f.o}`} fixture={f} next={next} now={now} table={table} />)}</section><PlayedList /></main></>;
}
function usPlayed(games, league) {
  const toISO = d => d.split('/').reverse().join('-');
  const chronological = [...games].sort((a, b) => toISO(a.d).localeCompare(toISO(b.d)));
  const tech = usTechLosses(league);
  const items = [...chronological.map(g => ({ key: g.id, date: toISO(g.d), game: g })), ...tech.map(g => ({ key: `tech-${g.d}`, date: g.d, tech: g }))].sort((a, b) => b.date.localeCompare(a.date));
  return { chronological, items };
}
function PlayedList() {
  const { games, league } = useData();
  const { items } = usPlayed(games, league);
  const nameOf = id => league.teams.find(t => t.id === id)?.name;
  if (!items.length) return null;
  return <section className="card"><h2>משחקים שהסתיימו</h2>{items.map(item => {
    if (item.tech) {
      const t = item.tech, [y, m, d] = t.d.split('-');
      return <div className="gm slim tech" key={item.key}><div className={`bdg ${t.win ? 'W' : 'L'}`} dir="ltr" aria-label={t.win ? 'ניצחון' : 'הפסד'}>{t.win ? 'W' : 'L'}</div><div><div className="t">{nameOf(t.h)} {t.hs} · {nameOf(t.a)} {t.as}</div><div className="s">{d}/{m}/{y}</div></div></div>;
    }
    const g = item.game, win = g.us.pts > g.opponent.pts;
    return <ScreenLink className="gm slim" key={g.id} to={gameURL(g)}><div className={`bdg ${win ? 'W' : 'L'}`} dir="ltr" aria-label={win ? 'ניצחון' : 'הפסד'}>{win ? 'W' : 'L'}</div><div><div className="t">{g.us.sh} {g.us.pts} · {g.opponent.sh} {g.opponent.pts}</div><div className="s">{g.d} · מול {g.opponent.n}</div></div><svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="m14 6-6 6 6 6" /></svg></ScreenLink>;
  })}</section>;
}
function MarginChart() {
  const { games, league } = useData();
  const { chronological } = usPlayed(games, league);
  const w = Math.max(games.length * 70, 280);
  return <section className="card"><h2>הפרש בכל משחק</h2><div className="sc"><svg viewBox={`0 0 ${w} 176`} width={w} style={{ direction: 'ltr' }} role="img" aria-label="הפרש בכל משחק בסדר כרונולוגי"><line x1="0" x2={w} y1="80" y2="80" stroke="var(--line)" />{chronological.map((g, i) => { const d = g.us.pts - g.opponent.pts, h = Math.min(Math.abs(d), 30) * 2.2; return <g key={g.id}><rect x={i * 70 + 18} y={d >= 0 ? 80 - h : 80} width="34" height={h} rx="4" fill={d >= 0 ? 'var(--win)' : 'var(--loss)'} /><text x={i * 70 + 35} y={d >= 0 ? 74 - h : 96 + h} fontSize="11" textAnchor="middle" fill="currentColor">{d > 0 ? '+' : ''}{d}</text><text x={i * 70 + 35} y="170" fontSize="10" textAnchor="middle" fill="var(--mut)">{g.d.slice(0, 5)}</text></g>; })}</svg></div></section>;
}
export function SeasonGames() {
  const [params] = useSearchParams();
  const { games, fixtures, league, table } = useData();
  if (params.get('schedule') === 'full') return <Navigate to="/schedule" replace />;
  const played = usPlayedList(games, league, fixtures);
  const last = played[played.length - 1];
  const { upcoming, next } = orderedFixtures(fixtures);
  const rest = next ? upcoming.filter(f => f !== next) : upcoming;
  return <><SeasonHeader title={US} /><main className="gwrap">{played.length ? <div className="gpast">{played.map(item => <PastRow key={item.key} item={item} />)}</div> : null}{last ? <LastGame item={last} /> : null}{next ? <NextHero fixture={next} table={table} /> : null}{rest.map(f => <FutureRow key={`${f.d}-${f.o}`} fixture={f} table={table} />)}{fixtures.length ? <ScreenLink className="grow future link gall" to="/schedule"><div className="gbody"><div className="gopp">כל המשחקים</div><div className="ginfo">לוח המשחקים המלא</div></div>{rowChevron}</ScreenLink> : null}</main></>;
}
export function SeasonPlayers() {
  const { games } = useData();
  const [search, setSearch] = useSearchParams();
  const key = ['gp','pts','t2','t3','ft','f'].includes(search.get('sort')) ? search.get('sort') : 'pts';
  const view = ['total','avg','bygame'].includes(search.get('view')) ? search.get('view') : 'total';
  const setKey = value => setSearch({ sort: value, view }, { replace: true });
  const setView = value => setSearch({ sort: key, view: value }, { replace: true });
  const columns = [['pts', 'נק׳'], ['t2', '2-סל'], ['t3', '3-סל'], ['ft', 'עונ׳'], ['f', 'עב׳'], ['gp', 'מש׳']];
  const all = seasonPlayers(games, key);
  const leader = k => all.reduce((best, p) => (p[k] ?? -Infinity) > (best[k] ?? -Infinity) ? p : best, all[0]);
  const leaders = [['pts', 'נקודות'], ['t3', 'שלשות'], ['ft', 'עונשין']].map(([k, label]) => ({ p: leader(k), k, label }));
  const leaderCards = <div className="ldr3">{leaders.map(({ p, k, label }) => p ? <div className="ldr" key={k}>
    <b>{k === 'pts' ? p.pts : k === 't3' ? p.t3 : p.ft}</b>
    <span>{label}</span>
    <em>{p.nm}</em>
  </div> : null)}</div>;
  // One number per game in the season, oldest first, for the little bar graph.
  const perGame = nm => games.map(g => {
    const pl = g.us.pl.find(x => x.nm === nm);
    return pl && pl.gp ? stats(pl.ev).pts : null;
  });
  const perGameStats = nm => {
    const runs = perGame(nm).filter(v => v != null);
    return { runs, high: runs.length ? Math.max(...runs) : null, max: runs.length ? Math.max(...runs, 1) : 1 };
  };
  const valueOf = (p, k) => {
    if (view !== 'avg') return p[k];
    if (k === 'gp') return p.gp;
    return p.gp ? p[k] / p.gp : null;
  };
  return <><SeasonHeader title="שחקנים" extra={leaderCards} hideRec />
    <div className="vtabs" role="group" aria-label="בחירת תצוגה">
      {[['total', 'סך הכול'], ['avg', 'למשחק'], ['bygame', 'לפי משחק']].map(([v, label]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>)}
    </div>
    <main className="card">{view === 'bygame' ? <div className="pg-legend" aria-hidden="true"><span>שחקן</span><span>נקודות בכל משחק</span><span>ממוצע</span><span>שיא</span></div> : null}{view === 'bygame'
      ? <div className="pg-list">{all.map(p => { const { runs, high, max } = perGameStats(p.nm); return <div className="pg-row" key={p.nm}>
          <ScreenLink className="plink" to={`/players/${playerId(p.nm)}`}><Avatar name={p.nm} /><span className="pnm">{p.nm}</span></ScreenLink>
          <span className="pgn-bars" dir="ltr" aria-label={runs.length ? `נקודות בכל משחק: ${runs.join(', ')}` : 'לא שיחק'}>{runs.map((v, i) => <i key={i} style={{ height: `${Math.max(2, Math.round(v / max * 20))}px` }} className={v === 0 ? 'zero' : ''} />)}</span>
          <span className="pgn-avg" dir="ltr">{p.avg == null ? '–' : round1(p.avg)}</span>
          <span className="pgn-high" dir="ltr">{high ?? '–'}</span>
        </div>; })}</div>
      : <div className="sc" role="region" aria-label="טבלת שחקנים"><table><thead><tr><th className="p" scope="col">שחקן</th>{columns.map(([k, label]) => <th key={k} scope="col" aria-sort={key === k ? 'descending' : undefined}><button onClick={() => setKey(k)}>{label}{key === k ? ' ▾' : ''}</button></th>)}</tr></thead><tbody>{all.map(p => <tr key={p.nm}><th className="p" scope="row"><ScreenLink className="plink" to={`/players/${playerId(p.nm)}`} aria-label={`${p.nm} · כל הנתונים של השחקן`}><Avatar name={p.nm} /><span className="pnm">{p.nm}</span></ScreenLink></th>{columns.map(([k]) => { const v = valueOf(p, k); return <td className={k === 'pts' ? 'bg' : ''} key={k}>{v == null ? '–' : round1(v)}</td>; })}</tr>)}</tbody></table></div>}
      <p className="note credit">תמונות השחקנים מהעמודים הרשמיים ב<a href="https://ibasketball.co.il/" target="_blank" rel="noreferrer">אתר איגוד הכדורסל</a>. שחקן בלי תמונה באתר האיגוד מוצג עם ראשי התיבות שלו.</p></main></>;
}
export function SeasonTeam() {
  const { games } = useData();
  const teamA = { col: 'var(--usT)', hex: 'var(--us)' }, teamB = { col: 'var(--themT)', hex: 'var(--cmp-them)' };
  const teamStats = [
    { v: round1(average(games, g => g.us.pts)), l: 'קלעה למשחק' },
    { v: round1(average(games, g => g.opponent.pts)), l: 'ספגה למשחק' },
    { v: signed(average(games, g => g.us.pts - g.opponent.pts)), l: 'הפרש ממוצע', ltr: true },
  ];
  return <><SeasonHeader title="נתוני הקבוצה" stats={teamStats} /><main className="card"><h2>ממוצע למשחק</h2><div className="team-labels"><b style={{ color: teamA.col }}>{US}</b><b style={{ color: teamB.col }}>יריבות</b></div>{[['pts', 'נקודות'], ['t3', 'שלשות'], ['ft', 'עונשין שנקלעו'], ['fl', 'עבירות אישיות']].map(([k, label]) => <Comparison key={k} label={label} a={average(games, g => g.us[k])} b={average(games, g => g.opponent[k])} teamA={teamA} teamB={teamB} low={k === 'fl'} />)}</main><main><MarginChart /></main></>;
                                                    }

const pctText = p => p >= 1 ? '1.000' : p.toFixed(3).slice(1);
const streakOfRow = r => r.streak;
const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(round1(n))}`;
// Our own power rating: an opponent- and venue-adjusted average margin (SRS).
// It is a reading aid next to the official table, never a replacement for it.
const LEAGUE_TABS = [['table', 'טבלה'], ['avg', 'ממוצעים'], ['ha', 'בית וחוץ'], ['pow', 'דירוג כוח']];

// The last five results, newest on the left: green is a win, grey is a loss.
function Form5({ form }) {
  const last = Array.isArray(form) ? form.slice(-5) : [];
  const cells = last.length ? last : ['', '', '', '', ''];
  return <span className="f5" dir="rtl" aria-label={last.length ? `חמשת המשחקים האחרונים: ${last.map(f => f === 'W' ? 'ניצחון' : 'הפסד').join(', ')}` : 'אין משחקים'}>
    {cells.map((f, i) => <i key={i} className={f === 'W' ? 'w' : f === 'L' ? 'l' : 'e'} />)}
  </span>;
}

// Power ratings and the remaining-slate rank, as rows of the ליגה card's fourth tab.
function PowerRows({ league, table }) {
  const power = powerRatings(league);
  const rows = [...table].sort((a, b) => (power.rating.get(b.id) ?? 0) - (power.rating.get(a.id) ?? 0));
  const max = Math.max(1, ...rows.map(r => Math.abs(power.rating.get(r.id) ?? 0)));
  const sorted = [...power.sos.entries()].filter(([, v]) => v != null).sort((a, b) => a[1] - b[1]);
  const gap = sorted.length >= 3 ? (sorted[2][1] - sorted[0][1]) * 100 : null;
  return <>
    <div className="lg-grid pow head" aria-hidden="true"><span className="h">#</span><span className="h team">קבוצה</span><span className="h">כוח</span><span className="h">לוח</span></div>
    {rows.map((r, index) => {
      const value = power.rating.get(r.id) ?? 0, rank = power.sosRank.get(r.id);
      const width = Math.max(4, Math.abs(value) / max * 100);
      return <ScreenLink className={`lg-grid pow row${r.us ? ' us' : ''}`} key={r.id} to={`/league/${r.id}`}
        aria-label={`${r.name} · כוח ${signed(value)} · ${rank ? `לוח ${rank}` : 'אין לוח'}`}>
        <span className="c rank">{index + 1}</span>
        <span className="c team">{r.name}</span>
        <span className="c pwr"><b dir="ltr">{signed(value)}</b><span className="track"><i className={value >= 0 ? 'pos' : 'neg'} style={{ width: `${width}%` }} /></span></span>
        <span className="c sos" title={power.sos.get(r.id) == null ? '' : `צפי ניצחון לקבוצה ממוצעת מול הלוח הזה: ${Math.round(power.sos.get(r.id) * 100)}% · ${power.sosLeft.get(r.id)} משחקים נותרו · הפרש צפוי ${signed(power.sosMargin.get(r.id))}`}>{rank ?? '–'}</span>
      </ScreenLink>;
    })}
    <p className="legend"><b>כוח</b> הוא ממוצע הפרש הנקודות של הקבוצה, מתוקן לרמת היריבה ולמגרש הביתי (יתרון ביתיות: {round1(power.hca)} נק׳, מחושב מהעונה עצמה ומותאם כלפי 3 נק׳). זה לא מדד רשמי של איגוד הכדורסל ולא תחליף לדירוג ולנקודות הליגה.</p>
    <p className="legend"><b>לוח</b> מדרג את המשחקים שנותרו: קבוצה ממוצעת מול הלוח הזה, כולל ביתיות, הייתה מנצחת באחוז מסוים מהמשחקים - והקבוצה עם האחוז הנמוך מקבלת לוח 1 (הקשה ביותר), הגבוה מקבלת את המספר הגבוה. אין כאן ניחוש של מי תנצח, רק כמה קשה הסדר שנשאר.{gap == null ? null : <>{' '}<b>הפער בין הלוח הראשון לשלישי הוא {round1(gap)} נקודות אחוז בלבד</b>{gap < 2 ? ' - כלומר שלוש הקבוצות בראש הדירוג למעשה בתיקו, ואין להתייחס לסדר ביניהן כהכרעה.' : '.'}</>}</p>
    <p className="legend">מבוסס על {power.played} משחקים שהסתיימו, ללא תוצאות טכניות. {power.remaining} משחקים נותרו עד סוף העונה.</p>
  </>;
}

export function SeasonLeague() {
  const { table, league } = useData();
  const [search, setSearch] = useSearchParams();
  const wanted = search.get('tab');
  const tab = LEAGUE_TABS.some(([key]) => key === wanted) ? wanted : 'table';
  const setTab = value => setSearch({ tab: value }, { replace: true });
  if (!table.length) return <><SeasonHeader title="מצב הליגה" /><main className="card"><p className="empty">נתוני הליגה אינם זמינים כרגע.</p></main></>;
  const official = table.every(r => r.officialRank != null);
  const us = table.find(r => r.us);
  const above = us && us.officialRank > 1 ? table.find(r => r.officialRank === us.officialRank - 1) : null;
  let rankLine = null;
  if (us && us.officialRank != null) {
    if (us.officialRank === 1) rankLine = 'אנחנו במקום הראשון';
    else if (above && us.leaguePoints != null && above.leaguePoints != null) {
      const diff = above.leaguePoints - us.leaguePoints;
      rankLine = `אנחנו במקום ${us.officialRank}, ${diff === 1 ? 'נקודה אחת' : `${diff} נקודות`} מתקום ${above.officialRank}`;
    } else rankLine = `אנחנו במקום ${us.officialRank}`;
  }
  const leagueStats = [
    us && us.officialRank != null ? { v: us.officialRank, l: 'מקום בליגה' } : null,
    us ? { v: `${us.w}–${us.l}`, l: 'ניצחונות–הפסדים', ltr: true, aria: `${us.w} ניצחונות, ${us.l} הפסדים` } : null,
    us ? { v: signed(us.diffPg), l: 'הפרש ממוצע', ltr: true } : null,
  ].filter(Boolean);
  return <><SeasonHeader title="מצב הליגה" stats={leagueStats.length === 3 ? leagueStats : undefined} /><main>
    <section className="card lg-card">
      <div className="lg-tabs" role="group" aria-label="תצוגות טבלת הליגה">
        {LEAGUE_TABS.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {rankLine ? <p className="lg-rank">{rankLine}</p> : null}
      {tab === 'table' ? <>
        <div className="lg-grid tbl head" aria-hidden="true"><span className="h team">קבוצה</span><span className="h">נק׳</span><span className="h">מש׳</span><span className="h">נצ׳</span><span className="h">ה׳</span><span className="h">5 אחרונים</span></div>
        {table.map(r => <ScreenLink className={`lg-grid tbl row${r.us ? ' us' : ''}`} key={r.id} to={`/league/${r.id}`}
          aria-label={`${r.name} · ${r.officialRank != null ? `מקום ${r.officialRank} · ` : ''}${r.leaguePoints ?? '?'} נקודות ליגה · ${r.w} ניצחונות ו־${r.l} הפסדים`}>
          <span className="c team">{r.name}</span>
          <span className="c pts">{r.leaguePoints ?? '–'}</span>
          <span className="c">{r.gp}</span>
          <span className="c">{r.w}</span>
          <span className="c">{r.l}</span>
          <span className="c form"><Form5 form={r.form} /></span>
        </ScreenLink>)}
        <p className="legend">{official ? <>דירוג ונקודות ליגה לפי <a href={league.source}>איגוד הכדורסל</a>. </> : 'הדירוג הרשמי אינו זמין כרגע. '}ניצחון = 2 נקודות, הפסד = נקודה, ולכן גם מספר המשחקים משפיע. ב־5 האחרונים ירוק הוא ניצחון, אפור הוא הפסד, והמשחק האחרון משמאל.</p>
      </> : null}
      {tab === 'avg' ? <>
        <div className="lg-grid avg head" aria-hidden="true"><span className="h team">קבוצה</span><span className="h">קלעה</span><span className="h">ספגה</span><span className="h">הפרש</span></div>
        {table.map(r => <ScreenLink className={`lg-grid avg row${r.us ? ' us' : ''}`} key={r.id} to={`/league/${r.id}`} aria-label={`${r.name} · ${round1(r.ppg)} נקודות לקליעה, ${round1(r.papg)} ספיגה, הפרש ${signed(r.diffPg)}`}>
          <span className="c team">{r.name}</span>
          <span className="c" dir="ltr">{round1(r.ppg)}</span>
          <span className="c" dir="ltr">{round1(r.papg)}</span>
          <span className={`c ${r.diffPg > 0 ? 'dpos' : r.diffPg < 0 ? 'dneg' : ''}`} dir="ltr">{signed(r.diffPg)}</span>
        </ScreenLink>)}
        <p className="legend">ממוצע נקודות למשחק, ללא תוצאות טכניות. <b>הפרש</b> הוא נקודות שקלעה פחות ספגה, למשחק.</p>
      </> : null}
      {tab === 'ha' ? <>
        <div className="lg-grid ha head" aria-hidden="true"><span className="h team">קבוצה</span><span className="h">נצ׳ בית</span><span className="h">ה׳ בית</span><span className="h">נצ׳ חוץ</span><span className="h">ה׳ חוץ</span></div>
        {table.map(r => <ScreenLink className={`lg-grid ha row${r.us ? ' us' : ''}`} key={r.id} to={`/league/${r.id}`} aria-label={`${r.name} · בבית ${r.hw} ניצחונות ו־${r.hl} הפסדים, בחוץ ${r.aw} ניצחונות ו־${r.al} הפסדים`}>
          <span className="c team">{r.name}</span>
          <span className="c">{r.hw}</span>
          <span className="c">{r.hl}</span>
          <span className="c">{r.aw}</span>
          <span className="c">{r.al}</span>
        </ScreenLink>)}
        <p className="legend">ניצחונות והפסדים לפי מגרש, מכל המשחקים ששוחקו.</p>
      </> : null}
      {tab === 'pow' ? <PowerRows league={league} table={table} /> : null}
    </section>
  </main></>;
}
const benchmarkSummary = [
  ['pts', 'נקודות שקלעה'], ['ptsA', 'נקודות שספגה'], ['p3', 'שלשות שקלעה'],
];
const benchmarkMore = [
  ['p2', 'סלי 2 שקלעה'], ['ft', 'עונשין שקלעה'], ['p3A', 'שלשות שספגה'],
  ['p2A', 'סלי 2 שספגה'], ['ftA', 'עונשין שספגה'], ['fouls', 'עבירות שביצעה'],
];
function BenchmarkTable({ metrics, team, baseline, label }) {
  const value = x => Number.isFinite(x) ? round1(x).toFixed(1) : <span aria-label="אין נתונים">–</span>;
  return <table className="benchmark-table" aria-label={label}><thead><tr><th scope="col">מדד</th><th scope="col">הקבוצה</th><th scope="col">הליגה</th></tr></thead><tbody>{metrics.map(([key, name]) => <tr key={key} data-metric={key}><th scope="row">{name}</th><td className="benchmark-team" dir="ltr">{value(team?.[key])}</td><td dir="ltr">{value(baseline[key])}</td></tr>)}</tbody></table>;
}
function TeamLeagueCard({ league, swish, teamId }) {
  const { team, baseline, scoreGames, detailGames } = teamLeagueBenchmark(league, swish, teamId);
  const scoreN = team?.scoreN ?? 0, detailN = team?.n ?? 0;
  const separate = scoreN !== detailN || scoreGames !== detailGames;
  return <section className="card team-benchmark" aria-labelledby="team-benchmark-title">
    <h2 id="team-benchmark-title">הקבוצה מול הליגה</h2>
    <div className="mini benchmark-counts">{separate ? <>
      <div data-sample="score">נקודות · קבוצה: {scoreN} · ליגה: {scoreGames}</div>
      <div data-sample="detail">קליעות ועבירות · קבוצה: {detailN} · ליגה: {detailGames}</div>
    </> : <div data-sample="all">ממוצע למשחק · קבוצה: {scoreN} · ליגה: {scoreGames}</div>}</div>
    {!scoreN ? <p className="mini benchmark-counts">עדיין אין לקבוצה תוצאות ממשחקים ששוחקו.</p> : null}
    <BenchmarkTable metrics={benchmarkSummary} team={team} baseline={baseline} label="מדדים עיקריים" />
    <details className="benchmark-details"><summary>כל המדדים <span aria-hidden="true">⌄</span></summary>
      <BenchmarkTable metrics={benchmarkMore} team={team} baseline={baseline} label="קליעות ועבירות נוספות" />
      <p className="mini benchmark-counts">ממוצעים למשחק ללא תוצאות טכניות. ממוצע הליגה משוקלל לפי משחקים וכולל את כל הקבוצות. קליעות ועבירות מבוססות על משחקים עם נתונים בלבד.</p>
    </details>
  </section>;
}
// Period-by-period points from the Swish app, read from the viewed team's side like the row score above it.
// Only the games with a captured split get this line, and a fifth period is labelled as overtime.
function QuarterSplit({ split, home }) {
  const mine = home ? split.h : split.a, theirs = home ? split.a : split.h;
  return <div className="tq"><span className="tql">רבעים</span>{mine.map((pts, i) => <span className="tqp" key={i}>{i === 4 ? <i className="otl">הארכה</i> : null}<b dir="ltr">{pts}–{theirs[i]}</b></span>)}</div>;
}
const streakSentence = streak => !streak ? 'אין עדיין משחקים' : streak.n === 1 ? (streak.win ? 'ניצחון אחד' : 'הפסד אחד') : `${streak.n} ${streak.win ? 'ניצחונות' : 'הפסדים'} רצופים`;
const one = value => round1(value).toFixed(1);
// Points and plus/minus per quarter, with the sample size that produced them.
// Overtime is its own cell, so a single extra period never distorts a regulation quarter.
function QuarterCard({ league, swish, id }) {
  const profile = teamQuarterProfile(league, swish, id);
  if (!profile.n) return <section className="card qcard"><h2>רבעים</h2><p className="qsample">אין עדיין פירוט רבעים לקבוצה הזו.</p><div className="qempty">אין נתוני רבעים</div><p className="qexpl">הפירוט מגיע ממסכי ההשוואה של אפליקציית Swish, ויתווסף למשחקים שכבר יש להם פירוט.</p></section>;
  const scored = profile.pf.map(v => v / profile.n), conceded = profile.pa.map(v => v / profile.n), margins = scored.map((v, i) => v - conceded[i]);
  const best = margins.indexOf(Math.max(...margins)), worst = margins.indexOf(Math.min(...margins));
  const cell = (label, points, against, extra = '') => {
    const margin = points - against;
    return <div className={`qcell${extra}`}><span className="ql">{label}</span><b className="qp" dir="ltr">{one(points)}</b><span className={`qm ${margin > 0.05 ? 'pos' : margin < -0.05 ? 'neg' : ''}`} dir="ltr">{margin > 0 ? '+' : margin < 0 ? '−' : ''}{one(Math.abs(margin))}</span><span className="qs">ספגה {one(against)}</span></div>;
  };
  const otMargin = profile.ot ? (profile.otf - profile.ota) / profile.ot : 0;
  return <section className="card qcard"><h2>רבעים</h2>
    <p className="qsample">מבוסס על <b>{profile.n} משחקים</b> עם פירוט רבעים מתוך {profile.played} ששוחקו{profile.ot ? ` · הארכה לפי ${profile.ot === 1 ? 'משחק אחד' : `${profile.ot} משחקים`}` : ''}.</p>
    <div className={`qgrid${profile.ot ? ' has-ot' : ''}`}>
      {scored.map((points, i) => cell(`רבע ${i + 1}`, points, conceded[i], i === best ? ' strong' : ''))}
      {profile.ot ? cell('הארכה', profile.otf / profile.ot, profile.ota / profile.ot, ' ot') : null}
    </div>
    <p className="qins">הרבע החזק: <b>רבע {best + 1}</b> · <span className="qmv" dir="ltr">{margins[best] > 0 ? '+' : margins[best] < 0 ? '−' : ''}{one(Math.abs(margins[best]))}</span> להפרש · הרבע החלש: <b>רבע {worst + 1}</b> · <span className="qmv" dir="ltr">{margins[worst] > 0 ? '+' : margins[worst] < 0 ? '−' : ''}{one(Math.abs(margins[worst]))}</span> להפרש</p>
    <p className="qexpl">המספר הגדול הוא ממוצע הנקודות ברבע, והמספר שאחריו הוא ממוצע ההפרש (נקודות שלנו פחות נקודות היריבה).{profile.ot ? ' ההארכה מחושבת בנפרד ואינה נכללת ברבע הרביעי.' : ''}</p>
  </section>;
}
export function LeagueTeam() {
  const { table, league, games, swish } = useData();
  const { teamId } = useParams();
  const row = table.find(r => String(r.id) === teamId);
  if (!row) return <NotFound />;
  const nameOf = id => league.teams.find(t => t.id === id)?.name;
  const toISO = d => d.split('/').reverse().join('-');
  const list = teamGames(league, row.id);
  return <><header className="hero"><div className="top">ליגה ב׳ · עונת 2026/27</div><h1 id="screen-heading" tabIndex={-1}>{row.name}</h1><div className="rec tm"><Balance row={row} /><Form form={row.form} /></div><p className="streak-line">רצף נוכחי: <b className={row.streak ? (row.streak.win ? 'pos' : 'neg') : ''}>{streakSentence(row.streak)}</b>{row.l10.n > 1 ? <> · {row.l10.w}-{row.l10.l} בעשרת המשחקים האחרונים</> : null}</p></header><main><TeamLeagueCard key={row.id} league={league} swish={swish} teamId={row.id} /><QuarterCard key={`q-${row.id}`} league={league} swish={swish} id={row.id} /><h2 className="benchmark-history">היסטוריית משחקים</h2><section className="card">{list.map(g => {
    const [y, m, d] = g.d.split('-');
    const ours = row.us ? games.find(x => toISO(x.d) === g.d) : null;
    const quarters = swishQuarters(swish, { d: g.d, h: g.hid, a: g.aid, hs: g.home ? g.f : g.a, as: g.home ? g.a : g.f });
    const split = quarters ? <QuarterSplit split={quarters} home={g.home} /> : null;
    const rowClass = `tg${quarters ? ' qh' : ''}`;
    const chev = <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">{ours ? <path d="m14 6-6 6 6 6" /> : swishStats(swish, { d: g.d, h: g.hid, a: g.aid }) ? <path d="m6 9 6 6 6-6" /> : null}</svg>;
    const body = <><div className={`bdg ${g.win ? 'W' : 'L'}`} dir="ltr" aria-label={g.win ? 'ניצחון' : 'הפסד'}>{g.win ? 'W' : 'L'}</div><div className="tm-main"><div className="t">{nameOf(g.oppId)}</div><div className="s"><span className="dt2" dir="ltr">{d}/{m}/{y}</span><span className={`pill ha${g.home ? '' : ' away'}`}>{g.home ? 'בית' : 'חוץ'}</span>{g.scoreSrc === 'scoresheet' && <span>לפי טופס המשחק</span>}</div></div><div className="sc2" dir="ltr">{g.f}–{g.a}</div>{chev}{split}</>;
    if (ours) return <ScreenLink className={`${rowClass} link`} key={`${g.d}-${g.oppId}`} to={gameURL(ours)}>{body}</ScreenLink>;
    const st = swishStats(swish, { d: g.d, h: g.hid, a: g.aid });
    if (!st) return <div className={rowClass} key={`${g.d}-${g.oppId}`}>{body}</div>;
    const mine = g.home ? st.h : st.a, theirs = g.home ? st.a : st.h;
    return <details className="tgd" key={`${g.d}-${g.oppId}`}><summary className={rowClass}>{body}</summary><div className="tgs"><div className="tgs-h"><b style={{ color: 'var(--usT)' }}>{row.name}</b><b style={{ color: 'var(--themT)' }}>{nameOf(g.oppId)}</b></div>{[['p3', 'שלשות'], ['p2', 'סלי 2'], ['ft', 'עונשין'], ['fouls', 'עבירות']].map(([k, label]) => <Comparison key={k} label={label} a={mine[k]} b={theirs[k]} teamA={{ col: 'var(--usT)', hex: 'var(--us)' }} teamB={{ col: 'var(--themT)', hex: 'var(--cmp-them)' }} low={k === 'fouls'} />)}</div></details>;
  })}{!list.length && <p className="empty">עדיין אין משחקים.</p>}</section></main></>;
}
