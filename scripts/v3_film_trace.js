/** Read-only cold-start probe. It observes real timestamps and does not
 * capture pixels, modify settings, force layout or advance the application. */
() => {
  const app = window.__MYTHBORNE__;
  const rows = [], marks = [], longAnimations = [], longTasks = [];
  function mark(label) {
    const name = 'mythborne-' + label;
    const {startTime} = performance.mark(name);
    marks.push({name, ms:startTime});
  }
  if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) longAnimations.push({
        start:e.startTime, duration:e.duration, blocking:e.blockingDuration, render:e.renderStart, style:e.styleAndLayoutStart,
        scripts:e.scripts.map(s=>({
          name:s.sourceFunctionName, position:s.sourceCharPosition, start:s.startTime, duration:s.duration,
          invoker:s.invoker, style:s.forcedStyleAndLayoutDuration, pause:s.pauseDuration,
        })),
      });
    }).observe({type:'long-animation-frame'});
  }
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) longTasks.push([e.startTime,e.duration,e.name]);
    }).observe({type:'longtask'});
  }
  const start = app.startBattle;
  app.startBattle = function(stage) {
    if (stage.id !== '1-1') throw Error('Unexpected new account stage');
    mark('launch');
    const value=start.call(this,stage,2719);
    mark('launch-return');
    return value;
  };
  let previousScene, previousCards, previousResults, previousCast;
  const tick = t => {
    const now = performance.now();
    rows.push([now,t]);
    const scene = app.battleResult ? 'settlement' : app.screen;
    if (scene !== previousScene) { mark(scene); previousScene=scene; }
    if (scene === 'battle') {
      const state=app.battleState;
      if (state.totalCardsPlayed !== previousCards) {
        previousCards=state.totalCardsPlayed;
        mark('card-'+previousCards);
      }
      if (state.phase==='finished' && previousResults!==state) {
        previousResults=state;
        mark('logical-finish');
      }
      const action=app.choreo?.action?.cast;
      if (action && action !== previousCast) {
        previousCast=action;
        mark('action-'+action.deityId);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.traceState = {
    mark,
    report:()=>({rows,marks,longAnimations,longTasks,
      resources:performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname,r.startTime,r.duration]),
      fonts:[...document.fonts].map(f=>[f.family,f.status]),samples:app.sound.buffers.size,bgm:app.sound.getBgmMode(),
      glError:app.gl.gl.getError(), settings:app.settings, cold:app.coldStartMs,
    }),
  };
}
