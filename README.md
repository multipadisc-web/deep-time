# 深时 · Deep Time

> 把时间放进黑暗，等它自己发光。

一个前后端分离的暗蓝极简自习应用。无感登录、沉浸计时、AI 禅语打卡、白噪音氛围、每日目标追踪、时间碑林历史。

---

## 功能

### 禅室（核心计时）

- **无感登录/注册**：首次输入即为注册，密码少于 6 位会提示
- **暗蓝粒子流动背景**：Canvas 物理粒子 + SVG 渐变叠加，鼠标跟随微光
- **每日目标圆环**：可自定义每日专注小时数，圆环实时反馈进度
- **连续打卡**：页眉显示连续天数，断档自动归零
- **环境白噪音**：雨声 / 潮汐 / 篝火 / 竹风，Web Audio API 实时合成，可选音量
- **全屏专注模式**：点击计时器大数字进入，粒子 + 时间 + 科目，Esc 退出
- **结束封存**：计时结束弹出逐字打字动画的禅语卡片，防误触二次确认
- **DeepSeek V4 Pro**：每次封存由 AI 现场生成一句 60-80 字的禅意打卡文案

### 碑林 & 洞见

- **时间碑林**：时间轴列表展示所有自习记录，支持一键复制文案
- **洞见面板**：累计总时长、七日柱状图、科目分布条形图
- 失败重试按钮

### 系统

- JWT 路由守卫，未登录无法访问 `/workspace` 或 `/history`
- Axios 拦截器自动携带 token，401 自动退登
- 暗色滚动条、入场动画、路由交叉淡入淡出

---

## 技术栈

| 层 | 技术 |
|------|------|
| 前端 | Vue 3、Vue Router、Tailwind CSS v4、Vite |
| 后端 | Node.js、Express 5、MySQL |
| 鉴权 | JWT（jsonwebtoken）、bcryptjs |
| AI | DeepSeek V4 Pro（OpenAI 兼容 Chat Completions） |
| 音频 | Web Audio API（实时噪声合成，无需音频文件） |
| 动效 | CSS `@keyframes` + Canvas `requestAnimationFrame` |

---

## 项目结构

```text
.
├─ src
│  ├─ components
│  │  ├─ AmbientOverlay.vue      # 可复用渐变遮罩（static / mouse-follow）
│  │  ├─ AmbientSound.vue        # Web Audio 白噪音面板
│  │  ├─ FluidBackground.vue     # Canvas 粒子流动背景
│  │  ├─ FocusMode.vue           # 全屏沉浸计时模式
│  │  ├─ GoalRing.vue            # SVG 每日目标圆环
│  │  ├─ StatsOverview.vue       # 累计 / 七日图 / 科目分布
│  │  └─ ZenCardModal.vue        # 逐字打字禅语弹窗
│  ├─ router
│  │  └─ index.js                # 路由守卫 + 懒加载
│  ├─ utils
│  │  ├─ auth.js                 # verifyToken / clearAuth
│  │  └─ request.js              # Axios 实例 + 拦截器
│  ├─ views
│  │  ├─ Login.vue               # 登录页
│  │  ├─ Workspace.vue           # 禅室（计时主页）
│  │  └─ History.vue             # 碑林 + 洞见
│  ├─ App.vue                    # 路由过渡
│  ├─ main.js
│  └─ style.css                  # Tailwind + 暗色滚动条 + 关键帧动画
├─ server
│  ├─ sql
│  │  └─ schema.sql              # users / study_logs / user_settings
│  ├─ src
│  │  ├─ config
│  │  │  └─ db.js                # MySQL 连接池
│  │  ├─ controllers
│  │  │  ├─ authController.js    # 登录注册 + /auth/me
│  │  │  ├─ studyController.js   # 结束自习 + 历史查询
│  │  │  ├─ settingsController.js # 每日目标读写
│  │  │  └─ statsController.js   # 今日/连签/周统计/概览
│  │  ├─ middleware
│  │  │  └─ authMiddleware.js    # JWT 验证中间件
│  │  ├─ routes
│  │  │  ├─ authRoutes.js
│  │  │  ├─ studyRoutes.js
│  │  │  ├─ settingsRoutes.js
│  │  │  └─ statsRoutes.js
│  │  ├─ services
│  │  │  └─ llmService.js        # DeepSeek V4 Pro 调用
│  │  ├─ app.js                  # Express 应用 + CORS + 错误处理
│  │  └─ server.js               # 入口（dotenv + listen）
│  └─ .env.example
├─ package.json
├─ vite.config.js
├─ postcss.config.cjs
└─ tailwind.config.cjs
```

---

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化数据库

确保 MySQL 在运行（默认 `localhost:3306`，root 用户）：

```bash
mysql -u root -p < server/sql/schema.sql
```

### 3. 配置环境变量

```bash
cp server/.env.example server/.env
```

编辑 `server/.env`，必填项：

```env
DB_PASSWORD=你的MySQL密码
LLM_API_KEY=sk-你的DeepSeek密钥
```

完整字段：

```env
PORT=3000
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=cyber_zen_room

JWT_SECRET=随便一长串随机字符
JWT_EXPIRES_IN=7d

LLM_API_KEY=sk-你的DeepSeek密钥
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_MODEL=deepseek-v4-pro
```

> DeepSeek API Key 可从 [platform.deepseek.com](https://platform.deepseek.com) 免费获取。未配置时封存仍会写入记录，禅语文案使用内置兜底。

### 4. 启动

```bash
# 终端 1：后端
npm run dev:server

# 终端 2：前端
npm run dev
```

打开浏览器访问 Vite 输出的地址（默认 `http://localhost:5173`）。

---

## API

### 认证

#### 登录 / 注册

```
POST /api/auth/login
```

```json
{ "username": "无名行者", "password": "123456" }
// → { "success": true, "token": "...", "username": "无名行者" }
```

首次输入的用户名自动注册。用户名需 3-32 位中英文/数字/下划线，密码需 6-64 位。

#### 验证令牌

```
GET /api/auth/me
Authorization: Bearer <Token>
// → { "success": true, "data": { "user_id": 1, "username": "无名行者" } }
```

### 自习

#### 结束计时并生成禅语

```
POST /api/study/finish
Authorization: Bearer <Token>
```

```json
{ "duration": 90, "subject_name": "算法刷题" }
// → { "success": true, "data": { "log_id": 42, "zen_text": "...", "llm_unavailable": false } }
```

#### 获取历史记录

```
GET /api/study/history
Authorization: Bearer <Token>
// → { "success": true, "data": [{ "id": 42, "duration": 90, "subject_name": "算法刷题", "zen_text": "...", "created_at": "2026-06-06 21:30:00" }] }
```

### 设置

#### 获取 / 修改每日目标

```
GET  /api/settings/daily-goal     # → { "success": true, "data": { "daily_goal_minutes": 240 } }
PUT  /api/settings/daily-goal     # ← { "minutes": 300 }
```

### 统计

```
GET /api/stats/today      # 今日累计分钟
GET /api/stats/streak     # 连续打卡天数
GET /api/stats/weekly     # 近七日每日分钟 + 星期标签
GET /api/stats/overview   # 总时长 + 科目分布
```

---

## 数据表

| 表 | 字段 | 说明 |
|------|------|------|
| `users` | id, username, password_hash, created_at | 用户，首次登录自动创建 |
| `study_logs` | id, user_id, subject_name, duration, zen_text, created_at | 自习记录 |
| `user_settings` | user_id, setting_key, setting_value | 键值存储（目前仅 daily_goal） |

---

## 常用命令

```bash
npm run dev           # 启动前端 Vite 开发服务器
npm run dev:server    # 启动后端（带 --watch 自动重启）
npm run start:server  # 启动后端（无 watch，生产用）
npm run build         # 构建前端
npm run preview       # 预览构建产物
```

---

## 架构说明

- **前端路由守卫** `src/router/index.js`：`requiresAuth` 路由调用 `/auth/me` 验证 token，`guestOnly` 路由已登录自动跳转 `/workspace`
- **请求拦截器** `src/utils/request.js`：自动注入 `Authorization` header，401 响应自动清除登录态
- **后端 JWT 中间件** `server/src/middleware/authMiddleware.js`：解析 Bearer token 并挂载 `req.user`
- **LLM 服务** `server/src/services/llmService.js`：调用 DeepSeek V4 Pro（禁用思考模式以确保纯输出），15000ms 超时兜底
- **白噪音** `src/components/AmbientSound.vue`：Web Audio API 实时噪声合成，无需加载任何音频文件
- **粒子背景** `src/components/FluidBackground.vue`：Canvas 粒子 + 径向渐变，`resize` 事件 150ms debounce
- **动画** `src/style.css`：`glow-burst` 按钮爆发光效、`fade-in-up` 入场、暗色浏览器滚动条
