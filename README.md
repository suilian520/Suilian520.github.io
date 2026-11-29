# suilian520.github.io

个人主页，基于 [HTML5 UP · Massively](https://html5up.net/massively) 模板改造（CCA 3.0 授权）。

🔗 **线上站点：<https://suilian520.github.io/>**

## 展示内容

| 类型 | 作品 | 入口 |
|---|---|---|
| 🎮 游戏 | 我的鱼会打人 / Fish Slap Defense —— 16-bit 像素风抛物线海防射击 | [itch.io](https://suilian520.itch.io/my-fish-can-fight) · [源码](https://github.com/suilian520/my-fish-can-fight) |
| 🎬 视频 | 和·绫·实我·互动 —— AI 图生视频互动短片 + 提示词包 | [仓库](https://github.com/suilian520/aya) |

## 目录结构

```
.
├── index.html          主页
├── 404.html            自定义 404
├── favicon.svg         站点图标（像素鱼）
├── assets/
│   ├── css/            样式（含 FontAwesome）
│   ├── js/             jQuery + 模板脚本
│   └── webfonts/       图标字体
└── images/
    ├── game-shot-1v1.png    游戏截图 · 双人
    ├── game-shot-solo.png   游戏截图 · 单人
    ├── aya-cover.jpg        视频封面
    └── bg.jpg 等            模板背景图
```

## 本地预览

```bash
python -m http.server 8000
# 打开 http://127.0.0.1:8000/
```

## 修改指引

- **换作品图**：覆盖 `images/` 下同名文件即可，不用改 HTML
- **改文案**：直接编辑 `index.html` 中对应 `<article>` 块
- **加新作品**：复制一个 `<article>` 块，改标题、图片、链接

## 授权

站点模板部分遵循 [CCA 3.0](https://html5up.net/license)，页脚保留 HTML5 UP 署名。
