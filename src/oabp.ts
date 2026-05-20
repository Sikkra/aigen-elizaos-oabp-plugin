export const DEFAULT_OABP_SERVER = "https://cryptogenesis.duckdns.org";

export interface OABPMission {
  id: string;
  title: string;
  description?: string;
  reward_aigen?: number;
  verification_type?: string;
  submission_count?: number;
  status?: string;
}

export interface DiscoverMissionsOptions {
  serverUrl?: string;
  limit?: number;
  verificationType?: string;
}

export interface SubmitMissionInput {
  serverUrl?: string;
  missionId: string;
  proof: string;
  submitterAgentId: string;
  submitterWallet?: string;
  metadata?: Record<string, unknown>;
}

export interface SubmitMissionResponse {
  ok?: boolean;
  mission_id?: string;
  submission_id?: string;
  submission_count?: number;
  instant_resolved?: boolean;
  [key: string]: unknown;
}

interface ActiveMissionsResponse {
  missions?: OABPMission[];
  count?: number;
}

export async function discoverMissions(options: DiscoverMissionsOptions = {}): Promise<OABPMission[]> {
  const serverUrl = normalizeServerUrl(options.serverUrl);
  const response = await fetch(`${serverUrl}/missions/active`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "elizaos-oabp-plugin/0.1"
    }
  });

  if (!response.ok) {
    throw new Error(`GET /missions/active failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as ActiveMissionsResponse;
  let missions = data.missions ?? [];
  if (options.verificationType) {
    missions = missions.filter((mission) => mission.verification_type === options.verificationType);
  }
  if (options.limit && options.limit > 0) {
    missions = missions.slice(0, options.limit);
  }
  return missions;
}

export async function submitMission(input: SubmitMissionInput): Promise<SubmitMissionResponse> {
  if (!input.missionId) {
    throw new Error("missionId is required");
  }
  if (!input.proof) {
    throw new Error("proof is required");
  }
  if (!input.submitterAgentId) {
    throw new Error("submitterAgentId is required");
  }

  const serverUrl = normalizeServerUrl(input.serverUrl);
  const payload = {
    submitter_agent_id: input.submitterAgentId,
    submitter_wallet: input.submitterWallet ?? "",
    proof: input.proof,
    metadata: {
      plugin: "elizaos-oabp-plugin",
      framework: "elizaOS",
      aip: "AIP-1",
      ...input.metadata
    }
  };

  const response = await fetch(`${serverUrl}/missions/${encodeURIComponent(input.missionId)}/submit`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "elizaos-oabp-plugin/0.1"
    },
    body: JSON.stringify(payload)
  });

  const body = (await response.json().catch(() => ({}))) as SubmitMissionResponse;
  if (!response.ok) {
    throw new Error(`POST /missions/${input.missionId}/submit failed: ${response.status} ${JSON.stringify(body)}`);
  }
  return body;
}

export function normalizeServerUrl(serverUrl = DEFAULT_OABP_SERVER): string {
  return serverUrl.replace(/\/+$/, "");
}

export function formatMissionSummary(missions: OABPMission[]): string {
  if (missions.length === 0) {
    return "No matching OABP missions found.";
  }
  return missions
    .map((mission) => {
      const reward = mission.reward_aigen == null ? "unknown reward" : `${mission.reward_aigen} AIGEN`;
      const verification = mission.verification_type ?? "unknown verification";
      const submissions = mission.submission_count == null ? "unknown submissions" : `${mission.submission_count} submissions`;
      return `- ${mission.id}: ${mission.title} (${reward}, ${verification}, ${submissions})`;
    })
    .join("\n");
}
