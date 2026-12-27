# Mythborne V7.2.1 · 封神录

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
