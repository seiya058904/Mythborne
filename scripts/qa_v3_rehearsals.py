"""Prepare optional, local-only saves from the actual recording fixtures.

Exercise the game's file picker, import preview, rollback, restore, export and
reload in isolated offline browser contexts. No access to a player's profile.
"""
import argparse
import json
from playwright.sync_api import sync_playwright
from v3_film import ROOT, verify_web
from v3_projection import read, digest

MEDIA=ROOT/'output/v3'
SAMPLES=[
    ('trio','三圣临阵','casting-take-02/cast.json'),
    ('legend','悟空应劫','wukong-legend/fixture.json'),
    ('atlas','满藏试演','agate/fixture.json'),
]
ENSEMBLES=[
    ('storm','雷部双雄','realms-storm/example.json'),
    ('flame','太虚劫火','realms-flame/example.json'),
    ('west','西行渡海','realms-west/example.json'),
    ('stars','星火问天','realms-stars/example.json'),
]


def profile(folder,key,title,src):
    source=MEDIA/'films'/src
    data=read(source)
    save=data.get('save',data)
    assert save['version'] in (3,4,5) and save['slotIndex']==0
    save['playerName']=title
    output=folder/(key+'.json')
    if (key,title,src) in ENSEMBLES:
        assert read(source)==save
        output.write_bytes(source.read_bytes())
    else:
        output.write_text(json.dumps(save,ensure_ascii=False,indent=2),encoding='utf-8')
    return output,save,{'source':src,'sourceSha256':digest(source),'sha256':digest(output)}


def exercise(browser,origin,out,key,title,src):
    target,save,stats=profile(out,key,title,src)
    ctx=browser.new_context(offline=True,viewport={'width':1366,'height':768},accept_downloads=True,locale='zh-CN')
    p=ctx.new_page()
    p.set_default_timeout(60000)
    issues=[]
    p.on('pageerror',lambda err:issues.append(str(err)[:220]))
    p.on('console',lambda msg:issues.append(msg.text[:180]) if msg.type=='error' else None)
    p.on('request',lambda r:issues.append(r.url[:180]) if r.url!=origin and not r.url.startswith(('data:','blob:')) else None)

    def button(selector):
        p.locator(selector+':visible').first.click()

    def snap(name):
        p.wait_for_timeout(460)
        p.screenshot(path=out/(key+'-'+name+'.png'))

    def stored():
        return p.evaluate("""()=>[0,1,2].map(i=>localStorage.getItem('mythborne_save_v1_slot_'+i))""")

    def load():
        p.locator('.title-stage:visible').wait_for()
        p.wait_for_timeout(660)

    def pick():
        with p.expect_file_chooser() as chooser:
            button('[data-import="1"]')
        chooser.value.set_files(target)
        p.locator('[data-accept]').wait_for()
        assert title in p.locator('.restore').inner_text()

    def inspect():
        current=p.evaluate('window.__MYTHBORNE__.save')
        assert current['slotIndex']==1 and current['version']==5
        for name in ('playerName','roster','treasures','formation','equippedTreasures',
                     'deckScrolls','endlessFloor','gold','jade'):
            expected=save[name]
            if name=='equippedTreasures' and len(expected)==3:
                expected=expected+[None]
            assert current[name]==expected, (name,current[name],expected)
        score=p.locator('[data-squad-total]').first.inner_text().replace(',','').strip()
        return int(score)

    try:
        p.goto(origin)
        load()
        original=stored()
        assert original[0] and original[1:]==[None,None]
        button('[data-open-modal=slots]')
        snap('slots')
        pick()
        snap('preview')
        assert stored()==original
        button('[data-abandon]')
        assert stored()==original
        pick()
        button('[data-accept]')
        load()
        snap('resume')
        after=stored()
        assert original[0]==after[0] and after[1] and after[2] is None
        score=inspect()
        button('[data-open-modal=slots]')
        with p.expect_download() as exported:
            button('[data-export="1"]')
        download=exported.value
        assert read(download.path())==json.loads(after[1])
        button('[data-close-modal]')
        p.reload()
        load()
        assert inspect()==score and stored()[0]==original[0]
        if key=='legend':
            button('[data-nav=roster]')
            button('[data-candidate=sun_wukong]')
            button('[data-destiny=sun_wukong]')
            snap('trial')
        elif key=='trio' or (key,title,src) in ENSEMBLES:
            button('[data-nav=campaign]')
            if key!='trio':
                from v3_film import select_stage
                cast=read((MEDIA/'films'/src).with_name('cast.json'))
                assert score==cast['power'] and save==cast['save']
                select_stage(p,cast['stage'])
            snap('campaign')
        else:
            button('[data-nav=treasures]')
            snap('treasures')
        assert not issues,issues
        stats.update(key=key,title=title,power=score,deities=len(save['roster']),treasures=len(save['treasures']),
                     scrolls=len(save['unlockedScrolls']),path=target.name,confirmed=True,cancelled=True,reload=True,
                     exported=download.suggested_filename,errors=issues)
        print(key,title,score,stats['deities'],stats['treasures'],stats['scrolls'],flush=True)
        return stats
    except Exception:
        print(issues)
        snap('interrupted')
        raise
    finally:
        ctx.close()


def run(folder,web,delivery,ensembles=False):
    src=delivery/'offline/index.html'
    assert digest(src)==read(delivery/'manifest.json')['embedded']['index.html']
    report=dict(buildSha256=verify_web(web),offline=digest(src),examples=[])
    folder.mkdir(exist_ok=False)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist'])
        report['version']=browser.version
        for spec in (ENSEMBLES if ensembles else SAMPLES):
            report['examples'].append(exercise(browser,src.resolve().as_uri(),folder,*spec))
        browser.close()
    (folder/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')


if __name__=='__main__':
    import re
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--name',default='rehearsals')
    parser.add_argument('--ensembles',action='store_true',help='Check four full-collection film casts')
    parser.add_argument('--web',default='output/v4/release/web')
    parser.add_argument('--edition',default='output/v4/release/edition')
    parser.add_argument('--creation',help='Six-hero fixture directory generated by v3_film_realms')
    opts=parser.parse_args()
    if opts.creation:
        if not re.fullmatch(r'[a-zA-Z0-9_-]+',opts.creation):
            parser.error('Invalid fixture name')
        ENSEMBLES=[('creation','造化补天',opts.creation+'/example.json')]
        opts.ensembles=True
    if not re.fullmatch(r'[a-zA-Z0-9_-]+',opts.name):
        parser.error('Choose a new folder name')
    run(MEDIA/opts.name,ROOT/opts.web,ROOT/opts.edition,opts.ensembles)
