import './ui/styles.css';
import './ui/imperial.css';
import './ui/silk.css';
import { assetUrl } from './assets';
import { astrolabe } from './ui/ornament';
import { requestTitleArt } from './render/glEngine';
import { MythborneApp } from './ui/app';

for (const atlas of ['regalia', 'waves', 'icons', 'scroll', 'washes', 'dais', 'omens', 'jewels', 'register', 'dragoncase', 'aureoles', 'ascension', 'cirrus', 'ming', 'portal', 'lacquer', 'medallions', 'skyarchive', 'invocations', 'caskets', 'oracle', 'clasps', 'writ', 'votives', 'cinnabar', 'pillars', 'axes', 'dawn', 'enamel', 'glaives', 'tempest', 'inks', 'edicts', 'swords', 'poles', 'arsenal', 'crest', 'decrees']) {
  document.documentElement.style.setProperty(`--${atlas}`, `url("${assetUrl(`./assets/ui/${atlas}.png`)}")`);
}

for (const name of ['daoyuan','immortals','endpapers','vestments','impact-seals','fanfare','moon-terrace','preference-scroll']) {
  document.documentElement.style.setProperty(`--${name}`, `url("${assetUrl(`./assets/ui/${name}.webp`)}")`);
}

const opening = document.querySelector<HTMLDialogElement>('#opening')!;
opening.querySelector('.sunrise')!.innerHTML = astrolabe;
for(const layer of ['far','mid','fg']) {
  opening.style.setProperty(`--dawn-${layer}`, `url("${assetUrl(`./assets/scenes/sanctum_${layer}.png`)}")`);
}
const copy = opening.querySelector('p')!;
const reload = opening.querySelector('button')!;
reload.onclick = () => location.reload();
opening.oncancel = e => e.preventDefault();
opening.showModal();
const masthead = new Image();
masthead.src = assetUrl('./assets/ui/ming.png');
void masthead.decode().then(()=>opening.classList.add('inscribed')).catch(()=>{ /* keep live text */ });

function displayState(state: 'lost'|'ready'|'failed', error?: unknown) {
  if (state === 'ready') {
    opening.close();
    return;
  }
  if (!opening.open) opening.showModal();
  reload.hidden = false;
  if (state === 'lost') {
    copy.textContent = '画面暂时中断，演武已暂停。正在恢复…';
  } else {
    console.error('Mythborne initialization failed', error);
    copy.textContent = error instanceof Error && /WebGL2 unavailable/.test(error.message)
      ? '当前浏览器无法绘制战场。请开启硬件加速，或换用支持 WebGL 2 的浏览器。'
      : '未能载入画卷。请检查网络，或重新解压完整的离线包后再试。';
  }
}

requestTitleArt();
const app = new MythborneApp();
// Give the compositor a first frame even on synchronous WebGL drivers.
function start() {
  void app.init(displayState).then(() => {
    if (app.gl.isReady()) displayState('ready');
  }).catch(error => displayState('failed', error));

  // Deterministic inspection hook for local verification and frame telemetry.
  (window as unknown as { __MYTHBORNE__: MythborneApp }).__MYTHBORNE__ = app;
}
if (document.hidden) start();
else requestAnimationFrame(()=>setTimeout(start,0));
