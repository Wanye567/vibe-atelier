import { esc, html, qs, toast } from "../lib/dom";
import { supabase } from "../data/api";

/**
 * 后台入口。这一版先只做到"能登录"：
 * 作品编辑器、评论审核放在下一步，等数据库接上之后再一起做，
 * 不在这里假装能用。
 */
export async function adminView(): Promise<HTMLElement> {
  const client = supabase;

  if (!client) {
    const page = html(`
      <article class="page">
        <header class="page-head">
          <p class="overline">Admin</p>
          <h1>后台还没接上</h1>
          <p>站点现在跑在本地演示数据上，改动不会保存，所以先不开放编辑。</p>
        </header>

        <div class="card admin-card">
          <h2 style="font-size:1rem">接上数据库只要三步</h2>
          <ol style="padding-left:1.2em;font-size:.9rem;line-height:1.9;color:var(--muted)">
            <li>在 Supabase 建一个项目</li>
            <li>把仓库里的 <code>supabase/schema.sql</code> 粘进 SQL Editor 执行</li>
            <li>把项目 URL 和 anon key 写进 <code>.env.local</code>，重新构建</li>
          </ol>
          <p class="form-note">详细步骤写在 README.md 里。</p>
        </div>
      </article>`);
    page.dataset.title = "后台";
    return page;
  }

  const { data } = await client.auth.getSession();
  const session = data.session;

  if (session) {
    const page = html(`
      <article class="page">
        <header class="page-head">
          <p class="overline">Admin</p>
          <h1>已登录</h1>
          <p>${esc(session.user.email ?? "")}</p>
        </header>
        <div class="card admin-card">
          <p style="font-size:.92rem;color:var(--muted)">
            作品编辑器和评论审核还没写，下一步做。数据库已经接上了，这一版的内容都来自真表。
          </p>
          <button class="btn btn-ghost btn-sm" id="signOut" type="button">退出登录</button>
        </div>
      </article>`);

    qs<HTMLButtonElement>("#signOut", page).addEventListener("click", async () => {
      await client.auth.signOut();
      toast("已退出");
      location.reload();
    });

    page.dataset.title = "后台";
    return page;
  }

  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">Admin</p>
        <h1>登录</h1>
        <p>作者本人才能进。账号在 Supabase Auth 里建，代码里不存密码。</p>
      </header>

      <form class="card admin-card" id="loginForm">
        <div class="field">
          <label for="email">邮箱</label>
          <input id="email" name="email" type="email" autocomplete="username" required />
        </div>
        <div class="field">
          <label for="password">密码</label>
          <input id="password" name="password" type="password" autocomplete="current-password" required />
        </div>
        <button class="btn btn-sm" type="submit">登录</button>
        <p class="form-note" id="loginNote"></p>
      </form>
    </article>`);

  const form = qs<HTMLFormElement>("#loginForm", page);
  const note = qs<HTMLElement>("#loginNote", page);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");

    note.textContent = "登录中…";
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      note.textContent = "邮箱或密码不对。";
      return;
    }
    location.reload();
  });

  page.dataset.title = "后台";
  return page;
}
