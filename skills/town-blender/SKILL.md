---
name: town-blender
description: 按参考照片制作 C1 风格的可编辑 Blender 静态人物，完成初稿、精修、同机位检查和确认归档。
---
# 照片人物制作

用户给出照片目录和成品目录即可启动。先核对路径、角色编号和多角度照片。确实无法区分人物或存在同名冲突时再问。原图、正式成品和 upstream 均只读。所有试作在 study 下新建独立版本，禁止在 character 内重建。

## 制作和两次确认

1. 以 [C1 母版](../../cha/character/c1/Dress1_v02.blend) 的副本起步，参考 [全身](../../cha/character/c1/Dress1_v02.png) 和 [近景](../../cha/character/c1/Dress1_v02_portrait.png)。保留日系三维风格、圆颊窄颌、大眼渐变高光、淡腮红、分束发型与棚光。发色、瞳色、表情、服饰和配饰由本次照片决定。移除母版专属物件，区分可见事实和推定。坐姿、透视和鞋帽不用于缩放身体。
2. 保持中性站姿、基准对象名称、相机和灯光。每单位 1 cm，鞋底至颅顶 163.40，下巴 139.50，头宽 17.26，虹膜中心 148.45。C1 只有局部人体，按需补建露出的肢体。发片、衣层和配件分组可编辑，保留修改器。以 [C2](../../cha/character/c2/Dress2_v02.blend) 参考分层裙装和鬓发。
3. 初稿交源文件、全身、近景和四视图，说明推定与限制。等待用户确认，修改另存。明确通过后精修。保留已认可的比例、脸型、构图和颜色，处理发根发梢、面颊过渡、褶皱、袖口、下摆、扣件和材质。每轮保留同机位对照和检查记录。精修后再次交审并等待确认。
4. 用户确认成品后直接归档。先查重，再把获准的 .blend、全身 PNG、近景 PNG 和四视图 ZIP 移到指定目录。比较移动前后各文件 SHA-256，测试 ZIP，在新位置禁用自动执行重开，检查场景、相机、材质、外部路径及脚本引用。外部依赖应在送审前打包或核对相对布局。保留可复现脚本和历次审稿，按角色记要点，不向本文件追加流水日志。默认交付静态造型，绑定、动画和 UE 另验。

## 复核

从项目根目录运行。$file 是当前模型，$d 是独立试作目录。渲染脚本向脚本所在目录写图，须先复制到空白目录。Front、Turn、Profile、Back 使用透明背景、630 × 1080、中心高 85 cm、取景高 180 cm。Lookbook 和 Portrait 保留灰底。检查四视图裁切、脸侧碎发、侧背轮廓和遮挡。衣片间以求值网格 BVH 复核，区分隐藏接缝和可见穿插。

~~~powershell
$s = 'skills/town-blender/scripts'
$runner = 'upstream/EL4CTEO-blender-skills/skills/blender-core/scripts/run_in_blender.py'
$bl = (python $runner --which).Trim()
& $bl -b --factory-startup --disable-autoexec $file --python-exit-code 1 -P "$s/c1_check.py"
Copy-Item "$s/render.py" "$d/render.py" -ErrorAction Stop
& $bl -b --factory-startup --disable-autoexec $file --python-exit-code 1 -P "$d/render.py" -- portrait front three side back full
python "$s/silhouette.py" "$d/front.png" "$d/three.png" "$d/side.png" "$d/back.png"
~~~

九个基准对象容差 0.01 cm。合理拓扑变化用 fit.py 加角色专用 fit-config.json 和独立输出 JSON 比较截面。检查当前对象组时用 runner 的 qa_check，查看退出码、pass、errors、warnings、skipped。按需查 [造型](../../upstream/arjun988-blender-skills/.claude/skills/character-artist/SKILL.md)、[衣片](../../upstream/EL4CTEO-blender-skills/skills/blender-clothing/SKILL.md)、[几何检查](../../upstream/EL4CTEO-blender-skills/skills/blender-asset-qa/SKILL.md) 和 [视觉对照](../../upstream/achimala-dream-loop/SKILL.md)。

## 复现与经验

在根目录运行 python study/rebuild.py c1 或 python study/rebuild.py c2。只复现 C2 精修可用 c2-final。加 --render 输出六张图。脚本在 study 中新建目录，自动准备共享依赖。C1 的帽带按径向检查，换帽需重定范围。C2 的 [确认稿](../../study/c2/Dress2_v01c.blend) 保留已批准腰线与 164.18 cm 发顶。先把发底内收，再同步调整发片和曲线。眼尾稍外让，向下颌内收。先平滑衣片截面再加褶。精修腰宽约 25.33 cm，袖根有隐藏搭接。C2 专用检查见 study/c2/top.py 和 check.py。
