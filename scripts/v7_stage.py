"""Deterministic Chrome contact studies. These are staged, NOT real-time films."""
import argparse, json
from pathlib import Path
from v61_visual.reverify_stage_v61 import harness, run_batch

def sweep(folder:Path, sizes:list[str], ids:list[str], forms:list[int], cues:list[str]):
    cases = [dict(id=d,kind=k,phase=phase,awakened=bool(form),name=f'{d}-{k}-{form}',cues=cues)
             for d in ids for form in forms for k in ('ultimate','exclusive')
             for phase in [2 if d.startswith('boss_') else 1]
             if not (d.startswith(('boss_','enemy_')) and (form or k=='exclusive'))]
    with harness.source_browser() as (b,url):
        for size in sizes:
            batch=[s for s in cases if not (folder/size/(s['name']+'.json')).is_file()]
            if batch:run_batch(b,url,size,folder,batch)
    results={}
    for size in sizes:
        titles=frames=0
        problems=[]
        for p in cases:
            r=json.loads((folder/size/(p['name']+'.json')).read_text(encoding='utf8'))
            for f in r['frames']:
                frames+=1
                if f['cue']=='cut':
                    t=f['title']
                    assert t['ready'] and t['live'] and not t['escaped'] and t['measured']==t['expected']
                    titles+=1
                if f.get('overlap'):problems.append([f['file'],f['overlap']])
        results[size]=dict(routes=len(cases),titles=titles,frames=frames,overlaps=problems)
        print(size,len(cases),titles,frames,len(problems),flush=True)
        if 'cut' in cues:assert titles==len(cases)
    (folder/'sweep.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
    if any(s['overlaps'] for s in results.values()):
        raise SystemExit('Inspect overlapping text in sweep.json')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('--sizes',default='1280x720,390x844')
    parser.add_argument('--actors',default='')
    parser.add_argument('--forms',default='0,1')
    parser.add_argument('--cues',default='cut,ready,hit1,wave,recover')
    a=parser.parse_args()
    studies=json.loads((harness.ROOT/'src/render/studies.json').read_text(encoding='utf8'))
    heroes=[k for k in studies if k+'_awakened' in studies and not k.startswith('boss_')]
    assert len(heroes)==32
    sweep(a.out,a.sizes.split(','),a.actors.split(',') if a.actors else heroes,
          list(map(int,a.forms.split(','))),a.cues.split(','))
