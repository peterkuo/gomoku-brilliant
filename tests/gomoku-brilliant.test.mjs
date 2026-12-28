import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const B = require('../brilliant.js');
const AI = require('../ai.js');
const Classics = require('../classics.js');

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Zero residual gomoku-master slug across active runtime & tooling files', () => {
  const files = [
    'config.js', 'index.html', 'site.js', 'versions.js', 'sw.js',
    'manifest.webmanifest', 'sitemap.xml', 'robots.txt', 'app.js',
    'brilliant.js', 'docs/RIGHTS.md', '.github/workflows/verify.yml',
    'tools/history.mjs', 'tools/directory-names.mjs', 'tools/verify.mjs'
  ];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, /gomoku-master/i, `Residual gomoku-master found in ${f}`);
  }
  assert.match(read('versions.js'), /gomoku-brilliant-/);
});

test('GomokuBrilliant detects Renju 4-3 fork, Free-style double-three, and Counter-Four', () => {
  const s43 = B.BRILLIANT_SETUPS.find(s => s.id === 'setup-renju-43-fork');
  const st1 = B.buildSetupState(E, s43);
  const j7 = E.parseCoord('J7');
  const tac1 = B.analyzeGomokuTactics(E, st1, j7.r, j7.c);
  assert.equal(tac1.isFourThreeFork, true, 'J7 should be detected as 4-3 fork');

  const cls1 = B.classifyCandidate(E, st1, {
    r: j7.r, c: j7.c, score: 39995, winPct: 99, forcedWin: true, pv: [j7]
  }, [
    { r: j7.r, c: j7.c, score: 39995, winPct: 99, forcedWin: true },
    { r: 0, c: 0, score: 10, winPct: 51, forcedWin: false }
  ], { mode: 'prefer', ghostPlies: 4 });
  assert.equal(cls1.isBrilliant, true);
  assert.equal(cls1.badge, '!!');
  assert.equal(cls1.tag, 'four_three_brilliant');

  const s33 = B.BRILLIANT_SETUPS.find(s => s.id === 'setup-free-double3');
  const st2 = B.buildSetupState(E, s33);
  const i8 = E.parseCoord('I8');
  const tac2 = B.analyzeGomokuTactics(E, st2, i8.r, i8.c);
  assert.equal(tac2.isDoubleThree, true, 'I8 should be detected as double-three in Free-style');

  const sc4 = B.BRILLIANT_SETUPS.find(s => s.id === 'setup-counter-four');
  const st3 = B.buildSetupState(E, sc4);
  const j8 = E.parseCoord('J8');
  const tac3 = B.analyzeGomokuTactics(E, st3, j8.r, j8.c);
  assert.equal(tac3.isCounterFour, true, 'J8 should be detected as defensive counter-four');
});

test('GomokuBrilliant curated setups are all valid playing states with legal hint moves', () => {
  assert.ok(B.BRILLIANT_SETUPS.length >= 6);
  for (const s of B.BRILLIANT_SETUPS) {
    const st = B.buildSetupState(E, s);
    assert.ok(st && st.status === 'playing', `${s.id} should be playing state`);
    if (s.hintMove) {
      const pt = E.parseCoord(s.hintMove);
      assert.ok(pt, `${s.id} invalid hintMove`);
      assert.equal(E.isLegalMove(st, pt.r, pt.c), true, `${s.id} hintMove ${s.hintMove} illegal`);
    }
  }
});

test('GomokuBrilliant ghost path tracks multi-ply sequence cleanly', () => {
  const st = E.createState(E.RULES.FREE);
  const pv = ['H8', 'I9', 'I8', 'G8'].map(c => E.parseCoord(c));
  const path = B.buildGhostPath(E, st, pv, 4, 0);
  assert.equal(path.length, 4);
  assert.equal(path[0].isBrilliant, true);
  assert.equal(path[1].color, E.WHITE);
  assert.equal(B.buildGhostPath(E, st, pv, 0, 0).length, 0);
});

test('GomokuAI evaluateMovesAsync returns annotated brilliant fields and supports AI styles', async () => {
  const st = B.buildSetupState(E, B.BRILLIANT_SETUPS.find(s => s.id === 'setup-renju-43-fork'));
  const res = await AI.evaluateMovesAsync(st, 6, { profile: 'fast', timeMs: 300, brilliantMode: 'prefer', ghostPlies: 4 });
  assert.ok(Array.isArray(res) && res.length >= 1);
  assert.ok(res[0].brilliant && typeof res[0].brilliant.badge === 'string');

  const mvMag = await AI.chooseMoveAsync(st, 4, { aiStyle: 'magician' });
  assert.ok(mvMag && Number.isInteger(mvMag.r));
  const mvSpar = await AI.chooseMoveAsync(st, 4, { aiStyle: 'sparring' });
  assert.ok(mvSpar && Number.isInteger(mvSpar.r));
  await AI.shutdown();
});

test('GomokuClassics includes tagged brilliantPlies in bounds', () => {
  const brGames = Classics.GAMES.filter(g => Array.isArray(g.brilliantPlies) && g.brilliantPlies.length > 0);
  assert.ok(brGames.length >= 8);
  for (const g of brGames) {
    for (const ply of g.brilliantPlies) {
      assert.ok(ply >= 0 && ply < g.moves.length, `${g.id} brilliantPly ${ply} out of bounds`);
    }
  }
});
