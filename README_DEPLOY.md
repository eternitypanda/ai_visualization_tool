# 部署说明

这是整理后的 Next.js 项目源码包，适合上传到 GitHub 后部署到 Vercel。

## 1. 上传 GitHub

请上传本文件夹里的内容，确保 GitHub 仓库根目录直接看到：

- `package.json`
- `app/`
- `components/`
- `lib/`
- `public/`
- `next.config.mjs`

不要上传真实的 `.env.local`。

## 2. Vercel 设置

在 Vercel 导入 GitHub 仓库时：

- Framework Preset: `Next.js`
- Root Directory: `./`
- Build Command: `npm run build`
- Output Directory: 留空

## 3. 环境变量

在 Vercel 的 `Settings -> Environment Variables` 里添加 `.env.example` 中对应的变量。

如果你使用 DeepSeek，至少需要：

```env
DEEPSEEK_API_KEY=你的 DeepSeek Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

环境选择：`Production and Preview`。

添加环境变量后，请重新 Redeploy。
