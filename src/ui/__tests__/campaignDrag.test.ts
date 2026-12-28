import { afterEach, expect, it, vi } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import { propose } from '../../engine/loadout';
import { formationPower } from '../../engine/power';
import type { MythborneApp } from '../app';
import { CampaignView } from '../campaign';
import { fmt } from '../insignia';

afterEach(()=>vi.unstubAllGlobals());

it('quotes occupied and empty slots without changing the lineup during a reserve preview',()=>{
  const save=createFreshSave(0), view=new CampaignView();
  save.roster.laojun={id:'laojun',level:2,stars:1,realm:0,skillLv:1};
  const original=structuredClone(save);
  const slots=view['positions'](save,'laojun');
  expect(slots.some(slot=>!slot.o)).toBe(true);
  expect(slots.some(slot=>slot.o)).toBe(true);
  for(const [i,slot] of slots.entries()) {
    const plan=propose(save,'deity',i,'laojun');
    if(!plan.ok)throw new Error(plan.reason);
    const delta=formationPower(plan.draft).total-formationPower(save).total;
    const projected='全阵 '+(delta>0?'+':'')+fmt(delta);
    expect(slot.caption).toContain(projected);
    expect(slot.label).toContain(projected);
  }
  expect(view['positions'](save,'').every(slot=>!slot.label.includes('全阵'))).toBe(true);
  expect(save).toEqual(original);
});

function board(type:string,free=false) {
  const win=new EventTarget(), doc=new EventTarget();
  vi.stubGlobal('window',win);
  vi.stubGlobal('document',doc);
  const disconnect=vi.fn();
  vi.stubGlobal('ResizeObserver',class {observe=vi.fn(); disconnect=disconnect;});
  const button=Object.assign(new EventTarget(),{
    dataset:{formSlot:'0',editScroll:'0'}, classList:{remove:vi.fn()}, isConnected:false,
    setPointerCapture:vi.fn(), hasPointerCapture:()=>true, releasePointerCapture:vi.fn(),
  }) as unknown as HTMLButtonElement;
  const field={closest:()=>({clientHeight:100,scrollHeight:100}),classList:{toggle:vi.fn(),contains:()=>free}};
  const page={
    querySelector:(q:string)=>(q==='.scroll-slots' && type==='scroll') || q.startsWith('.squad-field') ? field : null,
    querySelectorAll:()=>[button],
  } as unknown as HTMLElement;
  const view=new CampaignView();
  view['bindFormationDrag'](page,{save:createFreshSave(0)} as MythborneApp);
  const down={pointerId:9,isPrimary:true,button:0,clientX:35,clientY:20} as PointerEvent;
  const start=()=>{
    button.onpointerdown!(down);
    expect(button.onpointerup).toBeTypeOf('function');
  };
  return {win,doc,button,view,down,start,disconnect};
}

it.each([
  ['board label on a scrolling board',false,false,false,false],
  ['board label with all rows visible',true,false,false,true],
  ['board portrait on a scrolling board',false,false,true,true],
  ['reserve name on a full board',true,true,false,false],
  ['reserve portrait on a scrolling board',false,true,true,true],
] as const)('reserves touch capture for a drag handle – %s',(_case,free,reserve,grip,lift)=>{
  const {button,down,view}=board('formation',free);
  if(reserve)button.dataset.reserve='nezha';
  const target={closest:(selector:string)=>grip && selector===(reserve?'[data-reserve]>i':'.commander')};
  button.onpointerdown!(Object.assign({},down,{target,pointerType:'touch'}));
  expect(button.setPointerCapture).toHaveBeenCalledTimes(lift?1:0);
  view.unmount();
});

it.each(['formation','scroll'])('cancels %s capture on interruption and detaches its listeners',type=>{
  const {win,doc,button,down,start}=board(type);
  start();
  win.dispatchEvent(new Event('blur'));
  expect(button.onpointerup).toBeNull();
  start();
  doc.dispatchEvent(new Event('visibilitychange'));
  expect(button.onpointerup).toBeNull();
  start();
  win.dispatchEvent(new Event('pagehide'));
  expect(button.onpointerup).toBeNull();
  start();
  button.onpointermove!({...down,pointerType:'mouse',buttons:0} as PointerEvent);
  expect(button.onpointerup).toBeNull();
  start();
  doc.dispatchEvent(Object.assign(new Event('lostpointercapture'),{pointerId:8}));
  expect(button.onpointerup).toBeTypeOf('function');
  doc.dispatchEvent(Object.assign(new Event('lostpointercapture'),{pointerId:9}));
  expect(button.onpointerup).toBeNull();
  start();
  button.onpointercancel!(down);
  win.dispatchEvent(new Event('blur'));
  doc.dispatchEvent(new Event('visibilitychange'));
  expect(button.releasePointerCapture).toHaveBeenCalledTimes(4);
  expect(button.classList.remove).toHaveBeenCalledTimes(6);
});

it.each(['formation','scroll'])('Escape cancels only the active %s press and leaves the next tap live',type=>{
  const {win,button,down,start}=board(type);
  const key=(key:string)=>win.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key}));
  const tap=(detail:number)=>{
    const e=Object.assign(new Event('click',{cancelable:true}),{detail}) as PointerEvent;
    return button.dispatchEvent(e);
  };
  start();
  button.onpointercancel!({...down,pointerId:8} as PointerEvent);
  expect(key('ArrowLeft')).toBe(true);
  expect(button.onpointerup).toBeTypeOf('function');
  expect(key('Escape')).toBe(false);
  expect(button.onpointerup).toBeNull();
  expect(key('Escape')).toBe(true);
  expect(tap(0)).toBe(true);
  expect(tap(1)).toBe(false);
  start();
  button.onpointerup!(down);
  expect(tap(1)).toBe(true);
  start();
  win.dispatchEvent(new Event('resize'));
  expect(button.onpointermove).toBeNull();
  start();
  button.onpointerup!(down);
  expect(tap(1)).toBe(true);
});

it.each(['formation','scroll'])('releases an interrupted %s grip while retaining the board',type=>{
  const {view,button,down,start,disconnect}=board(type);
  start();
  view.cancelGesture();
  view.cancelGesture();
  expect(button.onpointerup).toBeNull();
  expect(button.releasePointerCapture).toHaveBeenCalledTimes(1);
  expect(disconnect).not.toHaveBeenCalled();
  start();
  button.onpointerup!(down);
  expect(button.dispatchEvent(Object.assign(new Event('click',{cancelable:true}),{detail:1}))).toBe(true);
  view.unmount();
});

it.each(['formation','scroll'])('releases a held %s press before replacing its board',type=>{
  const {view,win,doc,button,start,disconnect}=board(type);
  start();
  view.unmount();
  view.unmount();
  win.dispatchEvent(new Event('blur'));
  doc.dispatchEvent(new Event('visibilitychange'));
  expect(button.releasePointerCapture).toHaveBeenCalledTimes(1);
  expect(button.onpointerup).toBeNull();
  expect(disconnect).toHaveBeenCalledTimes(type==='formation'?1:0);
});
