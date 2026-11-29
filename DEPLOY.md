# 上线清单

这份文件记录 v2 上线还差哪几步，以及为什么要绕开默认域名。

## 为什么不用 `vibe-atelier.vercel.app`

实测（2026-11-29，国内家宽）：`*.vercel.app` 整段不可达——DNS 会被返回污染地址，80/443 都超时；
而 `vercel.com`、`api.github.com`、`registry.npmjs.org` 都正常。所以问题在默认域名这一层，
不在 Vercel 本身。结论：**必须绑自己的域名**，否则你和身边人打不开。

## 一、Supabase（数据）

1. 去 <https://supabase.com> 新建项目（免费档够用），记下 **Project URL** 和 **anon public key**
   （Project Settings → API）。
2. 打开 SQL Editor，把 `supabase/schema.sql` 全文粘进去执行。它会建表、触发器、`like_work`
   函数、整套 RLS，并插入第一条作品（这个站自己）。
3. 项目跑起来后，去 Authentication → Users 建一个你自己的账号（邮箱 + 密码）。这个账号就是作者，
   只有它能在 RLS 下写数据。**不要**再把账号密码写进代码。
4. 本地开发：复制 `.env.example` 为 `.env.local`，填：

   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

   没配之前站点跑的是 `src/data/seed.ts` 里的演示数据，侧栏会写「本地演示数据」，不会假装已经入库。

## 二、Vercel（托管）

项目已经推到 GitHub：<https://github.com/Wanye567/vibe-atelier>（分支 `main`，根目录就是 Vite 项目）。

- 如果 Vercel 上原来的项目还连这个仓库，推上去就会自动构建，不用手动做什么。
- 若是新建项目：Import 这个仓库 → Framework 选 **Vite** → Build `npm run build` → Output `dist`
  （`vercel.json` 里已经写了 `outputDirectory`，SPA 回退也是它负责的）。
- 环境变量（Project → Settings → Environment Variables）加这两条，回到 Production/Preview 都勾上：
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

  anon key 是公开的、受 RLS 保护的，可以放心放在前端；**service_role key 绝对不能**进这里。

## 三、域名

1. 买一个域名。国外注册商（Cloudflare Registrar / Porkbun / Namecheap）价格透明、不需要备案；
   国内注册商（阿里云/腾讯云）便宜些但要走实名和备案流程，而 Vercel 服务器在境外，备案并不适用。
2. Vercel → Project → Settings → Domains → 添加域名，Vercel 会给出**它要求的那两条记录**，照抄即可。
   常见形态：
   - `A    @      76.76.21.21`
   - `CNAME www  cname.vercel-dns.com`
   （实际值以控制台显示的为准，别照抄这份文件。）
3. 等 DNS 生效（几分钟到几小时），Vercel 会自动签 HTTPS 证书。

## 四、上线后自检

- 打开首页，左下角应显示「Supabase」而不是「本地演示数据」——这说明环境变量生效了、真连上库了。
- 直接访问 `/w/vibe-atelier` 刷新，应该正常出页面而不是 404（SPA 回退生效）。
- 手机打开，横向不应出现滚动条。
- 评论区提交一条，去 `/admin` 的评论页应看到它排在待审里；点「通过」后公开页面才出现。
- 在 `/admin` 改一篇作品（比如改一句话简介）并保存，刷新公开页面应看到改动——这次是真存进去了。

## 还没做的

- 图片上传（当前封面是程序化渐变 + 首字母）
- 评论通知（新评论需要自己打开后台看）
