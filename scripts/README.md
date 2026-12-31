# league.json refresh

`league.json` holds the schedule and results plus official rank and league points for IBBA ליגה ב׳ תל אביב, season 2026/27.

Use the official public SportsPress `teams` and `events` endpoints with `seasons=119888&leagues=119907`, one request per month for the events. Read the official rank and league points from the current league page https://ibasketball.co.il/league/2026-16/ (`.sp-league-table`). Use a browser when required by the site. Save a single `raw.json` with `names` (team-ID to exact name), `games` (existing event schema `{id,d,t,h,a,hs,as,s}`), and `standings` (ten rows of `{name,rank,pts,gp,w,l}`). Read the rank cells themselves; don't re-sort or infer tie-breaks from score difference. The current page's table cells have classes `data-name`, `data-rank`, `data-pts`, `data-gp`, `data-w`, `data-l`.

    node scripts/update-league.mjs raw.json

The script matches each official team name to the corresponding ID and verifies that the complete, unique ranks and W/L totals match that refresh's result dataset. If the two IBBA sources are temporarily out of sync, or the table is missing or incomplete, the script fails before writing. Check the sources, keep the last complete snapshot, and report the gap. Do not use guessed rank, overall point difference, or the technical-game tag to calculate league points; the published rank and points come from the official table. Technical results remain marked in `TECH_IDS` for the other site statistics.

Commit `league.json` only if the substantive data changed; a timestamp-only difference is not an update. No rebuild is needed for routine data refreshes: the site fetches `league.json` with `no-store`.


# Scoresheet data (games.json)

Game entries in `games.json` are built by hand from the official handwritten score sheet.

- `m` lists scoring events as `cumulativeScore:jersey` in scoring order. An event's points are the difference from the previous cumulative score, so a free throw is a 1-point event.
- `end` holds the cumulative quarter ends and `pl` rows are `[jersey, "initial. surname", played, fouls]`.
- `fta` is an estimate of free-throw attempts, never an official count. Sum the shot digits in the opponent's foul marks (`P` 0, `P1` 1, `P2` 2, `T1` 1, `T2` 2, `DI2` 2, `FL` 1, `FL2` 2, `BD` 2) and explain any adjustment in `ftn`.
- `DI2` is a newer foul type in the rules: it does not count toward a player's disqualification, and its digit is the number of free throws awarded. It still counts as one foul committed, and its digit feeds the attempt estimate.
- Before publishing, cross-check the sheet's running-score column (each team's total at every event), the printed quarter totals and the official IBBA final. Where the foul marks cannot explain the running score, say so in `ftn` rather than silently adjusting.
