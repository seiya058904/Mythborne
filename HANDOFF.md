# Mythborne V7.5.0 · 封神录

[V7.5.0 深层性能优化与发布复核](docs/v750.md) · [逐次样本](docs/v750-samples.csv)。针对 V7.4.1 遗留的连续绝技 80–90 ms MajorGC/Blink 回收停顿、战斗样式/整页布局风暴及热循环分配完成根因治理：1× 六连绝技横/竖屏模拟触控 `>50ms` 帧中位数均降至 0、超预算耗时降 33%–38%、独立 CDP 追踪 `MajorGC` 峰值降 66%–70%（`CppGC` 回调降 72%–76%）；1× 横屏整局 `>33.4ms` 降 43%、`>50ms` 降 50%、战斗内最慢帧降 31%（37.4 ms），`#document` 整页重排峰值由 100.84 ms 降至 0.58 ms；全量 32 神将 103 组技能与特效像素零偏差。本地离线交付包位于 `output/v750/Mythborne-7.5.0-offline.zip`（SHA-256 `23dda171e3bf2e3f1cf3e22602167d0a7d2581830e468efb5f46a50705cf6657`），已通过断网隔离浏览器解压实玩验真。

## V7.4.1 性能与发布复核

[本次性能与发布复核](docs/v741.md) · [逐次样本](docs/v741-samples.csv)。主要收益在首次出征、紧凑图鉴、快速拖牌及窄屏读数。横屏整局未达到目标，连续绝技仍有浏览器回收停顿。保留独立的加载、GPU、冷暖资源与控制实验，详见报告。

本机正式构建在 `output/playwright/v741/ship`，验收数据在 `output/playwright/v741`，个人离线交付目录为 `output/v741`。根目录 `dist` 和 `output/playwright/kinetic-close/web` 分别保留了旧正式版和已发布修订，均用于本次对照。复测时请使用独立浏览器数据和空白存档槽。

## V7.4.0 性能修订

[战斗、出征与恢复复测](docs/kinetic.md) 以 V7.4.0 为对照，含配对结果、未解决的长帧和两项新增回归检查。原有版本记录和离线包仍按各自版本查阅。

## V7.4.0 正式版

[版本记录](docs/v740.md) · [32 将正式战力与独立实测](docs/final-combat.txt) · [规则复核](docs/final-rules.txt) · [浏览器验收](docs/final-ui.txt)。正式战力读取 src/engine/peakPowerCalibration.ts。天道共用一个层数，规则见 [天道实测](docs/dao.md)。旧研究数据只供复核。个人离线包及验收产物保存在本机 output/v740。以下为历史记录。

## V7.3.0 稳定性与本机交付

[稳定性审计](docs/stability.md) 记录对照条件、实测结果及回收清单。当前本机网页在 `dist`，离线包和回读副本在 `output/stable/delivery`。下文历史目录仅指当时的状态。旧报告的部分本机链接已失效，可先查 `output/verified-history.zip` 的索引和压缩记录。原画、音源、研究输入与独立 Git 工作树仍在原位置。

后续对照可用同一份 `dist` 运行多组检查。战斗及加载脚本支持 `--gzip`，汇总脚本兼容原始和压缩数据。批量画面检查优先用 `flagship_art.py --no-shots`、`flagship_readout.py --shots 0`，再针对问题帧截图。校验发布目录用 `python scripts/package_offline.py dist`，仅在交付时指定新输出目录生成完整离线包。保留手工画廊和跨版本引用，不按目录年份批量清理。

## 历史阶段 · V7.3.0 性能与视听修订

[精修总报告](docs/flagship.md) 和 [逐次数据](docs/flagship/trials.csv) 对照正式基线 `037f116` 与上线程序 `7053f68`。版本号与下方正式战力定稿不变。连续绝技与出征等待有改善，4 倍 CPU 降速模拟横屏的自动整局仍有长帧回退，尚无实体手机结果。

## 正式战力定稿 · V7.3.0

[正式战力与验收](docs/official-power.md) 为当时版本。唯一正式满级证道数据在 src/engine/peakPowerCalibration.ts，成长和阵容共用。output/four 仅用于复核。以下旧榜与实验结论均为历史记录。

## 历史阶段 · 双祖与 32 将定向强化

[最终报告](docs/crown32.md)对应当时规则与九套阵谱。满级证道单将战力统一读取 `src/engine/peakPowerCalibration.ts`，鸿钧 99,000、罗睺 96,000，其余 30 人回到原始设计榜。整阵估算独立保留。研究产物在 `output/crown32`，本地验证包在其 `acceptance` 子目录。以下为历史版本。

## 32 将实战调整（本地，未部署）

[校准与验收](docs/balance32.md)记录本轮战斗规则、历史固定榜与图鉴显示的区别、同场复验及高层阵谱损失。当前本地验证包在 `output/scale32/acceptance`。下方旧报告的战斗记录及规则描述按各自版本理解。

## 实战战力校准（本地）

[运行手册](docs/power-study.md)与[评估报告](docs/power-calibration.md)记录神将同尺度席位标定、旧全阵显示映射、阵谱邻域校准和完整巅峰榜。全阵明细按各项单独移除或关停计算。战斗规则与存档格式沿用下方定稿。本机网页产物在 `output/power-seat-final-web`。保留报告引用的模拟缓存和旧版回放。

## 2026-12-27 通天剑印独立化（本地，后续更新）

[剑印复验](docs/sword.md)与[配对数据](docs/sword.csv)更新下方三清结论。三清同道只加属性，通天自行布印、引爆削怒。阵谱改用三清前排。网页构建为 output/sword/web，未部署。保留 output/sword/before 及两轮研究原始数据用于对照。

## 2026-12-27 终局雷劫、三清与成长专项（本地）

见[总报告](docs/judgment.md)、[逐将数据](docs/judgment/heroes.csv)与本地 `output/judgment/report.html`。网页构建为 `output/judgment/final-web`。未部署、未更新离线包。雷劫改为双方轮末清盾与永久雷亡，39 轮满额，50 轮兜底。三清联动引爆剑印削怒并续盾。阵谱沿用相同的 270 场公共赛程，双祖三清改为罗睺、通天、老君在前，鸿钧、元始、女娲在后。移除旧 374 重例外。布阵页按原价分开确认上阵与候补修行。存档结构未变。保留 `output/v721/peakrun`，实验脚本仍引用其中的阵容、反例与种子。

## 2026-12-27 V7.2.1 六阵追加复验

见[双祖三清与东皇阵](docs/v721-peak.md)。最新本地网页为 `output/v721/peak-web`，离线包在 `output/v721/peak-delivery`。战斗规则未变。以下四阵版及其交付目录保留为对照。

## 2026-12-27 V7.2.1

本地版本基于 V7.2 工作树。见 [总报告](docs/v721.md) 和 [32 人实测](docs/v721/heroes.csv)。正式网页目录为 `output/v721/game`，离线目录为 `output/v721/delivery`。本轮的 `release` 和 `standalone` 是罗睺光环定稿前的候选。`web` 和 `offline` 是第二轮性能调整前的候选。`production` 和 `package` 是悟空定稿前的候选。保留 `output/v721/src` 作为 V7.2 源码快照，`output/v72/release` 作为浏览器对照。战力实验原始数据沿用 `output/v72`，复验入口见报告。存档格式未改变。线上版本由 main 的 Pages 工作流部署。

罗睺使用神将专属光环，首领独立。保留队友受疗、护体和八卦减伤代价。场上攻击、随轮增伤、击杀或同伴阵亡增伤分别计算。推荐阵容顺序与前后排须同步核对 `FIELD_NOTES` 及同赛程胜场。

## 2026-12-27 V7.2

本地 7.2.0 基于 `ea3c0ab`。见 [V7.2 总报告](docs/v72.md)。网页产物在 `output/v72/release`，离线包在 `output/v72/standalone`。保留 V7.1 产物与跨版本对照材料。

- 调整角色实战需要同步技能说明、预览和测试。显示战力变更需先获玩家同意。本轮仅获准调整证道老君，满养成 82,808 → 85,070。全阵估值保留原尺度，实际锁定、出牌和推荐用当前规则。
- 保留战场数字字形，像素表现用于周围的局部电弧和粒子。固定时钟的视觉检查与真实时间的帧间隔测试分开执行。
- 复测保留 `output/v72`、`output/playwright/v72`、`output/playwright/v71/v72release`、`output/playwright/refine/v72release` 及 `output/v7/speed/v72release`。

## 2026-12-27 V7.1

本地版本 7.1.0，基线为第二阶段 `ce0fc93`。以 [V7.1 总报告](docs/v71.md) 的实测、复验命令和边界为准。网页产物在 `output/v71/production`，离线包在 `output/v71/standalone`。线上版本由 main 的 Pages 工作流部署。

- 资源共用、GPU 批量提交、全屏遮挡剔除与数字跟随命中均在生产包中复测。演出测试固定步长，计时测试独立运行。极速照旧直接结清表现事件。
- 保留 `92a9496` 单卡估值。后羿与悟空调整落在实战。新阵谱和两种按收藏推荐共用战术资料。出牌预演减少候选，留出样本少赢 17/3,000 局。
- 保留 `output/v71`、`output/playwright/v71`、`output/playwright/refine/v71prod`、`output/playwright/phase2/v71prod` 和 `output/v7/speed/v71prod`，原有跨版本材料仍用于对照。

## 2026-12-27 第二阶段精修

本轮基于 `faed56f`。当前决策以本节、[第二阶段图文报告](Mythborne-V7.0-Phase-II.html)及[复验说明](docs/phase2.md)为准。线上版本由 main 的 Pages 工作流部署。

- 神将单卡使用 `92a9496` 的估值，实测 3,200 个成长与形态组合逐项一致。保留第一阶段灵宝、秘卷校准。全阵另计站位、群体增益和成丹条件。实战调整八将及替身草人诀，改进荐阵与自动出牌。雷劫与复活上限不变。双祖定向保底改为 750 与 1,260，保留旧档已得进度。
- 「全阵战力」卷底新增天机阵谱，「推荐阵容 → 巅峰与经典」共用四阵。新旧版本各 12,096 局轮换，6,009 → 6,555 胜。另测单项 2,720 对，刑天与草人未见胜率收益。全阵换将判断 76.19%，仍低于前版 79.64%。历史榜单不能替代本轮规则下实测。
- 网页 `output/phase2/web-release`，主包 `index-A-U-Tk9Z.js`。离线包 `output/phase2/offline-release/Mythborne-7.0.0-offline.zip`，SHA-256 `5c19bbdda0e17b4faa47397eaf82c3aadbcf435e1bcf2675887e8b89d786c52e`。本机离线入口 `output/phase2/offline-release/offline/index.html`。802 项测试、构建、离线通关、切速、断图重试与上下文恢复通过。
- 首屏先准备常用界面，再分批解码战斗资源。Chrome 竖屏 4 倍 CPU 节流首页最慢帧中位数 487 → 120 ms，开场 1,875 → 2,232 ms。未节流竖屏快速出征后等候 35 → 309 ms，导航开始到进场 3,399 → 3,011 ms。桌面触控模拟未覆盖实体手机和弱网。
- 报告依赖 `output/phase2`、`output/playwright/{phase2,refine}`、`output/v7/speed/phase2-checked` 和上轮 `output/refine/opt2`。包括早期对照和诊断版本。不要按目录日期清理。

## 维护入口与历史记录

- [游戏与开发入口](README.md) · [当前规则](docs/v7-primordial.md) · [验收记录](VERIFICATION_REPORT.md) · [素材许可](THIRD_PARTY_LICENSES.md)。
- 试玩使用隔离浏览器配置，演示存档只导入空槽；空阵位和空秘卷可能是玩家有意保留。美术流水线会写入源码，运行前检查上游素材与许可。
- 旧版详细交接、检查点和过时发行规则保留在 [提交 faed56f 的交接记录](https://github.com/seiya058904/Mythborne/blob/faed56f/HANDOFF.md)。旧版研究和验收文档仍在仓库中；本机 output 为跨版本引用的混合存储。
