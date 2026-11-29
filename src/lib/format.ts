/** 日期与文案格式化 */

const fullDate = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

const shortDay = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit" });

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 2026.07.18 */
export function formatDate(iso: string | null | undefined): string {
  const date = parse(iso);
  if (!date) return "—";
  return fullDate.format(date).replace(/\//g, ".");
}

/** 07.18 */
export function formatShortDate(iso: string | null | undefined): string {
  const date = parse(iso);
  if (!date) return "—";
  return shortDay.format(date).replace(/\//g, ".");
}

/** 2026 */
export function yearOf(iso: string | null | undefined): string {
  const date = parse(iso);
  return date ? String(date.getFullYear()) : "";
}

/** 三字母以内的字母组合，中文取前两个字 */
export function monogram(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const ascii = words.filter((word) => /^[A-Za-z0-9]/.test(word));
  if (ascii.length >= 2) {
    return ascii
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("");
  }
  if (ascii.length === 1 && ascii[0].length >= 2) {
    return ascii[0].slice(0, 2).toUpperCase();
  }
  return title.replace(/\s+/g, "").slice(0, 2);
}

/** 稳定的字符串哈希，用于给每个作品挑配色 */
export function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) {
    value = (value * 31 + text.charCodeAt(i)) >>> 0;
  }
  return value;
}
