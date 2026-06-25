# 生产环境部署文档

本文档基于当前代码库，覆盖：打包 UniApp H5、配置 Supabase、配置 DeepSeek Key、部署到 Vercel。

---

## 0. 前置条件

- **Node.js**: >= 16.x
- **npm** / **pnpm** / **yarn**
- **Vercel 账号**: https://vercel.com
- **Supabase 账号**: https://supabase.com
- **DeepSeek API Key**: https://platform.deepseek.com

---

## 1. 本地构建检查

在 `uniapp-project` 根目录执行：

```bash
cd uniapp-project

# 1. 安装依赖
npm install

# 2. 本地开发（确认无报错）
npm run dev:h5

# 3. H5 生产打包（根据项目实际 package.json 中的 build 脚本调整）
npm run build:h5
# 或者
npm run build
```

> **注意**：如果项目使用 Vite（UniApp Vue3 / Vite 版），打包输出目录默认通常是 `dist/build/h5`；如果使用 webpack，可能是 `dist` 或 `dist/build/h5`。请确认实际输出目录后再配置 Vercel。

---

## 2. Supabase 配置

### 2.1 创建 Supabase 项目

1. 登录 https://supabase.com/dashboard
2. 新建项目（New Project），填写组织与项目名称
3. 等待项目初始化完成

### 2.2 初始化数据库

在 Supabase Dashboard 左侧菜单进入 **SQL Editor**，执行项目中的建表脚本：

```bash
# 使用本地文件 schema.sql
psql <connection-string> -f schema.sql
```

或直接在 Dashboard 的 SQL Editor 粘贴 `schema.sql` 内容并执行。

执行后应生成 4 张表：
- `public.books`
- `public.book_content`
- `public.questions`
- `public.wrong_words`

并开启 Row Level Security（RLS）。

### 2.3 获取连接信息

在 **Settings** → **API** 中获取：

| 环境变量 | 说明 | 示例 |
|---------|------|------|
| `SUPABASE_URL` | Project URL | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | anon / public key | `eyJhbGciOi...` |

---

## 3. DeepSeek API 配置

1. 登录 https://platform.deepseek.com
2. 进入 **API Keys** 页面
3. 创建并复制 API Key

需要配置的变量：

| 环境变量 | 说明 |
|---------|------|
| `DEEPSEEK_URL` | DeepSeek API 地址，通常是 `https://api.deepseek.com/v1/chat/completions` |
| `DEEPSEEK_API_KEY` | 你的 DeepSeek API Key |

> 当前代码中 `api/deepseek.js` 的 `DEEPSEEK_URL` 与 `DEEPSEEK_API_KEY` 为空字符串，需通过环境变量注入。

---

## 4. 环境变量注入方案

### 4.1 方案 A：Vercel Dashboard 注入（推荐）

在 Vercel 项目 **Settings** → **Environment Variables** 中添加：

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
DEEPSEEK_URL=https://api.deepseek.com/v1/chat/completions
DEEPSEEK_API_KEY=sk-...
```

并在前端代码中通过 `import.meta.env` 或 UniApp 环境变量读取，确保打包时替换。

### 4.2 方案 B：`.env` 文件（仅本地）

在 `uniapp-project` 根目录创建 `.env.h5`（UniApp Vite）或 `.env`（webpack）：

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
DEEPSEEK_URL=https://api.deepseek.com/v1/chat/completions
DEEPSEEK_API_KEY=sk-...
```

> **生产安全提示**：不要将 `.env` 提交到 Git；Supabase `anon key` 虽为公开密钥，但配合 RLS 使用，泄露后仍可能被恶意调用。

---

## 5. 用户数据隔离说明（重要）

当前代码中的用户隔离策略：

- 前端使用 `localStorage` 生成并持久化 `user_id`（见 `utils/user.js`）
- 数据库通过 `user_id` 字段隔离数据
- Supabase RLS 策略依赖 `auth_user_id()` 函数

**生产环境注意事项**：
- 由于当前前端未走 Supabase Auth，RLS 中的 `auth_user_id()` 会回退到默认 UUID
- 建议要么接入 Supabase Auth，要么将 RLS 策略调整为直接允许 authenticated 用户访问其自己的行，或改用 JWT 方式
- 若暂时无法修改架构，至少确保业务逻辑层面严格按 `user_id` 过滤，避免越权

---

## 6. 部署到 Vercel

### 6.1 方式一：通过 Vercel Dashboard

1. 将代码推送到 GitHub / GitLab / Bitbucket
2. 在 Vercel 导入该 Git 仓库
3. **Framework Preset** 选择 `Vite`
4. **Root Directory** 设置为 `uniapp-project`（如果整个仓库只放这一个项目则可跳过）
5. **Build Command**：`npm run build:vercel`

```bash
npm run build:vercel
```

6. **Output Directory**：`dist/build/h5`
7. 在 **Environment Variables** 中添加第 4 节所需的变量（`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`DEEPSEEK_URL`、`DEEPSEEK_API_KEY`）
7. 点击 **Deploy**

### 6.2 方式二：Vercel CLI

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 进入项目目录
cd uniapp-project

# 3. 登录
vercel login

# 4. 部署
vercel

# 5. 生产环境部署
vercel --prod
```

### 6.3 SPA 路由回退（可选）

如果 UniApp H5 有前端路由（如 `pages/reader/index` 等 hash 路由通常不需要），项目根目录已包含 `vercel.json`，`rewrites` 规则已自动配置，无需手动创建。

---

## 7. 上线后验证清单

- [ ] 访问 Vercel 分配域名，页面正常加载
- [ ] 打开浏览器控制台，无 `SUPABASE_URL` / `DEEPSEEK_URL` 等缺失错误
- [ ] 上传一本测试绘本，能正常保存并进入阅读页
- [ ] 阅读页点击句子能正常朗读（SpeechSynthesis）
- [ ] 阅读页“显示翻译”能返回中文翻译
- [ ] 查词模式能查词并加入错词本
- [ ] 错词本能正常查询、删除、添加
- [ ] 清除浏览器 localStorage 后重新访问，能生成独立用户数据
- [ ] 移动端 H5 适配正常（至少覆盖 iOS Safari / 微信浏览器）

---

## 8. 常见问题

### 8.1 SpeechSynthesis 无法播放
- Safari / 微信浏览器可能限制自动播放，需用户先点击页面
- 建议首次交互后再初始化朗读

### 8.2 CORS 错误
- 检查 Supabase 是否开启了 H5 域名的 CORS
- 检查 DeepSeek API 是否允许前端直接调用（生产环境建议将 AI 请求移到 Serverless Function 中转）

### 8.3 环境变量未生效
- 确认 UniApp 环境变量前缀（Vite 默认 `VITE_`，webpack 默认 `NODE_ENV`）
- 确认 Vercel 环境变量在 **Production** 环境已启用

### 8.4 打包后资源 404
- 检查 `publicPath` / `base` 配置是否为相对路径 `./`
- Vercel 部署子路径场景需特别配置

---

## 9. 附录：当前项目技术栈

- 前端：UniApp H5（Vue 2/3 视项目版本而定）
- 数据库：Supabase（PostgreSQL + RLS）
- AI：DeepSeek Chat API
- 语音：浏览器 SpeechSynthesis API
- 部署：Vercel（静态托管）
