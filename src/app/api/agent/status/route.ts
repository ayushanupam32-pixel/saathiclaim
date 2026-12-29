import { getProvider } from "@/lib/ai";
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ provider: getProvider().name });
