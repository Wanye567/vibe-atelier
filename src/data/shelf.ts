/** 收藏：平时真在用、真在读的东西。想加一条，直接往数组里写一行。 */
export interface ShelfLink {
  title: string;
  url: string;
  note: string;
}

export interface ShelfGroup {
  key: string;
  title: string;
  caption: string;
  links: ShelfLink[];
}

export const shelfGroups: ShelfGroup[] = [
  {
    key: "tool",
    title: "工具",
    caption: "这个站就是靠这几个搭起来的。",
    links: [
      {
        title: "Vite",
        url: "https://vite.dev",
        note: "冷启动快，配置就一个文件。站点的构建走它。"
      },
      {
        title: "Supabase",
        url: "https://supabase.com",
        note: "Postgres + Auth + 行级权限，不用自己写后端。"
      },
      {
        title: "Vercel",
        url: "https://vercel.com",
        note: "推上去就部署。免费额度对个人站够用。"
      },
      {
        title: "GitHub",
        url: "https://github.com",
        note: "代码放这儿，也是部署的来源。"
      }
    ]
  },
  {
    key: "read",
    title: "在读",
    caption: "讲清楚原理的那一类，不是「三分钟上手」。",
    links: [
      {
        title: "MDN Web Docs",
        url: "https://developer.mozilla.org",
        note: "遇到不确定的 API，先查这里再搜别的。"
      },
      {
        title: "web.dev",
        url: "https://web.dev",
        note: "性能和可访问性的基线，写得具体。"
      },
      {
        title: "TypeScript Handbook",
        url: "https://www.typescriptlang.org/docs/handbook",
        note: "类型不是装饰，是让改坏东西时立刻报错。"
      }
    ]
  },
  {
    key: "idea",
    title: "灵感",
    caption: "不确定做什么的时候会翻一翻。",
    links: [
      {
        title: "godly.website",
        url: "https://godly.website",
        note: "把好看和好用放在一起的站点合集。"
      },
      {
        title: "Hoverstat.es",
        url: "https://www.hoverstat.es",
        note: "专门看交互细节的站点。"
      }
    ]
  }
];
