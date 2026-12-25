"""Exercise the game mixer in a fresh Chrome profile, including a transient failure."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from v3_film import local_web

READY = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
METER = """() => {
  window.audio = window.__MYTHBORNE__.sound;
  const meter = audio.ctx.createAnalyser();
  audio.bgmGain.connect(meter);
  const waveform = new Float32Array(meter.fftSize);
  window.peak = () => {
    meter.getFloatTimeDomainData(waveform);
    return Math.max(...waveform.map(Math.abs));
  };
}"""


def run(browser, url, fail):
    with browser.new_context(viewport={'width': 1366, 'height': 768}) as context:
        page = context.new_page()
        page.set_default_timeout(90000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if fail:
            page.route('**/bgm_menu.m4a', lambda route: route.abort(), times=1)
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function(READY)
        page.locator('[data-nav=campaign]:visible').first.click()
        page.evaluate(METER)
        if fail:
            page.wait_for_function("audio.getBgmMode()==='fallback'", timeout=5000)
        page.wait_for_function("audio.getBgmMode()==='audio' && audio.bgmBuffers.size===2 && peak()>.002")
        assert page.evaluate("audio.currentBgmUrl.endsWith('bgm_menu.m4a') && audio.currentBgmSource.loop")
        # Start a switch and reverse it without yielding a microtask.
        page.evaluate("""() => {
          window.first = audio.currentBgmSource;
          audio.setBgmMood('battle');
          audio.setBgmMood('menu');
        }""")
        page.wait_for_timeout(850)
        assert page.evaluate('audio.currentBgmSource===first && peak()>.001')
        page.evaluate("audio.applySettings({...audio.settings,bgmVol:0})")
        page.wait_for_function('peak()<.00001 && audio.bgmGain.gain.value<.00001')
        page.evaluate("audio.applySettings({...audio.settings,bgmVol:.5})")
        page.wait_for_function('peak()>.004')
        print(url, 'retry' if fail else 'normal', 'menu', page.evaluate('peak()'))
        page.locator('#btn-launch-battle').click()
        page.wait_for_function("audio.currentBgmUrl?.endsWith('bgm_battle.m4a') && audio.currentBgmTrackGain.gain.value>.99 && peak()>.002")
        page.evaluate("window.prev=audio.currentBgmSource; audio.setBgmMood('boss')")
        page.wait_for_timeout(850)
        assert page.evaluate("prev===audio.currentBgmSource && prev.loop && peak()>.0001")
        print('battle', page.evaluate('peak()'), 'errors', errors)
        assert not errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('web', type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw, local_web(args.web.resolve()) as origin:
        chrome = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-webgl','--ignore-gpu-blocklist'])
        try:
            for degraded in (False, True):
                run(chrome, origin, degraded)
        finally:
            chrome.close()
