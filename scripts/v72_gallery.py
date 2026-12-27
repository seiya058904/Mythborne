"""Build a standalone, offline review from production screenshots and the paired CSV."""
import base64
import csv
import json
from pathlib import Path

root=Path('output/v72')
shots=Path('output/playwright')
def inline(path):
    mime='png' if path.suffix=='.png' else 'jpeg'
    return f'data:image/{mime};base64,'+base64.b64encode(path.read_bytes()).decode('ascii')

slides=[
    ['九霄风雷暴','雷震子 · 逐人落雷','同一目标的两次伤害先后亮起，第二击落下时合计。罗睺头顶的 2,084 与暴击 4,481 合为 6,565。', 'v71/v72release/1440-wave.jpg'],
    ['第一击','雷震子 · 竖屏','目标牌面先读第一击。底部战报按引擎同批结算记入两击，牌面稍后合计。电弧绕开数字中心，字形沿用原版。', 'v71/v72release/390-contact.jpg'],
    ['补天圣佑','女娲 · 全队救援','治疗用翠绿，护盾用冰蓝。盘古这一轮收到七次护盾，合并显示 27,040。六名神将共获 68,000 护盾。', 'v72/release/1-wards.jpg'],
    ['布阵','盘古 · 鼠标悬停','固定外框和鼠标命中范围，只让卡内立绘响应悬停。沿六张卡片下沿复测，均只进入一次，未触发反复取消。','v72/release/pangu-hover.png'],
]
for s in slides:
    s[-1]=inline(shots/s[-1])
with (root/'blind72-heroes.csv').open(encoding='utf-8-sig') as f:
    rows=list(csv.reader(f))[1:]
assert len(rows)==32
doc="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>封神录 · 战场实录与神将校准</title>
<style>
:root{color-scheme:dark;--ink:#072d30;--jade:#124446;--gold:#efcd89;--paper:#f5f5e6;--mint:#94dfd0;--cinnabar:#fba57f;--fine:#efcd894f;--script:"STKaiti","KaiTi","FangSong",serif}
*{box-sizing:border-box}
body{background:var(--ink);color:var(--paper);font:16px/1.7 "Microsoft YaHei","PingFang SC",sans-serif;margin:0;font-variant-numeric:tabular-nums}
main,header{margin:auto;width:min(1296px,93%)}
header{display:flex;align-items:center;gap:1em;padding:20px 0 14px;border-bottom:3px double var(--fine)}
header a{margin-left:auto}
h1,h2,h3,p,figure{margin:0}
h1,h2,h3{font:normal 38px/1.25 var(--script);color:var(--gold)}
h1{letter-spacing:.08em;font-weight:bold}
em{font-size:14px;font-style:normal;letter-spacing:.08em}
a,button{color:var(--gold);text-underline-offset:.4em}
button{border:none;background:none;font:inherit;cursor:pointer;padding:6px 0}
button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid var(--mint);outline-offset:2px}
figure{display:grid;grid-template-columns:minmax(0,2.7fr) minmax(248px,1fr);gap:clamp(25px,3vw,44px);align-items:center;margin:28px 0 46px}
#scene{width:100%;aspect-ratio:16/9;padding:0;background:#041d1e;box-shadow:0 0 0 1px var(--fine);display:block}
img{object-fit:contain;width:100%;height:100%;display:block}
#scene img{aspect-ratio:16/9;cursor:zoom-in}
#subject{font:20px var(--script);letter-spacing:.1em;color:var(--mint);margin-bottom:10px}
h2{font-size:clamp(32px,3.6vw,54px)}
#caption{margin:18px 0 24px;max-width:26em;min-height:6.7em}
#chapters,#filters{display:flex;gap:1.1em;flex-wrap:wrap;font-size:15px}
button[aria-pressed]{border-bottom:2px solid transparent;color:#c0d1ce}
button[aria-pressed=true]{border-color:var(--gold);color:var(--gold)}
button:hover{color:white}
#zoom{font-size:14px;margin-top:12px;color:var(--mint)}
section{border-top:3px double var(--fine);padding:28px 0 52px}
section>p{max-width:54em;margin:12px 0;line-height:1.9}
section h2{font-size:36px}
.controls{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:22px}
select{font:inherit;border:1px solid var(--fine);background:var(--ink);color:var(--gold);padding:5px 9px}
.row{display:grid;grid-template-columns:1.3fr 1fr .85fr .85fr 3.7fr 1.2em;align-items:center;gap:1.05em}
.key{font-size:14px;color:#bfd1ce;padding:15px 12px 8px}
.key span:nth-child(5){text-align:center}
details{border-top:1px solid #c8fbeb22}
summary{list-style:none;cursor:pointer;padding:11px 12px}
summary::-webkit-details-marker{display:none}
summary:hover,details[open]{background:var(--jade)}
summary::after{content:'＋';color:var(--gold);text-align:center}
details[open] summary::after{content:'－'}
.row>*:nth-child(n+2):nth-child(-n+4){text-align:right}
.row b{font:600 20px var(--script);white-space:nowrap}
.row strong{color:var(--tint)}
.axis{position:relative;height:17px;background:linear-gradient(90deg,transparent 40%,#94dfd022 40% 60%,transparent 60%);box-shadow:inset 0 8px transparent}
.axis:before,.axis:after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px solid #f5f5e653}
.axis:after{top:0;bottom:0;left:50%;border-left:1px solid #f5f5e666;border-top:none}
.axis i{position:absolute;top:7px;left:min(var(--was),var(--now));width:calc(max(var(--was),var(--now)) - min(var(--was),var(--now)));height:3px;background:var(--tint)}
.axis s,.axis u{position:absolute;top:50%;transform:translate(-50%,-50%);width:10px;height:10px;border:2px solid #d9e4df;background:var(--ink);border-radius:50%;left:var(--was);z-index:1}
.axis u{border:none;left:var(--now);background:var(--tint);height:12px;width:12px}
.info{color:#d8eeeb;padding:4px 16px 20px;font-size:15px;display:grid;gap:4px}
.info b{font-weight:normal;color:var(--gold);margin-right:.55em}
small{display:block;color:#bbd0cd;margin-top:16px;max-width:62em}
dialog{max-width:100vw;max-height:100dvh;padding:0;background:#021718;border:0}
dialog::backdrop{background:#021718f7}
dialog img{max-height:96dvh;width:auto;max-width:100vw}
dialog button{position:fixed;right:14px;top:14px;background:var(--ink);padding:6px 16px;border:1px solid var(--gold)}
@media(max-width:890px){
 figure{display:block;margin:18px 0 24px}figcaption{padding:20px 0 0}#caption{min-height:0;max-width:45em;margin:10px 0}h1{font-size:30px}header{gap:10px}header a,em{font-size:13px}
 #scene.portrait,#scene.portrait img{aspect-ratio:unset;height:56vh}
 .row{grid-template-columns:1.4fr 1fr 1fr 1fr 16px;gap:7px;font-size:14px;padding:10px 4px}
 .row b{font-size:17px}.row .axis{grid-area:2/1/3/6;margin:0 5px;height:14px}.axis i{top:6px}
 .key span:nth-child(5){grid-area:2/1/3/6;margin:5px 0 0}.info{padding:5px 8px 16px;font-size:14px}
 #filters,#chapters{font-size:14px;gap:14px}section h2{font-size:29px}
}
@media(max-width:410px){.row{font-size:12px;gap:4px}.row b{font-size:16px}header em{letter-spacing:0}header a{font-size:12px}#chapters{gap:11px}h1{font-size:25px}}
</style>
<header><h1>封神录</h1><em>V7.2 · 战场实录</em><a href="#study">查看 32 位神将 ↓</a></header>
<main>
<figure>
<button id="scene" aria-label="放大当前原图"><img id="shot"></button>
<figcaption><p id="subject"></p><h2 id="title"></h2><p id="caption"></p>
<nav id="chapters" aria-label="战场截图"></nav><button id="zoom">放大原图 ↗</button></figcaption>
</figure>
<section id="study"><h2>神将实战与显示战力</h2>
<p>每版 29,160 场，同一位置只换一位神将。平均绝对偏差从 8.65% 降至 5.17%，落在 ±5% 内的神将从 8 位增至 18 位。仅太上老君的满养成显示战力从 82,808 调到 85,070。</p>
<p>负值代表在这些阵容中低于战力预期，正值代表高于预期。点开一行查看站位、养成和统计区间。</p>
<div class="controls"><nav id="filters" aria-label="按偏差筛选"></nav>
<select id="sort" aria-label="神将排序"><option>偏差绝对值</option><option>显示战力</option><option>改善幅度</option></select></div>
<div class="key row"><span id="count"></span><span>满养成</span><span>V7.1</span><span>V7.2</span><span>−25%　 ○ 旧　 0　 ● 新　 +25%</span></div>
<div id="roster"></div>
<small>中央浅色带为 ±5%。数值来自 1,080 个无尽场景，每个场景轮换 27 位可选神将。偏差取同组胜负与余血贡献对战力预期的相对差，详见总报告。区间仅反映样本波动，分组结果的误差更大。截图来自本地 Chrome 构建，手机画面采用触屏模拟。</small>
</section>
</main>
<dialog id="view"><button autofocus>关闭</button><img alt="放大原图"></dialog>
<script>
const shots=__SLIDES__, rows=__CSV__, $=id=>document.getElementById(id);
function choose(where,labels,apply){
 const nav=$(where);
 const tabs=labels.map((label,i)=>{
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));apply(i)};
  nav.appendChild(b);return b
 });
 tabs[0].click()
}
choose('chapters',['群攻','首击','治疗与护盾','布阵'],i=>{
 const [title,subject,caption,path]=shots[i];
 $('title').textContent=title;$('subject').textContent=subject;$('caption').textContent=caption;
 $('shot').src=path;$('shot').alt=title;$('scene').classList.toggle('portrait',i===1||i===2);
});
$('scene').onclick=$('zoom').onclick=()=>{
 const v=$('view');v.querySelector('img').src=$('shot').src;v.showModal()
};
$('view').onclick=()=>$('view').close();
const fmt=x=>Math.round(x).toLocaleString('zh-CN'), pct=x=>(x>0?'+':'')+Number(x).toFixed(2)+'%';
let filter=0;
function draw(){
 const pass=[()=>true,r=>r[4]>5,r=>r[4]<-5,r=>Math.abs(r[4])<=5][filter];
 const weight=[r=>Math.abs(r[4]),r=>+r[1],r=>Math.abs(r[3])-Math.abs(r[4])][$('sort').selectedIndex];
 const set=rows.filter(pass).sort((a,b)=>weight(b)-weight(a));
 $('count').textContent=set.length+' 位神将';
 $('roster').innerHTML=set.map(r=>{
  const tone=r[4]>5?'--gold':r[4]<-5?'--cinnabar':'--mint';
  return `<details><summary class="row" style="--was:${50+r[3]*2}%;--now:${50+r[4]*2}%;--tint:var(${tone})">
  <b>${r[0]}</b><span>${fmt(r[1])}</span><span>${pct(r[3])}</span><strong>${pct(r[4])}</strong>
  <span class="axis" aria-hidden="true"><i></i><s></s><u></u></span></summary><div class="info">
  <p><b>${r[2]} 场</b>偏差约 95% 区间 ${pct(r[5])} 至 ${pct(r[6])}，胜率 ${r[12]}%，存活率 ${r[14]}%。</p>
  <p>前排 ${pct(r[7])}　后排 ${pct(r[8])}　25 级 ${pct(r[9])}　40 级 ${pct(r[10])}　50 级证道 ${pct(r[11])}</p>
  <p>场均伤害 ${fmt(r[15])}　治疗 ${fmt(r[16])}　护盾 ${fmt(r[17])}　守护 ${fmt(r[18])}　专属技 ${(+r[21]).toFixed(2)} 次</p></div></details>`
 }).join('')
}
$('sort').onchange=draw;
choose('filters',['全部','偏强','偏弱','±5% 内'],i=>{filter=i;draw()});
</script></html>"""
(root/'gallery.html').write_text(doc.replace('__SLIDES__',json.dumps(slides,ensure_ascii=False))
    .replace('__CSV__',json.dumps(rows,ensure_ascii=False)),encoding='utf8')
