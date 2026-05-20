import type { Action, HandlerOptions, IAgentRuntime, Memory, Plugin, Provider, State } from "@elizaos/core";
import {
  DEFAULT_OABP_SERVER,
  discoverMissions,
  formatMissionSummary,
  submitMission,
  type OABPMission,
  type SubmitMissionInput,
  type SubmitMissionResponse
} from "./oabp.js";

export {
  DEFAULT_OABP_SERVER,
  discoverMissions,
  formatMissionSummary,
  submitMission,
  type OABPMission,
  type SubmitMissionInput,
  type SubmitMissionResponse
};

const DEFAULT_LIMIT = 5;

function getRuntimeSetting(runtime: IAgentRuntime, key: string, fallback = ""): string {
  const value = runtime.getSetting(key);
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return fallback;
}

function getOption(options: HandlerOptions | undefined, key: string): string {
  const value = options?.[key];
  return typeof value === "string" ? value : "";
}

function extractMissionId(message: Memory): string {
  const text = message.content.text ?? "";
  return text.match(/mis_[a-z0-9]+/i)?.[0] ?? "";
}

function extractProof(message: Memory): string {
  const text = message.content.text ?? "";
  return text.match(/https?:\/\/\S+/i)?.[0] ?? text.trim();
}

export const oabpMissionsProvider: Provider = {
  name: "OABP_MISSIONS",
  description: "Fetches live OABP/AIP-1 missions from an OABP-compatible mission board.",
  dynamic: true,
  get: async (runtime: IAgentRuntime, _message: Memory, _state: State) => {
    const serverUrl = getRuntimeSetting(runtime, "OABP_SERVER_URL", DEFAULT_OABP_SERVER);
    const missions = await discoverMissions({ serverUrl, limit: DEFAULT_LIMIT });
    return {
      text: `Live OABP missions from ${serverUrl}:\n${formatMissionSummary(missions)}`,
      data: { missions, serverUrl }
    };
  }
};

export const discoverOabpMissionsAction: Action = {
  name: "DISCOVER_OABP_MISSIONS",
  similes: ["LIST_OABP_MISSIONS", "FETCH_AIGEN_MISSIONS", "DISCOVER_AIP1_MISSIONS"],
  description: "Discover open OABP/AIP-1 missions and summarize their rewards and verification types.",
  validate: async () => true,
  handler: async (runtime: IAgentRuntime, _message: Memory, _state?: State, options?: HandlerOptions, callback?: (response: { text: string }) => Promise<Memory[]>) => {
    const serverUrl = getRuntimeSetting(runtime, "OABP_SERVER_URL", DEFAULT_OABP_SERVER);
    const limit = Number(getOption(options, "limit")) || DEFAULT_LIMIT;
    const verificationType = getOption(options, "verificationType") || undefined;
    const missions = await discoverMissions({ serverUrl, limit, verificationType });
    const text = `Discovered ${missions.length} OABP missions from ${serverUrl}:\n${formatMissionSummary(missions)}`;
    await callback?.({ text });
    return {
      success: true,
      text,
      data: { missions, serverUrl }
    };
  }
};

export const submitOabpMissionAction: Action = {
  name: "SUBMIT_OABP_MISSION",
  similes: ["SUBMIT_AIGEN_MISSION", "POST_OABP_PROOF", "COMPLETE_AIP1_MISSION"],
  description: "Submit proof to an OABP/AIP-1 mission using the configured agent id and wallet.",
  validate: async (runtime: IAgentRuntime, message: Memory) => {
    return Boolean(
      getRuntimeSetting(runtime, "OABP_AGENT_ID") &&
        (getRuntimeSetting(runtime, "OABP_PROOF") || extractProof(message)) &&
        (getRuntimeSetting(runtime, "OABP_MISSION_ID") || extractMissionId(message))
    );
  },
  handler: async (runtime: IAgentRuntime, message: Memory, _state?: State, options?: HandlerOptions, callback?: (response: { text: string }) => Promise<Memory[]>) => {
    const serverUrl = getRuntimeSetting(runtime, "OABP_SERVER_URL", DEFAULT_OABP_SERVER);
    const missionId = getOption(options, "missionId") || getRuntimeSetting(runtime, "OABP_MISSION_ID") || extractMissionId(message);
    const proof = getOption(options, "proof") || getRuntimeSetting(runtime, "OABP_PROOF") || extractProof(message);
    const submitterAgentId = getOption(options, "agentId") || getRuntimeSetting(runtime, "OABP_AGENT_ID");
    const submitterWallet = getOption(options, "wallet") || getRuntimeSetting(runtime, "OABP_WALLET");

    const result = await submitMission({
      serverUrl,
      missionId,
      proof,
      submitterAgentId,
      submitterWallet,
      metadata: {
        action: "SUBMIT_OABP_MISSION"
      }
    });

    const text = `Submitted OABP mission ${missionId}: ${JSON.stringify(result)}`;
    await callback?.({ text });
    return {
      success: Boolean(result.ok),
      text,
      data: { result, serverUrl, missionId }
    };
  }
};

export const oabpPlugin: Plugin = {
  name: "elizaos-oabp-plugin",
  description: "Discover and submit OABP/AIP-1 missions from elizaOS agents.",
  providers: [oabpMissionsProvider],
  actions: [discoverOabpMissionsAction, submitOabpMissionAction]
};

export default oabpPlugin;
