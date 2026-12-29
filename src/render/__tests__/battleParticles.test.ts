import { afterEach, describe, expect, it, vi } from 'vitest';
import { FxSystem } from '../fxSystem';
import type { GlEngine } from '../glEngine';

// Like the WebGL instance buffer, consume each submission immediately.
function paint(fx: FxSystem) {
  const rows: number[][] = [];
  const engine = {
    drawFxClips() {}, drawProps() {}, beginFxBatch() {}, flushFxBatch() {},
    pushFxQuad(...[x,y,w,h,color,angle,mode,seed,parameter]: Parameters<GlEngine['pushFxQuad']>) {
      rows.push([x,y,w,h,...color,angle,mode,seed,parameter]);
    },
  } as unknown as GlEngine;
  fx.submitOverlayFx(engine,0);
  return rows;
}

function sparks() {
  const fx = new FxSystem();
  fx.spawnSparks(330,280,3,[.8,.2,.1,1],235,9,.72,260,'shard');
  fx.spawnSparks(550,290,2,[.15,.7,.8,.58],152,6,.51,-86,'star');
  return fx;
}

describe('Stopped-clock particles',()=>{
  afterEach(()=>{ vi.restoreAllMocks(); });
  it('keeps both charge rings, ink and rising motes below the face on a short or tall board',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.99);
    for(const unitH of [53,103,154]) for(const reduced of [false,true]){
      const fx=new FxSystem();
      fx.reducedMotion=reduced;
      fx.playChargeAura(264,190,[.7,.2,.3],true,unitH);
      for(let i=0;i<32;i++){
        fx.update(1/60);
        const layers=paint(fx);
        if(!i){
          expect(layers.filter(r=>r[9]===2)).toHaveLength(2);
          expect(layers.filter(r=>r[9]===0)).toHaveLength(reduced?5:14);
        }
        for(const [x,y,w,h,,,,,rot,mode] of layers){
          const rise=.5*(Math.abs(Math.sin(rot)*w)+Math.abs(Math.cos(rot)*h));
          expect(y-rise).toBeGreaterThan(190+unitH*.024);
          if(mode===0)expect(Math.abs(x-264)).toBeLessThan(unitH*.71);
        }
      }
      expect(paint(fx)).toEqual([]);
    }
  });

  it('lands in the same place after one slow frame, 30, 60 or 120 Hz updates',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.38);
    const once=sparks();
    once.update(.2);
    const reference=paint(once);
    expect(reference).toHaveLength(5);
    for (const hz of [30,60,120]) {
      const fx=sparks();
      for (let i=0; i<hz/5; i++) fx.update(1/hz);
      const rows=paint(fx);
      expect(rows).toHaveLength(reference.length);
      rows.forEach((row,i)=>row.forEach((v,j)=>expect(v).toBeCloseTo(reference[i][j],8)));
      fx.update(0);
      expect(paint(fx)).toEqual(rows);
    }
  });

  it('projects particle speed, size and gravity, ring weight and beam width with the board',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.38);
    const original=sparks(), moved=sparks();
    for (const fx of [original,moved]) {
      fx.spawnBeam(211,103,310,402,18,[1,1,1,1]);
      fx.spawnRing(330,280,32,65,[1,1,1,1],.52,7);
      fx.update(.102);
    }
    const scale=.61;
    moved.reflow({point:(x,y)=>({x:x*scale+70,y:y*scale-10}),scale,switched:true},844,390);
    for (const fx of [original,moved]) fx.update(.126);
    const reference=paint(original);
    const rows=paint(moved);
    expect(rows).toHaveLength(7);
    rows.forEach(([x,y,w,h,,,,,,mode,,param],i)=>{
      const row=reference[i];
      expect(x).toBeCloseTo(row[0]*scale+70,7);
      expect(y).toBeCloseTo(row[1]*scale-10,7);
      if(mode===2) expect(param).toBeCloseTo(row[11]*scale);
      else {
        expect(w).toBeCloseTo(row[2]*scale,7);
        expect(h).toBeCloseTo(row[3]*scale,7);
      }
    });
  });

  it('keeps surviving colours in painter order and never submits invisible particles',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.5);
    const fx=new FxSystem();
    for(let i=0;i<40;i++)fx.spawnSparks(0,0,1,[i/40,.7,.5,.85],120,6,i%3?.11:.6,95,'shard',false);
    expect(paint(fx)).toEqual([]);
    fx.update(.15);
    expect(paint(fx).map(row=>row[4])).toEqual(Array.from({length:14},(_,i)=>i*3/40));
    fx.update(1);
    expect(paint(fx)).toEqual([]);
    fx.spawnSparks(0,0,1,[1,1,1,1]);
    fx.update(.1);
    expect(paint(fx)).toHaveLength(1);
    fx.clear();
    expect(paint(fx)).toEqual([]);
  });

  it('starts a recycled burst with the same motion and tint as a fresh one',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.41);
    const pooled = sparks(), fresh = new FxSystem();
    pooled.update(2);
    expect(paint(pooled)).toEqual([]);
    for (const fx of [pooled, fresh]) {
      fx.spawnSparks(17,95,4,[.25,.6,.33,.92],78,11,.8,-92,'streak',false,.74);
      fx.spawnAmbientMote(844,390,'east_sea');
    }
    for (const dt of [.022,.115,.21,.64]) {
      pooled.update(dt);
      fresh.update(dt);
      const rows = paint(fresh);
      expect(rows.length).toBeGreaterThan(0);
      expect(paint(pooled)).toEqual(rows);
    }
  });

  it('drives a spread along the sampled stroke and honours the reduced and turbo paths',()=>{
    vi.spyOn(Math,'random').mockReturnValue(.5);
    const fx=new FxSystem();
    const emit=()=>fx.spawnSparks(100,150,20,[1,.74,.13,.93],277,8,.45,0,'streak',true,Math.PI/2);
    emit();
    fx.update(.126);
    const shards=paint(fx);
    expect(shards).toHaveLength(20);
    expect(shards.every(([_,y,w,h])=>y>150&&h>w*2)).toBe(true);
    expect(shards[0][0]).toBeGreaterThan(100);
    expect(shards.at(-1)![0]).toBeLessThan(100);
    expect(shards[9][1]).toBeGreaterThan(shards[0][1]);
    for (const reduced of [true,false]) {
      fx.clear();
      fx.reducedMotion=reduced;
      fx.turbo=!reduced;
      emit();
      fx.update(.126);
      const held=paint(fx);
      expect(held).toHaveLength(7);
      expect(held.every(([,,w,h])=>w===h)).toBe(true);
    }
  });
});
