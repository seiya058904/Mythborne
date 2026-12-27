import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildSave, REPO_ROOT } from './v61_sim/helpers.mjs';

const [run, destination] = process.argv.slice(2);
if (!run || !destination) throw new Error('Usage: node scripts/power-study-ratings.mjs RUN.jsonl OUTPUT.json');
const { outputFiles } = await build({ stdin: { resolveDir: REPO_ROOT, contents:
  "export * from './scripts/v61_sim/engine_exports';" +
  "export { BONDS } from './src/engine/bonds';" +
  "export { formationStrength, displayFormationStrength, modelStrength, powerPoints, referenceDeityPower } from './src/engine/powerModel';" +
  "export { displayPower } from './src/engine/powerDisplayScale';" +
  "export { cardPower as calibratedCardPower, formationPower as calibratedFormationPower } from './src/engine/power';" },
  bundle: true, write: false, platform: 'node', format: 'esm' });
const e = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const [header, ...lines] = readFileSync(run, 'utf8').trimEnd().split('\n');
const study = JSON.parse(header);
if (lines.length !== study.jobs) throw new Error('Source run is incomplete');
function neighborhood(save) {
  const edits = [];
  const change = (kind, slot, id, draft) => edits.push({ kind, slot, id, draft });
  for (const [slot, id] of save.formation.entries()) {
    const owned = save.roster[id];
    change('hero-level', slot, id, {...save, roster:{...save.roster, [id]:{...owned, level:49}}});
    change('awakening', slot, id, {...save, roster:{...save.roster, [id]:{...owned, awakened:false}}});
    for (const next of e.PLAYABLE_DEITY_IDS.filter(x => !save.formation.includes(x))) {
      const formation = save.formation.with(slot, next);
      change('hero-swap', slot, next, {...save, formation});
    }
    for (let other=slot+1; other<save.formation.length; other++) {
      const formation = save.formation.with(slot, save.formation[other]).with(other, id);
      change('position', slot, other, {...save, formation});
    }
  }
  for (const [slot, id] of save.equippedTreasures.entries()) {
    const owned = save.treasures[id];
    change('relic-level', slot, id, {...save, treasures:{...save.treasures, [id]:{...owned, level:19}}});
    for (const next of e.ALL_TREASURE_IDS.filter(x => !save.equippedTreasures.includes(x)))
      change('relic-swap', slot, next, {...save, equippedTreasures:save.equippedTreasures.with(slot, next)});
  }
  for (let slot=0; slot<save.deckScrolls.length; slot++)
    for (const next of e.ALL_SCROLL_IDS.filter(x => !save.deckScrolls.includes(x)))
      change('scroll-swap', slot, next, {...save, deckScrolls:save.deckScrolls.with(slot,next)});
  const score = strength => e.displayPower(e.powerPoints(strength),'formation');
  const base=e.modelStrength(save), exact=e.formationStrength(save);
  return edits.map(({kind,slot,id,draft}) => {
    const generic=e.modelStrength(draft), hard=e.formationStrength(draft), blended=e.displayFormationStrength(draft);
    return { kind,slot,id, previous:score(exact), display:score(blended),
      formerBoundary:Math.abs((hard-generic)-(exact-base)),
      currentBoundary:Math.abs((blended-generic)-(exact-base)),
      formerDisplayBoundary:Math.abs(score(hard)/score(exact)-score(generic)/score(base)),
      currentDisplayBoundary:Math.abs(score(blended)/score(exact)-score(generic)/score(base)) };
  });
}

const audited = [];
const groups = lines.map(line => JSON.parse(line)).sort((a,b) => a.index-b.index).map(({row}) => {
  const saves = row.builds.map(spec => buildSave(e, spec));
  const legacy = saves.map((save, i) => {
    const power = e.formationPower(save);
    const disabled = e.BONDS.find(b => b.id === row.builds[i].disabledBond);
    return power.total - (disabled ? power.characterBonds.find(b => b.name === disabled.name)?.score ?? 0 : 0);
  });
  const equivalent = saves.map((save, i) => e.powerPoints(e.formationStrength(save, row.builds[i].disabledBond)));
  const modelEquivalent = saves.map((save, i) => e.powerPoints(e.modelStrength(save, row.builds[i].disabledBond)));
  const blendedEquivalent = saves.map((save, i) => e.powerPoints(e.displayFormationStrength(save, row.builds[i].disabledBond)));
  const live = saves.map((save, i) => e.calibratedFormationPower(save, row.builds[i].disabledBond).total);
  if (row.group.startsWith('field:') && row.precise && saves.every(s => s.formation.filter(Boolean).length === 6))
    saves.forEach((save, variant) => audited.push({group:row.group, variant, edits:neighborhood(save)}));
  return { group: row.group, seed: row.seed, legacy, equivalent, modelEquivalent, blendedEquivalent, live };
});
const catalogue = [['deity',e.PLAYABLE_DEITY_IDS],['treasure',e.ALL_TREASURE_IDS],['scroll',e.ALL_SCROLL_IDS]]
  .flatMap(([kind, ids]) => ids.flatMap(id => {
    const configs = kind === 'deity' ? [[1,1,'none'],[25,10,'none'],[50,20,'none'],[50,20,'all']]
      : kind === 'treasure' ? [[1,1,'none'],[50,20,'none']] : [[1,1,'none']];
    return configs.map(([heroLevel,treasureLevel,awakenedMode]) => {
      const save = buildSave(e,{formation:[],treasures:[],scrolls:[],heroLevel,treasureLevel,awakenedMode});
      return { kind,id,name:study.names[id], level:kind==='deity'?heroLevel:kind==='treasure'?treasureLevel:null,
        awakened:kind==='deity'&&awakenedMode==='all', legacy:e.cardPower(save,kind,id).total,
        equivalent:kind==='deity'?e.referenceDeityPower(save.roster[id]):null,
        live:e.calibratedCardPower(save,kind,id).total };
    });
  }));
writeFileSync(destination, JSON.stringify({ source: study.fingerprint, catalogue, groups, audited }, null, 2) + '\n', { flag:'wx' });
