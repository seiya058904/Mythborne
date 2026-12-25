"""Render every live cutout against contrasting surfaces using the game shader."""
import argparse
import base64
import json
from pathlib import Path

import v3_choreography as harness

CAPTURE = """([bg,time,roll,mode]) => {
    const a=window.__MYTHBORNE__, e=a.gl, gl=e.gl;
    a.loop=()=>{};
    const ids=Object.keys(e.cardFrames);
    const cards=ids.map((id,i)=>({
        ...a.makeShowcaseCardItem('deity',id.replace(/_awakened$/,''),(i%9+.5)*208,
         (Math.floor(i/9)+.5)*240,192,224,0,0,0,false),
        artId:id,figureOnly:mode!=='face',lift:0,hover:0,finish:'iridescent',
        roll:roll*(i%2 ? 1 : -1),effort:Math.abs(roll)*2
    }));
    e.beginScenePass();
    gl.clearColor(...bg,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    e.drawCards(cards,time);
    e.drawPostProcess([],[.5,.5],0,0,[1,1,1]);
    return {error: gl.getError(), ids, data:e.canvas.toDataURL('image/png').split(',')[1]};
}"""

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    errors=[]
    with harness.source_browser() as (browser,url):
        page=harness.open_game(browser,url,1872,1680,errors)
        for kind,bg,time,roll in [
                ('light',[1,.972,.899],1.73,0),('dark',[.018,.011,.041],3.68,.065),
                ('face',[.086,.061,.133],5.11,0),('face-b',[.086,.061,.133],5.54,0)]:
            shot=page.evaluate(CAPTURE,[bg,time,roll,kind.split('-')[0]])
            ids=shot['ids']
            assert not errors and shot['error']==0 and len(ids)==63,(errors,shot['error'],len(ids))
            (args.out/(kind+'.png')).write_bytes(base64.b64decode(shot['data']))
            print(kind,len(ids))
        (args.out/'index.json').write_text(json.dumps(ids,indent=2),encoding='utf8')
