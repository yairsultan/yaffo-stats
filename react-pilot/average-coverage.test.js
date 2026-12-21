import test from 'node:test';
import assert from 'node:assert/strict';
import { teamProfile, leagueTable, teamLeagueBenchmark } from './pilot-data.js';

test('missing detail affects only shot and foul denominators; technical result affects only standings', () => {
  const teams = [{id: 1, name: 'A'}, {id: 2, name: 'B'}, {id: 3, name: 'C'}];
  const games = [{d:'1', h:1, a:2, hs:65, as:60}, {d:'2', h:3, a:1, hs:72, as:55}, {d:'3', h:1, a:2, hs:8, as:42, tech:true}, {d:'4', h:1, a:2, hs:0}];
  const league = {teams, games};
  const swish = {games:{'1|1|2':{ h:[12,16,7,17], a:[12,15,6,18] },'3|1|2':{ h:[0,4,0,9], a:[5,14,3,4] }}};
  const a = teamProfile(league,swish,1), c = teamProfile(league,swish,3);
  assert.deepEqual([a.scoreN,a.n,a.pts,a.ptsA,a.ft,a.fouls],[2,1,60,66,12,17]);
  assert.deepEqual([c.scoreN,c.n,c.pts,c.ptsA,c.ft],[1,0,72,55,null]);
  const row = leagueTable(league).find(r=>r.id===1);
  assert.deepEqual([row.gp,row.agp,row.w,row.l,row.papg,row.pa], [3,2,1,2,66,174]);
});

test('Savyon uses official 47 versus Bnei Yehuda without changing the 46-point Swish shot line', async () => {
  const { readFile } = await import('node:fs/promises');
  const [league,swish] = await Promise.all(['league','swish'].map(async p=>JSON.parse(await readFile(new URL(`../${p}.json`,import.meta.url)))));
  const game = league.games.find(g=>g.d==='2026-11-25'&&g.h===1500158&&g.a===881019);
  const stats=swish.games['2026-11-25|1500158|881019'].h;
  assert.equal(stats[0]+2*stats[1]+3*stats[2],46);
  assert.equal(teamProfile({games:[game]},swish,1500158).pts,47);
  assert.equal(teamProfile({games:[game]},swish,881019).ptsA,47);
  assert.equal(leagueTable({...league,games:[game]}).find(r=>r.id===1500158).ppg,47);
});


test('team-versus-league averages are weighted by eligible games, not teams', () => {
  const teams = [1,2,3,4].map(id=>({id}));
  const league = {teams, games: [
    {d:'1',h:1,a:2,hs:100,as:60}, {d:'2',h:1,a:3,hs:80,as:50},
    {d:'3',h:1,a:2,hs:42,as:8,tech:true}, {d:'4',h:3,a:4},
  ]};
  const swish = {games:{'1|1|2':{h:[8,28,12,20],a:[8,20,4,12]},
    '2|1|3':{h:[null,16,10,13],a:[4,20,2,17]},
    '3|1|2':{h:[0,21,0,25],a:[0,4,0,18]}}};
  const a=teamLeagueBenchmark(league,swish,1), c=teamLeagueBenchmark(league,swish,3);
  assert.deepEqual([a.scoreGames,a.detailGames,a.team.scoreN,a.team.n],[2,1,2,1]);
  assert.deepEqual([a.baseline.pts,a.baseline.ptsA,a.baseline.p3,a.baseline.fouls],[72.5,72.5,8,16]);
  assert.deepEqual([c.team.pts,c.team.p3,c.baseline.p3],[50,null,8]);
  assert.equal(teamLeagueBenchmark(league,swish,4).team,null);
  assert.equal(teamLeagueBenchmark(league,null,1).baseline.p3,null);
});
