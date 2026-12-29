import type { Metadata } from "next";
import { DevelopersPage } from "@/components/pages/developers";
export const metadata: Metadata = { title: "Rules API for developers" };
export default function Page() { return <DevelopersPage />; }
