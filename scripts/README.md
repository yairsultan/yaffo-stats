# league.json refresh

`league.json` holds the schedule and results plus official rank and league points for IBBA ליגה ב׳ תל אביב, season 2026/27.

Use the official public SportsPress `teams` and `events` endpoints with `seasons=119888&leagues=119907`, one request per month for the events. Read the official rank and league points from the current league page https://ibasketball.co.il/league/2026-16/ (`.sp-league-table`). Use a browser when required by the site. Save a single `raw.json` with `names` (team-ID to exact name), `games` (existing event schema `{id,d,t,h,a,hs,as,s}`), and `standings` (ten rows of `{name,rank,pts,gp,w,l}`). Read the rank cells themselves; don't re-sort or infer tie-breaks from score difference. The current page's table cells have classes `data-name`, `data-rank`, `data-pts`, `data-gp`, `data-w`, `data-l`.

    node scripts/update-league.mjs raw.json

The script matches each official team name to the corresponding ID and verifies that the complete, unique ranks and W/L totals match that refresh's result dataset. If the two IBBA sources are temporarily out of sync, or the table is missing or incomplete, the script fails before writing. Check the sources, keep the last complete snapshot, and report the gap. Do not use guessed rank, overall point difference, or the technical-game tag to calculate league points; the published rank and points come from the official table. Technical results remain marked in `TECH_IDS` for the other site statistics.

Commit `league.json` only if the substantive data changed; a timestamp-only difference is not an update. No rebuild is needed for routine data refreshes: the site fetches `league.json` with `no-store`.

