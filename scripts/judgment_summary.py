"""Summarize raw battle and growth records. Run from the project root."""
import csv,json,statistics as stat
from collections import defaultdict
from pathlib import Path
base=Path('output/judgment')
out=Path('docs/judgment')
out.mkdir(exist_ok=True,parents=True)
def load(k):
    return json.loads((base/(k+'.json')).read_text(encoding='utf8'))
def table(file,header,rows):
    with (out/(file+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(header.split())
        w.writerows(rows)
names=load('heroesFinalNames')
bands=['35–64','190–219','300–329','380–409']
stats=defaultdict(list)
for r in load('heroesFinal'):
    for band,x in zip(bands,r['runs'],strict=True):
        for u in x[3]:
            for k in [band,'全部']:
                stats[u[0],k].append([x[0]*100,x[2],u[7]*100,*u[1:7],*u[8:13],*u[14:],u[1]/x[2]])
assert len(names)==32 and all(len(stats[id,b])==72 for id in names for b in bands)
def averages(rows):
    return [round(stat.mean(v),2) for v in zip(*rows)]
header='胜率% 轮数 存活率% 有效输出 承伤 有效治疗 新增盾 守护 控制 结余怒气 普攻 绝技 专属 剑印直接扣血 真伤 反击含反震 击杀 助攻 增益施加 减益施加 专属灵力 实削怒 每轮输出'
table('heroes','神将 无尽 样本 '+header,([name,k,len(stats[id,k]),*averages(stats[id,k])]for id,name in names.items()for k in ['全部']+bands))
rows=[]
for key in ['natural','trained','growthHold','precise','light','sparse']:
    for path in sorted((base/key).glob('*.json')):
        a=json.loads(path.read_text(encoding='utf8'))
        games=a['games']
        for g in games:
            assert not g['reward'] or g['win'] and g['reward']['firstClear']!=g['repeat']
        rows.append([key,a['style'],a['seed'],a['floor'],len(games),sum(not g['win'] for g in games),sum(g['repeat'] for g in games),
                     len(a['draws']),sum(x[2] for x in a['draws']),sum(x[4] for x in a['draws']),len(a['awaken']),len(a['changes']),
                     *[games[-1][k] for k in ['heroes','relics','scrolls','gold','jade','power']],
                     '、'.join(names[id]for id in games[-1]['formation']if id)])
table('journeys','组别 路线 种子 通关重数 战斗 失败 复刷 开包次数 消耗灵玉 随机道源 证道人数 换阵次数 神将 灵宝 秘卷 余修为 余灵玉 战力 末战阵容',rows)
rows=[]
for key in ['rangeRef','rangeLink','range2','range3','course3','blind3','diagnosticfull','diagnosticlink','diagnosticward','diagnosticmark','diagnosticdrain','diagnosticnoCards','stress']:
    for j,r in enumerate(load(key)):
        xs=r['runs']
        rows.append([key,j,'、'.join(names[i]for i in r['t']['formation']),xs[0][5],len(xs),sum(x[0]for x in xs),round(stat.mean(x[2]for x in xs),2),
                     max(x[2] for x in xs),sum(x[2]>30 for x in xs),*averages([[sum(u[i]for u in x[3]) for i in [1,2,3,4,6,7,10,11,20,21]]for x in xs])])
table('teams','赛程 序号 前三后三区位 战力 对局 胜场 平均轮数 最长 进入雷劫 输出 承伤 治疗 盾 控制 存活人数 绝技 专属 专属灵力 削怒',rows)
