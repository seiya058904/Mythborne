# V7 战场血牌与状态读数

十二张像素小卡同时在场时，玩家先看谁有危险、还剩多少气血和护盾，再决定要不要开战况。大屏给气血、护盾、怒气独立的读数位置。小屏保留原数值，优先展示会阻止出招的状态。点任意单位可暂停并查看全部状态、幅度和剩余轮数。

## 对照实图

| 参考与原始图片 | 画面里能读到什么 | 对本作的取舍 |
| --- | --- | --- |
| [《天地劫》战斗机制介绍](https://wiki.biligame.com/tdj/战斗机制介绍) · [战斗图](https://patchwiki.biligame.com/images/tdj/c/c0/5q4wwhdv3zyapibgwhjvc18oyr7brip.jpg) | 每人一条短血条，左右阵营的底色不同。属性符号与状态在同一单位旁聚集，详细数字另有位置。 | 保留我方青玉、敌方朱红。用图符配短字来区分护体、破绽、补天契等。阵列中无法只靠地块判断所属，故仍逐人显示名字和气血。 |
| [《崩坏：星穹铁道》战斗界面说明](https://www.3dmgame.com/gl/3882390_2.html) · [标注实图](https://img.3dmgame.com/uploads/images/xiaz/20240705/1720181123_734165.jpg) | 顶部角落放倍速和暂停，右侧有总伤害数。我方读数放在头像边。图中敌人的白条表示韧性，攻略另说明队友的护盾叠在血条上。 | 借鉴常驻血量和单次战果分区。这里护盾是真实吸收量，采用蓝盾、正数和上半条斜纹。下半条始终能看见剩余气血。底部是手牌，无法再放一排队员头像。 |
| [《阴阳师》食梦貘秘闻副本](https://www.9game.cn/yys/4134509.html) · [战斗图](https://dl.bbs.9game.cn/attachments/forum/202002/12/193157nrmo3qxncbb3bcu3.jpg) | 防护图标与单位保持固定关系，右侧队列和底部资源各占一边。 | 桌面端把增减益收在卡框上沿，已有意图或出招计划时转到卡侧。造化与补天契都有层数，单看形状容易混淆，保留文字和层数。 |

以上图片只通过原站链接供评审。游戏继续用项目已有的像素卡、金边珐琅材质和 SVG 图符。项目内部的 [青玉界面概念](../output/v7/sources/jade-hud.png) 用来确定刻度、盾牌与状态颜色，未把整图裁切成游戏控件。

## 实机变化

- **固定文字与镜头分开计算。** 后排和首领的尺寸差异由布局直接计算。镜头运动、入场和受击仍可缩放，静止时按设备像素对齐。去掉了窄屏数字横向压扁的做法。
- **先看数值，再看变化。** 宽血牌里每格气血代表上限的十分之一，每格怒气代表二十点。气血、护盾、怒气按实际比例连续变化，刻度不参与计算。受击后有延迟消退的浅金残影，满怒扫光一次。窄血牌使用上下双轨，最窄处省去图符和细刻度。
- **目标按需查看。** 普通敌人头顶移除“前右”“后左”等位置文字。危险招式保留红色“危”，阵眼与造化仍单列。悬停或点开敌人可查完整目标。减少动态效果时关闭状态入场、扫光和血条过渡。
- **增减益分组。** 青色“增 N”和朱色“减 N”统计各类效果总数。叠层按一种计，护盾、造化单列，补天契归入有利状态并注明不可驱散。普通卡在桌面和 390 像素竖屏可同时显示各两项，优先显示眩晕、封法、救场效果和专属印记。遇到阵眼、危险预告等会缩短列表，极窄屏保留分组总数。点开详情可读全部效果与持续轮数。

## 分组版复核

- [桌面第二轮](../output/playwright/v7/hud/totals-live-r2-1920.png) · [竖屏第二轮](../output/playwright/v7/hud/totals-clean-r2-390.png) · [战况](../output/playwright/v7/hud/totals-orders-390.png)。在同一局竖屏实战中，逐个核对了 [盘古](../output/playwright/v7/hud/totals-panel-p_1_pangu.png) 的增 1、减 2 和 [孙悟空](../output/playwright/v7/hud/totals-panel-p_2_sun_wukong.png) 的增 2、减 1，头顶与详情一致。
- [敌方悬停](../output/playwright/v7/hud/totals-hover-1920.png) · [手机点敌人](../output/playwright/v7/hud/totals-enemy-390.png)。两种入口均能查到目标。
- [23 种尺寸的长数值与多状态检查](../output/playwright/v7/hud/totals-pressure.json) 未检出文字、计数与血条重叠。用模拟输入复查了 [4K](../output/playwright/v7/hud/totals-pressure-3840.png)、[390 竖屏](../output/playwright/v7/hud/totals-pressure-390.png)、[568 横屏](../output/playwright/v7/hud/totals-pressure-568.png)，以及 [借风、净衣、火引、戒印同屏](../output/playwright/v7/hud/totals-synthetic-390.png) 和 [对应详情](../output/playwright/v7/hud/totals-panel-synthetic-390.png)。模拟输入用于核对显示，技能触发另由战斗逻辑测试覆盖。

## 前一版血牌与字号对照

使用独立 Chrome 上下文，从首页把项目的演练档导入空槽，进入无尽第 20 重天，满编十二人，手动出牌。各次发牌有差异，比较时以单位与状态为准。

| 场景 | 证据与观察 |
| --- | --- |
| 1080p | [改前](../output/playwright/v7/hud/before-1920.png) · [第一稿](../output/playwright/v7/hud/draft-1920.png) · [首轮](../output/playwright/v7/hud/final-1920.png) · [二轮](../output/playwright/v7/hud/round2-1920.png)。二轮可同时看到破绽、灼烧、补天契、造化和敌方全体绝技。 |
| 4K 输出 | [改前](../output/playwright/v7/hud/before-3840.png) · [3840 × 2160](../output/playwright/v7/hud/final-3840.png) · [1920 × 1080、两倍像素密度](../output/playwright/v7/hud/native-1920-dpr2.png)。前一种布局的气血数字约 31 至 40 CSS 像素，后一种约 18 至 22 CSS 像素，两幅输出均为 3840 × 2160。 |
| 竖屏 | [原先遮住首领的意图](../output/playwright/v7/hud/before-intent-390.png) · [调整后](../output/playwright/v7/hud/final-intent-390.png) · [触屏点敌方详情](../output/playwright/v7/hud/native-390-enemy.png) · [三倍像素密度二轮](../output/playwright/v7/hud/native-390-r2.png)。悬停和触屏分开验证。 |
| 窄横屏 | [844 × 390](../output/playwright/v7/hud/round2-844.png) · [568 × 320](../output/playwright/v7/hud/round2-568.png)。后者最小气血字号约 9.6 CSS 像素，仍可点进详情读完整状态。 |

[首轮 20 种尺寸](../output/playwright/v7/hud/final-sizes.json)、[补查 22 种尺寸](../output/playwright/v7/hud/checked-other-sizes.json) 与 [第二轮 6 种尺寸](../output/playwright/v7/hud/round2-sizes.json) 记录了静止时的字级、变换倍率及重叠检查。检查了可见姓名、气血与护盾数字、双轨、状态、造化、意图、战局栏和手牌区的边界矩形，横纵相交均超过 1 CSS 像素才计入。记录的静止缩放均为 1，上述范围内未检出重叠。

另用 [常规比例 13 组](../output/playwright/v7/hud/checked-stress-sizes.json) 和 [补充比例 22 组](../output/playwright/v7/hud/checked-other-stress-sizes.json) 模拟长数值、阵眼和满怒同屏。此项只替换界面输入，便于检查不常同时出现的状态。复查重点是 [800 × 680 的侧挂血牌](../output/playwright/v7/hud/checked-other-stress-800.png) 与 [916 × 430 的造化角标](../output/playwright/v7/hud/checked-other-stress-916.png)。以上是浏览器布局与交互验证，未测实体手机帧率。
