"""Render the offline V7 roster study from the frozen R3 combat simulations."""
import ast
from base64 import b64encode
from collections import defaultdict
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/v7'
RUN = OUT / 'celestial'
BANDS = {'awakened': 128, 'initial': 128, 'story': 48}
ROLES = {'support': '辅助', 'tank': '守御', 'warrior': '战将', 'mage': '术士', 'assassin': '奇袭'}


def read(key):
    return json.loads((RUN / (key + '.json')).read_text(encoding='utf-8-sig'))


def check(ok, message):
    if not ok:
        raise ValueError(message)


def compact(row, keys):
    return {k: row[k] for k in keys.split()}


def artwork(name):
    image = ROOT / 'public/assets/ui/oaths' / (name + '_awakened.webp')
    return 'data:image/webp;base64,' + b64encode(image.read_bytes()).decode('ascii')


def same_seat(specs, key):
    # Each comparison must have an identical slot, five teammates and loadout.
    seats = {}
    for row in specs:
        team = list(row['formation'])
        team[team.index(row['id'])] = None
        signature = [team, row['treasures'], row['scrolls']]
        group = (row.get(key), row['context'])
        check(seats.setdefault(group, signature) == signature, 'Seat changed ' + str(group))
    return seats


def matched(main, specs, groups):
    # Recompute the head-to-head record from the actual stages and seeds. A
    # difference of two wins need not mean only two outcomes changed.
    wins = defaultdict(dict)
    for path in (RUN / 'mainR3').glob('batch-*.json'):
        for row in read('mainR3/' + path.stem):
            spec = specs[row['key']]
            k = spec['context'], row['stage'], row['seed']
            table = wins[row['band'], spec['id']]
            check(k not in table, 'Duplicate result')
            table[k] = row['win']
    pairs = {}
    for band, size in BANDS.items():
        pairs[band] = {}
        for role, ids in groups.items():
            for a in ids:
                results = wins[band, a]
                check(len(results) == size == main[band][a]['n'], 'Incomplete run ' + a)
                check(sum(results.values()) == main[band][a]['wins'], 'Result mismatch ' + a)
                pairs[band][a] = {}
                for b in ids:
                    other = wins[band, b]
                    check(results.keys() == other.keys(), 'Different match sets ' + role)
                    pairs[band][a][b] = sum(v > other[k] for k, v in results.items())
    return pairs


def collect():
    report = read('reportR3')
    mixed = read('mixedR3/comparison')
    roster = read('mainR3/roster')
    trials = read('mainR3/cases')
    required = {'mainR3', 'probeR3', 'traceR3', 'impactR3', 'limitR3', 'loadoutR3', 'mixedR3'}
    check(set(report['manifest']) == required, 'Expected final R3 experiment set')
    check(mixed['tag'] == 'mixedR3' and mixed['done']['rows'] == 3136, 'Independent retest missing')
    check(mixed['bundle'] == read('mixedR3/snapshot')['bundle'], 'Mixed bundle changed')
    for tag, info in report['manifest'].items():
        snap = read(tag + '/snapshot')
        check(info['sample'] == snap['sample'] and info['rows'] == read(tag + '/done')['rows'], tag)
        check(info['bundle'] == snap['bundle'] == mixed['bundle'], 'Combat rules differ in ' + tag)
    check(mixed['sample'] == read('mixedR3/snapshot')['sample'], 'Mixed sample mismatch')
    check(all(report['mixed'][k] == mixed[k]['overall'] for k in ('open', 'elite')), 'Mixed summary changed')
    for label, key in [('totalBattles', 'rows'), ('uniqueBattles', 'newMatches')]:
        check(report[label] == sum(x[key] for x in report['manifest'].values()), 'Count changed')
    check(report['power'] == roster['awakened'], 'Unexpected power table')
    ids = [r['id'] for r in report['power']]
    check(len(set(ids)) == len(ids) == 32, 'Expected 32 deities')
    check(set(report['equipment']) == set(report['solo']) == set(ids), 'Roster mismatch')
    roles = {k: [i for i in ids if i in report['roles'][k]] for k in ROLES}
    check(sorted(sum(roles.values(), [])) == sorted(ids), 'Overlapping roles')
    # Reuse the formation screen's player-facing hints without exposing source.
    ui = (ROOT / 'src/ui/powerDisplay.ts').read_text(encoding='utf-8')
    hints = {k: ast.literal_eval(v) for k, v in re.findall(r"^  (\w+):(\['[^\n]+?\]),$", ui, re.M)}
    check(set(hints) == set(ids), 'Missing card hints')
    main = report['main']
    pairs = matched(main, trials['specs'], roles)
    seats = same_seat(trials['specs'], 'role')
    templates = {k: {label: team for (role, label), team in seats.items() if role == k} for k in roles}
    parties = same_seat(read('mixedR3/cases')['specs'], 'group')
    mix = {}
    mix_keys = ('id wins n onlyHero onlyHongjun rounds alive ragePerRound ultsPerRound '
                'first4HpRemoved heroDmg heroAssist heroHeal heroShield timeout')
    for key, count, size in [('open', 14, 192), ('elite', 7, 64)]:
        src = mixed[key]
        check(len(src['overall']) == count and all(r['n'] == size for r in src['overall']), key)
        all_rows = {'overall': src['overall']}
        for scope in ('byDuration', 'byFloor', 'byTeam', 'bySeed'):
            for label, rows in src[scope].items():
                check(len(rows) == count and len({x['n'] for x in rows}) == 1, scope)
                all_rows[label] = rows
        mix[key] = {label: [compact(row, mix_keys) for row in rows] for label, rows in all_rows.items()}

    gear, units, lineups, cores = {}, {}, {}, {}
    for spec in read('loadoutR3/cases')['specs']:
        i, choice = spec['id'], spec['choice']
        check(lineups.setdefault(i, spec['formation']) == spec['formation'], 'Lineup changed ' + i)
        if choice:
            loadout = spec[spec['type']]
            check(loadout[-1] == choice and len(loadout) == 4, 'Not the last slot ' + choice)
            check(cores.setdefault(choice, loadout[:-1]) == loadout[:-1], 'Core changed ' + choice)
    for category, count in (('treasures', 24), ('scrolls', 18)):
        tables = report['allGear'][category]
        check(len(tables) == count, category)
        gear[category] = []
        for x in tables:
            name, eid = x['name'], x['id']
            detail = {}
            for i in ids:
                r = next(y for y in report['equipment'][i][category]['changes'] if y['a'] == eid)
                check(r['n'] == 16 and r['b'] == '', 'Incorrect control ' + eid)
                detail[i] = [r['onlyA'], r['onlyB'], r['deltaRounds']]
            check(x['n'] == 512 and x['heroes'] == 32, name)
            check([sum(r[j] for r in detail.values()) for j in range(2)] == [x['onlyA'], x['onlyB']], name)
            gear[category].append([eid, x['onlyA'], x['onlyB'], detail])
            units[eid] = name
    data = {
        'n': report['totalBattles'], 'unique': report['uniqueBattles'],
        'bands': {a: s for a, _, _, s in trials['cases']},
        'roles': roles, 'roleNames': ROLES, 'hints': hints, 'seats': templates,
        'main': {k: {i: compact(v, 'n wins dealt assist healed shield survivalPct rounds survivors timeouts')
                     for i, v in rows.items()} for k, rows in main.items()},
        'power': {b: {r['id']: compact(r, 'name tier total profile') for r in roster[b]} for b in BANDS},
        'pairs': pairs, 'mixed': mix, 'mixedFloors': mixed['cases'][0][3],
        'parties': {name: arr for (_, name), arr in parties.items()},
        'gear': gear, 'units': units, 'cores': cores, 'lineups': lineups,
        'gearFloors': read('loadoutR3/cases')['cases'][0][3],
        'limitFloors': read('limitR3/cases')['cases'][0][3],
        'limitTeams': {r['context'] + '/' + r['id'] + '/' + r['mate']:
                       [r['formation'], r['treasures'], r['scrolls']]
                       for r in read('limitR3/cases')['specs'] if r.get('mate')},
        'extremes': report['extremes'], 'solo': report['solo'],
        'impact': report['impact'], 'pressure': report['pressure'],
        'probeFloors': read('probeR3/cases')['cases'][0][3],
        'trace': report['sameSlot'], 'traceFloors': read('traceR3/cases')['cases'][0][3],
    }
    return data


def build():
    data = collect()
    template = Path(__file__).with_suffix('.html').read_text(encoding='utf-8')
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False).replace('<', r'\u003c')
    html = template.replace('__DATA__', payload)
    for hero in ('hongjun', 'laojun'):
        html = html.replace('__' + hero + '__', artwork(hero))
    check(not re.search(r'(https?://|(?:src|href)="(?!data:)|(?:src|output)/v7/|__DATA__)', html), 'External reference')
    target = OUT / 'celestial.html'
    target.write_text(html, encoding='utf-8')
    print(f'{target.name}: {target.stat().st_size:,} bytes, 32 heroes, 24 relics, 18 scrolls')


if __name__ == '__main__':
    build()
