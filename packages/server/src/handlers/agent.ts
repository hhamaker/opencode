import { AgentV2 } from "@opencode-ai/core/agent"
import { Config } from "@opencode-ai/core/config"
import { Effect } from "effect"
import { HttpApiBuilder } from "effect/unstable/httpapi"
import { Api } from "../api"
import { response } from "../location"

export const AgentHandler = HttpApiBuilder.group(Api, "server.agent", (handlers) =>
  handlers
    .handle("agent.list", () =>
      Effect.gen(function* () {
        return yield* response(AgentV2.Service.use((agent) => agent.all()))
      }),
    )
    .handle(
      "agent.update",
      Effect.fn(function* (ctx) {
        const config = yield* Config.Service
        const agents = yield* AgentV2.Service
        yield* config.updateAgent(ctx.params.agentID, ctx.payload)
        yield* agents.reload()
        const updated = (yield* agents.get(ctx.params.agentID)) ?? AgentV2.Info.empty(ctx.params.agentID)
        return yield* response(Effect.succeed(updated))
      }),
    ),
)
