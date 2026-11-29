/** 极小的 DOM 工具，避免到处写 querySelector + 判空 */

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

/** 把一段 HTML 字符串变成真实元素（取第一个元素节点） */
export function html(markup: string): HTMLElement {
  const template = document.createElement("template");
  template.innerHTML = markup.trim();
  const node = template.content.firstElementChild;
  if (!node) throw new Error("html(): 传入的标记没有元素节点");
  return node as HTMLElement;
}

export function qs<T extends Element = Element>(selector: string, root: ParentNode = document): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`qs(): 找不到 ${selector}`);
  return found;
}

export function qsa<T extends Element = Element>(
  selector: string,
  root: ParentNode = document
): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

/** 必须存在的元素，找不到直接抛错（用于静态外壳） */
export function must<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`index.html 里缺少 ${selector}`);
  return found;
}

let toastTimer = 0;

export function toast(message: string): void {
  const node = document.getElementById("toast");
  if (!node) return;
  node.textContent = message;
  node.hidden = false;
  requestAnimationFrame(() => node.classList.add("is-on"));
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    node.classList.remove("is-on");
    window.setTimeout(() => {
      node.hidden = true;
    }, 280);
  }, 2400);
}
