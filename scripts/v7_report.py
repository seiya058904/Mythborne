"""Assemble the V7 field journal from paired runs and original Chrome captures."""
from base64 import b64encode
import json, sys, subprocess
from pathlib import Path

GAME = Path(__file__).resolve().parents[1]
OUT = GAME / 'output/v7'
SHOTS = GAME / 'output/playwright/v7'
VERSION = sys.argv[1] if len(sys.argv)>1 else 'zen9'
SIX = sys.argv[2] if len(sys.argv)>2 else ('crest' if VERSION=='rise' else VERSION)
STUDY = 'zen7'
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
        hit=next((i for i,x in enumerate(actions) if x[1:3]==[actor,kind]),None)
        if hit is None:
            return rehearsal(id,actor,kind,'tall' if folder.endswith('tall') else 'wide')
        start=max(actions[hit][0]/1000-.04,0)
        seconds=actions[hit+1][0]/1000-start-.042 if hit+1<len(actions) else 7.8
    src=d/'master.mp4'
    phone=folder.endswith('tall')
    clip=ffmpeg(src,CACHE/(id+'.mp4'),['-t',str(round(seconds,3)),'-vf',
        'fps=30,scale='+('444' if phone else '1008')+':-2:flags=lanczos',
        '-c:v','libx264','-crf','24','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',
        '-c:a','aac','-b:a','112k'],start)
    return dict(clip=clip,poster=still(src,id+'-cover',start+poster),phone=phone)
def rehearsal(tag,actor,kind='ultimate',view='wide'):
    stem=f'{actor}-1-{kind}-{view}'
    source=max((p for p in (OUT/'reels').glob(f'take*/{stem}.mp4') if p.with_suffix('.json').is_file()),
        key=lambda p:int(p.parent.name[4:]))
    record=read(source.with_suffix('.json'))
    assert record['id']==actor and record['kind']==kind and record['awakened']
    assert not record['log']['errors'] and not record['log']['battle']['glError']
    phone=view=='tall'
    clip=ffmpeg(source,CACHE/(tag+'-rehearsal.mp4'),['-threads','3','-vf',
        'fps=30,scale='+('448' if phone else '1008')+':-2:flags=lanczos',
        '-c:v','libx264','-crf','24','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',
        '-c:a','aac','-b:a','112k'])
    return dict(clip=clip,poster=still(source,tag+'-reh-cover',2.26),phone=phone,directed=True)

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
    names={'boss_luohou':'罗睺','baize':'白泽','kunpeng':'鲲鹏','enemy_chaos_fiend':'混沌魔灵','sun_wukong':'孙悟空','hou_yi':'后羿','yang_jian':'杨戬'}
    out=[]
    for i in range(1,len(w[0])):
        def first(pred):return next((round(a[0],3) for a in w if pred(a[i])),None)
        name=names[w[0][i][0].split('_',2)[-1]]
        out.append([name,first(lambda a:a[5]>.01),first(lambda a:a[2]),first(lambda a:a[4]==0),first(lambda a:a[6]==0),first(lambda a:a[3]>.003)])
        _,hit,label,hp,echo,fade=out[-1]
        assert hit is not None and label is not None, out[-1]
        if fade is not None:
            assert hp is not None and echo is not None and hp <= echo <= fade and hp < fade, out[-1]
    assert len(out)==6 and sum(x[-1] is not None for x in out)==5
    return out

def gallery():
    d=SHOTS/('full'+STUDY)
    names=read(OUT/'reels'/'take5'/'names.json').items()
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
    assert len(rows)==32,len(rows)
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

def rankings():
    source=OUT/'celestial'
    raw=read(source/'reportR3.json')
    initial={v['id']:v for v in read(source/'mainR3'/'roster.json')['initial']}
    full=sorted(raw['power'],key=lambda v:v['total'],reverse=True)
    assert len(full)==len(initial)==32 and [sum(v['tier']==t for v in full) for t in ('太初','天曜','神品')]==[8,18,6]
    rows=[]
    for i,v in enumerate(full,1):
        key=v['id']
        first=initial[key]
        a,b=(raw['main'][stage][key] for stage in ('initial','awakened'))
        rows.append([i,v['name'],first['tier'],first['total'],v['tier'],v['total'],a['wins'],a['n'],b['wins'],b['n']])
    lengths=[]
    for tag in raw['manifest']:
        lengths.extend(r['rounds'] for p in (source/tag).glob('batch-*.json') for r in read(p))
    assert len(lengths)==raw['totalBattles']
    return dict(tails=[sum(v>n for v in lengths) for n in [30,35,40,50]],longest=max(lengths),rows=rows,total=raw['totalBattles'],unique=raw['uniqueBattles'],
                duel=[[next(t['wins'] for t in raw['mixed'][k] if t['id']==id) for id in ('hongjun','laojun')] for k in ('open','elite')])

def long_battles():
    root=OUT/'planner'/'late'
    old,policy,now=[read(root/(key+'.json')) for key in ('baseline','ruleR3','finalR3')]
    assert old['cases']==policy['cases']==now['cases']
    assert policy['baseline']==old['sha'] and now['baseline']==policy['sha']
    groups=[]
    for name,r in now['summary'].items():
        first=old['summary'][name]
        assert r['n']==first['n']==policy['summary'][name]['n']
        groups.append([name,r['n'],first['wins'],r['old'],r['wins'],r['gain'],r['loss']])
    return dict(rows=groups,late=sum(r['rounds']>30 for r in now['results']),
                longest=max(r['rounds'] for r in now['results']),timeouts=old['summary']['合计']['timeouts'])

def evidence():
    sections=read(Path(__file__).with_name('v7_acceptance.json'))
    assert [len(s[2]) for s in sections]==[10,11,12,16,13,11,9]
    assert all(row[0] in ('通过','未通过','不适用') and row[2] for s in sections for row in s[2])
    hits=read(OUT/'hitR3.log')
    rates=[]
    for lid,label in [('lv1','1 级'),('lv24','24 级'),('lv50','50 级'),('luohou','罗睺')]:
        v=hits['groups'][lid]
        counts=[v[k] for k in ('gold','violet','prism','storm')]
        assert sum(counts)==v['hits']
        rates.append([label,v['hits'],*counts])
    return dict(sections=sections,rates=rates,battles=hits['battles'])

def dossier():
    base='v7-'+VERSION+'/'
    six='v7-six-'+SIX+'/'
    clips=[]
    for key,name,note,folder,actor in [
       ('axe','盘古 · 横屏','先看斧刃，再看首领左边的小怪。近处两张几乎同时震动，五张牌清空血条后才散开。',six+'wide','pangu'),
       ('axep','盘古 · 竖屏','同一场，改成竖屏。看六个数字按顺序铺开，最后合在底部。',six+'tall','pangu'),
       ('river','猪八戒','九道耙齿拉起天河。看水头推向两翼，又卷回己方。',six+'wide','zhu_bajie'),
       ('king','悟空 · 新','收起全屏画后看棍影。换相提示和伤害数各占一行。',base+'wide','sun_wukong'),
       ('old','悟空 · 旧','V6.1 的悟空，保留当时的音乐和节奏。','v61-r1/wide','sun_wukong'),
       ('arc','雷震子','留意每一段落雷和敌人头上的扣血。',base+'wide','leizhenzi'),
       ('life','女娲','看绿字和护盾，女娲的救援不计作攻击。',base+'tall','nuwa'),
       ('sand','沙悟净','佛珠沿弧线落下，再护住队友。',six+'tall','sha_wujing'),
       ('foil','卡面转光','鼠标经过四角。稀有度越高，牌框和箔光层次越丰富。','foil-jade/wide','')]:
        print('film',name,flush=True)
        clips.append([name,note,film(key,folder,actor,'exclusive' if key=='sand' else 'ultimate',
                       seconds=10.3,poster=3.2 if not actor else 1.07)])
    for key,name,note,actor,kind,mode in [
       ('sky','鸿钧 · 天道','星河随手，掌中是天宫。太极化出六道光，落敌后再回到己方。','hongjun','ultimate','wide'),
       ('jade','鸿钧 · 玉碟','蓝玉碟分开飞向敌人。回场后，友军收到护盾。','hongjun','exclusive','tall'),
       ('lotus','罗睺','两层黑莲分瓣飞出。看命中后的吸血和六位数总伤。','luohou','ultimate','wide'),
       ('ocean','鲲鹏','抬头看鹏，低头看鲲。回到战场后双翼展开，水刃逐张扫过。','kunpeng','ultimate','tall'),
       ('pair','西方二圣','两位圣人分别眨眼。金莲与孔雀羽从两侧出手。','xifang','ultimate','wide'),
       ('chime','东皇太一','钟摆过最低处，金色的声波落向敌阵。','donghuang','ultimate','wide'),
       ('court','玉皇大帝','如意划过空中，把天雷逐一引到目标身上。','yuhuang','ultimate','tall'),
       ('samadhi','红孩儿','火龙从牌侧探出，火焰穿过两排，余焰并入总伤。','hong_haier','ultimate','tall'),
       ('swords','通天教主','剑阵分次落下。命中人数和连续出剑的次数分开数。','tongtian','ultimate','wide'),
       ('lotus-heal','观音菩萨','柳枝引水。六人的治疗和护盾分色显示。','guanyin','ultimate','tall')]:
        clips.append([name,note,rehearsal(key,actor,kind,mode)])
    compare('首页','让完整卡框托住哪吒。看发髻、肩膀和飘带的位置。','v61-r1/wide/home.png',base+'wide/home.png','V6.1','V7.0')
    before='../../v7/independent/compare/before-640/'
    after='../../v7/independent/compare-jade/final-640/'
    compare('灵宝互换','开天斧和造化玉碟互换位置。两件相差 148，全队战力不变。',before+'treasure-first.jpg',after+'treasure-first.jpg')
    compare('替换神将','左边敖丙，右边哪吒。单将差距与全队增幅分开看。',before+'deity-first.jpg',after+'deity-first.jpg')
    grade='../../v7/pulse-grade/'
    compare('鸿蒙重击','罗睺的黑莲。金色描边围住星空字，电弧和碎星在外沿转动。可在实录里看连续动作。',grade+'v10-luohou-wide.jpg',grade+'v15-luohou-wide.jpg')
    compare('群伤','同一个落点之后，六个目标依次亮起。放大重伤，保留小伤害的清晰边缘。',grade+'old/wide-1320.jpg',grade+'nova-390/wide-1320.jpg')
    compare('濒死','同一击后，余血停留，再跟着主血条收完。',grade+'old/finish-780.jpg',grade+'nova-390/finish-780.jpg')
    compare('替身退场','看敌阵右下角的孙悟空。修正替身保命后再次受到致命伤时，卡片先于余血消失的问题。',grade+'surge-hit.jpg',grade+'zen9-hit.jpg')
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
    compare('北冥','证道时，单幅海天图一度被当成四格图。修正后，鸟喙、眼睛和水面回到画面里。','../../v7/court-preview/kunpeng-1-ultimate-tall.jpg','../../v7/reels/take5/kunpeng-1-ultimate-tall.jpg','首录','重录')
    compare('余焰','下排的余焰曾盖住上排血条。如今留在被点燃的牌上。','fullcourt/390x844/hong_haier-ultimate-1-0367-recover.jpg','full'+STUDY+'/390x844/hong_haier-ultimate-1-0367-recover.jpg')
    compare('总伤害','旧版数字忽暗、偏移。现在伤害在同一处累加，吸血单独入账。','../../v7/flow-clips/take6-wide.jpg','../../v7/flow-clips/take8-wide.jpg')
    compare('加盾','旧版只给五人加盾就报了总数。现在等第六人的护盾也落下，再报 48,618。','../../v7/flow-grade/nuwa/60-early.jpg','../../v7/flow-grade/nuwa-retest/60-end.jpg')
    compare('战斗底栏','看左侧灵力、牌库和右边的出牌按钮。','../../v7/flow-hud/before/1440-arena.png','../../v7/flow-hud/final/1440-arena.png')
    compare('手机出牌','点一下手牌就能看到费用、效果与出牌按钮。','../../v7/flow-hud/before/390-armed.png','../../v7/flow-hud/final/390-armed.png')
    bolt='../../v7/independent/endbolt/r2/390-standard-'
    compare('穿盾雷劫','第 31 轮定向演练。看盘古的血条，雷劫扣去 4,944 点气血，旁边的 17,607 点护盾仍在。',bolt+'1.jpg',bolt+'6.jpg','第一道雷','第六道雷')
    studies=[(OUT/(name+'.html')).read_text(encoding='utf8') for name in ('celestial','recruit','interfaces')]
    wave(six+'tall')
    return dict(clips=clips,pairs=pairs,heroes=gallery(),results=results(),studies=studies,
         ranking=rankings(),evidence=evidence(),long=long_battles(),
         health=wave(six+'wide'),checks=[sweep('full'),sweep('boss')],gaps=[gap('v7-six-jade/wide'),gap(six+'wide'),gap(six+'tall')],
         filmstats=[review(base+n) for n in ['wide','tall']])
if __name__=='__main__':
    pairs=[]
    report=Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    script=report.split('<script>',1)[1].split('</script>',1)[0].replace('__DATA__','{}')
    subprocess.run(['node','--check'],input=script.encode('utf8'),check=True)
    data_json=json.dumps(dossier(),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    assert report.count('__DATA__')==1
    dest=GAME/'Mythborne-V7.0-Research-Report.html'
    dest.write_text(report.replace('__DATA__',data_json),encoding='utf8')
    print(dest.name,dest.stat().st_size)
