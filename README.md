# 赛博禅意自习室

一个前后端分离的暗黑极简自习网站，包含无感登录/注册、JWT 鉴权、自习计时、AI 禅意打卡文案生成、历史时间轴记录。

## 技术栈

- 前端：Vue 3、Vue Router、Tailwind CSS、Vite
- 后端：Node.js、Express、MySQL
- 鉴权：JWT、bcryptjs
- AI 文案：OpenAI 兼容 Chat Completions API

## 核心功能

- `/login`：极简暗黑登录页，支持无感注册与登录
- `/workspace`：主自习工作室，支持计时、自定义科目、粒子背景、鼠标微光追踪
- `/history`：时间碑林历史页，展示当前用户的自习记录并支持复制文案
- Token 路由守卫：未登录无法访问工作区与历史页
- Axios 拦截器：自动携带 `Authorization: Bearer <Token>`，401 自动退出登录

## 项目结构

```text
.
├─ src
│  ├─ components
│  │  ├─ FluidBackground.vue
│  │  └─ ZenCardModal.vue
│  ├─ router
│  │  └─ index.js
│  ├─ utils
│  │  └─ request.js
│  ├─ views
│  │  ├─ Login.vue
│  │  ├─ Workspace.vue
│  │  └─ History.vue
│  ├─ App.vue
│  ├─ main.js
│  └─ style.css
├─ server
│  ├─ sql
│  │  └─ schema.sql
│  ├─ src
│  │  ├─ config
│  │  │  └─ db.js
│  │  ├─ controllers
│  │  │  ├─ authController.js
│  │  │  └─ studyController.js
│  │  ├─ middleware
│  │  │  └─ authMiddleware.js
│  │  ├─ routes
│  │  │  ├─ authRoutes.js
│  │  │  └─ studyRoutes.js
│  │  ├─ services
│  │  │  └─ llmService.js
│  │  ├─ app.js
│  │  └─ server.js
│  └─ .env.example
├─ tailwind.config.cjs
├─ vite.config.js
└─ package.json
```

## 环境准备

安装依赖：

```bash
npm install
```

初始化 MySQL 数据库：

```bash
mysql -u root -p < server/sql/schema.sql
```

创建后端环境变量文件：

```bash
copy server\.env.example server\.env
```

编辑 `server/.env`：

```env
PORT=3000
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=cyber_zen_study

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

LLM_API_KEY=your_openai_compatible_api_key
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

如需修改前端请求地址，可在项目根目录创建 `.env`：

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## 启动项目

启动后端：

```bash
npm run dev:server
```

启动前端：

```bash
npm run dev
```

访问页面：

```text
http://localhost:5173/login
```

## 常用命令

```bash
npm run dev
npm run dev:server
npm run start:server
npm run build
npm run preview
```

## API 概览

### 登录 / 注册

```http
POST /api/auth/login
```

请求体：

```json
{
  "username": "cyber_monk",
  "password": "123456"
}
```

响应：

```json
{
  "success": true,
  "token": "jwt_token",
  "username": "cyber_monk"
}
```

### 结束自习并生成文案

```http
POST /api/study/finish
Authorization: Bearer <Token>
```

请求体：

```json
{
  "duration": 90,
  "subject_name": "算法刷题"
}
```

响应：

```json
{
  "success": true,
  "data": {
    "log_id": 101,
    "zen_text": "你在算法的霓虹雨中静坐了 90 分钟，递归归于空，复杂度化作一念清明。"
  }
}
```

### 获取历史记录

```http
GET /api/study/history
Authorization: Bearer <Token>
```

响应：

```json
{
  "success": true,
  "data": [
    {
      "id": 101,
      "duration": 90,
      "subject_name": "算法刷题",
      "zen_text": "你在算法的霓虹雨中静坐了 90 分钟，递归归于空，复杂度化作一念清明。",
      "created_at": "2026-06-06 21:30:00"
    }
  ]
}
```

## 数据表

- `users`：用户表，保存用户名与 bcrypt 哈希密码
- `study_logs`：自习记录表，保存用户、时长、动态科目、AI 文案和创建时间

完整 SQL 位于 `server/sql/schema.sql`。

## 开发说明

- 前端路由守卫位于 `src/router/index.js`
- 请求拦截器位于 `src/utils/request.js`
- 后端 JWT 鉴权中间件位于 `server/src/middleware/authMiddleware.js`
- LLM System Prompt 位于 `server/src/services/llmService.js`
- Tailwind 光晕动画 `animate-glow-burst` 位于 `tailwind.config.cjs`
