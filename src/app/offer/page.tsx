import type { Metadata } from "next";
import { OfferPage } from "@/components/pages/offer";
export const metadata: Metadata = { title: "Check an insurance offer", description: "Compare an accident settlement offer with the Supreme Court's method, line by line." };
export default function Page() { return <OfferPage />; }
