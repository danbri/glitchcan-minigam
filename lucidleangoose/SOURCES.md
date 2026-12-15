# lucidleangoose: sources

- `Lucid-Goose.zip` from Codex (version 28), unpacked into this folder unchanged. Start at `README.md` and `LEAN.md`.
- `Raymarching_SDFs_in_pencil.html`: an untested claude.ai artifact, an explainer on SDFs, sphere tracing,
  Lipschitz pruning and the Lean proofs.
- claude.ai share of the chat that made the artifact and reviewed the zip without tools:
  https://claude.ai/share/22a1af4d-4750-4073-97c9-ce8da5d95c86 (its text is not fetched; claude.ai is blocked in
  the cloud VM).
- `docs/lean-review-claude-chat-20261214.md`: that chat's closing report, as pasted by the owner.
- `docs/lean-build-check-20261214.md`: the Lean build and axiom check in the Claude Code VM.

Added 2026-12-14.

## Hosting (since 2026-12-14)

The app was hosted at lucid-goose.danbri.chatgpt.site. It is now served from GitHub Pages:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ (for example
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=pier&time=night&clear).

`app/` is the committed Vite build, because the Pages workflow does not build. `vite.config.js` uses `base: './'`,
so the build works under this path. Rebuild after a source change, from `lucidleangoose/`:

```sh
npm ci && npm run build && rm -rf app && cp -a dist app && node scripts/offline.mjs app/Lucid-Goose.html
```

`app/Lucid-Goose.html` is the single-file offline viewer (22 MB). No file in the repository refers to chatgpt.site.
The source folder replaces the earlier `lucid-goose.zip` download:
https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose

## Used elsewhere

- Moglob (danbri/londat) renders Lucid S-expression characters as roaming figures since 2026-12-14: it vendors
  `src/engine/lucid-sexpr.js` unchanged and has its own CPU mesher. Details: the `docklands-3d-page` skill, "SDF characters",
  https://github.com/danbri/londat/blob/main/cwplans/docklands/skills/docklands-3d-page/SKILL.md
