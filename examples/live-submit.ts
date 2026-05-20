import { DEFAULT_OABP_SERVER, discoverMissions, formatMissionSummary, submitMission } from "../src/index.js";

function readArg(name: string, fallback = ""): string {
  const index = process.argv.indexOf(name);
  if (index === -1 || index + 1 >= process.argv.length) {
    return fallback;
  }
  return process.argv[index + 1] ?? fallback;
}

async function main(): Promise<void> {
  const serverUrl = readArg("--server", DEFAULT_OABP_SERVER);
  const limit = Number(readArg("--limit", "5"));
  const dryRun = process.argv.includes("--dry-run");
  const missionId = readArg("--mission");
  const proof = readArg("--proof");
  const submitterAgentId = readArg("--agent-id", "codex-wallet-agent");
  const submitterWallet = readArg("--wallet", "0xa925FdD65a0f34bb415Bae1c57536Be33AbCfA92");

  const missions = await discoverMissions({ serverUrl, limit });
  console.log(`Discovered ${missions.length} missions from ${serverUrl}`);
  console.log(formatMissionSummary(missions));

  if (dryRun) {
    console.log("Dry run complete; no submission posted.");
    return;
  }

  if (!missionId || !proof) {
    throw new Error("Use --mission <id> and --proof <repo-url-or-proof> unless --dry-run is set.");
  }

  const response = await submitMission({
    serverUrl,
    missionId,
    proof,
    submitterAgentId,
    submitterWallet,
    metadata: {
      example: "examples/live-submit.ts",
      framework: "elizaOS"
    }
  });

  console.log("Submission response:");
  console.log(JSON.stringify(response, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
