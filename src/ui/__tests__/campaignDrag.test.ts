import { afterEach, expect, it, vi } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import type { MythborneApp } from '../app';
import { CampaignView } from '../campaign';

afterEach(()=>vi.unstubAllGlobals());

it.each(['formation','scroll'])('cancels %s capture on interruption and detaches its listeners',type=>{
  const win=new EventTarget(), doc=new EventTarget();
  vi.stubGlobal('window',win);
  vi.stubGlobal('document',doc);
  const button={
    dataset:{formSlot:'0',editScroll:'0'}, classList:{remove:vi.fn()}, isConnected:false,
    setPointerCapture:vi.fn(), hasPointerCapture:()=>true, releasePointerCapture:vi.fn(),
  } as unknown as HTMLButtonElement;
  const field={closest:()=>({clientHeight:100,scrollHeight:100}),classList:{toggle:vi.fn()}};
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
  start();
  win.dispatchEvent(new Event('blur'));
  expect(button.onpointerup).toBeNull();
  start();
  doc.dispatchEvent(new Event('visibilitychange'));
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
  expect(button.releasePointerCapture).toHaveBeenCalledTimes(3);
  expect(button.classList.remove).toHaveBeenCalledTimes(5);
});
