import React from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { US, US_ID, average, round1, seasonPlayers, gameURL, teamByName, usTechLosses, usPlayedList, teamGames, leagueTable, swishStats, swishQuarters, teamLeagueBenchmark } from './pilot-data.js';
import { useData, NotFound, ScreenLink, Comparison, Balance, Form } from './pilot-ui.jsx';
function SeasonHeader({ title }) {
  const { games, league, table } = useData();
  const tech = usTechLosses(league);
  const official = table.find(row => row.id === US_ID);
  const pending = teamGames(league, US_ID).filter(g => g.scoreSrc === 'scoresheet');
  const total = official ? official.gp + pending.length : games.length + tech.length;
  const wins = official ? official.w + pending.filter(g => g.win).length : games.filter(g => g.us.pts > g.opponent.pts).length + tech.filter(g => g.win).length;
  return <header className="hero"><div className="top">ליגה ב׳ · עונת 2026/27</div><h1 id="screen-heading" tabIndex={-1}>{title}</h1><div className="rec"><div><b>{total}</b><span>{official && !pending.length ? "תוצאות רשמיות" : pending.length ? "משחקים · כולל טופס" : "משחקים"}</span></div><div><b dir="ltr" aria-label={`${wins} ניצחונות, ${total - wins} הפסדים`}>{wins}–{total - wins}</b><span>ניצחונות–הפסדים</span></div><div><b dir="ltr">{round1(average(games, g => g.us.pts - g.opponent.pts))}</b><span>הפרש ממוצע לפי טפסים</span></div></div></header>;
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
  const key = ['gp','pts','avg','t3','ft','f'].includes(search.get('sort')) ? search.get('sort') : 'pts';
  const setKey = value => setSearch({sort:value}, {replace:true});
  const columns = [['gp', 'מש׳'], ['pts', 'נק׳'], ['avg', 'ממוצע'], ['t3', 'שלשות'], ['ft', 'עונשין'], ['f', 'עבירות']];
  return <><SeasonHeader title="שחקני העונה" /><main className="card"><div className="sc season-player-scroll" role="region" aria-label="טבלת שחקני העונה" tabIndex={0}><table><thead><tr><th className="p" scope="col">שחקן</th>{columns.map(([k, label]) => <th key={k} scope="col" aria-sort={key === k ? 'descending' : undefined}><button onClick={() => setKey(k)}>{label}{key === k ? ' ▾' : ''}</button></th>)}</tr></thead><tbody>{seasonPlayers(games, key).map(p => <tr key={p.nm}><th className="p" scope="row">{p.nm}</th>{columns.map(([k]) => <td className={k === 'pts' ? 'bg' : ''} key={k}>{p[k] === null ? '–' : round1(p[k])}</td>)}</tr>)}</tbody></table></div></main></>;
}
export function SeasonTeam() {
  const { games } = useData();
  const teamA = { col: 'var(--usT)', hex: 'var(--us)' }, teamB = { col: 'var(--themT)', hex: 'var(--them)' };
  return <><SeasonHeader title="נתוני הקבוצה" /><main className="card"><h2>ממוצע למשחק</h2><p className="mini average-note">לפי {games.length} משחקים עם טופס משחק, ללא תוצאות טכניות.</p><div className="team-labels"><b style={{ color: teamA.col }}>{US}</b><b style={{ color: teamB.col }}>יריבות</b></div>{[['pts', 'נקודות'], ['t3', 'שלשות'], ['ft', 'עונשין שנקלעו'], ['fl', 'עבירות אישיות']].map(([k, label]) => <Comparison key={k} label={label} a={average(games, g => g.us[k])} b={average(games, g => g.opponent[k])} teamA={teamA} teamB={teamB} low={k === 'fl'} />)}</main><main><MarginChart /></main></>;
                                                    }

export function SeasonLeague() {
  const { table, league } = useData();
  if (!table.length) return <><SeasonHeader title="מצב הליגה" /><main className="card"><p className="empty">נתוני הליגה אינם זמינים כרגע.</p></main></>;
  const official = table.length > 0 && table.every(r => r.officialRank != null);
  return <><SeasonHeader title="מצב הליגה" /><main><section className="card lt-card"><h2>טבלה ומאזן</h2>
    {official ? <p className="mini standings-source">דירוג ונקודות ליגה לפי <a href={league.source}>איגוד הכדורסל</a>.</p> : <p className="mini standings-source">הדירוג הרשמי אינו זמין כרגע. הקבוצות מוצגות לפי שם.</p>}
    <p className="mini average-note">קלעה וספגה: ממוצעים למשחקים ששוחקו, ללא תוצאות טכניות. מספר המשחקים, המאזן וההפרש כוללים אותן.</p>
    <div className="lt-head" aria-hidden="true"><span /><span>קבוצה</span><span className="c-gp">מש׳</span><span className="c-avg">קלעה</span><span className="c-avg">ספגה</span><span>נק׳ ליגה</span><span>מאזן</span><span>הפרש</span><span /></div>
    {table.map(r => <ScreenLink className={`tr${r.us ? ' us' : ''}`} key={r.id} to={`/league/${r.id}`}>
      <span className="no" aria-label={r.officialRank != null ? `מקום ${r.officialRank}` : 'מיקום לא זמין'}>{r.officialRank ?? '–'}</span><span className="tn"><span className="nm">{r.name}</span><span className="tf"><Form form={r.form} />{r.tech > 0 ? <span className="mini average-count">{r.agp} לממוצע</span> : null}</span></span>
      <span className="c-gp num">{r.gp}</span><span className="c-avg num">{round1(r.ppg)}</span><span className="c-avg num">{round1(r.papg)}</span><span className="c-pts num" aria-label={r.leaguePoints != null ? `${r.leaguePoints} נקודות ליגה` : 'נקודות ליגה לא זמינות'}>{r.leaguePoints ?? '–'}</span><span className="c-bal"><Balance row={r} /></span>
      <span className={`diff num ${r.diff > 0 ? 'pos' : r.diff < 0 ? 'neg' : ''}`} dir="ltr">{r.diff > 0 ? '+' : ''}{r.diff}</span><svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><path d="m14 6-6 6 6 6" /></svg>
    </ScreenLink>)}
  </section></main></>;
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
export function LeagueTeam() {
  const { table, league, games, swish } = useData();
  const { teamId } = useParams();
  const row = table.find(r => String(r.id) === teamId);
  if (!row) return <NotFound />;
  const nameOf = id => league.teams.find(t => t.id === id)?.name;
  const toISO = d => d.split('/').reverse().join('-');
  const list = teamGames(league, row.id);
  return <><header className="hero"><div className="top">ליגה ב׳ · עונת 2026/27</div><h1 id="screen-heading" tabIndex={-1}>{row.name}</h1><div className="rec tm"><Balance row={row} /><Form form={row.form} /></div></header><main><TeamLeagueCard key={row.id} league={league} swish={swish} teamId={row.id} /><h2 className="benchmark-history">היסטוריית משחקים</h2><section className="card">{list.map(g => {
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
    return <details className="tgd" key={`${g.d}-${g.oppId}`}><summary className={rowClass}>{body}</summary><div className="tgs"><div className="tgs-h"><b style={{ color: 'var(--usT)' }}>{row.name}</b><b style={{ color: 'var(--themT)' }}>{nameOf(g.oppId)}</b></div>{[['p3', 'שלשות'], ['p2', 'סלי 2'], ['ft', 'עונשין'], ['fouls', 'עבירות']].map(([k, label]) => <Comparison key={k} label={label} a={mine[k]} b={theirs[k]} teamA={{ col: 'var(--usT)', hex: 'var(--us)' }} teamB={{ col: 'var(--themT)', hex: 'var(--them)' }} low={k === 'fouls'} />)}</div></details>;
  })}{!list.length && <p className="empty">עדיין אין משחקים.</p>}</section></main></>;
}
