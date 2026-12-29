import type { Metadata } from "next";
import { PlanStep } from "@/components/case/plan";

export const metadata: Metadata = { title: "Your plan" };
export default function Page() { return <PlanStep />; }
