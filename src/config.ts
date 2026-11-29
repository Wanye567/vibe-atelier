/** 运行时配置：只有两个环境变量，缺一个就退回离线演示数据 */
export const supabaseUrl: string = import.meta.env.VITE_SUPABASE_URL ?? "";
export const supabaseAnonKey: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export const isDemo = !supabaseUrl || !supabaseAnonKey;

export const SITE_NAME = "Vibe Atelier";
export const SITE_TAGLINE = "Vibe Coding 创作记录";
export const AUTHOR = "AY";
