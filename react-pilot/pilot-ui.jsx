import React, { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { production, trackNavigation } from './analytics.js';
import { TABS, round1, createNavigationTracker, balanceTone } from './pilot-data.js';
import { photoURL, initialsOf } from './players.js';
export const Data = createContext(null);
export const useData = () => useContext(Data);
const savedScroll = new Map();
try { for (const [key, value] of JSON.parse(sessionStorage.getItem('yaffo-pilot-scroll') || '[]')) if (typeof key === 'string' && Number.isFinite(value) && value >= 0) savedScroll.set(key, value); } catch { /* Refresh restoration is optional when storage is unavailable. */ }
window.addEventListener('pagehide', () => { try { sessionStorage.setItem('yaffo-pilot-scroll', JSON.stringify([...savedScroll].slice(-100))); } catch { /* Navigation still works with storage blocked. */ } });
let pendingScroll = null;
const gamePart = pathname => pathname.match(/^\/games\/([^/]+)\//)?.[1];
const recordNavigation = createNavigationTracker(trackNavigation);

export function ScreenLink({ to, children, ...props }) {
  const location = useLocation();
  function prepare(event) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    savedScroll.set(location.key, window.scrollY);
    pendingScroll = window.scrollY;
    const root = document.getElementById('route-body');
    if (root) root.style.minHeight = `${window.scrollY + innerHeight}px`;
  }
  return <Link to={to} onClick={prepare} {...props}>{children}</Link>;
}
function NavigationEffects() {
  const location = useLocation(), type = useNavigationType(), { games } = useData();
  const previous = useRef(null);
  useLayoutEffect(() => {
    const before = previous.current;
    const sameGame = gamePart(before?.pathname || '') && gamePart(before.pathname) === gamePart(location.pathname);
    let y = type === 'POP' ? savedScroll.get(location.key) || 0 : (sameGame || before?.pathname === location.pathname) ? pendingScroll ?? window.scrollY : 0;
    // The games tab opens anchored at the last-game card (its approved opening state); past results sit above it and are revealed by scrolling up. Refresh and Back/Forward still restore the saved position.
    if (location.pathname === '/games' && !(type === 'POP' && savedScroll.has(location.key))) {
      const anchor = document.getElementById('games-anchor');
      if (anchor && document.querySelector('.gpast')) y = Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - 8);
    }
    const root = document.getElementById('route-body');
    root.style.minHeight = y ? `${y + innerHeight}px` : '';
    window.scrollTo(0, y);
    if (!sameGame && type !== 'POP') document.getElementById('screen-heading')?.focus({ preventScroll: true });
    pendingScroll = null;
    previous.current = location;
    savedScroll.set(location.key, y);
    const onScroll = () => savedScroll.set(location.key, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    const id = gamePart(location.pathname), game = games.find(g => g.id === id);
    const last = location.pathname.split('/').filter(Boolean).at(-1);
    const tab = game ? TABS.find(([key]) => key === last)?.[1] : ({ games: 'משחקים', players: 'שחקני העונה', team: 'קבוצה', league: 'מצב הליגה', schedule: 'לוח המשחקים' }[last]);
    if (tab && (!id || game)) { document.title = `${tab}${game ? ` · מול ${game.opponent.n} · ${game.d}` : ' · הפועל יפו צעירים'}${production ? '' : ' · פיילוט'}`; recordNavigation({ game, tab }); }
    return () => window.removeEventListener('scroll', onScroll);
  }, [location, type, games]);
  useEffect(() => { const old = history.scrollRestoration; history.scrollRestoration = 'manual'; return () => { history.scrollRestoration = old; }; }, []);
  return null;
}
// Lucide-style stroke icons for the season tab bar. They inherit the link color,
// so the active tab renders in the terracotta accent and inactive tabs stay muted.
function NavIcon({ children }) {
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
}
const NAV_SCREENS = [
  ['games', 'משחקים', <NavIcon key="games"><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M3 12h18" /><path d="M4.7 5.7c2.6 1.6 4.2 3.8 4.2 6.3s-1.6 4.7-4.2 6.3" /><path d="M19.3 5.7c-2.6 1.6-4.2 3.8-4.2 6.3s1.6 4.7 4.2 6.3" /></NavIcon>],
  ['players', 'שחקני העונה', <NavIcon key="players"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></NavIcon>],
  ['team', 'קבוצה', <NavIcon key="team"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" /></NavIcon>],
  ['league', 'ליגה', <NavIcon key="league"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21 1.18.54 2.03 2.03 2.03 5" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></NavIcon>],
];
export function AppShell() {
  const location = useLocation();
  return <><NavigationEffects />{!production && <div className="pilot-note">פיילוט לבדיקה · React וניווט חדש · ללא שליחת נתוני מדידה</div>}<div id="route-body"><Outlet /></div><nav className="nav" aria-label="ניווט העונה">{NAV_SCREENS.map(([path, label, icon]) => <ScreenLink key={path} to={`/${path}`} aria-current={location.pathname.startsWith(`/${path}`) ? 'page' : undefined}>{icon}{label}</ScreenLink>)}</nav></>;
}
export function Comparison({ label, a, b, teamA, teamB, displayA, displayB, low = false }) {
  const total = a + b || 1, winner = a === b ? 0 : (a > b) !== low ? 1 : 2;
  return <div className="cmp"><div className="l" style={{ color: winner === 1 ? teamA.col : 'var(--mut)', fontWeight: winner === 1 ? 900 : undefined, fontSize: winner === 1 ? 19 : undefined }}>{displayA ?? round1(a)}</div><div><div className="c">{label}</div><div className="bar"><span style={{ width: `${a / total * 100}%`, background: teamA.hex }} /><span style={{ width: `${b / total * 100}%`, background: teamB.hex }} /></div></div><div className="l" style={{ color: winner === 2 ? teamB.col : 'var(--mut)', fontWeight: winner === 2 ? 900 : undefined, fontSize: winner === 2 ? 19 : undefined }}>{displayB ?? round1(b)}</div></div>;
}
export function NotFound() { return <main className="card"><h1 id="screen-heading" tabIndex={-1}>המסך לא נמצא</h1><p>הקישור אינו מזהה משחק או מסך קיים.</p><ScreenLink to="/games">חזרה למשחקים</ScreenLink></main>; }

// Win/loss balance: green with more wins, red with more losses, grey when level or no games. Text always shows the record, color is not the only signal.
export function Balance({ row }) {
  if (!row) return null;
  const tone = balanceTone(row);
  return <span className={`bal ${tone}`} dir="ltr" aria-label={`${row.w} ניצחונות, ${row.l} הפסדים`}>{row.w}-{row.l}</span>;
}
export function Form({ form, max = 5 }) {
  const last = (form || []).slice(-max);
  if (!last.length) return null;
  return <span className="fm" dir="ltr" aria-label={`${last.filter(x => x === 'W').length} ניצחונות מתוך ${last.length} האחרונים`}>{last.map((x, i) => <i key={i} className={x}>{x}</i>)}</span>;
}

// Player photo from the IBBA gallery. A player without one keeps a readable
// initials badge in the same circle, so the table stays aligned either way.
export function Avatar({ name, big = false }) {
  const src = photoURL(name);
  return src
    ? <span className={`pav${big ? ' big' : ''}`}><img src={src} alt="" loading="lazy" decoding="async" /></span>
    : <span className={`pav ini${big ? ' big' : ''}`} aria-hidden="true">{initialsOf(name)}</span>;
}
