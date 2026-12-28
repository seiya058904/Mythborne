#!/usr/bin/env python3
"""Submit controlled 60 Hz battle frames to Chrome WebGL2 and audit their events.

Run from the project root with Python Playwright, Chrome and the locked node
dependencies. The temporary localhost server uses Vite's source modules so the
probe can instrument the existing app. This test does not measure display FPS,
latency or audio, and must not be presented as real-time gameplay footage.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    'tail', 'wukong_intercept', 'thorns', 'array_break', 'guard_tishen', 'guard_dinghai',
    'guard_jinguang', 'guard_qimen', 'guard_qingxin', 'boss_aobing', 'boss_niumowang',
    'boss_lijing', 'boss_wenzhong', 'boss_luohou',
    'react_electro_charge', 'react_verdant_bloom', 'react_melt_armor', 'react_earth_shatter', 'ward_cap',
]
SERVER = """
import {createServer} from 'vite';
const s = await createServer({
  configFile: false, logLevel: 'error',
  // The standalone field guides contain embedded film. Scan the game only.
  optimizeDeps: {entries: ['index.html']},
  server: {host: '127.0.0.1', port: 0, watch: null, hmr: false},
});
await s.listen();
console.log(s.resolvedUrls.local[0]);
process.stdin.once('data', async () => { await s.close(); process.exit(0); });
"""


@contextmanager
def source_server():
    with subprocess.Popen(
        ['node', '--input-type=module', '-e', SERVER], cwd=ROOT, text=True,
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
    ) as proc:
        try:
            url = proc.stdout.readline().strip()
            if not url.startswith('http://127.0.0.1:'):
                raise RuntimeError(f'Failed to start the isolated Vite server ({url})')
            yield url
        finally:
            if proc.poll() is None:
                try:
                    proc.communicate('stop\n', timeout=5)
                except subprocess.TimeoutExpired:
                    proc.terminate()
                    proc.wait()


@contextmanager
def source_browser(executable=None):
    chrome = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Google/Chrome/Application/chrome.exe'
    executable = executable or (str(chrome) if chrome.is_file() else shutil.which('google-chrome'))
    with source_server() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=executable, headless=True,
            args=['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--mute-audio'])
        try:
            yield browser, url
        finally:
            browser.close()


def open_game(browser, url: str, width: int, height: int, errors: list[str]):
    page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.goto(url, wait_until='networkidle')
    if errors:
        raise RuntimeError(f'Page initialization failed: {errors}')
    page.wait_for_function('window.__MYTHBORNE__?.gl?.isReady()')
    return page


PROBE = r"""async () => {
  const {DEITIES, PLAYABLE_DEITY_IDS} = await import('/src/data/deities.ts');
  const {CAMPAIGN_STAGES} = await import('/src/data/campaign.ts');
  const a = window.__MYTHBORNE__, k = a.choreo, gl = a.gl;
  // The real update and GL submission are called manually, once per sampled frame.
  a.loop = () => {};
  a.settings.autoPlayCards = false;
  a.save.equippedTreasures = [null, null, null];
  for (const id of PLAYABLE_DEITY_IDS) {
    a.save.roster[id] = {id, level: 14, xp: 0, stars: 2, shards: 0, realm: 1, skillLv: 2};
  }
  const deployed = id => PLAYABLE_DEITY_IDS.includes(id);
  const routes = Object.keys(DEITIES).flatMap(id =>
    (deployed(id) ? ['basic','ultimate','exclusive'] : ['basic','ultimate']).map(kind => ({id,kind})));

  let frame, actor, ledger, props, notes, markers, shots, profile, done, previous, result, expected, motion;
  let peakFrame, strikeIndex;
  const fail = reason => { throw Error(profile.name + ' frame ' + frame + ' ' + reason); };
  const make = a.makeChoreoCallbacks.bind(a);
  a.makeChoreoCallbacks = () => {
    const cb = make(), dispatch = cb.onEventDispatched, print = cb.onFloatingText;
    const sound = cb.onAudioSfx;
    cb.onAudioSfx = (kind,detail,targetUid) => {
      if (kind==='shield') result.wardCues++;
      sound(kind,detail,targetUid);
    };
    cb.onEventDispatched = e => {
      dispatch(e);
      ledger.push(e);
      if (['damage','cast','heal','shield','status','element_reaction','guardian_triggered','array_broken',
           'death_intercept','phase_transition','death','battle_end'].includes(e.type)) {
        markers.push([frame,e.type,e.targetUid || e.casterUid || e.uid || '']);
      }
      if (!cb.onEventPresented) checkHealth(e);
    };
    function checkHealth(e) {
      if (e.type === 'damage' && e.hpAfter !== undefined) {
        const target = a.battleState.units.find(u => u.uid === e.targetUid);
        if (target && a.presentationSnap && a.presentationSnap.units.get(target.uid)?.hp !== e.hpAfter) {
          fail('health diverged at ' + e.targetUid);
        }
      }
    };
    // Area impacts resolve in engine order but HP is presented per victim.
    const present = cb.onEventPresented;
    if (present) cb.onEventPresented = e => { present(e); checkHealth(e); };
    cb.onFloatingText = c => {
      notes.push([frame,c.text]);
      print(c);
    };
    return cb;
  };
  const draw = gl.drawProps.bind(gl);
  gl.drawProps = items => {
    props.push(...items.filter(p => !p.additive && p.tint[3] > .14));
    draw(items);
  };

  function playCard(sourceId, retainEffects = false) {
    const st = a.battleState;
    // Force a reproducible opening hand while retaining a legal card and hand size.
    const i = st.drawPile.findIndex(c => c.sourceId === sourceId);
    if (i >= 0) [st.hand[0], st.drawPile[i]] = [st.drawPile[i], st.hand[0]];
    const card = st.hand.find(c => c.sourceId === sourceId);
    if (!card) fail('missing card ' + sourceId);
    st.spirit = 6;
    a.handlePlayCard(card.uid);
    if (!k.isBusy()) fail('card rejected ' + sourceId);
    if (retainEffects) return;
    k.flushRemaining(a.battleVisuals,st,a.makeChoreoCallbacks());
    a.presentationSnap = null;
  }

  window.motionEvents = () => ledger;
  window.prepare = p => {
    profile = p;
    ledger = []; markers = []; props = []; notes = []; frame = 0;
    peakFrame = -1; strikeIndex = 0;
    done = false; shots = new Set(); previous = null; motion = null;
    result = {name:p.name, frames:0, maxActorStep:0, maxPropStep:0, maxStrokeGap:0, maxPropGap:0, maxTipError:0,
              maxHpError:0, contacts:[], tipSamples:0, drawSamples:0, bannerFrames:0, wardCues:0};
    const {id,kind,fixture,speed,skip,reduced} = p;
    const guard = fixture?.startsWith('guard_'), boss = fixture?.startsWith('boss_');
    const react = {
      react_electro_charge:['yuanshi','wet'], react_verdant_bloom:['tieshan','wet'],
      react_melt_armor:['hou_yi','burn'], react_earth_shatter:['pangu','shock'],
    }[fixture];
    const ally = !!fixture || deployed(id);
    const leading = react ? react[0] : fixture === 'ward_cap' ? 'yunxiao' :
      fixture === 'array_break' ? 'pangu' : fixture === 'guard_qimen' ? 'zhu_bajie' :
      fixture || !ally ? 'sun_wukong' : id;
    const enemy = !ally ? id : boss ? fixture : fixture === 'guard_qimen' ? 'enemy_thunder_warden' :
      fixture === 'guard_dinghai' ? 'boss_lijing' : fixture === 'guard_jinguang' ? 'boss_luohou' :
      fixture === 'guard_qingxin' ? 'enemy_fire_demon' : 'enemy_yaksha';
    const others = ['zhu_bajie','baize','jiang_ziya','sha_wujing','leizhenzi'].filter(x => x !== leading);
    if (p.progression && ally) {
      const stars = p.realm + 1;
      Object.assign(a.save.roster[leading], {level: Math.max(1, p.realm * 10), stars,
        skillLv: stars, realm: p.realm, awakened: !!p.awakened});
    }
    a.save.formation = fixture ? [null,leading,null,null,fixture==='guard_qimen'?'baize':null,null] :
      [others[0],leading,others[1],others[2],others[3],null];
    a.save.deckScrolls = guard ? [fixture] : [];
    Object.assign(a.settings,{battleSpeed:speed,skipUltCutscene:skip,reducedMotion:reduced});
    const source = (p.scene ? CAMPAIGN_STAGES.find(s=>s.scene===p.scene) :
      CAMPAIGN_STAGES.find(s => s.enemies.some(e=>e.deityId===enemy))) || CAMPAIGN_STAGES[0];
    const enemies = fixture==='ward_cap' ? Array(6).fill(enemy) :
      fixture ? [enemy] : [enemy,'enemy_fire_demon','enemy_thunder_warden','enemy_fox_spirit','enemy_yaksha','enemy_sky_guard'];
    const stage = {...source,id:p.scene?source.id:'1-1',enemyArrayId:fixture==='array_break'?'array_jiuqu':undefined,
      enemies:enemies.map((deityId,i) => ({
        deityId,slot:[4,3,5,1,0,2][i],level:fixture?17:15,hpMult:4,atkMult:.8,
        isBoss:deityId.startsWith('boss_'),bossPhases:fixture&&deityId.startsWith('boss_')?2:1,
      }))};
    if (p.relic) {
      const tier = p.refine ?? 1;
      a.save.treasures[p.relic] = {id:p.relic,level:Math.max(1,(tier-1)*5),refine:tier,shards:0};
    }
    a.save.equippedTreasures = [p.relic ?? null,null,null];
    a.startBattle(stage,2719);
    a.battleAutoPlay = false;
    const st = a.battleState;
    // Only the visual realm is varied here. Hero combat stats stay fixed.
    if (p.realm !== undefined && !p.progression) for (const u of st.units) if (u.team==='player') u.realm = p.realm;
    if (p.relic) {
      for (const u of st.units) if (u.team==='player') u.hp = Math.ceil(u.maxHp*.54);
      a.syncBattleHud();
      playCard(p.relic, true);
      return;
    }
    actor = st.units.find(u => u.team===(ally?'player':'enemy') && u.slot===(ally?1:4));
    if (p.progression && (actor.stars !== p.realm + 1 || actor.realm !== p.realm ||
            !!actor.awakened !== !!p.awakened)) fail('progression not copied from roster');
    const foe = st.units.find(u=>u.team==='enemy');
    if (fixture==='array_break') playCard('pangu');
    if (guard) playCard(fixture);
    if (!fixture) {
      if (actor.deityId !== id) fail('unexpected actor');
      actor.spd = 600;
      actor.rage = kind==='ultimate'?100:0;
      actor.plannedAction = kind;
      if (kind==='exclusive') playCard(id);
      for (const u of st.units.filter(u=>u.team===actor.team)) u.hp = Math.ceil(u.maxHp*.54);
      if (p.revive) {
        for (const fallen of st.units.filter(u=>u.team===actor.team && u!==actor).slice(0, Number(p.revive))) {
          Object.assign(fallen, {hp:0, alive:false});
          a.battleVisuals.get(fallen.uid).dissolve=1;
        }
      }
    } else if (react) {
      Object.assign(actor,{crit:0,spd:600,rage:0,plannedAction:'basic',hp:Math.ceil(actor.maxHp*.54)});
      foe.statuses.push({kind:react[1],value:.04,turns:2,stacks:1,sourceId:actor.uid});
    } else if (fixture==='ward_cap') {
      Object.assign(actor,{crit:0,spd:600,rage:100,plannedAction:'ultimate'});
      const nominal=Math.round(actor.maxHp*.08);
      result.wardCap=Math.round(actor.maxHp*.48);
      result.expectedWards=[nominal,nominal,37];
      actor.statuses.push({kind:'shield',value:result.wardCap-2*nominal-37,turns:2,stacks:1,sourceId:actor.uid});
      for (const u of st.units.filter(u=>u.team==='enemy')) u.rage=50;
    } else if (fixture!=='array_break') {
      actor.crit = 0;
      actor.rage = 100;
      actor.plannedAction = 'ultimate';
      if (boss) foe.hp = Math.ceil(foe.maxHp*.5)+10;
      if (fixture==='tail') foe.hp = 615;
    }
    if (!ally || guard || fixture==='thorns' || fixture==='wukong_intercept') {
      // Enemy inspection occurs after a fully skipped player turn. Use public intent.
      for (const u of st.units.filter(u=>u.team==='player')) {
        u.statuses.push({kind:'stun',value:1,turns:1,stacks:1,sourceId:foe.uid});
      }
      if (fixture==='guard_tishen' || fixture==='wukong_intercept') actor.hp = 1;
      if (fixture==='thorns') actor.statuses.push({kind:'thorns',value:.3,turns:2,stacks:1,sourceId:foe.uid});
      if (guard && !['guard_tishen','guard_qimen'].includes(fixture)) foe.rage=100;
      foe.intent = {...foe.intent,actionKind:foe.rage===100?'ultimate':'basic',lockType:'auto'};
    }
    a.syncBattleHud();
    a.handleExecuteArena();
    expected = [...k.queue];
    if (!expected.length) fail('empty turn');
    ledger = []; markers = []; notes = [];
  };

  // Independent pixel offsets from each sprite's centre, normalized by width.
  const edges = {
    prop_jingu_bang:[47/96,0],prop_pangu_axe:[42/96,-5/96],prop_xingtian_axe:[35/80,-9/80],
    prop_tri_glaive:[46/96,0],prop_fire_spear:[46/96,0],prop_moon_spade:[45/96,0],
    prop_iron_staff:[45/96,0],prop_bajie_rake:[45/96,0],prop_sun_arrow:[45/96,0],
    prop_dragon_lance:[46/96,0],prop_khakkhara:[46/96,0],prop_vajra:[45/96,0],
    prop_xiaotian_hound:[37/80,-11/80],prop_fire_chariot:[37/80,-8/80],
    prop_godslayer:[46/96,0],
  };
  function checkTip(weapon,v) {
    if (!weapon) fail('missing weapon on contact');
    result.tipSamples++;
    const [x,y]=edges[weapon.propId.replace(/_awakened$/, '')], dx=weapon.flipX?-x:x;
    const c=Math.cos(weapon.rot)*weapon.w, s=Math.sin(weapon.rot)*weapon.w;
    result.maxTipError=Math.max(result.maxTipError,
      Math.hypot(weapon.x+c*dx-s*y-v.x, weapon.y+s*dx+c*y-v.y));
  }
  function inspectAction(f) {
    const m = f.action;
    if (!motion) {
      motion = m;
      if (m.cast.deityId!==profile.id || m.cast.skillKind!==profile.kind) fail('wrong action');
      result.expectedHits = m.hits.length;
    }
    const weapon = props.findLast(p=>p.propId.replace(/_awakened$/, '')===m.technique.prop);
    const pos = {x:f.actor.x,y:f.actor.y,index:m.index,weapon};
    if (previous) {
      const distance = Math.hypot(pos.x-previous.x,pos.y-previous.y);
      result.maxActorStep = Math.max(result.maxActorStep, distance);
      if (pos.index!==previous.index) result.maxStrokeGap = Math.max(result.maxStrokeGap,distance);
      if (weapon && previous.weapon) {
        const delta = p => Math.hypot(p.x-previous.weapon.x,p.y-previous.weapon.y);
        if (pos.index===previous.index) result.maxPropStep = Math.max(result.maxPropStep,delta(weapon));
        else {
          // A new projectile can leave the caster while its predecessor
          // returns. Look for the retained predecessor in the whole batch.
          const nearest = Math.min(...props.filter(p=>p.propId===weapon.propId).map(delta));
          result.maxPropGap = Math.max(result.maxPropGap,nearest);
        }
      }
    }
    previous = pos;
    if (props.length) result.drawSamples++;
    const banner = k.activeBanner;
    if (banner?.casterUid===actor.uid) {
      result.bannerFrames++;
      if (!result.titleChars && banner.timer < banner.maxTimer*.54) {
        // A fully transparent background-clipped letter can disappear at
        // fractional positions in Chromium. Keep an opaque fallback per glyph.
        const glyphs = [...document.querySelectorAll('.cut-title span')];
        if (glyphs.map(el=>el.textContent).join('')!==m.cast.skillName.replace(/[【】]/g,'').trim()) fail('wrong title');
        for (const el of glyphs) {
          const r=el.getBoundingClientRect(), c=getComputedStyle(el).color;
          if (r.left<0 || r.right>gl.width || r.top<0 || r.bottom>gl.height || c==='rgba(0, 0, 0, 0)') {
            fail('illegible title glyph '+el.textContent+' '+JSON.stringify(r));
          }
        }
        result.titleChars = glyphs.length;
      }
    }
    const hit = m.hits[m.index];
    if (hit && ledger.at(-1)===hit && result.contacts.length===m.index+1) return;
    if (!hit || ledger.at(-1)!==hit) return;
    if (f.launch!==1 || m.index!==result.contacts.length) fail('damage without contact');
    const v = a.battleVisuals.get(hit.targetUid);
    const target = a.battleState.units.find(u=>u.uid===hit.targetUid);
    result.contacts.push({frame,target:hit.targetUid,amount:hit.amount});
    result.maxHpError = Math.max(result.maxHpError,Math.abs(a.getDisplayUnit(target).hp-hit.hpAfter));
    if (edges[m.technique.prop] && (m.close || ['avatar','trinity','blade','arrow','hound'].includes(m.technique.delivery))) checkTip(weapon,v);
    if (m.technique.delivery==='silk') {
      const ring=props.findLast(p=>p.propId==='prop_universe_ring');
      if (!ring || Math.hypot(ring.x-v.x,ring.y-v.y)>.01) fail('sash ring missed the receiver');
    }
    if (m.cast.deityId==='boss_luohou' && m.strong && m.last) {
      checkTip(props.findLast(p=>p.propId==='prop_godslayer'),v);
    }
    if (m.technique.motif==='convoy') {
      // The leading chariot carries two additional silhouette passes.
      // Count the five full-colour sprites and ensure they occupy five positions.
      const carts = props.filter(p => p.propId === 'prop_fire_chariot' && p.tint.slice(0,3).every(c=>c===1));
      if (carts.length!==5 || new Set(carts.map(p=>[Math.round(p.x), Math.round(p.y)].join(':'))).size!==5) {
        fail('incomplete fire convoy: '+JSON.stringify(carts));
      }
      checkTip(weapon,v);
    }
  }

  window.advanceProbe = () => {
    const dt=1/60, {fixture,capture,kind} = profile;
    while (k.isBusy() && frame<1800 && !done) {
      frame++; props=[];
      const before=ledger.length;
      a.time+=dt; a.updateState(dt); a.renderWebGL();
      const f=a.fx.actionFrame;
      if (fixture?.startsWith('guard_') && props.some(p=>p.propId==='prop_scroll_'+fixture)) result.guardVisible=true;
      if (profile.reduced && (a.fx.screenFlash||a.fx.shakeAmp||k.hitstopTimer||k.camZoom!==1)) fail('reduced motion');
      if (profile.speed===3 && k.activeBanner) fail('turbo cut-in');
      if (!fixture) {
        if (f && k.actingUid===actor.uid) {
          result.frames++;
          inspectAction(f);
        } else if (motion) done=true;
      }
      if (!capture) continue;
      const fresh=ledger.slice(before);
      const b=k.activeBanner;
      const direct=fresh.some(e=>e.type==='damage'&&!e.isCounter&&!e.isReaction);
      const support=fresh.some(e=>e.type==='heal'||e.type==='shield');
      if (direct) {
        strikeIndex++;
        peakFrame=frame+Math.ceil(9/profile.speed);
      }
      const label=fresh.some(e=>e.type==='battle_end')?'result':
        fresh.some(e=>e.type==='death')?'death':
        fresh.some(e=>e.type==='element_reaction')?'reaction':
        fresh.some(e=>e.type==='damage'&&e.isReaction)?'bonus':
        direct?'contact':
        frame===peakFrame?'impact-'+strikeIndex:
        support?'support':
        b && b.timer/b.maxTimer<.6?'banner-'+b.tag:
        f?.action.groupSupport && f.action.phase==='recovery' && !f.action.supportEvents.has(k.queue[0])?'group':
        f?.action.index===0 && f.launch>=.73 && f.launch<1?'attack':
        f?.action.index===0 && f.windup>=.87 && f.launch===0?'charge':
        f?.recover>.28?'recovery':null;
      if (label && !shots.has(label)) {
        shots.add(label);
        return {shot:label,frame};
      }
    }
    if (frame>=1800) fail('timed out');
    result.glError = gl.gl.getError();
    if (result.glError) fail('WebGL error ' + result.glError);
    if (fixture) {
      if (ledger.length!==expected.length || ledger.some((ev,i)=>ev!==expected[i])) fail('out of order');
      if (fixture==='tail' && (a.battleResult?.winner!=='player'||ledger.at(-1)?.type!=='battle_end')) fail('no result');
      if (fixture.startsWith('guard_') && (!ledger.some(e=>e.type==='guardian_triggered') || !result.guardVisible)) fail('no guardian');
      if (fixture.startsWith('boss_') && !ledger.some(e=>e.type==='phase_transition')) fail('no phase change');
      if (fixture==='wukong_intercept' && !ledger.some(e=>e.type==='death_intercept')) fail('no intercept');
      if (fixture==='array_break' && !ledger.some(e=>e.type==='array_broken')) fail('no shatter');
      if (fixture==='thorns' && !ledger.some(e=>e.isCounter)) fail('no counter');
      if (fixture==='ward_cap') {
        const wards = ledger.filter(e=>e.type==='shield' && e.targetUid===actor.uid);
        const labels = notes.filter(([,text])=>text.startsWith('护盾 +')).map(([,text])=>Number(text.slice(4)));
        if (wards.at(-1)?.shieldAfter!==result.wardCap || result.wardCues!==1 ||
            String(wards.map(e=>e.amount))!==String(result.expectedWards) || String(labels)!==String(result.expectedWards)) {
          fail('mismatched ward increments ' + JSON.stringify({wards,labels,cues:result.wardCues}));
        }
      }
      if (fixture.startsWith('react_')) {
        const hit = ledger.findIndex(e=>e.type==='damage' && e.sourceUid===actor.uid && !e.isReaction);
        const label = ledger.findIndex(e=>e.type==='element_reaction' && e.kind===fixture.slice(6));
        const bonus = ledger.findIndex(e=>e.type==='damage' && e.isReaction);
        if (!(hit>=0 && hit<label && label<bonus)) fail('wrong reaction order');
        const between = ledger.slice(label+1,bonus);
        if (fixture==='react_melt_armor' && !between.some(e=>e.type==='status' && e.kind==='def_down')) fail('no armor reduction');
        if (fixture==='react_verdant_bloom' && !between.some(e=>e.type==='heal' && e.targetUid===actor.uid)) fail('no bloom healing');
      }
      return {frames:frame,ledger,markers,notes};
    }
    if (!motion || !result.drawSamples || !result.frames) fail('no visual delivery');
    if (result.expectedHits!==result.contacts.length || result.maxHpError!==0) fail('missing damage');
    // At 60 Hz the fastest retained orbit can still advance by
    // 83*1.23*2.45/60 = 4.17 world pixels while changing strokes.
    if (result.maxTipError>0.01 || result.maxStrokeGap>0.01 || result.maxPropGap>5) {
      fail('broken trajectory ' + JSON.stringify(result));
    }
    if ((kind==='basic') !== !result.bannerFrames || (kind!=='basic' && !result.titleChars)) fail('incorrect cut-in');
    return result;
  };
  return routes;
}"""


def advance(page, out: Path, profile: dict, selected: set[str]):
    key = profile['name']
    profile['capture'] = key in selected
    page.evaluate('window.prepare', profile)
    images = []
    while True:
        row = page.evaluate('window.advanceProbe()')
        if 'shot' not in row:
            if images:
                row['images'] = images
            return row
        filename = f"{key}-{row['frame']:03d}-{row['shot']}.png"
        page.screenshot(path=str(out / filename))
        images.append(filename)


def run(page, out: Path, selected: set[str]) -> dict:
    routes = page.evaluate(PROBE)
    cast_results, fixtures = [], {}
    normal = dict(speed=1, skip=False, reduced=False)
    modes = [normal, dict(normal, speed=2), dict(normal, speed=3), dict(normal, skip=True), dict(normal, reduced=True)]
    suffixes = ['1', '2', '3', 'skip', 'reduced']
    names = {p['id'] + '-' + p['kind'] for p in routes} | {f'{name}-{s}' for name in CASES for s in suffixes}
    if selected - names:
        raise ValueError(f"Unknown capture names: {sorted(selected - names)}")
    for route in routes:
        key = route['id'] + '-' + route['kind']
        cast_results.append(advance(page, out, dict(name=key, **normal, **route), selected))
    for name in CASES:
        hashes = set()
        for suffix, mode in zip(suffixes, modes):
            key = f'{name}-{suffix}'
            row = advance(page, out, dict(name=key, fixture=name, **mode), selected)
            encoded = json.dumps(row.pop('ledger'), sort_keys=True, ensure_ascii=False).encode()
            row['eventsDigest'] = hashlib.sha256(encoded).hexdigest()
            hashes.add(row['eventsDigest'])
            fixtures[key] = row
        if len(hashes) != 1:
            raise AssertionError(f'{name}: event order or results differ between playback modes')
    return dict(
        method='Vite source modules, isolated controlled app turns, 60 Hz simulation with actual WebGL2 submissions',
        routeCount=len(cast_results), routeFrames=sum(item['frames'] for item in cast_results),
        maxPoseStep=max(item['maxActorStep'] for item in cast_results),
        maxStrokeGap=max(item['maxStrokeGap'] for item in cast_results),
        maxPropGap=max(item['maxPropGap'] for item in cast_results),
        maxTipError=max(item['maxTipError'] for item in cast_results),
        tipSamples=sum(item['tipSamples'] for item in cast_results),
        fixtureRuns=len(fixtures), routes=cast_results, fixtures=fixtures,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--size', default='1280x720', help='viewport in CSS pixels')
    parser.add_argument('--capture', default='', help='comma-separated names, e.g. sun_wukong-ultimate,tail-1,boss_luohou-1')
    parser.add_argument('--chrome', help='local Chrome executable, default system Chrome or Playwright Chromium')
    options = parser.parse_args()
    width, height = map(int, options.size.split('x'))
    out = ROOT / 'output' / 'v3' / 'choreo' / f'suite-{width}x{height}'
    out.mkdir(parents=True, exist_ok=True)
    errors = []
    with source_browser(options.chrome) as (browser, url):
        page = open_game(browser, url, width, height, errors)
        result = run(page, out, {key.strip() for key in options.capture.split(',') if key.strip()})
        result.update(size=options.size, chrome=browser.version, errors=errors)
    (out / 'report.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k not in ('routes','fixtures')}, indent=2))
    print(out / 'report.json')
    if errors:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
