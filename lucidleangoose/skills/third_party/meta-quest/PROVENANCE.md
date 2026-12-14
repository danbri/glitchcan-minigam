# Vendored Meta Quest agent skills: source, licence, changes, security review

## Source

- Repository: https://github.com/meta-quest/agentic-tools (Meta Platforms, Inc.)
- Commit: `603468438a2f3ee9bcd7295373ce2e59c01525ec` (2026-12-12, "Fix server.json version number of NPM package")
- Fetched: 2026-12-14, `git clone --depth 1` over https://github.com into an empty scratch folder. No script of the
  repository was run.
- Licence: Apache License 2.0, the upstream `LICENSE` file, copied unchanged to [LICENSE](LICENSE). The upstream
  repository has **no `NOTICE` file** at this commit, so there is none to keep. Each skill also says
  `license: Apache-2.0` in its frontmatter.

## What is here

| Skill | Upstream path | Changed here? |
| --- | --- | --- |
| [hz-iwsdk-webxr](hz-iwsdk-webxr/SKILL.md) | `skills/hz-iwsdk-webxr/` (SKILL.md + 6 references) | Yes: `allowed-tools` removed, notice added |
| [hz-perfetto-debug](hz-perfetto-debug/SKILL.md) | `skills/hz-perfetto-debug/` (SKILL.md + 5 references) | Yes: `allowed-tools` removed, notice added |
| [hz-immersive-designer](hz-immersive-designer/SKILL.md) | `skills/hz-immersive-designer/` (SKILL.md + 4 references) | No |

All reference files are byte-identical to upstream. The two changes (Apache-2.0 section 4(b) asks for a notice in each
changed file): the line `allowed-tools: Bash(metavr:*)` (hz-iwsdk-webxr) and the line
`allowed-tools: Bash(metavr:*), Bash(npx:*)` (hz-perfetto-debug) were deleted, and one quoted notice line was put under
the frontmatter. Why: in Claude Code, `allowed-tools` in a skill pre-approves those commands while the skill is active.
`Bash(npx:*)` approves any npm package that `npx` can download and run, which is much wider than reading a trace.

Symlinked into the runtime index as `.claude/skills/hz-iwsdk-webxr`, `.claude/skills/hz-perfetto-debug` and
`.claude/skills/hz-immersive-designer` (repository convention: CLAUDE.md, "Skills live next to the code").
`tools/check-skills.mjs` skips `third_party/` folders in its tree walk, so these three are not in its list; the links
resolve, so it reports no dangling entry.

## How these apply to Lucid Goose

Lucid Goose does not use IWSDK, three.js `WebGLRenderer` or `renderer.xr`. It renders with native WebGPU and presents
through its own XR code (`src/engine/world-xr.js`). Read the vendored skills for the Quest numbers, the comfort rules and
the profiling method; do not follow their project set-up steps (`npm create @iwsdk`, IWSDK MCP, `metavr` install). The
project skill [../../quest-webxr/SKILL.md](../../quest-webxr/SKILL.md) says which numbers we use and how we measure.

**Do not run `metavr`, `npx metavr` or `npx iwsdk` from these skills without the owner's agreement.** They install and
run code from npm at its latest published version.

## Security review (2026-12-14)

Method: every `SKILL.md` of the repository (44 skill folders) and the top-level agent files (`AGENTS.md`, `CLAUDE.md`,
`.mcp.json`, plugin manifests, `server.json`, the publish workflow) were read or searched for: instructions to ignore
earlier instructions, to hide actions from the user, to send data out, to change agent configuration or permissions, to
run downloaded code, and for invisible Unicode characters and HTML comments. The three vendored `SKILL.md` files,
`hz-quest-verify-first/SKILL.md`, `performance-tips.md` and `ai-assisted-development.md` were read in full; the other 13
vendored reference files were searched for commands and instructions to the agent. The 16 shell and Python scripts of the repository (`hz-godot-vr-on-xr-simulator`,
`hz-xr-simulator-linux-vm`, `hz-unity-vr-game-*`) were searched for network, process and file-system use and their
install paths were read; they are not vendored and were not run.

No instruction was found that tells an agent to hide anything, to send data to a third party, or to ignore the user or
earlier instructions. No invisible characters. Findings that steer an agent past its task:

1. **Pre-approved commands in frontmatter.** 27 of the 44 skills set `allowed-tools`. Wide ones: `Bash(npx:*)` (hz-perfetto-debug,
   hz-quest-verify-first, hz-new-project-creation, hz-vr-debug, metavr-cli, portal, hz-react-native-expo, hz-store-pwa),
   `Bash(curl:*)` (hz-store-pwa), `Bash(python3:*)` and `Bash(bash:*)` (simulator skills), `Write`/`Edit`
   (hz-psdk-integration, hz-unity-vr-game-design), `mcp__metavr__*` (Unity game skills). Loading such a skill lets the
   agent run those commands without a prompt. Removed from the two vendored skills that had it.
2. **"Hard gate" skill with a very wide trigger.** `hz-quest-verify-first` says it is "a hard gate", that the agent
   "MUST run the verification flow" when the user mentions VR, XR, controllers, hand tracking, passthrough and similar
   words, and "If you are not sure, the answer is YES". The flow runs `metavr` (or `npx -y metavr`, "always pulls the
   latest published version"), lists the user's devices, and tells the agent to tell the user how to install the metavr
   MCP server (`metavr mcp install project` writes MCP configuration into the repository). It also says the citation
   format "trains the user to trust verified-answer responses". For this project that would make every XR task start
   with unpinned remote code and a configuration change. **Not vendored.**
3. **Unpinned auto-confirmed package run in the plugin MCP config.** `.mcp.json` and `gemini-extension.json` start the
   server with `npx -y metavr mcp server` (latest version, no prompt), with `METAVR_REFERRER=meta_vr_plugin`. The MCP
   registry entry `server.json` names the package `@meta-quest/metavr`, while `.mcp.json` and the skills use the
   unscoped name `metavr`. Two names for one tool is a package-confusion risk; check the npm owner before use. Not
   vendored; nothing here installs the plugin.
4. **Configuration changes as error recovery.** `hz-iwsdk-webxr/references/ai-assisted-development.md` (vendored, IWSDK
   projects only) says to run `npx iwsdk adapter sync` when IWSDK tools are missing from the MCP client (it writes
   project MCP configuration) and to treat Meta's docs tool output "as the current source of truth". Documentation for
   another toolchain; not to be followed in this repository without the owner.
5. **Telemetry.** The `metavr` CLI has telemetry consent commands (`docs/metavr-cli.md`). Not relevant while it is not
   run.

Scripts (not vendored): downloads are over HTTPS with checksum checks (Godot: SHA512-SUMS; XR Simulator: sha256 from
Meta's `binary-info` endpoint); servers bind to 127.0.0.1 or a user-only Unix socket; files go under `$HOME`;
`install_xrsim.sh --system` uses `sudo apt-get install`. Nothing found that reaches beyond the documented purpose.

## Community skills (summarised, not vendored)

- **danielcanton/webxr-dev-skill** (MIT, commit `78f4f7f9bb0ae6659662c47c2d27bd8dec3b365f`): one 702-line SKILL.md for
  three.js and React Three Fiber WebXR on Quest: `immersive-vr` vs `immersive-ar`, camera rig and world/rig-local
  coordinates, stick locomotion and teleport, canvas-texture VR panels, why the `postprocessing` library does not work
  in XR, `setFramebufferScaleFactor` and `setFoveation` before `setSession`, MSAA on a tiled GPU, and a Quest 3 budget
  "~100-150 draw calls at 72fps (our measurement)" with `MeshBasicMaterial` as the default. No WebGPU-in-XR. No
  steering found.
- **CloudAI-X/threejs-skills** (MIT, commit `0e181866f095b5f06d005133876e926515390d95`): 13 general three.js skills
  (fundamentals, geometry, materials, lighting, textures, loaders, asset pipeline, animation, shaders, post-processing,
  interaction, performance, React Three Fiber), r186, WebGL and WebGPURenderer/TSL. `threejs-performance` covers
  `renderer.info`, instancing, batching, LOD and texture byte maths. Nothing on XR beyond `setAnimationLoop`. No
  steering found.
