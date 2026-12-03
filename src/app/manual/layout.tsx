import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manual builder",
  robots: { index: false, follow: false },
};

export default function ManualLayout({ children }: { children: React.ReactNode }) {
  return children;
}
