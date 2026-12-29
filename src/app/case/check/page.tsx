import type { Metadata } from "next";
import { CheckStep } from "@/components/case/check";

export const metadata: Metadata = { title: "Check the facts" };
export default function Page() { return <CheckStep />; }
