# 封神录 · 第二阶段精修与复验

[离线图文报告](../Mythborne-V7.0-Phase-II.html) 在浏览器本地打开。上轮[性能和估值报告](../Mythborne-V7.0-Performance.html)保留为历史对照。新报告与试玩包分开存放。线上版本由 main 的 Pages 工作流部署。

## 继续开发前

- 单卡以 `92a9496` 为准。恢复原有技能估值，计算仍接收实际属性、成长和形态。不得用本次实战排名覆盖单卡。第一阶段的灵宝和秘卷校准仍生效。站位、群体受益人数、成丹条件、同列保护和群体增益在全阵层计算。
- 维持 32 将、24 灵宝、18 秘卷。提升罗睺、鲲鹏、悟空、通天、刑天、盘古、东皇和西方二圣的招式或机制，替身草人诀改为 1 灵力。双方同用一套结算。第 31 轮起的雷劫和每人三次复活限制保留，没有恢复回合判负。调整出招后，两组长局测试改用种子 `277582062` 与 `646989846`，仍要求实际决出胜负。
- 定向门槛为罗睺 750、鸿钧 1,260。新进度在 1,260 停止，读档和再开卷都保留原先最多 1,500 点。旧档两者均到期且都未收录时分两卷给。双祖仍各花 15 道源证道。
- 首页「全阵战力」卷底展开「天机阵谱」。出征的「布阵 → 推荐阵容 → 巅峰与经典」可以套用。四套原阵、战绩和打法位于 `src/data/fieldNotes.ts`。原阵和替补分别展示，历史 V6.1 六套仍有版本标记。改规则后须重新测量再更新战绩。
- 首屏先备设置底图、脚本与高开销特效，后台分段解码。出征页提升战斗加载优先级。故障时保持原页可重试。雷暴暴击字面保留原有十个颜色位置，分层绘制。演出缩短收招，弹出数字仍有独立阅读时间。

## 复现实战

在仓库根目录使用现有锁定依赖和包含 `92a9496`、`faed56f` 的 Git 历史。脚本用 esbuild 在内存中装载正式 TypeScript 引擎和历史版本，使用正式战斗、战术出牌、奖励及招募入口。工作线程默认最多 8 个，可用环境变量 `MYTH_WORKERS` 下调。结果写入 `output/phase2`，拒绝覆盖。以下为在没有同名实验记录的独立工作副本中的顺序，现有原始记录应保留。

```powershell
node scripts/v7_sim/phase2.mjs audit final
node scripts/v7_sim/phase2.mjs rotations holdout 12
node scripts/v7_sim/phase2.mjs pilot pilot2 holdout
node scripts/v7_sim/phase2.mjs advisor advisor
node scripts/v7_sim/phase2.mjs rating rating 10
node scripts/v7_sim/phase2.mjs reference reference rating
node scripts/v7_sim/phase2.mjs isolate isolated holdout
node scripts/v7_sim/phase2.mjs isolate isolated2 rating
node scripts/v7_sim/phase2.mjs search tour
node scripts/v7_sim/phase2.mjs summit summit
node scripts/v7_sim/phase2.mjs verify confirm
node scripts/v7_sim/phase2.mjs odds odds
node scripts/v7_sim/phase2.mjs random battleRng
```

- `audit` 比较完整单卡估值对象，包含 32 将 × 50 级 × 2 形态。部分早期证道组合仅用于覆盖边界。对照版本由 Git 读取，没有在游戏内写入固定分数。
- `rotations` 在 25 级初相与 50 级证道各用 12 组随机阵容，按将、宝、卷分别抽取一个位置，其他位置不动。在前版用额外种子定位相近难度，取四档各两局。每版各 12,096 局。候选已在队中时不会重复入选。同组差为新版候选胜率减去含自己的组均值，再跨组平均。探索阶段的 `fit1` 使用早期方案和另一组种子，给推荐算法提供正向参考，不能从终版代码还原当时全部结果。
- `pilot` 仅替换自动出牌模块。出牌算法只用当下可见状态进行有限搜索。荐阵实验分别生成两版首选方案，再在同一新引擎运行。8 组收藏、5 个关卡、每关 10 个种子。两种推荐模式重复使用题目。不能把它们合并为 800 个独立关卡。
- `rating` 取另一批 10 组阵容，10,080 局，固定新引擎结果。每对胜场不同的候选只比较战力排序是否命中，战力相同记半分。配对共享对局和队友。恢复单卡能满足设计目标，预测仍有误差。
- `isolate` 在内存中逐项换回上版对应源码，保留其他角色和自动出牌改动。比较两组轮换中的同一项，校验每场新版结果与原始记录一致。匹配锚点失效时会报错。此时应检查两版规则差异后再复验。镜像敌将也会受到影响。
- `search` 以 20 位神将、10 件灵宝和 12 张秘卷为主要搜索池。三代合计 5,352 局。最终候选和对照参加 181 至 260 重抽测，部分对照可重复。再用 261 至 410 重的 150 个关卡对照首选和单卡替换。按两段胜场选出四阵。最后从游戏推荐结果提取阵容，核对 6 个站位、4 件灵宝和 4 张秘卷，另取每阵 240 局复查。按层独立开战，不能据此推断能连续通关到 410 重。
- `odds` 每档 30 万次空册首抽、每档灵卷 2 万次道源判定，新旧各 1 万次双祖集齐周期。首通购买预算假设所有灵玉都用来买洪荒圣卷，不模拟新号关卡通过率。战斗随机性实验在受控对手下分别验证抽牌、暴击、招式触发、闪避和随机目标。

## 复现浏览器验收

使用本机 Chrome 与已有 Python Playwright 环境。测试都开隔离配置，只导入空槽。第一阶段网页基线位于 `output/refine/opt2`，主包为 `index-DSr3sFDa.js`。首访基线记录是 `output/playwright/phase2/before`，演出基线图为同目录下的 `old`。通过下面的实战参数，把网页路径换成基线并把标签 `done/s3/n3` 分别换为 `before/s0/n0` 可复测旧版。诊断文件 `phase2-ship-touch.json` 是修正雷暴字面前的中间构建，仅用于解释长帧。

```powershell
npm run build -- --outDir output/phase2/web-release
npm test *> output/phase2/test-release.log
python scripts/package_offline.py output/phase2/web-release output/phase2/offline-release
python scripts/qa_v3_offline.py output/phase2/offline-release
python scripts/v7_perf.py 'output/phase2/web-release,phase2-done,touch' 'output/phase2/web-release,phase2-done,desk' 'output/phase2/web-release,phase2-s3,touch-stress' 'output/phase2/web-release,phase2-s3,desk-stress' 'output/phase2/web-release,phase2-n3,desk-normal-stress'
python scripts/v7_first_visit.py output/phase2/web-release checked 5
python scripts/v7_phase2_scenes.py output/phase2/web-release shots
python scripts/v7_courts.py output/phase2/web-release output/playwright/phase2/menus --sizes 1440x810,390x844,844x390
python scripts/v7_speed.py output/phase2/web-release --run phase2-checked *> output/phase2/speed-release.log
python scripts/v7_recovery.py output/phase2/web-release *> output/phase2/retry-release.log
python scripts/v7_pixels.py output/refine/opt2 output/phase2/web-release phase2-checked
python scripts/v7_phase2_report.py
```

报告生成器读取本机的原始记录、截图、许可与字体。刷新数据后要复核文字结论和表格是否一致。冷启动每版本每视口开五次新浏览器，其中三次首页静置、两次立即打开设置。前者取首页出现后 2.2 秒最慢帧中位数，后者计入自动化定位、等待按钮稳定及输入派发。独立列出的界面时间从实际收到点击起算。触控节流仅用于首访。战斗回放不做 CPU 节流。网络走本机，未验证实体手机、Safari、互联网弱网或长时间发热后的表现。

