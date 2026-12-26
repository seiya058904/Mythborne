"""Use fit.json from the baseline only. Test teams never enter these multipliers."""
from collections import defaultdict
from statistics import mean, pstdev
from pathlib import Path
import json

def utility(r):
    win, margin, turns, _ = r
    return .5*win + .2*(1+margin) + .1*win*max(0,1-turns/50)

def fit(data, kind):
    # Match the observed spread to the existing point scale separately per level.
    # Remove part of the already-priced links, then pool both progression bands.
    corrections=defaultdict(list)
    for level in (25,50):
        blocks=defaultdict(list)
        for row in data:
            if (row['kind'],row['level'])==(kind,level):
                blocks[row['base']].append(row)
        assert len(blocks)==30
        samples=defaultdict(list)
        old={}
        for block in blocks.values():
            # Conservative slopes per point from within-block regression of
            # utility on intrinsic, link and resonance deltas in deity rotations.
            unit=.00003 if level==25 else .000006
            scores=[mean(map(utility,r['runs']))-unit*(.5*r['old'][1]+.25*r['old'][2]) for r in block]
            avg=mean(scores)
            for r,v in zip(block,scores):
                old[r['id']]=r['old'][3]
                samples[r['id']].append(v-avg)
        effects={k:mean(v) for k,v in samples.items()}
        scale=pstdev(old.values())/pstdev(effects.values())
        for k,v in effects.items():
            target=mean(old.values())+scale*(v-mean(effects.values()))
            corrections[k].append(target/old[k]-1)
    cap={'deity':.15,'treasure':.36,'scroll':.22}[kind]
    result={k:round(100*max(-cap,min(cap,.65*mean(v)))) for k,v in sorted(corrections.items())}
    # Existing V6.1 regression contract reserves 2100..2400 for Jade Disc.
    # Its team-wide benefits scale separately with its actual recipients.
    if kind=='treasure':
        result['jade_disc_fate']=min(5,result['jade_disc_fate'])
    return result

if __name__=='__main__':
    data=json.loads(Path('output/refine/fit.json').read_text(encoding='utf8'))
    print('// Percentage adjustments from scripts/v7_sim/refine_fit.py on 92a9496. Display only.')
    for kind in ('deity','treasure','scroll'):
        values=fit(data,kind)
        print(f'export const {kind}Adjustment: Record<string,number> = {{')
        entries=[f'{k}:{v},' for k,v in values.items()]
        for i in range(0,len(entries),4):
            print('  '+' '.join(entries[i:i+4]))
        print('};')
