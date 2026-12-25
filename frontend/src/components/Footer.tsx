import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#e2e8f0] bg-white text-[#334155]">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h3 className="mb-3 text-base font-bold text-[#0f172a]">
            চাকরির ক্যাটাগরি
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/category/government" className="hover:text-[#155a96]">
                সরকারি চাকরি
              </Link>
            </li>
            <li>
              <Link href="/category/bank" className="hover:text-[#155a96]">
                ব্যাংক চাকরি
              </Link>
            </li>
            <li>
              <Link href="/category/defence" className="hover:text-[#155a96]">
                ডিফেন্স ও পুলিশ
              </Link>
            </li>
            <li>
              <Link href="/category/education" className="hover:text-[#155a96]">
                বিশ্ববিদ্যালয় ও শিক্ষা প্রতিষ্ঠান
              </Link>
            </li>
            <li>
              <Link href="/category/ngo" className="hover:text-[#155a96]">
                এনজিও চাকরি
              </Link>
            </li>
            <li>
              <Link href="/category/private" className="hover:text-[#155a96]">
                প্রাইভেট ও কোম্পানি
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-base font-bold text-[#0f172a]">জব টুলস</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/age-calculator" className="hover:text-[#155a96]">
                বয়স ক্যালকুলেটর
              </Link>
            </li>
            <li>
              <Link href="/photo-resizer" className="hover:text-[#155a96]">
                ছবি ও স্বাক্ষর রিসাইজার (টেলিটক)
              </Link>
            </li>
            <li>
              <Link href="/salary-calculator" className="hover:text-[#155a96]">
                বেতন হিসাব (পে-স্কেল ২০২৬)
              </Link>
            </li>
            <li>
              <Link href="/teletalk-sms" className="hover:text-[#155a96]">
                টেলিটক SMS জেনারেটর
              </Link>
            </li>
            <li>
              <Link href="/gpa-calculator" className="hover:text-[#155a96]">
                GPA ও CGPA ক্যালকুলেটর
              </Link>
            </li>
            <li>
              <Link href="/taka-in-words" className="hover:text-[#155a96]">
                টাকা কথায় লেখা
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-base font-bold text-[#0f172a]">
            দরকারি লিংক
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/blog" className="hover:text-[#155a96]">
                ক্যারিয়ার ও প্রস্তুতি ব্লগ
              </Link>
            </li>
            <li>
              <Link href="/notice-board" className="hover:text-[#155a96]">
                নোটিশ বোর্ড ও পরীক্ষার সময়সূচী
              </Link>
            </li>
            <li>
              <Link href="/eligible-jobs" className="hover:text-[#155a96]">
                আমার যোগ্য চাকরি
              </Link>
            </li>
            <li>
              <Link href="/saved-jobs" className="hover:text-[#155a96]">
                চাকরি ট্র্যাকার
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-[#155a96]">
                আমাদের সম্পর্কে
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-[#155a96]">
                যোগাযোগ করুন
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-base font-bold text-[#0f172a]">
            সাইট সম্পর্কে
          </h3>
          <p className="text-sm leading-relaxed text-[#475569]">
            বাংলাদেশের সরকারি, ব্যাংক, ডিফেন্স, এনজিও, বিশ্ববিদ্যালয়, ফার্মাসিউটিক্যালস ও
            বেসরকারি প্রতিষ্ঠানের সর্বশেষ নিয়োগ বিজ্ঞপ্তি এবং চাকরিপ্রার্থীদের প্রয়োজনীয় সকল
            টুলস এক জায়গায়।
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#475569]">
            <Link href="/privacy-policy" className="hover:text-[#155a96]">
              প্রাইভেসি পলিসি
            </Link>
            <span>·</span>
            <Link href="/disclaimer" className="hover:text-[#155a96]">
              ডিসক্লেইমার
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-[#e2e8f0] bg-[#f8fafc] py-4 text-center text-xs text-[#475569]">
        © ২০২৬ বিডি সরকারি চাকরি (bdgovtchakri.com) — সকল অধিকার সংরক্ষিত।
      </div>
    </footer>
  );
}
