import json,statistics as st
from pathlib import Path
def read(name):return json.loads(Path('output/balance/'+name+'.json').read_text('utf8'))
def avg(a,k):return st.mean(x[k] for x in a)
def summary(a):
 b=[x for x in a if x['w']]
 return [len(a),len(b),round(avg(b,'round'),1) if b else 0,sum(x['round']>=31 for x in a)]
def doc(name):return json.loads(Path('docs/'+name+'.json').read_text('utf8'))
before,after,shots,extra=[read(k) for k in ['before','launch','strikes','independent']]
r=doc('roleRoster')
s=['# 实装版对照明细','', '实战统计方法和限制见[本轮报告](balance.md)。胜局轮数仅统计赢下的战斗，进入31轮包括败局。']
def section(name,*titles):
 s.extend(['','## '+name,''])
 row(*titles)
 row(*['---']*len(titles))
def row(*values):s.append('| '+' | '.join(map(str,values))+' |')
def pair(v):return ' → '.join(str(x) for x in v)
def main(a):return [x for x in a if not x.get('stress') and not x.get('trial')]
groups=list(map(main,[before,after]))
assert len(before)==len(after)==8880
for x,y in zip(before,after):
 assert all(x.get(k)==y.get(k) for k in ['id','i','n','f','seed','trial','stress'])
section('纯输出','角色','气血','面板攻击','首轮强度','300场胜数','场均伤害（万）','每轮伤害（万）')
for h in sorted(set(x['id'] for x in shots),key=lambda h:-r[h][4]):
 t=[[x for x in shots if x['id']==h and x['label']==label] for label in ['before','launch']]
 m=[[x for x in g if x.get('id')==h] for g in groups]
 row(r[h][0],*[f"{avg(t[1],k)/avg(t[0],k)-1:+.1%}" for k in ['hp','atk','d']],pair(summary(g)[1] for g in m),pair(round(avg(g,'d')/1e4,1) for g in m),pair(round(avg(g,'d')/avg(g,'round')/1e4,1) for g in m))
section('固定队伍','编号','首三人前排、后三人后排','300场胜数','胜局轮数','进入31轮')
teams=Path('scripts/balanceRun.mjs').read_text('utf8').split('const teams=[')[1].split('].map')[0].split("'")[1::2]
assert len(teams)==16
for i,team in enumerate(teams):
 b=[summary([x for x in g if x.get('i')==i]) for g in groups]
 row(i,' '.join(r[h][0] for h in team.split()),*[pair(y[k] for y in b) for k in [1,2,3]])
section('五支强队','层段','250场胜数','胜局轮数','进入31轮')
for k,label in enumerate(['1～60','61～120','121～200','201～280','281～350','351～400']):
 b=[summary([x for x in g if x.get('i') in [0,1,2,3,15] and x['n']%6==k]) for g in groups]
 row(label,*[pair(y[z] for y in b) for z in [1,2,3]])
section('原阵谱以外的新推荐，独立战斗种子','方案','66～95','145～174','240～269','310～339','胜局轮数','进入31轮')
for i,n in [('peak_breakthrough','三锋破阵'),('peak_intercept','天眼莲火')]:
 b=[x for x in extra if x.get('id')==i]
 row(n,*[str(summary([x for x in b if k<=x['f']<k+30])[1])+'/30' for k in [66,145,240,310]],*summary(b)[2:])
section('32人换人','正式排名','神将','正式战力','原实测名次','新实测名次','相对组均分变化')
order=sorted(r,key=lambda h:-r[h][4])
def ranking(gs):
 d={h:[] for h in order}
 for g in gs:
  m=st.mean(x[1] for x in g['rows'])
  for x in g['rows']:d[x[0]].append(100*(x[1]-m))
 return sorted(order,key=lambda h:-st.mean(d[h])),d
a=doc('roleTongC')[:144];b=doc('roleLaunch')
assert len(a)==len(b)==144 and all(x['team']==y['team'] and x['seed']==y['seed'] for x,y in zip(a,b))
old,D=ranking(a);new,E=ranking(b)
for j,h in enumerate(order,1):
 row(j,r[h][0],r[h][4],old.index(h)+1,new.index(h)+1,pair(round(st.mean(d[h]),2) for d in (D,E)))
section('主线章节首领','路线','1-3','2-3','3-3','4-3','5-3')
for packs in [True,False]:
 row('开免费包' if packs else '保留免费包',*[pair(round(avg([x for x in g['runs'] if x['packs']==packs and x['id']==f'{i}-3'],'round'),2) for g in [doc('journeyAudit'),read('growth')]) for i in range(1,6)])
Path('docs/balanceTables.md').write_text('\n'.join(s)+'\n','utf8')
