# Mythborne V5 · 维护与复验

5.1 的结契、斗痕、五行接力、战力和阵容实测见 [战斗说明](v51-combat.md)。全阵战力按实际阵位计算，调整前后排可能改变数值。录制前应使用当前引擎重新生成演武脚本。

V5 继续使用浏览器本地三槽、WebGL 2 和 Web Audio。游戏入口见 [README](../README.md)，实机结果与覆盖边界见 [验收报告](../VERIFICATION_REPORT.md)。V4 及更早版本的应劫流程、旧版演示阵容和发行方式留作历史记录。

## 神将、证道与迁移

[九霄 · 万象归一](Mythborne-V5-Endgame.json) 是专门生成的体验档。打开设置的存档管理，导入空白槽。默认在无尽第二十重，具备全神将、全灵宝和三套预设。23 位已经证道，沙悟净、太上老君、云霄仙子保留初相，便于依次体验 1、4、9 枚鸿蒙道源的三档仪式。原始道源余额为 99。使用独立浏览器配置复验。

- [品阶与名号](../src/data/apotheosis.ts) 决定各将的唯一证道目标。出生稀有度继续控制寻仙。神品需 30 级，太初需 45 级，天曜通常需 40 级，孙悟空、哪吒、杨戬需 50 级。切换形态或取消确认时解除待扣费状态。[证道事务](../src/engine/trials.ts) 在写入失败时回滚。旧关卡仅供历史演出工具使用。
- [道源与保存](../src/engine/saveManager.ts) 按包判定额外奖励，神将三档依次为 1%、4%、10%，免费卷同样适用。灵宝箱不产道源。首通 4-3、5-3 分别获得 1、2 枚。无尽每三重首通获得 1 枚。老档由去重后的首通记录补发，保留既有证道、培养、阵容及空位。
- 设置支持导入预览、导出、切换、覆盖及重置。最近一次替换前副本与旧版本迁移前原文分别保存。战斗中仅导出本场之前的进度。导出文件独立保管，浏览器站点数据被清除后，游戏内副本也会消失。

## 美术与演出

[美术与分镜](v5-art.md) 列出画境和兵器。编号按 [图集](../public/assets/cards_atlas.json) 帧序，01–26 初相、27–52 证道、53–57 首领、58–63 敌将。05 后羿的满弓与落日、59 赤焰妖将的熔甲炎刀、63 混沌魔灵的紫晶玄后沿用原 ID。改图需同步检查遮罩、[局部动作](../src/render/portraitRig.ts)、[特写](../src/ui/battlePresentation.ts) 与实战握点。已画在手中的兵器由原画引光，避免重复叠图。极小头像与减少动态设置使用静态路径。

请保留混合版本的本地演示资料。画册、实录、上游参考和玩家个人存档不进入生产目录。美术管线有写回路径，复核建议使用隔离重建。许可见 [THIRD_PARTY_LICENSES](../THIRD_PARTY_LICENSES.md)。

## 复验入口

运行 Node 24、锁定依赖及本机 Python、Chrome 和 Playwright 环境。下方命令使用新的输出目录。图集重建另需 Pillow、NumPy 和生产输入。

```powershell
npm test
npm run build
$stamp = Get-Date -Format yyyyMMdd-HHmmss
python -X utf8 scripts/qa_v3_art_assets.py --rebuild --out "output/v5/art-$stamp"
python -X utf8 scripts/qa_v5.py --web dist --out "output/v5/ui-$stamp" --sizes 320x568 390x844 667x375 844x390 1280x720 1366x768 1920x1080
python -X utf8 scripts/qa_v4_audio.py dist
python -X utf8 scripts/package_offline.py dist "output/v5/edition-$stamp"
python -X utf8 scripts/qa_v3_offline.py "output/v5/edition-$stamp" --browser chrome
```

实录工具使用本机 Python 视频环境。以同一试演档和种子 3201 独立录制两场，分别检查解码时间、音轨、动作顺序、末击和结算。原录保存在本机 `output/v3/films` 下。启动 `scripts/v5_showcase.js` 会重建公开体验档，若只需模拟则先设置 `FLOOR=20`。

```powershell
$env:MYTHBORNE_REALMS = "take-$stamp"
$env:MYTHBORNE_ENSEMBLES = "endgame"
node_modules/.bin/vite-node.cmd scripts/v3_film_realms.js
python -X utf8 scripts/v3_film.py --web dist --cast "take-$stamp-endgame" --name "wide-$stamp" --warm 4 --prime --probe --fps 60 --codec mp4
python -X utf8 scripts/v3_film.py --web dist --cast "take-$stamp-endgame" --name "tall-$stamp" --warm 4 --prime --probe --fps 60 --codec mp4 --portrait
```

Pages 工作流跟随 main，跳过纯文档改动。发布时核对远端 main、工作流的 headSha、部署结果、线上 JS/CSS 和实际导入后游玩链路。
