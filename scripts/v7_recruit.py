"""Build the self-contained V7 recruitment chapter with Python's standard library.

Run from any directory. A staging copy previews beside itself. When installed
in scripts, it consumes the same evidence and writes output/v7/recruit.html.
"""
from base64 import b64encode
from collections import Counter
from json import dumps, loads
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in (HERE, *HERE.parents) if (p / 'src/data/packs.ts').is_file())
V7 = ROOT / 'output/v7'
DATA = V7 / 'external-b/B011'
DEST = (V7 if HERE == ROOT / 'scripts' else HERE) / 'recruit.html'
ART = ROOT / 'public/assets/ui/oaths'
PACKS = ('bronze', 'epic', 'primordial')


def require(condition, reason):
    if not condition:
        raise ValueError(f'Recruitment evidence mismatch: {reason}')


def read(rel):
    return loads((DATA / rel).read_text(encoding='utf-8-sig'))


def uri(path):
    mime = {'.webp': 'webp', '.jpg': 'jpeg'}[path.suffix]
    return 'data:image/' + mime + ';base64,' + b64encode(path.read_bytes()).decode('ascii')


def collect():
    old, new = (read('sim/' + name + '.json') for name in ('source26', 'final32'))
    replay = read('replay32.json')
    gates, prev = new['bounds']['training'], new['bounds']['previousTraining']
    migrated = new['bounds']['migration']
    require([(a['playable'], a['pool']) for a in (old, new)] == [(26, 22), (32, 28)], 'pools')
    require(old['accountsPerScenario'] == new['accountsPerScenario'] == 2048 and
            old['seed'] == new['seed'], 'simulation seeds')
    require([a['pity'] for a in (old, new)] == [{'gold': 5, 'red': 35}, {'gold': 5, 'red': 60}], 'floors')
    require(new['giftProgress'] == new['resources']['5-3']['origin'] == 79 and
            new['resources']['5-3']['jade'] == 7465 and len(new['resources']) == 97, 'campaign')
    require(new['bounds']['duplicateGrowth'] == [140, 225, 325], 'duplicates')
    require(migrated['assetsUnchanged'] and migrated['emptySlotsRetained'] and
            migrated['fuxi']['retained']['awakened'] and migrated['roundTrips'] == 3 and
            [migrated[k] for k in ('startingPity', 'before', 'guaranteedAt', 'lifetime', 'startingProgress')]
            == [34, 59, 60, 2300, 0], 'save migration')
    require(Counter((g['level'], g['cost']) for g in gates.values()) ==
            {(30, 1): 6, (40, 4): 15, (45, 9): 6, (50, 9): 3, (50, 15): 2}, 'ascension')
    require(replay['n'] == 96 and len(gates) == len(replay['rows']) == 32 and
            replay['through'] == 'endless-23' and replay['from']['pulls'] == 664, 'replay')
    for t in PACKS:
        pack, checks = new['tiers'][t], new['bounds'][t]
        require(len(checks['freshNextPct']) == 28 and abs(sum(checks['freshNextPct'].values())-100)<1e-7, t)
        for hero, goal in [('luohou', 900), ('hongjun', 1500)]:
            m = new['milestones'][t][hero]
            require(m['goal'] == goal and m['early'] + m['forced'] == 2048 and
                    m['cost'] == m['packs'] * pack['costJade'] and
                    m['packs'] == -((79 - goal) // pack['originStep']) and
                    checks['guarantees'][hero]['once'], t + hero)

    heroes = []
    for row in replay['rows']:
        key, games = row['id'], row['games']
        g = gates[key]
        require([row['level'], row['cost']] == [g['level'], g['cost']] and
                [r['seed'] for r in games] == [74255, 74256, 74257], key)
        heroes.append({**{v: row[v] for v in ('id', 'name', 'tier', 'tierAfter', 'ascended', 'max', 'atGate')},
                       'gate': g, 'old': prev.get(key), 'games': games})
    recorded = {}
    for code, path, count in [('legacy', 'migrate32final/checks', 57), ('four', 'four32final/checks', 43),
                              ('forms', 'ui/others32-soft/metrics', 54), ('packs', 'ui/compact32-final/metrics', 8)]:
        test = read(path + '.json')
        require(not test['errors'] and len(test['tests']) == count and
                all(x[1] for x in test['tests']), path)
        recorded[code] = count
        if code == 'four':
            require(sum(x['dao'] for x in test['ledger']['trial']) == 21 and
                    sum(x['price'] for x in test['ledger']['trial']) == 22285, path)
    def pick(a):
        result = {k: a[k] for k in ('tiers', 'firstAcquisition', 'tailLimit')}
        result['routes'] = {}
        for key, r in a['scenarios'].items():
            result['routes'][key] = {f: r[f] for f in ('cost', 'draws', 'rarityPct', 'ownsPct', 'paidRedPct')}
            if a is new:
                result['routes'][key].update({'stats': {k: v['p50'] for k, v in r['stats'].items()},
                                              'dao': r['sourceByCostPct'],
                                              'obtained': {k: v['ownsPct'] for k, v in r['byId'].items()}})
        return result
    facts = {k: new[k] for k in ('milestones', 'resources', 'sourceChance', 'firstFixedSource', 'endlessCoverage')}
    return dict(**facts, earlier=pick(old), current=pick(new), heroes=heroes, results=recorded,
                rates={t: new['bounds'][t]['freshNextPct'] for t in PACKS},
                n=new['accountsPerScenario'], wins=replay['wins'], games=replay['n'])


HTML = r'''<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>寻仙与证道 · 封神录 V7</title>
<style>
:root{--ink:#071c1b;--sheet:#0a2625;--jade:#87e5c7;--gold:#f1ca83;--text:#f4e9d1;--fade:#b4cfc4;--line:#cee8db27;--rule:#d6b37062;--kai:"STKaiti","KaiTi","Kaiti SC","SimSun",serif}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse 55% 38rem at 23% -10rem,#1c4c41,transparent),var(--ink);color:var(--text);font:15px/1.55 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:1360px;margin:auto;padding:18px clamp(14px,3vw,42px) 26px}
h1,h2,h3,p,figure,dl,dd{margin:0}
h1,h2,h3{font-family:var(--kai);letter-spacing:.055em;font-weight:600;line-height:1.33}
h1{font-size:clamp(26px,3.2vw,39px)}
h2{font-size:clamp(22px,2.1vw,30px)}
h3{font-size:21px;color:var(--gold)}
strong{color:var(--jade)}
small,.note,figcaption,dt{color:var(--fade);font-size:13px}
header,.nav,.between,.choices,.tools,.line,.picker,.tfoot{display:flex;align-items:center;gap:10px}
header,.between,.picker,.tfoot{justify-content:space-between}
header{margin-bottom:12px;flex-wrap:wrap}
.eyebrow{font-size:13px;letter-spacing:.17em;color:var(--gold)}
.brand{display:flex;gap:14px;align-items:center}
.brand svg{color:var(--gold);width:42px;height:42px}
button,select,input{appearance:none;background:transparent;color:inherit;font:inherit;border:1px solid var(--rule);border-radius:4px;padding:7px 13px;min-height:39px;max-width:100%;touch-action:manipulation}
button,select,summary{cursor:pointer}
select{padding-right:30px;background:#102e2c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='13' height='9'%3E%3Cpath d='M1 1L6 6L11 1' fill='none' stroke='%23efd191' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 10px center}
button:hover,select:hover{border-color:var(--gold);color:var(--gold)}
:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
button[aria-pressed=true]{background:#1a4b41;border-color:#8fc5a3;color:#a3f2d4}
.choices{gap:5px}.choices button{font-size:14px;min-height:38px}
.nav{gap:clamp(14px,3.5vw,48px);border-block:1px solid var(--rule);margin-bottom:18px}
.nav button{padding:10px 3px;font-weight:600;color:var(--fade);border:0;border-bottom:3px solid transparent;border-radius:0}
.nav button[aria-pressed=true]{color:var(--gold);border-bottom-color:var(--gold);background:none}
.nav button:hover{color:var(--gold)}
.picker{flex-wrap:wrap;gap:12px;margin:0 0 15px}
.line{flex-wrap:wrap;gap:8px 13px}
.line label{display:flex;gap:7px;align-items:center}
.panel{display:grid;grid-template-columns:minmax(0,1.17fr) minmax(0,1fr);gap:clamp(14px,2.5vw,32px);align-items:start}
.hero{isolation:isolate;position:relative;min-height:212px;background:radial-gradient(ellipse 50% 105% at 84% 56%,#7a5f4966,transparent),linear-gradient(105deg,#123f38,#132632);border-block:1px solid var(--rule);overflow:hidden;padding:20px 37% 18px 21px}
.hero img{position:absolute;right:0;bottom:0;height:100%;width:auto;max-width:45%;object-fit:cover;object-position:bottom right;z-index:-1;mask-image:linear-gradient(90deg,transparent,#000 32%)}
.hero::before{content:"";position:absolute;z-index:-2;right:1%;top:12%;width:34%;aspect-ratio:1;border:2px solid #dcbc7370;box-shadow:0 0 0 8px #dcbc7314,0 0 0 9px #dcbc7330,0 0 0 20px #dcbc730c,0 0 0 21px #dcbc7350;border-radius:50%}
.hero h3{color:var(--text)}.hero p{margin-top:8px;color:#d3e3d9;font-size:14px}
.big{font:600 clamp(33px,3.45vw,52px)/1.2 Georgia,serif;color:var(--gold);letter-spacing:.015em;display:block;margin:7px 0}
.sheet{padding:15px 18px;border:1px solid var(--line);background:linear-gradient(125deg,#1438329c,#0b242350)}
.sheet h3,.section h3{margin-bottom:8px}
.section{margin-top:17px}
.section>.between{margin-bottom:8px;flex-wrap:wrap}
.section .between h3{margin:0}
.stack{display:grid;gap:13px}
.grid{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));margin:13px 0 0;gap:9px}
.grid>div{padding:6px 0 4px 11px;border-left:2px solid var(--rule)}
dd{font-size:clamp(18px,1.65vw,23px);color:var(--gold);font-weight:600;line-height:1.36}
table{width:100%;border-collapse:collapse;text-align:right;font-size:14px;line-height:1.42}
th,td{padding:8px 5px;border-bottom:1px solid var(--line)}
th{font-weight:400;color:var(--fade);font-size:13px;background:#a6d6ba0a}
tr>*:first-child{text-align:left;padding-left:2px}
td:last-child{color:var(--jade)}
.highlight{background:#2a685140}
td small{display:block}
.note{margin-top:9px}
.key{width:11px;height:11px;display:inline-block;margin-right:6px;background:var(--jade);vertical-align:0}
.old{background:#c6a987}
.meter{position:relative;height:8px;background:#709b8724;border-radius:1px;overflow:hidden}
.meter i{display:block;height:100%;background:linear-gradient(90deg,#478e7a,var(--jade))}
.meter i.old{background:linear-gradient(90deg,#886d4e,#dbbf93)}
.bar{display:grid;grid-template-columns:112px 1fr 68px;grid-template-rows:22px 22px;align-items:center;font-size:14px;gap:0 7px;padding:6px 0;border-bottom:1px solid var(--line)}
.bar>span{grid-row:1/3}.bar>b{text-align:right;color:var(--jade);font-weight:500}
.bar>b:first-of-type{color:#dfc699}
summary{color:var(--gold);padding:9px 1px}
details{margin-top:12px;border-block:1px solid var(--line)}
details>p{font-size:14px;color:var(--fade);margin:0 0 12px}
input[type=range]{accent-color:var(--jade);appearance:auto;min-height:32px;padding:0;border:0;margin:2px 0;display:block;width:100%;cursor:pointer}
.fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fields input{width:100%;display:block;margin-top:5px;background:var(--ink);font-weight:600;color:var(--gold);font-size:17px}
.tools{gap:6px;flex-wrap:wrap}
.tools button{padding:5px 9px;font-size:14px}
.block{border-bottom:1px solid var(--line);padding:10px 0}
.block p{margin-top:4px}
.block b{color:var(--gold)}
.tfoot{flex-wrap:wrap;border-top:1px solid var(--rule);margin-top:20px;padding-top:13px;font-size:13px;color:var(--fade)}
.tfoot button{padding:5px 9px;min-height:36px}
.proof{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:16px}
.proof figure{width:clamp(155px,18vw,235px)}figure img{max-width:100%;display:block;margin:auto}
figcaption{text-align:center;margin-top:6px}
.zoom{padding:0;border:0;display:block;margin:auto}
dialog{padding:12px;background:#092221;color:var(--text);border:1px solid var(--rule);max-width:96vw;max-height:96vh}
dialog::backdrop{background:#000b}dialog img{display:block;max-width:90vw;max-height:77vh;margin:auto}dialog button{margin:8px auto 0;display:block}
[hidden]{display:none!important}
@media(max-width:890px){
 .panel{grid-template-columns:minmax(0,1fr);gap:16px}
 .hero{min-height:202px}
 .hero::before{width:27%;right:3%}
 .picker{margin-bottom:10px}
 .brand svg{width:34px;height:34px}
 .choices button{font-size:13px}
 .grid>div{padding-left:7px}
}
@media(max-width:570px){
 body{font-size:14px}main{padding:12px 13px 20px}
 header{gap:9px}.brand{gap:9px}.brand svg{width:32px;height:32px}
 .eyebrow{font-size:11px}
 .choices{width:100%}.choices button{flex:1;padding:5px 0;min-height:37px}
 .nav{gap:0;justify-content:space-between;margin-bottom:13px}
 .nav button{font-size:13px;padding:9px 0 7px;min-height:40px;letter-spacing:0}
 .sheet{padding:12px 11px}.hero{padding:15px 41% 13px 13px;min-height:179px}.hero img{max-width:46%}.hero::before{width:42%;top:22%;right:0}
 .hero .big{font-size:min(7.6vw,33px)}
 .hero p{font-size:13px}.hero h3,h3{font-size:18px}
 .bar{grid-template-columns:94px 1fr 60px;font-size:13px}
 table{font-size:13px}th,td{padding:7px 2px}th,small,figcaption,.note,dt{font-size:12px}
 dd{font-size:18px}
 .picker select{max-width:100%;font-size:14px}
 .grid{gap:5px}.grid>div{padding:4px 0 4px 6px}
 .proof{display:flex;flex-direction:column}.proof figure{width:min(72%,245px)}
 .proof .tools{justify-content:center}
 .between{flex-wrap:wrap}
}
@media(max-width:360px){
 main{padding-inline:10px}.nav button{font-size:12px}
 .hero h3{font-size:16px}
 dd{font-size:16px}.tools button{font-size:13px}
}
</style></head>
<body><main>
<header>
 <div class="brand">
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true">
   <path d="M24 2 46 24 24 46 2 24Z M24 8 40 24 24 40 8 24Z M24 14v20M14 24h20"/>
   <circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="2" fill="currentColor"/>
  </svg>
  <div><div class="eyebrow">封神录 · 26 将与 32 将</div><h1>寻仙与证道</h1></div>
 </div>
 <div class="choices" id="tier" role="group" aria-label="选择招募卷"></div>
</header>
<nav class="nav" id="menu" aria-label="查看章节"></nav>
<div id="body"></div>
<div class="tfoot"><span>每条路线 2,048 个固定种子 · 数据均来自本地演练</span><button id="next"></button></div>
<dialog id="zoom"><img alt=""><button type="button">收起原图</button></dialog>
</main>
<script>
'use strict';
const data=__FACTS__, art=__ART__, shots=__SHOTS__;
const $=s=>document.querySelector(s), fmt=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:4});
const pct=(x,d=2)=>x==null?'—':x.toFixed(d)+'%', exact=x=>x==null?'—':fmt(x)+'%';
const packs=Object.keys(data.current.tiers), chapters=['招募对照','定向保障','资源收支','养成试炼','存档验证'];
const stages=Object.keys(data.resources);
const name=k=>data.heroes.find(h=>h.id===k)?.name||k;
const stageName=k=>k==='start'?'起始':k.replace('endless-','无尽第 ')+(k.startsWith('endless')?' 层':'');
const pack=t=>data.current.tiers[t], old=t=>data.earlier.tiers[t];
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(s=>'<th scope="col">'+s+'</th>').join('')+
 '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const cells=(entries,c=3)=>'<dl class="grid" style="--cols:'+c+'">'+entries.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>';
const select=(id,options,k,label)=>'<select aria-label="'+label+'" id="'+id+'">'+Object.entries(options).map(([v,l])=>'<option value="'+v+'"'+(v===k?' selected':'')+'>'+l+'</option>').join('')+'</select>';
const options=(list,fun)=>Object.fromEntries(list.map(k=>[k,fun(k)]));
const buttons=(arr,selected,key)=>arr.map(([k,v])=>'<button type="button" data-'+key+'="'+k+'" aria-pressed="'+(k===selected)+'">'+v+'</button>').join('');
const title=(name,ctrl='')=>'<div class="picker"><h2>'+name+'</h2>'+ctrl+'</div>';
const portrait=(label,big,copy,who='hongjun')=>`<div class="hero"><img alt="" src="${art[who]}"><h3>${label}</h3><b class="big">${big}</b><p>${copy}</p></div>`;
const note=s=>'<p class="note">'+s+'</p>';
const detail=(label,info)=>'<details><summary>'+label+'</summary><p>'+info+'</p></details>';
const line=(label,body)=>'<div class="block"><b>'+label+'</b><p>'+body+'</p></div>';
let tab=0,tier='primordial',route='storyFree',goal='hongjun',stage=15,person='hongjun',shot=0;
let progress=79,jade=7465,owned=false;
const routes={starterFree:'开局赠卷',storyFree:'主线赠卷',story:'主线灵玉全投','b4200':'同价 · 4,200 灵玉','b16800':'同价 · 16,800 灵玉','b42000':'同价 · 42,000 灵玉',endless6Free:'无尽 6 层赠卷',endless18Free:'无尽 18 层赠卷'};


function compare() {
 const key=route==='story'?'story-'+tier:route.startsWith('b')?tier+'-'+route.slice(1):route;
 const a=data.earlier.routes[key], b=data.current.routes[key], t=pack(tier), o=old(tier);
 const bar=(label,v,w)=>`<div class="bar"><span>${label}</span><div class="meter"><i class="old" style="width:${v}%"></i></div><b>${pct(v)}</b>
  <div class="meter"><i style="width:${w}%"></i></div><b>${pct(w)}</b></div>`;
 const change=(b.ownsPct.anyRed-a.ownsPct.anyRed);
 const explanation=b.cost?'已开主线赠卷，另投 '+fmt(b.cost)+' 灵玉购买'+t.name+'。':'只开累计赠卷。三档卷按玄鹤、紫霄、洪荒的顺序全开，切换卷种只影响下方单卷数据。';
 return title('抽到洪荒有多难', select('route',routes,route,'模拟场景'))+
 `<div class="panel"><div>
 ${portrait('至少收录一位洪荒',pct(b.ownsPct.anyRed),
 '旧版 '+pct(a.ownsPct.anyRed)+'，'+(change? (change>0?'上升 ':'下降 ')+Math.abs(change).toFixed(2)+' 个百分点。':'两版相同。')+'<br>每个账号开出 '+fmt(b.draws)+' 张。')}
 ${note(explanation)}
 ${cells([['可玩神将','26 → 32'],['可招募','22 → 28'],['洪荒保底','35 → 60 张']])}
 <div class="section"><h3>${t.name} · 每卷 ${t.cardsPerPack} 张</h3>
 ${table(['单张基础概率','26 将','32 将'],['仙品','神品','洪荒'].map((label,i)=>[label,exact(o.weights[i+2]),exact(t.weights[i+2])]))}
 ${note('每卷 '+fmt(t.costJade)+' 灵玉，定向进度 +'+t.originStep+'。'+(t.guaranteeMinRarity?'每卷至少一张神品或洪荒。':'')+'三种卷共享累计保底，5 张必含神品或洪荒，60 张必含洪荒。抽到对应品质或更高品质后重新计数。')}
 </div></div>
 <div class="stack">
 <section class="sheet"><div class="between"><h3>模拟结果</h3><small><i class="key old"></i>26 将　<i class="key"></i>32 将</small></div>
 ${bar('神品卡占比',a.rarityPct[1],b.rarityPct[1])+bar('洪荒卡占比',a.rarityPct[2],b.rarityPct[2])+bar('三清集齐率',a.ownsPct.trinity,b.ownsPct.trinity)+bar('原 22 将集齐率',a.ownsPct.oldPool,b.ownsPct.oldPool)}
 ${note('卡占比含赠卷、整卷下限和累计保底，分母为全部抽到的卡。集齐率按账号计算，含随队和首通所得。三清指通天、元始、老君。')}
 ${b.cost?note('单看用灵玉购买的卷，洪荒卡占比从 '+pct(a.paidRedPct)+' 变为 '+pct(b.paidRedPct)+'。'):''}</section>
 <section><h3>新增六将与伏羲</h3>
 ${table(['神将','新档首张','本场景已收录'],['hongjun','luohou','xifang','donghuang','kunpeng','yuhuang','fuxi'].map(id=>[name(id),exact(data.rates[tier][id]),pct(b.obtained[id])]))}
 ${note('新档首张指在开局选用'+t.name+'且尚无保底时的单卡概率。收录率按所选场景结束时统计，样本为零仍可能抽到。')}</section></div></div>`+
 detail('如何比较两个版本','原版 26 将从旧招募引擎保留的 22 位可招募者中抽取，扩展版有 28 位。每条路线使用同一组 2,048 个种子。两版沿用真实初始库存、首通奖励、整卷结算和重复转修为规则。灵玉全投时，余额不足一卷即停。同价档只比较相同支出，资金超过主线余额时需另行取得。');
}
function estimate(){
 const packDef=pack(tier), m=data.milestones[tier][goal];
 const n=Math.ceil(Math.max(0,m.goal-progress)/packDef.originStep);
 const required=n*packDef.costJade, need=Math.max(0,required-jade);
 const text=owned?'已收录，达标不会再送同一位。':progress>=m.goal?'进度已达标。正常存档应已收录该将。':n===1?'本卷第 1 张必得。':'继续只开'+packDef.name+'，最晚第 '+fmt(n)+' 卷首张必得。';
 return `<div class="block"><strong>${text}</strong>${cells([['还需开卷',owned?0:fmt(n)],['最多耗灵玉',owned?0:fmt(required)],['余额还差',owned?0:fmt(need)]])}</div>`+
 note('假设没有剩余赠卷。'+(!owned&&need?'若已过 5-3，按每胜 420 灵玉折算，还需 '+fmt(Math.ceil(need/420))+' 胜。':'')+'若提前抽到即停止。');
}
function guarantee(){
 const m=data.milestones[tier][goal], p=pack(tier), label=name(goal);
 const stat=data.current.routes[tier+'-'+m.cost];
 return title('何时能拿到首张','<div class="tools">'+buttons([['hongjun','鸿钧道祖'],['luohou','罗睺魔祖']],goal,'goal')+'</div>')+
 `<div class="panel"><div>
 ${portrait(label+' · 定向 '+fmt(m.goal),fmt(m.cost)+' 灵玉','开完主线赠卷后，只买'+p.name+'，最多 '+m.packs+' 卷。<br>已抵扣主线灵玉后，约需再胜 5-3 共 '+m.repeatWins+' 次。',goal)}
 ${note('主线 41 张赠卡共积 79 进度，另有 7,465 灵玉。上方金额是购卷总支出，未扣除灵玉余额。重刷只换算收入，不推断胜率和时间。')}
 <div class="section"><h3>三档达标支出</h3>
 ${table(['卷种','每卷进度','需购卷','灵玉','补胜'],packs.map(k=>{
   const item=data.milestones[k][goal];
   return [pack(k).name.slice(0,2),'+'+pack(k).originStep,item.packs,fmt(item.cost),item.repeatWins]}))}
 ${note('赠卷也计进度。跨过目标时，若未收录，该卷第一张必得。两项目标共用进度，最高 1,500。已拥有的目标会跳过。')}</div>
 <div class="section sheet"><div class="between"><h3>按当前余额估算</h3><button data-reset>还原主线</button></div>
 <div class="fields"><label>当前进度<input type="number" id="progress" min="0" max="1500" step="1" inputmode="numeric" value="${progress}"></label>
 <label>现有灵玉<input type="number" id="jade" min="0" max="999999999" step="1" inputmode="numeric" value="${jade}"></label></div>
 <div class="tools section">${buttons([['0','尚未收录'],['1','已收录']],Number(owned).toString(),'owned')}</div>
 <div id="calc" aria-live="polite">${estimate()}</div></div>
 </div>
 <div class="stack"><section class="sheet"><h3>靠随机抽到的机会</h3>
 ${table(['神将','玄鹤首张','紫霄首张','洪荒首张'],['hongjun','luohou','tongtian','yuanshi','laojun'].map(id=>[name(id).replace('道祖','').replace('魔祖','').replace('教主','').replace('天尊',''),...packs.map(t=>exact(data.rates[t][id]))]))}
 ${note('新档首张。自然抽到洪荒时，鸿钧占 1%，罗睺占 1.5%。普通保底和缺卡优先均不提高两人概率。其余同品神将满练越强，权重越低。未收录只加 1 点权重，低于相邻差值。')}
 ${cells([['实测提前获得',pct(m.observedPct)],['理论提前率',pct(m.earlyPct)],['达标时仍缺',fmt(m.forced)]])}
 ${note('按主线赠卷再投'+p.name+'。'+m.early+' 个账号在保障前抽到'+label+'，其余 '+m.forced+' 个由保障发放。理论值按每张卡更新两位的持有状态。')}
 ${note('按相同支出全部开完，累计道源中位数为 '+stat.stats.dao+' 枚。'+pct(stat.dao['15'])+' 的账号攒够 15 枚，未考虑其他消耗。')}</section>
 <section><h3>首次收录所需灵玉</h3>
 ${table(['目标','一半账号','九成账号','95% 账号'],[goal,'tongtian','yuanshi','laojun','trinity','allSummon'].map(id=>{
 const s=data.current.firstAcquisition[tier][id];
 return [({trinity:'三清齐',allSummon:'28 位齐'})[id]||name(id),fmt(s.p50),fmt(s.p90),fmt(s.p95)]}))}
 ${note('含赠卷，灵玉全投'+p.name+'。分位数描述这组模拟，普通神将没有个人必得上限。追踪至 168,000 灵玉时，仍有 '+(data.n-data.current.firstAcquisition[tier].allSummon.n)+' 个账号未集齐。')}</section></div></div>`;
}


function ledger(){
 const key=stages[stage], s=data.resources[key], p=pack(tier), buy=Math.floor(s.jade/p.costJade), extra=buy*p.originStep;
 const free=packs.map(t=>s.free[t]);
 const r=data.current.routes['story-'+tier];
 const gains=s.repeat?cells([['每胜修为',fmt(s.repeat.gold)],['每胜灵玉',fmt(s.repeat.jade)],['重刷道源','0']]):note('尚未首通任何关卡。');
 return `<div class="panel"><div class="stack"><section class="sheet">
 <div class="between"><h3>一次性累计收入</h3><b>${stageName(key)}</b></div>
 ${cells([['修为',fmt(s.gold)],['灵玉',fmt(s.jade)],['固定道源',fmt(s.source)]])}
 ${note('含开局和沿途各关首次通关，当前未开卷、未培养。')}
 <div class="section">${table(['赠品','第一档','第二档','第三档'],[
  ['神将卷',...free],['法宝匣',s.freeRelics.postnatal,s.freeRelics.innate,s.freeRelics.chaos_vault]])}</div>
 ${note('神将卷依次为玄鹤、紫霄、洪荒。法宝匣为后天、先天、鸿蒙混沌。')}
 ${cells([['赠卷卡数',fmt(s.cards)],['赠卷进度',fmt(s.origin)],['开卷前神将',s.owned]])}
 ${line('若将灵玉全部投入'+p.name,'可买 '+fmt(buy)+' 卷，余 '+fmt(s.jade-buy*p.costJade)+' 灵玉。再加全部赠卷后，累计进度 '+fmt(Math.min(1500,s.origin+extra))+' / 1,500。')}
 ${note('按全部首通奖励折算，三档均可在无尽第 14 层达到罗睺保障，第 22 层达到鸿钧保障。未扣除培养和法宝支出。')}
 </section>
 <section><h3>本关再次获胜</h3>${gains}
 ${note('重刷无固定道源和赠卷。主线可反复挑战，无尽只能重刷最近通过的一层。这些是获胜后的奖励，未测试爬塔胜率。')}</section></div>
 <div class="stack">
 <section class="sheet"><h3>道源从哪里来</h3>
 ${line('首通固定所得','4-3 得 1 枚，5-3 得 2 枚，无尽每 3 层首通得 1 枚。')}
 ${table(['攒够道源','1 枚','4 枚','9 枚','15 枚'],[['最早到达',...[1,4,9,15].map(i=>stageName(data.firstFixedSource[i]).replace('第 ','').replace(' 层',''))]])}
 ${note('按从未花费、没有随机赠送计算。两位最高档合计 30 枚，要到无尽第 81 层。')}
 ${line('开卷额外赠送','每卷独立判定一次，最多赠 1 枚。按 5-3 每胜 420 灵玉全部购卷计算，多次重刷仍可能为零。')}
 ${table(['神将卷','每卷概率','每胜长期期望'],packs.map(k=>[pack(k).name,exact(data.sourceChance[k]*100),fmt(data.sourceChance[k]*420/pack(k).costJade)+' 枚']))}
 ${note('重复获得仙品、神品、洪荒，分别转为 140、225、325 修为。')}</section>
 <section><h3>主线灵玉全投 · ${p.name}</h3>
 ${cells([['重复修为中位',fmt(r.stats.growth)],['道源中位',r.stats.dao],['持有神将中位',r.stats.roster]])}
 ${cells([['满 4 道源',pct(r.dao[4])],['满 9 道源',pct(r.dao[9])],['满 15 道源',pct(r.dao[15])]])}
 ${note('固定采用主线 5-3 后的 41 张赠卡与 7,465 灵玉，按 2,048 个账号统计，未扣除证道消耗。这里的比例只表示道源够用。')}</section></div></div>`;
}
function finances(){
 return title('奖励与重复收入',select('stage',options(stages,stageName),stages[stage],'选取通关进度'))+
 `<div class="tools">${buttons([0,12,15,18,29,33,37,51,96].map(i=>[i,stageName(stages[i]).replace('第 ','').replace(' 层','')]),stage,'step')}</div>
 <input aria-label="通关进度" id="slider" type="range" min="0" max="${stages.length-1}" step="1" value="${stage}" aria-valuetext="${stageName(stages[stage])}">
 <div id="book">${ledger()}</div>`;
}
function growth(){
 const h=data.heroes.find(v=>v.id===person), g=h.gate, former=h.old;
 const k=person, rate=data.rates[tier][k], post=pack(tier);
 const q=data.current.firstAcquisition[tier][k], prior=data.earlier.firstAcquisition[tier][k];
 const tierNames={gold:'神品',prism:'天曜',origin:'太初',legend:'天曜',ultimate:'太初'};
 const oldCost=former?['26 将',tierNames[former.grade],former.level,fmt(former.gold),former.cost]:['26 将','未加入','—','—','—'];
 const gap=g.cost-3;
 const canAfford=gap>0?'主线固定 3 枚还缺 '+gap+' 枚道源。':'只靠主线固定奖励就能攒够道源。';
 const keyHeroes=['hongjun','luohou','xifang','donghuang','yuhuang','kunpeng','fuxi'];
 const label=rate==null?'主线首通收录':post.name+'新档首张 '+exact(rate);
 return title('每位神将的证道条件', select('hero',options(data.heroes.map(r=>r.id),k=>name(k)+' · '+data.heroes.find(v=>v.id===k).ascended),k,'选择神将'))+
 `<div class="tools">${buttons(keyHeroes.map(id=>[id,name(id)]),person,'hero')}</div>
 <div class="panel section">
 <div class="stack">
 <section class="sheet">
 <div class="between"><h3>${h.name} → ${h.ascended}</h3><span>${h.tier} → ${h.tierAfter}</span></div>
 ${note(label)}
 ${table(['版本','证道后','等级','修为','道源'],[oldCost,['32 将',h.tierAfter,g.level,fmt(g.gold),g.cost]])}
 ${note('修为按从 1 级升到证道等级计算。'+canAfford+' 升级只花修为，确认后一次扣除道源。')}
 ${cells([['达标时战力',fmt(h.atGate[0])],['证道后战力',fmt(h.atGate[1])],['满练战力',fmt(h.max)]])}
 ${note('前两项按证道所需等级比较。满练为 50 级、五星、道法 5 级、已证道的单卡战力。')}
 ${q?'<div class="section">'+table(['首次收录','一半账号','九成账号','95% 账号'],[...(prior?[['26 将',fmt(prior.p50),fmt(prior.p90),fmt(prior.p95)]]:[]),['32 将',fmt(q.p50),fmt(q.p90),fmt(q.p95)]])+note('单位为灵玉，先开主线赠卷，再投'+post.name+'。0 表示相应比例的账号在赠卷阶段已有该神将。')+'</div>':''}
 </section>
 <section><h3>${h.name} · 三场试炼回放</h3>
 ${table(['固定种子','回合数','结果'],h.games.map(r=>[r.seed,r.rounds,r.winner==='player'?'获胜':'未胜']))}
 ${note('历史试炼只用于回放，证道无需先通关或上阵。新将与五位同级伙伴组队，保留初始法宝。测试初始队员时由悟空补位。')}</section>
 </div>
 <div class="stack"><section><h3>32 将的五档条件</h3>
 ${table(['证道类别','人数','等级','修为','道源'],[
   ['神品',6,30,'3,190',1],['常规天曜',15,40,'5,265',4],['洪荒升太初',6,45,'6,490',9],['特殊天曜',3,50,'7,840',9],['鸿钧、罗睺',2,50,'15,680',15]])}
 ${note('悟空、杨戬、哪吒为特殊天曜。鸿钧与罗睺每级花费为常规的两倍，两位从 1 级升满共需 31,360 修为、30 道源。')}
 ${line('新四将的总支出','西方二圣、东皇太一、玉皇大帝、鲲鹏从 1 级升到门槛并证道，共需 22,285 修为与 21 枚道源。实机分四次支付后重载，四位均保留证道。')}
 ${line('试炼样本','32 位各取 3 个固定种子，完成 '+data.games+' 场，其中 '+data.wins+' 场获胜。采用同一份账本逐人独立演练，包含保存失败回滚、重试和拦截重复证道。')}
 ${note('账本按首通到无尽第 23 层计奖，开出 664 张，固定种子 4101。每次重置到起始账本，不能据此推断真实玩家能同时培养全员或稳定取胜。')}</section></div>
 </div>`;
}

function saves(){
 const mode=shots[shot], total=Object.values(data.results).reduce((a,b)=>a+b,0);
 return title('老存档直接沿用新版规则')+
 `<div class="panel"><section>
 ${line('已有 34 张保底，升级后显示 34 / 60','旧版记录的 2,300 张历史抽卡和 34 张洪荒保底均保留。固定低品质随机数后，连开 25 张累计到 59，下一张触发洪荒。新定向进度从 0 开始。')}
 ${line('旧伏羲的等级、证道和道源保留','伏羲由洪荒改为神品，证道后为天曜。原来 45 级且持有 4 枚道源的账号仍可证道。已证道的 50 级伏羲连续重读三次仍保留，之后再抽到可得 225 修为。')}
 ${line('道源按新条件结算','三清等尚未证道的洪荒神将需 45 级和 9 道源。已经证道的神将不会再次扣费。阵容空位和空的卷轴栏原样保留。')}
 <div class="section"><h3>隔离浏览器 · ${total} 项检查</h3>
 ${table(['实际操作','通过项'],[['旧档重载、定向招募与两人证道',data.results.legacy],['四将修行、支付及重载',data.results.four],['六位神将临界费用与确认',data.results.forms],['五种尺寸的可招募名单与保底',data.results.packs]])}
 ${note('含点击、触屏、取消、确认及读回，重复断言覆盖不同尺寸。旧档用空白槽载入演练数据，分别将定向进度设到 890 和 1,494，缩短等待后实际开卷。未访问玩家存档。')}</div>
 </section><section class="sheet">
 <h3>界面实录</h3>
 <div class="proof"><figure><button class="zoom" aria-label="放大截图"><img src="${mode.src}" alt="${mode.title}"></button><figcaption>点击查看原图</figcaption></figure>
 <div><div class="tools">${buttons(shots.map((x,i)=>[i,x.title]),shot,'shot')}</div>
 ${line(mode.title,mode.note)}${note('390 × 844 · 竖屏实机')}</div></div>
 ${detail('验证范围','引擎测试另外验证了灵玉余额不足、未收录权重、两项累计保底同张触发、定向跨过阈值、已收录不重复发放、保存失败后回滚。')}
 </section></div>`;
}
function render(target,focus){
 const hide=tab===4;
 $('#tier').hidden=hide;
 $('#tier').innerHTML=buttons(packs.map(t=>[t,pack(t).name]),tier,'tier');
 $('#menu').innerHTML=buttons(chapters.map((v,i)=>[i,v]),tab,'tab');
 $('#body').innerHTML=[compare,guarantee,finances,growth,saves][tab]();
 $('#next').textContent=tab===4?'返回招募对照 ↑':'下一页 · '+chapters[tab+1]+' →';
 if(target&&focus)$(target)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.zoom')){
  const pane=$('#zoom');pane.querySelector('img').src=shots[shot].src;pane.querySelector('img').alt=shots[shot].title;pane.showModal();return;
 }
 if(b.closest('dialog')){$('#zoom').close();return;}
 if(b.id==='next'){tab=(tab+1)%5;render('[data-tab="'+tab+'"]',true);window.scrollTo(0,0);return;}
 const [key]=Object.keys(b.dataset),val=b.dataset[key];
 switch(key){
  case 'tier':tier=val;break;
  case 'tab':tab=Number(val);break;
  case 'goal':goal=val;owned=false;break;
  case 'owned':owned=val==='1';break;
  case 'step':stage=Number(val);break;
  case 'shot':shot=Number(val);break;
  case 'hero':person=val;break;
  case 'reset':progress=79;jade=7465;owned=false;break;
  default:return;
 }
 render('[data-'+key+'="'+val+'"]',e.detail===0);
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='route')route=el.value;
 else if(el.id==='stage')stage=stages.indexOf(el.value);
 else if(el.id==='hero')person=el.value;
 else if(el.id==='progress'||el.id==='jade'){el.value=el.id==='progress'?progress:jade;return;}
 else return;
 render('#'+el.id,true);
});
document.addEventListener('input',e=>{
 const f=e.target;
 if(f.id==='slider'){
  stage=Number(f.value);$('#stage').value=stages[stage];f.setAttribute('aria-valuetext',stageName(stages[stage]));
  document.querySelectorAll('[data-step]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.step)===stage));
  $('#book').innerHTML=ledger();return;
 }
 if(f.id!=='progress'&&f.id!=='jade')return;
 const value=Math.max(0,Math.min(Number(f.max),Math.floor(Number(f.value)||0)));
 if(f.id==='progress')progress=value;else jade=value;
 $('#calc').innerHTML=estimate();
});
render();
</script></body></html>
'''


def encode(value):
    return dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def build():
    facts = collect()
    shots = []
    for file, title, note in [
        ('retained', '已有保底', '旧档第一次打开寻仙。洪荒保底沿用 34 张，目标已更新为 60 张。'),
        ('luohou-due', '跨过阈值', '当前 890，洪荒圣卷增加 13 点，开卷首张必得未收录的罗睺。'),
        ('luohou-rate', '首张概率', '展开各神将概率，罗睺首张为 100%。翻牌次序可与抽取次序不同。'),
        ('luohou-price', '修行报价', '从 1 级升至 50 级显示 15,680 修为。两倍费用已经计入。'),
        ('luohou-pledge', '确认扣款', '证道前展示 15 道源。取消保持余额，确认后只扣一次。'),
        ('luohou-ascended', '证道完成', '罗睺成为无相魔祖。重载保留已证道状态，空槽也未被自动补齐。'),
    ]:
        shots.append(dict(title=title, note=note, src=uri(DATA / 'migrate32final' / f'390-{file}.jpg')))
    arts = {key: uri(ART / (key + '_awakened.webp')) for key in ('hongjun', 'luohou')}
    html = HTML.replace('__FACTS__', encode(facts)).replace('__ART__', encode(arts)).replace('__SHOTS__', encode(shots))
    DEST.write_text(html, encoding='utf-8')
    print(f'{DEST} ({DEST.stat().st_size:,} bytes)')


if __name__ == '__main__':
    build()
