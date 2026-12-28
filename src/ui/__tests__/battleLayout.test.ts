import { describe, expect, it } from 'vitest';
import { battleLayout, fanPose } from '../battleLayout';

const screens = [
  [320,480],[320,568],[360,640],[390,844],[414,896],[600,1024],
  [360,320],[375,360],[390,390],[400,350],[454,438],[480,540],[668,560],[699,598],
  [568,320],[640,360],[667,375],[844,390],[925,414],[1024,600],
  [464,360],[480,390],[535,413],[720,540],[768,640],[768,1024],[1024,768],[1180,820],[1366,768],
  [1440,810],[1280,720],[1920,1080],[2560,1440],[3440,1440],[3840,2160],
];
describe('Opposing squads, boss gauge and fan hand share one usable area',()=>{
  it.each([[360,320],[390,390],[400,350],[480,390],[480,540],[535,413],[668,560],[720,640],[768,640]])('reserves two ranks for side-by-side armies on a short window %i×%i',(w,h)=>{
    for (const boss of [false,true]) {
      const board=battleLayout(w,h,boss);
      expect(board.split).toBe(true);
      if (board.short) expect(board.dock).toBeGreaterThanOrEqual(78);
      expect(board.coordinates('enemy',3).x).toBeGreaterThan(board.coordinates('player',2).x+board.unitW);
    }
  });
  it('fits battle and boss sprites between the fixed controls and the deck',()=>{
    for(const [w,h] of screens) for (const boss of [false,true]){
      const m=battleLayout(w,h,boss);
      const at=m.coordinates;
      const u=m.unitH*.5*(boss?1.12:1);
      if(m.split) {
        const cards=['enemy','player'].flatMap(team=>Array.from({length:6},(_,i)=>at(team as 'enemy'|'player',i)));
        for(const c of cards) {
          expect(c.y-u).toBeGreaterThanOrEqual(m.top);
          expect(c.y+u).toBeLessThanOrEqual(h-m.dock);
          for(const other of cards) if(c!==other) {
            expect(Math.abs(c.y-other.y)>2*u || Math.abs(c.x-other.x)>m.unitW*1.12,
              `${w}×${h} distinct hero silhouettes`).toBe(true);
          }
        }
        expect(at('player',2).x+m.unitW).toBeLessThan(at('enemy',0).x);
        expect(at('player',0).y).toBeGreaterThan(at('player',3).y);
        expect(at('enemy',3).y).toBeGreaterThan(at('enemy',0).y);
        expect(at('player',1).x).toBeGreaterThan(at('player',4).x);
        expect(at('enemy',4).x).toBeLessThan(at('enemy',1).x);
        continue;
      }
      expect(at('enemy',0).y-u,`${w}×${h} upper`).toBeGreaterThanOrEqual(m.top);
      expect(at('player',5).y+u,`${w}×${h} lower`).toBeLessThanOrEqual(h-m.dock);
      expect(at('enemy',3).y+u).toBeLessThan(at('player',0).y-u);
      expect(at('player',2).y+u).toBeLessThan(at('player',4).y-u);
      expect(at('enemy',0).x-m.unitW*.56).toBeGreaterThan(0);
      expect(at('enemy',2).x+m.unitW*.56).toBeLessThan(w);
    }
  });
  it('reserves the third line of a group total during a boss transition',()=>{
    for (const [w,h] of [[440,440],[480,540],[516,600],[580,674],[640,700]]) {
      const board=battleLayout(w,h,true);
      const total=Math.max(85,Math.min(w*.26,h*.14,118));
      const strip=Math.max(22,board.dock*.23);
      expect(board.dock-strip).toBeGreaterThanOrEqual(total+1);
    }
  });
  it('shows all four complete cards with room for the rotated corners',()=>{
    for(const [w,h] of screens){
      const layout=battleLayout(w,h,true);
      const width=w-layout.sides*2;
      for(let n=1;n<=4;n++) {
        let last=-Infinity;
        for (let i=0;i<n;i++) {
          const {deg,offsetX}=fanPose(n,i,layout,width);
          const reach=layout.handW/2+Math.abs(Math.sin(deg*Math.PI/180))*layout.fanHeight;
          expect(Math.abs(offsetX)+reach,`${w}×${h} ${i}/${n}`).toBeLessThan(width/2);
          expect(offsetX-reach).toBeGreaterThan(last);
          last=offsetX+reach;
        }
      }
    }
  });
});
