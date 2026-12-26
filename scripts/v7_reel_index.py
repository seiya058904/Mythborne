"""Build a local file:// player from completed live captures. The video directory stays local."""
import json, argparse, time
from pathlib import Path

def refresh(folder):
    names=json.loads((folder/'names.json').read_text(encoding='utf8'))
    clips={}
    takes = [folder, *sorted((d for d in folder.glob('take[0-9]*') if d.name[4:].isdigit()), key=lambda d:int(d.name[4:]))]
    for d in takes[1:]:
        n=d/'names.json'
        if n.is_file():names.update(json.loads(n.read_text(encoding='utf8')))
    for p in (f for d in takes for f in d.glob('*-*-*-*.json')):
        if not p.with_suffix('.mp4').exists():continue
        item=json.loads(p.read_text(encoding='utf8'))
        log=item['log']
        if log['errors'] or log['battle']['glError']:continue
        t=log['recording']
        cut=next((v[0] for v in log['banners'] if v[0]>t and v[1] is None),0)
        contact=next((v[0] for v in log['contacts'] if v[0]>t and v[1]==item['id']),0)
        cues=[round(max(0,(v-t)/1000),2) for v in [cut,contact]]
        events=item['events']
        hits=[e for e in events if e['type']=='damage' and not e.get('dodged') and e['targetUid'].startswith('e_')]
        types=set(e['type'] for e in events)
        tags=[]
        if hits:
            tags.append('命中 '+str(len({e['targetUid'] for e in hits}))+' 人')
            if any(e.get('crit') for e in hits):tags.append('暴击')
            if any(e.get('shieldAbsorbed') for e in hits):tags.append('抵挡')
        for code,label in [('heal','治疗'),('shield','护盾'),('status','状态'),('element_reaction','元素反应'),('revive','复活')]:
            if code in types:tags.append(label)
        clips[p.stem]=[item['cast']['skillName'],round(log['duration']/1000,1),*cues,tags,p.relative_to(folder).with_suffix('').as_posix()]
    payload='window.loadReels('+json.dumps([names,clips],ensure_ascii=False,separators=(',',':'))+')'
    f=folder/'reels.js'
    if not f.exists() or f.read_text(encoding='utf8')!=payload:
        f.with_suffix('.tmp').write_text(payload,encoding='utf8')
        f.with_suffix('.tmp').replace(f)
        print(len(clips),'clips',flush=True)
    return len(clips)

def verify(folder):
    """Check the exact media chosen by the gallery, including any later retakes."""
    payload=(folder/'reels.js').read_text(encoding='utf8')
    names,clips=json.loads(payload.removeprefix('window.loadReels(').removesuffix(')'))
    expected={f'{hero}-{form}-{skill}-{mode}' for hero in names for form in [0,1]
              for skill in ['basic','exclusive','ultimate'] for mode in ['wide','tall']}
    assert len(names)==32 and set(clips)==expected,(len(names),expected.symmetric_difference(clips))
    takes={}
    gaps={}
    fps=[]
    for key,entry in clips.items():
        hero,form,skill,mode=key.split('-')
        stem=folder/entry[5]
        assert stem.name==key and stem.with_suffix('.jpg').stat().st_size>0 and stem.with_suffix('.mp4').stat().st_size>0,key
        item=json.loads(stem.with_suffix('.json').read_text(encoding='utf8'))
        assert [item['id'],str(int(item['awakened'])),item['kind'],item['mode']]==[hero,form,skill,mode],key
        assert item['cast']['skillName']==entry[0] and not item['log']['errors'] and not item['log']['battle']['glError'],key
        streams={s['codec_type']:s for s in item['tracks']}
        video=streams['video']
        assert streams['audio']['codec_name']=='aac' and video['codec_name']=='h264',key
        assert (video['width'],video['height'])==((1440,810) if mode=='wide' else (780,1688)),key
        take=stem.parent.name
        takes[take]=takes.get(take,0)+1
        gaps[key]=item['gap']
        fps.append(item['hz'])
    audit=dict(heroes=len(names),clips=len(clips),sources=takes,minFps=min(fps),
               maxGap=max(gaps.values()),over100ms={k:v for k,v in gaps.items() if v>100})
    (folder/'audit32.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf8')
    print(audit,flush=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('--watch',type=int,default=0,help='Seconds to refresh the file index during a shoot.')
    cli.add_argument('--verify',action='store_true',help='Verify all 384 selected recordings after the shoot.')
    opt=cli.parse_args()
    (opt.folder/'index.html').write_text(Path(__file__).with_suffix('.html').read_text(encoding='utf8'),encoding='utf8')
    deadline=time.monotonic()+opt.watch
    refresh(opt.folder)
    while time.monotonic()<deadline:
        time.sleep(8)
        refresh(opt.folder)
    if opt.verify:verify(opt.folder)
