/** Loaded into a one-tab, disposable localhost browser by v3_film.py.
 * Only app.startBattle is wrapped: the public launch button supplies the stage.
 * Never advances the game clock, dispatches combat events or changes battle state.
 */
async ({ seed, stage, width, height, fps, codec, bitrate, probe, directed = false }) => {
  const app = window.__MYTHBORNE__;
  const t0 = performance.now();
  const now = () => Math.round((performance.now() - t0) * 100) / 100;
  const marks = [], frames = [], captured = [], tasks = [], actions = [], contacts = [], banners = [];
  const mark = (name, data = {}) => marks.push({ name, ms: now(), ...data });
  const original = app.startBattle;
  if (!directed) app.startBattle = function (selected) {
    if (selected.id !== stage) throw Error('Incorrect stage ' + selected.id);
    mark('launch', { stage: selected.id, seed });
    return original.call(this, selected, seed);
  };
  const cfg = app.settings;
  if ((!directed && !cfg.autoPlayCards) || cfg.battleSpeed !== 1 || cfg.skipUltCutscene || cfg.reducedMotion || cfg.muted) {
    throw Error('This take requires default smart play and full-speed presentation at 1x.');
  }
  const gl = app.gl.gl;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null;
  const info = { renderer, width, height, fps, codec, bitrate, settings:{...cfg}, saveVersion:app.save.version };
  let observer, raf, prior, lastScene, reader, processorTrack, recording, previousBanner, previousHit;
  const next = timestamp => {
    frames.push([now(), +timestamp.toFixed(2)]);
    const scene = app.battleResult ? 'settlement' : app.screen;
    if (scene !== lastScene) { lastScene = scene; mark('scene', {scene}); }
    const current = app.choreo?.action;
    const action = current?.cast ?? null;
    if (action !== prior) {
      prior = action;
      actions.push([now(), action?.deityId ?? null, action?.skillKind ?? null, action?.skillName ?? null]);
    }
    const hit = current && current.phase !== 'approach' ? current.hits?.[current.index] : null;
    if (hit && hit !== previousHit) {
      previousHit = hit;
      contacts.push([now(), action.deityId, action.skillKind, current.index, hit.amount, hit.crit, hit.targetUid]);
    }
    const banner = app.choreo?.activeBanner;
    if (banner !== previousBanner) {
      previousBanner = banner;
      banners.push([now(), banner?.tag ?? null, banner?.title ?? null]);
    }
    raf = requestAnimationFrame(next);
  };
  raf = requestAnimationFrame(next);
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    observer = new PerformanceObserver(entries => {
      for (const entry of entries.getEntries()) tasks.push([+(entry.startTime-t0).toFixed(2), entry.duration]);
    });
    observer.observe({ type: 'longtask' });
  }
  const chunks = [], errors = [];
  let video, mix, dest, recorder;
  async function acquire() {
    mark('request-tab');
    const stream = await Promise.race([
      navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface:'browser', width:{ ideal:width }, height:{ ideal:height }, frameRate:{ideal:fps,max:fps} },
        audio:false, preferCurrentTab:true, selfBrowserSurface:'include',
        monitorTypeSurfaces:'exclude', surfaceSwitching:'exclude',
      }),
      new Promise((_, reject) => setTimeout(() => reject(Error('Game tab capture timeout')), 10000)),
    ]);
    video = stream.getVideoTracks()[0];
    if (video.getSettings().displaySurface !== 'browser') {
      stream.getTracks().forEach(t=>t.stop());
      throw Error('Only the isolated game tab is permitted.');
    }
    video.contentHint='motion';
    await video.applyConstraints({frameRate:{ min:fps, ideal:fps, max:fps }});
    info.capture = video.getSettings();
    // Chrome can report the pre-emulation viewport before the first tab frame.
    for (let i=0;i<20 && (info.capture.width!==width || info.capture.height!==height);i++) {
      await new Promise(resolve=>setTimeout(resolve,50));
      info.capture = video.getSettings();
    }
    if (info.capture.width !== width || info.capture.height !== height) {
      video.stop();
      throw Error(`Capture size mismatch: ${info.capture.width}x${info.capture.height}, expected ${width}x${height}`);
    }
    const ctx = app.sound.ctx;
    if (!ctx || ctx.state !== 'running' || app.sound.getBgmMode() !== 'audio') throw Error('Public game sound unavailable');
    dest = ctx.createMediaStreamDestination();
    app.sound.masterGain.connect(dest);
    info.sampleRate = ctx.sampleRate;
    info.samples = app.sound.buffers.size;
    info.bgm = app.sound.getBgmMode();
    mix = new MediaStream([video, ...dest.stream.getAudioTracks()]);
    recorder = new MediaRecorder(mix, { mimeType:codec, audioBitsPerSecond:192000, videoBitsPerSecond:bitrate });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = e => errors.push(String(e.error));
    if (probe && window.MediaStreamTrackProcessor) {
      processorTrack = video.clone();
      reader = new MediaStreamTrackProcessor({track:processorTrack}).readable.getReader();
      (async () => {
        for (;;) {
          const {done,value} = await reader.read();
          if (done) break;
          captured.push([now(), value.timestamp / 1000]);
          value.close();
        }
      })().catch(e=>errors.push(String(e)));
    }
    mark('tab-ready');
    return info;
  }
  function start() {
    if (!video || video.readyState !== 'live' || video.muted) throw Error('Video source unavailable');
    recorder.start(1000);
    recording = now();
    mark('recording', {audio:app.sound.ctx.currentTime});
    recorder.onstart = () => mark('encoder-start');
  }
  async function prime() {
    // A separate encoder rehearsal on the campaign page. No game footage
    // from the main take is cut away, shifted or combined with this run.
    mark('prime-start');
    const warm = new MediaRecorder(mix, { mimeType:codec, audioBitsPerSecond:192000, videoBitsPerSecond:bitrate });
    await new Promise((resolve,reject) => {
      warm.onerror = e => reject(e.error);
      warm.onstart = resolve;
      warm.start(250);
      setTimeout(()=>reject(Error('Encoder rehearsal timed out')),10000);
    });
    mark('prime-ready');
    await new Promise(resolve=>setTimeout(resolve,550));
    await new Promise(resolve=>{ warm.onstop=resolve; warm.stop(); });
    mark('prime-stop');
  }
  async function finish() {
    const stopped = new Promise(resolve=>recorder.onstop=resolve);
    recorder.stop();
    const end = now();
    mark('stopping', {audio:app.sound.ctx.currentTime});
    await stopped;
    cancelAnimationFrame(raf);
    observer?.disconnect();
    if (reader) await reader.cancel();
    processorTrack?.stop();
    mix.getTracks().forEach(t=>t.stop());
    app.sound.masterGain.disconnect(dest);
    const blob = new Blob(chunks,{type:recorder.mimeType});
    const link = document.createElement('a');
    link.download = codec.startsWith('video/mp4') ? 'master.mp4' : 'master.webm';
    link.href = URL.createObjectURL(blob);
    link.click();
    const battle = app.battleState;
    return {
      ...info, bytes:blob.size, mime:recorder.mimeType, recording, end, duration:end-recording, frames,captured,tasks,marks,actions,contacts,banners,errors,
      battle: battle && {
        stage:battle.stageId,seed:battle.seed,round:battle.round,winner:battle.winner,cards:battle.totalCardsPlayed,
        settled:!!app.battleResult,glError:gl.getError(),battles:app.save.totalBattles,wins:app.save.totalWins,
      },
    };
  }
  window.film = { acquire, start, prime, finish, mark };
  return { ...info, supported: MediaRecorder.isTypeSupported(codec) };
}
