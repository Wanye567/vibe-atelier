import { esc, html, qs, toast } from "../lib/dom";
import { formatDate } from "../lib/format";
import { listComments, listWorks, submitComment } from "../data/api";
import type { Comment, Work } from "../data/types";

function commentMarkup(comment: Comment): string {
  const origin = comment.workSlug
    ? ` <a href="/w/${esc(comment.workSlug)}" data-link style="color:var(--accent-deep)">${esc(comment.workTitle ?? "作品")}</a>`
    : "";
  return `
    <div class="comment">
      <div class="comment-meta">
        <span class="comment-author">${esc(comment.author)}</span>
        <span>${esc(formatDate(comment.createdAt))}</span>
        <span>·</span>
        <span>${origin}</span>
      </div>
      <p class="comment-body">${esc(comment.body)}</p>
    </div>`;
}

export async function feedbackView(): Promise<HTMLElement> {
  const [works, comments] = await Promise.all([listWorks(), listComments(30)]);
  const preselect = new URLSearchParams(location.search).get("work") ?? "";
  const active: Work | undefined = works.find((work) => work.slug === preselect) ?? works[0];

  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">Feedback</p>
        <h1>评论</h1>
        <p>用得不对劲、哪里看不懂、想加什么，都可以写在这里。评论会先经过审核再显示。</p>
      </header>

      <div class="feedback-grid">
        <form class="card form-card" id="commentForm">
          <h2>说点什么</h2>

          <div class="field">
            <label for="commentWork">关于哪个作品</label>
            <select id="commentWork" name="work">
              ${works
                .map(
                  (work) =>
                    `<option value="${esc(work.id)}"${work.id === active?.id ? " selected" : ""}>${esc(work.title)}</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="field">
            <label for="commentAuthor">怎么称呼你</label>
            <input id="commentAuthor" name="author" maxlength="40" placeholder="留空就是匿名" />
          </div>

          <div class="field">
            <label for="commentBody">内容</label>
            <textarea id="commentBody" name="body" maxlength="2000" placeholder="具体一点更好，比如你在哪一步卡住了"></textarea>
          </div>

          <div class="field" style="grid-template-columns:auto 1fr;align-items:center;gap:12px">
            <button class="btn btn-sm btn-accent" type="submit">提交</button>
            <p class="form-note" id="formNote">提交后需要审核，通过了才会出现在这里。</p>
          </div>
        </form>

        <section class="card comment-card">
          <h2 class="block-title">最近的评论 ${comments.length > 0 ? `(${comments.length})` : ""}</h2>
          <div id="commentList">
            ${
              comments.length === 0
                ? `<p class="empty">还没有评论。你的第一条会出现在这里。</p>`
                : comments.map(commentMarkup).join("")
            }
          </div>
        </section>
      </div>
    </article>`);

  const form = qs<HTMLFormElement>("#commentForm", page);
  const note = qs<HTMLElement>("#formNote", page);
  const list = qs<HTMLElement>("#commentList", page);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const workId = String(data.get("work") ?? "");
    const author = String(data.get("author") ?? "");
    const body = String(data.get("body") ?? "");

    if (!body.trim()) {
      toast("先写点内容");
      return;
    }

    const submitBtn = qs<HTMLButtonElement>("button[type=submit]", form);
    submitBtn.disabled = true;
    submitBtn.textContent = "提交中…";

    try {
      const result = await submitComment({ workId, author, body });
      form.reset();
      note.textContent = result.pending
        ? "已提交，审核通过后会显示。"
        : "已提交（演示模式下直接显示）。";

      if (!result.pending) {
        const target = works.find((work) => work.id === workId);
        const comment: Comment = {
          id: crypto.randomUUID(),
          workId,
          author: author.trim() || "匿名",
          body: body.trim(),
          createdAt: new Date().toISOString(),
          workTitle: target?.title,
          workSlug: target?.slug
        };
        const placeholder = list.querySelector(".empty");
        if (placeholder) placeholder.remove();
        list.insertAdjacentHTML("afterbegin", commentMarkup(comment));
      }
      toast("收到了");
    } catch (error) {
      note.textContent = error instanceof Error ? error.message : "提交失败";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "提交";
    }
  });

  page.dataset.title = "评论";
  return page;
}
