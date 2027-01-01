import React from 'react';
import { useParams } from 'react-router-dom';
import { round1, playerDetail } from './pilot-data.js';
import { useData, NotFound, ScreenLink, Avatar } from './pilot-ui.jsx';

const dm = d => { const [day, m] = d.split('/'); return `${Number(day)}.${Number(m)}`; };
const perGame = (total, gp) => gp ? round1(total / gp) : null;

// One player's season, built like the box-score player sheet: the photo, name and
// jersey in the header with the season points, the made shots as one dot per basket,
// the points-per-game strip, then the game-by-game log from the scoresheets.
export function PlayerScreen() {
  const { playerId } = useParams();
  const { games } = useData();
  const name = (() => { try { return decodeURIComponent(playerId || ''); } catch { return playerId || ''; } })();
  const detail = playerDetail(games, name);
  if (!detail.log.length) return <NotFound />;
  const { gp, pts, t2, t3, ft, fouls, jersey, attempts, attemptGames, log } = detail;
  const avg = gp ? pts / gp : null;
  const chrono = [...log].reverse();
  const peak = log.length ? Math.max(...log.map(g => g.pts)) : 0;
  const gmax = Math.max(1, peak);
  const shots = [['סלי 2', t2], ['שלשות', t3], ['עונשין', ft]];
  return <>
    <header className="hero rp-hero">
      <div className="top"><ScreenLink className="back" to="/players">‹ שחקנים</ScreenLink></div>
      <div className="rp-id">
        <div className="phero">
          <Avatar name={name} big />
          <div>
            <h1 id="screen-heading" tabIndex={-1}>{name}</h1>
            <div className="pmeta">{jersey != null ? `#${jersey} · ` : ''}הפועל יפו צעירים</div>
          </div>
        </div>
        <div className="rp-pts"><b>{pts}</b><span>נקודות העונה</span></div>
      </div>
      <div className="rec rp-rec">
        <div><b>{gp ? round1(avg) : '–'}</b><span>ממוצע</span></div>
        <div><b>{gp}</b><span>משחקים</span></div>
        <div><b>{peak}</b><span>שיא</span></div>
      </div>
    </header>
    <main>
      <section className="card rp-card" aria-label="נקודות בכל משחק">
        <h2 className="rp-h">נקודות בכל משחק</h2>
        <div className="rp-graph" role="img" aria-label={`נקודות בכל משחק, לפי סדר כרונולוגי. שיא ${peak}.`}>
          {chrono.map(g => <i key={g.gameId} className={g.pts === peak && peak > 0 ? 'pk' : ''} style={{ height: `${g.gp ? Math.max(3, Math.round(g.pts / gmax * 56)) : 3}px` }} title={`${dm(g.date)} · ${g.opp} · ${g.gp ? g.pts : 'לא שיחק'}`} />)}
        </div>
        <p className="rp-cap">כל משחק לפי הסדר. הפס הכהה הוא משחק השיא ({peak} נק׳).</p>
      </section>
      <section className="card rp-card" aria-label="קליעות">
        <h2 className="rp-h">קליעות</h2>
        {shots.map(([label, n]) => <div className="rp-row" key={label}>
          <span className="lab">{label}</span>
          <span className={`dots${n > 20 ? ' dense' : ''}`} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
          <span className="val"><b>{n}</b><em>{perGame(n, gp) ?? '–'} למשחק</em></span>
        </div>)}
        <div className="rp-row">
          <span className="lab">עבירות</span>
          <span className="dots foul" aria-hidden="true">{Array.from({ length: fouls ?? 0 }, (_, i) => <i key={i} />)}</span>
          <span className="val"><b>{fouls ?? '–'}</b><em>{perGame(fouls, gp) ?? '–'} למשחק</em></span>
        </div>
        <p className="rp-note">
          נקודות: {pts} = {t2}×2 + {t3}×3 + {ft}×1.
          {attempts != null ? <> זריקות עונשין אינן מתועדות ברמת השחקן; ברמת הקבוצה נרשמו {ft} קליעות מתוך {attempts} זריקות ב־{attemptGames} משחקים <span className="est">(משוער)</span>.</> : null}
        </p>
      </section>
      <section className="card rp-card" aria-label="משחק אחר משחק">
        <h2 className="rp-h">משחק אחר משחק</h2>
        <div className="rp-tblwrap">
          <table className="rp-tbl">
            <thead><tr>
              <th scope="col" className="c-date">תאריך</th>
              <th scope="col" className="c-opp">יריבה</th>
              <th scope="col" className="c-res">תוצאה</th>
              <th scope="col" className="c-pts">נק׳</th>
              <th scope="col" className="c-sm">2</th>
              <th scope="col" className="c-sm">3</th>
              <th scope="col" className="c-sm">ע</th>
              <th scope="col" className="c-f">עב׳</th>
            </tr></thead>
            <tbody>{log.map(g => <tr key={g.gameId}>
              <td className="c-date" dir="ltr">{dm(g.date)}</td>
              <td className="c-opp">{g.opp}</td>
              <td className="c-res"><span className={g.win ? 'w' : 'l'} dir="ltr">{g.usPts}–{g.oppPts}</span></td>
              <td className="c-pts">{g.gp ? g.pts : '–'}</td>
              <td className="c-sm">{g.gp ? g.t2 : '–'}</td>
              <td className="c-sm">{g.gp ? g.t3 : '–'}</td>
              <td className="c-sm">{g.gp ? g.ft : '–'}</td>
              <td className="c-f">{g.gp ? (g.fouls ?? '–') : '–'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="rp-note">{log.length} משחקים עם טופס משחק. משחקים ללא טופס, כמו התוצאה הטכנית מול מודיעין (28.10), אינם ברשימה.</p>
      </section>
    </main>
  </>;
}
