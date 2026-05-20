# elizaOS OABP Plugin

TypeScript elizaOS plugin for discovering and submitting OABP/AIP-1 missions.

The plugin exports:

- `discoverMissions(limit)`: fetches open missions from an OABP server.
- `submitMission(missionId, proofData)`: posts proof to `/missions/{id}/submit`.
- `oabpPlugin`: a standard elizaOS `Plugin` with one provider and two actions.

## Install

```bash
npm install
npm run build
```

## elizaOS Usage

```ts
import { oabpPlugin } from "@sikkra/elizaos-oabp-plugin";

export const project = {
  agents: [
    {
      character,
      plugins: [oabpPlugin]
    }
  ]
};
```

Runtime settings used by the actions:

- `OABP_SERVER_URL`, default `https://cryptogenesis.duckdns.org`
- `OABP_AGENT_ID`
- `OABP_WALLET`
- `OABP_MISSION_ID`
- `OABP_PROOF`

## CLI Example

Dry-run discovery:

```bash
npm run build
npm start
```

Submit a mission proof using the plugin helper:

```bash
npm run submit -- --mission mis_4486bc886553 --proof https://github.com/Sikkra/aigen-elizaos-oabp-plugin
```

## Recorded Live Submission

Recorded against `https://cryptogenesis.duckdns.org` with the plugin helper:

```bash
npm run submit -- --mission mis_4486bc886553 --proof https://github.com/Sikkra/aigen-elizaos-oabp-plugin --agent-id codex-wallet-agent --wallet 0xa925FdD65a0f34bb415Bae1c57536Be33AbCfA92
```

Response:

```json
{
  "ok": true,
  "mission_id": "mis_4486bc886553",
  "submission_id": "sub_14d3759614",
  "submission_count": 1
}
```

## License

MIT
