export interface JobTypeInfo {
  id: string;
  label_bn: string;
  label_en: string;
  description_bn: string;
  accent: string;
  icon: string;
  count: number;
  total_source_count: number;
  active_count: number;
}

export interface JobSummary {
  id: number;
  slug: string;
  title: string;
  summary: string;
  primary_type: string;
  primary_type_label_bn: string;
  primary_type_label_en: string;
  types: string[];
  is_hot: boolean;
  is_online_apply: boolean;
  is_new: boolean;
  vacancy_label: string | null;
  education_levels: string[];
  deadline_text: string | null;
  days_left: number | null;
  image_url: string | null;
  published_at: string;
  updated_at: string;
  source_url: string;
}

export interface JobAiGuide {
  summary_bn: string;
  apply_steps: string[];
  exam_tips: string[];
  key_highlights?: string[];
}

export interface JobDetail extends JobSummary {
  content_html: string;
  images: string[];
  related: JobSummary[];
  ai_guide?: JobAiGuide | null;
}

export interface SourceCategoryCount {
  s: string;
  n: string;
  c: number;
}

export interface LiveSiteStats {
  active_circulars: number;
  active_posts: number;
  total_vacancies: number;
  ending_today: number;
  published_24h: number;
  ending_3_days: number;
  interviews_week: number;
  category_counts: SourceCategoryCount[];
}

export interface DashboardResponse {
  success: boolean;
  live_stats: LiveSiteStats;
  types: JobTypeInfo[];
  expiring_soon: JobSummary[];
  hot_jobs: JobSummary[];
  recent_notices: JobSummary[];
  total_cached: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface JobsListResponse {
  success: boolean;
  data: JobSummary[];
  meta: PaginationMeta;
}

export interface TypesResponse {
  success: boolean;
  data: JobTypeInfo[];
}

export interface JobDetailResponse {
  success: boolean;
  data: JobDetail;
}

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "admit"
  | "exam_done";

export interface TrackedJob {
  job: JobSummary;
  status: ApplicationStatus;
  savedAt: string;
  note?: string;
}

export interface BlogSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  slot: "morning" | "afternoon" | "evening";
  reading_minutes: number;
  tags: string[];
  published_at: string;
  updated_at: string;
}

export interface BlogDetail extends BlogSummary {
  content_html: string;
}

