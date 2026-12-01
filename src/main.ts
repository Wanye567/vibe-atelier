import { isDemo } from "./config";
import { listWorks } from "./data/api";
import { esc, html, must } from "./lib/dom";
import { interceptLinks, parseRoute, type Route, type RouteName } from "./lib/router";
import { aboutView } from "./views/about";
import { adminView } from "./views/admin";
import { feedbackView } from "./views/feedback";
import { homeView } from "./views/home";
import { shelfView } from "./views/shelf";
import { workView } from "./views/work";
import { worksView } from "./views/works";

const SITE = "Vibe Atelier";

const page = must<HTMLElement>("#page");

function resolve(route: Route): Promise<HTMLElement> {
  switch (route.name) {
    case "home":
      return homeView();
    case "works":
      return worksView();
    case "work":
      return workView(route.slug ?? "");
    case "shelf":
      return Promise.resolve(shelfView());
    case "feedback":
      return feedbackView();
    case "about":
      return aboutView();
    case "admin":
      return adminView();
  }
}

function setActive(name: RouteName): void {
  document.querySelectorAll<HTMLAnchorElement>(".nav-item").forEach((item) => {
    const route = item.dataset.route;
    const active = route === name || (name === "work" && route === "works");
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
}

function errorView(error: unknown): HTMLElement {
  const message = error instanceof Error ? error.message : "未知错误";
  return html(`
    <article class="page">
      <header class="page-head">
        <p class="overline">出错了</p>
        <h1>页面没加载出来</h1>
        <p>${esc(message)}</p>
      </header>
      <button class="btn btn-sm" type="button" id="retry">重试</button>
    </article>`);
}

/** 首屏骨架：真实数据库在中国大陆一次查询就要一秒上下，不能让页面空着 */
function skeletonView(): HTMLElement {
  return html(`
    <article class="page page-skeleton" aria-hidden="true">
      <div class="sk-line" style="width:88px"></div>
      <div class="sk-line sk-big" style="width:66%"></div>
      <div class="sk-line" style="width:52%"></div>
      <div class="sk-card sk-hero"></div>
      <div class="sk-grid">
        <div class="sk-card"></div>
        <div class="sk-card"></div>
      </div>
    </article>`);
}

let renderToken = 0;

async function render(): Promise<void> {
  const route = parseRoute(location.pathname);
  const token = ++renderToken;

  page.setAttribute("aria-busy", "true");
  if (!page.firstElementChild) page.replaceChildren(skeletonView());

  try {
    const view = await resolve(route);
    if (token !== renderToken) return;

    page.replaceChildren(view);
    const title = view.dataset.title;
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Vibe Coding 创作记录`;
    setActive(route.name);
    window.scrollTo({ top: 0 });

    const retry = view.querySelector<HTMLButtonElement>("#retry");
    retry?.addEventListener("click", () => void render());
  } catch (error) {
    if (token !== renderToken) return;
    console.error(error);
    page.replaceChildren(errorView(error));
    document.title = `出错了 · ${SITE}`;
    page.querySelector<HTMLButtonElement>("#retry")?.addEventListener("click", () => void render());
  } finally {
    if (token === renderToken) page.removeAttribute("aria-busy");
  }
}

function boot(): void {
  interceptLinks(document);
  window.addEventListener("popstate", () => void render());

  const modeTag = document.getElementById("modeTag");
  if (modeTag) modeTag.textContent = isDemo ? "本地演示数据" : "Supabase";

  void refreshSideStatus();
  void render();
}

/** 侧栏状态：正在做哪个项目 */
async function refreshSideStatus(): Promise<void> {
  const el = document.getElementById("sideStatus");
  if (!el) return;

  try {
    const works = await listWorks();
    const building = works.filter((work) => work.status === "building");
    el.textContent = building.length ? `在做：${building[0].title}` : `共 ${works.length} 个项目`;
  } catch {
    el.textContent = "状态读取失败";
  }
}

boot();
