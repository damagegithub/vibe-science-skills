---
name: vibe-papercut
description: 用 Blender 制作手工剪纸风科普动画、立体纸雕短片和多层纸剧场分镜。适用于用户希望用折痕、层叠投影、纸片关节和定格运动呈现生物变化、自然过程或机械原理，或需要把现有讲解改成这种视觉风格的场景。
---

# 手工剪纸风科普动画

让纸片的运动解释一个看得见的变化。按用户指定的题材、时长、画幅和交付阶段制作。只需要分镜时，写清每个镜头的纸片、支点和观众能看出的变化。要求成片时，完成渲染和验收。

## 先把知识点变成动作

先确定起始状态、变化原因和可观察的结果。标出必须保持的位置、数量或先后关系。给同一对象保留稳定色块和辨识特征，让它跨镜头可追踪。对时间压缩、放大比例或不可见量的图示，在交付说明中注明。

| 题目 | 可以怎样剪、怎样动 | 验收依据 |
| --- | --- | --- |
| 日食怎样发生 | 用侧视纸剧场分开太阳、月球和地球。固定太阳和地球，用独立的深色纸楔示意本影，随月球移过地球表面。 | 月球位于日地之间，本影沿日月中心连线背向太阳。区分示意影锥和摄影灯造成的装饰投影。 |
| 种子怎样出土 | 把土层裁成剖面，两片种皮共用裂缝，先露胚根，再让弯曲幼茎托起子叶。用土壤前缘遮住地下到地上的交接。 | 选定子叶出土的种类，根尖和茎尖方向正确，根的基部一直连着胚。 |
| 杠杆为什么能省力 | 梁、负载挂点和施力点同属一个支点，先平衡，再移动施力点并调小力箭头。 | 支点固定，比较平衡状态时两侧力矩相等，力臂取支点到作用线的垂距。 |

## 在副本里搭纸剧场

将本 Skill 的 `scripts/` 整个复制到用户项目内全新的工作目录，保留三个脚本的相对位置。在副本目录编辑并执行。原样运行得到蝴蝶完全变态样片。新题目需要替换建模、运动和验证三部分。建模入口会重置当前 Blender 场景，使用独立后台进程，输出会覆盖同名文件。

- [theatre.py](scripts/theatre.py) 负责纸片几何、灯光、相机、关键帧和渲染。保留造型函数和灯光。创建新的 stage 根对象，替换从 `stage=obj('Botanical stage')` 开始的布景及角色，检查 `# Light and dust` 前的翅斑循环和后续花粉对象。替换 `for i in range(120)` 内的角色运动、取景目标和焦点，避免保留旧角色引用。
- [verify.py](scripts/verify.py) 重开工程，检查构件和动作。改题时同步换掉蝴蝶的对象名、翅膀数量、角度和高度断言。用 `s.frame_set(f)` 后的 `matrix_world` 测接触点、支点或轨迹，覆盖起点、转折和终点。
- [encode.cjs](scripts/encode.cjs) 为图像序列加固定纤维纹理，再调用 FFmpeg。保持随机种子稳定，避免纸纹每帧闪烁。

**几何与投影**

1. 镜头从正 Z 方向看 XY 纸面。脚本的 `obj`、`move` 和 `cut` 将 100 个设计单位换成 1 个 Blender 单位。可从远景 Z 为 −180、中景 −60、主体 40、前景 150 开始试摆。前景围住动线，给最大展开姿态留空。
2. `cut(parent, d, z, color, thick=2)` 自动闭合并挤出纸面。颜色用六位十六进制字符串，省略井号。轮廓可用点对列表，或只含大写 M、L、Q 和整数坐标的单条路径。用 `twig` 加开放细线，`oval` 做圆形零件。相邻装饰层的间距应大于两张纸的半厚度之和，并给倒角留余量。
3. 保留哑光纸、轻微凹凸和偏上方的暖主光。阴影糊成一团时，减小主灯尺寸或靠近承影面摆放纸片。折线不明显时，让两半纸沿同一折边反向旋转，再调侧光。放大检查边缘厚度、阴影方向和接触处漏光。
4. 转轴放在真实连接处，纸片及装饰挂在它下面。全组位移用 `move`，局部折叠改 `rotation_euler` 后调用 `key`。前者的角度参数用度，后者用弧度。`move` 会重设三轴缩放，镜像用单独父对象保留。相机轻移制造视差，让焦点跟随关键接触面。

例如给杠杆建立一个支点，下列建模代码放在动画循环之前。

```python
pivot = obj('Fulcrum', stage, 0, -40, 45)
cut(pivot, [(-300,-12), (300,-12), (300,12), (-300,12)], 0, 'eaa243', 4)
oval(pivot, 0, 0, 6, 12, '123f49')
effort = obj('Effort', pivot, -120, 0, 8)
oval(effort, 0, 0, 0, 10, 'cc4535')
```

在每帧循环中用 `move(effort, -120-120*ease(t,2,5), 0, 8)` 将施力点向外移动。水平平衡、负载不变且力竖直时，施力箭头长度乘以 `120/abs(100*effort.location.x)`，到末端应恰为初始的一半。每帧从初始长度计算，避免累计缩短。

## 从试帧到成片

参考环境为 Blender 5.2.5、Node.js 22、sharp 0.35.5、FFmpeg 和 ffprobe。确认副本目录可以解析 sharp。脚本默认尝试 Cycles OptiX。没有兼容 GPU 时可用 CPU 和 OpenImageDenoise，验证脚本支持两种设备。

```sh
node -p "require('sharp').versions.sharp"
blender -b --factory-startup --python-exit-code 1 -P theatre.py -- test
```

`test` 写出 52% 尺寸的 `hero*.png`。改题后同步调整测试帧列表，检查动作前后、最大开合与前景交叠。确认主体完整、接缝不穿插、投影随高度改变，再执行以下命令。

```sh
blender -b --factory-startup --python-exit-code 1 -P theatre.py -- run
blender -b theatre.blend --python-exit-code 1 -P verify.py
node encode.cjs
ffprobe -v error -show_entries stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_frames,duration -of json clip.mp4
ffmpeg -v error -xerror -i clip.mp4 -f null -
ffmpeg -v error -y -i clip.mp4 -vf "select='not(mod(n,15))',scale=250:-1,tile=5x4" -frames:v 1 check.jpg
```

默认从 `frames/f0001.png` 到 `f0120.png`，每秒 12 个姿势，导出 10 秒、1080 × 1080、30 fps、300 帧的 H.264 yuv420p 静音视频。改时长或节奏时统一修改场景帧率、循环范围、时间换算、验证采样、编码器序列长度和输入帧率。改画幅时拆开编码器的正方形宽高假设，更新纸纹索引、尺寸检查和 FFmpeg 输入尺寸，再重新取景。

交付 `clip.mp4` 和 `check.jpg`，需要可编辑工程时一并给出 `theatre.blend`、副本脚本和 `scene_check.json`。标明试帧、工程验证、成片解码各自的实际结果。
