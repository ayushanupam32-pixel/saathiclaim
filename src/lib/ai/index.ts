import "server-only";
import { claudeProvider } from "./claude";
import { mockProvider } from "./mock";

export const getProvider = () => (process.env.ANTHROPIC_API_KEY ? claudeProvider : mockProvider);
