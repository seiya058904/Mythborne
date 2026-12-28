import { afterEach, expect, it, vi } from 'vitest';
import { bindDragClick, pressSurface, touchSeal } from '../sealRipple';

class Surface extends EventTarget {
  isConnected=true;
  pressed=false;
  classList={
    add:()=>{this.pressed=true;},
    remove:()=>{this.pressed=false;},
  };
  constructor(private readonly exempt=false) {super();}
  closest(){return this;}
  matches(){return this.exempt;}
}

function setup() {
  const win=new EventTarget(),doc=new EventTarget();
  vi.stubGlobal('window',win);
  vi.stubGlobal('document',doc);
  vi.stubGlobal('Element',Surface);
  const down=(target:Surface,pointerId=1,pointerType='touch',isPrimary=true)=>{
    pressSurface({target,pointerId,pointerType,isPrimary,button:0} as unknown as PointerEvent);
  };
  const end=(type:string,pointerId=1)=>win.dispatchEvent(Object.assign(new Event(type),{pointerId}));
  return {win,doc,down,end};
}

afterEach(()=>{
  window.dispatchEvent(new Event('blur'));
  vi.unstubAllGlobals();
});

it('ignores the compatibility click and its seal without swallowing a new tap or keyboard activation',()=>{
  setup();
  const key=new Surface();
  const suppress=bindDragClick(key as unknown as HTMLElement);
  const click=(detail:number)=>key.dispatchEvent(Object.assign(new Event('click',{cancelable:true}),{detail}));
  suppress(true);
  // The document checks the seal before the target receives its click.
  touchSeal({target:key,button:0,detail:1} as unknown as MouseEvent);
  expect(click(0)).toBe(true);
  expect(click(1)).toBe(false);
  expect(click(1)).toBe(true);
  suppress(true);
  suppress(false);
  expect(click(1)).toBe(true);
});

it('keeps a touch press local to one pointer and leaves exempt surfaces untouched',()=>{
  const {down,end}=setup();
  const key=new Surface(),other=new Surface(),card=new Surface(true);
  down(card);
  down(other,1,'mouse');
  down(key);
  down(other,2,'touch',false);
  end('pointerup',2);
  expect([card.pressed,other.pressed,key.pressed]).toEqual([false,false,true]);
  end('pointercancel');
  expect(key.pressed).toBe(false);
  down(other,3,'pen');
  end('pointerup',3);
  expect(other.pressed).toBe(false);
});

it.each(['blur','resize','pagehide','visibilitychange','lostpointercapture','Escape'])(
  'releases a touch surface on %s and accepts the next tap',type=>{
    const {win,doc,down,end}=setup();
    const key=new Surface();
    down(key);
    expect(key.pressed).toBe(true);
    if(type==='Escape')win.dispatchEvent(Object.assign(new Event('keydown'),{key:type}));
    else if(type==='visibilitychange')doc.dispatchEvent(new Event(type));
    else {
      if(type==='lostpointercapture')key.isConnected=false;
      end(type);
    }
    expect(key.pressed).toBe(false);
    const next=new Surface();
    down(next,2);
    expect(next.pressed).toBe(true);
    end('pointerup',2);
    expect(next.pressed).toBe(false);
  },
);
