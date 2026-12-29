import type { Metadata } from "next";
import { OwedStep } from "@/components/case/owed";

export const metadata: Metadata = { title: "What you can claim" };
export default function Page() { return <OwedStep />; }
