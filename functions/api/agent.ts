import { handleAgentRequest, type AgentEnv } from "../../server/agent-handler";

export async function onRequest(context: { request: Request; env: AgentEnv }) {
  return handleAgentRequest(context.request, context.env);
}
