-- Vibe Atelier · 数据库结构
-- 在 Supabase 控制台 → SQL Editor 里整段执行即可。

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- works
create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title       text not null,
  summary     text not null default '',
  readme      text not null default '',
  cover_url   text,
  tags        text[] not null default '{}',
  stack       text[] not null default '{}',
  status      text not null default 'idea'
              check (status in ('idea', 'building', 'shipped', 'archived')),
  demo_url    text,
  repo_url    text,
  started_on  date,
  shipped_on  date,
  featured    boolean not null default false,
  published   boolean not null default false,
  sort_order  int not null default 0,
  snippets    jsonb not null default '[]'::jsonb,
  timeline    jsonb not null default '[]'::jsonb,
  file_tree   jsonb not null default '[]'::jsonb,
  likes       int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists works_public_idx on public.works (published, sort_order);

-- ---------------------------------------------------------------- comments
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  work_id    uuid not null references public.works (id) on delete cascade,
  author     text not null default '匿名' check (char_length(author) <= 40),
  body       text not null check (char_length(body) between 1 and 2000),
  status     text not null default 'pending'
             check (status in ('pending', 'approved', 'spam')),
  created_at timestamptz not null default now()
);

create index if not exists comments_work_idx
  on public.comments (work_id, status, created_at desc);

-- ---------------------------------------------------------------- updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists works_touch on public.works;
create trigger works_touch
  before update on public.works
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- likes
-- 只允许"加一"，不开放 works 的写权限，避免有人把点赞数改成 9999
create or replace function public.like_work(work_slug text)
returns int
language sql
security definer
set search_path = public
as $$
  update works
     set likes = likes + 1
   where slug = work_slug
     and published
  returning likes;
$$;

grant execute on function public.like_work(text) to anon, authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.works    enable row level security;
alter table public.comments enable row level security;

-- 作品：所有人只能读已发布的；登录作者读写全部
drop policy if exists "works read published" on public.works;
create policy "works read published" on public.works
  for select using (published or auth.uid() is not null);

drop policy if exists "works write owner" on public.works;
create policy "works write owner" on public.works
  for all to authenticated using (true) with check (true);

-- 评论：公开只读 approved；登录作者可读全部、可改状态
drop policy if exists "comments read approved" on public.comments;
create policy "comments read approved" on public.comments
  for select using (status = 'approved' or auth.uid() is not null);

drop policy if exists "comments insert pending" on public.comments;
create policy "comments insert pending" on public.comments
  for insert to anon, authenticated
  with check (status = 'pending');

drop policy if exists "comments moderate owner" on public.comments;
create policy "comments moderate owner" on public.comments
  for update to authenticated using (true) with check (true);

drop policy if exists "comments delete owner" on public.comments;
create policy "comments delete owner" on public.comments
  for delete to authenticated using (true);

-- ---------------------------------------------------------------- 表级授权
-- RLS 只管"哪些行能看"，管不了"这张表让不让碰"。新项目不会自动给 anon 发通行证，
-- 少了这段，前端会拿到 42501 permission denied for table works。
grant usage on schema public to anon, authenticated;

grant select on public.works to anon;
grant select, insert, update, delete on public.works to authenticated;

grant select on public.comments to anon;
grant select, insert on public.comments to anon;
grant select, insert, update, delete on public.comments to authenticated;

-- ---------------------------------------------------------------- 第一条作品
-- 执行前把 demo 链接改成你自己的，slug 不要改（详情页路由是 /w/<slug>）
insert into public.works (
  slug, title, summary, readme, tags, stack, status,
  demo_url, started_on, shipped_on, featured, published, sort_order
) values (
  'vibe-atelier',
  'Vibe Atelier',
  '一个把作品、制作过程和关键代码放在一起的个人创作记录站。',
  '## 这个站是干什么的
把做过的项目、当时怎么想的、以及真正写过的那几行代码放在一起。',
  array['个人站', '作品集', 'Vibe Coding'],
  array['TypeScript', 'Vite', 'Supabase', 'Vercel'],
  'building',
  'https://vibe-atelier.vercel.app',
  '2026-07-18',
  '2026-08-01',
  true,
  true,
  0
)
on conflict (slug) do nothing;
