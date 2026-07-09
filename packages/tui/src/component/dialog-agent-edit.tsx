import { createMemo } from "solid-js"
import type { Agent } from "@opencode-ai/sdk/v2"
import { useLocal } from "../context/local"
import { useData } from "../context/data"
import { useSync } from "../context/sync"
import { useSDK } from "../context/sdk"
import { DialogSelect } from "../ui/dialog-select"
import { DialogPrompt } from "../ui/dialog-prompt"
import { useDialog } from "../ui/dialog"
import { useToast } from "../ui/toast"
import { DialogModel } from "./dialog-model"

export function DialogAgentEdit() {
  const local = useLocal()
  const dialog = useDialog()

  const options = createMemo(() =>
    local.agent.list().map((item) => {
      return {
        value: item.name,
        title: item.name,
        description: item.native ? "native" : item.description,
      }
    }),
  )

  return (
    <DialogSelect
      title="Edit agent — select agent"
      options={options()}
      onSelect={(option) => {
        const agent = local.agent.list().find((item) => item.name === option.value)
        if (!agent) return
        dialog.replace(() => <DialogFieldForAgent agent={agent} />)
      }}
    />
  )
}

function DialogFieldForAgent(props: { agent: Agent }) {
  const dialog = useDialog()

  // Note: permission is intentionally not editable here — AgentV2UpdateInput has no permission field.
  return (
    <DialogSelect
      title={`Edit ${props.agent.name} — select field`}
      options={[
        { value: "prompt", title: "System prompt", description: "Edit the agent's system prompt" },
        { value: "model", title: "Model", description: "Set the agent's model" },
        { value: "description", title: "Description", description: "Edit the agent's description" },
        { value: "mode", title: "Mode", description: "Set the agent's mode" },
        { value: "color", title: "Color", description: "Set the agent's color" },
        { value: "steps", title: "Steps", description: "Set the max steps" },
        { value: "temperature", title: "Temperature", description: "Set the temperature" },
        { value: "top_p", title: "Top P", description: "Set the top_p" },
      ]}
      onSelect={(option) => {
        if (option.value === "model") {
          dialog.replace(() => <DialogModelForAgent agentName={props.agent.name} />)
          return
        }
        if (option.value === "description") {
          dialog.replace(() => <DialogDescriptionForAgent agent={props.agent} />)
          return
        }
        if (option.value === "mode") {
          dialog.replace(() => <DialogModeForAgent agent={props.agent} />)
          return
        }
        if (option.value === "color") {
          dialog.replace(() => <DialogColorForAgent agent={props.agent} />)
          return
        }
        if (option.value === "steps") {
          dialog.replace(() => <DialogStepsForAgent agent={props.agent} />)
          return
        }
        if (option.value === "temperature") {
          dialog.replace(() => <DialogTemperatureForAgent agent={props.agent} />)
          return
        }
        if (option.value === "top_p") {
          dialog.replace(() => <DialogTopPForAgent agent={props.agent} />)
          return
        }
        dialog.replace(() => <DialogPromptForAgent agent={props.agent} />)
      }}
    />
  )
}

function DialogPromptForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set system prompt for ${props.agent.name}`}
      value={props.agent.prompt ?? ""}
      placeholder="Enter system prompt"
      onConfirm={(prompt) => {
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { prompt } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated system prompt for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set system prompt for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogModelForAgent(props: { agentName: string }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogModel
      title={`Set model for ${props.agentName}`}
      onModelSelect={(providerID, modelID) => {
        dialog.clear()
        sdk.client.v2.agent
          .update(
            { agentID: props.agentName, agentV2UpdateInput: { model: `${providerID}/${modelID}` } },
            { throwOnError: true },
          )
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `${props.agentName} now uses ${providerID}/${modelID}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set model for ${props.agentName}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogDescriptionForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set description for ${props.agent.name}`}
      value={props.agent.description ?? ""}
      placeholder="Enter description"
      onConfirm={(description) => {
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { description } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated description for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set description for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogColorForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set color for ${props.agent.name}`}
      value={props.agent.color ?? ""}
      placeholder="primary, accent, or hex"
      onConfirm={(color) => {
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { color } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated color for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set color for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogModeForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogSelect<"subagent" | "primary" | "all">
      title={`Set mode for ${props.agent.name}`}
      current={props.agent.mode}
      options={[
        { value: "subagent", title: "Subagent", description: "Only usable as a subagent" },
        { value: "primary", title: "Primary", description: "Usable as a primary agent" },
        { value: "all", title: "All", description: "Usable as both primary and subagent" },
      ]}
      onSelect={(option) => {
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { mode: option.value } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `${props.agent.name} mode set to ${option.value}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set mode for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogStepsForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set max steps for ${props.agent.name}`}
      value={props.agent.steps !== undefined ? String(props.agent.steps) : ""}
      placeholder="Enter max steps"
      onConfirm={(raw) => {
        const parsed = Number.parseInt(raw, 10)
        if (raw.trim() === "" || Number.isNaN(parsed)) {
          toast.show({ title: "Invalid number", message: "Steps must be a number", variant: "error" })
          return
        }
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { steps: parsed } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated max steps for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set max steps for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogTemperatureForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set temperature for ${props.agent.name}`}
      value={props.agent.temperature !== undefined ? String(props.agent.temperature) : ""}
      placeholder="Enter temperature (0-2)"
      onConfirm={(raw) => {
        const parsed = Number.parseFloat(raw)
        if (raw.trim() === "" || Number.isNaN(parsed)) {
          toast.show({ title: "Invalid number", message: "Temperature must be a number", variant: "error" })
          return
        }
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { temperature: parsed } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated temperature for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set temperature for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}

function DialogTopPForAgent(props: { agent: Agent }) {
  const sdk = useSDK()
  const data = useData()
  const sync = useSync()
  const toast = useToast()
  const dialog = useDialog()

  return (
    <DialogPrompt
      title={`Set top_p for ${props.agent.name}`}
      value={props.agent.topP !== undefined ? String(props.agent.topP) : ""}
      placeholder="Enter top_p (0-1)"
      onConfirm={(raw) => {
        const parsed = Number.parseFloat(raw)
        if (raw.trim() === "" || Number.isNaN(parsed)) {
          toast.show({ title: "Invalid number", message: "Top P must be a number", variant: "error" })
          return
        }
        dialog.clear()
        sdk.client.v2.agent
          .update({ agentID: props.agent.name, agentV2UpdateInput: { top_p: parsed } }, { throwOnError: true })
          .then(async () => {
            await data.location.agent.refresh()
            await sync.bootstrap()
            toast.show({
              title: "Agent updated",
              message: `Updated top_p for ${props.agent.name}`,
              variant: "success",
            })
          })
          .catch(() => {
            toast.show({
              title: "Failed to update agent",
              message: `Could not set top_p for ${props.agent.name}`,
              variant: "error",
            })
          })
      }}
    />
  )
}
