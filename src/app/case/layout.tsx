import type { ReactNode } from "react";
import { CaseProgress } from "@/components/site";

export default function CaseLayout({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-page px-4 pt-6"><CaseProgress />{children}</div>;
}
