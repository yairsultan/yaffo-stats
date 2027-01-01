import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { QUARTERS, quarterPoints, stats, round1, parseQuarter, quarterSearch, bestPlayer, minuteAt, scoreAt, gameURL, playerDetail, playerId, usPlayedList } from './pilot-data.js';
import { useData, ScreenLink, NotFound, Avatar } from './pilot-ui.jsx';

const US_LABEL = 'יפו צעירים';
const TAB_TITLES = { overview: 'סקירה', players: 'בוקס סקור', flow: 'מהלך', court: 'מגרש' };
const TABS = [['overview', 'סקירה'], ['players', 'בוקס סקור'], ['flow', 'מהלך'], ['court', 'מגרש']];
const pct = (made, attempts) => attempts ? round1(made / attempts * 100) : 0;

function CardHead({ title, note }) {
  return <div className="rs-chtl"><span className="ttl">{title}</span>{note ? <span className="note">{note}</span> : null}</div>;
}

/* ---------------------------------------------------------------- game header */
export function GameLayout() {
  const { games, league, fixtures } = useData();
  const { gameId } = useParams();
  const location = useLocation();
  const game = games.find(g => g.id === gameId);
  const q = parseQuarter(location.search);
  const headRef = useRef(null);
  // The compact state is toggled straight on the element, outside React: no re-render while scrolling, so the
  // shrink is a pure CSS transition and cannot stutter or feed back into the scroll position.
  useEffect(() => {
    const el = headRef.current, sentinel = document.getElementById('gh-sentinel');
    if (!el || !sentinel || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => {
      el.classList.toggle('compact', !entries[0].isIntersecting);
    }, { threshold: 0, rootMargin: '-4px 0px 0px 0px' });
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);
  if (!game) return <NotFound />;
  const us = game.us, them = game.opponent;
  const score = side => (q ? quarterPoints(side, q) : side.end[3]);
  const played = usPlayedList(games, league, fixtures);
  const row = played.find(item => item.game && item.game.id === game.id);
  const home = row ? row.home : game.t[0].us;
  return <>
    <div id="gh-sentinel" aria-hidden="true" />
    <header className="gh" id="game-header" ref={headRef}>
      <div className="gh-in">
        <div className="gh-top">
          <ScreenLink className="gh-back" to="/games" aria-label="חזרה לכל המשחקים">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6" /></svg>
          </ScreenLink>
          <div className="gh-meta">
            <span className={`gh-ha ${home ? 'home' : 'away'}`}>{home ? 'בית' : 'חוץ'}</span>
            <span className="gh-date">{game.d.split("/").slice(0, 2).join(".")}</span>
          </div>
        </div>
        <div className="gh-line">
          <span className="gh-tm us">{US_LABEL}</span>
          <span className="gh-sc" id="screen-heading" tabIndex={-1} aria-label={`${score(us)} ל־${score(them)}`}>
            <b className="us">{score(us)}</b><i>:</i><b className="them">{score(them)}</b>
          </span>
          <span className="gh-tm them">{them.sh || them.n}</span>
        </div>
        <div className="gh-chips" role="group" aria-label="סינון לפי רבע">
          {[1, 2, 3, 4].map(n => <ScreenLink key={n} className="gh-chip" to={`${location.pathname}${q === n ? '' : quarterSearch(n)}`} replace aria-current={q === n ? 'true' : undefined} aria-label={`רבע ${n}, ${quarterPoints(us, n)} ל־${quarterPoints(them, n)}`}>
            <span>רבע {n}</span>
            <b dir="ltr"><em>{quarterPoints(them, n)}</em><i>:</i><em className="us">{quarterPoints(us, n)}</em></b>
          </ScreenLink>)}
        </div>
      </div>
    </header>
    <nav className="rs-gtabs" aria-label="ניווט נתוני המשחק">
      {TABS.map(([key]) => <ScreenLink key={key} to={gameURL(game, key, q)} aria-current={location.pathname.endsWith(`/${key}`) ? 'page' : undefined}>{TAB_TITLES[key]}</ScreenLink>)}
    </nav>
    <main id="game-content"><Outlet context={{ game, q }} /></main>
  </>;
}

/* ---------------------------------------------------------------- overview */
function Cmp({ label, a, b, displayA, displayB, low = false }) {
  const winner = a === b ? '' : (a > b) !== low ? 'us' : 'them';
  const total = a + b;
  return <div className="cmp2">
    <b className={`v us${winner === 'us' ? ' on' : ''}`}>{displayA ?? round1(a)}</b>
    <div className="mid">
      <span className="lab">{label}</span>
      <span className="bar" aria-hidden="true">{total ? <><i className="u" style={{ width: `${a / total * 100}%` }} /><i className="t" style={{ width: `${b / total * 100}%` }} /></> : null}</span>
    </div>
    <b className={`v them${winner === 'them' ? ' on' : ''}`}>{displayB ?? round1(b)}</b>
  </div>;
}

export function Overview() {
  const { game, q } = useOutletContext();
  const us = game.us, them = game.opponent;
  const su = stats(us.ev, q), st = stats(them.ev, q);
  const best = bestPlayer(game, q), bestUs = best.team.us;
  const fta = !q && game.fta;
  return <>
    <section className="rs-card rs-gsec" aria-label={q ? 'מוביל הרבע' : 'שחקן המשחק'}>
      <CardHead title={q ? 'מוביל הרבע' : 'שחקן המשחק'} note={bestUs ? US_LABEL : them.n} />
      <div className={`rs-lead${bestUs ? '' : ' them'}`}>
        <b className="big">{best.s.pts}</b>
        <div className="who">
          <span className="nm">{best.player.nm}</span>
          <span className="sub">מספר {best.player.n} · {bestUs ? US_LABEL : them.n}</span>
        </div>
      </div>
      <div className="rs-leadrows">
        {[['שלשות', best.s.t3], ['סלי 2', best.s.t2], ['עונשין', best.s.ft]].map(([label, n]) => <div key={label}><b>{n}</b><span>{label}</span></div>)}
      </div>
    </section>
    <section className="rs-card rs-gsec" aria-label="השוואה">
      <CardHead title="השוואה" note={QUARTERS[q]} />
      <div className="cmp2-head" aria-hidden="true"><span>אנחנו</span><span>הם</span></div>
      <div className="cmp2-body">
        <Cmp label="שלשות" a={su.t3} b={st.t3} />
        <Cmp label="סלי 2" a={su.t2} b={st.t2} />
        {fta
          ? <Cmp label="עונשין · קליעות מתוך זריקות" a={su.ft} b={st.ft} displayA={`${su.ft}/${fta[0]}`} displayB={`${st.ft}/${fta[1]}`} />
          : <Cmp label="עונשין שנקלעו" a={su.ft} b={st.ft} />}
        {fta ? <Cmp label="עונשין · אחוזים" a={pct(su.ft, fta[0])} b={pct(st.ft, fta[1])} displayA={`${pct(su.ft, fta[0])}%`} displayB={`${pct(st.ft, fta[1])}%`} /> : null}
        {!q ? <Cmp label="עבירות אישיות" a={us.fl} b={them.fl} low /> : null}
      </div>
      {fta ? <p className="rs-cmpnote">מספר הזריקות מהעונשין משוער מהטופס הרשמי.</p> : null}
    </section>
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
function FoulDots({ player }) {
  if (player.gp === 0 && !player.f?.length) return <span className="fouls-note">לא שיחק</span>;
  if (!Array.isArray(player.f)) return <span className="fouls-note">אין נתון</span>;
  const count = player.f.length;
  return <span className="fouls" aria-label={`${count} עבירות`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < count ? 'on' : ''} />)}{count > 5 ? <b>{count}</b> : null}</span>;
}
function PlayerRow({ player, v, best, keys, onOpen }) {
  return <tr>
    <td>
      <button className="rs-namebtn" onClick={onOpen} aria-label={`${player.nm} · פירוט המשחק`}>
        <span className="rs-jersey">{player.n}</span>
        <span className="rs-nmtxt">{player.nm}</span>
      </button>
    </td>
    {keys.map(k => <td key={k} className={`${k === 'pts' ? 'pts' : ''} ${v[k] === 0 ? 'zero' : ''} ${best[k] != null && v[k] === best[k] ? 'hl' : ''}`}>
      {k === 'pf' ? <FoulDots player={player} /> : v[k] ?? '–'}
    </td>)}
  </tr>;
}
function BoxTable({ team, q, sort, setSort, onOpen, them }) {
  const rows = team.pl.map(player => ({ player, v: valuesOf(player, q) }));
  const best = {};
  for (const k of ['pts', 'm2', 'm3', 'm1']) best[k] = bestOf(rows, k);
  const shown = [...rows].sort((a, b) => {
    const d = (b.v[sort.k] ?? 0) - (a.v[sort.k] ?? 0);
    return d !== 0 ? d * sort.d : a.player.n - b.player.n;
  });
  const total = key => shown.reduce((sum, r) => sum + (r.v[key] ?? 0), 0);
  const keys = ['pts', 'm2', 'm3', 'm1', 'pf'];
  return <div className="rs-card">
    <table className={`rs-bx${them ? ' them' : ''}`}>
      <thead><tr>
        <th scope="col">שחקן</th>
        {keys.map(k => <th key={k} scope="col" className={sort.k === k ? 'sorted' : ''} aria-sort={sort.k === k ? (sort.d < 0 ? 'ascending' : 'descending') : 'none'}>
          <button onClick={() => setSort(s => s.k === k ? { k, d: -s.d } : { k, d: 1 })}>{COLUMNS[k].label}{sort.k === k ? <span aria-hidden="true">{sort.d < 0 ? '▲' : '▼'}</span> : null}</button>
        </th>)}
      </tr></thead>
      <tbody>{shown.map(({ player, v }) => <PlayerRow key={player.nm} player={player} v={v} best={best} keys={keys} onOpen={() => onOpen(player, them)} />)}</tbody>
      <tfoot><tr>
        <th scope="row">סה״כ</th>
        {keys.map(k => <td key={k} className={k === 'pts' ? 'pts' : ''}>{k === 'pf' ? total('pf') : total(k)}</td>)}
      </tr></tfoot>
    </table>
  </div>;
}

export function GamePlayers() {
  const { game, q } = useOutletContext();
  const { games } = useData();
  const [side, setSide] = useState('us');
  const [sort, setSort] = useState({ k: 'pts', d: 1 });
  const [open, setOpen] = useState(null);
  const us = game.us, them = game.opponent;
  const detail = open ? playerDetail(games, open.player.nm) : null;
  return <>
    <div className="rs-ttoggle" role="group" aria-label="בחירת קבוצה">
      <button aria-pressed={side === 'us'} onClick={() => setSide('us')}>{US_LABEL}</button>
      <button className="them" aria-pressed={side === 'them'} onClick={() => setSide('them')}>{them.n}</button>
    </div>
    <div className="rs-bs">
      {side === 'us' ? <BoxTable team={us} q={q} sort={sort} setSort={setSort} onOpen={(player, isThem) => setOpen({ player, them: isThem })} /> : null}
      {side === 'them' ? <BoxTable team={them} q={q} sort={sort} setSort={setSort} onOpen={(player, isThem) => setOpen({ player, them: isThem })} them /> : null}
    </div>
    <p className="rs-legend">
      <span className="note">לחיצה על שורה פותחת את נתוני השחקן במשחק. הנתונים מהטופס הרשמי.</span>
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
        <div className="who">
          <Avatar name={player.nm} />
          <span className="jers">{player.n}</span>
          <div className="whoTxt"><div className="n">{player.nm}</div><div className="m">{isUs ? `${US_LABEL} · מספר ${player.n}` : game.opponent.n}</div></div>
        </div>
        <div className="pts"><div className="big">{s.pts}</div><div className="biglab">נקודות</div></div>
      </div>
      <div className="rs-qcols">
        {quarters.map((pts, i) => <div className="rs-qcol" key={i}>
          <b>{pts}</b>
          <div className="qb"><i style={{ height: `${Math.max(3, Math.round(pts / qmax * 40))}px` }} /></div>
          <span>רבע {i + 1}</span>
        </div>)}
      </div>
      {[['סלי 2', s.t2], ['שלשות', s.t3], ['עונשין', s.ft]].map(([label, n]) => <div className="rs-shrow" key={label}>
        <span className="lab">{label}</span><span className="val">{n}</span>
        <span className={`rs-dots${isUs ? '' : ' them'}`} aria-hidden="true">{Array.from({ length: Math.max(0, n) }, (_, i) => <i key={i} className="on" />)}</span>
      </div>)}
      <div className="rs-shrow">
        <span className="lab">עבירות</span><span className="val">{fouls ?? '–'}</span>
        <span className="rs-dots foul" aria-hidden="true">{Array.from({ length: Math.max(5, fouls ?? 0) }, (_, i) => <i key={i} className={fouls != null && i < fouls ? 'on' : ''} />)}</span>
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

/* ---------------------------------------------------------------- flow */
export function GameFlow() {
  const { game, q } = useOutletContext();
  const us = game.us, them = game.opponent;
  const [minute, setMinute] = useState(40);
  useEffect(() => setMinute(40), [game.id, q]);
  const top = Math.max(40, Math.ceil(Math.max(us.end[3], them.end[3]) / 10) * 10);
  const x = m => 26 + m / 40 * 304, y = score => 10 + 288 - score / top * 288;
  const ticks = [];
  for (let v = 0; v <= top; v += 20) ticks.push(v);
  const svg = useRef(null);
  function inspect(event) {
    const box = svg.current.getBoundingClientRect();
    setMinute(Math.max(0, Math.min(40, ((event.clientX - box.left) / box.width * 340 - 26) / 304 * 40)));
  }
  const events = [us, them].flatMap((team, index) => team.ev.filter(e => !q || e.q === q).map(event => ({ team, event, index }))).sort((a, b) => a.event.q - b.event.q || a.index - b.index || a.event.s - b.event.s);
  return <>
    <section className="rs-card rs-gsec" aria-label="מהלך המשחק">
      <CardHead title="מהלך המשחק" note={QUARTERS[q]} />
      <div className="rs-readout">
        <span className="k">דקה {Math.round(minute)}<em>משוער</em></span>
        <span className="sc"><b className="us">{us.sh} {scoreAt(us, minute)}</b><i>·</i><b className="them">{them.sh} {scoreAt(them, minute)}</b></span>
      </div>
      <div className="rs-flwrap">
        <svg ref={svg} id="fl" className="rs-flchart" viewBox="0 0 340 320" width="100%" style={{ direction: 'ltr', touchAction: 'pan-y' }} role="img" aria-label="מהלך המשחק. הזמן בתוך הרבע משוער.">
          <title>מהלך המשחק. הזמן בתוך הרבע משוער.</title>
          {q > 0 && <rect className="band" x={x((q - 1) * 10)} y="10" width="76" height="288" />}
          {ticks.map(v => <g key={v}>
            <line className="grid" x1="26" x2="330" y1={y(v)} y2={y(v)} />
            <text className="ax" x="22" y={y(v) + 3} textAnchor="end">{v}</text>
          </g>)}
          {[0, 1, 2, 3].map(i => <g key={i}>
            <line className="qsep" x1={x(i * 10)} x2={x(i * 10)} y1="10" y2="298" />
            <text className="ax" x={x(i * 10 + 5)} y="314" textAnchor="middle">רבע {i + 1}</text>
          </g>)}
          {[them, us].map(team => {
            const points = [[0, 0]];
            let pv = 0;
            for (const e of team.ev) { const m = minuteAt(e, team); points.push([m, pv], [m, e.s]); pv = e.s; }
            points.push([40, pv]);
            const path = points.map(([m, v], i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(v).toFixed(1)}`).join('');
            return <g key={team.n} className={team.us ? 'us' : 'them'}>
              <path className="line" d={path} />
              <circle className="dot" cx="330" cy={y(pv)} r="3.4" />
            </g>;
          })}
          <line className={`cursor${minute === 40 ? ' end' : ''}`} x1={x(minute)} x2={x(minute)} y1="10" y2="298" />
          <circle className="knob" cx={x(minute)} cy="10" r="5.5" />
          <rect x="26" y="10" width="304" height="288" fill="transparent" onPointerMove={inspect} onPointerDown={inspect} />
        </svg>
      </div>
      <div className="rs-flkey">
        <span><i className="u" />{US_LABEL}</span>
        <span><i className="t" />{them.n}</span>
      </div>
    </section>
    <section className="rs-card rs-gsec rs-evlist" aria-label="כל הקליעות">
      <details key={q} open={!!q}>
        <summary><span>כל הקליעות</span><b>{events.length}</b></summary>
        <div className="rows">
          {events.map(({ team, event: e }) => {
            const p = team.pl.find(player => player.n === e.p);
            return <div className={`rs-ev ${team.us ? 'us' : 'them'}`} key={`${team.n}-${e.s}`}>
              <span className="tag">{e.pts === 1 ? 'עונשין' : `+${e.pts}`}</span>
              <span className="nm">{p ? p.nm : '—'}<em>{team.sh} · מספר {e.p} · רבע {e.q}</em></span>
              <span className="run">{e.s}</span>
            </div>;
          })}
        </div>
      </details>
    </section>
  </>;
}

/* ---------------------------------------------------------------- court */
const Z3 = [27,216,27,240,273,216,273,240,27,192,273,192,27,168,273,168,27,144,273,144,27,120,273,120,27,96,273,96,140,46,162,46,118,46,184,46,96,46,206,46,140,33,162,33,74,46,118,33,184,33,228,46,27,72,273,72,96,33,206,33,52,46,250,46,140,20,162,20,74,33,228,33,118,20,184,20,96,20,206,20,30,46,52,33,272,46,250,33,74,20,228,20,30,33,52,20,272,33,250,20,30,20,272,20];
const Z2 = [146,234,146,213,166,234,166,213,126,234,126,213,146,192,186,234,186,213,166,192,126,192,106,234,106,213,186,192,206,234,106,192,146,171,206,213,166,171,126,171,86,234,86,213,206,192,186,171,106,171,86,192,226,234,226,213,146,150,166,150,206,171,126,150,226,192,66,213,86,171,186,150,106,150,66,192,226,171,206,150,146,129,166,129,86,150,66,171,126,129,246,192,186,129,106,129,226,150,246,171,206,129,66,150,86,129,146,108,166,108,126,108,246,150,226,129,186,108,106,108,66,129,206,108,86,108,146,87,166,87,226,108,126,87,186,87,106,87,206,87];
const ZFT = [133.5,119,144.5,119,155.5,119,166.5,119,133.5,130,144.5,130,155.5,130,166.5,130,133.5,141,144.5,141,155.5,141,166.5,141];
/* Shot markers: the official scoresheet gives made shots per zone, not per-shot positions, so each marker stands
   for one made shot inside its zone (corner 3s at the corners, close 2s near the rim) and the zone shade carries
   the volume. */
const pairs = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };
const ZONE_PTS = { t3: pairs(Z3), t2: pairs(Z2), ft: pairs(ZFT) };
function CourtPanel({ team, q, max }) {
  const s = stats(team.ev, q), isUs = team.us, arc = 'M35 250V170A115 115 0 0 1 265 170V250Z';
  const shade = n => (0.03 + 0.1 * n / max).toFixed(3);
  const marks = (key, n, rad = 4.6) => <g className={`mk ${key}`}>{ZONE_PTS[key].slice(0, Math.max(0, n)).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={rad} />)}</g>;
  return <div className={`rs-court ${isUs ? 'us' : 'them'}`}>
    <div className="hd"><b>{isUs ? US_LABEL : team.n}</b><span>{s.pts} נק׳</span></div>
    <svg viewBox="0 0 300 260" width="100%" style={{ direction: 'ltr' }} role="img" aria-label={`מפת קליעות ${team.n}. ${s.t3} שלשות, ${s.t2} סלי 2, ${s.ft} עונשין.`}>
      <path className="z" fillRule="evenodd" fillOpacity={shade(s.t3)} d={`M10 10H290V250H10Z ${arc}`} />
      <path className="z" fillOpacity={shade(s.t2)} d={arc} />
      <circle className="z" cx="150" cy="130" r="27" fillOpacity={shade(s.ft)} />
      <g className="ln" fill="none">
        <rect x="10" y="10" width="280" height="240" />
        <path d="M35 250V170A115 115 0 0 1 265 170V250" />
        <rect x="110" y="130" width="80" height="120" />
        <circle cx="150" cy="130" r="27" />
        <circle cx="150" cy="228" r="7" />
        <path d="M135 238H165" />
      </g>
      {marks('t3', s.t3)}
      {marks('t2', s.t2)}
      {marks('ft', s.ft, 3.7)}
    </svg>
    <div className="crt-kv">
      {[[s.t3, 'שלשות'], [s.t2, 'סלי 2'], [s.ft, 'עונשין']].map(([value, label]) => <div key={label}><b>{value}</b><span>{label}</span></div>)}
    </div>
  </div>;
}

export function GameCourt() {
  const { game, q } = useOutletContext();
  const max = Math.max(1, ...game.t.flatMap(team => { const s = stats(team.ev, q); return [s.t3, s.t2, s.ft]; }));
  return <section className="rs-card rs-gsec" aria-label="מפת קליעות">
    <CardHead title="מפת קליעות" note={QUARTERS[q]} />
    <div className="crt2">
      <CourtPanel team={game.us} q={q} max={max} />
      <CourtPanel team={game.opponent} q={q} max={max} />
    </div>
    <p className="rs-cmpnote">כל נקודה היא קליעה שנקלעה: שלשות מחוץ לקשת, סלי 2 בפנים, עונשין בעיגול. ככל שאזור כהה יותר, כך נקלעו בו יותר.</p>
  </section>;
}
