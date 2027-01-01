import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { QUARTERS, TABS, parseQuarter, quarterSearch, stats, quarterPoints, gameURL, seasonPlayers, playerDetail, playerId, shortName, powerRatings, usPlayedList, nextFixture, teamByName, round1, US, US_ID } from './pilot-data.js';
import { useData, ScreenLink, NotFound, Avatar } from './pilot-ui.jsx';

const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const isoDate = d => new Date(`${d}T12:00:00Z`);
const dm = iso => `${isoDate(iso).getUTCDate()}.${isoDate(iso).getUTCMonth() + 1}`;
const wday = iso => dayNames[isoDate(iso).getUTCDay()];
const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(round1(n)).toFixed(1)}`;
function nowText() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
const daysUntil = d => { const days = Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${nowText().slice(0, 10)}T00:00:00Z`)) / 864e5); return days <= 0 ? 'היום' : days === 1 ? 'מחר' : `בעוד ${days} ימים`; };

/* ---------------------------------------------------------------- game header */
const TAB_TITLES = { overview: 'סקירה', players: 'בוקס סקור', flow: 'מהלך', court: 'מגרש' };
export function GameLayout() {
  const { games } = useData();
  const { gameId } = useParams();
  const location = useLocation();
  const game = games.find(g => g.id === gameId);
  const q = parseQuarter(location.search);
  if (!game) return <NotFound />;
  const us = game.us, them = game.opponent;
  const score = side => (q ? quarterPoints(side, q) : side.end[3]);
  const quarterScore = (side, n) => quarterPoints(side, n);
  return <>
    <header className="rs-ghead" id="game-header">
      <div className="rs-gtop">
        <div className="rs-score">
          <span className="t us">יפו צעירים</span>
          <b className="n us">{score(us)}</b><span className="c">:</span><b className="n them">{score(them)}</b>
          <span className="t them">{them.sh}</span>
        </div>
        <div className="rs-meta">
          <ScreenLink className="rs-back" to="/games" aria-label="חזרה לכל המשחקים">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6" /></svg>
          </ScreenLink>
          <span>{game.t[0].us ? 'בית' : 'חוץ'}, {dm(game.d.split('/').reverse().join('-'))}</span>
        </div>
      </div>
      <div className="rs-qchips" role="group" aria-label="סינון לפי רבע">
        <ScreenLink className="rs-qchip" to={`${location.pathname}${quarterSearch(0)}`} replace aria-current={q === 0 ? 'true' : undefined}>
          <span>הכול</span><b>{us.end[3]}:{them.end[3]}</b>
        </ScreenLink>
        {[1, 2, 3, 4].map(n => <ScreenLink key={n} className="rs-qchip" to={`${location.pathname}${quarterSearch(n)}`} replace aria-current={q === n ? 'true' : undefined}>
          <span>רבע {n}</span><b>{quarterScore(us, n)}:{quarterScore(them, n)}</b>
        </ScreenLink>)}
      </div>
    </header>
    <nav className="rs-gtabs" aria-label="ניווט נתוני המשחק">
      {TABS.map(([key]) => <ScreenLink key={key} to={gameURL(game, key, q)} aria-current={location.pathname.endsWith(`/${key}`) ? 'page' : undefined}>{TAB_TITLES[key]}</ScreenLink>)}
    </nav>
    <main id="game-content"><Outlet context={{ game, q }} /></main>
  </>;
}

/* ---------------------------------------------------------------- box score */
const COLUMNS = { pts: { label: 'נקודות', best: true }, m2: { label: 'סלי 2', best: true }, m3: { label: 'שלשות', best: true }, m1: { label: 'עונשין', best: true }, pf: { label: 'עבירות' } };
const valuesOf = (player, q) => {
  const s = stats(player.ev, q);
  return { pts: s.pts, m2: s.t2, m3: s.t3, m1: s.ft, pf: player.f ? player.f.length : null };
};
function bestOf(rows, key) {
  if (!COLUMNS[key].best) return null;
  const values = rows.map(r => r.v[key]).filter(v => v != null);
  if (!values.length) return null;
  const max = Math.max(...values);
  return max > 0 && values.filter(v => v === max).length < 3 ? max : null;
}
function PlayerRow({ player, v, best, topPts, keys, onOpen }) {
  const share = topPts ? v.pts / topPts : 0;
  const parts = [[v.m3 * 3, 's3'], [v.m2 * 2, 's2'], [v.m1, 's1']].filter(([n]) => n > 0);
  return <tr>
    <td>
      <span className="rs-namecell">
        <span className="rs-jersey">{player.n}</span>
        <span className="rs-nmwrap">
          <button className="rs-namebtn" onClick={onOpen} aria-label={`${player.nm} · פירוט המשחק`}>
            <span className="rs-nmtxt">{player.nm}</span>
            <span className="rs-bar" style={{ width: `${Math.max(6, share * 100)}%` }} aria-hidden="true">
              {parts.map(([n, cls]) => <i key={cls} className={cls} style={{ width: `${n / Math.max(1, v.pts) * 100}%` }} />)}
            </span>
          </button>
        </span>
      </span>
    </td>
    {keys.map(k => <td key={k} className={`${k === 'pts' ? 'pts' : ''} ${v[k] === 0 ? 'zero' : ''} ${best[k] != null && v[k] === best[k] ? 'hl' : ''}`}>{v[k] ?? '–'}</td>)}
    {v.qcols ? v.qcols.map((n, i) => <td key={i} className={`q-only ${n === 0 ? 'zero' : ''}`}>{n}</td>) : null}
  </tr>;
}
function BoxTable({ team, q, sort, setSort, onOpen, them }) {
  const rows = team.pl.map(player => ({ player, v: valuesOf(player, q) })).map(r => ({ ...r, v: { ...r.v, qcols: q ? null : [1, 2, 3, 4].map(n => stats(r.player.ev, n).pts) } }));
  const best = {};
  for (const k of ['pts', 'm2', 'm3', 'm1']) best[k] = bestOf(rows, k);
  const shown = [...rows].sort((a, b) => {
    const d = (b.v[sort.k] ?? 0) - (a.v[sort.k] ?? 0);
    return d !== 0 ? d * sort.d : a.player.n - b.player.n;
  });
  const top = Math.max(1, ...rows.map(r => r.v.pts));
  const total = key => shown.reduce((sum, r) => sum + (r.v[key] ?? 0), 0);
  const keys = q ? ['pts', 'm2', 'm3', 'm1'] : ['pts', 'm2', 'm3', 'm1', 'pf'];
  return <div className="rs-card">
    <table className={`rs-bx${them ? ' them' : ''}`}>
      <thead><tr>
        <th scope="col">שחקן</th>
        {keys.map(k => <th key={k} scope="col" className={`${COLUMNS[k].best ? 'best' : ''} ${sort.k === k ? 'sorted' : ''}`} aria-sort={sort.k === k ? (sort.d < 0 ? 'ascending' : 'descending') : 'none'}>
          <button onClick={() => setSort(s => s.k === k ? { k, d: -s.d } : { k, d: 1 })}>{COLUMNS[k].label}{sort.k === k ? <span aria-hidden="true">{sort.d < 0 ? '▲' : '▼'}</span> : null}</button>
        </th>)}
        {!q && [1, 2, 3, 4].map(n => <th key={n} className="q-only" scope="col">ר{n}</th>)}
      </tr></thead>
      <tbody>
        {shown.map(({ player, v }) => <PlayerRow key={player.nm} player={player} v={v} best={best} topPts={top} keys={keys} onOpen={() => onOpen(player, them)} />)}
      </tbody>
      <tfoot><tr>
        <th scope="row">סה״כ</th>
        {keys.map(k => <td key={k} className={k === 'pts' ? 'pts' : ''}>{total(k)}</td>)}
        {!q && [1, 2, 3, 4].map(n => <td key={n} className="q-only">{shown.reduce((sum, r) => sum + stats(r.player.ev, n).pts, 0)}</td>)}
      </tr></tfoot>
    </table>
  </div>;
}

export function GamePlayers() {
  const { game, q } = useOutletContext();
  const { games } = useData();
  const [side, setSide] = useState('us');
  const [sort, setSort] = useState({ k: 'pts', d: 1 });
  const [open, setOpen] = useState(null); // { player, them }
  useEffect(() => { document.body.classList.add('rs-wide'); return () => document.body.classList.remove('rs-wide'); }, []);
  const us = game.us, them = game.opponent;
  const detail = open ? playerDetail(games, open.player.nm) : null;
  return <>
    <div className="rs-ttoggle" role="group" aria-label="בחירת קבוצה">
      <button aria-pressed={side === 'us'} onClick={() => setSide('us')}>יפו צעירים</button>
      <button className="them" aria-pressed={side === 'them'} onClick={() => setSide('them')}>{them.sh}</button>
    </div>
    <div className="rs-bs">
      {side === 'us' ? <BoxTable team={us} q={q} sort={sort} setSort={setSort} onOpen={(player, them) => setOpen({ player, them })} /> : null}
      <div className="wideonly"><BoxTable team={them} q={q} sort={sort} setSort={setSort} onOpen={(player, them) => setOpen({ player, them })} them /></div>
      {side === 'them' ? <BoxTable team={them} q={q} sort={sort} setSort={setSort} onOpen={(player, them) => setOpen({ player, them })} them /> : null}
    </div>
    <p className="rs-legend">
      <span><i style={{ background: 'var(--rs-bar3)' }} />שלשות</span>
      <span><i style={{ background: 'var(--rs-bar2)' }} />סלי 2</span>
      <span><i style={{ background: 'var(--rs-bar1)' }} />עונשין</span>
      <span className="note">הקו מתחת לשם מראה את חלקו של השחקן בנקודות הקבוצה. לחיצה על שורה פותחת את כרטיס השחקן. הנתונים מהטופס הרשמי.</span>
    </p>
    {open ? <PlayerSheet player={open.player} isUs={!open.them} game={game} detail={detail} onClose={() => setOpen(null)} /> : null}
  </>;
}

function PlayerSheet({ player, isUs, game, detail, onClose }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el && !el.open) el.showModal(); }, []);
  const quarters = [1, 2, 3, 4].map(n => stats(player.ev, n).pts);
  const qmax = Math.max(1, ...quarters);
  const s = stats(player.ev, 0);
  const fouls = player.f ? player.f.length : null;
  const log = detail ? [...detail.log].reverse() : [];
  const peak = log.length ? Math.max(...log.map(x => x.pts)) : 0;
  const lmax = Math.max(1, peak);
  return <dialog className="rs-sheet" ref={ref} onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current.close(); }}>
    <div className="rs-sheet-in">
      <div className="rs-shead">
        <div><div className="big">{s.pts}</div><div className="biglab">נקודות</div></div>
        <div className="who">
          {isUs ? <Avatar name={player.nm} /> : <span className="jers">{player.n}</span>}
          <div className="whoTxt"><div className="n">{player.nm}</div><div className="m">{isUs ? `מספר ${player.n}` : shortName(game.opponent.name)}</div></div>
        </div>
      </div>
      <div className="rs-qcols">
        {quarters.map((pts, i) => <div className="rs-qcol" key={i}>
          <b>{pts}</b>
          <div className="qb"><i style={{ height: `${Math.max(3, Math.round(pts / qmax * 26))}px` }} /></div>
          <span>רבע {i + 1}</span>
        </div>)}
      </div>
      {[['סלי 2', s.t2], ['שלשות', s.t3], ['עונשין', s.ft]].map(([label, n]) => <div className="rs-shrow" key={label}>
        <span className="lab">{label}</span><span className="val">{n}</span>
        <span className={`rs-dots${isUs ? '' : ' them'}`} aria-hidden="true">{Array.from({ length: Math.max(0, n) }, (_, i) => <i key={i} className="on" />)}</span>
      </div>)}
      <div className="rs-shrow">
        <span className="lab">עבירות</span><span className="val">{fouls ?? '–'}</span>
        <span className="rs-dots foul" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} className={fouls != null && i < fouls ? 'on' : ''} />)}</span>
      </div>
      {isUs && log.length ? <div className="rs-season">
        <div className="lbl">נקודות בכל משחק העונה</div>
        <div className="row">
          <div className="bars">{log.map(x => <i key={x.id} className={x.date === game.d ? 'cur' : ''} style={{ height: `${x.gp ? Math.max(3, Math.round(x.pts / lmax * 34)) : 3}px`, background: x.gp ? undefined : 'var(--line)' }} />)}</div>
          <div className="kv"><b>{detail.gp ? round1(detail.pts / detail.gp) : '–'}</b><span>ממוצע</span></div>
          <div className="kv"><b>{peak}</b><span>שיא</span></div>
        </div>
      </div> : null}
      <div className={`rs-sbtns${isUs ? '' : ' one'}`}>
        {isUs ? <ScreenLink className="rs-btn dark" to={`/players/${playerId(player.nm)}`}>לעמוד השחקן</ScreenLink> : null}
        <button className="rs-btn light" onClick={() => ref.current.close()}>סגירה</button>
      </div>
    </div>
  </dialog>;
}

/* ---------------------------------------------------------------- league */
const FORM_LIMIT = 5;
export function SeasonLeague() {
  const { table, league } = useData();
  const [tab, setTab] = useState('table');
  if (!table.length) return <><header className="rs-hcard"><h1 id="screen-heading" tabIndex={-1}>טבלת הליגה</h1></header><main className="rs-lgcard"><p className="rs-legendline">נתוני הליגה אינם זמינים כרגע.</p></main></>;
  const us = table.find(r => r.id === US_ID);
  const sixth = table.find(r => r.officialRank === 6);
  const gap = us && sixth && Number.isFinite(us.leaguePoints) && Number.isFinite(sixth.leaguePoints) ? us.leaguePoints - sixth.leaguePoints : null;
  const sub = !us ? 'ליגה ב׳ · עונת 2026/27' : gap == null ? `אנחנו במקום ${us.officialRank ?? '–'}` : gap < 0 ? `אנחנו במקום ${us.officialRank}, ${Math.abs(gap) === 1 ? 'נקודה אחת' : `${Math.abs(gap)} נקודות`} ממקום 6` : gap === 0 ? `אנחנו במקום ${us.officialRank}, באותן נקודות כמו מקום 6` : `אנחנו במקום ${us.officialRank}, ${gap === 1 ? 'נקודה אחת' : `${gap} נקודות`} מעל מקום 6`;
  const power = powerRatings(league);
  const powerRows = [...table].sort((a, b) => (power.rating.get(b.id) ?? 0) - (power.rating.get(a.id) ?? 0));
  const maxPower = Math.max(1, ...powerRows.map(r => Math.abs(power.rating.get(r.id) ?? 0)));
  const nameCell = r => <span className="rs-teamcell"><span className="rs-rk">{r.officialRank ?? '–'}</span><span>{shortName(r.name)}</span></span>;
  const linkProps = r => ({ to: `/league/${r.id}`, 'aria-label': `${r.name} · כל המשחקים שלה העונה` });
  let body;
  if (tab === 'table') body = <table className="rs-lg">
    <thead><tr><th scope="col">קבוצה</th><th scope="col">נק׳</th><th scope="col">מש׳</th><th scope="col">נצ׳</th><th scope="col">הפ׳</th><th scope="col">5 אחרונים</th></tr></thead>
    <tbody>{table.map(r => <tr key={r.id} className={r.us ? 'usrow' : ''}>
      <td><ScreenLink {...linkProps(r)} style={{ display: 'contents' }}>{nameCell(r)}</ScreenLink></td>
      <td className="pts">{Number.isFinite(r.leaguePoints) ? r.leaguePoints : '–'}</td>
      <td>{r.gp}</td><td>{r.w}</td><td className={r.l === 0 ? 'zero' : ''}>{r.l}</td>
      <td><span className="rs-l5" aria-label={`${r.form.slice(-FORM_LIMIT).filter(x => x === 'W').length} ניצחונות ב-${r.form.slice(-FORM_LIMIT).length} המשחקים האחרונים`}>{r.form.slice(-FORM_LIMIT).reverse().map((x, i) => <i key={i} className={x === 'W' ? 'w' : 'l'} />)}</span></td>
    </tr>)}</tbody>
  </table>;
  else if (tab === 'avg') body = <table className="rs-lg">
    <thead><tr><th scope="col">קבוצה</th><th scope="col">קלעה</th><th scope="col">ספגה</th><th scope="col">הפרש</th></tr></thead>
    <tbody>{table.map(r => <tr key={r.id} className={r.us ? 'usrow' : ''}>
      <td><ScreenLink {...linkProps(r)} style={{ display: 'contents' }}>{nameCell(r)}</ScreenLink></td>
      <td>{round1(r.ppg).toFixed(1)}</td><td>{round1(r.papg).toFixed(1)}</td>
      <td className={r.diffPg > 0 ? 'rs-diffpos' : r.diffPg < 0 ? 'rs-diffneg' : ''}>{signed(r.diffPg)}</td>
    </tr>)}</tbody>
  </table>;
  else if (tab === 'home') body = <table className="rs-lg">
    <thead><tr><th scope="col">קבוצה</th><th scope="col">נצ׳ בית</th><th scope="col">הפ׳ בית</th><th scope="col">נצ׳ חוץ</th><th scope="col">הפ׳ חוץ</th></tr></thead>
    <tbody>{table.map(r => <tr key={r.id} className={r.us ? 'usrow' : ''}>
      <td><ScreenLink {...linkProps(r)} style={{ display: 'contents' }}>{nameCell(r)}</ScreenLink></td>
      <td>{r.hw}</td><td className={r.hl === 0 ? 'zero' : ''}>{r.hl}</td><td>{r.aw}</td><td className={r.al === 0 ? 'zero' : ''}>{r.al}</td>
    </tr>)}</tbody>
  </table>;
  else body = <table className="rs-lg">
    <thead><tr><th scope="col">קבוצה</th><th scope="col">כוח</th><th scope="col">לוח</th></tr></thead>
    <tbody>{powerRows.map((r, i) => {
      const value = power.rating.get(r.id) ?? 0, sos = power.sosRank.get(r.id);
      return <tr key={r.id} className={r.us ? 'usrow' : ''}>
        <td><ScreenLink {...linkProps(r)} style={{ display: 'contents' }}><span className="rs-teamcell"><span className="rs-rk">{i + 1}</span><span>{shortName(r.name)}</span></span></ScreenLink></td>
        <td className={value > 0 ? 'rs-diffpos' : value < 0 ? 'rs-diffneg' : ''}>{signed(value)}</td>
        <td><span className="rs-powerbar" aria-hidden="true"><i className={value > 0 ? 'pos' : 'neg'} style={{ width: `${Math.abs(value) / maxPower * 46}%` }} /></span><span className="rs-sronly">{sos ?? '–'}</span></td>
      </tr>;
    })}</tbody>
  </table>;
  return <>
    <header className="rs-hcard"><h1 id="screen-heading" tabIndex={-1}>טבלת הליגה</h1><p className="sub">{sub}</p></header>
    <div className="rs-pills p4" role="group" aria-label="תצוגת טבלת הליגה">
      {[['table', 'טבלה'], ['avg', 'ממוצעים'], ['home', 'בית וחוץ'], ['power', 'דירוג כוח']].map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    <div className="rs-lgcard">{body}</div>
    <p className="rs-legendline">{tab === 'table' ? 'ניצחון = 2 נקודות, הפסד = נקודה, ולכן גם מספר המשחקים משפיע על המקום. ב-5 האחרונים: ירוק למעלה הוא ניצחון, אפור למטה הוא הפסד, והמשחק האחרון משמאל.' : tab === 'avg' ? 'ממוצע נקודות למשחק, ללא תוצאות טכניות. הפרש = קלעה פחות ספגה.' : tab === 'home' ? 'ניצחונות והפסדים לפי מגרש.' : `מדד שלנו, לא רשמי: ממוצע הפרש הנקודות מתוקן לרמת היריבה ולמגרש הביתי. לוח = מקום הקושי של המשחקים שנותרו, 1 הוא הקשה ביותר. מבוסס על ${power.played} משחקים שהסתיימו.`}</p>
  </>;
}

/* ---------------------------------------------------------------- season players */
export function SeasonPlayers() {
  const { games } = useData();
  const [tab, setTab] = useState('total');
  const rows = useMemo(() => seasonPlayers(games), [games]);
  const leader = key => rows.reduce((best, row) => (row[key] ?? 0) > (best[key] ?? 0) ? row : best, rows[0] || {});
  const leaders = [['pts', 'נקודות'], ['t3', 'שלשות'], ['ft', 'עונשין']].map(([key, label]) => ({ key, label, row: leader(key) }));
  const gameIds = games.map(g => g.id);
  const byId = Object.fromEntries(rows.map(r => [r.nm, Object.fromEntries(r.log.map(x => [x.id, x]))]));
  const peakOf = r => Math.max(...r.log.map(x => x.pts), 0);
  const best = {};
  for (const key of ['pts', 't2', 't3', 'ft']) {
    const vals = rows.map(r => tab === 'avg' ? r[key] / Math.max(1, r.gp) : r[key]);
    const max = Math.max(...vals);
    best[key] = max > 0 && vals.filter(v => v === max).length < 3 ? max : null;
  }
  const cell = (r, key) => {
    const raw = r[key];
    const value = tab === 'avg' ? (r.gp ? raw / r.gp : null) : raw;
    if (value == null) return <td key={key} className="zero">–</td>;
    const shown = tab === 'avg' ? round1(value).toFixed(1) : value;
    return <td key={key} className={`${key === 'pts' ? 'pts' : ''} ${value === 0 ? 'zero' : ''} ${best[key] != null && Math.abs(value - best[key]) < 1e-9 ? 'hl' : ''}`}>{shown}</td>;
  };
  const nameCell = r => <th scope="row"><ScreenLink className="rs-plname" to={`/players/${playerId(r.nm)}`} aria-label={`${r.nm} · כל הנתונים של השחקן`}><Avatar name={r.nm} /><span>{r.nm}</span></ScreenLink></th>;
  return <>
    <header className="rs-hcard">
      <h1 id="screen-heading" tabIndex={-1}>שחקני העונה</h1>
      <p className="sub">ליגה ב׳ · {games.length} משחקים עם טופס רשמי</p>
      <div className="leaders">{leaders.map(({ key, label, row }) => <div className="rs-leader" key={key}>
        <b>{row[key] ?? 0}</b><span>{label}</span><u>{String(row.nm || '').replace(/^\S+\s+/, '')}</u>
      </div>)}</div>
    </header>
    <div className="rs-pills p3" role="group" aria-label="תצוגת שחקני העונה">
      {[['total', 'סך הכול'], ['avg', 'למשחק'], ['bygame', 'לפי משחק']].map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    <div className="rs-lgcard">
      {tab === 'bygame' ? <table className="rs-lg pl">
        <thead><tr><th scope="col">שחקן</th><th scope="col">נקודות בכל משחק</th><th scope="col">ממוצע</th><th scope="col">שיא</th></tr></thead>
        <tbody>{rows.map(r => {
          const peak = peakOf(r), max = Math.max(1, peak);
          return <tr key={r.nm}>
            {nameCell(r)}
            <td><span className="rs-gbars" aria-hidden="true">{gameIds.map(id => {
              const x = byId[r.nm]?.[id];
              if (!x || !x.gp) return <i key={id} className="na" style={{ height: 2 }} />;
              return <i key={id} className={x.pts === peak ? 'pk' : ''} style={{ height: `${Math.max(3, Math.round(x.pts / max * 22))}px` }} />;
            })}</span></td>
            <td>{r.gp ? round1(r.pts / r.gp).toFixed(1) : '–'}</td>
            <td className="rs-shar">{peak}</td>
          </tr>;
        })}</tbody>
      </table> : <table className="rs-lg pl">
        <thead><tr><th scope="col">שחקן</th><th scope="col">נק׳</th><th scope="col">ל-2</th><th scope="col">ל-3</th><th scope="col">עונ׳</th><th scope="col">עב׳</th><th scope="col">מש׳</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.nm}>
          {nameCell(r)}
          {cell(r, 'pts')}{cell(r, 't2')}{cell(r, 't3')}{cell(r, 'ft')}
          <td className={r.f === 0 ? 'zero' : ''}>{r.f ?? '–'}</td>
          <td>{r.gp}</td>
        </tr>)}</tbody>
      </table>}
    </div>
    <p className="rs-legendline">{tab === 'bygame' ? 'עמודה לכל משחק, מהראשון לאחרון. המשחק בשיא בצבע כהה, ומשחק שהשחקן לא שותף בו הוא פס אפור.' : tab === 'avg' ? 'ממוצע למשחק עם ספרה אחת אחרי הנקודה. מש׳ נשאר מספר שלם.' : 'סלי 2, שלשות ועונשין הם קליעות, לא ניסיונות. הנתונים מהטופס הרשמי.'}</p>
  </>;
}

/* ---------------------------------------------------------------- games */
export function SeasonGames() {
  const { games, fixtures, league, table } = useData();
  const played = usPlayedList(games, league, fixtures);
  const last = played[played.length - 1];
  const next = nextFixture(fixtures, nowText());
  const rest = next ? [...fixtures].sort((a, b) => `${a.d}T${a.t}`.localeCompare(`${b.d}T${b.t}`)).filter(f => `${f.d}T${f.t}` >= nowText() && f !== next) : [];
  const us = table.find(r => r.id === US_ID);
  const wins = played.filter(p => p.win).length, losses = played.length - wins;
  const nextRow = next ? teamByName(table, next.o) : null;
  return <>
    <header className="rs-hcard">
      <h1 id="screen-heading" tabIndex={-1}>{US}</h1>
      <p className="sub">{wins} ניצחונות, {losses} הפסדים{us?.officialRank ? ` · מקום ${us.officialRank} בליגה` : ''}</p>
    </header>
    <main>
      {next ? <section className="rs-next" aria-label="המשחק הבא">
        <div className="top"><span className="lab">המשחק הבא · {next.h ? 'בית' : 'חוץ'}</span><span className="rs-badge">{daysUntil(next.d)}</span></div>
        <h2>{next.o}</h2>
        <div className="when">{wday(next.d)} {dm(next.d)}, {next.t} · {next.v}</div>
        <div className="btns">
          {nextRow ? <ScreenLink className="rs-btn dark" to="/prep">הכנה למשחק</ScreenLink> : <span />}
          {next.a ? <a className="rs-btn light" href={`https://waze.com/ul?q=${encodeURIComponent(next.a)}&navigate=yes`} target="_blank" rel="noreferrer">ניווט</a> : <span />}
        </div>
      </section> : null}
      {last ? <section className="rs-last" aria-label="המשחק האחרון">
        <div className="res">
          <div>
            <div className="lab">המשחק האחרון · {dm(last.date)} · {last.home ? 'בית' : 'חוץ'}</div>
            <div className="txt">{last.win ? 'ניצחון' : 'הפסד'} {last.win ? 'על' : 'מול'} {last.oppName}</div>
            {last.game ? <ScreenLink className="more" to={gameURL(last.game)}>לבוקס סקור ←</ScreenLink> : null}
          </div>
          <div className="score"><span className="us">{last.usPts}</span> : <span className="them">{last.oppPts}</span></div>
        </div>
      </section> : null}
      <div className="rs-secttl">תוצאות</div>
      <div className="rs-results">
        <div className="rs-rhead" aria-hidden="true"><span /><span>אנחנו</span><span>הם</span></div>
        {[...played].reverse().map(item => {
          const body = <>
            <span className={`rs-chipw ${item.win ? 'w' : 'l'}`} aria-label={item.win ? 'ניצחון' : 'הפסד'}>{item.win ? 'נ׳' : 'ה׳'}</span>
            <span className="opp">{item.oppName}</span>
            <span className="md">{dm(item.date)} · {item.home ? 'בית' : 'חוץ'}</span>
            <span className={`num ${item.usPts >= item.oppPts ? 'win' : ''}`}>{item.usPts}</span>
            <span className={`num ${item.oppPts > item.usPts ? 'win' : ''}`}>{item.oppPts}</span>
          </>;
          return item.game
            ? <ScreenLink className="rs-rrow" key={item.key} to={gameURL(item.game)} aria-label={`${item.oppName} · נתוני המשחק המלאים`}>{body}</ScreenLink>
            : <div className="rs-rrow" key={item.key}>{body}</div>;
        })}
      </div>
      {rest.length ? <><div className="rs-secttl">משחקים נוספים</div>
        <div className="rs-ups">
          {rest.map(f => {
            const row = teamByName(table, f.o);
            const body = <><span className="rd">מחזור {f.r}</span><span className="opp">{f.o} · {f.h ? 'בית' : 'חוץ'}</span><span className="dt">{wday(f.d)} {dm(f.d)}</span></>;
            return row ? <ScreenLink className="rs-uprow" key={`${f.d}-${f.o}`} to={`/league/${row.id}`} aria-label={`${f.o} · כל המשחקים שלה העונה`}>{body}</ScreenLink> : <div className="rs-uprow" key={`${f.d}-${f.o}`}>{body}</div>;
          })}
        </div></> : null}
    </main>
  </>;
}
