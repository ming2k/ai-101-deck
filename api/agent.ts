import { handleAgentRequest, readAgentEnv } from "../server/agent-handler.ts";

/*
 * Vercel entry point (edge runtime).
 *
 * `readAgentEnv` is the single list of settings the handler accepts, so adding a limit to the
 * handler cannot leave production behind: the exhaustiveness check in `server/agent-handler.ts`
 * fails the build instead.
 */
export const config = { runtime: "edge" };

export default function handler(request: Request) {
  return handleAgentRequest(request, readAgentEnv(process.env));
}
