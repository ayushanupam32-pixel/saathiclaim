import type { Metadata } from "next";
import { StoryStep } from "@/components/case/story";

export const metadata: Metadata = { title: "Your story" };
export default function Page() { return <StoryStep />; }
