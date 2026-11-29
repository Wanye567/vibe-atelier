import { esc, html } from "../lib/dom";
import { formatDate } from "../lib/format";
import { listLog } from "../data/api";

export async function processView(): Promise<HTMLElement> {
  const log = await listLog(80);

  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">Process</p>
        <h1>制作过程</h1>
        <p>按时间倒序记录每个项目做到哪一步、卡在哪里、后来怎么改的。</p>
      </header>

      <div class="log-list-page" style="margin-top:26px">
        ${
          log.length === 0
            ? `<p class="empty">还没有过程记录。</p>`
            : log
                .map(
                  (entry) => `
              <div class="log-entry">
                <div class="log-date">${esc(formatDate(entry.date))}</div>
                <div>
                  <p class="log-title">${esc(entry.title)}</p>
                  ${entry.body ? `<p class="log-body">${esc(entry.body)}</p>` : ""}
                  <a class="log-work" href="/w/${esc(entry.workSlug)}" data-link>→ ${esc(entry.workTitle)}</a>
                </div>
              </div>`
                )
                .join("")
        }
      </div>
    </article>`);

  page.dataset.title = "制作过程";
  return page;
}
