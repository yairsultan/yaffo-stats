import React from 'react';
import { useParams } from 'react-router-dom';
import { round1, playerDetail, shortName } from './pilot-data.js';
import { useData, NotFound, ScreenLink, Avatar } from './pilot-ui.jsx';

const dm = d => { const [day, m] = d.split('/'); return `${Number(day)}.${Number(m)}`; };
const perGame = (total, gp) => gp ? round1(total / gp) : null;

// One player's season: the photo and totals at the top, the shooting split in the
// middle, and the game-by-game log from the scoresheets underneath.
export function PlayerScreen() {
  const { playerId } = useParams();
  const { games } = useData();
  const name = (() => { try { return decodeURIComponent(playerId || ''); } catch { return playerId || ''; } })();
  const detail = playerDetail(games, name);
  if (!detail.log.length) return <NotFound />;
  const { gp, pts, t2, t3, ft, fouls, jersey, attempts, attemptGames, log } = detail;
  const avg = gp ? pts / gp : null;
  return <>
    <header className="hero">
      <div className="top"><ScreenLink className="back" to="/players">‹ שחקני העונה</ScreenLink></div>
      <div className="phero">
        <Avatar name={name} big />
        <div>
          <h1 id="screen-heading" tabIndex={-1}>{name}</h1>
          <div className="pmeta">{jersey != null ? `#${jersey} · ` : ''}{gp ? `${round1(avg)} נק׳ למשחק` : 'טרם שיחק'}</div>
        </div>
      </div>
      <div className="rec">
        <div><b>{pts}</b><span>נקודות</span></div>
        <div><b>{gp ? round1(avg) : '–'}</b><span>ממוצע</span></div>
        <div><b>{gp}</b><span>משחקים</span></div>
      </div>
    </header>
    <main>
      <section className="card">
        <h2>קליעות</h2>
        <div className="shotrow"><span className="lbl">סלי 2</span><span className="num">{t2}</span><span className="avg">{perGame(t2, gp) ?? '–'} למשחק</span></div>
        <div className="shotrow"><span className="lbl">שלשות</span><span className="num">{t3}</span><span className="avg">{perGame(t3, gp) ?? '–'} למשחק</span></div>
        <div className="shotrow"><span className="lbl">עונשין</span><span className="num">{ft}</span><span className="avg">{perGame(ft, gp) ?? '–'} למשחק</span></div>
        <p className="note">
          נקודות: {pts} = {t2}×2 + {t3}×3 + {ft}×1.
          {attempts != null ? <> זריקות עונשין אינן מתועדות ברמת השחקן; ברמת הקבוצה נרשמו {ft} קליעות מתוך {attempts} זריקות עונשין ב־{attemptGames} משחקים <span className="est">(משוער)</span>.</> : null}
        </p>
      </section>
      <section className="card">
        <h2>משחק אחר משחק</h2>
        <div className="sc">
          <table className="gm-table">
            <thead><tr><th className="p" scope="col">תאריך</th><th className="p" scope="col">יריבה</th><th scope="col">תוצאה</th><th scope="col">נק׳</th><th scope="col">2</th><th scope="col">3</th><th scope="col">ע</th><th scope="col">עב׳</th></tr></thead>
            <tbody>{log.map(game => <tr key={game.gameId}>
              <td dir="ltr">{dm(game.date)}</td>
              <td className="p">{shortName(game.opp)}</td>
              <td><span className={game.win ? 'mk-w' : 'mk-l'} dir="ltr">{game.usPts}–{game.oppPts}</span></td>
              <td className="bg">{game.gp ? game.pts : 'לא שיחק'}</td>
              <td>{game.gp ? game.t2 : '–'}</td>
              <td>{game.gp ? game.t3 : '–'}</td>
              <td>{game.gp ? game.ft : '–'}</td>
              <td>{game.fouls ?? '–'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="note">{log.length} משחקים עם טופס משחק. משחקים ללא טופס, כמו התוצאה הטכנית מול מודיעין (28.10), אינם ברשימה.</p>
      </section>
    </main>
  </>;
}
