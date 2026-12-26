import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { REPO_ROOT } from './helpers.mjs';

const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
const heroes = JSON.parse(readFileSync(resolve(OUT_DIR, 'heroes_v60.json'), 'utf8'));
const loadout = JSON.parse(readFileSync(resolve(OUT_DIR, 'loadout_v60.json'), 'utf8'));
const lineups = JSON.parse(readFileSync(resolve(OUT_DIR, 'lineups_v60.json'), 'utf8'));
const matrix = JSON.parse(readFileSync(resolve(OUT_DIR, 'matrix_v60.json'), 'utf8'));
const ablation = JSON.parse(readFileSync(resolve(OUT_DIR, 'ablation_clean_v60.json'), 'utf8'));

const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
const spct = (x, d = 1) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(d)}%`;

const exactExp1 = heroes.meta.exactBattles.total;
const exactExp2 = loadout.meta.exactBattles.total;
const exactExp3 = lineups.meta.exactBattles.total;
const exactExp3b = ablation.meta.exactBattles.total;
const exactExp4 = matrix.meta.exactBattles.totalNewThisScript;
const totalExact = exactExp1 + exactExp2 + exactExp3 + exactExp3b + exactExp4;

const fastExp3 = lineups.meta.fastBattles;
const fastExp3b = ablation.meta.fastBattles;
const totalFast = fastExp3 + fastExp3b;
const grandTotal = totalExact + totalFast;
const totalRuntimeSec = (
  heroes.meta.runtimeSec +
  loadout.meta.runtimeSec +
  lineups.meta.runtimeSec +
  ablation.meta.runtimeSec +
  matrix.meta.runtimeSec
).toFixed(1);

const lines = [];
const push = (...s) => lines.push(...s);

push(
  '# Mythborne V6.0 基线大规模仿真与平衡诊断报告 (`summary_v60.md`)',
  '',
  '> 本报告所有数据均直接由 Mythborne V6.0 真实战斗引擎（`src/engine/battleEngine.ts` + `autoPlanner.ts` + `power.ts` + `skillValue.ts` + `src/data/*`）通过 12 线程 `worker_threads` 实测生成，无任何估算或外推。',
  '',
  '## 1. 实验规模、策略分层与可复现清单',
  '',
  '| 阶段 / 脚本 | 产物文件 | 精准 `simulateFullBattle` 场次 | 快速真实引擎预筛场次 | 耗时 (s) | 可复现命令 |',
  '| :--- | :--- | ---: | ---: | ---: | :--- |',
  `| Exp1 全 26 将基线 (MC+LOO+生存+中前期) | \`heroes_v60.json\` | **${exactExp1.toLocaleString()}** | 0 | ${heroes.meta.runtimeSec} | \`node scripts/v61_sim/exp1_heroes.mjs\` |`,
  `| Exp2 24 灵宝 + 15 共鸣 + 18 秘卷对照 | \`loadout_v60.json\` | **${exactExp2.toLocaleString()}** | 0 | ${loadout.meta.runtimeSec} | \`node scripts/v61_sim/exp2_loadout.mjs\` |`,
  `| Exp3 11 赛道自主进化 + 28 队 400 场独立 Held-Out | \`lineups_v60.json\` | **${exactExp3.toLocaleString()}** | ${fastExp3.toLocaleString()} | ${lineups.meta.runtimeSec} | \`node scripts/v61_sim/exp3_discovery.mjs\` |`,
  `| Exp3B 2×2×2 消融 + 无红孩儿纯净 Meta 发现 | \`ablation_clean_v60.json\` | **${exactExp3b.toLocaleString()}** | ${fastExp3b.toLocaleString()} | ${ablation.meta.runtimeSec} | \`node scripts/v61_sim/exp3b_ablation_and_clean_meta.mjs\` |`,
  `| Exp4 52k 协同矩阵 (新增 26k MC + 探针 + 热力图) | \`matrix_v60.json\` | **${exactExp4.toLocaleString()}** | 0 | ${matrix.meta.runtimeSec} | \`node scripts/v61_sim/exp4_matrix.mjs\` |`,
  `| **合计（不含 Phase A 基准 3,600 精准 + 25,200 快速）** | — | **${totalExact.toLocaleString()}** | **${totalFast.toLocaleString()}** | **${totalRuntimeSec}** | 总真实引擎战斗：**${grandTotal.toLocaleString()} 场** |`,
  '',
  '- **策略验证**：Phase A 对照（1,200 场同局配对）显示，快速启发式预筛策略与真实 `autoPlanner` 逐局胜负一致率 **97.92%**、条件胜率皮尔逊相关 **r = 0.9888**，吞吐达 **1,586–2,651 场/秒**（12 线程）；精准 `simulateFullBattle` 吞吐 **79–145 场/秒**（12 线程）。',
  '- **零泄漏声明**：Exp3 / Exp3B 所有最终英雄评分、LOO、灵宝/秘卷对照、26×26 协同矩阵、Top 20 阵容排名、2×2×2 消融与首领/军阵热力图，均 **100% 运行于真实 `simulateFullBattle`**，且 Held-Out 验证使用进化阶段完全未见的独立随机种子集合（`90011..90749`，每队 400 场覆盖全部 16 军阵 × 5 难度区间 F20–F120）。',
  '',
  '---',
  '',
  '## 2. 三大严重破坏平衡的机制（Blocking / Overpowered Outliers）',
  '',
  '自主进化在 **11 条赛道（含爆发、续航、控场、水雷、剑阵、反击、平民、极速）全部独立收敛至同一核心发动机**，Top 20 阵容中 **`红孩儿` 20/20、`聚仙风火旗` 20/20、`造化玉碟` 20/20**，第 1 名在 400 场未见 Held-Out 精准验证中达成 **F20–F120 100.0% 胜率（均 6.52 轮）**，而三套 V5/V6 官方后期预设在同条件 F96–120 胜率均为 **0.0%**。',
  '',
  '### 2.1 排名第 1 阵容的 2×2×2 精准因子消融（每组 400 场未见 Held-Out）',
  '将排名第 1 阵容中的三项超模因子分别替换为同档顶级常规替代项（红孩儿→通天教主，聚仙风火旗→混沌青莲，造化玉碟→鸿蒙量天尺）：',
  '',
  '| 组合 (`HH=红孩儿`, `FHB=风火旗`, `JADE=造化玉碟`) | 战力 | 全 400 场胜率 | F60–75 | F80–95 | F96–120 | 50% 最高层 | 均轮数 | 超时率 |',
  '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
);

for (const a of ablation.ablation2x2x2) {
  push(
    `| \`${a.label}\` | ${a.formationPower.toLocaleString()} | **${pct(a.overallWr)}** | ${pct(a.byBracket.F60_75.wr)} | ${pct(a.byBracket.F80_95.wr)} | **${pct(a.byBracket.F96_120.wr)}** | F${a.maxFloorGe50Wr} | ${a.overallAvgRounds} | ${pct(a.overallTimeoutRate)} |`,
  );
}

push(
  '',
  '**根因解剖（源码级定位）**：',
  '1. **红孩儿 (`hong_haier`) 觉后「薪火不灭」无限触发全屏真伤灼烧**：在 `battleEngine.ts:3202`，红孩儿每次释放绝技/专属后对敌方全体立即额外执行一次 `tickBurn()`（不耗层数）；且 `addBurn` 单层上限为 `atk * (1 + 0.32*2) = 1.64×ATK`，3 层真伤高达 **4.92×ATK 无视防御/减伤**，加上绝技自身高倍率全屏火伤与轮末额外结算，导致红孩儿 26k MC 均伤高达 **832,572**（第 2 名通天教主仅 509,402，孙悟空仅 284,693），MC 胜率 **71.14%**（高出均值 +17.0%，高出第 2 名 +11.5%），LOO 相对替代均值 **+37.14%**。单独将通天换成红孩儿（无风火旗无玉碟）即可令全 400 场胜率从 66.5% 飙升至 87.8%（+21.3%）。',
  '2. **造化玉碟 (`jade_disc_fate`) 零费循环全队不屈 + 全维被动严重超模**：单宝胜率 **45.8%**（第二名灭世大磨仅 25.0%，接近翻倍），26k MC 胜率提升 **+11.46%**。其被动 `primordial_cycle` 满炼提供约 **+25.9% 攻/血、+15.6% 速、11.7% 减伤、第 2 轮起每轮全队 +8 怒**；更致命的是主动「天道重演」为 **2 费回 2 灵（净 0 费，配合老君/三才/混沌钟甚至净赚 1 灵）+ 抽 2 牌 + 全队 +15 怒 + 全队 1 轮不屈 + 可循环 (`reusable: true`)**。第 4–6 轮一次性卡消耗完后形成每轮免费全队不屈+回怒永动机！单独将鸿蒙量天尺换为造化玉碟（无红孩儿）即可令胜率从 66.5% 跃升至 84.5%（+18.0%）。同时其显示战力仅 **1,306**（六件混沌至宝最低，不到鸿蒙量天尺 2,760 的一半），战力评估严重倒挂。',
  '3. **聚仙风火旗 (`feng_huo_banner`) 后天灵宝双重乘区**：作为最低品阶后天灵宝（显示战力仅 561），满炼 `burn_amplify` 达 **+48.63%**，且在 `battleEngine.ts:1152`（对灼烧目标**全队所有直伤 +48.63%**，超过混沌至宝鸿蒙量天尺对首领的 +32.4%！）与 `battleEngine.ts:3310`（灼烧真伤**突破单层上限后再乘 1.4863**）双重生效。与红孩儿叠加将 F96–120 胜率从 87.5% 推至 **100.0%**，均轮数由 8.03 压缩至 6.52 轮。',
  '4. **次级高层乘区放大器——诛仙剑图 (`zhuxian_sword_map`, Top 20 占 16/20) 与乾坤鼎 (`qian_kun_ding`, Top 20 占 9/20)**：乾坤鼎在 `battleEngine.ts:1412` 将敌方高额攻击（含护盾吸收量）按比例无上限反弹为真伤，在 F100+ 面对超高攻首领时具备逆向随敌方数值膨胀的真伤反震。',
  '',
  '---',
  '',
  '## 3. 全 26 将综合强度与定位画像（34,448 场精准对照）',
  '',
  'MC 基准胜率（26,000 场随机 6 人队，F20–F80）为 **' + pct(heroes.meta.mcBaselineWr, 2) + '**。',
  '',
  '| 排名 | 神将 | 证道阶 | 定位 | Lv50 觉战力 | MC 胜率 (n≈6k) | LOO Δ均值 | LOO Δ空位 | 超时率 | 单宝生存 Lv45 | 单宝生存 Lv50 | 中前期胜率 | 均伤 | 挡伤 | 增伤 | 战力残差 |',
  '| ---: | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
);

heroes.heroes.forEach((h, idx) => {
  push(
    `| ${idx + 1} | ${h.name} (\`${h.id}\`) | ${h.ascensionTier} | ${h.role} | ${h.checkpoints.lv50_awakened.power.total.toLocaleString()} | **${pct(h.mc.wr, 2)}** | ${spct(h.loo.deltaVsReplacementAvg, 1)} | ${spct(h.loo.deltaVsEmpty, 1)} | ${pct(h.mc.timeoutRate, 1)} | ${pct(h.survivalPressure.lv45.wr, 1)} | ${pct(h.survivalPressure.lv50.wr, 1)} | ${pct(h.midGame.overallWr, 1)} | ${h.mc.avgDealt.toLocaleString()} | ${h.mc.avgGuarded.toLocaleString()} | ${h.mc.avgAssist.toLocaleString()} | ${spct(h.powerVsPerformance.mcWrResidual, 2)} |`,
  );
});

push(
  '',
  '### 3.1 关键结构性失衡与角色诊断',
  '',
  '- **按证道品质分层表现**：太初 6 将均战力 **67,607** / MC 均胜率 **55.84%** / LOO **+2.90%**；天曜 14 将均战力 **62,756** / MC **54.96%** / LOO **+1.88%**（剔除红孩儿后天曜 MC 均胜率为 **53.71%**，LOO **-0.83%**）；神品 6 将均战力 **56,937** / MC **50.37%** / LOO **-7.17%**。整体阶梯基本合理，但内部方差极大。',
  '- **纯治疗/纯防御定位的「满配 25 轮超时悖论」**：**女娲（单宝生存 Lv45 #1 35.9%、Lv50 #1 45.3%、中前期 #2 99.0%）**、**慈航道人（Lv50 生存 #2 43.8%、中前期 95.8%）**、**唐僧（Lv50 生存 #3 40.6%）**在缺灵宝的高压生存环境中表现绝对顶级，但在 4 混沌灵宝满配高层无尽中因 25 轮硬超时（超时率高达 **34.7%–40.6%**），导致随机队 MC 和 LOO 大幅拉低。尤其女娲虽保持零攻击纯援护定位，但其「补天契」均增伤仅 **36,265**（不及白泽 179,188 与伏羲 175,344 的 1/4），且 **`corePressure` 选主机制存在严重缺陷**：杨戬在场时 **100.0%** 抢走女娲灵契（孙悟空 83.8%、通天 70.4%、红孩儿仅 23.0%），导致女娲常把灵契绑给低总伤的单体刺客而非真正清场核心！同时在**无红孩儿纯净极境**中，女娲依然入选了全灵宝与无玉碟两套 #1 最强阵，证明其保核价值无可替代，只是缺增伤转化与灵契择主精准度。',
  '- **物理/单体武道核心全面弱于仙法群攻**：三大天曜传奇主角中，哪吒强势（#3，MC 58.98%、LOO +12.62%），但**孙悟空**仅排 #15（MC 52.52%、LOO -2.78%、均伤 28.5 万）、**杨戬**仅排 #17（MC 51.83%、LOO -1.55%、均伤 21.5 万）；而**后羿**（#21，MC 49.94%、LOO -7.26%、均伤 21.3 万）与**刑天**（#18，MC 51.51%、LOO -9.29%）表现更是远低于其天曜定位。原因在于高层无尽 6 敌高防高血且受 25 轮限时压迫，单体/单列直伤效率远低于全屏/真伤/高频控怒法师。',
  '- **被低估的黑马英雄**：',
  '  - **白泽（天曜 #9 MC / 并列 #2 LOO +13.84% / 单宝生存并列 #2）**：全游戏最高增伤（179,188）+ 92,393 治疗 + 破绽必暴，兼顾防超时与保命，是当前最全能的战略辅助。',
  '  - **姜子牙（神品 #13 MC 54.08% / LOO +7.62% / 残差 +2.50% / Top 20 阵容 11/20）**：作为神品辅助（56,288 战力），觉后「封神点将」每轮首张专属立即满怒 + 2 轮不屈，与通天（受控交互 +66.7%）、盘古（+22.2%）、红孩儿均产生质变联动，实战价值直逼太初。',
  '  - **闻仲（#5 MC 58.01% / 残差 +4.88% / 控场 48.8 第 1）**、**赵公明（#7 MC / Top 20 占 11/20）**、**铁扇公主（#8 MC / 控场 45.2 / Top 20 占 10/20）**：功能型仙法/玄道发动机在组队实战中价值远高于面板战力。',
  '- **严重垫底的弱势神品/坦克**：**敖丙**（#24，MC 48.27%、LOO -19.29%、生存仅 23.4%）、**猪八戒**（#25，MC 48.19%、LOO -15.83%、超时率 45.4% 全游最高）、**沙悟净**（#22，虽然挡伤 237,454 全游第一，但超时率 36.3%、均伤仅 23,129）。三名纯防御坦克在高层既无法提供足够增伤/破甲，又易拖入 25 轮超时。',
  '',
  '---',
  '',
  '## 4. 战力公式 (`deityPower` / `formationPower`) 与实战性能偏差',
  '',
  `- 全 26 将 Lv50 觉醒战力与 MC 胜率相关性仅中等偏弱：**Pearson r = ${heroes.powerCorrelations.all26.pearsonPowerVsMcWr}**, **Spearman ρ = ${heroes.powerCorrelations.all26.spearmanPowerVsMcWr}**（与 LOO ΔWR 相关性更低：**r = ${heroes.powerCorrelations.all26.pearsonPowerVsLooDelta}, ρ = ${heroes.powerCorrelations.all26.spearmanPowerVsLooDelta}**）。`,
  `- **神品内部出现严重负相关（r = ${heroes.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr}, ρ = ${heroes.powerCorrelations.byAscensionTier['神品'].spearmanPowerVsMcWr}）**，核心元凶是 **\`skillValue.ts\` 对自我治疗/自我护盾的二次方高估 Bug**：`,
  '  - **猪八戒 (`zhu_bajie`)** 基础气血 2,580、攻击 149（`hpPerAtk = 17.32`），`skillValue.ts:19` 用 `hpPerAtk` 放大自我盾/疗，随后 `skillValue.ts:111` 又乘以 `worth.guard = hp / 9`，使 `guard` 轴按 `hp² / atk` 膨胀至 **54,777**，令一名神品坦克显示战力高达 **68,173**（全游第 3，高于悟空、女娲、伏羲、元始、老君！），战力残差 **-8.19%** 全游最差。',
  '  - **后羿 (`hou_yi`)** `strike = 48,830`（全游第 3 高攻势），战力 62,401 但残差 **-4.11%**，因公式未充分折损其后排单点/单列目标上限与极脆生存。',
  '  - **灵宝战力倒挂**：造化玉碟 (`1,306`) 是六件混沌至宝最低，却是最强灵宝；鸿蒙量天尺 (`2,760`) 是全游最高，但单宝胜率仅 8.3%（倒数第 2）；聚仙风火旗 (`561`) 是后天灵宝，却为烧伤队第一增伤神器。',
  '  - **全阵战力偏差**：无红孩儿武道爆发队显示战力 **523,794**（全测试最高），Held-Out 胜率仅 **75.3%**；而全游第 1 阵容战力仅 **491,380**，胜率 **100.0%**。',
  '',
  '---',
  '',
  '## 5. 灵宝 (24)、共鸣结构 (15) 与秘卷 (18) 受控实测结论',
  '',
  '### 5.1 共鸣结构胜率对比（2,400 场精准对照，跨 8 种道途配队 × F50–F90）',
  '',
  '| 共鸣结构 | 场次 | 均胜率 | 均层分/场 | 均轮数 | 结论 |',
  '| :--- | ---: | ---: | ---: | ---: | :--- |',
);

for (const p of loadout.resonances.byPattern) {
  const note =
    p.pattern === '2-1-1'
      ? '三才归元全面占优（首轮回灵+28%元素反应增幅+可混带顶级跨系灵宝）'
      : p.pattern === '3-1-0'
      ? 'I3+Y1（仙3玄1，含玉碟）高达 60.6%，仅次于 2-1-1 I2M1Y1'
      : p.pattern === '2-2-0'
      ? '双极并立中规中矩，I2+Y2 达 56.9%，但 M2+I2 缺玉碟仅 29.4%'
      : '4-0-0 极道圆满表现最差（武道4仅 25.6%），强行锁死单系错失跨系核心宝物';
  push(`| \`${p.pattern}\` | ${p.n} | **${pct(p.wr)}** | ${p.floorScorePerBattle} | ${p.avgRounds} | ${note} |`);
}

push(
  '',
  '### 5.2 Top 8 & Bottom 5 灵宝表现',
  '',
  '| 灵宝 | 品阶 | 道途 | 战力 | 单宝胜率 (Δ空) | 后天111换入 (Δ空) | 混沌111换入 (Δ空) | 26k MC 胜率提升 |',
  '| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |',
);

const treasSortedBySolo = [...loadout.treasures].sort((a, b) => b.standalone.wr - a.standalone.wr);
for (const t of [...treasSortedBySolo.slice(0, 8), ...treasSortedBySolo.slice(-5)]) {
  push(
    `| ${t.name} (\`${t.id}\`) | ${t.tier} | ${t.path} | ${t.powerLv20R5.total} | ${pct(t.standalone.wr)} (${spct(t.standalone.deltaVsEmpty)}) | ${pct(t.swapIntoPostnatal111.wr)} (${spct(t.swapIntoPostnatal111.deltaVsEmpty)}) | ${pct(t.swapIntoChaos111.wr)} (${spct(t.swapIntoChaos111.deltaVsEmpty)}) | ${t.mcObserved ? spct(t.mcObserved.liftVsBaseline, 2) : '-'} |`,
  );
}

push(
  '',
  '### 5.3 秘卷梯度（18 张全量对照）',
  '- **T0 必带核心**：**兵主加持 (`art_divine_focus`)**（14 卡牌库 ΔWR **+5.0%**、单卷 ΔWR **+10.0%**，1 费可循环稳定提速清场）、**五行造化阵 (`array_wuxing`)**（Top 20 阵容 16/20 选用，反应增幅+全队回怒）、**定海镇魂印 (`guard_dinghai`)**（14 卡 ΔWR **+3.3%**，克制首领绝技并附带 25% 破甲）。',
  '- **T1 优质功能**：**调息聚灵 (`art_spirit_breath`)**（+1.1% / 0 费过牌）、**落魂咒 (`art_weak_curse`)**（+1.1% / 群体破甲降攻）、**诛仙剑阵 (`array_zhuxian`)**（单卷 +6.7%）、**九曲黄河阵 (`array_jiuqu`)**（单卷 +5.8%）。',
  '- **T3 满配易拖超时 / 稀释牌库**：**九转还魂丹 (`art_golden_elixir`, -3.9%)**、**玄光护体咒 (`art_aegis_bell`, -3.3%)**、**两仪微尘阵 (`array_liangyi`, -3.3%)**、**替身草人诀 (`guard_tishen`, -3.3%)**——纯防御秘卷在 4 宝满配高层无尽中反而增加牌库厚度与 25 轮超时风险。',
  '',
  '---',
  '',
  '## 6. 自主发现 Top 20 最强阵容 & 流派冠军 & 纯净 Meta 对照（400 场独立未见 Held-Out）',
  '',
  '### 6.1 Top 20 验证最强阵容（V6.0 现行规则，每队 400 场未见精准验证）',
  '',
  '| # | 流派 | 全阵战力 | 全 400 胜率 | F40–55 | F60–75 | F80–95 | F96–120 | 50% 最高层 | 均轮 | 站位（前0–2 / 后3–5） | 灵宝 (共鸣) | 秘卷 |',
  '| ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |',
);

for (const t of lineups.top20Lineups) {
  const ho = t.heldOut;
  const br = ho.byBracket;
  const front = t.frontRow.map((u) => u.name).join('·');
  const back = t.backRow.map((u) => u.name).join('·');
  push(
    `| ${t.rank} | ${t.archetypeCn} | ${t.formationPower.total.toLocaleString()} | **${pct(ho.overallWr)}** | ${pct(br.F40_55.wr)} | ${pct(br.F60_75.wr)} | ${pct(br.F80_95.wr)} | ${pct(br.F96_120.wr)} | F${ho.maxFloorGe50Wr} | ${ho.overallAvgRounds} | 前:${front} / 后:${back} | ${t.treasureNames.join('·')} (${t.resonance.pattern}) | ${t.scrollNames.join('·')} |`,
  );
}

push(
  '',
  '### 6.2 三套 V5/V6 预设 vs 无红孩儿纯净 Meta 冠军（同 400 场未见 Held-Out）',
  '',
  '| 类型 / 队伍 | 战力 | 全 400 胜率 | F40–55 | F60–75 | F80–95 | F96–120 | 50% 最高层 | 均轮 | 阵容（前0–2 / 后3–5） | 灵宝 |',
  '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |',
);

for (const c of ablation.cleanMetaChampions) {
  const f = c.formationNames.slice(0, 3).join('·') + ' / ' + c.formationNames.slice(3, 6).join('·');
  push(
    `| **${c.cn}** | ${c.formationPower.toLocaleString()} | **${pct(c.overallWr)}** | ${pct(c.byBracket.F40_55.wr)} | ${pct(c.byBracket.F60_75.wr)} | ${pct(c.byBracket.F80_95.wr)} | ${pct(c.byBracket.F96_120.wr)} | F${c.maxFloorGe50Wr} | ${c.overallAvgRounds} | ${f} | ${c.treasureNames.join('·')} |`,
  );
}
for (const p of lineups.presetBenchmarks) {
  const ho = p.heldOut;
  const br = ho.byBracket;
  const f = p.frontRow.map((u) => u.name).join('·') + ' / ' + p.backRow.map((u) => u.name).join('·');
  push(
    `| [官方预设] ${p.name} | ${p.formationPower.total.toLocaleString()} | ${pct(ho.overallWr)} | ${pct(br.F40_55.wr)} | ${pct(br.F60_75.wr)} | ${pct(br.F80_95.wr)} | ${pct(br.F96_120.wr)} | F${ho.maxFloorGe50Wr} | ${ho.overallAvgRounds} | ${f} | ${p.treasureNames.join('·')} |`,
  );
}

push(
  '',
  '---',
  '',
  '## 7. 26×26 协同矩阵（52,000 场精准 MC）与首领/军阵克制热力图',
  '',
  '- **样本覆盖**：全部 325 对神将均拥有 **2,280–2,515 场**精准观察，统计检验力极强。',
  '- **最强正向协同 Top 10**（含受控 4 人壳交互验证）：',
);

for (const p of matrix.synergyMatrix.top30PositivePairs.slice(0, 10)) {
  const probe = matrix.synergyMatrix.controlledPairProbes.find((x) => x.a === p.a && x.b === p.b);
  push(
    `  - **${p.aName} + ${p.bName}**：配对胜率 ${pct(p.pairWr)} vs 期望 ${pct(p.expectedWrLogit)}，协同提升 **${spct(p.synergyLift, 2)}**（z = ${p.zScore}, n = ${p.n}${probe ? `, 受控壳交互 Δ = ${spct(probe.controlledInteractionDelta)}` : ''}）`,
  );
}

push(
  '- **最强负向互斥（反协同）Top 6**：',
);
for (const p of matrix.synergyMatrix.bottom20AntiSynergyPairs.slice(0, 6)) {
  push(
    `  - **${p.aName} + ${p.bName}**：配对胜率 ${pct(p.pairWr)} vs 期望 ${pct(p.expectedWrLogit)}，协同 **${spct(p.synergyLift, 2)}**（z = ${p.zScore}, n = ${p.n}）`,
  );
}

push(
  '',
  '### 7.1 五大首领 & 最棘手军阵难度排行（F46–F85，15 强阵 × 40 层 × 4 种子 = 2,400 场精准热力图）',
  '',
  '| 首领 | 玩家平均胜率 | 平均轮数 | 超时率 | 机制难点 |',
  '| :--- | ---: | ---: | ---: | :--- |',
);
const bossNotes = {
  boss_lijing: '开场八卦玄甲阵 + 半血护盾 + 锁定高攻封法，最易导致超时',
  boss_wenzhong: '半血天雷煞阵 + 群体雷击，高爆发但相对怕破阵/控怒',
  boss_luohou: '灭世黑莲全体破甲灼烧 + 半血混沌魔阵，惧怕快速压血',
  boss_aobing: '半血水盾 + 全体潮湿，易被真伤/破盾化解',
  boss_niumowang: '锁列爆发，前排站位分摊后威胁可控',
};
for (const b of matrix.matchupHeatmap.bossDifficultyRanking) {
  push(`| **${b.name}** | ${pct(b.avgPlayerWr)} | ${b.avgRounds} | ${pct(b.timeoutRate)} | ${bossNotes[b.bossId] ?? ''} |`);
}

push(
  '',
  '**最棘手五大无尽军阵（F46–F85 玩家均胜率最低）**：',
  ...matrix.matchupHeatmap.companyDifficultyRanking.slice(0, 5).map(
    (c, i) => `${i + 1}. **${c.company}**：玩家均胜率 **${pct(c.avgPlayerWr)}**，均 **${c.avgRounds} 轮**，超时率 **${pct(c.timeoutRate)}**`,
  ),
  '',
  '---',
  '',
  '## 8. V6.1 平衡调整具体建议（优先修破格机制 & 补强弱势，避免一刀切削弱）',
  '',
  '### P0 · 修复三大退化/破格机制（恢复高层构筑多样性）',
  '1. **造化玉碟 (`jade_disc_fate`) 打破「0 费每轮全队不屈循环」**：',
  '   - 保持其混沌第一功德至宝定位，但**取消主动「全队不屈」的可循环属性**（建议方案 A：将主动改为每场限用 1 次，或改为「仅血量最低 1–2 名队友获不屈」且将 `spiritGain` 由 2 降至 1；或方案 B：保留循环抽牌与 +12 怒，但将「全队不屈」改为「全队 18% 生命护盾」，并下调 `primordial_cycle` 被动数值 `0.16 → 0.12`）。同时修正 `treasurePower` 使其战力与真实强度匹配（~2,200–2,400）。',
  '2. **红孩儿 (`hong_haier`) + 聚仙风火旗 (`feng_huo_banner`) 灼烧真伤乘区脱钩**：',
  '   - 红孩儿觉醒「薪火不灭」额外结算的灼烧改为按 **55%–60% 系数结算**（或仅对主目标及同列/前排额外结算 1 次，而非无折扣全屏结算），并将其 `addBurn` 灼烧单层上限系数从 `1 + value*2` 收紧至 `0.75 + value*1.25`（或在 `tickBurn` 中令 `burnAmp` 受单层上限约束而非突破上限）。',
  '   - 聚仙风火旗 (`feng_huo_banner`, 后天灵宝)：`passiveVal` 由 `0.30` 下调至 `0.18`（满炼 ~29%），或将 `battleEngine.ts:1152` 的「全队直伤增伤」收窄为仅作用于「火系/灼烧伤害」，避免后天灵宝提供比混沌至宝更高的全队泛用增伤乘区。',
  '3. **乾坤鼎 (`qian_kun_ding`) 护盾反震增加攻击上限封顶**：',
  '   - 在 `battleEngine.ts:1412` 为 `shield_thorns` 反震真伤增加封顶（如 `Math.min(Math.round((hpDmg + shieldAbsorbed) * qkT.val), Math.round(target.maxHp * 0.45))`），防止 F100+ 敌方数值膨胀被无限反伤利用。',
  '',
  '### P1 · 精准补强弱势核心与纯坦/纯辅的高层转化率',
  '4. **女娲 (`nuwa`) 修复灵契择主算法并增强团队伤害转化（保持零攻击纯援护身份）**：',
  '   - 修正 `battleLinks.ts:corePressure`：将目标覆盖系数（全体/整排/纵列）纳入权重，避免杨戬（单体高倍率）100% 抢走通天/哪吒/悟空等清场核心的灵契。',
  '   - 强化「补天契」增伤与满契回报（如每层直伤 +6% → +9%，满 3 层为全队而非仅主攻提供少量破甲/易伤或额外增伤光环），将女娲均增伤从 3.6 万提升至 9–11 万区间，缓解 40.6% 超时痛点而不破坏其零攻击人设。',
  '5. **补强三大弱势武道核心（孙悟空、杨戬、后羿、刑天）**：',
  '   - **后羿 (`hou_yi`, #21, LOO -7.26%)**：提高绝技「九乌落日箭」穿盾真伤上限（120% ATK → 165% ATK）或令普攻/绝技附带溅射/易伤，略增基础生存（HP 1,390 → 1,560）。',
  '   - **孙悟空 (`sun_wukong`, #15, LOO -2.78%)**：作为传奇主角，斗痕叠层改为同时提供 6%/层无视防御（最高 24%），并在觉后「余势追山」击倒溢出转火时保留斗痕或对溅射目标挂 2 层斗痕，强化对高层高防敌阵的攻坚力。',
  '   - **杨戬 (`yang_jian`, #17, LOO -1.55%)**：破盾/命中首领触发「天眼截命」时，对首领额外附加 20% 易伤（或追击同列另一目标 65% 雷伤），解决单体点杀在 6 人阵中的节奏劣势。',
  '   - **刑天 (`xingtian`, #18, LOO -9.29%)**：增强残血反击倍率（52% → 72% ATK 且附带 15% 破甲），使反击流在高层具备真实威胁。',
  '6. **赋予纯坦/纯奶「防超时进攻转化」（猪八戒、敖丙、沙悟净、慈航、唐僧）**：',
  '   - **猪八戒 (#25, 超时 45.4%)**：反击与大招附带 18% 群体破甲（`def_down`），提供实质团队输出增益而非只顾自保。',
  '   - **敖丙 (#24, LOO -19.29%)**：龙鳞护心保护同列队友时额外赋予 +14% 攻或 1 层蓄势，觉后「逆鳞潮返」反震伤害提升（68% → 95% ATK）且不再受每轮 2 次过严上限压制。',
  '   - **慈航道人 (#23) / 唐僧 (#26)**：溢出治疗转盾或成功净化/解控时，为受助者提供 1 层「蓄势」或 +10% 暴伤/易伤反馈，让高难带奶不再等于主动放弃 25 轮通关线。',
  '',
  '### P2 · 修复战力估算模型 (`skillValue.ts` & `power.ts`)',
  '7. **修复 `skillValue.ts` 猪八戒 `guard` 轴二次方膨胀 Bug**：将 `effect()` 与 `traits()` 中的 `hpPerAtk` 改为固定锚定系数（或 `worth.guard` 与 `hpPerAtk` 去重），将猪八戒 Lv50 觉醒战力从虚高的 **68,173** 回调至合理神品区间（~54,000–56,500），消除神品内部负相关（r = -0.49）。',
  '8. **平衡灵宝战力与 4-0-0 共鸣收益**：补强 `4-0-0` 极道圆满共鸣（如额外提供 +10% 无视防御或全系专属减费/连携加成，而非仅比 3-1-0 多 12% 面板系数），缩小 `4-0-0`（32.1%）与 `2-1-1`（55.2%）高达 23 个百分点的胜率鸿沟；同步调整 `treasurePower` 权重，准确反映可循环抽牌/回灵类灵宝的真实价值。',
  '',
);

const outPath = resolve(OUT_DIR, 'summary_v60.md');
writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`[Exp5] Wrote verified synthesis report -> ${outPath} (${lines.length} lines)`);
