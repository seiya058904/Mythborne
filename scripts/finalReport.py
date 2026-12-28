"""Generate the Chinese plain-text combat appendix from the release simulations."""
from collections import defaultdict
from pathlib import Path
from statistics import mean, median, stdev
import json

def load(key):
    return json.loads(Path('docs/final-'+key+'.json').read_text('utf8'))

roles = {'tank':'坦克','support':'辅助','damage':'输出'}
study, lineups, dao = map(load, ['roles','lineups','dao'])
heroes = {h['id']:h for h in study['roster']}
names = {i:h['name'] for i,h in heroes.items()}
official = list(heroes)
assert len(heroes)==32 and heroes['hongjun']['power']==110263
samples, impact, comps = defaultdict(list), defaultdict(list), defaultdict(list)
for j in study['groups']:
    assert len(j['rows'])==27
    m=mean(x[1]*(100-x[2]) for x in j['rows'])
    for x in j['rows']:
        i=x[0]
        samples[i].append(x)
        impact[i].append(x[1]*(100-x[2])-m)
        group = [heroes[h]['role'] for h in j['team']+[i]]
        comps[tuple(group.count(k) for k in roles)].append(x)
ladder=sorted(heroes,key=lambda i:-mean(impact[i]))
rho=1-6*sum((ladder.index(i)-official.index(i))**2 for i in heroes)/(32*1023)
assert sum(map(len,samples.values()))==3888 and len(dao)==288 and len(lineups)==24
out=[]
def emit(*fields):
    out.append('  '.join(map(str,fields)))

def pct(ratio):
    return f'{100*ratio:.1f}%'

def avg(rows,col):
    return mean(x[col] for x in rows)

def tempo(rows):
    wins=sum(x[0] for x in rows)
    turns=[x[1] for x in rows]
    victory=[x[1] for x in rows if x[0]]
    return [f'{wins}/{len(rows)}',pct(wins/len(rows)),f'{mean(victory):.1f}' if victory else '—',f'{median(turns):g}',sum(t>=31 for t in turns)]

emit('Mythborne 封神录　正式交付附录　最终独立战斗验证')
emit()
emit('一、32 将对照表')
emit('满级、五星、证道、技能五级，法宝 20 级满精炼，按实际自动出牌。战力来自正式个人战力接口。')
emit('换人试验采用新随机序列，144 组各随机选定五名队友、四件法宝、四卷秘卷、一个敌阵和战斗种子。')
emit('六个换入位置各 24 组，无尽抽样区间 30–149 与 150–299 层各 72 组。每组余下 27 人逐一填入，共 3,888 场。')
emit('胜局得 100 减轮数，败局得零。贡献分为每场分数减同组均值再跨组平均，偏好稳胜快胜。')
emit('标准误为该英雄组间贡献分样本标准差除以组数平方根。只表示抽样波动，贴近的名次不宜强行区分。')
emit('各列只统计该将作为换入者时的全部胜败局，分母见样本列。生存为终局仍在场的比例，含复活。')
emit('每场伤害含破盾、扣除溢杀，治疗为实际回复，施盾扣除超过上限部分，挡伤为护盾实际吸收值，承伤含盾。')
emit('增伤是分配给施加者的队友额外伤害估算，已包含在队友输出中。控场计有效净化、驱散、控制和削怒次数。')
emit('战力与换人排名的斯皮尔曼相关系数',f'{rho:.3f}')
emit('实排  正排  神将  职业  战力  样本  胜率  生存  场均伤害  治疗  施盾  挡伤  承伤  增伤  控场  贡献分  标准误')
for k,i in enumerate(ladder,1):
    a=samples[i]
    h=heroes[i]
    emit(k,official.index(i)+1,h['name'],roles[h['role']],f"{h['power']:,}",len(a),pct(avg(a,1)),pct(avg(a,8)),*[round(avg(a,c)) for c in (4,5,6,9,7,10)],f'{avg(a,11):.2f}',f'{mean(impact[i]):+.2f}',f'{stdev(impact[i])/len(a)**.5:.2f}')
emit()
emit('二、角色和构筑')
emit('鸿钧、女娲、老君、西方二圣可从增伤、治疗、施盾和控场列观察团队收益。盘古的盾量与实际挡伤须分开看。')
emit('罗睺、通天、元始和悟空的个人输出不等于队伍胜率。此处五位队友与装备随机，不代表为单核专配的上限。')
emit('职业  人数  平均实排  平均贡献分（每名神将等权）')
for role,label in roles.items():
    ids=[i for i in heroes if heroes[i]['role']==role]
    emit(label,len(ids),f'{mean(ladder.index(i)+1 for i in ids):.2f}',f'{mean(mean(impact[i]) for i in ids):+.2f}')
emit('相同换人样本，随机组队，阵容总战力、敌人、装备和前中位置未按构筑配平。只描述样本，不据此判定最优坦克数。')
emit('坦/辅/输出  胜场/场数  胜率  平均胜局轮  全局中位轮  进入31轮场数')
for key in [(0,3,3),(1,3,2),(1,2,3),(2,2,2),(1,4,1),(3,2,1)]:
    if comps[key]:
        emit('/'.join(map(str,key)),*tempo([x[1:] for x in comps[key]]))
emit()
emit('三、鸿钧同条件机制对照')
emit('旧版为内存对照，按 02561a3 的天道被动复原每轮成长、证道满层强技穿盾，不含扣血跌层。')
emit('其余角色、装备、敌阵及出牌引擎仍用最终版，双方鸿钧均适用对应机制。因此不等于重跑历史安装包。')
emit('女娲、坦克、鸿钧在前，元始、老君、罗睺在后，后中组将鸿钧与老君交换。坦克轮用盘古、东皇、敖丙。')
emit('各坦克 24 组，覆盖 66–83、176–185、238–247、333–342、401–410 层的抽样点。每种机制每个位置 72 场。')
emit('五层轮占比按存活轮初统计，五层出招占比按施放时统计，轮内跌层会造成二者有差异。分母汇总后相除。')
emit('版本  站位  胜场  轮初五层  出招五层  掉层次数  场均个人伤害  每存活轮伤害  场均治疗  场均施盾  场均增伤')
for v in (0,1):
    for rear in (False,True):
        a=[x for x in dao if x['version']==v and x['rear']==rear]
        def total(k):
            return sum(x[k] for x in a)
        emit(['旧天道','五层天道'][v],['前右','后中'][rear],f"{total('win')}/{len(a)}",pct(total('full')/total('rounds')),pct(total('peak')/total('casts')),total('drops'),round(total('damage')/len(a)),round(total('damage')/total('rounds')),*[round(total(k)/len(a)) for k in ('heal','shield','assist')])
emit('这类高配队伍容易在五层前取胜。旧版只升不降，五层占比也会受到战斗总时长影响。位置互换同时改变老君受击条件。')
emit()
emit('四、推荐阵容与高层天雷')
emit('从正式推荐入口取满收藏实配，复核六人、四宝、四卷均合法且同类不重复。每个样本用同层同种子比较所有推荐。')
emit('层数为 61、76、143、216、315、400，各再加 0、2、4、6。每一项 24 场，首个样本各复跑一次核对胜负、轮数和余血，复跑不纳入统计。')
emit('逐层角色、站位、法宝、秘卷及种子见 final-lineups.json。经典阵仍有针对性限制，不建议把经典阵等同于高层泛用方案。')
emit('阵容  胜场/场数  胜率  平均胜局轮  全局中位轮  进入31轮场数  配置数')
titles={'stage_counter_primary':'关卡应对主阵','stage_counter_alt':'关卡应对备阵','best_owned_primary':'现有推荐主阵','best_owned_alt':'现有推荐备阵'}
for rec in lineups[0]['rows']:
    a=[r for j in lineups for r in j['rows'] if r['id']==rec['id']]
    assert len(a)==24 and not any(y['substitutions'] for y in a)
    emit(titles.get(rec['id'],rec['title']),*tempo([y['score'] for y in a]),len({json.dumps(y['p'],sort_keys=True) for y in a}))
emit('按固定阵谱汇总，每层组合含 4 个敌阵、20 个方案，共 80 场。重复敌阵不视为独立样本。进入第 31 轮表示触及天雷阶段，未必实际结算雷击。')
thunder=load('thunder')
for base in [61,76,143,216,315,400]:
    a=[r['score'] for j in lineups if base<=j['floor']<=base+6 for r in j['rows'] if r['mode']=='meta_top']
    hits=[r for r in thunder if r['mode']=='meta_top' and base<=r['floor']<=base+6 and r['thunder']]
    emit(f'{base}–{base+6} 层',*tempo(a),'最长',max(x[1] for x in a),'轮，重放检测到天雷',len(hits),'场，共',sum(len(r['thunder']) for r in hits),'轮')
emit()
emit('五、满级证道属性和技能清单')
emit('属性取开战前实际数值，未加布阵、羁绊和战斗临时效果。描述取证道技能接口，属于配置核对，未穷举所有触发组合。')
for i,h in heroes.items():
    s=h['stats']
    emit(h['name'],roles[h['role']],'气血',s['hp'],'攻击',s['atk'],'防御',s['def'],'速度',s['spd'],'暴击',pct(s['crit']),'暴伤',pct(s['critDmg']))
    emit('被动',h['passive'])
    for name,desc in h['skills']:
        emit(name,desc)
    emit('证道',h['gift'])
    emit()
emit('复现命令（项目根目录，已安装锁定依赖）')
emit('node scripts/finalCombat.mjs')
emit('node scripts/finalDao.mjs')
emit('node scripts/finalThunder.mjs')
emit('python -X utf8 scripts/finalReport.py')
emit('原始数据位于 docs/final-roles.json、docs/final-lineups.json、docs/final-dao.json、docs/final-thunder.json。')
emit('换人行依次为神将 ID、是否胜、轮数、队伍余血百分数、伤害、治疗、施盾、承伤、生存、挡伤、增伤、控场。')
emit('推荐 score 数组依次为是否胜、轮数、平均余血百分数。天道 version 0 旧、1 新，rear 为真表示后中。')
Path('docs/final-combat.txt').write_bytes(('\n'.join(out)+'\n').encode('utf-8'))
