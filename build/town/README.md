# 汐见町 V6 · 山与海

打开 `play/V1_<日期>/town_3d.html`（同目录 three.min.js 和 rooms_v4 需保留，build.py 会一起复制到当天 play 目录）。可离线运行。

## 建议走查路线

1. 在全景中沿车站后方的铁路向两端看，分别查看东西两侧的山洞。切到车站视角，双击列车进入站厅。
2. 从室内的“切换建筑”菜单返回小镇地图，切换到北向俯视。西南沙湾在灯塔左侧，东岸沙滩在水族馆外侧。沿海岸旋转，比较山脚、沙湾、堤岸的坡度和宽窄。
3. 鼠标左键拖动旋转，滚轮缩放，右键拖动平移。双击建筑也可进入对应的室内。

## 源码及复验

在本目录修改 template_v2.html 后运行 python build.py，重建结果写入 `play/V1_<当天日期>/town_3d.html`。12 处室内沿用 V4，建筑占地沿用 V5。车站资产见 build/arc/rail.blend。

- review/brief.md 记录建模提示词和验收标准。
- 运行 node review/inspect.cjs play/V1_*/town_3d.html 复查建筑、相机、室内链接和新增地形。结果见 review/result.json。
- 运行 node review/transition.cjs play/V1_*/town_3d.html 检查相机转场、昼夜状态、顶点数据和三角面索引。结果见 review/transitions.json。

geometry/ 下的图片由实际三维网格和相机离线投影，供核查形状和遮挡。使用简化的光照和海水，未还原网页贴图、界面及昼夜特效。浏览器内 WebGL 显示与实际输入未实测。
