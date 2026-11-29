import { html } from "../lib/dom";
import { AUTHOR, SITE_NAME } from "../config";

export async function aboutView(): Promise<HTMLElement> {
  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">About</p>
        <h1>关于</h1>
        <p>这个站是做什么的，以及它是怎么搭起来的。</p>
      </header>

      <div class="about-grid">
        <div class="prose">
          <h2>这是什么</h2>
          <p>
            ${SITE_NAME} 是我自己的创作记录站。一个项目做完之后，除了成品链接，
            我还会留下三样东西：为什么做它、过程中改过什么、以及真正写下的那几行代码。
          </p>
          <p>
            很多作品集只放结果，看起来每个项目都是一次做对的。实际不是。
            第一版通常很难看，第二版会推翻一半，第三版才知道自己在做什么。
            这个站想记录的是后面这个过程。
          </p>

          <h2>名字</h2>
          <p>
            <strong>vibe coding</strong> 指用自然语言把想要的东西描述清楚，让 AI 一起写代码；
            <strong>atelier</strong> 是工作室的意思。合起来就是「用对话把想法做成东西的地方」。
          </p>

          <h2>这个站怎么搭的</h2>
          <p>
            前端是 Vite + 原生 TypeScript，没有用框架；页面是客户端渲染的，
            靠 <code>vercel.json</code> 里的 rewrite 把路由交回 <code>index.html</code>。
            数据放在 Supabase 的 Postgres 里，登录、评论、点赞都走真接口，
            不再是写死在 JS 里的假数据。
          </p>
          <p>
            样式按 tokens / base / layout / components / views 五层拆开，没有 <code>!important</code>。
          </p>

          <h2>联系</h2>
          <p>
            GitHub：<a href="https://github.com/Wanye567" target="_blank" rel="noopener noreferrer">Wanye567</a>。
            想聊某个项目，直接去 <a href="/feedback" data-link>评论区</a> 留言。
          </p>
        </div>

        <aside class="aside-stack">
          <div class="aside-block">
            <h3>作者</h3>
            <p style="font-size:.9rem;color:var(--text)">${AUTHOR}</p>
          </div>
          <div class="aside-block">
            <h3>常用</h3>
            <div class="stack-list">
              <span class="chip">TypeScript</span>
              <span class="chip">Vite</span>
              <span class="chip">Supabase</span>
              <span class="chip">Vercel</span>
            </div>
          </div>
          <div class="aside-block">
            <h3>版本</h3>
            <p style="font-size:.84rem;color:var(--muted)">
              v2 · 2026.11<br />
              第一版是 2026 年暑假的单文件静态站。
            </p>
          </div>
        </aside>
      </div>
    </article>`);

  page.dataset.title = "关于";
  return page;
}
