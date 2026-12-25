# 课序 Slotnote · 前端

面向独立老师的多机构排课工作台，React + TypeScript + Vite。界面设计参考 [Tim200804/Pivot](https://github.com/Tim200804/Pivot)。

## 本地运行

```bash
npm ci
npm run dev
```

本地默认连接同源后端（`/api`）。如需连接独立部署的后端，创建 `.env.local`：

```env
VITE_API_URL=https://your-backend.up.railway.app
```

## 部署到 GitHub Pages

本仓库已配置 `deploy.yml` 工作流，推送到 `main` 即自动构建并发布到 Pages。

在仓库 **Settings → Secrets and variables → Actions → Variables** 中添加：

| 变量 | 值 |
|---|---|
| `VITE_API_URL` | Railway 后端的地址，例如 `https://slotnote-api-production.up.railway.app`（不要带末尾斜杠） |

构建脚本使用 `--base=/slotnote/`，以适配 `https://<用户名>.github.io/slotnote/` 子路径。

## 后端与数据库

后端与 PostgreSQL 位于私有仓库 `slotnote-api`，部署在 Railway。登录凭证使用令牌方式，兼容 Pages 与 Railway 跨站访问。
