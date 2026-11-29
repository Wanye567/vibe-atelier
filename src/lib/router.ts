/** 路由：History API，无依赖 */
export type RouteName = "home" | "works" | "work" | "process" | "feedback" | "about" | "admin";

export interface Route {
  name: RouteName;
  slug?: string;
}

const ROUTES: readonly RouteName[] = [
  "home",
  "works",
  "work",
  "process",
  "feedback",
  "about",
  "admin"
];

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { name: "home" };

  const segments = path.split("/").filter(Boolean);
  const [first, second] = segments;

  if (first === "w" && second) {
    return { name: "work", slug: decodeURIComponent(second) };
  }

  if (first && (ROUTES as readonly string[]).includes(first)) {
    return { name: first as RouteName };
  }

  return { name: "home" };
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  if (options.replace) {
    history.replaceState({}, "", to);
  } else {
    history.pushState({}, "", to);
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** 拦截站内链接，交给前端路由 */
export function interceptLinks(root: Document | HTMLElement): void {
  root.addEventListener("click", (event: Event) => {
    const mouse = event as MouseEvent;
    const target = mouse.target as HTMLElement | null;
    const link = target?.closest<HTMLAnchorElement>("a[data-link]");
    if (!link) return;
    if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return;
    if (link.target === "_blank") return;

    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;

    event.preventDefault();
    if (url.pathname + url.search !== location.pathname + location.search) {
      navigate(url.pathname + url.search);
    }
  });
}
