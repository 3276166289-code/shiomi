# Blender 人物项目

从 [town-blender](skills/town-blender/SKILL.md) 开始。仅整理文档或技能时无需启动 Blender。

- `build/town/`：小镇总图建模源（`template_v2.html`、`build.py`、`three.min.js`、`rooms_v4/` 12 个室内、`geometry/` 投影核查图）；`python build.py` → `play/V1_<当天日期>/`
- `build/arc/`：单栋建筑独立资产（目前只有 `rail.blend`）
- `build/game/`：可玩版源（`game.js`、`bridge.js`、`world.js`、`outfits.py`、`mio.gz`、`motion.json`）；`python build_game.py` → `play/V1_<当天日期>/Shiomi_V1.html`
- `cha/dress/`：服装原始照片；`cha/character/`：人物成品 c1..c3（只读）
- `play/V1_<当天日期>/`：产物，按天一个目录、同日只留最新。`Shiomi_V1.html` 自包含；`town_3d.html` 需同目录 `three.min.js` 与 `rooms_v4/`
- `story/`：剧情 JSON/MD（`street_01_v01..v03`、`ending_test_v03`、`gameplay_v03`）
- `review/`：验收（`py -3.10 check23.py world walk sys play probe`、`node inspect.cjs play/V*/town_3d.html`、`shot_game.py`）、brief 与截图（`dec23/`、`game_*.png`）
- `skills/`：仓库技能；`archive/legacy-20261221.zip` 旧历史（按需解压核对 SHA256.json，避免覆盖）；`upstream/` 原始仓库只读；`docs/对话/` 历史会话摘录
