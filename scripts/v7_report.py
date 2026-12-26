"""Assemble the V7 field journal from paired runs and original Chrome captures."""
from base64 import b64encode
import json, re, sys, subprocess
from pathlib import Path

GAME = Path(__file__).resolve().parents[1]
OUT = GAME / 'output/v7'
SHOTS = GAME / 'output/playwright/v7'
VERSION = sys.argv[1] if len(sys.argv)>1 else 'crown'
STUDY = 'seal'
CACHE = OUT / ('report-'+VERSION)
CACHE.mkdir(exist_ok=True)
def read(path):
    return json.loads(path.read_text(encoding='utf-8'))
def data(path):
    mime='video/mp4' if path.suffix=='.mp4' else 'image/webp'
    return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode()
def ffmpeg(source,dest,args,at=0):
    if dest.exists() and dest.stat().st_size and dest.stat().st_mtime >= source.stat().st_mtime:
        return data(dest)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y',*(['-ss',str(at)] if at else []),'-i',str(source),*args,
                     *(['-c:v','libwebp'] if dest.suffix=='.webp' else []),str(dest)],check=True)
    return data(dest)
def still(path,tag,at=0):
    return ffmpeg(path,CACHE/(tag+'.webp'),['-frames:v','1','-vf',"scale='min(1416,iw)':-2:flags=lanczos",'-quality','86'],at)
def film(id,folder,actor='',kind='ultimate',start=0,seconds=0,poster=1.07):
    d = SHOTS / folder
    if actor:
        actions=read(d/'summary.json')['actions']
        hit=next(i for i,x in enumerate(actions) if x[1:3]==[actor,kind])
        start=max(actions[hit][0]/1000-.04,0)
        seconds=actions[hit+1][0]/1000-start-.042 if hit+1<len(actions) else 7.8
    src=d/'master.mp4'
    phone=folder.endswith('tall')
    clip=ffmpeg(src,CACHE/(id+'.mp4'),['-t',str(round(seconds,3)),'-vf',
        'fps=30,scale='+('444' if phone else '1008')+':-2:flags=lanczos',
        '-c:v','libx264','-crf','24','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',
        '-c:a','aac','-b:a','112k'],start)
    return dict(clip=clip,poster=still(src,id+'-cover',start+poster),phone=phone)
def compare(name,caption,l,r,before='改前',after='改后'):
    i=len(pairs)
    pairs.append([name,caption,still(SHOTS/l,'pair'+str(i)+'b'),still(SHOTS/r,'pair'+str(i)+'a'),before,after])

def results():
    names=['v61','mechanics','final','gold']
    runs=[read(OUT/'sim'/n/'main.json') for n in names]
    assert len({s['fixtureSha256'] for s in runs})==1
    groups={}
    for name,k in [('全样本',''),('固定阵容','fixed'),('随机阵容','team/random'),('剑阵','team/sword'),('水雷','team/thunder'),
            ('双核','team/twin'),('盘古武道','team/shield11'),('盘古攻阵','team/siege11'),('女娲西行','team/west11'),
            ('女娲控怒','team/carry11'),('高层随机','random/summit')]:
        points=[]
        for r in runs:
            keys=[k] if k else ['fixed','team/random']
            points.append([sum(r['groups'][key][f] for key in keys) for f in ['n','wins','timeouts','wipeouts','rounds']])
            assert sum(points[-1][1:4])==points[-1][0]
        groups[name]=points
    old,new=runs[0]['outcomes'],runs[-1]['outcomes']
    turns=[sum((a=='W')==key and (b=='W')!=key for a,b in zip(old,new,strict=True)) for key in [False,True]]
    plans=read(OUT/'planner/status_final/result.json')
    ai=[[name,plans[k]['n'],plans[k]['old']['won'],plans[k]['new']['won']] for k,name in
        zip(['all','story','growing','low','mid','high'],['总体','战役','无尽 1–23','24–47','48–71','72–95'])]
    status=[read(OUT/'sim'/n/'status.json')['groups'] for n in ('final','gold')]
    effects=[[team,*[sum(g['wins'] for k,g in run.items() if k.startswith(key)) for run in status]] for key,team in
        [('','全部'),('fire11','风火双将'),('guard11','师徒护阵')]]
    return dict(groups=groups,turns=turns,ai=ai,effects=effects)

def review(folder):
    s=read(SHOTS/folder/'summary.json')
    t=read(SHOTS/folder/'timeline.json')
    assert not s['errors'] and not s['battle']['glError']
    v=s['video']
    return [v['hz'],v['p95'],v['maximum'],s['battle']['round'],s['battle']['settled'],
            min(x[1] for x in t['monitor'] if x[4] in ('ultimate','exclusive'))]

def wave(folder):
    w=read(SHOTS/folder/'timeline.json')['sweep']
    names={'boss_luohou':'罗睺','baize':'白泽','enemy_chaos_fiend':'混沌魔灵','sun_wukong':'孙悟空','hou_yi':'后羿','yang_jian':'杨戬'}
    out=[]
    for i in range(1,len(w[0])):
        def first(pred):return next((round(a[0],3) for a in w if pred(a[i])),None)
        name=names[w[0][i][0].split('_',2)[-1]]
        out.append([name,first(lambda a:a[5]>.01),first(lambda a:a[2]),first(lambda a:a[4]==0),first(lambda a:a[3]>.003)])
        if out[-1][-1] is not None:assert out[-1][-2] < out[-1][-1]
    return out

def gallery():
    d=SHOTS/('full'+STUDY)
    names=re.findall(r"^    id: '([^']+)',\s*name: '([^']+)'",'\n'.join(
        (GAME/'src/data'/n).read_text('utf8') for n in ['deities.ts','ascendantSkills.ts']),re.M)
    rows=[]
    for key,name in names:
        if not (d/'1280x720'/(key+'-ultimate-0.json')).exists(): continue
        skills=[]
        for kind in ('ultimate','exclusive'):
            ident=key+'-'+kind+'-1'
            title=read(d/'1280x720'/(ident+'.json'))['frames'][0]['title']['measured']
            views=[]
            for wh in ('1280x720','390x844'):
                img,=list((d/wh).glob(ident+'-*-cut.jpg'))
                views.append(ffmpeg(img,CACHE/(img.stem+wh+'.webp'),['-frames:v','1','-vf','scale=-2:512:flags=lanczos','-quality','79']))
            skills.append([title,*views])
        rows.append([name,*skills])
    assert len(rows)==26,len(rows)
    return rows

def gap(folder):
    d=read(SHOTS/folder/'timeline.json')
    start=next(t for t,n,k,*_ in d['contacts'] if n=='pangu' and k=='ultimate')
    frames=[x[0] for x in d['frames'] if start-250<x[0]<start+1700]
    return round(max(b-a for a,b in zip(frames,frames[1:])),1)

def sweep(name):
    entries=read(SHOTS/(name+STUDY)/'sweep.json')
    return [sum(len(x) if isinstance(x,list) else x for x in (r[k] for r in entries.values()))
            for k in ('routes','titles','frames','overlaps')]

def dossier():
    base='v7-'+VERSION+'/'
    six='v7-six-'+VERSION+'/'
    clips=[]
    for key,name,note,folder,actor in [
       ('axe','盘古 · 横屏','先看斧刃，再看首领左边的小怪。近处两张几乎同时震动，五张牌清空血条后才散开。',six+'wide','pangu'),
       ('axep','盘古 · 竖屏','同一场，改成竖屏。看六个数字按顺序铺开，最后合在底部。',six+'tall','pangu'),
       ('river','猪八戒','九道耙齿拉起天河。看水头推向两翼，又卷回己方。',six+'wide','zhu_bajie'),
       ('king','悟空 · 新','收起全屏画后看棍影。换相提示和伤害数各占一行。',base+'wide','sun_wukong'),
       ('old','悟空 · 旧','V6.1 同一队伍、同一关和同一随机种子，保留原来的音乐和节奏。','v61-r1/wide','sun_wukong'),
       ('arc','雷震子','留意每一段落雷和敌人头上的扣血。',base+'wide','leizhenzi'),
       ('life','女娲','看绿字和护盾，女娲的救援不计作攻击。',base+'tall','nuwa'),
       ('sand','沙悟净','专属技也有完整开场。看佛珠划过的弧线。',six+'tall','sha_wujing'),
       ('foil','卡面转光','鼠标经过四角。稀有度越高，牌框和箔光层次越丰富。','foil-jade/wide','')]:
        print('film',name,flush=True)
        clips.append([name,note,film(key,folder,actor,'exclusive' if key=='sand' else 'ultimate',
                       seconds=10.3,poster=3.2 if not actor else 1.07)])
    compare('首页','让完整卡框托住哪吒。看发髻、肩膀和飘带的位置。','v61-r1/wide/home.png',base+'wide/home.png','V6.1','V7.0')
    compare('手牌','用底纹和光色分出牌的用途。','assets/before/1440/hand.png','assets/grounds/1440/hand.png')
    compare('养成','升到哪一级、能增加多少战力，放在一起看。','training/before-growth-390.png','craft-library/jade-final/390-grow.jpg')
    compare('赵公明','把脸旁边容易误认成鼻子的鹤颈移开。','full5/1280x720/zhao_gongming-ultimate-1-0065-cut.jpg',
        'full'+STUDY+'/1280x720/zhao_gongming-ultimate-1-0065-cut.jpg','首轮','复修')
    compare('沙悟净','去掉穿过下巴的粗白线，让珠子自己走出弧线。','full7/390x844/sha_wujing-ultimate-1-0148-ready.jpg',
        'full'+STUDY+'/390x844/sha_wujing-ultimate-1-0148-ready.jpg','首轮','复修')
    compare('设置','短句跟着选择变化。调节声音时看绿色刻度和右边的百分比。','courts-jade/1440x810/02-settings.jpg','courts-silk/1440x810/02-settings.jpg')
    compare('寻仙','亮色绢签告诉你选中了哪一卷，保底和掉落品质也能分开看。','craft-vault/before/wide-scroll.jpg','craft-vault/final/wide-scroll.jpg')
    compare('翻牌','相同的雷震子。看卡边、留白和揭牌后的信息。','craft-vault/before/tall-reveal.jpg','craft-vault/after/tall-reveal.jpg')
    compare('无尽','难度、选择、奖励分开，山水退到阵容后面。','craft-campaign/before-endless-1366.png','craft-campaign/final-endless-1366.png')
    compare('战报','重放同一份实战数据。选不同战绩，表现最高的一行会亮起。','craft-campaign/before-won-1366.png','craft-campaign/final-won-1366.png')
    compare('冲击波','四次元素反应和一次保命曾提前亮圈。现在每张牌只在冲击到达时才亮。','../../v7/report-jade/pangu-ripple-wide-1.webp','../../v7/report-jade/pangu-crown-wide-1.webp','复修前','复修后')
    compare('开天斧','黑玉星海定稿前后。斧身往前推，蓝刃从黑底里亮出来。','assets/abyss-final/390/treasure-kaiti_axe.png','assets/chosen/390/treasure-kaiti_axe.png','前一版','选定版')
    compare('神将右栏','直线排属性，圆钮只做加减。星级、名字、战力分开。','craft-library/after/1440-detail.jpg','craft-library/jade-final/1440-detail.jpg','初稿','复修')
    compare('修行右栏','对照花费、等级和全阵净增，确认后再升级。','craft-library/after/1440-preview.jpg','craft-library/jade-final/1440-preview.jpg','初稿','复修')
    return dict(clips=clips,pairs=pairs,heroes=gallery(),results=results(),
         health=wave(six+'wide'),checks=[sweep('full'),sweep('boss')],gaps=[gap('v7-six-jade/wide'),gap(six+'wide'),gap(six+'tall')],
         filmstats=[review(base+n) for n in ['wide','tall']])
if __name__=='__main__':
    pairs=[]
    report=Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    data_json=json.dumps(dossier(),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    assert report.count('__DATA__')==1
    dest=GAME/'Mythborne-V7.0-Research-Report.html'
    dest.write_text(report.replace('__DATA__',data_json),encoding='utf8')
    print(dest.name,dest.stat().st_size)
