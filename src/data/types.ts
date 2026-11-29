export type WorkStatus = "idea" | "building" | "shipped" | "archived";

export interface LogEntry {
  date: string;
  title: string;
  body?: string;
}

export interface Snippet {
  name: string;
  lang: string;
  code: string;
  note?: string;
}

export interface FileNode {
  name: string;
  kind: "dir" | "file";
  note?: string;
  children?: FileNode[];
}

export interface Work {
  id: string;
  slug: string;
  title: string;
  summary: string;
  readme: string;
  coverUrl: string | null;
  tags: string[];
  stack: string[];
  status: WorkStatus;
  demoUrl: string | null;
  repoUrl: string | null;
  startedOn: string | null;
  shippedOn: string | null;
  featured: boolean;
  published: boolean;
  sortOrder: number;
  snippets: Snippet[];
  timeline: LogEntry[];
  fileTree: FileNode[];
  likes: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  workId: string;
  workTitle?: string;
  workSlug?: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface SiteStats {
  works: number;
  shipped: number;
  building: number;
  comments: number;
}

export const STATUS_LABEL: Record<WorkStatus, string> = {
  idea: "想法",
  building: "在做",
  shipped: "已上线",
  archived: "已归档"
};
