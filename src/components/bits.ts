/** 可复用的界面片段：封面、作品卡、代码块、文件树 */
import { esc, html, qs, toast } from "../lib/dom";
import { formatDate, hash, monogram } from "../lib/format";
import { STATUS_LABEL, type FileNode, type Snippet, type Work } from "../data/types";

/** 没有封面图时，按 slug 稳定选一套配色，用程序化渐变代替假截图 */
const PALETTES: readonly [string, string, string][] = [
  ["#f2f8f4", "#d3e5da", "#8fb8a3"],
  ["#f6f2ea", "#e4d5c3", "#bfa07e"],
  ["#eff4f8", "#d2dfea", "#94aec5"],
  ["#f3f2f9", "#dcd8ec", "#a29dc6"],
  ["#f5f6ed", "#dfe2c8", "#b3ba86"]
];

export function coverStyle(work: Work): string {
  const [light, mid, deep] = PALETTES[hash(work.slug) % PALETTES.length];
  return [
    "background:",
    `radial-gradient(88% 82% at 44% 40%, rgba(255,255,255,.96), rgba(255,255,255,0) 72%),`,
    `radial-gradient(135% 125% at 14% 6%, ${light} 0%, ${mid} 46%, ${deep} 100%);`
  ].join(" ");
}

export function coverContent(work: Work): string {
  if (work.coverUrl) {
    return `<img src="${esc(work.coverUrl)}" alt="${esc(work.title)} 封面" loading="lazy" />`;
  }
  const tag = work.tags[0] ?? "";
  return `<span class="cover-mono">${esc(monogram(work.title))}</span><span class="cover-tagline">${esc(tag)}</span>`;
}

export function workCard(work: Work): HTMLElement {
  const comments = work.commentCount > 0 ? `<span>${work.commentCount} 条评论</span>` : "";
  return html(`
    <a class="work-card" href="/w/${esc(work.slug)}" data-link>
      <div class="cover" style="${coverStyle(work)}">${coverContent(work)}</div>
      <div class="work-body">
        <h3 class="work-title">${esc(work.title)}</h3>
        <p class="work-summary">${esc(work.summary)}</p>
        <div class="work-meta">
          <span class="status" data-status="${work.status}">${STATUS_LABEL[work.status]}</span>
          <span>${esc(formatDate(work.startedOn))}</span>
          ${comments}
        </div>
      </div>
    </a>`);
}

export function snippetBlock(snippet: Snippet): HTMLElement {
  const node = html(`
    <div class="snippet">
      <div class="snippet-head">
        <span>${esc(snippet.name)}</span>
        <button class="copy-btn" type="button">复制</button>
      </div>
      <pre><code>${esc(snippet.code)}</code></pre>
    </div>`);

  qs<HTMLButtonElement>(".copy-btn", node).addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      toast("代码已复制");
    } catch {
      toast("这个浏览器不允许复制");
    }
  });

  return node;
}

function renderNodes(nodes: FileNode[], depth: number): string {
  return nodes
    .map((node) => {
      const pad = `style="margin-left:${depth * 14}px"`;
      if (node.kind === "dir") {
        return `<div class="dir" ${pad}>${esc(node.name)}/</div>${renderNodes(
          node.children ?? [],
          depth + 1
        )}`;
      }
      const note = node.note ? ` <span class="note">${esc(node.note)}</span>` : "";
      return `<div class="file" ${pad}>${esc(node.name)}${note}</div>`;
    })
    .join("");
}

export function fileTreeMarkup(nodes: FileNode[]): string {
  if (nodes.length === 0) return `<p class="form-note">还没有记录文件结构。</p>`;
  return `<div class="tree">${renderNodes(nodes, 0)}</div>`;
}

export function statusTag(work: Work): string {
  return `<span class="status" data-status="${work.status}">${STATUS_LABEL[work.status]}</span>`;
}
