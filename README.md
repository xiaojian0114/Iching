# 周易64卦学习工具

帮助新手系统学习周易64卦的桌面应用，支持本卦、变卦、错综互卦、白话翻译、铜钱占卜、占卜历史、个人笔记、测验模式等。

## 功能一览

| 模块 | 说明 |
|------|------|
| 每日一卦 | 根据日期自动推一卦，附白话卦辞 |
| 入门引导 | 8步教学：阴阳爻 -> 八卦 -> 64卦结构 -> 卦辞爻辞 -> 变卦原理 -> 占断方法 |
| 浏览搜索 | 64卦列表 + 全文搜索（卦名/卦辞/爻辞），搜索结果标注匹配类型 |
| 占卜 | 铜钱占卜（三枚铜钱动画抛掷）+ 手动排卦，支持"所占之事"记录 |
| 占卜历史 | 所有占卜结果自动保存，可回看本卦/变卦/问事/时间，可删除 |
| 测验模式 | 看卦象猜卦名 / 看卦名猜卦象，反向记忆 |
| 卦象详解 | 折叠面板：卦辞/爻辞/结构化解读/白话翻译/错综互卦（可点击跳转）/变卦/经典卜例/个人笔记/联网验证 |

## 技术栈

- **前端**: React 18 + Vite 5 + TypeScript 5
- **后端**: Python FastAPI + SQLite
- **桌面打包**: Electron 31 + electron-builder 24
- **后端打包**: PyInstaller（将 Python 后端打包为独立 exe）
- **窗口状态记忆**: electron-window-state
- **联网搜索**: 后端调用搜索 API 验证卦辞爻辞内容

## 目录结构

```
iching-app/
├── backend/                 # Python FastAPI 后端源码
│   ├── main.py              # API 入口
│   ├── database.py          # SQLite 初始化（含占卜历史表/笔记表）
│   ├── data/
│   │   ├── hexagrams_data.py # 64卦数据 + 错综互卦计算
│   │   ├── knowledge.py      # 八卦详解/学习步骤/爻位含义
│   │   └── vernacular.py     # 64卦白话翻译 + 经典卜例
│   ├── routers/search.py     # 联网搜索路由
│   └── requirements.txt
├── frontend/                # React 前端源码
│   ├── src/
│   │   ├── components/       # HexagramDisplay, HexagramDetail(折叠面板),
│   │   │                    # DivinationPanel, CoinDivination, LearningGuide,
│   │   │                    # DailyHexagram, QuizMode, DivinationHistory, SearchPanel
│   │   ├── api/index.ts     # API 封装（自动适配 file:// 环境）
│   │   ├── types.ts
│   │   ├── styles/global.css # 道教古朴风格
│   │   ├── App.tsx          # 主应用（6+1个Tab，含子Tab）
│   │   └── main.tsx
│   └── vite.config.ts       # base: './' 适配 Electron
├── electron/
│   ├── main.js              # 主进程（单实例锁/后端启动/窗口状态记忆/图标）
│   ├── preload.js
│   └── icon.ico             # 太极风格应用图标
├── dist-backend/            # PyInstaller 打包的后端 exe
├── dist-electron/           # Electron 打包产物
├── start-backend.bat        # 开发用：启动后端
├── start-frontend.bat       # 开发用：启动前端
├── .gitignore
├── LICENSE                  # MIT
├── README.md
├── RELEASE_NOTES.md
└── package.json             # v1.0.1
```

## 开发模式（Web 端调试）

### 1. 启动后端

```bash
cd backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 2. 启动前端

```bash
cd frontend
npm run dev
```

浏览器打开 http://localhost:5173 即可调试，前端 `/api` 请求自动代理到 `127.0.0.1:8000`。

## 打包成 exe

### 1. 打包后端（PyInstaller）

```bash
cd backend
python -m PyInstaller --onefile --name iching-backend ^
  --add-data "data;data" --add-data "routers;routers" ^
  --add-data "database.py;." --hidden-import uvicorn.logging ^
  --hidden-import uvicorn.loops --hidden-import uvicorn.loops.auto ^
  --hidden-import uvicorn.protocols --hidden-import uvicorn.protocols.http.auto ^
  --hidden-import uvicorn.protocols.websockets.auto ^
  --hidden-import uvicorn.lifespan --hidden-import uvicorn.lifespan.on ^
  --distpath ../dist-backend --workpath ../build-backend ^
  --specpath . main.py
```

产物：`dist-backend/iching-backend.exe`（约 42MB，依赖全部内嵌）

### 2. 打包 Electron 安装包

```bash
npm run electron:build
```

产物在 `dist-electron/` 下：
- `周易64卦学习 Setup 1.0.1.exe` - 安装版
- `周易64卦学习 1.0.1.exe` - 免安装版

## 配色方案

道教古朴风格：
- 宣纸底色 `#f0e6d2`
- 朱砂红阳爻 `#c0392b`
- 墨黑阴爻 `#2b2420`
- 金色变爻 `#d4a017`

## 作者

18361168407@163.com

## License

MIT
