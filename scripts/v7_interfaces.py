"""Build the offline V7 interface comparison from the repository root.
A staged copy keeps its preview beside this script. Only the standard library is used.
"""
import base64
import hashlib
import json
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = Path.cwd()
DATA = ROOT / 'output/v7'
SOURCE = DATA / 'external-b'
DEST = (DATA if HERE == ROOT / 'scripts' else HERE) / 'interfaces.html'
UPDATE = 'B008/review32'


def check(ok, name):
    if not ok:
        raise ValueError(f'Interface evidence mismatch: {name}')


def read(path):
    report = json.loads((SOURCE / path).read_text(encoding='utf-8-sig'))
    check(not report.get('errors'), path)
    return report


def verify():
    current = read(f'{UPDATE}/measurements.json')
    check(all(ok for _, ok in current['tests']) and
          {'saved purchase', 'too expensive', 'disabled cover did not spend',
           'bronze shared', 'epic shared', 'primordial shared'} <= {k for k, _ in current['tests']}, 'UI checks')
    for key in ('390-nezha', '1024-deity-disabled'):
        photo = (SOURCE / UPDATE / (key + '.jpg')).read_bytes()
        check(hashlib.sha256(photo).hexdigest() == current[key + 'Sha'], key)
    original = read('B001/before/measurements.json')['states']['390-nezha']
    growth = current['preview']
    check(original['balance'] == growth['gold'] == 1800 and original['pay'][1:] == ['3', '45', False]
          and growth['button'] == ['2', '3', '45', False] and current['saved'] == [3, 1755], 'growth')
    for shot, start in [(original, '19,086'), (growth, '19,332')]:
        check(all(word in shot['text'] for word in (start, '+227', '+255', '1,800', '45', '1,755')), start)
    catalog = current['catalog']
    heroes = catalog['heroes']
    tiers = Counter((h['level'], h['cost'], h['training']) for h in heroes)
    check(tiers == {(30, 1, 3190): 6, (40, 4, 5265): 15, (45, 9, 6490): 6,
                    (50, 9, 7840): 3, (50, 15, 15680): 2}, 'ascension requirements')
    check({h['id'] for h in heroes if h['cost'] == 15} == {'luohou', 'hongjun'}
          and '50 级可证道，需 9 枚鸿蒙道源' in growth['text'], 'training examples')
    rates = current['rates']
    check(len(heroes) == 32 and len(rates) == 28 and set(rates) == {h['id'] for h in heroes if h['summon']}
          and rates['luohou'] == '0.024%' and rates['hongjun'] == '0.016%', 'individual rates')
    packs = catalog['packs']
    check([(packs[k]['costJade'], packs[k]['originStep']) for k in ('bronze', 'epic', 'primordial')]
          == [(100, 3), (200, 6), (420, 13)] and packs['primordial']['weights'][4] == 1.6, 'packs')
    check(catalog['pity'] == {'gold': 5, 'red': 60} and
          {t['id']: t['goal'] for t in catalog['targets']} == {'luohou': 900, 'hongjun': 1500}, 'pity')
    team = read('B003/release/metrics.json')
    preview = team['shots']['390x844-rec']['r']
    check(team['layout_checks'] == 'passed' and preview['gap'] == 0 and
          len(preview['buttons']) == 2 and all(btn[3] for btn in preview['buttons']), 'team')
    initial = read('B002/quick/repro.json')
    check(initial['samePaint'] and initial['insufficient']['disabled'] and
          '还差 220' in initial['insufficient']['hint'], 'seal before')
    old, new = [read(f'B006/{folder}/report.json') for folder in ('run', 'release')]
    seal = current['seal']
    check(seal['disabled'] and seal['cover'] and seal['free'] == 0 and seal['jade'] == 200 and
          seal['caption'] == '持有 200 灵玉' and '还差 220' in seal['hint'] and seal['over'] == [0, 0]
          and seal['paint'] != initial['insufficient']['background'], 'seal after')
    check(all(s in seal['text'] for s in ('4 / 5', '10 / 60', '1.6%', '本卷 +13', '900', '1,500')), 'seal rules')
    for report, expected in [(old, 32), (new, 0)]:
        rows = next(r for r in report['screens']['1024-dealt']['parts'] if r[0] == 'war-rows')
        check(rows[6] - rows[7] == expected, 'battle report overflow')
    tests = new['tests']
    names = {test[0] for test in tests}
    check(all(test[1] for test in tests) and {'gift applied before jade', 'no debit on seal',
          'read report no changes', 'next retains reward', 'readback after battle'} <= names
          and sum(name.startswith('metric 1024 ') for name in names) == 7, 'interaction checks')


def embed(path):
    image = (SOURCE / path).read_bytes()
    mime = 'png' if path.endswith('.png') else 'jpeg'
    return f'data:image/{mime};base64,' + base64.b64encode(image).decode('ascii')


def cases():
    return [
        dict(tab='神将修行', scene='哪吒 · 2 级升至 3 级', title='升一级，单卡和全阵各涨多少？',
             before='全阵和单卡增幅分列在等级滑杆的上下两侧。',
             after='两项战力并排显示，修为余额、消耗和升后余量也排在一起。',
             stats=[['单卡战力', '+227'], ['全阵战力', '+255']],
             test='点加减键切换预览。选「升1级」花费 45 修为，读取存档确认哪吒已到 3 级，修为从 1,800 减至 1,755。选到 50 级时，修为不足，按钮禁用。',
             note='两版全阵战力起点分别为 19,086 和 19,332，升一级都增加 255。哪吒证道需 50 级和 9 枚道源，同为 50 级的罗睺、鸿钧各需 15 枚。',
             size=[390, 844], crop=[0, 278, 390, 566],
             images=[embed('B001/before/390-nezha.png'), embed(f'{UPDATE}/390-nezha.jpg')]),
        dict(tab='推荐阵容', scene='东海哨卡 · 按练度推荐', title='确认前，看清后排三位神将',
             before='底部的「采用」挡住了后排神将的名字和站位。',
             after='六位神将都在确认栏上方，「取消」和「采用」贴在底边。',
             stats=[['上阵神将', '6 位'], ['携带秘卷', '1 卷']],
             test='滚到推荐理由，两个按钮仍能点到。另在「针对本关」里切换「仅调神将」和「全套将宝卷」，再点「取消」返回。',
             note='测试档补入了候补神将，未实际采用阵容。',
             size=[390, 844], crop=[0, 160, 390, 591],
             images=[embed(f'B003/{folder}/390x844-rec.jpg') for folder in ('before', 'release')]),
        dict(tab='寻仙启卷', scene='洪荒圣卷 · 需 420 灵玉', title='灵玉不够，封面也会提醒',
             before='按钮已禁用，却仍是红色。卷名下还提示「点击或右滑启封」。',
             after='按钮变灰，卷名下显示当前余额，下方保留差额和获取途径。',
             stats=[['持有灵玉', '200'], ['还差灵玉', '220']],
             test='点击封面没有进入确认页，灵玉仍为 200。展开「各神将概率」，可查到 32 位神将中可招募的 28 位。',
             note='两图均无洪荒圣卷赠卷，神品保底已累计 4 张，洪荒已累计 10 张。切换到「概率与保底」可对照右侧卷轴。',
             detail=dict(title='下一张能抽到谁？', scene='洪荒圣卷 · 概率与保底',
                         before='只列出各品阶的基础概率。洪荒单张为 6%，至多 35 张保底。',
                         after='洪荒单张基础概率调至 1.6%，至多 60 张保底。三卷共享普通保底，神品及以上仍至多 5 张。',
                         stats=[['罗睺魔祖', '0.024%'], ['鸿钧道祖', '0.016%']],
                         test='展开「各神将概率」，此时洪荒圣卷下一张抽到罗睺的概率为 0.024%，鸿钧为 0.016%。',
                         note='玄鹤、紫霄、洪荒三卷每卷分别增加 3、6、13 点定向进度，赠卷同计。罗睺 900 点、鸿钧 1,500 点，达标时首张必得尚未收录的对应神将。',
                         crop=[738, 200, 263, 476]),
             size=[1024, 768], crop=[281, 68, 460, 700],
             images=[embed('B002/quick/insufficient.jpg'), embed(f'{UPDATE}/1024-deity-disabled.jpg')]),
        dict(tab='战报明细', scene='东海哨卡 · 演武战报', title='战术牌一行也能看全',
             before='七项统计分成两排，末行被截断，得往下滚才能看完。',
             after='七项统计排成一行，五位神将和战术牌的明细都能直接看到。',
             stats=[['统计项', '7 项'], ['完整明细', '6 行']],
             test='逐项切换伤害、承伤、治疗等统计，奖励保持不变。进入下一关后刷新，奖励仍然保留。',
             note='截图来自两次实战。掉落和伤害会变化，这里只对照布局与操作。',
             size=[1024, 768], crop=[442, 123, 522, 511],
             images=[embed(f'B006/{folder}/1024-dealt.jpg') for folder in ('run', 'release')]),
    ]


def build():
    verify()
    data = cases()
    template = (HERE / 'v7_interfaces.html').read_text(encoding='utf-8-sig')
    check(template.count('__V7_INTERFACES__') == 1, 'template')
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    page = template.replace('__V7_INTERFACES__', payload)
    size = len(page.encode('utf-8'))
    check(size < 4_000_000, f'{size} bytes')
    DEST.write_bytes(page.encode('utf-8'))
    print(f'{DEST.name}  {DEST.stat().st_size:,} bytes  {len(data)} pairs')


if __name__ == '__main__':
    build()
