import { esc, html } from "../lib/dom";
import { shelfGroups } from "../data/shelf";

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function shelfView(): HTMLElement {
  const total = shelfGroups.reduce((sum, group) => sum + group.links.length, 0);

  const page = html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">Shelf</p>
        <h1>收藏</h1>
        <p>${total} 个链接，都是平时真在用、真在读的。不加数字，不凑数。</p>
      </header>

      ${shelfGroups
        .map(
          (group) => `
        <section class="section">
          <div class="section-head">
            <div>
              <p class="overline">${group.links.length} 条</p>
              <h2 class="section-title">${esc(group.title)}</h2>
            </div>
            <p class="shelf-caption">${esc(group.caption)}</p>
          </div>
          <div class="shelf-grid">
            ${group.links
              .map(
                (link) => `
              <a class="card shelf-item" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">
                <div class="shelf-item-head">
                  <span class="shelf-item-title">${esc(link.title)}</span>
                  <span class="shelf-item-host">${esc(hostOf(link.url))}</span>
                </div>
                <p class="shelf-item-note">${esc(link.note)}</p>
              </a>`
              )
              .join("")}
          </div>
        </section>`
        )
        .join("")}
    </article>`);

  page.dataset.title = "收藏";
  return page;
}
