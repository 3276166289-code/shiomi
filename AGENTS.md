# Blender 人物项目

从 [town-blender](skills/town-blender/SKILL.md) 开始。仅整理文档或技能时无需启动 Blender。

- `build/town/`：小镇总图建模源（`template_v2.html`、`build.py`、`three.min.js`、`shops_v7.js`、`ferris_v8.js`、`floors_v9.js`、`rooms_v4/` 25 处室内页、`geometry/` 投影核查图）；`python build.py` → `play/V1_<当天日期>/`
- `build/arc/`：单栋建筑独立资产（目前只有 `rail.blend`）
- `build/game/`：可玩版源（`game.js`、`story_v05.js`、`bridge.js`、`world.js`、`interior.js`、`minigames.js`、`companion.js`、`audio.js`、`design.css`、`game_base.css`、`outfits.py`、`mio.gz`、`c2.gz`、`c3.gz`、`motion.json`）；`python build_game.py` → `play/V1_<当天日期>/Shiomi_V1.html`（每局重建 `build/game/profile/` 可删）
- `cha/dress/`：服装原始照片；`cha/character/`：人物成品 c1..c3（只读）
- `play/V1_<当天日期>/`：产物，按天一个目录、同日只留最新（旧日期已清）。`Shiomi_V1.html` 自包含 + 外置 `audio/`；`town_3d.html` 需同目录 `three.min.js` 与 `rooms_v4/`
- `story/`：现行剧情 `main_v05.json`/`main_v05.md`（257 节点、三档结局），由 `build_v05.py` 生成（依赖 `tighten_v05.py`、`tighten_extra_v05.py`、`travel_routes_v05.json`，以及作为改写底稿的 `street_01_v03.json`、`ending_test_v04.json`）；旧版 `street_01_v01/v02/v03.md`、`ending_test_v03`、`gameplay_v03/v04` 已删
- `review/`：验收（`py -3.10 check23.py world walk sys play probe`（子脚本 `world23/walk23/sys23/probe23/play23.py`，公共 CDP helper `cdp_v05.py`）、`check_v9.py`、`check_routes.py`、`check_wh3.py`、`audio_check.py`、`ui_shots.py`、`shot_*.py`、`test_p2..p6*.py`、`node inspect.cjs play/V*/town_3d.html`）、`dec25/` 本轮验收截图与报告、`game_*.png`；一次性 diag/tune 脚本与旧日期截图已清
- `skills/`：仓库技能；`upstream/` 原始仓库只读；`docs/对话/` 历史会话摘录；`对话/` 更早会话摘录；`.workbuddy/` 工作记忆
