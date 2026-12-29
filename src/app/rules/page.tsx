import type { Metadata } from "next";
import { RulesPage } from "@/components/pages/rules";
export const metadata: Metadata = { title: "Rules and official sources", description: "Every rule SaathiClaim uses, with the government page it comes from." };
export default function Page() { return <RulesPage />; }
