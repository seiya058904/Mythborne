import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(__dirname, '..', '..');
export const ENDGAME_SAVE_PATH = resolve(REPO_ROOT, 'docs', 'Mythborne-V5-Endgame.json');

export function loadEndgameTemplate() {
  return JSON.parse(readFileSync(ENDGAME_SAVE_PATH, 'utf8'));
}

/** Deterministic PRNG (Mulberry32) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Historical V6.1 thresholds for archived engines without trialStatus. */
export const AWAKEN_MIN_LEVEL = {
  gold: 30,
  prism: 40,
  origin: 45,
  legend: 50,
};

/**
 * Constructs a clean SaveSlotData at arbitrary progression checkpoint.
 * awakenedMode:
 *   - 'all': every hero awakened (for Lv50 endgame parity)
 *   - 'none': no hero awakened
 *   - 'eligible': use the selected engine's level requirement for each hero
 */
export function buildSave(engine, {
  formation,
  treasures,
  scrolls,
  heroLevel = 50,
  treasureLevel = 20,
  awakenedMode = 'all',
  customHeroLevels = null,
}) {
  const { PLAYABLE_DEITY_IDS, ALL_TREASURE_IDS, ALL_SCROLL_IDS, ASCENSIONS, growthRank } = engine;

  const roster = {};
  for (const id of PLAYABLE_DEITY_IDS) {
    const lv = customHeroLevels?.[id] ?? heroLevel;
    const rank = growthRank('deity', lv);
    let awakened = false;
    if (awakenedMode === 'all') awakened = true;
    else if (awakenedMode === 'eligible') {
      // trialStatus reports the required level even before a hero is owned.
      // An archived engine owns its own rules, never import today's overrides.
      const req = engine.trialStatus?.({ roster }, id)?.level ?? AWAKEN_MIN_LEVEL[ASCENSIONS[id]?.rank ?? 'prism'];
      awakened = lv >= req;
    }
    roster[id] = {
      id,
      level: lv,
      realm: rank - 1,
      stars: rank,
      skillLv: rank,
      awakened,
    };
  }

  const tRank = growthRank('treasure', treasureLevel);
  const treasureMap = {};
  for (const tid of ALL_TREASURE_IDS) {
    treasureMap[tid] = {
      id: tid,
      level: treasureLevel,
      refine: tRank,
    };
  }

  const form6 = Array.from({ length: 6 }, (_, i) => formation[i] ?? null);
  const rel4 = Array.from({ length: 4 }, (_, i) => treasures[i] ?? null);

  return {
    version: 5,
    slotIndex: 1,
    updatedAt: 0,
    playerName: 'Sim',
    gold: 999999,
    jade: 99999,
    daoSource: 99,
    freePacks: { bronze: 0, epic: 0, primordial: 0 },
    freeTreasurePacks: { postnatal: 0, innate: 0, chaos_vault: 0 },
    pityEpic: 0,
    pityLegend: 0,
    treasurePitySupreme: 0,
    treasurePityChaos: 0,
    roster,
    formation: form6,
    treasures: treasureMap,
    equippedTreasures: rel4,
    unlockedScrolls: [...ALL_SCROLL_IDS],
    deckScrolls: scrolls.slice(0, 4),
    presets: [],
    clearedStages: [],
    claimedRewards: [],
    endlessFloor: 1,
    totalPulls: 0,
    totalTreasurePulls: 0,
    totalBattles: 0,
    totalWins: 0,
    starterGranted: true,
  };
}

/** Resolve stage spec: either campaign stageId ('2-3','3-3','4-3','5-3') or endless floor number */
export function resolveStage(engine, stageSpec) {
  if (typeof stageSpec === 'number') {
    return engine.buildEndlessStage(stageSpec);
  }
  if (typeof stageSpec === 'string' && stageSpec.startsWith('endless-')) {
    return engine.buildEndlessStage(Number(stageSpec.slice('endless-'.length)));
  }
  const found = engine.CAMPAIGN_STAGES.find((s) => s.id === stageSpec);
  if (!found) throw new Error(`Unknown stageSpec: ${stageSpec}`);
  return found;
}

/** Extract compact battle summary + per-hero stats from a finished BattleState */
export function summarizeBattle(engine, result) {
  const { state, winner, rounds, avgHpPct } = result;
  const pUnits = state.units.filter((u) => u.team === 'player');
  const aliveCount = pUnits.filter((u) => u.alive).length;
  const timeout = winner === 'enemy' && rounds >= engine.ROUND_LIMIT && aliveCount > 0;

  // Detect Nuwa's initial Heartlink target using exact engine corePressure formula
  let heartlinkTarget = null;
  const nuwa = pUnits.find((u) => u.deityId === 'nuwa');
  if (nuwa) {
    let best = 0;
    for (const u of pUnits) {
      if (u === nuwa) continue;
      const p = engine.corePressure(u.deityId, u.atk, u.crit, u.critDmg, u.skillLv);
      if (p > best) {
        best = p;
        heartlinkTarget = u.deityId;
      }
    }
  }
  const endHeartlinkUnit = pUnits.find((u) => u.statuses.some((s) => s.kind === 'heartlink'));

  const units = {};
  for (const u of pUnits) {
    units[u.deityId] = {
      slot: u.slot,
      alive: u.alive ? 1 : 0,
      hpPct: Math.round((u.hp / Math.max(1, u.maxHp)) * 1000) / 10,
      dealt: u.statsDealt,
      taken: u.statsTaken,
      healed: u.statsHealed,
      shielded: u.statsShielded,
      guarded: u.statsGuarded ?? 0,
      assist: u.statsAssist ?? 0,
      control: u.statsControl ?? 0,
      exclusiveCasts: u.exclusiveCasts,
    };
  }

  return {
    won: winner === 'player' ? 1 : 0,
    rounds,
    avgHpPct,
    aliveCount,
    timeout: timeout ? 1 : 0,
    cardsPlayed: state.totalCardsPlayed,
    exclusivesPlayed: state.totalExclusivesPlayed,
    reactions: state.totalReactionsTriggered,
    heartlinkTarget,
    endHeartlinkTarget: endHeartlinkUnit?.deityId ?? null,
    units,
  };
}

/** Statistical utilities */
export function wilsonCI(wins, n, z = 1.96) {
  if (n <= 0) return { p: 0, lo: 0, hi: 0 };
  const p = wins / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / denom;
  return {
    p: Math.round(p * 10000) / 10000,
    lo: Math.round(Math.max(0, center - half) * 10000) / 10000,
    hi: Math.round(Math.min(1, center + half) * 10000) / 10000,
  };
}

export function pearson(xs, ys) {
  const n = xs.length;
  if (n < 2) return 0;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  return den === 0 ? 0 : Math.round((num / den) * 10000) / 10000;
}

export function spearman(xs, ys) {
  const rank = (arr) => {
    const idx = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const out = new Array(arr.length);
    for (let i = 0; i < idx.length; ) {
      let j = i;
      while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j++;
      const r = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) out[idx[k].i] = r;
      i = j + 1;
    }
    return out;
  };
  return pearson(rank(xs), rank(ys));
}

export function r2(x) {
  return Math.round(x * 100) / 100;
}
export function r4(x) {
  return Math.round(x * 10000) / 10000;
}
