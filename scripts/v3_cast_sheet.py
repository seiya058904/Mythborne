"""Extract the 26 three-frame plates from the offline screening room's verified hero seeks.

Use after qa_v3_screening.py. Requires local PyAV and Pillow for decoding full
1920x1080 frames. No composition, retouching or rescaling is done here.
"""
import argparse
import base64
import json
from pathlib import Path
import re

import av
from v3_projection import read, digest
from v3_screening import DEITIES, TAKES, MEDIA


def sample(p, r, out):
    checked=set()
    book=[]
    for i,a in enumerate(r['heroes']):
        if a['film'] not in {row[0] for row in TAKES}:
            raise ValueError(a['film'])
        f=p/'films'/a['film']
        if f not in checked:
            assert digest(f/'view.webm')==read(f/'projection.json')['indexed']
            checked.add(f)
        actors=read(f/'summary.json')
        t=round((a['at']+.16)*1000)
        move=next(x for x in actors['actions'] if x[0]==t)
        assert move[1]==a['id'] and move[3]==a['move']
        end=next((x[0] for x in actors['actions'] if x[0]>t+10),int(actors['duration']))
        hits=[x[0] for x in actors['contacts'] if x[1]==a['id'] and t<=x[0]<end]
        # For guard and support spells there is no direct damage marker.
        # Inspect the same two moments of the protection animation instead.
        hit=hits[0] if hits else t+1780
        desired=[t+668,hit-193,hit+153]
        assert desired[-1]<end
        images=[]
        with av.open(str(f/'view.webm')) as con:
            con.streams.video[0].thread_type='AUTO'
            con.streams.video[0].thread_count=6
            con.seek((desired[0]-100)*1000)
            for frame in con.decode(video=0):
                pts=round(1000*frame.time)
                if pts>=desired[len(images)]:
                    path=out/f'{i:02}_{len(images)}.jpg'
                    assert frame.width==1920 and frame.height==1080
                    frame.to_image().save(path,quality=94,subsampling=0)
                    images.append({'file':path.name,'sha256':digest(path),'pts':pts})
                    if len(images)==len(desired):
                        break
        assert len(images)==3
        title=next(v[1] for v in TAKES if v[0]==a['film'])
        book.append(dict(**a,t=t,kind=move[2],hits=hits,images=images,title=title,who=DEITIES[a['id']]))
        print(i,DEITIES[a['id']],[(j['file'],j['pts']) for j in images],flush=True)
    assert len({h['id'] for h in book})==26
    assert sum(h['kind']=='ultimate' for h in book)==25
    (out/'report.json').write_text(json.dumps(book,ensure_ascii=False,indent=2),encoding='utf8')
    return book


def render(book, out):
    page=Path(__file__).with_suffix('.html').read_text(encoding='utf-8-sig')
    for token,suffix in (('FONT_ONE',''),('FONT_TWO','-extended')):
        path=MEDIA/'crown-web/assets/type'/('ma-shan-zheng'+suffix+'.woff2')
        page=page.replace(token,'data:font/woff2;base64,'+base64.b64encode(path.read_bytes()).decode())
    payload=json.dumps(book,ensure_ascii=False).replace('<','\\u003c')
    (out/'index.html').write_text(page.replace('/*HEROES*/',payload),encoding='utf8')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--review',required=True,help='Completed qa_v3_screening result under output/v3')
    cli.add_argument('--name',required=True,help='New directory under output/v3')
    opt=cli.parse_args()
    if not all(re.fullmatch('[a-zA-Z0-9_-]+',x) for x in (opt.name,opt.review)):
        cli.error('Choose a directory name')
    report=read(MEDIA/opt.review/'report.json')
    assert len(report['heroes'])==26 and not report['errors'] and 'failure' not in report
    folder=MEDIA/opt.name
    folder.mkdir(exist_ok=False)
    render(sample(MEDIA,report,folder),folder)
