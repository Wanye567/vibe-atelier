# Vibe Atelier

个人 Vibe Coding 创作记录站：每个项目留下成品、制作过程、关键代码和读者反馈。

- 线上：https://vibe-atelier.vercel.app
- 前端：Vite + 原生 TypeScript（无框架），客户端渲染
- 数据：Supabase（Postgres + Auth + RLS）
- 部署：Vercel 静态托管

## 目录

```
index.html            静态外壳（侧栏 + 内容容器）
src/
  main.ts             启动、路由分发、导航高亮
  config.ts           环境变量读取，缺省则进入演示模式
  lib/                dom、格式、markdown、路由
  data/               types / api（Supabase + 演示兜底）/ seed
  views/              每个页面一个文件
  components/bits.ts  封面、作品卡、代码块、文件树
  styles/             tokens → base → layout → components → views
  content/            README 原文（markdown）
supabase/schema.sql   表、RLS、点赞函数
vercel.json           SPA 路由回退 + 资源缓存头
```

## 本地跑

```bash
pnpm install
pnpm dev        # http://127.0.0.1:5173
pnpm build      # 产物在 dist/
pnpm preview    # 预览构建结果
```

没有配置 Supabase 时站点会跑在 `src/data/seed.ts` 的演示数据上，
侧栏会显示「本地演示数据」。此时点赞、评论、后台改动都只存在于这一次会话的内存里，
刷新就还原——界面能完整走通，是为了在没有数据库时也能开发和截图。

## 后台

`/admin`。配了 Supabase 就是邮箱密码登录（账号在 Supabase Auth 里建），没配就是演示模式。

- **作品**：新建 / 编辑 / 删除，草稿与发布分开（`published` 为假时公开页面看不到），
  正文用 Markdown，时间线 / 代码片段 / 文件树以 JSON 编辑，写错会提示且不会入库。
- **评论**：待审队列在前，一条一条点「通过 / 挡掉 / 删除」；通过的才会出现在公开页面。

## 接上 Supabase

1. 新建一个 Supabase 项目。
2. 打开 SQL Editor，整段执行 `supabase/schema.sql`。
3. Project Settings → API 里复制 URL 和 anon key，写进 `.env.local`：

   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

4. Authentication → Users 里给自己建一个账号（邮箱 + 密码）。
5. 重新 `pnpm build`，侧栏状态应该显示「Supabase」。

线上部署时把这两个变量加到 Vercel 的 Environment Variables 里，
否则线上会一直是演示模式。

## 数据约定

- `works.published = false` 的作品不会出现在公开页面。
- `works.snippets / timeline / file_tree` 是 jsonb，结构见 `src/data/types.ts`。
- `comments.status` 默认 `pending`，公开页面只查 `approved`；审核在 `/admin` 的评论页做。
- 点赞走 `like_work()` 函数，匿名只能加一，不能改总数。

## 已知问题

- `*.vercel.app` 在中国大陆网络经常解析不到，线上地址可能需要绑自定义域名。
- 页面是客户端渲染，SEO 较弱；后续可以加预渲染。
- 还没做：图片上传（封面目前是程序化色块）、评论通知。
