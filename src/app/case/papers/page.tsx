import type { Metadata } from "next";
import { PapersStep } from "@/components/case/papers";

export const metadata: Metadata = { title: "Your papers" };
export default function Page() { return <PapersStep />; }
