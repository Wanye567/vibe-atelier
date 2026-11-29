import { html, qs } from "../lib/dom";
import { listWorks } from "../data/api";
import { STATUS_LABEL, type Work, type WorkStatus } from "../data/types";
import { workCard } from "../components/bits";

const FILTERS: readonly (WorkStatus | "all")[] = ["all", "shipped", "building", "idea", "archived"];

export async function worksView(): Promise<HTMLElement> {
  const works = await listWorks();

  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">Works</p>
        <h1>作品</h1>
        <p>每个项目都能点进去：为什么做、过程中改过什么、关键代码长什么样。</p>
      </header>

      <div class="filter-bar">
        ${FILTERS.map((status) => {
          const count =
            status === "all" ? works.length : works.filter((work) => work.status === status).length;
          if (status !== "all" && count === 0) return "";
          const label = status === "all" ? "全部" : STATUS_LABEL[status];
          return `<button class="filter-btn${status === "all" ? " is-on" : ""}" type="button" data-filter="${status}">${label} ${count}</button>`;
        }).join("")}
        <div class="search-wrap">
          <input type="search" id="workSearch" placeholder="搜名字或标签" aria-label="搜索作品" />
        </div>
      </div>

      <div class="grid-works" id="workGrid"></div>
    </article>`);

  const grid = qs<HTMLElement>("#workGrid", page);
  const search = qs<HTMLInputElement>("#workSearch", page);

  let filter: WorkStatus | "all" = "all";
  let keyword = "";

  function matches(work: Work): boolean {
    if (filter !== "all" && work.status !== filter) return false;
    if (!keyword) return true;
    const haystack = [work.title, work.summary, ...work.tags, ...work.stack]
      .join(" ")
      .toLowerCase();
    return haystack.includes(keyword);
  }

  function draw(): void {
    const visible = works.filter(matches);
    grid.replaceChildren();

    if (visible.length === 0) {
      grid.append(
        html(
          `<p class="empty">没有符合条件的作品，换个关键词试试。</p>`
        )
      );
      return;
    }

    for (const work of visible) grid.append(workCard(work));
    grid.append(
      html(`<a class="add-card" href="/admin" data-link><span><strong>＋</strong>下一个项目放这里</span></a>`)
    );
  }

  page.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
    if (!button) return;
    filter = (button.dataset.filter ?? "all") as WorkStatus | "all";
    page
      .querySelectorAll<HTMLButtonElement>("[data-filter]")
      .forEach((item) => item.classList.toggle("is-on", item === button));
    draw();
  });

  search.addEventListener("input", () => {
    keyword = search.value.trim().toLowerCase();
    draw();
  });

  draw();
  page.dataset.title = "作品";
  return page;
}
