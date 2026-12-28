import json,statistics as st
from pathlib import Path
def read(f):return json.loads(Path('docs/'+f+'.json').read_text('utf8'))
def mean(a,k):return st.mean(x[k] for x in a)
def wins(a):return sum(x['w'] for x in a)
def rate(x):return f'{100*x:.1f}%'
def info(a):return f"{wins(a)}/{len(a)} · {mean(a,'round'):.1f}轮 · {rate(mean(a,'hp'))}"
r=read('roleRoster')
q=read('quality')
v=read('qualityVerify')
s=['# 专项审计数据表','', '总表现依次为胜场、平均轮数（含失败）和结算时全队剩余气血占上限之比。主线旧条件沿用逐人百分比取均值。口径和复现方法见[审计报告](qualityAudit.md)。']
def line(*x):s.append('| '+' | '.join(map(str,x))+' |')
def table(*x):line(*x);line(*['---']*len(x))
def section(t):s.append('\n## '+t+'\n')
section('满编站位')
table('等级/层','推荐结构','其余站位','坦克居中','坦克侧翼','坦克后排')
for f in [5,15,30,32,55,75,71,204,281]:
 a=[x for x in q if x['kind']=='pos' and x['f']==f]
 assert len(set(tuple(x['team']) for x in a))==720
 def tank(x):return next(i for i,h in enumerate(x['team']) if r[h][1]=='tank')
 def good(x):return tank(x)==1 and all(r[h][1]=='support' for h in x['team'][:3:2])
 line(str(a[0]['lv'])+'/'+str(f),info([x for x in a if good(x)]),info([x for x in a if not good(x)]),*[info([x for x in a if tank(x) in p]) for p in [[1],[0,2],[3,4,5]]])
section('构筑表现')
table('编号及阵容','总表现','60段胜','120段胜','200段胜','280段胜','进入31轮','落后翻盘')
for i in range(17):
 a=[x for x in q if x['kind']=='team' and x['i']==i]
 b=[x for x in a if x['behind']]
 line(str(i)+' '+' '.join(r[h][0] for h in a[0]['team']),info(a),*[wins([x for x in a if x['n']%4==k]) for k in range(4)],sum(x['round']>=31 for x in a),f'{wins(b)}/{len(b)}')
section('独立验证')
table('编号','总表现','66段胜','154段胜','240段胜','320段胜','31轮以上')
for i in range(18):
 a=[x for x in v if x['i']==i]
 line(read('qualityBaseline')[i]['name'] if i<9 else str(i-9),info(a),*[wins([x for x in a if x['n']%4==k]) for k in range(4)],sum(x['round']>=31 for x in a))
section('角色和出牌')
table('神将','三套队友各40场胜数','逆转/落后','存活','伤害/治疗/给盾（万）','场均绝技','专属次数 默认→优先','转胜/转败','换人均值/前10%均值/标准差（分）')
gs=read('roleTongC')+read('roleBlind')
for h in sorted(set(x['id'] for x in q if x['kind']=='card')):
 a=sorted([x for x in q if x.get('id')==h and not x['force']],key=lambda x:x['n'])
 b=sorted([x for x in q if x.get('id')==h and x['force']],key=lambda x:x['n'])
 d=[x for x in a if x['behind']]
 dif=sorted([100*(z[1]-st.mean(y[1] for y in g['rows'])) for g in gs for z in g['rows'] if z[0]==h])
 line(r[h][0],'/'.join(str(wins([x for x in a if x['n']//4%3==k])) for k in range(3)),f'{wins(d)}/{len(d)}',rate(mean(a,'alive')),'/'.join(f'{mean(a,k)/10000:.1f}' for k in ['damage','heal','protect']),round(mean(a,'casts'),2),'→'.join(str(sum(x['uses'] for x in z)) for z in [a,b]),'/'.join(str(sum(x['w']-y['w']==k for x,y in zip(a,b))) for k in [-1,1]),'/'.join(f'{n:.1f}' for n in [st.mean(dif),st.mean(dif[-(len(dif)//10):]),st.pstdev(dif)]))
section('高层拖延')
table('层段','总局数','进入31轮','其中获胜','敌方剩余血量','累计治疗/初始血量','累计授盾/初始血量')
for k in range(4):
 a=[x for x in q if x['kind']=='team' and x['n']%4==k]
 b=[x for x in a if x['hp30']>=0]
 line([60,120,200,280][k],len(a),len(b),wins(b),*[rate(mean(b,z)) if b else '-' for z in ['hp30','recovery','shield']])
section('复测与交叉对照')
cross=read('qualityCross')
table('55层种子','中坦胜/120','侧坦胜/240','后坦胜/360','中坦双辅胜/12')
for seed in [91786,171931,238713]:
 a=[x for x in q+cross if x['seed']==seed and x['kind'] in ['pos','repeat']]
 assert len({tuple(x['team']) for x in a})==720
 line(seed,*[wins([x for x in a if x['team'].index('ao_bing') in p]) for p in [[1],[0,2],[3,4,5]]],wins([x for x in a if set(x['team'][:3:2])=={'guanyin','tieshan'} and x['team'][1]=='ao_bing']))
s.append('')
table('260～307层','装备组','总表现','进入31轮')
for i in [0,3,17]:
 for k in ['old','new']:
  a=[x for x in cross if x.get('kit')==k and x['i']==i]
  line(i if i!=17 else '双祖三清',k,info(a),sum(x['round']>=31 for x in a))
section('时长干预，仅限实验')
duration=read('qualityDuration')
table('条件','开场敌方总血量均值','总表现','进入31轮')
for m in ['control','shield','health','tempo']:
 a=[x for x in duration if x['mode']==m]
 assert len(a)==96
 if m=='control':base=mean(a,'initialEnemyHp')
 assert abs(mean(a,'initialEnemyHp')/base-(.75 if m=='health' else 1))<.00001
 line(m,round(mean(a,'initialEnemyHp')),info(a),sum(x['round']>=31 for x in a))
section('新档成长')
journey=read('journeyAudit')
table('开免费包','关卡','获胜','平均轮数','拥有神将','拥有法宝','已解锁秘卷','上阵均级')
for packs in [True,False]:
 for j in dict.fromkeys(x['id'] for x in journey['runs']):
  a=[x for x in journey['runs'] if x['id']==j and x['packs']==packs]
  line('是' if packs else '否',j,sum(x['won'] for x in a),*[round(mean(a,t),2) for t in ['round','roster','equipment','scrolls']],round(st.mean(st.mean(x['levels'][:sum(bool(i) for i in x['team'])]) for x in a),2))
section('主线2-3旧条件复查')
table('样本数','等级','优位','错位','无出牌','无法宝','纯武法宝')
for k in [10,50]:
 for lv in [1,4,5,6]:
  row=[]
  for md in ['good','bad','skip','empty','pure']:
   a=[x for x in journey['controls'] if x['k']<=k and x['level']==lv and x['mode']==md]
   row.append(f"{wins(a)}胜 · {mean(a,'hp'):.2f}%")
  line(k,lv,*row)
Path('docs/qualityTables.md').write_text('\n'.join(s)+'\n','utf8')
