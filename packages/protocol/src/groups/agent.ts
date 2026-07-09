import { Agent } from "@opencode-ai/schema/agent"
import { Location } from "@opencode-ai/schema/location"
import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/unstable/httpapi"
import { LocationQuery, locationQueryOpenApi } from "./location"

export const AgentGroup = HttpApiGroup.make("server.agent").add(
  HttpApiEndpoint.get("agent.list", "/api/agent", {
    query: LocationQuery,
    success: Location.response(Schema.Array(Agent.Info)),
  })
    .annotateMerge(locationQueryOpenApi)
    .annotateMerge(
      OpenApi.annotations({
        identifier: "v2.agent.list",
        summary: "List agents",
        description: "Retrieve currently registered agents.",
      }),
    ),
)
  .add(
    HttpApiEndpoint.patch("agent.update", "/api/agent/:agentID", {
      params: { agentID: Agent.ID },
      query: LocationQuery,
      payload: Agent.UpdateInput,
      success: Location.response(Agent.Info),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "v2.agent.update",
          summary: "Update agent",
          description: "Persist partial settings for one agent and return the updated agent.",
        }),
      ),
  )
