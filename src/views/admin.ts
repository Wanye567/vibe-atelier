import { esc, html, qs, qsa, toast } from "../lib/dom";
import { formatDate } from "../lib/format";
import {
  listAllComments,
  listAllWorks,
  removeComment,
  removeWork,
  saveWork,
  setCommentStatus,
  supabase,
  type AdminComment,
  type CommentStatus,
  type WorkInput
} from "../data/api";
import { STATUS_LABEL, type FileNode, type LogEntry, type Snippet, type Work, type WorkStatus } from "../data/types";

const STATUSES: WorkStatus[] = ["idea", "building", "shipped", "archived"];

/**
 * 后台。两条路径：
 * - 配了 Supabase：邮箱密码登录（账号在 Supabase Auth 里建），所有写操作走 RLS；
 * - 没配：演示模式，界面完整可用，改动只在这次会话的内存里，刷新即还原。
 */
export async function adminView(): Promise<HTMLElement> {
  const client = supabase;

  if (client) {
    const { data } = await client.auth.getSession();
    if (!data.session) return loginView(client);
  }

  return dashboardView();
}

/* ------------------------------------------------------------------ 登录 */

function loginView(client: NonNullable<typeof supabase>): HTMLElement {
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
  const button = qs<HTMLButtonElement>("#loginForm button", page);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    button.disabled = true;
    note.textContent = "登录中…";
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      button.disabled = false;
      note.textContent =
        error.message === "Invalid login credentials" ? "邮箱或密码不对。" : `登录失败：${error.message}`;
      return;
    }
    // 不跳转整页：整页重载要从头下载一遍 JS、重新初始化客户端，国内网络下要好几秒
    note.textContent = "登录成功，正在打开后台…";
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

  page.dataset.title = "后台";
  return page;
}

/* ------------------------------------------------------------ 后台主界面 */

async function dashboardView(): Promise<HTMLElement> {
  const demo = !supabase;

  const page = html(`
    <article class="page admin">
      <header class="page-head">
        <p class="overline">Admin</p>
        <h1>后台</h1>
        <p>作品在这里增删改，评论在这里过审。公开页面读的就是这份数据。</p>
      </header>

      ${
        demo
          ? `<div class="admin-banner">
               <strong>演示模式</strong>
               现在没有接 Supabase，下面的改动只存在于这次会话的内存里，刷新就还原，也不会影响线上的公开页面。
             </div>`
          : ""
      }

      ${
        demo
          ? ""
          : `<div class="admin-session">
               <span id="adminEmail"></span>
               <button class="btn btn-ghost btn-sm" id="signOut" type="button">退出登录</button>
             </div>`
      }

      <div class="admin-bar">
        <div class="admin-tabs" role="tablist">
          <button class="admin-tab is-on" data-tab="works" role="tab" type="button">作品 <span id="tabWorks">0</span></button>
          <button class="admin-tab" data-tab="comments" role="tab" type="button">评论 <span id="tabComments">0</span></button>
        </div>
        <div class="admin-actions" id="adminActions"></div>
      </div>

      <section data-panel="works" id="worksPanel"></section>
      <section data-panel="comments" id="commentsPanel" hidden></section>
    </article>`);

  const worksPanel = qs<HTMLElement>("#worksPanel", page);
  const commentsPanel = qs<HTMLElement>("#commentsPanel", page);
  const actions = qs<HTMLElement>("#adminActions", page);

  if (!demo && supabase) {
    const client = supabase;
    void client.auth.getSession().then(({ data }) => {
      const email = qs<HTMLElement>("#adminEmail", page);
      if (data.session?.user.email) email.textContent = data.session.user.email;
    });

    qs<HTMLButtonElement>("#signOut", page).addEventListener("click", () => {
      void client.auth.signOut().then(() => {
        toast("已退出");
        window.dispatchEvent(new PopStateEvent("popstate"));
      });
    });
  }

  let works: Work[] = [];
  let comments: AdminComment[] = [];

  /* ---------------- 标签切换 ---------------- */

  for (const tab of qsa<HTMLButtonElement>(".admin-tab", page)) {
    tab.addEventListener("click", () => {
      for (const other of qsa<HTMLButtonElement>(".admin-tab", page)) {
        other.classList.toggle("is-on", other === tab);
      }
      const name = tab.dataset.tab;
      worksPanel.hidden = name !== "works";
      commentsPanel.hidden = name !== "comments";
      actions.innerHTML = "";
      if (name === "works") renderWorks();
      else renderComments();
    });
  }

  /* ---------------- 作品 ---------------- */

  function renderWorks(): void {
    const list = html(`
      <div class="admin-works">
        <div class="admin-toolbar">
          <p class="admin-hint">共 ${works.length} 个，其中 ${works.filter((work) => work.published).length} 个已发布。</p>
          <button class="btn btn-sm" id="newWork" type="button">新建作品</button>
        </div>
        <div class="admin-list" id="workRows"></div>
        <div id="workEditor"></div>
      </div>`);

    const rows = qs<HTMLElement>("#workRows", list);
    const editor = qs<HTMLElement>("#workEditor", list);

    qs<HTMLButtonElement>("#newWork", list).addEventListener("click", () => openEditor(null, editor));

    if (!works.length) {
      rows.innerHTML = `<p class="empty">还没有作品。点「新建作品」写第一个。</p>`;
    }

    for (const work of works) {
      const row = html(`
        <div class="admin-row">
          <div class="admin-row-main">
            <div class="admin-row-title">
              <strong>${esc(work.title)}</strong>
              <span class="chip">${esc(work.slug)}</span>
              <span class="status" data-status="${work.status}">${STATUS_LABEL[work.status]}</span>
              ${work.published ? "" : `<span class="chip chip-accent">草稿</span>`}
            </div>
            <p class="admin-row-sub">
              更新于 ${formatDate(work.updatedAt.slice(0, 10))}${
                work.commentCount ? ` · ${work.commentCount} 条评论` : ""
              }${work.featured ? " · 首页置顶" : ""}
            </p>
          </div>
          <div class="admin-row-actions">
            <a class="btn btn-ghost btn-sm" href="/w/${esc(work.slug)}" data-link>查看</a>
            <button class="btn btn-ghost btn-sm" data-edit type="button">编辑</button>
            <button class="btn btn-ghost btn-sm" data-del type="button">删除</button>
          </div>
        </div>`);

      qs<HTMLButtonElement>("[data-edit]", row).addEventListener("click", () => openEditor(work, editor));
      qs<HTMLButtonElement>("[data-del]", row).addEventListener("click", async () => {
        if (!confirm(`删掉「${work.title}」？它的评论区也会一起没掉，删了不能恢复。`)) return;
        try {
          await removeWork(work.id);
          toast("已删除");
          await reload();
        } catch (error) {
          toast(error instanceof Error ? error.message : "删除失败");
        }
      });
      rows.append(row);
    }

    worksPanel.replaceChildren(list);
  }

  /* ---------------- 作品编辑表单 ---------------- */

  function openEditor(work: Work | null, host: HTMLElement): void {
    const value = work ?? null;
    const form = html(`
      <form class="card admin-editor" id="workForm">
        <div class="admin-editor-head">
          <h2>${value ? "编辑作品" : "新建作品"}</h2>
          <button class="btn btn-ghost btn-sm" id="closeEditor" type="button">收起</button>
        </div>

        <div class="field-grid">
          <div class="field field-wide">
            <label for="f-title">标题</label>
            <input id="f-title" name="title" required value="${esc(value?.title ?? "")}" placeholder="比如：Vibe Atelier" />
          </div>
          <div class="field">
            <label for="f-slug">slug（地址里的名字）</label>
            <input id="f-slug" name="slug" required value="${esc(value?.slug ?? "")}" placeholder="vibe-atelier" />
            <p class="form-note">只能小写字母、数字和连字符，发布后改它等于换了网址。</p>
          </div>
          <div class="field">
            <label for="f-status">状态</label>
            <select id="f-status" name="status">
              ${STATUSES.map(
                (status) =>
                  `<option value="${status}"${value?.status === status ? " selected" : ""}>${STATUS_LABEL[status]}</option>`
              ).join("")}
            </select>
          </div>
          <div class="field field-wide">
            <label for="f-summary">一句话简介</label>
            <input id="f-summary" name="summary" value="${esc(value?.summary ?? "")}" placeholder="它是干什么的，一句话。" />
          </div>
          <div class="field">
            <label for="f-demo">演示地址</label>
            <input id="f-demo" name="demoUrl" type="url" value="${esc(value?.demoUrl ?? "")}" placeholder="https://" />
          </div>
          <div class="field">
            <label for="f-repo">源码地址</label>
            <input id="f-repo" name="repoUrl" type="url" value="${esc(value?.repoUrl ?? "")}" placeholder="https://github.com/..." />
          </div>
          <div class="field">
            <label for="f-started">开始日期</label>
            <input id="f-started" name="startedOn" type="date" value="${esc(value?.startedOn ?? "")}" />
          </div>
          <div class="field">
            <label for="f-shipped">上线日期</label>
            <input id="f-shipped" name="shippedOn" type="date" value="${esc(value?.shippedOn ?? "")}" />
          </div>
          <div class="field">
            <label for="f-tags">标签</label>
            <input id="f-tags" name="tags" value="${esc((value?.tags ?? []).join(", "))}" placeholder="个人站, 作品集" />
            <p class="form-note">逗号分隔。</p>
          </div>
          <div class="field">
            <label for="f-stack">技术栈</label>
            <input id="f-stack" name="stack" value="${esc((value?.stack ?? []).join(", "))}" placeholder="TypeScript, Vite" />
            <p class="form-note">逗号分隔。</p>
          </div>
          <div class="field">
            <label for="f-cover">封面图地址</label>
            <input id="f-cover" name="coverUrl" type="url" value="${esc(value?.coverUrl ?? "")}" placeholder="留空就用程序生成的色块" />
          </div>
          <div class="field">
            <label for="f-sort">排序</label>
            <input id="f-sort" name="sortOrder" type="number" value="${value?.sortOrder ?? 0}" />
            <p class="form-note">数字小的排前面。</p>
          </div>
          <div class="field field-flags">
            <label class="check">
              <input type="checkbox" name="published"${value?.published ? " checked" : ""} />
              发布（取消勾选就是草稿，公开页面看不到）
            </label>
            <label class="check">
              <input type="checkbox" name="featured"${value?.featured ? " checked" : ""} />
              放到首页「现在在做」
            </label>
          </div>
        </div>

        <div class="field">
          <label for="f-readme">正文（Markdown）</label>
          <textarea id="f-readme" name="readme" rows="14" placeholder="## 它是怎么来的&#10;&#10;写清楚为什么做、怎么做、卡在哪。">${esc(
            value?.readme ?? ""
          )}</textarea>
        </div>

        <details class="admin-advanced">
          <summary>时间线 / 代码片段 / 文件树（JSON）</summary>
          <p class="form-note">留空就是没有。格式照下面两行写，写错了会提示，不会存进去。</p>
          <div class="field">
            <label for="f-timeline">时间线</label>
            <textarea id="f-timeline" name="timeline" rows="6" spellcheck="false" placeholder='[{"date":"2026-07-18","title":"有个想法","body":"想做一个能一直用的作品集"}]'>${esc(
              JSON.stringify(value?.timeline ?? [], null, 2)
            )}</textarea>
          </div>
          <div class="field">
            <label for="f-snippets">代码片段</label>
            <textarea id="f-snippets" name="snippets" rows="6" spellcheck="false" placeholder='[{"name":"src/main.ts","lang":"ts","code":"..."}]'>${esc(
              JSON.stringify(value?.snippets ?? [], null, 2)
            )}</textarea>
          </div>
          <div class="field">
            <label for="f-tree">文件树</label>
            <textarea id="f-tree" name="fileTree" rows="6" spellcheck="false" placeholder='[{"name":"src","kind":"dir","children":[{"name":"main.ts","kind":"file"}]}]'>${esc(
              JSON.stringify(value?.fileTree ?? [], null, 2)
            )}</textarea>
          </div>
        </details>

        <div class="admin-editor-foot">
          <button class="btn btn-sm" id="saveWork" type="submit">保存</button>
          <p class="form-note" id="editorNote"></p>
        </div>
      </form>`);

    const formEl = form as HTMLFormElement;
    const note = qs<HTMLElement>("#editorNote", form);
    const saveButton = qs<HTMLButtonElement>("#saveWork", form);

    qs<HTMLButtonElement>("#closeEditor", form).addEventListener("click", () => host.replaceChildren());

    formEl.addEventListener("submit", async (event) => {
      event.preventDefault();
      note.textContent = "";

      let input: WorkInput;
      try {
        input = readForm(formEl, value);
      } catch (error) {
        note.textContent = error instanceof Error ? error.message : "表单里有写错的地方";
        return;
      }

      saveButton.disabled = true;
      note.textContent = "保存中…";
      try {
        await saveWork(input, value?.id);
        toast("已保存");
        await reload();
      } catch (error) {
        saveButton.disabled = false;
        note.textContent = error instanceof Error ? error.message : "保存失败";
      }
    });

    host.replaceChildren(form);
    formEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------- 评论 ---------------- */

  function renderComments(): void {
    const pending = comments.filter((comment) => comment.status === "pending").length;
    const list = html(`
      <div class="admin-comments">
        <div class="admin-toolbar">
          <p class="admin-hint">
            待审 ${pending} 条 · 已通过 ${comments.filter((c) => c.status === "approved").length} 条 · 挡掉 ${
              comments.filter((c) => c.status === "spam").length
            } 条
          </p>
          <button class="btn btn-ghost btn-sm" id="refreshComments" type="button">刷新</button>
        </div>
        <div class="admin-list" id="commentRows"></div>
      </div>`);

    qs<HTMLButtonElement>("#refreshComments", list).addEventListener("click", () => void reload());

    const rows = qs<HTMLElement>("#commentRows", list);

    if (!comments.length) {
      rows.innerHTML = `<p class="empty">还没有评论。别人在「评论」页留言后会出现在这里。</p>`;
    }

    const order: Record<CommentStatus, number> = { pending: 0, approved: 1, spam: 2 };
    for (const comment of comments.slice().sort((a, b) => order[a.status] - order[b.status])) {
      const row = html(`
        <div class="admin-row admin-row-comment">
          <div class="admin-row-main">
            <div class="admin-row-title">
              <strong>${esc(comment.author)}</strong>
              <span class="chip">${esc(comment.workTitle ?? "（作品已删除）")}</span>
              <span class="chip${
                comment.status === "approved" ? " chip-accent" : ""
              }">${comment.status === "pending" ? "待审" : comment.status === "approved" ? "已通过" : "已挡"}</span>
              <span class="admin-row-sub">${formatDate(comment.createdAt.slice(0, 10))}</span>
            </div>
            <p class="comment-body">${esc(comment.body)}</p>
          </div>
          <div class="admin-row-actions">
            ${
              comment.status === "approved"
                ? `<button class="btn btn-ghost btn-sm" data-pending type="button">收回</button>`
                : `<button class="btn btn-sm" data-approve type="button">通过</button>`
            }
            ${
              comment.status === "spam"
                ? ""
                : `<button class="btn btn-ghost btn-sm" data-spam type="button">挡掉</button>`
            }
            <button class="btn btn-ghost btn-sm" data-del type="button">删除</button>
          </div>
        </div>`);

      const act = async (run: () => Promise<void>, message: string) => {
        try {
          await run();
          toast(message);
          await reload();
        } catch (error) {
          toast(error instanceof Error ? error.message : "操作失败");
        }
      };

      row.querySelector<HTMLButtonElement>("[data-approve]")?.addEventListener("click", () =>
        act(() => setCommentStatus(comment.id, "approved"), "已通过，公开页面现在能看到了")
      );
      row.querySelector<HTMLButtonElement>("[data-pending]")?.addEventListener("click", () =>
        act(() => setCommentStatus(comment.id, "pending"), "已收回，重新进待审")
      );
      row.querySelector<HTMLButtonElement>("[data-spam]")?.addEventListener("click", () =>
        act(() => setCommentStatus(comment.id, "spam"), "已挡掉")
      );
      row.querySelector<HTMLButtonElement>("[data-del]")?.addEventListener("click", () => {
        if (!confirm("删掉这条评论？删了不能恢复。")) return;
        void act(() => removeComment(comment.id), "已删除");
      });

      rows.append(row);
    }

    commentsPanel.replaceChildren(list);
  }

  /* ---------------- 读数据 ---------------- */

  async function reload(): Promise<void> {
    try {
      [works, comments] = await Promise.all([listAllWorks(), listAllComments()]);
    } catch (error) {
      worksPanel.replaceChildren(
        html(`<p class="empty">读取失败：${esc(error instanceof Error ? error.message : "未知错误")}</p>`)
      );
      return;
    }

    qs<HTMLElement>("#tabWorks", page).textContent = String(works.length);
    qs<HTMLElement>("#tabComments", page).textContent = String(
      comments.filter((comment) => comment.status === "pending").length
    );

    renderWorks();
    if (!commentsPanel.hidden) renderComments();
  }

  page.dataset.title = "后台";
  await reload();
  return page;
}

/* ---------------------------------------------------------------- 表单读取 */

function splitList(raw: string): string[] {
  return raw
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function textOf(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) return field.value;
  // 状态是 <select>，漏掉它会让每次保存都把状态写回「想法」
  if (field instanceof HTMLSelectElement) return field.value;
  return "";
}

function boolOf(form: HTMLFormElement, name: string): boolean {
  const field = form.elements.namedItem(name);
  return field instanceof HTMLInputElement ? field.checked : false;
}

function parseJsonArray<T>(raw: string, label: string): T[] {
  const text = raw.trim();
  if (!text) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${label}不是合法的 JSON`);
  }
  if (!Array.isArray(parsed)) throw new Error(`${label}需要是一个数组，比如 [ ... ]`);
  return parsed as T[];
}

function readForm(form: HTMLFormElement, previous: Work | null): WorkInput {
  const sortRaw = Number(textOf(form, "sortOrder"));

  return {
    title: textOf(form, "title"),
    slug: textOf(form, "slug"),
    status: (textOf(form, "status") || "idea") as WorkStatus,
    summary: textOf(form, "summary").trim(),
    demoUrl: textOf(form, "demoUrl").trim() || null,
    repoUrl: textOf(form, "repoUrl").trim() || null,
    startedOn: textOf(form, "startedOn") || null,
    shippedOn: textOf(form, "shippedOn") || null,
    tags: splitList(textOf(form, "tags")),
    stack: splitList(textOf(form, "stack")),
    coverUrl: textOf(form, "coverUrl").trim() || null,
    sortOrder: Number.isFinite(sortRaw) ? Math.trunc(sortRaw) : 0,
    published: boolOf(form, "published"),
    featured: boolOf(form, "featured"),
    readme: textOf(form, "readme"),
    timeline: parseJsonArray<LogEntry>(textOf(form, "timeline"), "时间线"),
    snippets: parseJsonArray<Snippet>(textOf(form, "snippets"), "代码片段"),
    fileTree: parseJsonArray<FileNode>(textOf(form, "fileTree"), "文件树"),
    ...(previous ? {} : {})
  };
}
