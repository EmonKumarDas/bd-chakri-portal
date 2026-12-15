import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "../lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8f9",
    theme_color: "#1e73be",
    lang: "bn",
  };
}
