import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "সেভ করা চাকরি",
  description: "আপনার সেভ করা ও আবেদনকৃত চাকরির তালিকা।",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SavedJobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
