"""Validate the deployed entry, static resources and displayed Hongjun power."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hashlib import sha256
import json, sys
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
root=Path('output/v740')
web=root/'web'
url=sys.argv[1]
live=url.startswith('https://')
out=root/('live' if live else 'local')
out.mkdir(exist_ok=True)
expected=json.loads((root/'delivery/manifest.json').read_text())['source']
def check(k):
    with urlopen(urljoin(url,k),timeout=65) as req:
        digest=sha256(req.read()).hexdigest()
    return k,digest
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':1440,'height':900})
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    fixture=Path('output/balance/rehearsal.json').read_text('utf8')
    p.add_init_script("if(!localStorage.getItem('mythborne_save_v1_slot_0'))localStorage.setItem('mythborne_save_v1_slot_0',"+json.dumps(fixture)+");")
    p.goto(url,wait_until='domcontentloaded',timeout=90000)
    print(p.title(),flush=True)
    assert 'V7.4.0' in p.title()
    p.locator('[data-nav=roster]').first.click(timeout=90000)
    p.locator('[data-candidate=hongjun]').first.click()
    p.wait_for_timeout(800)
    view=p.locator('body').inner_text()
    (out/'roster.txt').write_text(view,encoding='utf8')
    p.screenshot(path=str(out/'hongjun.png'))
    assert '110263' in view.replace(',',''),view[:300]
    assert not errors,errors
    b.close()
keys=['index.html','THIRD_PARTY_LICENSES.md']+[k for k in expected if k.endswith(('.js','.css')) or '/bgm/' in k]
with ThreadPoolExecutor(max_workers=4) as pool:
    actual=dict(pool.map(check,keys))
(out/'hashes.json').write_text(json.dumps(actual,indent=2),encoding='utf8')
diff=[k for k in actual if actual[k]!=expected[k]]
print('Checked',len(actual),'differences',diff)
assert not diff,diff
