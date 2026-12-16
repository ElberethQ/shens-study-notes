# shen's-study-notes

笔记驱动的学习讲义生成器 —— 一个 WorkBuddy Skill。

上传学习材料（手写笔记 / 课本 / 课件，可缺任意一项，支持 PDF 与图片），自动生成一份可直接复习的单页 HTML 讲义：带星级自测题、详解答案、思路指引、复习思维导图，公式离线渲染为真分数 SVG。

## 核心特性

- **逻辑顺序由你定**：讲义按你在请求中指定的「最高优先级材料」组织顺序（课本 / 课件 / 笔记）；不指定时默认以笔记为主线。
- **内容取并集**：笔记、课本、课件的知识点、例题、习题全部纳入，不因「非主线」而丢弃，用来源标签区分。
- **严谨不省略**：补全定义前提与定理条件，不为了通俗丢掉必要表述。
- **笔误辨析**：先原样展示手写原文，再逐条说明错在哪、为什么、正确写法。
- **自测题**：★–★★★★★ 排序，每题带「思路指引」（只给切入口）与「查看答案」（完整详解）两个独立折叠按钮，一题多解全部呈现。
- **公式离线渲染**：构建期把 LaTeX 转成内嵌 SVG，打开即显示，不依赖浏览器执行脚本，完全离线可用。

## 安装

### 方式一：直接放到技能目录（推荐）

把本仓库文件夹复制到 WorkBuddy 的用户级技能目录：

```
C:\Users\<你的用户名>\.workbuddy\skills\
```

复制后的目录结构应为：

```
~/.workbuddy/skills/
└── shen's-study-notes/
    ├── SKILL.md
    ├── README.md
    ├── assets/
    │   └── handout_shell.html
    ├── references/
    │   └── workflow.md
    └── scripts/
        ├── render_formulas.js
        ├── scan_pdf.py
        └── validate_handout.py
```

重启 WorkBuddy 或刷新技能列表后即可使用。

### 方式二：Git 克隆

```bash
git clone https://github.com/ElberethQ/shens-study-notes.git "C:\Users\<你的用户名>\.workbuddy\skills\shen's-study-notes"
```

也可以直接下载 ZIP：https://github.com/ElberethQ/shens-study-notes/archive/refs/heads/main.zip

> 目录名需与 `SKILL.md` 中 frontmatter 的 `name` 保持一致。

## 使用

在 WorkBuddy 中上传你的笔记 / 课本 / 课件，然后说：

- 「根据这些材料做一份讲义」
- 「以课本为主线整理这节课，笔记作为补充」
- 「按我的笔记顺序，出一套带详解和思路指引的自测题」

技能会自动被触发。若想强制指定优先级，直接在请求里说明以哪个材料为准即可。

## 依赖

- Python 3 + PyMuPDF（读取扫描版 PDF）：`pip install pymupdf`
- Node.js（公式渲染）：首次运行 `render_formulas.js` 会自动安装 `mathjax-full` 到临时目录
- 图片材料用 Pillow 增强清晰度：`pip install pillow`

## 文件说明

| 文件 | 用途 |
|------|------|
| `SKILL.md` | 技能主文件：核心原则与 7 步流程 |
| `references/workflow.md` | 完整流程规范：优先级判定、笔误准则、Hint 写法、多解、校验清单 |
| `assets/handout_shell.html` | 通用 HTML 外壳：样式、双折叠按钮、思维导图容器 |
| `scripts/render_formulas.js` | MathJax TeX→SVG 离线渲染器 |
| `scripts/validate_handout.py` | 讲义静态校验器 |
| `scripts/scan_pdf.py` | 扫描 PDF 逐页渲染与文字层检测 |
