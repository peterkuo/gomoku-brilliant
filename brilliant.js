'use strict';

// Gomoku / Renju Brilliant Move Classifier, Multi-Ply Ghost-Stone Preview,
// Tactical Tension Heuristic (for Sparring AI), Curated Brilliant Setups, and Local Collection.
const GomokuBrilliant = (() => {
  const COLLECTION_KEY = 'gomoku-brilliant.collection';

  const AI_STYLES = ['normal', 'magician', 'sparring'];
  const EVAL_MODES = ['off', 'prefer', 'active', 'romantic'];

  function validAiStyle(v) {
    return AI_STYLES.includes(v) ? v : 'normal';
  }

  function validEvalMode(v) {
    return EVAL_MODES.includes(v) ? v : 'prefer';
  }

  // Analyze 4-direction line patterns created by placing `color` at (r, c) on `board`.
  function analyzePointPatterns(E, board, r, c, color, rule) {
    const { SIZE, EMPTY, DIRS, inBounds } = E;
    const idx = r * SIZE + c;
    const saved = board[idx];
    board[idx] = color;

    let makesFive = false;
    let live4 = 0;
    let rush4 = 0;
    let live3 = 0;

    for (let d = 0; d < 4; d++) {
      const dr = DIRS[d][0];
      const dc = DIRS[d][1];
      let neg = 0, pos = 0;
      let nr = r - dr, nc = c - dc;
      while (inBounds(nr, nc) && board[nr * SIZE + nc] === color) { neg++; nr -= dr; nc -= dc; }
      const negOpen = inBounds(nr, nc) && board[nr * SIZE + nc] === EMPTY;
      let pr = r + dr, pc = c + dc;
      while (inBounds(pr, pc) && board[pr * SIZE + pc] === color) { pos++; pr += dr; pc += dc; }
      const posOpen = inBounds(pr, pc) && board[pr * SIZE + pc] === EMPTY;

      const run = 1 + neg + pos;
      if (run >= 5) {
        if (!(rule === E.RULES.RENJU && color === E.BLACK && run > 5)) {
          makesFive = true;
        }
      } else if (run === 4) {
        if (negOpen && posOpen) live4++;
        else if (negOpen || posOpen) rush4++;
      } else if (run === 3) {
        if (negOpen && posOpen) {
          // Check jump-4 extension on either end for true open three
          const n2r = nr - dr, n2c = nc - dc;
          const p2r = pr + dr, p2c = pc + dc;
          const n2Empty = inBounds(n2r, n2c) && board[n2r * SIZE + n2c] === EMPTY;
          const p2Empty = inBounds(p2r, p2c) && board[p2r * SIZE + p2c] === EMPTY;
          if (n2Empty || p2Empty) live3++;
        }
      } else if (run <= 2) {
        // Check split-four (e.g. X_XXX or XX_XX) or jump-three (X_XX with both outer ends open)
        if (negOpen) {
          let ext = 0, rr = nr - dr, cc = nc - dc;
          while (inBounds(rr, cc) && board[rr * SIZE + cc] === color) { ext++; rr -= dr; cc -= dc; }
          if (ext > 0) {
            if (run + ext >= 4) rush4++;
            else if (run + ext === 3 && posOpen && inBounds(rr, cc) && board[rr * SIZE + cc] === EMPTY) live3++;
          }
        }
        if (posOpen) {
          let ext = 0, rr = pr + dr, cc = pc + dc;
          while (inBounds(rr, cc) && board[rr * SIZE + cc] === color) { ext++; rr += dr; cc += dc; }
          if (ext > 0) {
            if (run + ext >= 4) rush4++;
            else if (run + ext === 3 && negOpen && inBounds(rr, cc) && board[rr * SIZE + cc] === EMPTY) live3++;
          }
        }
      }
    }

    board[idx] = saved;
    return { makesFive, live4, rush4, live3 };
  }

  function analyzeGomokuTactics(E, state, r, c) {
    const out = {
      makesFive: false,
      makesLive4: false,
      rush4Count: 0,
      live3Count: 0,
      isFourThreeFork: false,
      isDoubleThree: false,
      isDoubleFour: false,
      blocksOppThreat: false,
      isCounterFour: false,
      isQuietKiller: false
    };
    if (!state || state.status !== 'playing' || !E.isLegalMove(state, r, c)) return out;
    const me = state.turn;
    const opp = E.oppOf(me);
    const board = new Uint8Array(state.board);
    const own = analyzePointPatterns(E, board, r, c, me, state.rule);
    const oppPat = analyzePointPatterns(E, board, r, c, opp, state.rule);

    out.makesFive = own.makesFive;
    out.makesLive4 = own.live4 >= 1;
    out.rush4Count = own.rush4;
    out.live3Count = own.live3;
    out.isFourThreeFork = (own.rush4 >= 1 && own.live3 >= 1) || own.live4 >= 1;
    out.isDoubleThree = own.live3 >= 2;
    out.isDoubleFour = own.rush4 >= 2;
    out.blocksOppThreat = oppPat.makesFive || oppPat.live4 >= 1 || oppPat.rush4 >= 1 || oppPat.live3 >= 1;
    out.isCounterFour = out.blocksOppThreat && (own.rush4 >= 1 || own.live4 >= 1);
    out.isQuietKiller = !own.makesFive && own.live4 === 0 && own.rush4 === 0 && own.live3 === 0;
    return out;
  }

  // Build multi-ply ghost-stone preview sequence along PV [{r, c}, ...].
  function buildGhostPath(E, state, pvMoves, maxPlies = 4, brilliantPlyIdx = 0) {
    const cap = Math.max(0, Math.min(4, Number(maxPlies) || 0));
    if (cap === 0 || !Array.isArray(pvMoves) || pvMoves.length === 0) return [];
    const sim = E.cloneState(state);
    const steps = [];
    for (let i = 0; i < pvMoves.length && steps.length < cap; i++) {
      const m = pvMoves[i];
      if (!m || !E.inBounds(m.r, m.c) || sim.status !== 'playing') break;
      const color = sim.turn;
      if (!E.isLegalMove(sim, m.r, m.c)) break;
      const res = E.applyMove(sim, m.r, m.c);
      if (!res.ok) break;
      steps.push({
        ply: steps.length + 1,
        r: m.r,
        c: m.c,
        color,
        isBrilliant: steps.length === brilliantPlyIdx
      });
    }
    return steps;
  }

  // Classify a single candidate move for Gomoku/Renju brilliance (!! / ◇ / ⚠).
  function classifyCandidate(E, state, cand, allCands, opts = {}) {
    const mode = validEvalMode(opts.mode || 'prefer');
    if (!cand || !E.inBounds(cand.r, cand.c)) {
      return { isBrilliant: false, badge: '', tag: '', score: 0, ghostPath: [], tactics: null };
    }

    const best = allCands[0] || cand;
    const second = allCands.find(x => x.r !== cand.r || x.c !== cand.c) || null;
    const bestScore = Number.isFinite(best.score) ? best.score : 0;
    const candScore = Number.isFinite(cand.score) ? cand.score : 0;
    const scoreLoss = Math.max(0, bestScore - candScore);
    const winLoss = Math.max(0, (best.winPct || 50) - (cand.winPct || 50));
    const gap = second ? (candScore - (Number.isFinite(second.score) ? second.score : 0)) : 0;
    const winGap = second ? ((cand.winPct || 50) - (second.winPct || 50)) : 0;
    const tactics = cand.tactics || analyzeGomokuTactics(E, state, cand.r, cand.c);
    const pv = Array.isArray(cand.pv) && cand.pv.length > 0 ? cand.pv : [{ r: cand.r, c: cand.c }];
    const ghostPlies = opts.ghostPlies === undefined ? 4 : opts.ghostPlies;

    const isTop = (cand.r === best.r && cand.c === best.c) || (winLoss <= 3 && scoreLoss <= 80);

    let tag = '';
    let badge = '';
    let isBrilliant = false;
    let score = 0;

    if (isTop && !tactics.makesFive) {
      if (tactics.isQuietKiller && (cand.forcedWin || (winGap >= 14 && cand.winPct >= 75))) {
        tag = 'quiet_vcf_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 99;
      } else if (tactics.isFourThreeFork) {
        tag = 'four_three_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 97;
      } else if (tactics.isCounterFour && (cand.forcedWin || winGap >= 10 || cand.winPct >= 62)) {
        tag = 'counter_four_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 96;
      } else if (tactics.isDoubleThree || tactics.isDoubleFour) {
        tag = 'double_threat_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 94;
      } else if (cand.forcedWin) {
        tag = 'vcf_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 93;
      } else if (tactics.blocksOppThreat && (winGap >= 20 || gap >= 400)) {
        tag = 'only_defense_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 91;
      }
    }

    // Active / Romantic setup modes (strict safety floor — never ignore immediate opponent win)
    if (!isBrilliant && !tactics.makesFive && (mode === 'active' || mode === 'romantic')) {
      const maxWinLoss = mode === 'romantic' ? 14 : 6;
      const throwsForcedWin = Boolean(best.forcedWin && !cand.forcedWin);
      const throwsWin = ((best.winPct || 50) >= 75 && (cand.winPct || 50) < 50);
      const deadLoss = (cand.winPct || 50) <= 15;
      const hasSpark = tactics.rush4Count >= 1 || tactics.live3Count >= 1 || tactics.isCounterFour || tactics.isQuietKiller;

      if (!throwsForcedWin && !throwsWin && !deadLoss && winLoss <= maxWinLoss && hasSpark) {
        if (mode === 'romantic' && winLoss > 6) {
          tag = 'trap_brilliant';
          badge = '⚠';
          score = 72;
        } else {
          tag = 'setup_brilliant';
          badge = '◇';
          score = 78;
        }
      }
    }

    const showGhost = (isBrilliant || badge === '◇' || badge === '⚠') && mode !== 'off';
    const ghostPath = showGhost ? buildGhostPath(E, state, pv, ghostPlies, 0) : [];

    return {
      isBrilliant,
      badge,
      tag,
      score,
      winLoss,
      gap,
      ghostPath,
      tactics
    };
  }

  function annotateAndOrder(E, state, candidates, opts = {}) {
    const mode = validEvalMode(opts.mode || 'prefer');
    const ghostPlies = opts.ghostPlies === undefined ? 4 : opts.ghostPlies;
    const enriched = candidates.map(c => ({ ...c, tactics: analyzeGomokuTactics(E, state, c.r, c.c) }));
    const annotated = enriched.map(c => ({
      ...c,
      brilliant: classifyCandidate(E, state, c, enriched, { mode, ghostPlies })
    }));

    if (mode === 'off') return annotated;

    const bestKey = annotated[0] ? `${annotated[0].r},${annotated[0].c}` : '';
    const ordered = annotated.slice().sort((a, b) => {
      const aPri = a.brilliant.isBrilliant ? 3 : (a.brilliant.badge === '◇' ? 2 : (a.brilliant.badge === '⚠' ? 1 : 0));
      const bPri = b.brilliant.isBrilliant ? 3 : (b.brilliant.badge === '◇' ? 2 : (b.brilliant.badge === '⚠' ? 1 : 0));
      if (mode === 'prefer') {
        if ((aPri === 3) !== (bPri === 3)) return bPri - aPri;
      } else if (mode === 'active' || mode === 'romantic') {
        if (aPri !== bPri) return bPri - aPri;
      }
      return (b.score || 0) - (a.score || 0);
    });

    for (const c of ordered) c.isObjectiveBest = `${c.r},${c.c}` === bestKey;
    return ordered;
  }

  function tacticalTension(E, state) {
    let score = 0;
    const { SIZE, EMPTY, board } = { SIZE: E.SIZE, EMPTY: E.EMPTY, board: state.board };
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r * SIZE + c] !== EMPTY) continue;
        // Quick neighborhood check
        let near = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr, cc = c + dc;
            if (E.inBounds(rr, cc) && board[rr * SIZE + cc] !== EMPTY) near++;
          }
        }
        if (near >= 2) score += near;
      }
    }
    return score;
  }

  // Curated 15x15 Gomoku / Renju Brilliant Setups (available inside Endgame Setup bar)
  const BRILLIANT_SETUPS = [
    {
      id: 'setup-renju-43-fork',
      rule: 'renju',
      turn: 1,
      black: ['H8', 'I8', 'H9', 'G7', 'H7', 'I7'],
      white: ['F7', 'J9', 'G8', 'J10', 'K10', 'F9'],
      hintMove: 'J7',
      title: {
        en: '!! Renju Legal 4-3 Fork (J7)',
        'zh-TW': '!! 連珠經典四三殺（J7）',
        'zh-CN': '!! 连珠经典四三杀（J7）',
        ja: '!! 連珠・合法四三の決め手（J7）'
      }
    },
    {
      id: 'setup-free-double3',
      rule: 'free',
      turn: 1,
      black: ['H8', 'I9', 'G8', 'I7'],
      white: ['G9', 'F9', 'E9', 'D9'],
      hintMove: 'I8',
      title: {
        en: '!! Free-style Double-Three Fork (I8)',
        'zh-TW': '!! 自由規則雙活三絕殺（I8）',
        'zh-CN': '!! 自由规则双活三绝杀（I8）',
        ja: '!! 自由ルール・三三必殺（I8）'
      }
    },
    {
      id: 'setup-counter-four',
      rule: 'renju',
      turn: 2,
      black: ['H8', 'I8', 'G8', 'F7'],
      white: ['J9', 'J10', 'J11', 'F8'],
      hintMove: 'J8',
      title: {
        en: '!! Defensive Counter-Four (J8)',
        'zh-TW': '!! 防禦兼反沖四奪先手（J8）',
        'zh-CN': '!! 防御兼反冲四夺先手（J8）',
        ja: '!! 受けつつ反撃の四（J8）'
      }
    },
    {
      id: 'setup-vcf-chain',
      rule: 'renju',
      turn: 1,
      black: ['H8', 'I8', 'J8', 'H9', 'I10', 'G7'],
      white: ['G8', 'K8', 'H7', 'F6', 'J11', 'I9'],
      hintMove: 'J7',
      title: {
        en: '!! Continuous VCF Attack (J7)',
        'zh-TW': '!! 詰連珠：連續沖四算殺（J7）',
        'zh-CN': '!! 诘连珠：连续冲四算杀（J7）',
        ja: '!! 詰連珠・四追い必勝（J7）'
      }
    },
    {
      id: 'setup-kagetsu-midgame',
      rule: 'renju',
      turn: 1,
      black: ['H8', 'I8', 'G7', 'I7', 'H9'],
      white: ['I9', 'G8', 'J7', 'H7', 'H10'],
      hintMove: 'G9',
      title: {
        en: '!! Kagetsu Fierce Midgame',
        'zh-TW': '!! 花月中盤強攻（陪練起手）',
        'zh-CN': '!! 花月中盘强攻（陪练起手）',
        ja: '!! 花月中盤戦（スパーリング）'
      }
    },
    {
      id: 'setup-standard-opening',
      rule: 'free',
      turn: 1,
      black: [],
      white: [],
      hintMove: '',
      title: {
        en: 'Standard Empty 15×15 Board',
        'zh-TW': '標準空盤（15×15 開局）',
        'zh-CN': '标准空盘（15×15 开局）',
        ja: '標準15路空盤'
      }
    }
  ];

  function buildSetupState(E, setup) {
    if (!setup || ((!setup.black || !setup.black.length) && (!setup.white || !setup.white.length))) {
      return E.createState(setup && setup.rule === 'renju' ? E.RULES.RENJU : E.RULES.FREE);
    }
    return E.loadCustomPosition(
      { black: setup.black || [], white: setup.white || [] },
      setup.turn === 2 ? E.WHITE : E.BLACK,
      setup.rule === 'renju' ? E.RULES.RENJU : E.RULES.FREE
    );
  }

  // Local collection of user-saved brilliant positions (direct storage calls only for archive isolation)
  function loadCollection() {
    try {
      const raw = localStorage.getItem(COLLECTION_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.slice(0, 30) : [];
    } catch {
      return [];
    }
  }

  function saveToCollection(entry) {
    try {
      const list = loadCollection();
      const item = {
        id: 'saved-' + Date.now().toString(36),
        title: String(entry.title || 'My Brilliant').slice(0, 60),
        rule: entry.rule === 'renju' ? 'renju' : 'free',
        turn: entry.turn === 2 ? 2 : 1,
        black: Array.isArray(entry.black) ? entry.black : [],
        white: Array.isArray(entry.white) ? entry.white : [],
        savedAt: new Date().toISOString().slice(0, 10)
      };
      list.unshift(item);
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(list.slice(0, 30)));
      return item;
    } catch {
      return null;
    }
  }

  return {
    AI_STYLES,
    EVAL_MODES,
    BRILLIANT_SETUPS,
    validAiStyle,
    validEvalMode,
    analyzeGomokuTactics,
    buildGhostPath,
    classifyCandidate,
    annotateAndOrder,
    tacticalTension,
    buildSetupState,
    loadCollection,
    saveToCollection
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GomokuBrilliant;
}
