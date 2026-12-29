import type { Metadata } from "next";
import { TrackStep } from "@/components/case/track";

export const metadata: Metadata = { title: "Track your claims" };
export default function Page() { return <TrackStep />; }
