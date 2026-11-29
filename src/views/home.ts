import { esc, html, qsa } from "../lib/dom";
import { formatDate, formatShortDate } from "../lib/format";
import { listLog, listWorks } from "../data/api";
import { STATUS_LABEL } from "../data/types";
import { coverContent, coverStyle, workCard } from "../components/bits";

export async function homeView(): Promise<HTMLElement> {
  const [works, log] = await Promise.all([listWorks(), listLog(4)]);
  const featured = works.find((work) => work.featured) ?? works[0];
  const shipped = works.filter((work) => work.status === "shipped").length;
  const comments = works.reduce((sum, work) => sum + work.commentCount, 0);

  const page = html(`
    <article class="page">
      <header class="hero">
        <div class="hero-top">
          <div class="hero-avatar">AY</div>
          <p class="hero-kicker">Vibe Coding 创作记录</p>
        </div>
        <h1 class="hero-title">做出来，<br />再<em>讲清楚</em>怎么做的。</h1>
        <p class="hero-lede">
          这里放我做过的项目：成品、过程中的判断，以及真正写过的那几行代码。
          第一个作品就是这个站自己。
        </p>
        <div class="stat-row">
          <div><p class="stat-num">${works.length}</p><p class="stat-label">个项目</p></div>
          <div><p class="stat-num">${shipped}</p><p class="stat-label">已上线</p></div>
          <div><p class="stat-num">${comments}</p><p class="stat-label">条评论</p></div>
        </div>
      </header>

      ${
        featured
          ? `<section class="section">
              <div class="section-head">
                <div>
                  <p class="overline">Now</p>
                  <h2 class="section-title">现在在做</h2>
                </div>
                <span class="status" data-status="${featured.status}">${STATUS_LABEL[featured.status]}</span>
              </div>
              <a class="card featured" href="/w/${esc(featured.slug)}" data-link>
                <div class="cover" style="${coverStyle(featured)}">${coverContent(featured)}</div>
                <div class="featured-body">
                  <p class="overline">${esc(formatDate(featured.startedOn))} 起</p>
                  <h2 class="featured-title">${esc(featured.title)}</h2>
                  <p class="featured-summary">${esc(featured.summary)}</p>
                  <div class="chip-row">
                    ${featured.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join("")}
                  </div>
                  <div class="featured-foot">
                    <span class="btn btn-sm">看过程与代码</span>
                  </div>
                </div>
              </a>
            </section>`
          : ""
      }

      <section class="section">
        <div class="section-head">
          <div>
            <p class="overline">Works</p>
            <h2 class="section-title">作品</h2>
          </div>
          <a class="section-link" href="/works" data-link>全部 ${works.length} 个 →</a>
        </div>
        <div class="grid-works">
          ${works
            .slice(0, 5)
            .map((work) => `<div data-slot="${esc(work.slug)}"></div>`)
            .join("")}
          <a class="add-card" href="/admin" data-link>
            <span><strong>＋</strong>下一个项目放这里</span>
          </a>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <div>
            <p class="overline">Log</p>
            <h2 class="section-title">最近的过程</h2>
          </div>
          <a class="section-link" href="/process" data-link>全部过程 →</a>
        </div>
        <div>
          ${
            log.length === 0
              ? `<p class="empty">还没有记录过程。</p>`
              : log
                  .map(
                    (entry) => `
                <div class="log-entry">
                  <div class="log-date">${esc(formatShortDate(entry.date))}</div>
                  <div>
                    <p class="log-title">${esc(entry.title)}</p>
                    ${entry.body ? `<p class="log-body">${esc(entry.body)}</p>` : ""}
                    <a class="log-work" href="/w/${esc(entry.workSlug)}" data-link>${esc(entry.workTitle)}</a>
                  </div>
                </div>`
                  )
                  .join("")
          }
        </div>
      </section>
    </article>`);

  // 卡片本身是元素（要挂事件），先占位再替换
  qsa<HTMLElement>("[data-slot]", page).forEach((slot) => {
    const work = works.find((item) => item.slug === slot.dataset.slot);
    if (work) slot.replaceWith(workCard(work));
  });

  return page;
}
