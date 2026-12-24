# 汐见町 · 音频（v2 · 已接入游戏）

日系清新 钢琴 / 吉他方向的原创配乐 + 环境音 + 事件音 + 界面音。全部由 `tools/` 下脚本**纯合成渲染**（numpy 加法钢琴（含柔和伴奏音色 piano_soft）、Karplus-Strong 拨弦、弦乐垫、钟琴/八音盒、篠笛、太鼓等），无外部采样、无版权问题，可随工程一起复现。

- 试听页：`audio/index.html`（浏览器直接打开，按类分组，BGM/环境床默认循环）
- 接入清单：`audio/manifest.json`（cue 名 → 文件、用途、时长）
- 状态：**已接入**（2026-12-24 11:52）。`build/game/audio.js` 独立模块内联进 `Shiomi_V1.html`，`build_game.py` 把 `bgm/amb/sfx/ui` 拷贝到产物同级 `audio/`；`bridge.js` 旧合成音保持删除状态。验收脚本 `review/audio_check.py`。

## 一、交付内容（58 个文件，约 23 MB）

### 1. BGM 场景曲（14 首，无缝循环）

全部围绕一条 8 小节「汐见町主题」动机（D 大调，A/B 两段）做不同编配与变奏；只有坏结局和雨天改了小调和声。

| cue | 曲名 | 用在哪 | 编配要点 | 时长 |
| --- | --- | --- | --- | --- |
| `title` | 夏の始まり | 标题 / 开场·主菜单 | 84 BPM，钢琴引子 → 尼龙吉他 + 主题 → 收束 | 91s |
| `street` | 午后的站前通 | 主街·午后 / 第一幕日常 | 104 BPM，尼龙分解 + 钢弦轻扫 + 沙锤 | 74s |
| `cafe` | 靠窗的位置 | 咖啡店 | 76 BPM，钢琴 + 尼龙吉他 + 轻刷 | 76s |
| `cake` | 草莓要掉下来了 | 甜品店 | 108 BPM，断奏钢琴 + 钟琴高八度 + 拍子木 | 71s |
| `night` | 初遇的夜晚 | 夜·初遇当晚 | 70 BPM，稀疏钢琴 + 低音铺底 | 82s |
| `books` | 纸页与旧时光 | 旧书店 | 74 BPM，钢琴独白 + 很轻弦乐 | 78s |
| `cinema` | 黑暗里等字幕 | 电影院 | 66 BPM，低音钢琴 + 暗色铺底 | 73s |
| `rain` | 雨变小了 | 雨天餐厅 | 78 BPM，主题改小调和声（Bm7–A7–Bm7–G），中段转亮 | 74s |
| `aqua` | 小伞一样的水母 | 水族馆 | 68 BPM，流动钢琴分解 + 玻璃钟琴 | 85s |
| `sea` | 风好大呀 | 防波堤·海 | 86 BPM，钢弦 + 尼龙双吉他 + 饱满弦乐 | 78s |
| `fest` | 再靠过来一点 | 夏日祭 | 126 BPM，篠笛 + 筝 16 分拨弦 + 太鼓 + 沙锤 + 拍子木 | 61s |
| `ending_good` | 第二个夏天·第三十一张 | 好结局 | 88 BPM，全乐队，末 16 小节升全音到 E 大调 | 98s |
| `ending_bad` | 第三十一页空白 | 坏结局（孤独终老） | 62 BPM，八音盒 + 低音钢琴，B 小调，未解决收尾 | 77s |
| `album` | 翻回相册 | 相册 / 回忆 | 92 BPM，八音盒主题 + 钢琴分解 | 52s |

### 2. 环境音床（14 条，无缝循环，8–15s）

室外 8 条：`sea`（海浪）、`rain_out`（室外雨）、`rain_in`（室内窗雨）、`cicada`（蝉鸣）、`street`（街道空气+稀疏风铃）、`night`（虫鸣）、`aqua`（水泵+气泡）、`fest`（人群+拍子木+远太鼓）。

店内 6 条（覆盖 25 家店按类型复用）：`shop_cafe`、`shop_sweet`、`shop_books`、`shop_goods`、`shop_diner`、`station`。

### 3. 事件音 SFX（19 个）

重制现有 7 个：`shutter` 快门、`chime` 风铃门铃、`cup` 杯碟、`bubble` 水泡、`heartbeat` 心跳、`firework` 烟花、`page` 翻页。

新增 12 个：`door_hinge`（2 秒门轴）、`step_wood` / `step_stone` / `step_sand`（三种地面脚步）、`cam_wind`（过片上弦）、`cam_focus`（对焦）、`rewind`（翻回相册/重拍）、`gift_paper`（送礼）、`ferris_start`（摩天轮启动）、`train`（列车经过）、`vending`（自动贩卖机）、`register`（收银）。

### 4. 界面音 UI（11 个）

`ui_click`、`ui_hover`、`ui_select`、`ui_phone_open`、`ui_phone_close`、`ui_app_switch`、`ui_message`（澪的消息）、`ui_heart`（心形点亮）、`ui_save`、`ui_transition`（幕间转场）、`ui_type`（逐字打字，可选）。

## 二、规格

- 格式：MP3 44.1 kHz（libsndfile LAME 编码），BGM 约 110–145 kbps 立体声，SFX/UI 单声道或立体声。
- 响度：BGM 统一归一到 −19 dBFS RMS（好结局/夏日祭 −18.5，夜/书店/电影院/坏结局 −20.5 稍轻）；环境床 −24 ～ −33；SFX 峰值 0.42–0.88；UI 峰值 0.16–0.5。最终音量由 `audio.js` 分轨增益控制。
- 循环：BGM 按整小节渲染，尾部混响余音折回曲首，首尾无静音缝；环境床生成时做了 2–2.5s 首尾交叉淡化，可直接 `loop=true`。
- 体积：`Shiomi_V1.html` 已 60 MB，**建议音频外置到产物同级 `audio/` 目录**（`play/V1_<日期>/audio/...`），由 `build_game.py` 拷贝，不内联；如需单文件版可后续转低码率或打包 base64。

## 三、接入方案（确认后执行）

1. 新建 `build/game/audio.js`（独立文件，由 `build_game.py` 内联进 `Shiomi_V1.html`），对外暴露：
   - `AUDIO.bgm(cue, {fade})`：切歌带交叉淡入淡出
   - `AUDIO.amb([...])`：可叠多条环境床（如 `['sea','cicada']`），自动循环与淡入淡出
   - `AUDIO.sfx(name)` / `AUDIO.ui(name)`：单次触发，可重叠
   - `AUDIO.setEnabled(bool)` / 分轨音量；沿用右上角「声音 · 开/关」，`localStorage` 记忆
2. 移除 `bridge.js` 现有合成音频整段（`snd*`、`SND_ROOM`、`sfx` 等）与 `game.js` 里的旧 `sfx(...)` 调用，保留调用点改为 `AUDIO.sfx('shutter')` 等，一一对应。
3. 场景 ↔ 音频映射初稿：

| 场景 room | BGM | 环境床 |
| --- | --- | --- |
| street（午后） | `street` | `street` + `cicada` |
| street（黄昏） | `street` | `street`（低音量） |
| street（雨） | `rain` | `rain_out` |
| street（夜） | `night` / `title` | `night` |
| street（祭典） | `fest` | `fest` |
| cafe | `cafe` | `shop_cafe` |
| cake | `cake` | `shop_sweet` |
| books | `books` | `shop_books` |
| cinema | `cinema` | `shop_books`（极低） |
| rain（雨天餐厅） | `rain` | `shop_diner` + `rain_in` |
| aqua | `aqua` | `aqua` |
| sea | `sea` | `sea` |
| fest | `fest` | `fest` |
| 结局·好 | `ending_good` | `sea`（轻） |
| 结局·坏 | `ending_bad` | `rain_in`（轻） |
| 标题/开场 | `title` | `sea` / `cicada` |
| 相册 | `album` | — |

4. 事件音触发：拍照入册 `shutter`；推门 `chime` + `door_hinge`；端杯 `cup`；水族馆 `bubble`；好感上升 `ui_heart` + `heartbeat`；烟花 `firework`；翻页/相册 `page`；收消息 `ui_message`；换幕 `ui_transition`；翻回相册/重拍 `rewind`；送礼 `gift_paper`；摩天轮 `ferris_start`；列车 `train`；漫游脚步按地面取 `step_*`；手机开合 `ui_phone_open/close`；选项 `ui_select`。

## 四、重渲染与修改

```powershell
cd audio/tools
py -3.10 bgm.py            # 全部 BGM（单首：py -3.10 bgm.py cafe）
py -3.10 amb.py            # 环境床
py -3.10 sfx.py            # SFX + UI
py -3.10 build_index.py    # 重建 index.html 与 manifest.json
```

- `synthlib.py`：音色与混音（`piano / piano_mellow（柔和钢琴，piano_soft 与旧名 epiano 都指向它） / guitar / bass / strings / glock / flute / taiko / shaker / rim / Mix / 混响 IR`）
- `compose.py`：和弦、主题（`THEME_A / THEME_B`）、进行（`P_A / P_B / P_AM`）、编曲分层（`lead / arp / comp / bassline / pad / sparkle`）
- `bgm.py / amb.py / sfx.py`：逐曲/逐条定义。改旋律只动 `compose.py` 的主题表，各曲自动跟着变。

## 五、待确认 / 已知限制

- 人声：未做（纯器乐）。如需澪的语气词或旁白另议。
- 风格细化：目前是「温暖钢琴 + 木吉他」的通用日系清新；若想更偏某一路（如更轻快的 ACG 流行、或更安静的 lofi），可在 `compose.py` 主题与 `bgm.py` 编配上继续调。
- 合成音色天花板：钢琴/吉他均为一维物理近似，独奏段不如真实采样细腻；作为游戏 BGM 与事件音已可用，若后续要求录音级品质可替换为采样库（命名与 cue 不变）。

## 附：`_ab/compare.html`
同一段主题的旧亮钢琴（A）与新柔和钢琴（B）对比，用于确认音色方向。
