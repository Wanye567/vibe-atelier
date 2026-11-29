import { esc, html, qs, toast } from "../lib/dom";
import { formatDate, formatShortDate, monogram } from "../lib/format";
import { externalizeLinks, renderMarkdown } from "../lib/markdown";
import { getWork, hasLiked, likeWork, listCommentsForWork } from "../data/api";
import { coverStyle, fileTreeMarkup, snippetBlock, statusTag } from "../components/bits";
import { STATUS_LABEL } from "../data/types";

function notFound(): HTMLElement {
  return html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">404</p>
        <h1>这个作品不在了</h1>
        <p>可能改名了，也可能还没公开。</p>
      </header>
      <a class="btn btn-sm" href="/works" data-link>回到作品列表</a>
    </article>`);
}

export async function workView(slug: string): Promise<HTMLElement> {
  const work = await getWork(slug);
  if (!work) return notFound();

  const comments = await listCommentsForWork(work.id);

  const page = html(`
    <article class="page">
      <div class="detail-cover" style="${coverStyle(work)}">
        ${
          work.coverUrl
            ? `<img src="${esc(work.coverUrl)}" alt="${esc(work.title)} 封面" />`
            : `<span class="cover-mono">${esc(monogram(work.title))}</span>`
        }
      </div>

      <header class="detail-head">
        <div class="meta-row">
          ${statusTag(work)}
          <span class="meta-item"><strong>${esc(formatDate(work.startedOn))}</strong> 开始</span>
          ${work.shippedOn ? `<span class="meta-item"><strong>${esc(formatDate(work.shippedOn))}</strong> 上线</span>` : ""}
          ${work.likes > 0 ? `<span class="meta-item" id="likeMeta">${work.likes} 人喜欢</span>` : `<span class="meta-item" id="likeMeta" hidden></span>`}
        </div>
        <h1 class="detail-title">${esc(work.title)}</h1>
        <p class="detail-summary">${esc(work.summary)}</p>
        <div class="chip-row">
          ${work.tags.map((tag) => `<span class="chip chip-accent">${esc(tag)}</span>`).join("")}
        </div>
        <div class="featured-foot">
          ${
            work.demoUrl
              ? `<a class="btn btn-sm" href="${esc(work.demoUrl)}" target="_blank" rel="noopener noreferrer">打开网站 ↗</a>`
              : ""
          }
          ${
            work.repoUrl
              ? `<a class="btn btn-ghost btn-sm" href="${esc(work.repoUrl)}" target="_blank" rel="noopener noreferrer">源码</a>`
              : ""
          }
          <button class="btn btn-ghost btn-sm" id="likeBtn" type="button">♡ 喜欢</button>
        </div>
      </header>

      <div class="detail-grid">
        <div>
          ${
            work.readme
              ? `<section>
                   <h2 class="block-title">关于这个项目</h2>
                   <div class="prose" id="readme">${renderMarkdown(work.readme)}</div>
                 </section>`
              : ""
          }

          ${
            work.timeline.length > 0
              ? `<section class="detail-section">
                   <h2 class="block-title">制作过程</h2>
                   <div class="timeline">
                     ${work.timeline
                       .slice()
                       .sort((a, b) => a.date.localeCompare(b.date))
                       .map(
                         (entry) => `
                       <div class="tl-item">
                         <p class="tl-date">${esc(formatShortDate(entry.date))} · ${esc(entry.date.slice(0, 4))}</p>
                         <p class="tl-title">${esc(entry.title)}</p>
                         ${entry.body ? `<p class="tl-body">${esc(entry.body)}</p>` : ""}
                       </div>`
                       )
                       .join("")}
                   </div>
                 </section>`
              : ""
          }

          ${
            work.snippets.length > 0
              ? `<section class="detail-section">
                   <h2 class="block-title">关键代码</h2>
                   <div style="display:grid;gap:14px" id="snippets"></div>
                 </section>`
              : ""
          }

          <section class="detail-section">
            <h2 class="block-title">评论 ${comments.length > 0 ? `(${comments.length})` : ""}</h2>
            <div id="commentList">
              ${
                comments.length === 0
                  ? `<p class="empty">还没有评论。想说点什么，去 <a href="/feedback?work=${esc(work.slug)}" data-link style="color:var(--accent-deep)">评论区</a> 留一句。</p>`
                  : comments
                      .map(
                        (comment) => `
                    <div class="comment">
                      <div class="comment-meta">
                        <span class="comment-author">${esc(comment.author)}</span>
                        <span>${esc(formatDate(comment.createdAt))}</span>
                      </div>
                      <p class="comment-body">${esc(comment.body)}</p>
                    </div>`
                      )
                      .join("")
              }
            </div>
          </section>
        </div>

        <aside class="aside-stack">
          <div class="aside-block">
            <h3>信息</h3>
            <div class="meta-row" style="gap:6px;flex-direction:column;align-items:flex-start">
              <span>状态 · <strong>${esc(STATUS_LABEL[work.status])}</strong></span>
              <span>开始 · <strong>${esc(formatDate(work.startedOn))}</strong></span>
              ${work.shippedOn ? `<span>上线 · <strong>${esc(formatDate(work.shippedOn))}</strong></span>` : ""}
              <span>更新 · <strong>${esc(formatDate(work.updatedAt))}</strong></span>
            </div>
          </div>

          ${
            work.stack.length > 0
              ? `<div class="aside-block">
                   <h3>技术栈</h3>
                   <div class="stack-list">
                     ${work.stack.map((item) => `<span class="chip">${esc(item)}</span>`).join("")}
                   </div>
                 </div>`
              : ""
          }

          ${
            work.fileTree.length > 0
              ? `<div class="aside-block">
                   <h3>文件结构</h3>
                   ${fileTreeMarkup(work.fileTree)}
                 </div>`
              : ""
          }
        </aside>
      </div>
    </article>`);

  // 代码块要挂复制按钮，逐个插入
  const snippetHost = page.querySelector<HTMLElement>("#snippets");
  if (snippetHost) {
    for (const snippet of work.snippets) snippetHost.append(snippetBlock(snippet));
  }

  const readme = page.querySelector<HTMLElement>("#readme");
  if (readme) externalizeLinks(readme);

  // 点赞
  const likeBtn = qs<HTMLButtonElement>("#likeBtn", page);
  const likeMeta = page.querySelector<HTMLElement>("#likeMeta");
  if (hasLiked(work.slug)) {
    likeBtn.textContent = "♥ 已喜欢";
    likeBtn.disabled = true;
  }
  likeBtn.addEventListener("click", async () => {
    likeBtn.disabled = true;
    const next = await likeWork(work);
    likeBtn.textContent = "♥ 已喜欢";
    if (likeMeta) {
      likeMeta.hidden = false;
      likeMeta.textContent = `${next} 人喜欢`;
    }
    toast("谢谢，记下了");
  });

  page.dataset.title = work.title;
  return page;
}
