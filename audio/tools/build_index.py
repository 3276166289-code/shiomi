"""生成试听页 audio/index.html 与接入清单 audio/manifest.json"""
import os, json, html
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))

BGM = [
    ('title', '夏の始まり', '标题 / 开场·主菜单', '84 BPM · D 大调 · 钢琴引子 → 木吉他分解 + 主题旋律'),
    ('street', '午后的站前通', '主街·午后（第一幕日常）', '104 BPM · 尼龙吉他分解 + 钢弦轻扫 + 沙锤，最「日系清新」的一首'),
    ('cafe', '靠窗的位置', '咖啡店', '76 BPM · 钢琴 + 尼龙吉他 + 轻刷，暖'),
    ('cake', '草莓要掉下来了', '甜品店', '108 BPM · 跳跃断奏钢琴 + 钟琴高八度 + 拍子木'),
    ('night', '初遇的夜晚', '夜·初遇当晚', '70 BPM · 稀疏钢琴 + 低音铺底 + 玻璃高音'),
    ('books', '纸页与旧时光', '旧书店', '74 BPM · 钢琴独白 + 很轻的弦乐，后半加入尼龙吉他'),
    ('cinema', '黑暗里等字幕', '电影院', '66 BPM · 低音钢琴 + 暗色铺底，留白多'),
    ('rain', '雨变小了', '雨天餐厅', '78 BPM · 主题做小调化和声（Bm7–A7–Bm7–G），中段转亮再回小雨'),
    ('aqua', '小伞一样的水母', '水族馆', '68 BPM · 流动钢琴分解 + 玻璃钟琴，漂浮感'),
    ('sea', '风好大呀', '防波堤·海', '86 BPM · 钢弦 + 尼龙双吉他 + 饱满弦乐，主题尾句作 coda'),
    ('fest', '再靠过来一点', '夏日祭', '126 BPM · 篠笛主奏 + 筝 16 分拨弦 + 太鼓 + 沙锤 + 拍子木'),
    ('ending_good', '第二个夏天 · 第三十一张', '好结局', '88 BPM · 全乐队；末 16 小节升全音到 E 大调'),
    ('ending_bad', '第三十一页空白', '坏结局（孤独终老）', '62 BPM · 八音盒主题 + 低音钢琴，B 小调，结束在未解决'),
    ('album', '翻回相册', '相册 / 回忆界面', '92 BPM · 八音盒 + 钢琴分解，短循环'),
]

AMB = [
    ('sea', '海浪', '室外·海边/防波堤', '涌浪周期约 6s，带泡沫嘶声'),
    ('rain_out', '室外雨', '雨天外景', '雨幕 + 屋檐低频 + 稀疏雨滴'),
    ('rain_in', '室内窗雨', '雨天餐厅/室内', '被墙滤过的闷雨声'),
    ('cicada', '午后蝉鸣', '室外·夏日午后', '4–6 kHz 带 41 Hz 起伏的蝉阵 + 微风'),
    ('street', '街道空气', '主街漫游', '轻风 + 远处人声底 + 稀疏风铃'),
    ('night', '夜晚虫鸣', '夜·漫游/初遇当晚', '低频夜气 + 成组虫鸣脉冲'),
    ('aqua', '水族馆', '水族馆', '水泵低鸣 + 水流 + 气泡'),
    ('fest', '祭典人群', '夏日祭', '人群嘈杂 + 拍子木 + 远处太鼓'),
    ('shop_cafe', '咖啡店底噪', '店内·咖啡/甜品', '空调底 + 蒸汽 + 杯碟轻碰'),
    ('shop_sweet', '甜品店底噪', '店内·甜品店', '更亮更轻的杯碟声'),
    ('shop_books', '旧书店底噪', '店内·旧书店/电影院', '近静音，偶尔翻页'),
    ('shop_goods', '杂货服装店底噪', '店内·杂货/服装', '布料窸窣 + 门铃叮咚'),
    ('shop_diner', '餐厅底噪', '店内·餐饮', '人声底 + 后厨金属轻碰'),
    ('station', '车站底噪', '车站/站台', '电流低鸣 + 发车铃'),
]

SFX = [
    ('shutter', '快门', '拍照入册 / 合影', '帘幕两声 + 弹簧余音'),
    ('chime', '风铃门铃', '推门 cafe_door / cake_start', '玻璃风铃 E6-A6-E7-B6'),
    ('cup', '杯碟', '端杯 / 放下', '瓷杯落碟 + 轻碰'),
    ('bubble', '水泡', '水族馆', '五连上浮气泡'),
    ('heartbeat', '心跳', '好感上升（心形跳动）', 'lub-dub ×2'),
    ('firework', '烟花', '夏日祭', '升空哨音 0.6s → 爆裂 → 噼啪 1.2s，带混响'),
    ('page', '翻页', '相册 / 剧情推进', '两次纸页翻动'),
    ('door_hinge', '木门推开', 'cafe_door 2 秒门轴动画', '铰链吱呀 + 1.70s 门止轻磕'),
    ('step_wood', '脚步·木地板', '室内漫游', ''),
    ('step_stone', '脚步·石板', '主街/站前通', ''),
    ('step_sand', '脚步·沙地', '防波堤/沙湾', ''),
    ('cam_wind', '过片上弦', '相机 / 折纸相机试拍前', '棘轮 6 响 + 弹簧'),
    ('cam_focus', '对焦', '取景', '马达短鸣 + 合焦音'),
    ('rewind', '翻回相册 / 重拍', '底片回溯', '倒放八音盒 + 上升气流 + 落定'),
    ('gift_paper', '送礼', '手绘兔子卡片 / 折纸相机', '纸袋窸窣 + D6-A6'),
    ('ferris_start', '摩天轮启动', '摩天轮乘坐', '电机 + 吱呀 +  ding-dong'),
    ('train', '列车经过', '车站 / 铁路', '3.6s 滚动轰鸣 + 轨缝咔嗒'),
    ('vending', '自动贩卖机', '漫游互动', '按键音 + 罐落'),
    ('register', '收银', '店内互动', '叮 + 抽屉'),
]

UI = [
    ('ui_click', '按钮点击', '全部按钮', '660→900 Hz 短音'),
    ('ui_hover', '悬停', '选项 / 卡片', '极轻 1320 Hz'),
    ('ui_select', '选项确认', '剧情选项', 'E6→A6 木琴'),
    ('ui_phone_open', '手机打开', '手机 App', '上扬气流 + 点击'),
    ('ui_phone_close', '手机关闭', '手机 App', '下滑气流 + 点击'),
    ('ui_app_switch', '切换 App', '手机内', '轻 blip'),
    ('ui_message', '澪的消息', '收到消息', 'A5→D6 叮咚'),
    ('ui_heart', '心形点亮', '好感上升', '心跳 + E6→A6'),
    ('ui_save', '存档完成', '自动存档提示', 'A6 风铃'),
    ('ui_transition', '幕间转场', '换幕 / 进入第三幕', '1.5s 上升气流 + 倒放弦垫 + 落定 D6'),
    ('ui_type', '逐字打字', '对话逐字（可选，26ms/字）', '极轻 4ms 点击'),
]


def info(rel):
    p = os.path.join(ROOT, rel)
    i = sf.info(p)
    return round(i.duration, 2), round(os.path.getsize(p) / 1024)


def dur(p):
    return round(sf.info(p).duration, 2)


def row(rel, title, sub, note, loop=False):
    d, kb = info(rel)
    v = int(os.path.getmtime(os.path.join(ROOT, rel)))
    lp = ' loop' if loop else ''
    return f'''<div class="row">
<audio controls preload="none"{lp} src="{rel}?v={v}"></audio>
<div class="meta"><div class="t">{html.escape(title)} <span class="badge">{d:.1f}s · {kb:.0f}KB</span></div>
<div class="s">{html.escape(sub)}</div>{f'<div class="n">{html.escape(note)}</div>' if note else ''}</div></div>'''


def main():
    secs = []
    secs.append(('一、BGM 场景曲（14 首 · 建议循环播放）', [row(f'bgm/bgm_{k}.mp3', t, s, n, True) for k, t, s, n in BGM]))
    secs.append(('二、环境音床（14 条 · 无缝循环，可与 BGM 叠放）', [row(f'amb/amb_{k}.mp3', t, s, n, True) for k, t, s, n in AMB]))
    secs.append(('三、事件音 SFX（19 个）', [row(f'sfx/{k}.mp3', t, s, n) for k, t, s, n in SFX]))
    secs.append(('四、界面音 UI（11 个）', [row(f'ui/{k}.mp3', t, s, n) for k, t, s, n in UI]))

    body = '\n'.join(f'<h2>{h}</h2>\n' + '\n'.join(rows) for h, rows in secs)
    page = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>汐见町 · 音频草稿试听</title>
<style>
:root{{--bg:#f7f4ee;--card:#fffdf9;--ink:#2c2a27;--sub:#7a7368;--line:#e6dfd3;--acc:#3f7f8c}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 "Microsoft YaHei","PingFang SC",system-ui,sans-serif}}
header{{padding:28px 24px 10px;max-width:980px;margin:0 auto}}
h1{{margin:0 0 6px;font-size:22px;letter-spacing:.04em}}
.lead{{color:var(--sub);font-size:13px}}
main{{max-width:980px;margin:0 auto;padding:0 24px 60px}}
h2{{font-size:15px;margin:28px 0 10px;padding-left:10px;border-left:3px solid var(--acc);letter-spacing:.03em}}
.row{{display:flex;gap:14px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin:8px 0}}
audio{{width:300px;flex:none;height:34px}}
.meta{{min-width:0}}
.t{{font-weight:600}}
.badge{{font-weight:400;color:var(--sub);font-size:12px;margin-left:6px}}
.s{{color:var(--acc);font-size:13px}}
.n{{color:var(--sub);font-size:12px}}
@media(max-width:640px){{.row{{flex-direction:column;align-items:stretch}}audio{{width:100%}}}}
</style></head><body>
<header><h1>汐见町 · 音频草稿试听 <span class="badge">v2 · 传统钢琴</span></h1>
<div class="lead">日系清新 钢琴 / 吉他 · 纯合成渲染（无采样、无版权问题；v2：电钢已全部换为传统钢琴）· 共 {len(BGM)} 首 BGM + {len(AMB)} 条环境 + {len(SFX)} 个事件音 + {len(UI)} 个界面音。先听，确认后接入 <code>build/game/audio.js</code>。</div></header>
<main>
{body}
</main></body></html>'''
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(page)

    man = {
        'note': '汐见町音频草稿清单（待确认后接入 build/game/audio.js）',
        'format': 'mp3 44.1k', 'bgm': [], 'amb': [], 'sfx': [], 'ui': []
    }
    for k, t, s, n in BGM:
        man['bgm'].append({'cue': k, 'file': f'bgm/bgm_{k}.mp3', 'title': t, 'use': s, 'loop': True, 'duration': dur(os.path.join(ROOT, f'bgm/bgm_{k}.mp3'))})
    for k, t, s, n in AMB:
        man['amb'].append({'cue': k, 'file': f'amb/amb_{k}.mp3', 'title': t, 'use': s, 'loop': True, 'duration': dur(os.path.join(ROOT, f'amb/amb_{k}.mp3'))})
    for k, t, s, n in SFX:
        man['sfx'].append({'cue': k, 'file': f'sfx/{k}.mp3', 'title': t, 'use': s, 'duration': dur(os.path.join(ROOT, f'sfx/{k}.mp3'))})
    for k, t, s, n in UI:
        man['ui'].append({'cue': k, 'file': f'ui/{k}.mp3', 'title': t, 'use': s, 'duration': dur(os.path.join(ROOT, f'ui/{k}.mp3'))})
    json.dump(man, open(os.path.join(ROOT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('index.html & manifest.json ok')


if __name__ == '__main__':
    main()
