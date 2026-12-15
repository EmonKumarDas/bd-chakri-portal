use crate::models::{JobTypeInfo, SourceCategoryCount};
use chrono::{NaiveDate, Utc};
use regex::Regex;
use std::collections::HashMap;
use std::sync::OnceLock;

pub struct TypeDefinition {
    pub id: &'static str,
    pub label_bn: &'static str,
    pub label_en: &'static str,
    pub description_bn: &'static str,
    pub accent: &'static str,
    pub icon: &'static str,
    pub wp_category_ids: &'static [u64],
    pub bdg_stat_slugs: &'static [&'static str],
}

/// Ordered list of clean, type-based job categories derived from bdgovtjob.net
pub const JOB_TYPES: &[TypeDefinition] = &[
    TypeDefinition {
        id: "government",
        label_bn: "সরকারি চাকরি",
        label_en: "Government",
        description_bn: "মন্ত্রণালয়, অধিদপ্তর, ডিসি অফিস ও সরকারি প্রতিষ্ঠানের নিয়োগ বিজ্ঞপ্তি",
        accent: "emerald",
        icon: "landmark",
        wp_category_ids: &[5],
        bdg_stat_slugs: &["government-jobs-circular"],
    },
    TypeDefinition {
        id: "defence",
        label_bn: "ডিফেন্স ও পুলিশ",
        label_en: "Defence & Police",
        description_bn: "বাংলাদেশ পুলিশ, সেনাবাহিনী, নৌবাহিনী, বিমান বাহিনী, বিজিবি ও আনসার",
        accent: "slate",
        icon: "shield",
        wp_category_ids: &[358],
        bdg_stat_slugs: &["defence-job-circular"],
    },
    TypeDefinition {
        id: "bank",
        label_bn: "ব্যাংক চাকরি",
        label_en: "Bank Jobs",
        description_bn: "বাংলাদেশ ব্যাংক, রাষ্ট্রায়ত্ত ও বেসরকারি ব্যাংকের নিয়োগ বিজ্ঞপ্তি",
        accent: "amber",
        icon: "building-2",
        wp_category_ids: &[7],
        bdg_stat_slugs: &["bank-jobs"],
    },
    TypeDefinition {
        id: "education",
        label_bn: "বিশ্ববিদ্যালয় ও শিক্ষা",
        label_en: "University & Education",
        description_bn: "সরকারি-বেসরকারি বিশ্ববিদ্যালয়, স্কুল ও কলেজের শিক্ষক ও কর্মকর্তা নিয়োগ",
        accent: "indigo",
        icon: "graduation-cap",
        wp_category_ids: &[220, 373],
        bdg_stat_slugs: &["university-job-circular", "educational-institution-jobs"],
    },
    TypeDefinition {
        id: "ngo",
        label_bn: "এনজিও চাকরি",
        label_en: "NGO Jobs",
        description_bn: "ব্র্যাক, আশা, ব্যুরো বাংলাদেশ ও আন্তর্জাতিক এনজিও নিয়োগ বিজ্ঞপ্তি",
        accent: "teal",
        icon: "heart-handshake",
        wp_category_ids: &[322],
        bdg_stat_slugs: &["ngo-job-circular"],
    },
    TypeDefinition {
        id: "pharma",
        label_bn: "ফার্মা ও মেডিকেল",
        label_en: "Pharma & Medical",
        description_bn: "ওষুধ কোম্পানি, হাসপাতাল ও মেডিকেল কলেজের চাকরির খবর",
        accent: "rose",
        icon: "stethoscope",
        wp_category_ids: &[321, 362],
        bdg_stat_slugs: &["pharmaceuticals-job-circular"],
    },
    TypeDefinition {
        id: "private",
        label_bn: "প্রাইভেট ও কোম্পানি",
        label_en: "Private & Corporate",
        description_bn: "দেশের শীর্ষ গ্রুপ অব কোম্পানি, গার্মেন্টস ও কর্পোরেট প্রতিষ্ঠানের চাকরি",
        accent: "blue",
        icon: "briefcase",
        wp_category_ids: &[6, 323],
        bdg_stat_slugs: &["private-jobs", "group-of-company-job-circular"],
    },
    TypeDefinition {
        id: "online-apply",
        label_bn: "অনলাইন আবেদন",
        label_en: "Teletalk / Online",
        description_bn: "টেলিটক ও অনলাইনে সরাসরি আবেদনযোগ্য চলমান নিয়োগ বিজ্ঞপ্তি",
        accent: "violet",
        icon: "globe",
        wp_category_ids: &[195],
        bdg_stat_slugs: &["teletalk-application"],
    },
    TypeDefinition {
        id: "exam-notice",
        label_bn: "নোটিশ ও ফলাফল",
        label_en: "Notices & Results",
        description_bn: "পরীক্ষার সময়সূচী, প্রবেশপত্র, লিখিত ও মৌখিক পরীক্ষার ফলাফল এবং নোটিশ",
        accent: "orange",
        icon: "file-check",
        wp_category_ids: &[194, 193, 363, 365, 366, 367, 368, 369],
        bdg_stat_slugs: &[],
    },
];

pub const WP_HOT_JOBS_CAT_ID: u64 = 357;
pub const WP_ONLINE_APPLY_CAT_ID: u64 = 195;

const PRIMARY_PRIORITY: &[&str] = &[
    "exam-notice",
    "defence",
    "bank",
    "education",
    "ngo",
    "pharma",
    "government",
    "private",
    "online-apply",
];

pub fn find_type_def(type_id: &str) -> Option<&'static TypeDefinition> {
    JOB_TYPES.iter().find(|t| t.id == type_id)
}

pub fn classify_types(wp_categories: &[u64]) -> (String, Vec<String>) {
    let mut matched: Vec<String> = Vec::new();

    for def in JOB_TYPES {
        if def
            .wp_category_ids
            .iter()
            .any(|id| wp_categories.contains(id))
        {
            matched.push(def.id.to_string());
        }
    }

    if matched.is_empty() {
        matched.push("government".to_string());
    }

    let primary = PRIMARY_PRIORITY
        .iter()
        .find(|&&p| matched.iter().any(|m| m == p))
        .map(|s| (*s).to_string())
        .unwrap_or_else(|| matched[0].clone());

    (primary, matched)
}

pub fn build_type_stats(
    cached_counts: &HashMap<String, usize>,
    wp_category_counts: &HashMap<u64, usize>,
    live_cat_counts: &[SourceCategoryCount],
) -> Vec<JobTypeInfo> {
    let live_map: HashMap<&str, usize> = live_cat_counts
        .iter()
        .map(|c| (c.s.as_str(), c.c))
        .collect();

    JOB_TYPES
        .iter()
        .map(|def| {
            let total_source_count: usize = def
                .wp_category_ids
                .iter()
                .filter_map(|id| wp_category_counts.get(id))
                .sum();
            let active_from_live: usize = def
                .bdg_stat_slugs
                .iter()
                .filter_map(|slug| live_map.get(slug))
                .sum();
            let count = *cached_counts.get(def.id).unwrap_or(&0);
            JobTypeInfo {
                id: def.id.to_string(),
                label_bn: def.label_bn.to_string(),
                label_en: def.label_en.to_string(),
                description_bn: def.description_bn.to_string(),
                accent: def.accent.to_string(),
                icon: def.icon.to_string(),
                count,
                total_source_count,
                active_count: if active_from_live > 0 {
                    active_from_live
                } else {
                    count
                },
            }
        })
        .collect()
}

/// Extract vacancy count badge from title or text (e.g. "৪০১৩ পদে ..." -> "৪০১৩টি পদ")
pub fn extract_vacancy_label(title: &str) -> Option<String> {
    static RE: OnceLock<Regex> = OnceLock::new();
    let re = RE.get_or_init(|| {
        Regex::new(r"([০-৯0-9,]+)\s*(?:টি\s*)?(?:পদে|পদ|জন)").expect("valid regex")
    });
    re.captures(title)
        .and_then(|caps| caps.get(1))
        .map(|m| format!("{}টি পদ", m.as_str()))
}

/// Detect education qualification tags from circular content for Eligible Jobs & Smart Search
pub fn extract_education_levels(text: &str) -> Vec<String> {
    let mut levels = Vec::new();
    let lower = text.to_lowercase();

    let checks: &[(&str, &[&str])] = &[
        ("অষ্টম শ্রেণি", &["অষ্টম", "৮ম", "জেএসসি", "jsc", "class 8"]),
        ("এসএসসি", &["এসএসসি", "মাধ্যমিক", "ssc", "দাখিল"]),
        ("এইচএসসি", &["এইচএসসি", "উচ্চ মাধ্যমিক", "hsc", "আলিম"]),
        ("ডিপ্লোমা", &["ডিপ্লোমা", "diploma"]),
        (
            "স্নাতক",
            &[
                "স্নাতক",
                "অনার্স",
                "ডিগ্রি",
                "বিএসসি",
                "বিবিএ",
                "honours",
                "graduate",
                "bachelor",
                "bsc",
                "bba",
            ],
        ),
        (
            "স্নাতকোত্তর",
            &["স্নাতকোত্তর", "মাস্টার্স", "masters", "msc", "mba", "mbbs"],
        ),
    ];

    for (label, keywords) in checks {
        if keywords.iter().any(|kw| lower.contains(kw)) {
            levels.push((*label).to_string());
        }
    }
    levels
}

fn bn_to_ascii_digits(input: &str) -> String {
    input
        .chars()
        .map(|c| match c {
            '০' => '0',
            '১' => '1',
            '২' => '2',
            '৩' => '3',
            '৪' => '4',
            '৫' => '5',
            '৬' => '6',
            '৭' => '7',
            '৮' => '8',
            '৯' => '9',
            other => other,
        })
        .collect()
}

fn bn_month_to_num(month: &str) -> Option<u32> {
    match month.trim() {
        "জানুয়ারি" | "জানুয়ারি" | "জানুয়ারী" | "জানুয়ারী" => Some(1),
        "ফেব্রুয়ারি" | "ফেব্রুয়ারি" | "ফেব্রুয়ারী" | "ফেব্রুয়ারী" => Some(2),
        "মার্চ" => Some(3),
        "এপ্রিল" => Some(4),
        "মে" => Some(5),
        "জুন" => Some(6),
        "জুলাই" => Some(7),
        "আগস্ট" | "আগষ্ট" => Some(8),
        "সেপ্টেম্বর" => Some(9),
        "অক্টোবর" => Some(10),
        "নভেম্বর" => Some(11),
        "ডিসেম্বর" => Some(12),
        _ => None,
    }
}

/// Parse application deadline date from Bengali circular text
pub fn extract_deadline(text: &str) -> (Option<String>, Option<i64>) {
    static DEADLINE_RE: OnceLock<Regex> = OnceLock::new();
    let re = DEADLINE_RE.get_or_init(|| {
        Regex::new(
            r"(?:শেষ\s*(?:তারিখ|দিন|সময়|সময়)|চলবে|পর্যন্ত)[^০-৯0-9\n]{0,45}([০-৯0-9]{1,2})\s+(জানুয়ারি|জানুয়ারি|জানুয়ারী|জানুয়ারী|ফেব্রুয়ারি|ফেব্রুয়ারি|ফেব্রুয়ারী|ফেব্রুয়ারী|মার্চ|এপ্রিল|মে|জুন|জুলাই|আগস্ট|আগষ্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর)\s+([০-৯0-9]{4})",
        )
        .expect("valid regex")
    });

    let today = Utc::now().date_naive();
    let mut best_date: Option<(NaiveDate, String)> = None;

    for caps in re.captures_iter(text) {
        let day_str = bn_to_ascii_digits(caps.get(1).map(|m| m.as_str()).unwrap_or(""));
        let month_bn = caps.get(2).map(|m| m.as_str()).unwrap_or("");
        let year_str = bn_to_ascii_digits(caps.get(3).map(|m| m.as_str()).unwrap_or(""));

        if let (Ok(day), Some(month), Ok(year)) = (
            day_str.parse::<u32>(),
            bn_month_to_num(month_bn),
            year_str.parse::<i32>(),
        ) {
            if let Some(date) = NaiveDate::from_ymd_opt(year, month, day) {
                let label = format!(
                    "{} {} {}",
                    caps.get(1).unwrap().as_str(),
                    month_bn,
                    caps.get(3).unwrap().as_str()
                );
                // Prefer upcoming deadline closest to today, or latest parsed
                match &best_date {
                    None => best_date = Some((date, label)),
                    Some((prev_d, _)) => {
                        if date >= today && (*prev_d < today || date < *prev_d) {
                            best_date = Some((date, label));
                        }
                    }
                }
            }
        }
    }

    if let Some((date, label)) = best_date {
        let days_left = (date - today).num_days();
        (Some(label), Some(days_left))
    } else {
        (None, None)
    }
}

pub fn extract_clean_summary(html: &str, max_chars: usize) -> String {
    static TAG_RE: OnceLock<Regex> = OnceLock::new();
    static WS_RE: OnceLock<Regex> = OnceLock::new();
    static STYLE_SCRIPT_RE: OnceLock<Regex> = OnceLock::new();

    let style_script_re = STYLE_SCRIPT_RE.get_or_init(|| {
        Regex::new(r"(?is)<(script|style|noscript)[^>]*>.*?</(script|style|noscript)>")
            .expect("valid regex")
    });
    let tag_re = TAG_RE.get_or_init(|| Regex::new(r"(?is)<[^>]+>").expect("valid regex"));
    let ws_re = WS_RE.get_or_init(|| Regex::new(r"\s+").expect("valid regex"));

    let without_scripts = style_script_re.replace_all(html, " ");
    let without_tags = tag_re.replace_all(&without_scripts, " ");
    let decoded = html_escape::decode_html_entities(&without_tags);
    let collapsed = ws_re.replace_all(&decoded, " ").trim().to_string();

    let mut chars = collapsed.chars();
    let truncated: String = chars.by_ref().take(max_chars).collect();
    if chars.next().is_some() {
        format!("{}…", truncated.trim_end())
    } else {
        truncated
    }
}

pub fn extract_images(html: &str) -> Vec<String> {
    static IMG_RE: OnceLock<Regex> = OnceLock::new();
    let re = IMG_RE.get_or_init(|| {
        Regex::new(r#"(?i)<img[^>]+src=["'](https?://[^"']+)["']"#).expect("valid regex")
    });
    let mut seen = Vec::new();
    for caps in re.captures_iter(html) {
        if let Some(m) = caps.get(1) {
            let url = m.as_str().to_string();
            if !seen.contains(&url) && !url.contains("data:image") {
                seen.push(url);
            }
        }
    }
    seen
}

pub fn sanitize_content_html(html: &str) -> String {
    static DANGEROUS_RE: OnceLock<Regex> = OnceLock::new();
    static EVENT_RE: OnceLock<Regex> = OnceLock::new();
    static JS_URI_RE: OnceLock<Regex> = OnceLock::new();

    let dangerous_re = DANGEROUS_RE.get_or_init(|| {
        Regex::new(
            r"(?is)<(script|iframe|ins|noscript|form|object|embed)[^>]*>.*?</(script|iframe|ins|noscript|form|object|embed)>",
        )
        .expect("valid regex")
    });
    let event_re = EVENT_RE.get_or_init(|| {
        Regex::new(r#"(?i)\son[a-z]+\s*=\s*("[^"]*"|'[^']*')"#).expect("valid regex")
    });
    let js_uri_re = JS_URI_RE.get_or_init(|| {
        Regex::new(r#"(?i)(href|src)\s*=\s*["']\s*(javascript|vbscript|data:text/html):[^"']*["']"#)
            .expect("valid regex")
    });

    let step1 = dangerous_re.replace_all(html, "");
    let step2 = event_re.replace_all(&step1, "");
    js_uri_re.replace_all(&step2, r#"$1="#""#).to_string()
}

pub fn decode_title(raw: &str) -> String {
    html_escape::decode_html_entities(raw).trim().to_string()
}
