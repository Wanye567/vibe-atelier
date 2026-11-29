/** 数据访问层：有 Supabase 配置就走真库，没有就走 seed（离线演示）。 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isDemo, supabaseAnonKey, supabaseUrl } from "../config";
import { seedWorks } from "./seed";
import type {
  Comment,
  FileNode,
  LogEntry,
  SiteStats,
  Snippet,
  Work,
  WorkStatus
} from "./types";

export const supabase: SupabaseClient | null = isDemo
  ? null
  : createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: true } });

/* ---------------- 离线演示状态 ---------------- */

interface DemoState {
  works: Work[];
  comments: Comment[];
  liked: Set<string>;
}

const demoState: DemoState = {
  works: seedWorks.map((work) => ({ ...work })),
  comments: [],
  liked: new Set()
};

/* ---------------- 行映射 ---------------- */

interface WorkRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  readme: string | null;
  cover_url: string | null;
  tags: string[] | null;
  stack: string[] | null;
  status: WorkStatus;
  demo_url: string | null;
  repo_url: string | null;
  started_on: string | null;
  shipped_on: string | null;
  featured: boolean | null;
  sort_order: number | null;
  snippets: Snippet[] | null;
  timeline: LogEntry[] | null;
  file_tree: FileNode[] | null;
  likes: number | null;
  created_at: string;
  updated_at: string;
}

function mapWork(row: WorkRow, commentCount = 0): Work {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary ?? "",
    readme: row.readme ?? "",
    coverUrl: row.cover_url,
    tags: row.tags ?? [],
    stack: row.stack ?? [],
    status: row.status,
    demoUrl: row.demo_url,
    repoUrl: row.repo_url,
    startedOn: row.started_on,
    shippedOn: row.shipped_on,
    featured: row.featured ?? false,
    sortOrder: row.sort_order ?? 0,
    snippets: row.snippets ?? [],
    timeline: row.timeline ?? [],
    fileTree: row.file_tree ?? [],
    likes: row.likes ?? 0,
    commentCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function bySort(a: Work, b: Work): number {
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  return (b.startedOn ?? "").localeCompare(a.startedOn ?? "");
}

/* ---------------- 作品 ---------------- */

export async function listWorks(): Promise<Work[]> {
  if (!supabase) return demoState.works.slice().sort(bySort);

  const { data, error } = await supabase
    .from("works")
    .select("*")
    .eq("published", true)
    .order("sort_order", { ascending: true })
    .order("started_on", { ascending: false });

  if (error) {
    console.error("[api] listWorks", error);
    throw new Error("读取作品失败，请稍后重试");
  }

  const counts = await commentCounts();
  return (data as WorkRow[]).map((row) => mapWork(row, counts[row.id] ?? 0));
}

export async function getWork(slug: string): Promise<Work | null> {
  if (!supabase) {
    return demoState.works.find((work) => work.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("works")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) {
    console.error("[api] getWork", error);
    throw new Error("读取作品失败，请稍后重试");
  }
  if (!data) return null;

  const counts = await commentCounts();
  const row = data as WorkRow;
  return mapWork(row, counts[row.id] ?? 0);
}

async function commentCounts(): Promise<Record<string, number>> {
  if (!supabase) return {};
  const { data } = await supabase
    .from("comments")
    .select("work_id")
    .eq("status", "approved");

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { work_id: string }[]) {
    counts[row.work_id] = (counts[row.work_id] ?? 0) + 1;
  }
  return counts;
}

/* ---------------- 评论 ---------------- */

interface CommentRow {
  id: string;
  work_id: string;
  author: string;
  body: string;
  created_at: string;
  works?: { title: string; slug: string } | null;
}

export async function listComments(limit = 20): Promise<Comment[]> {
  if (!supabase) {
    return demoState.comments.slice(0, limit);
  }

  const { data, error } = await supabase
    .from("comments")
    .select("id, work_id, author, body, created_at, works(title, slug)")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[api] listComments", error);
    return [];
  }

  return (data as unknown as CommentRow[]).map((row) => ({
    id: row.id,
    workId: row.work_id,
    workTitle: row.works?.title,
    workSlug: row.works?.slug,
    author: row.author,
    body: row.body,
    createdAt: row.created_at
  }));
}

export async function listCommentsForWork(workId: string): Promise<Comment[]> {
  if (!supabase) {
    return demoState.comments.filter((comment) => comment.workId === workId);
  }

  const { data, error } = await supabase
    .from("comments")
    .select("id, work_id, author, body, created_at")
    .eq("work_id", workId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return (data as CommentRow[]).map((row) => ({
    id: row.id,
    workId: row.work_id,
    author: row.author,
    body: row.body,
    createdAt: row.created_at
  }));
}

export interface NewComment {
  workId: string;
  author: string;
  body: string;
}

/** 提交后进待审队列，审核通过才对外显示 */
export async function submitComment(input: NewComment): Promise<{ pending: boolean }> {
  const author = input.author.trim().slice(0, 40) || "匿名";
  const body = input.body.trim().slice(0, 2000);
  if (!body) throw new Error("评论内容不能为空");

  if (!supabase) {
    demoState.comments.unshift({
      id: crypto.randomUUID(),
      workId: input.workId,
      author,
      body,
      createdAt: new Date().toISOString()
    });
    return { pending: false };
  }

  const { error } = await supabase
    .from("comments")
    .insert({ work_id: input.workId, author, body });

  if (error) {
    console.error("[api] submitComment", error);
    throw new Error("提交失败，请稍后再试");
  }
  return { pending: true };
}

/* ---------------- 点赞 ---------------- */

const LIKE_KEY = "vibe-atelier-liked";

function likedSlugs(): string[] {
  try {
    const raw = localStorage.getItem(LIKE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function hasLiked(slug: string): boolean {
  return likedSlugs().includes(slug);
}

export async function likeWork(work: Work): Promise<number> {
  const list = likedSlugs();
  if (list.includes(work.slug)) return work.likes;

  localStorage.setItem(LIKE_KEY, JSON.stringify([...list, work.slug]));

  if (!supabase) {
    const target = demoState.works.find((item) => item.slug === work.slug);
    if (target) target.likes += 1;
    return work.likes + 1;
  }

  const { data, error } = await supabase.rpc("like_work", { work_slug: work.slug });
  if (error) {
    console.error("[api] likeWork", error);
    return work.likes;
  }
  return typeof data === "number" ? data : work.likes + 1;
}

/* ---------------- 汇总 ---------------- */

export async function siteStats(): Promise<SiteStats> {
  const works = await listWorks();
  const comments = await listComments(1000);
  return {
    works: works.length,
    shipped: works.filter((work) => work.status === "shipped").length,
    building: works.filter((work) => work.status === "building").length,
    comments: comments.length
  };
}

export interface LogWithWork extends LogEntry {
  workTitle: string;
  workSlug: string;
}

export async function listLog(limit = 30): Promise<LogWithWork[]> {
  const works = await listWorks();
  const entries: LogWithWork[] = [];
  for (const work of works) {
    for (const entry of work.timeline) {
      entries.push({ ...entry, workTitle: work.title, workSlug: work.slug });
    }
  }
  entries.sort((a, b) => b.date.localeCompare(a.date));
  return entries.slice(0, limit);
}
