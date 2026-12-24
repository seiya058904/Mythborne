/**
 * Small frozen-roster verification. Standalone synthetic squads, real growth,
 * unchanged draws, rules, campaign and endless encounters. No tuning loop.
 *
 * $env:MYTHBORNE_AUDIT='release-26'
 * node_modules\.bin\vite-node.cmd scripts/v3_strategy_live.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { SECRET_SCROLLS } from '../src/data/scrolls';
import { TREASURES } from '../src/data/treasures';
import { advanceGrowth } from '../src/engine/progression';
import { createFreshSave } from '../src/engine/saveManager';
import type { BattleEvent, SaveSlotData, StageDef } from '../src/types';
import {
  baseline, live, loadBaseline, mean, onePly, out, play, root, round, stage, type Policy, type Rules,
} from './v3_strategy_tools';

const name = process.env.MYTHBORNE_AUDIT ?? 'release-26';
if (!/^[A-Za-z0-9_-]+$/.test(name)) throw Error('Expected a local audit name');
const dir = resolve(out, name);
mkdirSync(dir, { recursive: false });
const write = (file: string, body: unknown) => writeFileSync(resolve(dir, file), JSON.stringify(body) + '\n', { flag: 'wx' });
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const tree = git('rev-parse', 'HEAD:src');
const smoke = process.env.MYTHBORNE_SMOKE === '1';
const seeds = smoke ? [101] : Array.from({ length: 48 }, (_, i) => 3475159 + 3739 * i);
const probeSeeds = smoke ? [202] : Array.from({ length: 64 }, (_, i) => 56921567 + 5227 * i);

// Execute the exact old score function against today's legal moves and metadata.
// The earlier full engine cannot preview any of the four newly playable heroes.
async function originalScore(): Promise<Policy> {
  const file = resolve(dir, 'score.ts');
  const rel = relative(dir, resolve(root, 'src')).replaceAll('\\', '/');
  const code = git('show', baseline + ':src/engine/battleEngine.ts');
  const start = code.indexOf('export function pickAutoCardUid(');
  const end = code.indexOf('\n}', start);
  if (start < 0 || end <= start) throw Error('Missing V2 policy');
  const imports = `import type { BattleState } from '${rel}/types';
import { previewCardPlay } from '${rel}/engine/battleEngine';
import { DEITIES } from '${rel}/data/deities';
import { TREASURES } from '${rel}/data/treasures';\n`;
  writeFileSync(file, imports + code.slice(start, end + 2) + '\n', { flag: 'wx' });
  return (await import(/* @vite-ignore */ pathToFileURL(file).href)).pickAutoCardUid;
}

interface Lineup {
  level: number;
  formation: SaveSlotData['formation'];
  relicLevel: number;
  relics: string[];
  scrolls: string[];
  awakened?: string[];
}
const initial = createFreshSave(0);
const opening = initial.equippedTreasures.filter((id): id is string => !!id);
const cases: (Lineup & { stage: string })[] = [
  { stage: '1-1', level: 2, formation: initial.formation, relicLevel: 1, relics: opening, scrolls: initial.deckScrolls },
  { stage: '2-3', level: 3, formation: ['ao_bing','sun_wukong',null,'yunxiao','hong_haier','tieshan'],
    relicLevel: 1, relics: ['jin_jiao_scissors','huang_jin_rope','yu_jing_bottle'],
    scrolls: ['art_shift_formation','art_aegis_bell','art_golden_elixir','guard_dinghai'] },
  { stage: '3-3', level: 5, formation: ['niu_mowang','zhu_bajie',null,'leizhenzi','zhao_gongming','jiang_ziya'],
    relicLevel: 2, relics: ['feng_huo_banner','zi_jin_gourd','ba_jiao_fan'],
    scrolls: ['art_break_array','art_spirit_breath','array_liangyi','guard_qimen'] },
  { stage: '4-3', level: 9, formation: ['xingtian','sha_wujing',null,'shen_gongbao','hou_yi','tang_sanzang'],
    relicLevel: 3, relics: ['xuanyuan_sword','jin_gang_zhuo','ren_shen_branch'],
    scrolls: ['art_battle_drum','art_weak_curse','array_wuxing','guard_qingxin'] },
  { stage: '5-3', level: 13, formation: ['pangu','nezha',null,'tongtian','yuanshi','nuwa'],
    relicLevel: 4, relics: ['luo_shu_hetu','zhuxian_sword_map','shi_shen_spear'],
    scrolls: ['art_break_array','art_divine_focus','array_zhuxian','guard_jinguang'] },
  { stage: 'endless-4', level: 18, formation: ['fuxi','sun_wukong',null,'wen_zhong','laojun','guanyin'],
    relicLevel: 5, relics: ['qian_kun_ding','pangu_banner','taiji_scroll'],
    scrolls: ['art_weak_curse','art_spirit_breath','array_jiuqu','guard_tishen'] },
  { stage: 'endless-13', level: 26, formation: ['ao_bing','niu_mowang',null,'hong_haier','wen_zhong','tang_sanzang'],
    relicLevel: 6, relics: ['chaos_bell','kaiti_axe','chaos_green_lotus'],
    scrolls: ['art_shift_formation','art_break_array','art_battle_drum','guard_qimen'] },
  { stage: 'endless-22', level: 50, formation: ['sun_wukong','nezha',null,'wen_zhong','yang_jian','baize'],
    awakened: ['sun_wukong','nezha','yang_jian'],
    relicLevel: 10, relics: ['annihilation_mill','jade_disc_fate','hongmeng_ruler'],
    scrolls: ['art_spirit_breath','art_battle_drum','array_zhuxian','guard_tishen'] },
];

function setup(c: Lineup) {
  const s = createFreshSave(0);
  s.gold = 1000000;
  s.formation = [...c.formation];
  s.roster = {};
  for (const id of s.formation) if (id) {
    s.roster[id] = { id, level: 1, realm: 0, stars: 1, skillLv: 1 };
    if (c.level > 1 && !advanceGrowth(s,'deity',id,c.level - 1)) throw Error(id);
    if (c.awakened?.includes(id)) s.roster[id].awakened = true;
  }
  s.equippedTreasures = [null,null,null];
  s.treasures = {};
  c.relics.forEach((id,i) => {
    s.equippedTreasures[i] = id;
    s.treasures[id] = { id, level: 1, refine: 1 };
    if (c.relicLevel > 1 && !advanceGrowth(s,'treasure',id,c.relicLevel - 1)) throw Error(id);
  });
  s.unlockedScrolls = [...c.scrolls];
  s.deckScrolls = [...c.scrolls];
  return s;
}

function covers(known: string[], actual: (string|null)[]) {
  const set = new Set(actual.filter(Boolean));
  if (known.length !== set.size || known.some(id => !set.has(id))) throw Error('Incomplete sample: ' + known.filter(x => !set.has(x)));
  return set.size;
}
const coverage = {
  heroes: covers(PLAYABLE_DEITY_IDS, cases.flatMap(c=>c.formation)),
  treasures: covers(Object.keys(TREASURES), cases.flatMap(c=>c.relics)),
  scrolls: covers(Object.keys(SECRET_SCROLLS), cases.flatMap(c=>c.scrolls)),
};
write('conditions.json', { tree, baseline, smoke, coverage, cases, seeds, probeSeeds });

const legacy = await originalScore();
const names = ['legacy','single','fallback','multi'] as const;
type PolicyId = typeof names[number];
interface Step {
  round: number;
  spirit: number;
  legal: string[];
  danger: number;
  pick: string|null;
  plan?: string[];
}

function run(mode: PolicyId, s: SaveSlotData, encounter: StageDef, seed: number) {
  const steps: Step[] = [];
  const saved = new Set<string>();
  let later = 0, holds = 0, sequences = 0, followed = 0;
  let anticipated: string|undefined, onRound = 0;
  const result = play(live,encounter,s,seed,state=>{
    if (state.phase !== 'player_planning') return null;
    const legal = state.hand.filter(c=>live.previewCardPlay(state,c.uid).playable);
    if (!legal.length) return null;
    const plan = mode === 'legacy' ? undefined : mode === 'single' ? onePly(state) : live.planAutoTurn(state);
    const id = plan?.sequence[0] ?? (mode === 'legacy' || mode === 'fallback' ? legacy(state) : null);
    const source = (uid: string) => state.hand.find(c=>c.uid===uid)!.sourceId;
    if (id && !legal.some(c=>c.uid===id)) throw Error('Illegal policy output');
    if (!id) {
      holds++;
      for (const c of legal) saved.add(c.uid);
    } else if (saved.delete(id)) later++;
    if (anticipated && id===anticipated && onRound===state.round) followed++;
    anticipated = plan?.sequence[1];
    onRound = state.round;
    if (anticipated) sequences++;
    steps.push({round:state.round,spirit:state.spirit,legal:legal.map(c=>c.sourceId),
      danger:state.units.filter(u=>u.alive && u.team==='enemy' && u.intent?.isDanger).length,
      pick:id ? source(id) : null,plan:plan?.sequence.map(source)});
    return id;
  });
  return {win:result.win,rounds:result.rounds,hp:round(result.hp),cards:result.cards,spent:result.spent,
    holds,later,sequences,followed,steps};
}

type Run = ReturnType<typeof run>;
type Match = Record<PolicyId,Run> & { seed:number; stage:string };
function summarize(rows: Match[]) {
  const report = (mode: PolicyId) => {
    const runs = rows.map(r=>r[mode]);
    const total = (key: Exclude<keyof Run,'steps'>) => runs.reduce((v,r)=>v+r[key],0);
    const joint = rows.filter(r=>r[mode].win && r.multi.win);
    const shared = (k: PolicyId) => joint.length ? round(mean(joint.map(r=>r[k].cards))) : null;
    return {
      wins:total('win'), rounds:total('rounds'), hp:round(mean(runs.map(r=>r.hp))),
      cards:total('cards'),spent:total('spent'),holds:total('holds'),later:total('later'),
      sequences:total('sequences'),followed:total('followed'),
      gain:rows.filter(r=>r.multi.win>r[mode].win).length,
      loss:rows.filter(r=>r.multi.win<r[mode].win).length,
      sharedWins:{n:joint.length,referenceCards:shared(mode),multiCards:shared('multi')},
    };
  };
  return {n:rows.length,legacy:report('legacy'),single:report('single'),fallback:report('fallback'),multi:report('multi')};
}

const matches: Match[] = [];
for (const c of cases) {
  const encounter=stage(c.stage), s=setup(c);
  for (const seed of seeds) {
    const results = Object.fromEntries(names.map(n=>[n,run(n,s,encounter,seed)])) as Record<PolicyId,Run>;
    matches.push({stage:c.stage,seed,...results});
  }
  console.log('done',c.stage,seeds.length);
}
write('matches.json',matches);
const policy = {combined:summarize(matches),cases:cases.map(c=>({
  stage:c.stage,...summarize(matches.filter(r=>r.stage===c.stage)),
}))};

// A controlled second-round release with a non-lethal enemy health pool. Count
// only this caster until the next action, leaving fire's later ticks separate.
const mages = ['yuanshi','tongtian','hong_haier','wen_zhong'];
const historical = await loadBaseline();
type Hit = Extract<BattleEvent,{ type:'damage' }>;
const sum = (hits: Hit[]) => hits.reduce((n,e)=>n+e.amount,0);
const probeRows: object[] = [];
function probe(id: string, count: number, wet: boolean, old=false) {
  const engine: Rules = old ? historical : live;
  const save=setup({formation:[null,null,null,null,id,null],level:19,relics:[],relicLevel:1,scrolls:[]});
  const arena: StageDef = {...stage('1-1'),enemies:[4,3,1,5,0].slice(0,count).map(slot=>({
    deityId:'enemy_yaksha',level:19,slot,hpMult:180,atkMult:.1,
  }))};
  const rows=probeSeeds.map(seed=>{
    const {state}=engine.createBattleState(arena,save,seed);
    state.round=2;
    const hero=state.units.find(u=>u.team==='player')!;
    hero.spd=999;
    hero.rage=100;
    for (const u of state.units.filter(u=>u.team==='enemy')) {
      u.element='thunder'; // neutral elemental pairing
      if(wet)u.statuses.push({id:'wet-fixture',kind:'wet',stacks:1,value:1,turns:2,sourceId:'setup'});
    }
    const events=engine.executeArenaRound(state);
    const first=events.findIndex(e=>e.type==='cast' && e.casterUid===hero.uid && e.skillKind==='ultimate');
    if(first<0)throw Error('Missing ultimate '+id);
    const hits:Hit[]=[];
    for (const e of events.slice(first+1)) {
      if (e.type==='cast' || e.type==='round_start' || e.type==='action_cancelled') break;
      if(e.type==='damage' && e.sourceUid===hero.uid && !e.isCounter && !e.isDot)hits.push(e);
    }
    const direct=hits.filter(e=>!e.isReaction);
    if (new Set(direct.map(e=>e.targetUid)).size!==count) throw Error('Incorrect initial hit population: '+id);
    return {seed,total:sum(hits),direct:sum(direct),reaction:sum(hits.filter(e=>e.isReaction)),
      firstTarget:direct[0].targetUid,firstDamage:direct[0].amount,crit:direct.filter(e=>e.crit).length};
  });
  probeRows.push({id,count,wet,old,rows});
  return {id:old?'v2-yuanshi':id,count,wet,n:rows.length,
    mean:round(mean(rows.map(r=>r.total))),direct:round(mean(rows.map(r=>r.direct))),
    reaction:round(mean(rows.map(r=>r.reaction))),first:round(mean(rows.map(r=>r.firstDamage)))};
}
const stationary = [];
for (const count of [1,3,5]) for (const wet of count===5?[false,true]:[false]) {
  stationary.push(probe('yuanshi',count,wet,true));
  for (const hero of mages) stationary.push(probe(hero,count,wet));
}
write('opening-hits.json',probeRows);

// Swap one exact slot in a fixed four-primordial party. Do not spend cards:
// the first ultimate must charge in ordinary play, with no forced override.
const naturalRows:object[]=[];
function natural(id:string,encounter:string) {
  const save=setup({formation:['xingtian','ao_bing',null,'hou_yi',id,'baize'],level:19,
    relics:[],relicLevel:1,scrolls:[]});
  const rows=probeSeeds.map(seed=>{
    let turn=1,first=0,tracking=false,effective=0;
    const result=play(live,stage(encounter),save,seed,()=>null,(events,state)=>{
      const uid=state.units.find(u=>u.team==='player'&&u.deityId===id)!.uid;
      for(const e of events){
        if(e.type==='round_start')turn=e.round;
        if(e.type==='cast'||e.type==='round_start'||e.type==='action_cancelled')tracking=false;
        if(e.type==='cast'&&!first&&e.casterUid===uid&&e.skillKind==='ultimate'){
          first=turn;
          tracking=true;
        }
        if(e.type==='damage'&&tracking&&e.sourceUid===uid&&!e.isCounter&&!e.isDot){
          if(e.effective===undefined)throw Error('Missing effective HP damage');
          effective+=e.effective;
        }
      }
    });
    return {seed,first,effective,win:result.win,rounds:result.rounds};
  });
  naturalRows.push({id,encounter,rows});
  const cast=rows.filter(r=>r.first);
  return {id,encounter,n:rows.length,casts:cast.length,
    firstTurn:cast.length?round(mean(cast.map(r=>r.first))):null,
    hpDamage:cast.length?round(mean(cast.map(r=>r.effective))):null,
    wins:rows.filter(r=>r.win).length};
}
const campaign=['4-3','5-3'].flatMap(s=>mages.map(id=>natural(id,s)));
write('natural-hits.json',naturalRows);
if (tree!==git('rev-parse','HEAD:src')) throw Error('Source revision changed');
write('summary.json',{tree,coverage,policy,stationary,campaign});
console.log(name,tree,'coverage',coverage,'wins',names.map(k=>[k,policy.combined[k].wins]));
