# Vibe Science Skills · 五种科普动画画风

五个独立的 Codex Skill，分别演示逐笔板书、手拨沙画、动态报刊、立体纸雕和古铜机械。每个目录都有中文创作指南、可编辑的渲染程序和对应的科普示例。下方 GIF 为压缩预览，示例成片为 10 秒、1080 × 1080、30 fps 的无声 MP4。

| [粉笔黑板](skills/vibe-chalkboard/SKILL.md) | [沙画动画](skills/vibe-sand-art/SKILL.md) | [复古报刊](skills/vibe-newspaper/SKILL.md) |
|:---:|:---:|:---:|
| ![粉笔逐笔画出三边正方形并拼合面积](previews/chalkboard.gif) | ![手指拨开沙粒画出移动的沙丘](previews/sand-art.gif) | ![苏伊士运河通航前后的欧亚航线](previews/newspaper.gif) |
| 勾股定理 · 逐格重排 | 沙丘迁移 · 背光沙盘 | 苏伊士运河 · 航线对照 |

| [手工剪纸](skills/vibe-papercut/SKILL.md) | [蒸汽朋克](skills/vibe-steampunk/SKILL.md) |
|:---:|:---:|
| ![蝴蝶从卵到成虫的立体纸剧场](previews/papercut.gif) | ![黄铜蒸汽机的活塞与飞轮](previews/steampunk.gif) |
| 蝴蝶的一生 · 立体纸剧场 | 活塞与飞轮 · 金属剖面 |

## 安装到 Codex

用 Git 克隆仓库，或下载 ZIP 后在解压出的目录中运行。安装器只使用 Python 3 标准库。若本机用 `python3` 启动 Python，请相应替换下方命令。

```sh
git clone https://github.com/damagegithub/vibe-science-skills.git
cd vibe-science-skills
python vibe.py install
```

只想使用其中几种时，可将最后一行换为 `python vibe.py install chalkboard sand-art`。默认复制到 `$CODEX_HOME/skills`，未设置时使用 `~/.codex/skills`。已有同名目录时安装器会停止。也可手动复制 [skills](skills) 下所需的完整子目录。重启 Codex 后，在新会话中输入 `$` 查找技能。

## 换个选题

复制任意一行给 Codex。Skill 会指导它按新题目改编场景、动作和验证条件。直接运行示例程序会复现原来的题材。

| Skill | 可以这样说 |
|---|---|
| `$vibe-chalkboard` | 用细粉笔逐笔画出一面镜子，演示入射角和反射角为什么要从法线量起。 |
| `$vibe-sand-art` | 从一盘平沙开始，用手画出河曲，再拨开曲颈，演示牛轭湖的形成。 |
| `$vibe-newspaper` | 把巴拿马运河通航做成一张动态头版，翻页对比两条海运路线，附史料来源。 |
| `$vibe-papercut` | 用彩纸分层表现一颗豆子发芽，先长根再出土，先给我看三个关键帧。 |
| `$vibe-steampunk` | 做一台带剖面的黄铜往复泵，跟随活塞演示两个单向阀何时开启。 |

## 在本机运行示例

准备 Node.js 22.12 或更高版本、npm、Python 3.10+。导出视频需要可从命令行调用的 FFmpeg 和 ffprobe，包含 libx264，蒸汽机还用到 atadenoise。剪纸和蒸汽机使用 Blender，测试版本为 5.2.5。沙画附了 13 张原创手势图，只有重新建模手部时才需要 Blender。

```sh
npm ci --ignore-scripts
python vibe.py demo chalkboard --out output/chalk-frames
python vibe.py demo sand-art --out output/dunes --render
python vibe.py demo newspaper --out output/news
python vibe.py demo papercut --out output/theatre
python vibe.py demo steampunk --out output/engine
```

- 默认导出 PNG 样帧。给任意一条 demo 命令加上 `--render` 即可生成 `clip.mp4`，并执行格式检查和完整解码。每次指定一个新的输出目录，脚本会复制可编辑源码进去。
- Blender 未加入 PATH 时，给 demo 命令附加 `--blender "你的 Blender 可执行文件路径"`。完整 3D 渲染需要较长时间并保留帧序列，先试帧更便于调镜头。蒸汽机附带的可选亮度分析脚本需要 NumPy。
- 报刊示例使用 STZhongsong 和 Georgia。出现方框字时，修改工作副本 `suez.cjs` 的字体名，换成本机已安装的中文和拉丁衬线字体。仓库没有打包字体。
- 安装 Skill 只复制指南与示例。独立工作目录如果找不到 sharp，可在该目录运行 `npm install --no-save sharp@0.35.5`。各 Skill 文档列出直接渲染和修改时的具体步骤。

## 资料与许可

原创代码、文档、手势图及样例预览采用 [MIT](LICENSE) 许可。报刊中的陆地轮廓来自 [Natural Earth 1:50m Land](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/)，按其[公有领域条款](https://www.naturalearthdata.com/about/terms-of-use/)提供。航线为历史教学示意，采用现代概化海岸线。可在[报刊说明](skills/vibe-newspaper/SKILL.md)中找到史料和原始数据链接。第三方工具与依赖保留各自的许可证。
