"""Assemble the local, private review desk from actual public-build captures.

This optional viewing aid lives outside the distributable build. All media
paths are local and read only. No network service or JavaScript library.
"""
import base64
import bisect
import json
import re
from pathlib import Path
from v3_film import ROOT
from qa_v3_captions import validate
from v3_projection import read, digest, packets

MEDIA=ROOT/'output/v3'
FILMS=MEDIA/'films'
DEITIES={}
for book in ('deities.ts','ascendantSkills.ts'):
    definitions=(ROOT/'src/data'/book).read_text(encoding='utf-8-sig')
    DEITIES.update(re.findall(r"id: '(\w+)',\s+name: '([^']+)',\s+title:", definitions))
TAKES=[
    ('final-trio','无尽十七重','悟空、哪吒、杨戬以证道之身出战。看金箍棒显形、回旋、砸落，再向下一个敌人追击。','试演阵容'),
    ('wukong-legend','斗战胜佛','齐天大圣率队挑战双首领。末击之后，见证封佛与战力跃迁，再细看新旧两身。','试炼前存档'),
    ('dawn','初入洪荒','从山门初见到首战得胜，亲历招募、修行、换将与撕包，一路回到下一关。','全新存档'),
    ('agate','玉册择将','翻阅完整图鉴，比较和取消换装，连续修行炼宝，再核对十二张战术牌。','满收藏样本'),
    ('final-fresh','东海初战','默认五人首次出阵，从出征到首胜奖励。','全新存档'),
    ('storm','雷部双雄','两位闻仲在诛仙古阵相逢。看水雷感电、金斗削怒，再看敖丙如何护住同伴。','无尽十四重'),
    ('flame','太虚劫火','刑天与牛魔王守前排。罗睺祭出灭世黑莲，红孩儿和铁扇公主以火借风。','无尽十五重'),
    ('west','西行渡海','唐僧师徒四人同上东海，慈航道人持净瓶随行。','无尽十一重'),
    ('stars','星火问天','姜子牙与申公豹同阵，伏羲、老君与后羿共破金阙。','无尽十三重'),
    ('manual-plus','指间行云','在东海首战手动出牌。看清牌面，拖动试探，松手后再交给智能出牌。','手动与智能'),
]
STEPS={
    'dawn':{'title':'入山','camp':'首阵','start':'初战','settlement':'首胜获大圣','future':'证道路标',
        'rank':'修至十级','compare':'换将预览','join':'大圣上阵','vault':'启封','harvest':'新藏','settings':'设置','next':'下一关'},
    'agate':{'title':'满藏','compare-hero':'白泽与云霄','cancel':'取消更换','formation':'确认上阵',
        'filter':'灵宝筛选','compare-disc':'玉碟对照','equip':'换宝','yunxiao-forecast':'云霄修行',
        'streak':'连升三级','jade_disc_fate-gain':'强化','disc':'近观','ledger':'战力明细',
        'array':'九曲黄河阵','synergy':'共鸣','guard':'定海护法'},
}

PAIRS=[
    ['title','山门','山门与首阵神将。桌面居右，手机居中。'],
    ['packs','寻仙','开卷前先看每卷神将数、消耗和保底。'],
    ['roster','神将','从列表开始，窄屏先选人再读技能。'],
    ['level','修行','同为哪吒的第一次修行，观察数值变化与消耗。'],
    ['treasures','灵宝','灵宝原画与装备状态。'],
    ['campaign','出征','五人位置、三件灵宝与敌方情报。'],
    ['deck','牌库','神将、灵宝与四张自选秘卷组成十二张牌。'],
    ['battle','入场','默认入口，双方布阵与手牌。'],
    ['running','交锋','同关卡的演武瞬间，出牌顺序和出手时刻各异。'],
    ['result','结算','首胜战报与新同伴入口。'],
]


def performer(actor):
    # Both identities can appear together, notably in the Wen Zhong take.
    return ('首领·' if actor.startswith('boss_') else '')+DEITIES[actor]


def chapters(folder, summary):
    if folder.name in STEPS:
        labels=STEPS[folder.name]
        points=[[max(t-.12,0),labels[k]] for t,k in summary['chapters'] if k in labels]
        assert len(points)==len(labels)
        return points
    if folder.name in ('storm','flame','west','stars'):
        pts=[[0,'列阵']]
        for t,actor,kind,skill in summary['actions']:
            if kind!='basic' and not actor.startswith('enemy_'):
                pts.append([t/1000-.16,performer(actor)+' · '+skill.split('·')[-1]])
        pts.append([summary['contacts'][-1][0]/1000-.55,'最后一击'])
        pts.append([summary['duration']/1000-2.20,'结算'])
        return sorted(pts)
    if (folder/'chapters.json').is_file():
        return read(folder/'chapters.json')
    # Both battle-only takes start in the formation view. Materialize the
    # actual timestamps found by the recorder, including the last conversion.
    points=[[0,'进入战场']]
    if folder.name=='final-trio':
        points[0][1]='无尽十七重'
        for who,kind,cn in [('nezha','exclusive','哪吒 · 三头六臂'),
                            ('sun_wukong','exclusive','悟空 · 身外化身'),
                            ('yang_jian','ultimate','天眼开 · 金光破妄'),
                            ('sun_wukong','ultimate','擎天一棒 · 追击'),
                            ('wen_zhong','ultimate','闻仲 · 普化神雷'),
                            ('yang_jian','exclusive','杨戬 · 哮天逐影')]:
            pts=next(t for t,a,b,_ in summary['actions'] if a==who and b==kind)
            points.append([pts/1000-.16,cn])
    else:
        for t,k,cn in summary['banners']:
            if k:
                points.append([t/1000-.08,cn.strip('【】')])
        points.append([summary['actions'][0][0]/1000-.10,'第一招 · 三尖断影斩'])
        night=next(t for t,who,_,_ in summary['actions'] if who=='enemy_yaksha')
        points.append([night/1000-.15,'巡海夜叉出手'])
    points.append([summary['contacts'][-1][0]/1000-.69,'最后一击'])
    points.append([summary['duration']/1000-2.24,'结算'])
    return sorted(points)


def take(name, title, intro, source, fingerprint):
    folder=FILMS/name
    report=read(folder/'projection.json')
    stats=read(folder/'summary.json')
    assert report['buildSha256']==fingerprint
    times=chapters(folder,stats)
    assert all(0<=t<report['durationSec'] for t,_ in times)
    video=folder/'view.webm'
    assert report['bytes']==video.stat().st_size and digest(video)==report['indexed']
    decoded=read(folder/'decode.json')
    assert decoded['source']==report['indexed'] and decoded['allPTSMatch']
    assert decoded['frames']==report['count']['video']
    assert digest(folder/'master.webm')==report['master']
    timing,streams,_=packets(video)
    pts=timing['video']
    assert streams==report['encodedStreams']
    assert len(pts)==report['count']['video'] and all(b>a for a,b in zip(pts,pts[1:]))
    # Use actual encoded presentation timestamps, not the desired capture rate.
    # The UI can step across an extended frame interval without counting it twice.
    moves=[]
    labels={'basic':'常规','ultimate':'绝技','exclusive':'专属'}
    for t,actor,kind,skill in stats.get('actions',[]):
        who=performer(actor)
        moves.append([round(max(0,t/1000-.12),3),skill,who,labels[kind]])
    # Recorder samples the main strike only, i.e. no counters, reaction
    # damage or DoT. amount is post-shield and can exceed remaining HP.
    impacts=[]
    for ms,actor,kind,_,damage,critical,uid in stats.get('contacts',[]):
        # Land on an actual presentation timestamp with the number visible.
        aim=pts[min(bisect.bisect_left(pts,ms+85), len(pts)-1)]
        target=uid.split('_',2)[-1]
        names=performer(actor)+' → '+performer(target)
        result=('暴击　' if critical else '伤害　')+format(damage,',')
        impacts.append([aim/1000,result,names,ms])
    assert not stats['errors'] and stats['sound']['fullScaleSamples']==0
    cast=read(folder/'fixture.json') if (folder/'fixture.json').exists() else {}
    team=cast.get('save',cast).get('roster',{})
    gallery=[]
    for t,actor,kind,skill in stats.get('actions',[]):
        if kind=='basic' or actor not in team:
            continue
        awakened=team[actor].get('awakened',False)
        gallery.append(dict(time=round(t/1000-.16,3),id=actor,form=awakened,who=DEITIES[actor],
                            move=skill,kind=kind))
    extra=cast.get('realm') is not None
    if extra:
        sample=MEDIA/('films/realms-'+name+'/example.json')
        assert read(sample)==cast['save']
        assert stats['battle']['winner']==cast['expect']['winner']=='player'
        assert [row[1:] for row in stats['actions']]==cast['expect']['casts']
    return dict(name=name,title=title,intro=intro,source=source,duration=report['durationSec'],gallery=gallery,impacts=impacts,
                example='films/realms-'+name+'/example.json' if extra else '',
                build=fingerprint, moves=moves, frames=pts,
                fps=report['frameRate'], chapters=[[round(t,2),label] for t,label in times])


# Left images are private studies. Right images must be recordings or viewport
# captures. No study is used in place of a game frame.
DESIGNS=[
    ['山门','heavenGate','screens/desktop-title.png','把天光留在神将身后，前景让出空间给出征、寻仙和两本图鉴。'],
    ['战场','tidecourt','screens/desktop-battle.png','压低中央石阶的对比，亮色留给牌位、血条和武器。'],
    ['特写','strike','screening/final-trio.jpg','人像、手中长兵和题字各自运动，切回战场后继续同一击。'],
    ['图鉴','jade','films/agate-stills/treasures.png','左侧连看候选，中间近赏真卡，右侧独立滚动。'],
    ['布阵','silk','films/agate-stills/camp.png','铺开战役长卷。中间始终为站位，两侧放关卡和侦察。'],
    ['寻仙','scriptorium','screens/desktop-packs.png','穿过藏经楼的远山和高窗，光束落到可揭启的卷轴上。'],
    ['证道','lotusRevelation','screening/wukong-legend.jpg','兵器与披帛先起，金轮随形态打开，最后读清战力。'],
]
ART=[
    ['证道前后','art/reproductionFinal/proof/deities_ascensions.png','二十六组双形态 · 像素原稿'],
    ['首领与敌将','art/reproductionFinal/proof/deities_campaign.png','十一幅像素原稿'],
    ['灵宝','art/reproductionFinal/proof/treasures_all24_sheet.png','二十四件灵宝原稿'],
    ['兵器与阵图','art/reproductionFinal/proof/props_preview.png','道具图集原稿'],
    ['六境','art/reproductionFinal/proof/xuanmo_scenes_overview.png','分层静稿 · 不含实时法术与天气'],
    ['换将','films/agate-stills/compare-hero.png','白泽与云霄 · 确认前'],
    ['换宝','films/agate-stills/compare-disc-end.png','番天印与造化玉碟 · 当前效果'],
    ['窥天','films/agate-stills/disc.png','造化玉碟 · 全息材质'],
    ['原色','films/agate-stills/original.png','造化玉碟 · 关闭光效'],
    ['战力','films/agate-stills/powers.png','全阵战力与十二牌'],
    ['突破','films/agate-stills/yunxiao-gain-land.png','云霄修至二十级'],
    ['开卷','films/agate-stills/array.png','九曲黄河阵 · 阵眼与破阵'],
    ['护法','films/agate-stills/guard.png','定海镇魂印 · 首领特效'],
    ['初翻','films/morning-stills/opening.png','另一次新档 · 洪荒圣卷第一张'],
    ['群英入卷','films/morning-stills/harvest.png','本次开卷的五张神将卡'],
    ['设置','films/morning-stills/settings.png','演武、画面与声音'],
    ['再战','films/morning-stills/next.png','悟空入阵 · 出发前往下一关'],
    ['首胜','screens/mobile-result.png','窄屏 · 首通新获神将'],
]


def poster(film):
    """Decode a whole captured frame. No crop, montage, or graphic overlays."""
    from subprocess import run
    name=film['name']
    stamps={label:t for t,label in film['chapters']}
    key,offset={
        'final-trio':('擎天一棒',.83),
        'wukong-legend':('证道 · 斗战胜佛',3.73),
        'dawn':('启封',.9),
        'storm':('普化神雷',.82),
        'flame':('灭世黑莲',.82),
        'west':('',0),
        'manual-plus':('手动出牌 · 镇岳翻天',.79),
        'stars':('',0),
        'agate':('云霄修行',2.91),
        'final-fresh':('第一招',.81)
    }[name]
    start=next((v for k,v in stamps.items() if key in k),None)
    if not key:
        leader='tang_sanzang' if name=='west' else 'hou_yi'
        start=next(a['time'] for a in film['gallery'] if a['id']==leader)
        offset=.83
    if start is None:
        raise ValueError((name,key,stamps))
    output=MEDIA/'screening'/(name+'.jpg')
    output.parent.mkdir(exist_ok=True)
    film['posterTime']=round(start+offset,2)
    if not output.is_file():
        run(['ffmpeg','-nostdin','-loglevel','error','-n','-ss',str(film['posterTime']),
             '-i',str(FILMS/name/'view.webm'),'-frames:v','1','-q:v','2',str(output)],check=True)
    return 'screening/'+name+'.jpg'


def portrait_pair(code, name):
    """The desktop and touch takes are separate 1x runs with the same in-game seed."""
    rows=[]
    for i,folder in enumerate([FILMS/'final-trio',FILMS/name]):
        stats=read(folder/'summary.json')
        report=read(folder/'projection.json')
        timeline=read(folder/'timeline.json')
        if i:
            assert report['buildSha256']==timeline['buildSha256']==code
            assert timeline['initial']['viewport'][:3]==[390,844,2]
            assert timeline['capture']['width']==780 and timeline['capture']['height']==1688
            assert timeline['settings']==rows[0][1]['settings']
            assert read(folder/'fixture.json')==read(FILMS/'final-trio/fixture.json')
            assert digest(folder/'master.webm')==report['master']
            assert digest(folder/'view.webm')==report['indexed']
            decoded=read(folder/'decode.json')
            assert decoded['source']==report['indexed'] and decoded['allPTSMatch']
            assert decoded['frames']==report['count']['video']
            assert stats['battle']==rows[0][0]['battle']
            for key in ('actions','contacts'):
                assert [r[1:] for r in stats[key]]==[r[1:] for r in rows[0][0][key]]
        assert not stats['errors'] and not stats['sound']['fullScaleSamples']
        pts=packets(folder/'view.webm')[0]['video']
        def at(ms):
            idx=bisect.bisect_left(pts,ms)
            return (pts[idx]+min(9,(pts[idx+1]-pts[idx])*.63))/1000
        act=lambda actor,kind:next(t for t,a,k,_ in stats['actions'] if a==actor and k==kind)
        staff=[h[0] for h in stats['contacts'] if h[1:3]==['sun_wukong','ultimate']]
        assert len(staff)==3
        end=next(m['ms']-timeline['recording'] for m in timeline['marks']
                 if m.get('scene')=='settlement' and m['ms']>timeline['recording'])
        points=[
            ('入阵',at(1360)),
            ('近身',at(stats['contacts'][0][0]-55)),
            ('六臂',at(act('nezha','exclusive')+715)),
            ('天眼',at(act('yang_jian','ultimate')+670)),
            ('显形',at(act('sun_wukong','ultimate')+670)),
            ('举棒',at(act('sun_wukong','ultimate')+1650)),
            ('连击',at(staff[1]+130)),
            ('转锁',at(staff[2]+157)),
            ('尾击',at(stats['contacts'][-1][0]+260)),
            ('战报',at(end+1720)),
        ]
        rows.append((stats,timeline,points))
    values=[[p[0],p[1],q[1]] for p,q in zip(rows[0][2],rows[1][2],strict=True)]
    return dict(name=name,marks=values,casts=len(stats['actions']),contacts=len(stats['contacts']),
                duration=report['durationSec'])


def build():
    comparison=validate(MEDIA/'gold-web',MEDIA/'crown-web')
    assert comparison['finalBuild']==read(MEDIA/'captions.json')['finalBuild']
    code=comparison['finalBuild']
    delivery=read(MEDIA/'edition/manifest.json')
    assert digest(MEDIA/'edition'/delivery['package'])==delivery['sha256']
    assert digest(MEDIA/'edition/offline/index.html')==delivery['embedded']['index.html']
    for evidence in ('screens/index.json','films/agate-stills/journey.json','films/morning-stills/journey.json'):
        result=read(MEDIA/evidence)
        assert result['buildSha256']==code and not result['errors']
    # The three battle-only demos predate the two-line training copy change.
    # Their bundle and all assets were checked byte-for-byte above.
    first_takes={'final-fresh','final-trio','wukong-legend'}
    films=[take(*f,comparison['captureBuild'] if f[0] in first_takes else code) for f in TAKES]
    for row in films:
        row['poster']=poster(row)
    required=[file for _,_,file,_ in DESIGNS]+['concepts/'+key+'.png' for _,key,_,_ in DESIGNS]
    required.extend(file for _,file,_ in ART)
    for mode in ('desktop','mobile'):
        for key,_,_ in PAIRS:
            for version in ('before','screens'):
                if key=='result' and mode=='mobile' and version=='before':
                    continue
                required.append(f'{version}/{mode}-{key}.png')
    for path in required:
        if not (MEDIA/path).is_file():
            raise FileNotFoundError(path)
    auditions=read(MEDIA/'rehearsals/report.json')
    assert auditions['buildSha256']==code and auditions['offline']==delivery['embedded']['index.html']
    for row in auditions['examples']:
        assert row['reload'] and row['confirmed'] and row['cancelled'] and not row['errors']
        assert row['sha256']==digest(MEDIA/'rehearsals'/row['path'])
    ensembles=read(MEDIA/'ensembles/report.json')
    assert ensembles['buildSha256']==code and ensembles['offline']==delivery['embedded']['index.html']
    assert {e['key'] for e in ensembles['examples']}=={'storm','flame','west','stars'}
    for row in ensembles['examples']:
        film=next(f for f in films if f['name']==row['key'])
        assert row['reload'] and row['confirmed'] and row['cancelled'] and not row['errors']
        assert row['sha256']==digest(MEDIA/film['example'])==digest(MEDIA/'ensembles'/row['path'])
        assert film['title']==row['title']
    atlas=read(MEDIA/'crown-web/assets/cards_atlas.json')
    actors={}
    for i,film in enumerate(films):
        for choice in film.pop('gallery'):
            actor=choice['id']
            score=2*int(choice['form'])+int(choice['kind']=='ultimate')
            if actor in actors and score<=actors[actor]['score']:
                continue
            key=actor+('_awakened' if choice['form'] else '')
            frame=atlas['frames'][key]
            x=100*frame['x']/(atlas['width']-frame['w'])
            y=100*frame['y']/(atlas['height']-frame['h'])
            scale=100*atlas['width']/frame['w']
            actors[actor]=dict(**choice,score=score,film=i,art=f'{x:.5f}% {y:.5f}% / {scale:.4f}% auto')
    assert len(actors)==26,(len(actors),list(actors))
    assert set(actors)==set(read(FILMS/'agate/fixture.json')['roster'])
    data={'heroes':list(actors.values()),'examples':auditions['examples'],'films':films,'comparisons':PAIRS,'art':ART,'designs':DESIGNS,
          'build':code,'sha':delivery['sha256'],'zip':delivery['package']}
    data['dual']=portrait_pair(code,'portrait')
    # A local HTML file has an opaque origin in Chromium. A sibling JSON
    # opens in the tab even when an anchor carries a download attribute.
    samples=['rehearsals/'+entry['path'] for entry in auditions['examples']]
    samples.extend(f['example'] for f in films if f['example'])
    assert len(samples)==7
    data['samples']={p:base64.b64encode((MEDIA/p).read_bytes()).decode('ascii') for p in samples}
    template=Path(__file__).with_suffix('.html').read_text(encoding='utf-8-sig')
    # The optional plate index is generated after the first screening pass.
    sheet=MEDIA/'casting'
    if (sheet/'index.html').is_file():
        book=read(sheet/'report.json')
        assert [a['id'] for a in book]==list(actors)
        for row in book:
            hero=actors[row['id']]
            assert row['at']==hero['time'] and row['film']==films[hero['film']]['name']
            assert all(digest(sheet/frame['file'])==frame['sha256'] for frame in row['images'])
        template=template.replace('<!--CAST_SHEET-->',
            '<a href="casting/index.html" style="color:var(--celadon)">二十六将 · 神通留影 →</a>')
    assert template.count('/*SCREENING_DATA*/')==1
    html=template.replace('/*SCREENING_DATA*/',json.dumps(data,ensure_ascii=False).replace('<','\\u003c'))
    # Local file origins cannot fetch sibling font files and CSS masks in
    # Chromium. Include the same verified lettering and mask in this page.
    for path,mime in (('type/ma-shan-zheng.woff2','font/woff2'),
                      ('type/ma-shan-zheng-extended.woff2','font/woff2'),
                      ('ui/ming.png','image/png')):
        relative='crown-web/assets/'+path
        assert relative in html
        html=html.replace(relative,'data:'+mime+';base64,'+base64.b64encode((MEDIA/relative).read_bytes()).decode('ascii'))
    out=MEDIA/'index.html'
    out.write_text(html,encoding='utf-8')
    print(out,len(films),'films',sum(len(i['chapters']) for i in films),'chapters',
          len(required),'images',round(sum(i['duration'] for i in films),1),'s',
          'and portrait',data['dual']['duration'],'s')


if __name__=='__main__':
    build()
