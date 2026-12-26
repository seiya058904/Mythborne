"""Build the offline V7 balance reader from archived simulations, with no packages.
Run from the project root. A staged copy keeps its preview beside this script.
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = Path.cwd()
DATA = ROOT / 'output/v7'
RANK = DATA / 'rank-pass'
DEST = (DATA if HERE == ROOT / 'scripts' else HERE) / 'balance.html'
BATCHES = dict(Main=15808, Gear=11264, Audit=9728, Pairs=1728, Seat=1152)
ROLES = dict(tank='守御', warrior='战将', assassin='奇袭', mage='术士', support='辅助')
TIERS = dict(postnatal='后天', innate='先天', supreme='先天至宝', chaos='混沌')
BANDS = dict(awakened='50 级证道', initial='50 级初相', story='25 级初相')


def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))


def check(ok, message):
    if not ok:
        raise ValueError(message)


def table(p):
    for line in p.read_text(encoding='utf-8-sig').splitlines():
        if line.startswith('|'):
            yield [cell.strip() for cell in line.strip().strip('|').split('|')]


def series():
    """The un-suffixed rows contain the pooled results. Context rows overlap them."""
    groups, specs = {}, {}
    for kind, expected in BATCHES.items():
        current, previous = [], {}
        for prefix in ['final', 'ship']:
            d = RANK / (prefix + kind)
            report, plan, done = (read(d / f'{file}.json') for file in ('readout', 'cases', 'done'))
            check(report['n'] == done['rows'] == expected, f'Incomplete {d.name}')
            check(plan['sample'] == done['sample'] == report['sample'], f'Wrong run {d.name}')
            rows = {}
            for row in report['values']:
                check(row['wins'] + row['timeouts'] + row['wipes'] == row['n'], row['name'])
                check(row['net'] == row['flips'] - row['lost'], row['name'])
                key = row['band'], row['category'], row['id']
                check(key not in rows, f'Duplicate {key}')
                rows[key] = row
            check(sum(v['n'] for v in rows.values() if '-' not in v['category']) == expected, d.name)
            if prefix == 'final':
                previous, sample = rows, report['sample']
            else:
                check(sample == report['sample'] and previous.keys() == rows.keys(), f'Not paired {kind}')
                for key, row in rows.items():
                    check(row['n'] == previous[key]['n'], str(key))
                    row['prev'] = previous[key]['wins']
                    current.append(row)
                specs[kind] = plan['specs']
        groups[kind] = current
    return groups, specs


def audit_texts():
    descriptions = {}
    for cells in table(DATA / 'cross-check/roster.md'):
        if len(cells) == 5 and (match := re.match(r'\d+\. (.+?)（第', cells[0])):
            descriptions[match[1]] = cells[2]
    scrolls, bonds, patterns = {}, {}, {}
    for cells in table(DATA / 'cross-check/items.md'):
        if len(cells) == 5 and cells[1].isdigit():
            scrolls[cells[0]] = (int(cells[1]), cells[2])
        if len(cells) == 2 and re.match(r'^[SA]+ ', cells[0]):
            grade, name = cells[0].split(' ', 1)
            bonds[name] = (grade, cells[1])
        if len(cells) == 3 and re.match(r'^\d-\d-\d$', cells[0]):
            patterns[cells[0]] = cells[1]
    check([len(t) for t in (descriptions, scrolls, bonds, patterns)] == [26, 18, 5, 4],
          'Unexpected review table layout')
    return descriptions, scrolls, bonds, patterns


def metrics(v):
    return dict(pow=v['power'], n=v['n'], wins=v['wins'], losses=v['n']-v['wins'],
                time=v['timeouts'], rounds=v['rounds'], diff=v['wins']-v['prev'])


def make_data():
    groups, specs = series()
    descriptions, spells, bonds, patterns = audit_texts()
    roster = read(RANK / 'shipMain/roster.json')
    heroes = {h['id']: h for h in roster}
    names = {key: h['name'] for key, h in heroes.items()}
    choices = {s['choice']: s for s in specs['Gear'] if s['choice'] != 'empty'}
    names.update({key: c['name'] for key, c in choices.items()})

    # Only the first seven were fixed in the design notes. No target score is used.
    leaders = ['通天教主','元始天尊','太上老君','盘古','孙悟空','红孩儿','女娲']
    current = sorted(roster, key=lambda h: -h['power']['awakened'])
    check([h['name'] for h in current[:7]] == leaders, 'Review the seven leading cards')
    rows = []
    for v in groups['Main']:
        h = heroes[v['id']]
        group, _, context = v['category'].partition('-')
        check(h['role'] == group and h['power'][v['band']] == v['power'], v['name'])
        tier = h['awakened' if v['band'] == 'awakened' else 'initial']
        rows.append(dict(name=v['name'], role=ROLES[group], tier=tier, band=BANDS[v['band']],
                         team=context or '四队合计', dmg=v['personal'], aid=v['assist'],
                         heal=v['healed'], cover=v['prevented'], **metrics(v)))
    report = {'hero': rows, 'descriptions': descriptions, 'counts': list(BATCHES.values())}

    audits = {(v['category'], v['id']): v for v in groups['Audit']}
    equipment, scrolls = [], []
    for v in groups['Gear']:
        group, cid = v['category'], v['id']
        if '-' in group or cid == 'empty':
            continue
        second = audits[group, cid]
        check(second['power'] == v['power'], v['name'])
        row = dict(name=v['name'], net=v['net'], flips=v['flips'], lost=v['lost'],
                   fill=second['net'], games=second['n'], win4=second['wins'],
                   up4=second['flips'], down4=second['lost'], diff4=second['wins']-second['prev'],
                   **metrics(v))
        if group == 'treasure':
            row['tier'] = TIERS[choices[cid]['tier']]
            equipment.append(row)
        else:
            row['type'] = {'art':'神通','guard':'护法','array':'阵法'}[cid.split('_')[0]]
            row['cost'], row['note'] = spells[v['name']]
            row['reuse'] = '可循环' if cid in ('art_shift_formation', 'art_divine_focus') else '一次性'
            scrolls.append(row)
    report.update(relic=equipment, scroll=scrolls)

    def team(spec):
        return '、'.join(names[id_] for id_ in spec['formation'])

    pairs = []
    for v in groups['Pairs']:
        h, other = v['id'].split('+')
        spec = next(s for s in specs['Pairs'] if s['id']==h and s['partner']==other and s['context']==v['category'])
        pairs.append(dict(name=names[h]+' × '+names[other], kind=v['category'], dmg=v['personal'],
                          note='六人阵容为'+team(spec)+'。伤害仅计'+names[h]+'本人。', **metrics(v)))
    seats = []
    positions = ['前左','前中','前右','后左','后中','后右']
    for v in groups['Seat']:
        a, b = map(int, v['id'].split('-'))
        setup = next(s for s in specs['Seat'] if s['context'] == v['category'] and s['a']==a and s['b']==b)
        order = setup['formation']
        change = '原阵' if a==b else names[order[b]]+' ↔ '+names[order[a]]
        seats.append(dict(name=change, kind=v['category'], slot='原位' if a==b else positions[a]+' ↔ '+positions[b],
                          note='调整后的阵容按前排到后排、从左到右为'+team(setup)+'。',
                          net=v['net'], flips=v['flips'], lost=v['lost'], **metrics(v)))
    report.update(pair=pairs, seat=seats)


    # These three experiments have their own controls and are excluded from the headline.
    early = read(DATA / 'bonds-comparison-auto-hard-v1/results.json')
    members = dict(sanqing='tongtian yuanshi laojun', creation='pangu nuwa', rivals='sun_wukong yang_jian',
                   flame='niu_mowang tieshan hong_haier', pilgrimage='tang_sanzang sun_wukong zhu_bajie sha_wujing')
    report['bond'] = []
    for key, team_ids in members.items():
        item = early['summary'][key]
        name = item['characterBonds'][0]['name']
        grade, note = bonds[name]
        base, live = item['none'], item['bonds']
        check(base['n'] == live['n'] == 64, name)
        report['bond'].append(dict(name=name, grade=grade, note=note, members='、'.join(names[h] for h in team_ids.split()),
                                   n=live['n'], off=base['wins'], wins=live['wins'], rounds=live['rounds'],
                                   net=live['wins']-base['wins']))
    hands = DATA / 'hand-shipped'
    track = read(hands / 'four.json')['groups']
    titles = {'4-0-0':'极道圆满','3-1-0':'主辅相成','2-2-0':'双极并立','2-1-1':'三才归元'}
    report['res'] = []
    for k, name in titles.items():
        v = track[k]
        report['res'].append(dict(name=name, kind=k, note=patterns[k], n=v['n'], wins=v['wins'],
                                  chain=v['chain'], used=v['chainUsed'], plays=round(v['plays']/v['rounds'],3)))
    report['hand'] = []
    for key, v in read(hands / 'summary.json').items():
        name = {'four':'四张补满','three':'三张补满','hold':'四张禁换','refill2':'四张补二'}[key]
        report['hand'].append(dict(name=name, n=v['n'], wins=v['wins'], turns=v['rounds'],
                                   blocked=v['blocked'], full=round(100*v['full']/v['rounds'],2),
                                   plays=round(v['plays']/v['rounds'],3), fresh=v['freshPlayed'], used=v['chainUsed']))
    test = read(DATA / 'bonds-lineups-sealed-shield/results.json')
    check(test['actualGames']==432, 'Unexpected holdout size')
    report['repair'] = []
    for v in test['outcomes']:
        missing = v['lost']
        label = '缺将宝卷' if missing['scrollLoss'] else '缺将和宝' if missing['gearLoss'] else '缺神将'
        old, new = v['before']['wins'], v['after']['wins']
        report['repair'].append(dict(name='第 '+str(v['floor'])+' 层', kind=label, floor=v['floor'],
                                     missing='、'.join(names[x] for x in [v['removed']]+missing['gearLoss']+missing['scrollLoss']),
                                     n=len(v['after']['games']), ref=v['full']['wins'], off=old, wins=new,
                                     net=new-old, note='原补位阵容为'+team(v['before'])+'。新补位阵容为'+team(v['after'])+'。'))
    for key, expected in dict(hero=390,relic=24,scroll=18,bond=5,res=4,pair=24,seat=24,repair=18,hand=4).items():
        check(len(report[key])==expected, key)
    return report


def build():
    data = make_data()
    template = (HERE / 'v7_balance.html').read_text(encoding='utf-8-sig')
    check(template.count('__V7_BALANCE__') == 1, 'Expected one data block')
    payload = json.dumps(data, ensure_ascii=False, separators=(',',':')).replace('<', r'\u003c')
    page = template.replace('__V7_BALANCE__', payload)
    check(not re.search(r'https?://|file:|[A-Z]:[\\/]|(?:src|href)\s*=',page,re.I), 'External reference')
    DEST.write_text(page, encoding='utf-8')
    print(f'{DEST.name}  {len(page.encode("utf-8")):,} bytes  {sum(data["counts"]):,} main games')


if __name__ == '__main__':
    build()
