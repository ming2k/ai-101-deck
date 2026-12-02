import { handleAgentRequest } from "../server/agent-handler";

export const config = { runtime: "edge" };

export default function handler(request: Request) {
  return handleAgentRequest(request, {
    OPENCODE_API_KEY: process.env.OPENCODE_API_KEY,
    OPENCODE_BASE_URL: process.env.OPENCODE_BASE_URL,
    OPENCODE_MODEL: process.env.OPENCODE_MODEL,
    AGENT_RATE_LIMIT_PER_MIN: process.env.AGENT_RATE_LIMIT_PER_MIN,
  });
}
