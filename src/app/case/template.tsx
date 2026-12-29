import type { ReactNode } from "react";

/** Next.js remounts a template on every step, so each step arrives with one small movement. */
export default function StepTemplate({ children }: { children: ReactNode }) {
  return <div className="arrive">{children}</div>;
}
