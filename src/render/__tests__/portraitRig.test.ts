import { describe, expect, it } from 'vitest';
import atlas from '../../../public/assets/cards_atlas.json';
import { eyes, POSE_FLOATS, portraits, poseAt } from '../portraitRig';

describe('portrait landmarks shared by cards and cameos', () => {
  it('binds every painting with finite joints and nonzero weapon axes', () => {
    expect(Object.keys(portraits).sort()).toEqual(Object.keys(atlas.frames).sort());
    for (const [key, frame] of Object.entries(atlas.frames)) {
      expect([frame.w, frame.h]).toEqual([192, 224]);
      const { head, plume, train, lamp, brace, cycle } = portraits[key];
      expect(Math.min(head[2], plume[2], plume[3], train[2], train[3], lamp[2], cycle), key).toBeGreaterThan(0);
      if (brace) expect(Math.hypot(brace[2]-brace[0], brace[3]-brace[1]), key).toBeGreaterThan(1);
      const pose = poseAt(new Float32Array(POSE_FLOATS).fill(NaN), key, 3, -.7, 1, .8, .2);
      expect(pose.every(Number.isFinite), key).toBe(true);
      expect(poseAt(new Float32Array(POSE_FLOATS), key, 4)[7], key).not.toBe(poseAt(pose,key,3)[7]);
    }
  });

  it('keeps lids on the face and leaves closed eyes or masks alone, even during a hit', () => {
    const pose = new Float32Array(POSE_FLOATS);
    for (const [id, [,left,right]] of Object.entries(eyes)) {
      const [x,y,r] = portraits[id].head;
      for (const eye of [left,right]) {
        if (!eye) continue;
        expect(eye[2], id).toBeGreaterThan(eye[0]);
        expect(Math.abs((eye[0]+eye[2])/2-x), id).toBeLessThan(r);
        expect(Math.max(Math.abs(eye[1]-y),Math.abs(eye[3]-y))+eye[4], id).toBeLessThan(29);
      }
      expect(poseAt(pose, id, 0, 0, 0, 0, 1)[3], id).toBeGreaterThan(.6);
    }
    for (const id of ['sha_wujing_awakened','sun_wukong_awakened','guanyin_awakened','xingtian']) {
      expect(poseAt(pose,id,0,0,0,0,1)[3], id).toBe(0);
      expect(pose[40]+pose[41]).toBe(0);
    }
  });

  it('clears light paths and blink masks when reusing a buffer across different editions', () => {
    const pose = new Float32Array(POSE_FLOATS);
    for (const id of ['hou_yi','enemy_fire_demon','enemy_chaos_fiend']) {
      expect(poseAt(pose,id,1)[42], id).toBeGreaterThan(1);
    }
    expect(poseAt(pose,'hou_yi_awakened',1)[42]).toBe(0);
    expect(poseAt(pose,'absent',1).every(v=>v===0)).toBe(true);
  });
});
