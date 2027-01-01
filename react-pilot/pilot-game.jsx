import React, { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { QUARTERS, quarterPoints, stats, round1, minuteAt, scoreAt, bestPlayer } from './pilot-data.js';

const US_LABEL = 'יפו צעירים';
const pct = (made, attempts) => attempts ? round1(made / attempts * 100) : 0;

function CardHead({ title, note }) {
  return <div className="rs-chtl"><span className="ttl">{title}</span>{note ? <span className="note">{note}</span> : null}</div>;
}

/* ---------------------------------------------------------------- overview */
function CmpRow({ label, sub, a, b, ratioA, ratioB, pctA, pctB, low = false }) {
  const total = a + b, winner = a === b ? '' : (a > b) !== low ? 'us' : 'them';
  const share = total ? a / total * 100 : 0;
  const cell = (side, ratio, value, percent) => <b className={`v ${side}${winner === side ? ' on' : ''}`}>
    {ratio ? <><span className="r">{ratio}</span><em>{percent}</em></> : value}
  </b>;
  return <div className="rs-cmprow">
    <div className="top">
      <span className="lab">{label}{sub ? <em>{sub}</em> : null}</span>
      {cell('us', ratioA, a, pctA)}
      {cell('them', ratioB, b, pctB)}
    </div>
    <div className="bar" aria-hidden="true">{total ? <><i className="u" style={{ width: `${share}%` }} /><i className="t" style={{ width: `${100 - share}%` }} /></> : null}</div>
  </div>;
}

export function Overview() {
  const { game, q } = useOutletContext();
  const us = game.us, them = game.opponent;
  const su = stats(us.ev, q), st = stats(them.ev, q);
  const pu = q ? quarterPoints(us, q) : us.end[3], pt = q ? quarterPoints(them, q) : them.end[3];
  const quarters = [1, 2, 3, 4].map(n => ({ n, u: quarterPoints(us, n), t: quarterPoints(them, n) }));
  const gap = n => quarterPoints(us, n) - quarterPoints(them, n);
  const decisive = quarters.reduce((best, x) => Math.abs(gap(x.n)) > Math.abs(gap(best)) ? x.n : best, 1);
  const peak = Math.max(1, ...quarters.flatMap(x => [x.u, x.t]));
  const best = bestPlayer(game, q), bestUs = best.team.us;
  const fta = !q && game.fta;
  const lead = pu === pt ? 'שוויון' : `יתרון ${Math.abs(pu - pt)} ל${pu > pt ? US_LABEL : them.sh}`;
  const note = q
    ? <>{QUARTERS[q]}: <b className="us">{pu}</b> מול <b className="them">{pt}</b> · {lead}</>
    : <>הרבע המכריע: <b>רבע {decisive}</b> · <b className="us">{quarters[decisive - 1].u}</b> מול <b className="them">{quarters[decisive - 1].t}</b></>;
  return <>
    <section className="rs-card rs-gsec" aria-label="רבעים">
      <CardHead title="ארבעה רבעים" />
      <div className="rs-qstrip">
        {quarters.map(x => <div className={`col${x.n === decisive ? ' hi' : ''}`} key={x.n}>
          <div className="nums">
            <b className={`us${x.u >= x.t ? ' lead' : ''}`}>{x.u}</b>
            <b className={`them${x.t > x.u ? ' lead' : ''}`}>{x.t}</b>
          </div>
          <div className="bars" aria-hidden="true">
            <i className="u" style={{ height: `${Math.max(3, Math.round(x.u / peak * 34))}px` }} />
            <i className="t" style={{ height: `${Math.max(3, Math.round(x.t / peak * 34))}px` }} />
          </div>
          <span>רבע {x.n}</span>
        </div>)}
      </div>
      <p className="rs-cmpnote">{note}</p>
    </section>
    <section className="rs-card rs-gsec" aria-label={q ? 'מוביל הרבע' : 'שחקן המשחק'}>
      <CardHead title={q ? 'מוביל הרבע' : 'שחקן המשחק'} note={bestUs ? US_LABEL : them.sh} />
      <div className={`rs-lead${bestUs ? '' : ' them'}`}>
        <b className="big">{best.s.pts}</b>
        <div className="who">
          <span className="nm">{best.player.nm}</span>
          <span className="sub">מספר {best.player.n} · {bestUs ? US_LABEL : them.sh}</span>
        </div>
      </div>
      <div className="rs-leadrows">
        {[['שלשות', best.s.t3], ['סלי 2', best.s.t2], ['עונשין', best.s.ft]].map(([label, n]) => <div key={label}><b>{n}</b><span>{label}</span></div>)}
      </div>
    </section>
    <section className="rs-card rs-gsec" aria-label="השוואה">
      <CardHead title="השוואה" note={QUARTERS[q]} />
      <div className="rs-cmphd" aria-hidden="true"><span /><span>אנחנו</span><span>הם</span></div>
      <div className="rs-cmp">
        <CmpRow label="שלשות" a={su.t3} b={st.t3} />
        <CmpRow label="סלי 2" a={su.t2} b={st.t2} />
        {fta
          ? <CmpRow label="עונשין" sub="קליעות מתוך זריקות" a={su.ft} b={st.ft} ratioA={`${su.ft}/${fta[0]}`} ratioB={`${st.ft}/${fta[1]}`} pctA={`${pct(su.ft, fta[0])}%`} pctB={`${pct(st.ft, fta[1])}%`} />
          : <CmpRow label="עונשין שנקלעו" a={su.ft} b={st.ft} />}
        {!q && <CmpRow label="עבירות אישיות" a={us.fl} b={them.fl} low />}
      </div>
      {fta ? <p className="rs-cmpnote">מספר הזריקות מהעונשין משוער מהטופס הרשמי. אחוזים לפי קליעות מתוך זריקות.</p> : null}
    </section>
  </>;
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
        <span className="sc">
          <b className="us">{us.sh} {scoreAt(us, minute)}</b>
          <i>·</i>
          <b className="them">{them.sh} {scoreAt(them, minute)}</b>
        </span>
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
function CourtPanel({ team, q, max }) {
  const s = stats(team.ev, q), isUs = team.us, arc = 'M35 250V170A115 115 0 0 1 265 170V250Z';
  const shade = n => (0.05 + 0.18 * n / max).toFixed(3);
  return <div className={`rs-court ${isUs ? 'us' : 'them'}`}>
    <div className="hd"><b>{isUs ? US_LABEL : team.n}</b><span>{s.pts} נק׳</span></div>
    <svg viewBox="0 0 300 260" width="100%" style={{ direction: 'ltr' }} role="img" aria-label={`מפת קליעות ${team.n}`}>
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
      <g textAnchor="middle">
        {[[36, s.t3, `שלשות · ${s.t3 * 3} נק׳`], [80, s.t2, `סלי 2 · ${s.t2 * 2} נק׳`], [128, s.ft, 'עונשין']].map(([ty, value, label]) => <g key={ty}>
          <text className="n" x="150" y={ty}>{value}</text>
          <text className="l" x="150" y={ty + 14}>{label}</text>
        </g>)}
      </g>
    </svg>
  </div>;
}

export function GameCourt() {
  const { game, q } = useOutletContext();
  const max = Math.max(1, ...game.t.flatMap(team => { const s = stats(team.ev, q); return [s.t3, s.t2, s.ft]; }));
  return <section className="rs-card rs-gsec" aria-label="מפת קליעות">
    <CardHead title="מפת קליעות" note={QUARTERS[q]} />
    <div className="rs-courts">
      <CourtPanel team={game.us} q={q} max={max} />
      <CourtPanel team={game.opponent} q={q} max={max} />
    </div>
    <p className="rs-cmpnote">שלושת האזורים על המגרש: שלשות, סלי 2 ועונשין. ככל שהצבע כהה יותר, כך נזרקו ונקלעו יותר באותו אזור.</p>
  </section>;
}
