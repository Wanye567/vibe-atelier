import readme from "../content/vibe-atelier.readme.md?raw";
import type { Work } from "./types";

const STAMP = "2026-11-29T12:00:00+08:00";

export const seedWorks: Work[] = [
  {
    id: "seed-vibe-atelier",
    slug: "vibe-atelier",
    title: "Vibe Atelier",
    summary:
      "一个把作品、制作过程和关键代码放在一起的个人创作记录站。第一版是 2026 年暑假的单文件静态站，现在正重构成带真后端的版本。",
    readme,
    coverUrl: null,
    tags: ["个人站", "作品集", "Vibe Coding"],
    stack: ["TypeScript", "Vite", "Supabase", "Vercel"],
    status: "building",
    demoUrl: "https://vibe-atelier.vercel.app",
    repoUrl: null,
    startedOn: "2026-07-18",
    shippedOn: "2026-08-01",
    featured: true,
    published: true,
    sortOrder: 0,
    likes: 0,
    commentCount: 0,
    createdAt: "2026-07-18T10:00:00+08:00",
    updatedAt: STAMP,
    snippets: [
      {
        name: "v1 · script.js —— 问题所在",
        lang: "js",
        code: `// v1 的后台"保存"：看起来写进了数据库，其实只写进了这台浏览器
function saveManagedWorks(works) {
  localStorage.setItem("vibe-atelier-managed-works", JSON.stringify(works));
}

// 线上访客打开页面时读到的永远是 worksData.js 里写死的那四条
function readManagedWorks() {
  if (isDevelopmentMode()) return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  return worksData;
}`,
        note: "这就是为什么第一版的「后台」等于没有后台。"
      },
      {
        name: "src/lib/router.ts —— 前端路由",
        lang: "ts",
        code: `export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\\/+$/, "") || "/";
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
}`,
        note: "没有用路由库，靠 vercel.json 把未知路径 rewrite 回 index.html。"
      },
      {
        name: "src/data/api.ts —— 评论先落库再审核",
        lang: "ts",
        code: `export async function submitComment(input: NewComment): Promise<{ pending: boolean }> {
  const author = input.author.trim().slice(0, 40) || "匿名";
  const body = input.body.trim().slice(0, 2000);
  if (!body) throw new Error("评论内容不能为空");

  const { error } = await supabase
    .from("comments")
    .insert({ work_id: input.workId, author, body });

  if (error) throw new Error("提交失败，请稍后再试");
  return { pending: true };
}`,
        note: "status 默认 pending，公开页面只查 approved。"
      },
      {
        name: "src/lib/markdown.ts —— 渲染后必须洗一遍",
        lang: "ts",
        code: `export function renderMarkdown(source: string | null | undefined): string {
  if (!source) return "";
  const parsed = marked.parse(source, { async: false });
  return DOMPurify.sanitize(parsed, {
    ADD_ATTR: ["target", "rel"],
    FORBID_TAGS: ["style", "iframe", "form", "input"]
  });
}`,
        note: "README 将来可以由后台编辑，等于用户输入，不能直接 innerHTML。"
      }
    ],
    timeline: [
      {
        date: "2026-07-18",
        title: "想做个能一直用的作品集",
        body: "要求很简单：一个页面，能看作品、能看代码，别人打开觉得他确实在做东西。"
      },
      {
        date: "2026-07-20",
        title: "第一版跑起来",
        body: "index.html + styles.css + script.js + worksData.js 四个文件，没有构建步骤，双击就能看。"
      },
      {
        date: "2026-08-01",
        title: "部署到 Vercel",
        body: "上线。作品是编的概念项目，评论是编的名字，后台可以添加作品但只存在浏览器里。"
      },
      {
        date: "2026-11-29",
        title: "复盘：那个后台是假的",
        body: "上线三个月后第一次认真读 script.js，发现保存那一步写的是 localStorage。访客永远看不到我的修改。"
      },
      {
        date: "2026-11-29",
        title: "重构成真项目",
        body: "换成 Vite + 原生 TypeScript，数据搬到 Supabase，登录和评论走真接口，样式按层拆开清掉 !important。"
      },
      {
        date: "2026-11-29",
        title: "后台能用了",
        body: "作品的增删改、草稿与发布、评论过审都在站上做。没配数据库时进演示模式，界面能走通，但明说刷新就还原。"
      }
    ],
    fileTree: [
      { name: "index.html", kind: "file", note: "静态外壳" },
      { name: "package.json", kind: "file" },
      { name: "vite.config.ts", kind: "file" },
      { name: "vercel.json", kind: "file", note: "路由回退 + 缓存头" },
      {
        name: "src",
        kind: "dir",
        children: [
          { name: "main.ts", kind: "file", note: "启动与路由" },
          { name: "config.ts", kind: "file" },
          {
            name: "lib",
            kind: "dir",
            children: [
              { name: "router.ts", kind: "file" },
              { name: "dom.ts", kind: "file" },
              { name: "format.ts", kind: "file" },
              { name: "markdown.ts", kind: "file" }
            ]
          },
          {
            name: "data",
            kind: "dir",
            children: [
              { name: "types.ts", kind: "file" },
              { name: "api.ts", kind: "file", note: "Supabase + 演示兜底" },
              { name: "seed.ts", kind: "file" }
            ]
          },
          {
            name: "views",
            kind: "dir",
            children: [
              { name: "home.ts", kind: "file" },
              { name: "works.ts", kind: "file" },
              { name: "work.ts", kind: "file" },
              { name: "process.ts", kind: "file" },
              { name: "feedback.ts", kind: "file" },
              { name: "about.ts", kind: "file" },
              { name: "admin.ts", kind: "file" }
            ]
          },
          {
            name: "components",
            kind: "dir",
            children: [{ name: "bits.ts", kind: "file" }]
          },
          {
            name: "styles",
            kind: "dir",
            children: [
              { name: "tokens.css", kind: "file" },
              { name: "base.css", kind: "file" },
              { name: "layout.css", kind: "file" },
              { name: "components.css", kind: "file" },
              { name: "views.css", kind: "file" }
            ]
          }
        ]
      },
      {
        name: "supabase",
        kind: "dir",
        children: [{ name: "schema.sql", kind: "file", note: "表、RLS、触发器" }]
      }
    ]
  }
];
