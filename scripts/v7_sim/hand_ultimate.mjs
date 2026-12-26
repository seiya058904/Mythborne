// Run after hand.mjs. This is a controlled decision test, not a natural
// encounter rate: one visible exclusive, full rage, no exchange remaining.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { buildSave, REPO_ROOT } from '../v61_sim/helpers.mjs';

const tag = process.argv[2];
if (!/^[a-z0-9_-]+$/.test(tag ?? '')) throw Error('node scripts/v7_sim/hand_ultimate.mjs TAG');
const dir = resolve(REPO_ROOT, 'output/v7/hand-' + tag);
const prior = process.argv[3] === 'prior';
const e = await import(pathToFileURL(resolve(dir,prior ? 'engineprior.mjs' : 'engine4.mjs')));
const rows = [], summary = {};

for (const actor of ['nuwa','tongtian','hong_haier','sun_wukong']) {
  const formation = ['zhu_bajie','sha_wujing','ao_bing','hou_yi',actor,'yang_jian'];
  const save = buildSave(e, { formation,
    treasures:['qian_kun_ding','chaos_bell','annihilation_mill','jade_disc_fate'],
    scrolls:['art_divine_focus','array_bagua','art_spirit_breath','guard_dinghai'] });
  const variants = actor === 'nuwa' ? ['down2','down4'] : ['field','single'];
  if (actor === 'sun_wukong') variants.push('duel');
  for (const kind of variants) for (const floor of [33,50,67,81,97]) for (let seed=1; seed<=10; seed++) {
    const {state:s} = e.createBattleState(e.buildEndlessStage(floor), save, seed);
    const unit = s.units.find(u => u.deityId === actor && u.team === 'player');
    if (!unit.awakened) throw Error('Expected awakened unit');
    const exclusive = [...s.hand,...s.drawPile].find(c => c.sourceId === actor);
    s.hand = [exclusive];
    s.drawPile = [];
    s.tuckUsedThisRound = true;
    unit.rage = 100;
    unit.plannedAction = 'ultimate';
    if (actor === 'nuwa') for (const u of s.units.slice(0, kind==='down2' ? 2 : 4)) {
      u.hp = 0;
      u.alive = false;
      u.statuses = [];
    }
    if (kind === 'single' || kind === 'duel') {
      s.enemyArray = null;
      for (const u of s.units.filter(u => u.team === 'enemy')) {
        u.statuses = [];
        if (u.slot !== 3) { u.alive = false; u.hp = 0; continue; }
        u.maxHp = u.hp = 170000;
        if (kind === 'duel') {
          unit.hp = Math.round(unit.maxHp*.22);
          u.statuses.push({kind:'duel',stacks:5,value:1,id:'duel',turns:3,sourceId:unit.uid});
        }
      }
    }
    const {sequence} = e.planAutoTurn(s);
    function actual(use) {
      const b = structuredClone(s);
      if (use && !e.playCard(b,exclusive.uid).ok) throw Error('Illegal alternative');
      const events = e.executeArenaRound(b);
      const enemies = b.units.filter(u => u.team==='enemy' && u.alive);
      return { action:events.find(x => x.type==='cast' && x.casterUid===unit.uid)?.skillKind,
        allies:b.units.filter(u => u.team==='player' && u.alive).length,
        enemies:enemies.length, enemyHp:enemies.reduce((n,u) => n+u.hp,0),
        damage:b.units.find(u => u.uid===unit.uid).statsDealt };
    }
    const natural = actual(false), special = actual(true);
    const override = sequence.includes(exclusive.uid);
    rows.push({ actor,kind,floor,seed,override,natural,special });
    const group = summary[actor+'_'+kind] ??= { eligible:0, overrides:0, natural:0, special:0, chosen:0 };
    if (natural.action !== 'ultimate' || special.action !== 'exclusive') continue;
    group.eligible++;
    group.overrides += Number(override);
    const metric = actor === 'nuwa' ? 'allies' : 'damage';
    group.natural += natural[metric];
    group.special += special[metric];
    group.chosen += (override ? special : natural)[metric];
  }
}
writeFileSync(resolve(dir,prior ? 'ultimatePrior.json' : 'ultimate.json'), JSON.stringify({summary,rows}, null, 2), {flag:'wx'});
console.table(summary);
