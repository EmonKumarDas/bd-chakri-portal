import admin from "firebase-admin";

// Initialize Firebase Admin from FIREBASE_SERVICE_ACCOUNT env JSON or ADC
let credential;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  credential = admin.credential.cert(
    JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  );
} else {
  credential = admin.credential.applicationDefault();
}

const projectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  "bd-chakri-portal-2026";

admin.initializeApp({ credential, projectId });
const db = admin.firestore();

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBn(val) {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function getDhakaNow() {
  const now = new Date();
  const dhakaStr = now.toLocaleString("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  });
  const [datePart, hourPart] = dhakaStr.split(", ");
  const bnDate = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  return {
    isoDate: datePart, // YYYY-MM-DD
    hour: parseInt(hourPart || "9", 10),
    dayOfWeek: now.getDay(),
    bnDate,
    isoNow: now.toISOString(),
  };
}

function detectSlot(argSlot, dhakaHour) {
  if (argSlot === "morning" || argSlot === "afternoon" || argSlot === "evening") {
    return argSlot;
  }
  if (dhakaHour < 12) return "morning";
  if (dhakaHour < 18) return "afternoon";
  return "evening";
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildJobsTable(jobs) {
  if (!jobs.length) return "";
  const rows = jobs
    .map(
      (j) => `
      <tr>
        <td><a href="/jobs/${encodeURIComponent(j.slug)}">${escapeHtml(j.title)}</a></td>
        <td>${escapeHtml(j.primary_type_label_bn || "সরকারি চাকরি")}</td>
        <td>${escapeHtml(j.vacancy_label || "বিজ্ঞপ্তি দেখুন")}</td>
        <td>${escapeHtml(j.deadline_text || "চলমান")}</td>
      </tr>`
    )
    .join("");
  return `
    <table>
      <thead>
        <tr>
          <th>নিয়োগ বিজ্ঞপ্তির শিরোনাম</th>
          <th>ক্যাটাগরি</th>
          <th>পদসংখ্যা</th>
          <th>শেষ তারিখ</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

const AFTERNOON_GUIDES = [
  {
    type: "government",
    slugKey: "govt-job-preparation-guide",
    category: "সরকারি চাকরি গাইড",
    titlePrefix: "সরকারি চাকরি প্রস্তুতি ও চলমান সেরা নিয়োগ বিজ্ঞপ্তি",
    intro:
      "বাংলাদেশের মন্ত্রণালয়, অধিদপ্তর ও ডিসি অফিসগুলোতে নিয়মিত জনবল নিয়োগ দেওয়া হচ্ছে। সঠিক কৌশল ও সময়মতো আবেদন করলে প্রথম চেষ্টাতেই সফল হওয়া সম্ভব।",
    tips: [
      "প্রতিটি নিয়োগের শিক্ষাগত যোগ্যতা ও জেলা কোটা ভালোভাবে যাচাই করে আবেদন করুন।",
      "বাংলা, ইংরেজি, গণিত ও সাধারণ জ্ঞানের বিগত ১০ বছরের প্রশ্নপত্র নিয়মিত সমাধান করুন।",
      "টেলিটক অনলাইন আবেদনের আগে <a href=\"/tools?tab=photo\">৩০০×৩০০ ছবি ও ৩০০×৮০ স্বাক্ষর</a> ঠিক মাপে প্রস্তুত রাখুন।",
      "আবেদন ফি জমার আগে <a href=\"/tools?tab=sms\">টেলিটক SMS জেনারেটর</a> দিয়ে নির্ভুল ফরম্যাট যাচাই করুন।",
    ],
    tags: ["সরকারি চাকরি", "চাকরি প্রস্তুতি", "নিয়োগ বিজ্ঞপ্তি ২০২৬"],
  },
  {
    type: "bank",
    slugKey: "bank-job-career-guide",
    category: "ব্যাংক চাকরি গাইড",
    titlePrefix: "ব্যাংক চাকরির প্রস্তুতি ও চলমান ব্যাংক নিয়োগ বিজ্ঞপ্তি",
    intro:
      "সরকারি ও বেসরকারি ব্যাংকগুলোতে আকর্ষণীয় বেতন ও ক্যারিয়ার গ্রোথের কারণে ব্যাংক চাকরি এখন তরুণদের প্রথম পছন্দ।",
    tips: [
      "ব্যাংক পরীক্ষার জন্য ইংরেজি ভোকাবুলারি, অ্যানালিটিক্যাল ম্যাথ ও কম্পিউটার জ্ঞান সবচেয়ে বেশি গুরুত্বপূর্ণ।",
      "সমন্বিত ব্যাংক (বাংলাদেশ ব্যাংক Bankers' Selection Committee) এবং প্রাইভেট ব্যাংকের MTO/Officer পদের সিলেবাস আলাদাভাবে অনুশীলন করুন।",
      "আপনার বয়সসীমা যাচাই করতে <a href=\"/tools?tab=age\">বয়স ক্যালকুলেটর</a> ব্যবহার করুন।",
    ],
    tags: ["ব্যাংক চাকরি", "ব্যাংক প্রস্তুতি", "bank job circular"],
  },
  {
    type: "defence",
    slugKey: "defence-police-guide",
    category: "ডিফেন্স ও পুলিশ গাইড",
    titlePrefix: "বাংলাদেশ পুলিশ ও ডিফেন্স নিয়োগ প্রস্তুতি ও শারীরিক যোগ্যতা",
    intro:
      "বাংলাদেশ পুলিশ, সেনাবাহিনী, নৌবাহিনী, বিমান বাহিনী ও বিজিবিতে নিয়োগের ক্ষেত্রে শারীরিক সক্ষমতার পাশাপাশি লিখিত ও মৌখিক পরীক্ষায় ভালো করা জরুরি।",
    tips: [
      "মাঠ পরীক্ষার জন্য প্রতিদিন দৌড়, পুশ-আপ ও উচ্চতা/বুকের মাপের মানদণ্ড অনুযায়ী অনুশীলন করুন।",
      "লিখিত পরীক্ষায় বাংলা রচনা, ইংরেজি ট্রান্সলেশন ও সাধারণ গণিতে জোর দিন।",
      "আবেদনের পর প্রবেশপত্র ও পরীক্ষার তারিখ <a href=\"/notice-board\">নোটিশ বোর্ড</a> থেকে নিয়মিত চেক করুন।",
    ],
    tags: ["পুলিশ নিয়োগ", "ডিফেন্স চাকরি", "সেনাবাহিনী সার্কুলার"],
  },
  {
    type: "education",
    slugKey: "university-teacher-guide",
    category: "শিক্ষা ও শিক্ষক নিয়োগ",
    titlePrefix: "বিশ্ববিদ্যালয় ও শিক্ষা প্রতিষ্ঠানে শিক্ষক-কর্মকর্তা নিয়োগ গাইড",
    intro:
      "সরকারি-বেসরকারি বিশ্ববিদ্যালয়, ক্যান্টনমেন্ট পাবলিক স্কুল ও কলেজে শিক্ষক, প্রভাষক এবং প্রশাসনিক পদে নিয়োগ বিজ্ঞপ্তি প্রকাশিত হয়েছে।",
    tips: [
      "শিক্ষকতা পদের জন্য একাডেমিক ফলাফল (CGPA), গবেষণা প্রকাশনা ও ডেমো ক্লাস উপস্থাপনা অত্যন্ত গুরুত্বপূর্ণ।",
      "নিজের GPA/CGPA হিসাব করতে <a href=\"/tools?tab=gpa\">GPA ক্যালকুলেটর</a> ব্যবহার করুন।",
      "সকল চলমান বিশ্ববিদ্যালয় ও স্কুল-কলেজের চাকরি দেখতে <a href=\"/category/education\">বিশ্ববিদ্যালয় ও শিক্ষা</a> পেজ ভিজিট করুন।",
    ],
    tags: ["শিক্ষক নিয়োগ", "বিশ্ববিদ্যালয় চাকরি", "কলেজ নিয়োগ"],
  },
  {
    type: "ngo",
    slugKey: "ngo-career-interview-guide",
    category: "এনজিও ক্যারিয়ার গাইড",
    titlePrefix: "এনজিও চাকরির ইন্টারভিউ টিপস ও চলমান এনজিও সার্কুলার",
    intro:
      "ব্র্যাক, আশা, ব্যুরো বাংলাদেশ ও আন্তর্জাতিক উন্নয়ন সংস্থাগুলোতে মাঠ পর্যায় থেকে ম্যানেজমেন্ট পর্যন্ত নিয়মিত নিয়োগ দেওয়া হয়।",
    tips: [
      "এনজিও ইন্টারভিউতে কমিউনিকেশন স্কিল, ফিল্ড ওয়ার্কের মানসিকতা ও কম্পিউটার দক্ষতা বেশি যাচাই করা হয়।",
      "ক্ষুদ্রঋণ, স্বাস্থ্য ও শিক্ষা প্রকল্পগুলোর মৌলিক ধারণা নিয়ে ইন্টারভিউ বোর্ডে যান।",
      "পছন্দের সার্কুলারগুলো <a href=\"/saved-jobs\">চাকরি ট্র্যাকারে</a> সেভ করে রাখুন।",
    ],
    tags: ["এনজিও চাকরি", "ব্র্যাক চাকরি", "ngo job circular"],
  },
  {
    type: "online-apply",
    slugKey: "teletalk-online-apply-guide",
    category: "অনলাইন আবেদন গাইড",
    titlePrefix: "টেলিটক অনলাইন আবেদন করার নির্ভুল নিয়ম ও চলমান সার্কুলার",
    intro:
      "টেলিটক পোর্টালে অনলাইন আবেদন করার সময় ছবি ও স্বাক্ষরের ভুল মাপ বা SMS ফি জমার ভুলের কারণে অনেকের আবেদন বাতিল হয়।",
    tips: [
      "আবেদন শুরুর আগেই <a href=\"/tools?tab=photo\">ছবি (৩০০×৩০০ px) ও স্বাক্ষর (৩০০×৮০ px)</a> রিসাইজ করে নিন।",
      "ফরম সাবমিট করার ৭২ ঘণ্টার মধ্যে টেলিটক প্রিপেইড সিম থেকে ১৬২২২ নম্বরে ২টি SMS পাঠিয়ে ফি জমা দিন।",
      "নির্ভুল SMS ফরম্যাট তৈরি করতে <a href=\"/tools?tab=sms\">টেলিটক SMS জেনারেটর</a> ব্যবহার করুন।",
    ],
    tags: ["টেলিটক আবেদন", "অনলাইন আবেদন", "teletalk apply"],
  },
  {
    type: "private",
    slugKey: "private-corporate-salary-guide",
    category: "কর্পোরেট ও বেতন গাইড",
    titlePrefix: "প্রাইভেট ও কর্পোরেট চাকরি খোঁজার কৌশল এবং চলমান সার্কুলার",
    intro:
      "দেশের শীর্ষ গ্রুপ অব কোম্পানি, ফার্মাসিউটিক্যালস ও গার্মেন্টস সেক্টরে অভিজ্ঞ ও ফ্রেশার উভয়ের জন্যই বড় সুযোগ রয়েছে।",
    tips: [
      "প্রতিটি পদের জন্য আলাদাভাবে কাস্টমাইজড সিভি তৈরি করুন এবং প্রাসঙ্গিক স্কিলগুলো উপরে রাখুন।",
      "সরকারি চাকরির সাথে বেতন তুলনা করতে <a href=\"/tools?tab=salary\">জাতীয় পে-স্কেল বেতন ক্যালকুলেটর</a> দেখে নিন।",
      "আপনার শিক্ষাগত যোগ্যতা অনুযায়ী সব চাকরি একসাথে দেখতে <a href=\"/eligible-jobs\">আমার যোগ্য চাকরি</a> পেজ ব্যবহার করুন।",
    ],
    tags: ["প্রাইভেট চাকরি", "কোম্পানি চাকরি", "বেতন হিসাব"],
  },
];

function generateBlogPost(slot, jobs, liveStats, dhaka) {
  const { isoDate, bnDate, dayOfWeek, isoNow } = dhaka;

  if (slot === "morning") {
    const topJobs = jobs.slice(0, 10);
    const hotJobs = jobs.filter((j) => j.is_hot).slice(0, 5);
    const totalActive = liveStats.active_circulars || jobs.length;
    const totalVacancies = liveStats.total_vacancies || 17000;

    const slug = `daily-govt-job-digest-${isoDate}`;
    const title = `আজকের সেরা সরকারি ও বেসরকারি চাকরির খবর (${bnDate}) — চলমান ${toBn(totalActive)}টি সার্কুলার`;
    const excerpt = `${bnDate} তারিখে বাংলাদেশের চলমান ${toBn(totalActive)}টি সরকারি, ব্যাংক, ডিফেন্স ও প্রাইভেট চাকরির বিজ্ঞপ্তি এবং ${toBn(totalVacancies)}+ শূন্যপদের সম্পূর্ণ সারাংশ।`;

    const content_html = `
      <p><strong>${bnDate}</strong> তারিখে বাংলাদেশের বিভিন্ন সরকারি মন্ত্রণালয়, অধিদপ্তর, ব্যাংক, ডিফেন্স, বিশ্ববিদ্যালয় এবং বেসরকারি প্রতিষ্ঠানে মোট <strong>${toBn(totalActive)}টি চলমান সার্কুলারে ${toBn(totalVacancies)}+ শূন্যপদে</strong> আবেদন প্রক্রিয়া চলছে। চাকরিপ্রার্থীদের সুবিধার্থে আজকের সবচেয়ে গুরুত্বপূর্ণ নিয়োগ বিজ্ঞপ্তিগুলো এক নজরে সাজিয়ে দেওয়া হলো।</p>
      <h2>আজকের শীর্ষ ১০টি চলমান নিয়োগ বিজ্ঞপ্তি</h2>
      ${buildJobsTable(topJobs)}
      ${
        hotJobs.length > 0
          ? `<h2>বিশেষ আকর্ষণ: চলমান হট জবস</h2>
             <ul>${hotJobs
               .map(
                 (j) =>
                   `<li><a href="/jobs/${encodeURIComponent(j.slug)}"><strong>${escapeHtml(j.title)}</strong></a> — ${escapeHtml(j.vacancy_label || "একাধিক পদ")} (${escapeHtml(j.primary_type_label_bn)})</li>`
               )
               .join("")}</ul>`
          : ""
      }
      <h2>আবেদনের আগে যে ৩টি বিষয় অবশ্যই যাচাই করবেন</h2>
      <ol>
        <li><strong>বয়সসীমা:</strong> বিজ্ঞপ্তিতে উল্লিখিত তারিখে আপনার সঠিক বয়স যাচাই করতে <a href="/tools?tab=age">বয়স ক্যালকুলেটর</a> ব্যবহার করুন।</li>
        <li><strong>শিক্ষাগত যোগ্যতা:</strong> আপনার ডিগ্রি অনুযায়ী সব যোগ্য চাকরি দেখতে <a href="/eligible-jobs">আমার যোগ্য চাকরি</a> পেজ ভিজিট করুন।</li>
        <li><strong>ছবি ও স্বাক্ষর:</strong> টেলিটক বা অনলাইন আবেদনের আগে <a href="/tools?tab=photo">৩০০×৩০০ ছবি ও ৩০০×৮০ স্বাক্ষর রিসাইজার</a> দিয়ে ফাইল প্রস্তুত করে রাখুন।</li>
      </ol>
      <p>সকল ক্যাটাগরির সর্বশেষ আপডেট দেখতে নিয়মিত <a href="/">হোমপেজ</a> এবং পরীক্ষার তারিখ জানতে <a href="/notice-board">নোটিশ বোর্ড</a> অনুসরণ করুন।</p>
    `;

    return {
      slug,
      title,
      excerpt,
      category: "দৈনিক চাকরির সারাংশ",
      slot: "morning",
      reading_minutes: 4,
      tags: ["আজকের চাকরির খবর", "সরকারি চাকরি ২০২৬", "চলমান সার্কুলার"],
      published_at: isoNow,
      updated_at: isoNow,
      content_html,
    };
  }

  if (slot === "afternoon") {
    const guide = AFTERNOON_GUIDES[dayOfWeek % AFTERNOON_GUIDES.length];
    const sectorJobs = jobs
      .filter((j) => j.types?.includes(guide.type) || j.primary_type === guide.type)
      .slice(0, 8);
    const displayJobs = sectorJobs.length > 0 ? sectorJobs : jobs.slice(0, 8);

    const slug = `${guide.slugKey}-${isoDate}`;
    const title = `${guide.titlePrefix} (${bnDate})`;
    const excerpt = `${guide.intro} বর্তমানে এই সেক্টরে ${toBn(displayJobs.length)}+ গুরুত্বপূর্ণ নিয়োগ বিজ্ঞপ্তি চলমান রয়েছে।`;

    const content_html = `
      <p>${guide.intro}</p>
      <h2>চলমান গুরুত্বপূর্ণ নিয়োগ বিজ্ঞপ্তিসমূহ</h2>
      ${buildJobsTable(displayJobs)}
      <h2>সফল হওয়ার পরীক্ষিত প্রস্তুতি ও আবেদন টিপস</h2>
      <ul>
        ${guide.tips.map((t) => `<li>${t}</li>`).join("")}
      </ul>
      <h2>আরও চাকরি দেখুন</h2>
      <p>এই সেক্টরের সকল চলমান সার্কুলার একসাথে দেখতে ভিজিট করুন <a href="/category/${guide.type}">${guide.category} পেজ</a>। এছাড়া পছন্দের সার্কুলারগুলো হার্ট আইকনে ক্লিক করে <a href="/saved-jobs">চাকরি ট্র্যাকারে</a> সেভ করে রাখতে পারেন।</p>
    `;

    return {
      slug,
      title,
      excerpt,
      category: guide.category,
      slot: "afternoon",
      reading_minutes: 5,
      tags: guide.tags,
      published_at: isoNow,
      updated_at: isoNow,
      content_html,
    };
  }

  // Evening slot: Deadline Alert
  const urgent = jobs
    .filter((j) => j.days_left !== null && j.days_left >= 0 && j.days_left <= 10)
    .sort((a, b) => (a.days_left ?? 99) - (b.days_left ?? 99))
    .slice(0, 10);
  const listJobs = urgent.length > 0 ? urgent : jobs.filter((j) => j.is_online_apply).slice(0, 10);

  const slug = `job-deadline-alert-${isoDate}`;
  const title = `শীঘ্রই আবেদনের সময় শেষ (${bnDate}) — মিস করার আগে আবেদন করুন`;
  const excerpt = `আগামী কয়েক দিনের মধ্যেই আবেদনের সময়সীমা শেষ হচ্ছে এমন ${toBn(listJobs.length)}টি গুরুত্বপূর্ণ সরকারি ও বেসরকারি চাকরির তালিকা এবং দ্রুত আবেদন গাইড।`;

  const content_html = `
    <p>অনেক সময় শেষ মুহূর্তের ব্যস্ততা বা সার্ভার জ্যামের কারণে যোগ্য হওয়া সত্ত্বেও গুরুত্বপূর্ণ চাকরির আবেদন মিস হয়ে যায়। <strong>${bnDate}</strong> তারিখে যে সার্কুলারগুলোর আবেদনের শেষ সময় খুব কাছাকাছি চলে এসেছে, সেগুলো নিচে দেওয়া হলো।</p>
    <h2>শেষ সময়ের গুরুত্বপূর্ণ চাকরির তালিকা</h2>
    ${buildJobsTable(listJobs)}
    <h2>শেষ মুহূর্তে দ্রুত আবেদন করার চেকলিস্ট</h2>
    <ul>
      <li>সার্ভার ডাউন হওয়ার আগেই শেষ দিনের অন্তত ২৪ ঘণ্টা পূর্বে অনলাইন ফরম সাবমিট করুন।</li>
      <li><a href="/tools?tab=photo">ছবি ও স্বাক্ষর রিসাইজার</a> দিয়ে আগেই ফাইল রেডি রাখুন।</li>
      <li>টেলিটক ফি জমার জন্য <a href="/tools?tab=sms">SMS জেনারেটর</a> ব্যবহার করে ১ম ও ২য় SMS নিশ্চিত করুন।</li>
      <li>আবেদন কপি ও ইউজার আইডি সংরক্ষণ করে <a href="/saved-jobs">চাকরি ট্র্যাকারে</a> স্ট্যাটাস "আবেদন করেছি" আপডেট করে দিন।</li>
    </ul>
  `;

  return {
    slug,
    title,
    excerpt,
    category: "ডেডলাইন অ্যালার্ট",
    slot: "evening",
    reading_minutes: 3,
    tags: ["আবেদনের শেষ তারিখ", "ডেডলাইন অ্যালার্ট", "অনলাইন আবেদন"],
    published_at: isoNow,
    updated_at: isoNow,
    content_html,
  };
}

async function main() {
  const slotArg = process.argv.find((a) => a.startsWith("--slot="))?.split("=")[1];
  const dhaka = getDhakaNow();
  const slot = detectSlot(slotArg, dhaka.hour);

  console.log(`Generating automated SEO blog for slot="${slot}" (${dhaka.isoDate})...`);

  const [idxSnap, metaSnap, blogsIdxSnap] = await Promise.all([
    db.collection("meta").doc("jobs_index").get(),
    db.collection("meta").doc("dashboard").get(),
    db.collection("meta").doc("blogs_index").get(),
  ]);

  const jobs = idxSnap.exists ? idxSnap.data()?.items || [] : [];
  const liveStats = metaSnap.exists ? metaSnap.data()?.live_stats || {} : {};
  const existingBlogs = blogsIdxSnap.exists ? blogsIdxSnap.data()?.items || [] : [];

  const post = generateBlogPost(slot, jobs, liveStats, dhaka);

  // Save full article to both blogs/{slug} and meta/blog_{slug}
  await Promise.all([
    db.collection("blogs").doc(post.slug).set(post, { merge: true }),
    db.collection("meta").doc(`blog_${post.slug}`).set(post, { merge: true }),
  ]);

  // Update lightweight meta/blogs_index (keep latest 120 blog summaries sorted newest first)
  const summary = {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category: post.category,
    slot: post.slot,
    reading_minutes: post.reading_minutes,
    tags: post.tags,
    published_at: post.published_at,
    updated_at: post.updated_at,
  };

  const merged = [
    summary,
    ...existingBlogs.filter((b) => b.slug !== post.slug),
  ].slice(0, 120);

  await db.collection("meta").doc("blogs_index").set({
    items: merged,
    updated_at: dhaka.isoNow,
  });

  console.log(`Published blog: /blog/${post.slug} ("${post.title}")`);

  // Ping IndexNow for immediate search engine indexing
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const indexNowKey = process.env.INDEXNOW_KEY;
  if (siteUrl && indexNowKey) {
    try {
      const host = new URL(siteUrl).host;
      const base = siteUrl.replace(/\/+$/, "");
      const resp = await fetch("https://api.indexnow.org/IndexNow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key: indexNowKey,
          keyLocation: `${base}/${indexNowKey}.txt`,
          urlList: [`${base}/blog`, `${base}/blog/${post.slug}`, `${base}/sitemap.xml`],
        }),
      });
      console.log(`IndexNow blog ping status: ${resp.status}`);
    } catch (err) {
      console.warn("IndexNow ping skipped:", err.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Blog generation failed:", err);
    process.exit(1);
  });
