/** Markdown → 安全 HTML。用 marked 解析，用 DOMPurify 洗一遍再进 DOM。 */
import DOMPurify from "dompurify";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: false });

export function renderMarkdown(source: string | null | undefined): string {
  if (!source) return "";
  const parsed = marked.parse(source, { async: false });
  return DOMPurify.sanitize(parsed, {
    ADD_ATTR: ["target", "rel"],
    FORBID_TAGS: ["style", "iframe", "form", "input"]
  });
}

/** 渲染后把外链补上 target，站内链接保持原样 */
export function externalizeLinks(root: HTMLElement): void {
  root.querySelectorAll<HTMLAnchorElement>("a[href^='http']").forEach((link) => {
    if (link.hostname !== location.hostname) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
  });
}
