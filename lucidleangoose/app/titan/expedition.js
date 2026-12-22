export const html = "<style>\n:host {\n  --ink: #f2f4f8;\n  --ink-dim: rgba(242, 244, 248, 0.66);\n  --glass: rgba(10, 14, 24, 0.5);\n  --edge: rgba(255, 255, 255, 0.16);\n  --accent: #8fe6ff;\n  --bg: #05070c;\n  box-sizing: border-box;\n  padding-top: env(safe-area-inset-top, 0px);\n  padding-bottom: env(safe-area-inset-bottom, 0px);\n}\n@media (prefers-color-scheme: dark) { :host:not([data-theme=\"light\"]) { --bg: #05070c; } }\n:host[data-theme=\"dark\"] { --bg: #05070c; }\n:host { scroll-padding-top: env(safe-area-inset-top, 0px); height: 100%; }\n:host, .city { margin: 0; background: var(--bg); overflow: hidden; }\n/* a game, not a document: the page itself never scrolls, bounces, zooms, selects text or shows the long-press menu;\n   only the panels that scroll let a finger pan them */\n:host, .city { position: fixed; inset: 0; overscroll-behavior: none; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\nbutton, a, img, canvas, .taleChoices button { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\n.goPanel, .taleText, .mapPanel, .taleChoices:not(.feelOn) { touch-action: pan-y; overscroll-behavior: contain; }\n.city { height: 100%; font-family: \"Chakra Petch\", \"Segoe UI\", system-ui, sans-serif; color: var(--ink); -webkit-tap-highlight-color: transparent; }\ncanvas { position: fixed; inset: 0; width: 100vw; height: 100vh; height: 100dvh; display: block; touch-action: none; cursor: grab; }\ncanvas:active { cursor: grabbing; }\n.ui { position: fixed; left: 0; right: 0; bottom: 0; padding: 0 12px calc(14px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; transition: opacity .35s, transform .35s; }\n.ui.hidden { opacity: 0; transform: translateY(12px); }\n.ui[hidden] { display: none; }\n.ui.hidden .bar, .ui.hidden .status { pointer-events: none; }\n.status { display: flex; gap: 14px; font: inherit; font-size: 13px; letter-spacing: .02em; color: var(--ink-dim); text-shadow: 0 1px 8px rgba(0,0,0,.7); background: none; border: 0; padding: 4px 8px; border-radius: 8px; cursor: pointer; pointer-events: auto; }\n.status:focus-visible { outline: 2px solid var(--accent); }\n.stats { max-width: min(94vw, 560px); font-size: 12px; line-height: 1.45; color: var(--ink); background: var(--glass); border: 1px solid var(--edge); border-radius: 10px; padding: 7px 11px; font-variant-numeric: tabular-nums; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }\n.stats[hidden] { display: none; }\n.status b { color: var(--ink); font-weight: 600; }\n.bar { display: flex; gap: 8px; padding: 6px; background: var(--glass); border: 1px solid var(--edge); border-radius: 16px; backdrop-filter: blur(10px) saturate(1.2); -webkit-backdrop-filter: blur(10px) saturate(1.2); pointer-events: auto; max-width: 100%; }\n.bar button { font: inherit; color: var(--ink); background: transparent; border: 0; border-radius: 12px; padding: 9px 16px 10px; min-width: 104px; min-height: 56px; justify-content: center; display: flex; flex-direction: column; align-items: flex-start; gap: 1px; cursor: pointer; text-align: left; }\n.bar button:hover { background: rgba(255,255,255,.07); }\n.bar button:active { background: rgba(255,255,255,.12); }\n.bar button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n.bar .k { font-size: 12px; color: var(--ink-dim); letter-spacing: .03em; }\n.bar .v { font-size: 16px; font-weight: 600; white-space: nowrap; max-width: 40vw; overflow: hidden; text-overflow: ellipsis; }\n.bar .v::after { content: \"\"; display: inline-block; width: 6px; height: 6px; margin-left: 7px; border-right: 1.5px solid var(--ink-dim); border-bottom: 1.5px solid var(--ink-dim); transform: rotate(-45deg) translateY(-2px); }\n.bar #bHide .v::after { display: none; }\n.goPanel { pointer-events: auto; background: var(--glass); border: 1px solid var(--edge); border-radius: 16px; padding: 8px 10px 10px; backdrop-filter: blur(10px) saturate(1.2); -webkit-backdrop-filter: blur(10px) saturate(1.2); max-width: min(94vw, 560px); max-height: 52vh; overflow-y: auto; }\n.goPanel .gh { font-size: 11px; color: var(--ink-dim); letter-spacing: .03em; margin: 4px 4px 4px; }\n.goPanel .gg { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }\n.goPanel button { font: inherit; font-size: 14px; color: var(--ink); background: rgba(255,255,255,.06); border: 1px solid var(--edge); border-radius: 10px; padding: 6px 11px; cursor: pointer; }\n.goPanel button:hover { background: rgba(255,255,255,.12); }\n.goPanel button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n.climb { position: fixed; right: calc(12px + env(safe-area-inset-right, 0px)); bottom: calc(132px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 12px; z-index: 2; transition: opacity .35s; }\n.climb button { width: 60px; height: 60px; border-radius: 30px; font-size: 20px; color: var(--ink); background: var(--glass); border: 1px solid var(--edge); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); cursor: pointer; touch-action: none; -webkit-user-select: none; user-select: none; }\n.climb button:active { background: rgba(255,255,255,.18); }\n.city.uiHidden .climb, .climb[hidden] { opacity: 0; pointer-events: none; }\n.climb[hidden] { display: flex !important; }\n.tale { position: fixed; z-index: 4; display: flex; flex-direction: column; background: rgba(12, 10, 18, 0.46); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 14px; backdrop-filter: blur(7px) saturate(1.15); -webkit-backdrop-filter: blur(7px) saturate(1.15); box-shadow: 0 8px 28px rgba(0, 0, 0, 0.3); color: var(--ink); overflow: hidden; opacity: 0; transition: opacity .22s ease; }\n.tale.open { opacity: 1; }\n.tale.min .taleBody, .tale.min .taleGrip { display: none; }\n.taleHead { display: flex; align-items: center; gap: 4px; padding: 5px 6px 5px 12px; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }\n.taleHead:active { cursor: grabbing; }\n.taleTitle { font-size: 12.5px; letter-spacing: .03em; color: #e8b979; flex: 0 1 auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.taleCount { font-size: 11px; color: var(--ink-dim); flex: 1 1 auto; padding-left: 6px; white-space: nowrap; }\n.taleHead button { font: inherit; font-size: 17px; line-height: 1; min-width: 32px; height: 30px; color: var(--ink); background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; cursor: pointer; }\n.taleHead button:hover { background: rgba(255, 255, 255, 0.14); }\n.taleHead button:focus-visible { outline: 2px solid #e8b979; outline-offset: 1px; }\n.taleBody { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; padding: 0 12px 12px; }\n.taleText { flex: 1 1 auto; min-height: 3.5em; overflow-y: auto; font-size: 15px; line-height: 1.45; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65); -webkit-overflow-scrolling: touch; }\n.taleText p { margin: 0 0 .7em; }\n.taleChoices { flex: 0 0 auto; max-height: 62%; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-top: 6px; }\n.taleChoices button { flex: 0 0 auto; font: inherit; font-size: 14.5px; text-align: left; color: var(--ink); background: rgba(232, 185, 121, 0.1); border: 1px solid rgba(232, 185, 121, 0.35); border-radius: 10px; padding: 8px 11px; cursor: pointer; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5); }\n.taleChoices button:hover { background: rgba(232, 185, 121, 0.2); }\n.taleChoices button:focus-visible { outline: 2px solid #e8b979; outline-offset: 1px; }\n.taleChoices.feelOn { touch-action: none; }\n.mapPanel { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: max-content; max-width: 96vw; box-sizing: border-box; z-index: 40; pointer-events: auto; background: var(--glass); border: 1px solid var(--edge); border-radius: 16px; padding: 8px 10px 10px; backdrop-filter: blur(10px) saturate(1.2); -webkit-backdrop-filter: blur(10px) saturate(1.2); max-height: 94vh; overflow-y: auto; color: var(--ink); }\n.mapPanel[hidden] { display: none; }\n.pickRing { position: fixed; z-index: 30; pointer-events: none; transform: translate(-50%, -50%); opacity: 0; }\n.pickRing .pr { display: block; width: 46px; height: 46px; border-radius: 50%; border: 2px solid #e8b979; box-shadow: 0 0 12px rgba(232,185,121,.8); margin: 0 auto; }\n.pickRing .pl { display: block; margin-top: 8px; white-space: nowrap; font-size: 14px; color: var(--ink); text-shadow: 0 1px 6px rgba(0,0,0,.9); text-align: center; }\n.pickCard { position: fixed; z-index: 31; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; background: var(--glass); border: 1px solid var(--edge); border-radius: 14px; color: var(--ink); font-size: 15px; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); pointer-events: auto; }\n.pickCard[hidden] { display: none; }\n.pickCard .pb { display: flex; gap: 8px; }\n.pickCard button { font: inherit; color: var(--ink); background: rgba(255,255,255,.08); border: 1px solid var(--edge); border-radius: 10px; min-height: 44px; padding: 6px 14px; cursor: pointer; }\n.pickCard .pgo { flex: 1; background: rgba(232,185,121,.28); border-color: #e8b979; }\n.pickCard .pwk { flex: 1; background: rgba(121,200,232,.24); border-color: #79c8e8; }\n.pickCard button[hidden] { display: none; }\n.guideCap { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(150px + env(safe-area-inset-bottom, 0px)); z-index: 12; width: min(560px, calc(100vw - 32px)); box-sizing: border-box; display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; background: var(--glass); border: 1px solid var(--edge); border-radius: 14px; color: var(--ink); font-size: 14px; line-height: 1.4; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); pointer-events: none; }\n.guideCap[hidden] { display: none; }\n/* talking heads (heads.js): a helmet comms feed, top left under the story bar */\n.headFeed { position: fixed; left: calc(12px + env(safe-area-inset-left, 0px)); top: calc(84px + env(safe-area-inset-top, 0px)); z-index: 13; width: 128px; height: 168px; border-radius: 12px; overflow: hidden; border: 1px solid rgba(160, 220, 255, 0.45); box-shadow: 0 0 calc(6px + 14px * var(--lvl, 0)) rgba(120, 200, 255, 0.35); background: #05080b; pointer-events: none; animation: headIn 0.3s ease-out, headFlick 7s steps(1) infinite; }\n.headFeed[hidden] { display: none; }\n.headFeed.hostOff { left: -10000px !important; top: 0 !important; }\n.headFeed.inTale { position: relative; left: auto; top: auto; float: right; width: 104px; height: 136px; margin: 4px 0 6px 10px; }\n.headFeed.inTale .headName { font-size: 9px; bottom: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.headFeed.inTale .headCredit { font-size: 6px; left: 4px; right: 2px; bottom: 3px; letter-spacing: -0.02em; }\n.headFeed.closing { animation: headOut 0.35s ease-in forwards; }\n.headFeed canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: default; touch-action: auto; filter: saturate(0.8) contrast(1.08); }\n.headScan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0 1px, transparent 1px 3px), linear-gradient(180deg, rgba(120, 200, 255, 0.08), transparent 40%, rgba(0, 0, 0, 0.35)); mix-blend-mode: multiply; }\n.headName { position: absolute; left: 6px; right: 6px; bottom: 16px; font: 600 10px/1.2 system-ui, sans-serif; color: #cfe9ff; text-shadow: 0 1px 2px #000; letter-spacing: 0.02em; }\n.headCredit { position: absolute; left: 6px; right: 4px; bottom: 4px; font: 7px/1 system-ui, sans-serif; color: rgba(200, 225, 240, 0.55); white-space: nowrap; overflow: hidden; }\n.headFeed.org .headCredit { display: none; }\n/* The LAM credit is in the Sources panel (engine/sources.js, lam); 7 px text over the face is not drawn. */\n.headCredit { display: none; }\n.headOrg { display: none; position: absolute; inset: 30% 12%; border-radius: 50%; border: 2px solid rgba(255, 200, 120, calc(0.35 + 0.65 * var(--lvl, 0))); box-shadow: 0 0 calc(4px + 26px * var(--lvl, 0)) rgba(255, 190, 110, 0.6); }\n.headFeed.org .headOrg { display: block; }\n.headFeed.org canvas { visibility: hidden; }\n@keyframes headIn { from { opacity: 0; transform: scaleY(0.05); } to { opacity: 1; transform: none; } }\n@keyframes headOut { to { opacity: 0; transform: scaleY(0.05); } }\n@keyframes headFlick { 0%, 100% { opacity: 1; } 43% { opacity: 0.82; } 43.6% { opacity: 1; } 71% { opacity: 0.9; } 71.4% { opacity: 1; } }\n@media (prefers-reduced-motion: reduce) { .headFeed, .headFeed.closing { animation: none; } }\n.benchCard { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 40; width: min(560px, calc(100vw - 32px)); box-sizing: border-box; padding: 12px; background: var(--glass); border: 1px solid var(--edge); border-radius: 14px; color: var(--ink); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }\n.benchCard pre { white-space: pre-wrap; font-size: 12.5px; margin: 0 0 10px; user-select: text; -webkit-user-select: text; }\n.benchCard button { font: inherit; color: var(--ink); background: rgba(255,255,255,.08); border: 1px solid var(--edge); border-radius: 10px; min-height: 44px; padding: 6px 14px; margin-right: 8px; cursor: pointer; }\n.guideCap .guideText { flex: 1; }\n.pickRing.go { animation: pickGo 2.4s ease-out forwards; }\n/* the selection, followed in the view (pickMarkFrame): a ring on the picked thing until it is cleared */\n.pickMark { position: fixed; z-index: 12; pointer-events: none; transform: translate(-50%, -50%); border-radius: 50%; border: 2px solid #7fe3ff; box-shadow: 0 0 10px rgba(127, 227, 255, .8), inset 0 0 10px rgba(127, 227, 255, .5); }\n.pickMark[hidden] { display: none; }\n/* the city's sound is on but the browser has not let it play: one tap here starts it (audio.js audioChipTick) */\n#soundChip { position: fixed; z-index: 14; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom)); transform: translateX(-50%);\n  padding: 10px 16px; border-radius: 22px; border: 1px solid rgba(255, 255, 255, .35); background: rgba(10, 16, 24, .72); color: #fff;\n  font: 600 15px/1.2 system-ui, sans-serif; cursor: pointer; }\n#soundChip[hidden] { display: none; }\n/* the map overlay's labels (map.js mapLabelsFrame): districts in capitals, places as small buttons that go there */\n.mapLabel { position: fixed; z-index: 11; transform: translate(-50%, -50%); pointer-events: none; white-space: nowrap;\n  font: 600 12px/1.2 system-ui, sans-serif; color: #fff; text-shadow: 0 0 3px #000, 0 0 6px #000; }\n.mapLabel[hidden] { display: none; }\n.mapDistrict { font-size: 15px; letter-spacing: .12em; text-transform: uppercase; opacity: .9; }\n.mapPlace { pointer-events: auto; cursor: pointer; padding: 3px 7px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, .45);\n  background: rgba(8, 12, 20, .55); }\n.mapPlace:focus-visible { outline: 2px solid #ff0; }\n/* while the city is paused: a ring on each thing next to the selection, to tap (pickNearFrame) */\n.pickNear { position: fixed; z-index: 12; transform: translate(-50%, -50%); border-radius: 50%; padding: 0; background: rgba(120, 255, 170, .06);\n  border: 2px dashed rgba(120, 255, 170, .75); box-shadow: 0 0 8px rgba(120, 255, 170, .5); cursor: pointer; animation: pickNearPulse 1.6s ease-in-out infinite; }\n.pickNear[hidden] { display: none; }\n.pickNear:focus-visible { outline: 3px solid #fff; }\n@keyframes pickNearPulse { 50% { box-shadow: 0 0 16px rgba(120, 255, 170, .9); } }\n@media (prefers-reduced-motion: reduce) { .pickNear { animation: none; } }\n@keyframes pickGo { 0% { opacity: 0; transform: translate(-50%, -50%) scale(1.6); } 12% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); } }\n.mapHead { display: flex; justify-content: space-between; align-items: center; font-size: 14px; margin: 0 2px 6px; }\n.mapClose { font: inherit; font-size: 18px; color: var(--ink); background: rgba(255,255,255,.06); border: 1px solid var(--edge); border-radius: 10px; width: 40px; height: 36px; cursor: pointer; }\n.mapPanel canvas { position: static; inset: auto; display: block; border-radius: 10px; cursor: pointer; touch-action: manipulation; }\n.mapWords { font-size: 13px; color: var(--ink-dim); max-width: 640px; }\n.mapWords ul { margin: 4px 0 0; padding-left: 18px; }\n.taleChoices button.feel { background: rgba(232, 185, 121, 0.34); border-color: #e8b979; }\n.taleGrip { position: absolute; right: 0; bottom: 0; width: 22px; height: 22px; cursor: nwse-resize; touch-action: none; background: linear-gradient(135deg, transparent 0 55%, rgba(255, 255, 255, 0.35) 55% 62%, transparent 62% 72%, rgba(255, 255, 255, 0.35) 72% 79%, transparent 79%); }\n@media (prefers-reduced-motion: reduce) { .tale { transition: none; } }\n@media (pointer: coarse) {\n  .taleChoices button { min-height: 48px; font-size: 16px; padding: 11px 13px; }\n  .taleHead { padding: 6px 6px 6px 12px; }\n  .taleHead button { min-width: 44px; height: 42px; font-size: 19px; }\n  .taleGrip { width: 36px; height: 36px; }\n  .taleText { font-size: 16px; }\n}\n.glint { position: fixed; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%; z-index: 3; cursor: pointer; background: radial-gradient(circle, rgba(255, 236, 190, 0.95) 0 3px, rgba(255, 220, 150, 0.35) 5px, rgba(255, 210, 140, 0) 17px); animation: glintPulse 1.8s ease-in-out infinite; }\n@keyframes glintPulse { 0%, 100% { transform: scale(0.8); } 50% { transform: scale(1.15); } }\n@media (prefers-reduced-motion: reduce) { .glint { animation: none; } .tale { transition: none; } }\n.burger { position: fixed; top: calc(10px + env(safe-area-inset-top, 0px)); left: calc(10px + env(safe-area-inset-left, 0px)); z-index: 5; width: 44px; height: 44px; border-radius: 12px; font-size: 20px; line-height: 1; color: var(--ink); background: var(--glass); border: 1px solid var(--edge); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); cursor: pointer; transition: opacity .35s; }\n.city.uiHidden .burger { opacity: 0; pointer-events: none; }\n.drawer { position: fixed; top: 0; left: 0; bottom: 0; width: min(330px, 86vw); z-index: 6; overflow-y: auto; background: rgba(14, 12, 20, 0.84); border-right: 1px solid var(--edge); backdrop-filter: blur(12px) saturate(1.1); -webkit-backdrop-filter: blur(12px) saturate(1.1); transform: translateX(-104%); transition: transform .32s ease; padding: calc(12px + env(safe-area-inset-top, 0px)) 14px calc(16px + env(safe-area-inset-bottom, 0px)) calc(14px + env(safe-area-inset-left, 0px)); color: var(--ink); }\n.drawer.open { transform: none; }\n.drawerHead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }\n.drawerTitle { font-size: 13px; letter-spacing: .04em; color: var(--ink-dim); }\n.drawerHead button { font: inherit; font-size: 26px; line-height: 1; color: var(--ink); background: none; border: 0; cursor: pointer; min-width: 48px; min-height: 48px; }\n.drawer details { margin: 4px 0; }\n.drawer summary { font-size: 15px; color: var(--ink); cursor: pointer; padding: 13px 4px; min-height: 48px; box-sizing: border-box; list-style: none; }\n.drawer summary::-webkit-details-marker { display: none; }\n.drawer summary::before { content: \"\\25b8\"; display: inline-block; width: 1.1em; color: var(--ink-dim); transition: transform .15s; }\n.drawer details[open] > summary::before { transform: rotate(90deg); }\n.drawer .dev details { margin-left: 10px; }\n.drawer .dev summary { font-size: 12.5px; color: var(--ink-dim); }\n.drawer .gh { font-size: 11px; color: var(--ink-dim); letter-spacing: .03em; margin: 12px 2px 6px; }\n.drawer .gg { display: flex; flex-direction: column; gap: 8px; padding-bottom: 6px; }\n.drawer .gg button { font: inherit; font-size: 16px; text-align: left; color: var(--ink); background: rgba(255,255,255,.05); border: 1px solid var(--edge); border-radius: 12px; padding: 12px 14px; min-height: 48px; cursor: pointer; }\n.drawer .gg button:hover { background: rgba(255,255,255,.12); }\n.drawer .gg button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n@media (prefers-reduced-motion: reduce) { .drawer { transition: none; } }\n.bar { display: none !important; }\n.climb { display: none !important; }\n.burger { width: 52px; height: 52px; font-size: 24px; border-radius: 14px; }\n/* the drill-down menu */\n.drawer { display: flex; flex-direction: column; }\n.drawerHead { gap: 4px; min-height: 52px; }\n.drawerHead .back { font-size: 30px; }\n.drawerHead .back[hidden] { display: inline-block !important; visibility: hidden; }\n.drawerTitle { flex: 1 1 auto; font-size: 15px; color: var(--ink); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.rows { display: flex; flex-direction: column; gap: 8px; overflow-y: auto; padding: 4px 0 8px; animation: rowsIn .18s ease; }\n@keyframes rowsIn { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: none; } }\n.row { display: flex; align-items: center; gap: 10px; min-height: 52px; font: inherit; font-size: 16px; text-align: left; color: var(--ink); background: rgba(255,255,255,.05); border: 1px solid var(--edge); border-radius: 12px; padding: 10px 14px; cursor: pointer; }\n.row:hover { background: rgba(255,255,255,.1); }\n.row:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n.row .rl { flex: 1 1 auto; }\n.row.now { border-color: #e8b979; background: rgba(232,185,121,.14); }\n.row .rd { font-size: 13px; color: var(--ink-dim); }\n.row.more::after { content: \"\\203a\"; font-size: 22px; line-height: 1; color: var(--ink-dim); }\n.row.on::before { content: \"\\2713\"; color: var(--accent); font-weight: 700; }\n/* the on-screen gamepad */\n.pad { position: fixed; left: 0; right: 0; bottom: calc(70px + env(safe-area-inset-bottom, 0px)); display: flex; justify-content: space-between; padding: 0 calc(18px + env(safe-area-inset-right, 0px)) 0 calc(18px + env(safe-area-inset-left, 0px)); pointer-events: none; z-index: 5; }\n.pad[hidden] { display: none; }\n.pad .stick { opacity: 0.55; transition: opacity .6s; }\n.pad.idle .stick { opacity: 0.28; }\n.pad .stick.active { opacity: 0.9; transition: none; }\n.stick { position: relative; width: 104px; height: 104px; border-radius: 50%; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.16); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); pointer-events: auto; touch-action: none; }\n.stick .knob { position: absolute; left: 50%; top: 50%; width: 42px; height: 42px; margin: -21px 0 0 -21px; border-radius: 50%; background: rgba(255,255,255,0.22); border: 1.5px solid rgba(255,255,255,0.45); transition: transform .12s ease-out; }\n.stick.active .knob { transition: none; background: rgba(255,255,255,0.32); }\n.stick .sl { position: absolute; left: 0; right: 0; bottom: -20px; text-align: center; font-size: 12px; color: var(--ink-dim); text-shadow: 0 1px 4px rgba(0,0,0,.7); }\n.intro { position: fixed; inset: 0; z-index: 8; pointer-events: none; }\n.gate { position: fixed; inset: 0; z-index: 9; display: flex; align-items: center; justify-content: center; background: rgba(6, 5, 10, 0.62); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); padding: 24px; }\n.gate[hidden] { display: none; }\n.gateIn { max-width: 440px; text-align: center; color: #efe3cc; }\n.gt { font-size: clamp(30px, 8vw, 54px); font-weight: 300; letter-spacing: .45em; padding-left: .45em; margin-bottom: 18px; }\n.gateIn p { font-size: 16px; line-height: 1.55; color: rgba(239, 227, 204, 0.86); margin: 0 0 12px; }\n.gateGo { display: block; width: 100%; min-height: 58px; margin-top: 18px; font: inherit; font-size: 18px; letter-spacing: .06em; color: #1a1208; background: #e8b979; border: 0; border-radius: 16px; cursor: pointer; }\n.gateQuiet { display: block; width: 100%; min-height: 48px; margin-top: 10px; font: inherit; font-size: 15px; color: rgba(239, 227, 204, 0.8); background: transparent; border: 1px solid rgba(239, 227, 204, 0.3); border-radius: 14px; cursor: pointer; }\n.gateGo:focus-visible, .gateQuiet:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }\n.gh { margin-top: 12px; font-size: 12px; color: rgba(239, 227, 204, 0.55); letter-spacing: .08em; }\n.city.gateOn .burger, .city.gateOn .ui, .city.gateOn .pad, .city.gateOn .tale { opacity: 0; pointer-events: none; }\n.introCap { position: absolute; left: 8%; right: 8%; bottom: calc(11vh + 36px); text-align: center; font-size: clamp(15px, 3.6vw, 20px); letter-spacing: .04em; color: #f3e6cf; text-shadow: 0 2px 12px rgba(0,0,0,.8); opacity: 0; transition: opacity .9s ease; }\n.introCap.show { opacity: 1; }\n.introSkipBtn { position: absolute; right: 14px; bottom: calc(11vh + 8px); pointer-events: auto; min-width: 72px; min-height: 44px; font: inherit; font-size: 14px; color: rgba(255,255,255,.8); background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.25); border-radius: 12px; cursor: pointer; }\n.intro[hidden] { display: none; }\n.intro .lb { position: absolute; left: 0; right: 0; height: 11vh; background: #000; transition: transform 1.2s ease; }\n.intro .lb.top { top: 0; } .intro .lb.bot { bottom: 0; }\n.intro.done .lb.top { transform: translateY(-100%); } .intro.done .lb.bot { transform: translateY(100%); }\n.introBlack { position: absolute; inset: 0; background: #000; opacity: 0; }\n.intro.play .introBlack { animation: introFade 3.5s ease forwards; }\n@keyframes introFade { 0% { opacity: 1; } 100% { opacity: 0; } }\n.introCard { position: absolute; left: 0; right: 0; top: 36%; text-align: center; opacity: 0; color: #f3e6cf; text-shadow: 0 2px 18px rgba(0,0,0,.7); }\n.introCard { transition: opacity 1.4s ease, letter-spacing 9s ease; }\n.introCard.show { opacity: 1; }\n.introCard.show .it { letter-spacing: .62em; }\n@keyframes introCard { 0% { opacity: 0; letter-spacing: .5em; } 20% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; letter-spacing: .62em; } }\n.introCard .it { font-size: clamp(28px, 7vw, 56px); font-weight: 300; letter-spacing: .5em; padding-left: .5em; }\n.introCard .is { margin-top: 10px; font-size: clamp(13px, 2.6vw, 17px); letter-spacing: .18em; color: #e8b979; }\n.introSkip { position: absolute; right: 16px; bottom: calc(11vh + 10px); font-size: 13px; color: rgba(255,255,255,.55); }\n.intro.done .introCard, .intro.done .introSkipBtn, .intro.done .introCap { opacity: 0; transition: opacity .6s; }\n.city.introOn .burger, .city.introOn .ui, .city.introOn .pad, .city.introOn .tale { opacity: 0; pointer-events: none; }\n@media (prefers-reduced-motion: reduce) { .introCard, .introCard .it { transition: none; } }\n.hint { position: fixed; left: 50%; transform: translateX(-50%); top: calc(12px + env(safe-area-inset-top, 0px)); max-width: min(92vw, 520px); text-align: center; font-size: 15px; cursor: pointer; z-index: 5; line-height: 1.45; color: var(--ink); background: var(--glass); border: 1px solid var(--edge); border-radius: 12px; padding: 9px 14px; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); pointer-events: none; transition: opacity .8s; }\n.hint.hidden { opacity: 0; pointer-events: none; }\n.hint:not(.hidden) { pointer-events: auto; }\n@media (max-width: 420px) { .bar button { min-width: 0; flex: 1 1 0; padding: 9px 10px 10px; } .bar .v { font-size: 15px; max-width: 30vw; } .bar { width: 100%; } }\n.err { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; padding: 24px; }\n.err > div { max-width: 520px; font-size: 15px; line-height: 1.6; background: #0e1422; border: 1px solid var(--edge); border-radius: 12px; padding: 20px 22px; }\n.err pre { white-space: pre-wrap; font-size: 11px; max-height: 40vh; overflow: auto; color: #ffb3a8; }\n@media (prefers-reduced-motion: reduce) { .ui, .hint { transition: none; } }\n:host {\n  font-size: 16px;\n  color-scheme: dark;\n}\n.city {\n  font-family: Inter, system-ui, sans-serif;\n}\n.gooseBar {\n  position: fixed;\n  right: max(10px, env(safe-area-inset-right));\n  top: calc(10px + env(safe-area-inset-top));\n  z-index: 20;\n  display: flex;\n  gap: 5px;\n  align-items: center;\n}\n.gooseBar :is(button, span) {\n  font: 600 13px/1 system-ui;\n  background: #081323d9;\n  border: 1px solid #ffffff4a;\n  border-radius: 22px;\n  color: white;\n  padding: 0 14px;\n  min-height: 43px;\n  cursor: pointer;\n}\n.gooseBar span {\n  display: flex;\n  align-items: center;\n  color: #97f8e6;\n  font:\n    12px ui-monospace,\n    monospace;\n  cursor: default;\n}\n.gooseBar button:hover {\n  border-color: #97f8e6;\n}\n.gooseBar #leave {\n  background: #a2f6e7;\n  color: #071a22;\n}\n.gate {\n  box-sizing: border-box;\n  overflow: auto;\n  touch-action: pan-y;\n  padding: calc(env(safe-area-inset-top) + 72px) 20px max(18px, env(safe-area-inset-bottom));\n}\n.gateIn {\n  margin: auto;\n}\n.gateIn .gt {\n  font-weight: 700;\n  font-size: clamp(27px, 5vw, 44px);\n}\n.gateIn p {\n  font-size: clamp(14px, 2.1vh, 16px);\n}\n.introSkipBtn {\n  top: auto;\n  bottom: calc(20px + env(safe-area-inset-bottom));\n}\n.city.drawerOn .gooseBar,\n.city:has(.tale:not([hidden])) .gooseBar {\n  z-index: 1;\n}\n@media (max-width: 420px) {\n  .gooseBar :is(button, span) {\n    padding: 0 9px;\n    font-size: 12px;\n  }\n}\n@media (max-height: 500px) {\n  .gateIn {\n    max-width: 650px;\n  }\n  .gateIn p {\n    margin: 4px 0;\n  }\n  .gateIn button {\n    margin-top: 8px;\n    min-height: 44px;\n    display: inline-block;\n    width: 48%;\n    font-size: 14px;\n  }\n  .gateIn .gh {\n    display: none;\n  }\n}\n\n.hint {\n  top: calc(73px + env(safe-area-inset-top));\n  width: max-content;\n  max-width: min(84vw, 470px);\n}\n.city.gateOn .hint,\n.city.introOn .hint {\n  display: none;\n}\n.gateIn .companions {\n  display: flex;\n  justify-content: center;\n  gap: 16px;\n  margin-top: 16px;\n}\n.companions a {\n  font:\n    500 13px/1.3 Inter,\n    system-ui;\n  color: #a2f6e7;\n  text-underline-offset: 4px;\n}\n@media (max-width: 350px) {\n  .gooseBar :is(button, span) {\n    padding-inline: 7px;\n  }\n}\n.gate {\n  background: linear-gradient(180deg, #03081122, #060d1a06 25%, #070c17ce 53%, #030810f8);\n  backdrop-filter: none;\n  -webkit-backdrop-filter: none;\n}\n.gateIn {\n  margin: auto auto 6vh;\n  width: min(440px, 95vw);\n}\n.gateIn .gt {\n  font:\n    600 clamp(44px, 7vh, 68px)/1.1 Inter,\n    system-ui;\n  color: #fff;\n  letter-spacing: -0.055em;\n  padding: 0;\n  margin: 9px auto 14px;\n}\n.gateLabel {\n  font:\n    500 12px/1.4 'IBM Plex Mono',\n    monospace;\n  color: #99ffeb;\n  letter-spacing: 0.22em;\n}\n.gateIn p {\n  color: #f6ede4db;\n  line-height: 1.45;\n  text-wrap: balance;\n  margin-bottom: 16px;\n}\n.gateIn button {\n  display: block;\n  min-height: 46px;\n  width: 100%;\n  margin: 0;\n  letter-spacing: 0;\n  border-radius: 25px;\n  font:\n    550 15px Inter,\n    system-ui;\n}\n.gateIn .gateGo {\n  background: #ffcd8d;\n}\n.gateIn .gateQuiet {\n  display: inline-block;\n  width: 48.8%;\n  margin-top: 9px;\n  background: #182433b8;\n}\n.gateIn #exploreCity {\n  float: right;\n}\n.gateIn .companions {\n  margin-top: 24px;\n}\n@media (min-height: 850px) {\n  .gateIn {\n    margin-bottom: 11vh;\n  }\n}\n@media (max-height: 560px) {\n  .gateIn {\n    margin: auto;\n    max-width: 500px;\n  }\n  .gateIn .gt {\n    font-size: 36px;\n    margin: 0 0 6px;\n  }\n  .gateIn .companions {\n    margin-top: 14px;\n  }\n  .gateIn button {\n    min-height: 39px;\n  }\n  .gateIn p {\n    margin-bottom: 8px;\n  }\n  .gateLabel {\n    font-size: 10px;\n  }\n}\n.tiers {\n  position: absolute;\n  top: 52px;\n  right: 0;\n  width: min(275px, 80vw);\n  padding: 16px;\n  border: 1px solid #ffffff33;\n  border-radius: 16px;\n  background: #0a1527f7;\n  box-shadow: 0 7px 24px #01051066;\n}\n.tiers p {\n  color: #bacad4;\n  font-size: 13px;\n  line-height: 1.4;\n}\n.tiers button {\n  width: 100%;\n  text-align: left;\n  margin-top: 4px;\n}\n.tiers button[aria-pressed='true'] {\n  color: #a4ffeb;\n  border-color: #88f5d8;\n}\n.city:has(.tiers:not([hidden])) .gooseBar {\n  z-index: 24;\n}\n</style><div class=\"city\"><canvas id=\"c\" aria-label=\"Autonomous drone flight over a procedural city\"></canvas>\n<button type=\"button\" id=\"soundChip\" hidden>🔈 Tap for the city's sound</button>\n<div class=\"ui\" id=\"ui\">\n  <div class=\"stats\" id=\"stats\" hidden></div>\n  <button class=\"status\" id=\"status\" type=\"button\" aria-pressed=\"false\" title=\"Show performance stats\"></button>\n  <div class=\"bar\" role=\"toolbar\" aria-label=\"Flight controls\">\n    <button id=\"bGo\" type=\"button\" aria-controls=\"goPanel\" aria-label=\"Menu: travel, story places, view and developer options\"><span class=\"k\">&#9776;&nbsp; Menu</span><span class=\"v\" id=\"vGo\">Drift city</span></button>\n    <button id=\"bTale\" type=\"button\" aria-controls=\"tale\"><span class=\"k\">Story</span><span class=\"v\" id=\"vTale\">Play</span></button>\n    <button id=\"bTime\" type=\"button\"><span class=\"k\">Time of day</span><span class=\"v\" id=\"vTime\">Golden hour</span></button>\n    <button id=\"bRoute\" type=\"button\" hidden><span class=\"k\">Route</span><span class=\"v\" id=\"vRoute\">Automatic</span></button>\n    <button id=\"bHide\" type=\"button\" hidden><span class=\"k\">Controls</span><span class=\"v\">Hide</span></button>\n  </div>\n</div>\n<div class=\"pad\" id=\"pad\" hidden aria-label=\"On-screen gamepad\">\n  <div class=\"stick\" id=\"stickL\" role=\"group\" aria-label=\"Left stick: up and down to climb and descend, left and right to slide sideways\"><div class=\"knob\"></div><span class=\"sl\">Climb &middot; slide</span></div>\n  <div class=\"stick\" id=\"stickR\" role=\"group\" aria-label=\"Right stick: up to speed up, down to stop, left and right to turn\"><div class=\"knob\"></div><span class=\"sl\">Go &middot; turn</span></div>\n</div>\n<div class=\"climb\" id=\"climb\" role=\"group\" aria-label=\"Climb and descend\" hidden><button id=\"bUp\" type=\"button\" aria-label=\"Climb (hold)\">&#9650;</button><button id=\"bDn\" type=\"button\" aria-label=\"Descend (hold)\">&#9660;</button></div>\n<button class=\"burger\" id=\"bMenu\" type=\"button\" aria-label=\"Open the menu\" aria-controls=\"goPanel\">&#9776;</button>\n<div class=\"hint\" id=\"hint\"></div>\n<div class=\"gate\" id=\"gate\" hidden>\n  <div class=\"gateIn\">\n    <div class=\"gateLabel\">TITAN &nbsp; / &nbsp; YEAR 212</div>\n    <div class=\"gt\">Drift City</div>\n    <p>Tonight the Assembly votes to put out Chinatown’s last open flames. Wren, the last flame-keeper, has gone missing.</p>\n    <button class=\"gateGo\" id=\"gateGo\" type=\"button\">Play with sound</button>\n    <button class=\"gateQuiet\" id=\"gateQuiet\" type=\"button\">Play quietly</button>\n    <button class=\"gateQuiet\" id=\"exploreCity\" type=\"button\">Free flight</button>\n    <nav class=\"companions\" aria-label=\"More from Drift City\">\n      <a href=\"./titan/novel/cellar.html\">Graphic novel</a>\n      <a href=\"./titan/feed/index.html\">Cast</a>\n      <a href=\"./titan/bible/index.html\">Field guide</a>\n    </nav>\n  </div>\n</div>\n<div class=\"intro\" id=\"intro\" hidden aria-label=\"Opening sequence\">\n  <div class=\"lb top\"></div><div class=\"lb bot\"></div>\n  <div class=\"introBlack\"></div>\n  <div class=\"introCap\" id=\"introCap\" aria-live=\"polite\"></div>\n  <div class=\"introCard\" id=\"introCard\"><div class=\"it\">DRIFT CITY</div><div class=\"is\">The Lamplighter's Last Round</div></div>\n  <button class=\"introSkipBtn\" id=\"introSkipBtn\" type=\"button\">Skip</button>\n</div>\n<aside class=\"tale\" id=\"tale\" hidden aria-live=\"polite\" aria-label=\"Story\">\n  <div class=\"taleHead\" id=\"taleHead\" title=\"Drag to move; double-click to minimise\">\n    <span class=\"taleTitle\">The Lamplighter's Last Round</span><span class=\"taleCount\" id=\"taleCount\"></span>\n    <button id=\"taleRestart\" type=\"button\" aria-label=\"Restart the story\" title=\"Restart\">&#8634;</button>\n    <button id=\"taleMin\" type=\"button\" aria-label=\"Minimise the story\" title=\"Minimise\">&ndash;</button>\n    <button id=\"taleClose\" type=\"button\" aria-label=\"Close the story (it keeps its place)\" title=\"Close\">&times;</button>\n  </div>\n  <div class=\"taleBody\">\n    <div class=\"taleText\" id=\"taleText\"></div>\n    <div class=\"taleChoices\" id=\"taleChoices\"></div>\n  </div>\n  <div class=\"taleGrip\" id=\"taleGrip\" aria-hidden=\"true\" title=\"Drag to resize\"></div>\n</aside>\n<div class=\"glint\" id=\"glint\" hidden role=\"button\" aria-label=\"Something worth a closer look\"></div>\n<div class=\"err\" id=\"err\"><div id=\"errMsg\"></div></div>\n</div>"
const shaders = {"wgsl-common":"struct U {\n  res: vec2f, time: f32, refl: f32,\n  camPos: vec3f, fov: f32,\n  camFwd: vec3f, frame: f32,\n  camRight: vec3f, histValid: f32,\n  camUp: vec3f, p3: f32,\n  sunDir: vec3f, p4: f32,\n  sunCol: vec3f, windows: f32,\n  skyTop: vec3f, stars: f32,\n  skyHor: vec3f, p5: f32,\n  fogCol: vec3f, fogDen: f32,\n  jitter: vec2f, outRes: vec2f,\n  prevPos: vec3f, p6: f32,\n  prevFwd: vec3f, p7: f32,\n  prevRight: vec3f, p8: f32,\n  prevUp: vec3f, p9: f32,\n  reg: vec4f, reg2: vec4f,\n};\n@group(0) @binding(0) var<uniform> u: U;\n\n@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {\n  var pts = array<vec2f, 3>(vec2f(-1.0, -3.0), vec2f(-1.0, 1.0), vec2f(3.0, 1.0));\n  return vec4f(pts[i], 0.0, 1.0);\n}\n\nfn hsh(x: i32, y: i32, k: i32) -> f32 {\n  var h: u32 = bitcast<u32>(x) * 374761393u + bitcast<u32>(y) * 668265263u + bitcast<u32>(k) * 1442695041u;\n  h = (h ^ (h >> 13u)) * 1274126177u;\n  h = h ^ (h >> 16u);\n  return f32(h & 0xffffffu) / 16777216.0;\n}\n\nfn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }\n// GENERATED by drift-city/tools/gen-design.mjs from drift-city/src/design/landmarks.json. Do not edit: edit the JSON.\nconst HALL_B: vec2i = vec2i(3, -4);\nconst HALL_TOP: f32 = 96.0;\nconst HALL_MAXD: f32 = 14000.0;\nconst HIVE_B0: vec2i = vec2i(2, 5);\nconst HIVE_B1: vec2i = vec2i(4, 6);\nconst HIVE_BOUND_TOP: f32 = 272.0;\nconst FAB_B: vec2i = vec2i(5, 5);\nconst FAB_BOUND_TOP: f32 = 124.0;\nconst FAB_W: vec2f = vec2f(1144.0, 1144.0);\nconst SPIRE_B: vec2i = vec2i(0, -1);\nconst BEAM_B: vec3f = vec3f(-0.321521, 0.91863, 0.229658);\n","wgsl-scene":"const CS: f32 = 26.0;\nconst HALF: f32 = 13.0;\nconst FOOT: f32 = 9.6;\nconst NC: i32 = 96;\nconst BIG: f32 = 208.0;\nconst PI: f32 = 3.14159265;\nconst TMAX: f32 = 1200.0;\nconst TS: f32 = 6.5;\nconst AIR_Y: f32 = 96.0;\nconst LANE: f32 = 1.25;\nconst CAR_L: f32 = 26.0;\nconst CAR_V: f32 = 9.0;\nconst DRONE_Y: f32 = 44.0;\nconst CHASE_Y: f32 = 64.0;\nconst SIG_G: f32 = 5.0;\nconst SIG_A: f32 = 1.0;\nconst SIG_P: f32 = 12.0;\nconst SIG_PH: f32 = 18.9;\n\n@group(0) @binding(1) var cellTex: texture_2d<f32>;\n\nstruct SP { lx: vec3f, ts: f32, ly: vec3f, n: f32, lz: vec3f, gen: f32 };\n@group(0) @binding(2) var<uniform> sp: SP;\n@group(0) @binding(3) var shadowTex: texture_2d<u32>;\n@group(0) @binding(4) var shadowOut: texture_storage_2d<rg32uint, write>;\n@group(0) @binding(5) var<uniform> rectU: vec4i;\n@group(0) @binding(6) var proxyTex: texture_2d<f32>;\n@group(0) @binding(7) var treeTexA: texture_2d<f32>;\n@group(0) @binding(8) var treeTexB: texture_2d<f32>;\n@group(0) @binding(9) var treeOutA: texture_storage_2d<rgba32float, write>;\n@group(0) @binding(10) var treeOutB: texture_storage_2d<rgba32float, write>;\nconst TN: i32 = 384;\nstruct EV { beamPos: array<vec4f, 4>, beamDir: array<vec4f, 4>, smoke: array<vec4f, 4>, koi: vec4f, koiDir: vec4f, blimp: vec4f, blimpDir: vec4f, bo: vec4f,\n  sky: vec4f, meteorA: vec4f, meteorB: vec4f, fw: array<vec4f, 3>, fwCol: array<vec4f, 3>, launch: vec4f, balloon: array<vec4f, 3>,\n  sat: vec4f, ringN: vec4f, moonA: vec4f, moonB: vec4f,\n  blk: vec4f, steam: vec4f, ship: array<vec4f, 8>, shipDir: array<vec4f, 8>, wx: vec4f, room: vec4f, sel: vec4f, sel2: vec4f, nb: array<vec4f, 8>, life: array<vec4f, 214> };\n// Conway's Life (life.js): per cell a colour class the page works out when it steps the board (lifePack), six 4-bit\n// classes to a float: the flat board (64 columns by 40 rows) from float 0, the round towers' board (32 by 80) from\n// float 428. One read per pixel; counting the neighbours here cost a fifth of the scene's time.\nfn lifeK(base: i32, i: i32) -> i32 {\n  let fi = base + i / 6;\n  return (i32(ev.life[fi >> 2][fi & 3]) >> (u32(i % 6) * 4u)) & 15;\n}\n// a cell's colour by how many live neighbours it has, which is also its fate: one or none (it dies of loneliness)\n// amber, two green, three blue, four or more (it dies of crowding) magenta; an empty cell with three (born next\n// generation) glows faintly blue\nfn lifeClassCol(k: i32) -> vec3f {\n  if (k == 0) { return vec3f(0.0); }\n  if (k == 1) { return vec3f(0.2, 0.55, 1.0) * 0.14; }\n  if (k == 2) { return vec3f(1.0, 0.5, 0.12); }\n  if (k == 3) { return vec3f(0.35, 1.0, 0.45); }\n  if (k == 4) { return vec3f(0.3, 0.75, 1.0); }\n  return vec3f(1.0, 0.3, 0.85);\n}\nfn lifeCol(col: i32, row: i32) -> vec3f {\n  if (row < 0 || row >= 40) { return vec3f(0.0); }\n  return lifeClassCol(lifeK(0, row * 64 + ((col % 64) + 64) % 64));\n}\nfn lifeColR(col: i32, row: i32) -> vec3f {\n  if (row < 0 || row >= 80) { return vec3f(0.0); }\n  return lifeClassCol(lifeK(428, row * 32 + ((col % 32) + 32) % 32));\n}\nstruct EscG { ok: bool, a: vec3f, b: vec3f };\n@group(0) @binding(11) var<uniform> ev: EV;\n// flocking creatures: count in n.x; per creature a[2i] = position (m) and size, a[2i+1] = heading and flap phase\nstruct Flock { n: vec4f, g: array<vec4f, 4>, a: array<vec4f, 192> };\n@group(0) @binding(21) var<uniform> fl: Flock;\n// story props: count in n.x; per prop a[2i] = position (m) and kind, a[2i+1] = yaw, scale, hue, parameter\nstruct Props { n: vec4f, a: array<vec4f, 64> };\n@group(0) @binding(22) var<uniform> pr: Props;\nstruct TB { glyph: array<vec4u, 32>, word: array<vec4u, 107> };\n@group(0) @binding(12) var<uniform> tb: TB;\n@group(0) @binding(13) var terrTex: texture_2d<f32>;\n@group(0) @binding(14) var ffBTex: texture_2d<f32>;\n@group(0) @binding(15) var ffMax: texture_2d<f32>;\n@group(0) @binding(16) var terrOut: texture_storage_2d<rgba32float, write>;\n// anchor frame and Titan's large features, for the terrain builder (see geoField in world.js)\nstruct GeoU { e: vec4f, up: vec4f, n: vec4f, cnt: vec4f, f: array<vec4f, 24>, g: array<vec4f, 24> };\n@group(0) @binding(20) var<uniform> geo: GeoU;\n@group(0) @binding(17) var mipSrc: texture_2d<f32>;\n@group(0) @binding(19) var<uniform> mipRows: array<vec4u, 24>;\nfn mipCoord(gid: vec3u) -> vec2i {\n  let band = gid.y / 8u;\n  return vec2i(i32(gid.x), i32(mipRows[band / 4u][band % 4u] + gid.y % 8u));\n}\n@group(0) @binding(18) var mipOut: texture_storage_2d<rgba32float, write>;\nconst NWI: i32 = 768;\nconst LW: f32 = 19968.0;\nconst FARMAX: f32 = 9000.0;\nconst GMAX: f32 = 900.0;\nstruct FarHit { t: f32, kind: i32, c: vec2i, lvl: i32 };\nstruct BW { sea: f32, mnt: f32, mid: f32, des: f32, bad: f32, swp: f32, fo: f32 };\nvar<private> gFarKind: i32 = 0;\n// Only compactCity substitutes its own local field walk for the coarse\n// skyline. A zero interval leaves every other pass unchanged.\nvar<private> compactRange: f32 = 0.;\n\nstruct Cell { typ: i32, roof: i32, fl: i32, treeTop: f32, h: f32, top: f32, w: vec2f, off: vec2f, v: f32, s: f32, seed: i32, egg: i32 };\nstruct Hit { t: f32, m: f32, kind: i32, c: vec2i };\nstruct CarQ { d: f32, la: f32, lat: f32, seed: i32, ok: f32, kind: i32, yb: f32 };\nstruct Surf { alb: vec3f, emi: vec3f, spec: f32, refl: f32, rough: f32, trans: f32, tint: vec3f, wet: f32 };\nstruct SignG { ok: bool, ctr: vec3f, half: vec3f, axisX: bool, sgn: f32 };\n\nvar<private> tqId: vec2i = vec2i(2147483647, 0);\n// the selected person for pedQ's throb: set from ev.sel by the scene pass only (the shadow and proxy passes have no\n// event buffer bound, and a person throbbing in its shadow would cost them for nothing)\nvar<private> gSelP: vec4f = vec4f(0.0, 0.0, -1.0, 0.0); // cell x, cell z, key (-1: none), real time\nvar<private> tq: array<vec4f, 4>;\nvar<private> tq2: array<vec4f, 4>;\nvar<private> gNoDyn: bool = false;\n// true for the shadow-map pipeline (main.js sets it when the pipeline is made), so the compiler drops the cars,\n// walkers, drones and ships from that pipeline instead of keeping them behind a flag that is always set there\noverride NO_DYN: bool = false;\nfn noDyn() -> bool { return gNoDyn || NO_DYN; }\n// the cell (or, for a ship, index + 1) of the hit being shaded, for surface(); set by the scene pass\nvar<private> gHitC: vec2i = vec2i(0);\nvar<private> clKey: i32 = 2147483647;\nvar<private> clA: array<vec4f, 6>;\nvar<private> clB: array<vec4f, 6>;\nvar<private> gkKey: i32 = 2147483647;\nvar<private> gkA: array<vec4f, 6>;\nvar<private> gkB: array<vec4f, 6>;\nvar<private> lcKey: array<vec2i, 4> = array<vec2i, 4>(vec2i(2147483647), vec2i(2147483647), vec2i(2147483647), vec2i(2147483647));\nvar<private> lcTyp: array<i32, 4>;\nvar<private> pcKey: vec2i = vec2i(2147483647);\nvar<private> pcDens: f32 = 0.0;\n\nfn vnoise(p: vec2f, k: i32) -> f32 {\n  let i = floor(p);\n  let f = p - i;\n  let w = f * f * (3.0 - 2.0 * f);\n  let ix = i32(i.x);\n  let iy = i32(i.y);\n  return mix(mix(hsh(ix, iy, k), hsh(ix + 1, iy, k), w.x), mix(hsh(ix, iy + 1, k), hsh(ix + 1, iy + 1, k), w.x), w.y);\n}\n\nfn forestF(xz: vec2f) -> f32 {\n  let n = vnoise(xz / 260.0, 7) * 0.7 + vnoise(xz / 90.0, 8) * 0.3;\n  return smoothstep(0.5, 0.66, n);\n}\n\nfn rot2(v: vec2f, a: f32) -> vec2f {\n  let c = cos(a);\n  let s = sin(a);\n  return vec2f(c * v.x - s * v.y, s * v.x + c * v.y);\n}\n\nfn smin(a: f32, b: f32, k: f32) -> f32 {\n  let h = max(k - abs(a - b), 0.0) / k;\n  return min(a, b) - h * h * k * 0.25;\n}\n\nfn sdBox(p: vec3f, b: vec3f) -> f32 {\n  let q = abs(p) - b;\n  return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);\n}\n\nfn sdRoundRect(p: vec2f, b: vec2f, r: f32) -> f32 {\n  let q = abs(p) - b + r;\n  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;\n}\n\nfn sdCrystal(p: vec3f, r: f32, h: f32) -> f32 {\n  let q = abs(p.xz);\n  let hr = max(q.x * 0.866025 + q.y * 0.5, q.y);\n  let k = 1.9;\n  let tip = ((p.y - h) + k * hr) / sqrt(1.0 + k * k);\n  return max(max(hr - r, tip), -p.y - 1.0);\n}\n\n// ---------- cell data ----------\nfn slotOf(c: vec2i) -> vec2i {\n  return vec2i(((c.x % NC) + NC) % NC, ((c.y % NC) + NC) % NC);\n}\n\nfn cellHead(c: vec2i) -> Cell {\n  var o: Cell;\n  let s = slotOf(c);\n  let t0 = textureLoad(cellTex, vec2i(s.x * 3, s.y), 0);\n  if (i32(round(t0.x)) != c.x || i32(round(t0.y)) != c.y) {\n    o.typ = 7;\n    return o;\n  }\n  let code = i32(round(t0.z));\n  o.typ = code & 15;\n  o.roof = (code >> 4) & 1;\n  o.fl = code >> 5;\n  o.treeTop = t0.w;\n  let t1 = textureLoad(cellTex, vec2i(s.x * 3 + 1, s.y), 0);\n  o.h = t1.x;\n  o.top = t1.y;\n  o.w = t1.zw;\n  let cw = wrapC(c);\n  o.seed = cw.x * 7919 + cw.y * 104729;\n  return o;\n}\n\nfn cellFull(c: vec2i) -> Cell {\n  var o = cellHead(c);\n  if (o.typ == 7) { return o; }\n  let s = slotOf(c);\n  let t2 = textureLoad(cellTex, vec2i(s.x * 3 + 2, s.y), 0);\n  o.off = t2.xy;\n  o.v = t2.z;\n  o.s = fract(t2.w);\n  o.egg = i32(floor(t2.w));\n  return o;\n}\n\n// ---------- the wraparound world ----------\nfn wrapS(i: i32) -> i32 { return ((((i + 384) % NWI) + NWI) % NWI) - 384; }\nfn wrapN(i: i32, n: i32) -> i32 { let h = n / 2; return ((((i + h) % n) + n) % n) - h; }\nfn wrapC(c: vec2i) -> vec2i { return vec2i(wrapS(c.x), wrapS(c.y)); }\nfn wrapP(x: vec2f) -> vec2f { return x - LW * round(x / LW); }\nfn wrapT(v: vec2i) -> vec2i { return vec2i(((v.x % NWI) + NWI) % NWI, ((v.y % NWI) + NWI) % NWI); }\nfn sstepJ(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\nfn isCityTyp(t: i32) -> bool { return t <= 3 || t == 8 || t == 9 || t == 10 || t == 11 || t == 13; }\nfn pvn(p: vec2f, s: f32, k: i32) -> f32 {\n  let n = i32(round(LW / s));\n  let q = p / s;\n  let i = vec2i(floor(q));\n  let f = q - vec2f(i);\n  let w = f * f * (3.0 - 2.0 * f);\n  let x0 = ((i.x % n) + n) % n;\n  let z0 = ((i.y % n) + n) % n;\n  let x1 = (x0 + 1) % n;\n  let z1 = (z0 + 1) % n;\n  return mix(mix(hsh(x0, z0, k), hsh(x1, z0, k), w.x), mix(hsh(x0, z1, k), hsh(x1, z1, k), w.x), w.y);\n}\nfn cityDist(p: vec2f) -> f32 { return length(wrapP(p)); }\nfn repP(p: vec2f) -> vec2f { return u.reg2.xy + wrapP(p - u.reg2.xy); }\n// the city's shape: a core and the harbour arm to the shore (as citySdf in world.js); cityDist - cityR = citySdf\nfn citySdf(p: vec2f) -> f32 {\n  let q = wrapP(p);\n  let a = vec2f(3300.0, -3300.0);\n  let core = 1700.0 + 380.0 * (pvn(p, 1248.0, 201) - 0.5) + 200.0 * (pvn(p, 624.0, 202) - 0.5);\n  let t = clamp(dot(q, a) / dot(a, a), 0.0, 1.0);\n  return min(length(q) - core, length(q - a * t) - 380.0);\n}\nfn cityR(p: vec2f) -> f32 { if (u.reg.w < 0.5 || length(repP(p) + u.reg.xy) > 14000.0) { return -1e9; } return cityDist(p) - citySdf(p); }\nfn oasisAt(p: vec2f) -> vec2f {\n  let g = vec2i(floor(p / 1248.0));\n  let h = vec2i(((g.x % 16) + 16) % 16, ((g.y % 16) + 16) % 16);\n  if (hsh(h.x, h.y, 233) > 0.35) { return vec2f(1e9, 0.0); }\n  let o = (vec2f(g) + 0.3 + 0.4 * vec2f(hsh(h.x, h.y, 234), hsh(h.x, h.y, 235))) * 1248.0;\n  return vec2f(length(p - o), 8.0 + 26.0 * pvn(o, 2496.0, 231));\n}\nfn biomeW(dry: f32, elev: f32) -> BW {\n  var w: BW;\n  w.sea = sstepJ(0.40, 0.34, elev);\n  w.mnt = sstepJ(0.60, 0.70, elev);\n  w.mid = max(0.0, 1.0 - w.sea - w.mnt);\n  w.des = sstepJ(0.56, 0.63, dry);\n  w.bad = sstepJ(0.46, 0.52, dry) * (1.0 - w.des);\n  w.swp = sstepJ(0.40, 0.34, dry) * sstepJ(0.52, 0.45, elev);\n  w.fo = max(0.0, 1.0 - w.des - w.bad - w.swp);\n  return w;\n}\n// ground height, water level (-100 = none), dryness and elevation\nfn gn3(p: vec3f, k: i32) -> f32 {\n  let i = vec3i(floor(p));\n  let f = fract(p);\n  let w = f * f * (3.0 - 2.0 * f);\n  let a = mix(hsh(i.x + i.z * 7919, i.y, k), hsh(i.x + 1 + i.z * 7919, i.y, k), w.x);\n  let b = mix(hsh(i.x + i.z * 7919, i.y + 1, k), hsh(i.x + 1 + i.z * 7919, i.y + 1, k), w.x);\n  let c = mix(hsh(i.x + (i.z + 1) * 7919, i.y, k), hsh(i.x + 1 + (i.z + 1) * 7919, i.y, k), w.x);\n  let d = mix(hsh(i.x + (i.z + 1) * 7919, i.y + 1, k), hsh(i.x + 1 + (i.z + 1) * 7919, i.y + 1, k), w.x);\n  return mix(mix(a, b, w.y), mix(c, d, w.y), w.z);\n}\n// large-scale geography at an absolute point; mirrors geoField in world.js\nfn geoN(a: vec2f) -> vec3f { return normalize(geo.up.xyz * 2575000.0 + geo.e.xyz * a.x - geo.n.xyz * a.y); }\nfn geoField(n: vec3f) -> vec4f {\n  var o = vec4f(0.0);\n  let nc = i32(geo.cnt.x);\n  if (nc == 0) { return o; }\n  let wob = (gn3(n * 64.0 + 1000.0, 460) - 0.5) * 0.3;\n  for (var i = 0; i < nc; i++) {\n    let f = geo.f[i];\n    let k = 2.0 * 2575000.0 * asin(min(length(n - f.xyz) * 0.5, 1.0)) / f.w;\n    if (k > 1.6) { continue; }\n    let t = i32(geo.g[i].x);\n    if (t == 1) { let q = sstepJ(1.0, 0.8, k + wob); o.y -= 0.3 * q; o.x -= 0.05 * q; }\n    else if (t == 3) { let q = sstepJ(1.1, 0.85, k + wob); o.x += 0.3 * q; o.y += 0.02 * q; o.w = max(o.w, q); }\n    else if (t == 4) { o.y += 0.2 * sstepJ(1.1, 0.8, k + wob); }\n    else if (t == 5) { let q = sstepJ(1.1, 0.8, k + wob); o.y += 0.07 * q; o.x += 0.05 * q; }\n    else if (t == 6) { let hr = clamp(0.012 * f.w, 150.0, 700.0); let e = (k - 1.0) / 0.1; o.z += hr * exp(-e * e) - 0.7 * hr * sstepJ(1.0, 0.8, k) + 0.3 * hr * exp(-max(k - 1.0, 0.0) / 0.35) * sstepJ(0.95, 1.05, k); }\n    else if (t == 7) { o.z -= 1700.0 * sstepJ(1.05, 0.7, k); }\n    else if (t == 8) { o.z += 1450.0 * exp(-k * k * 2.5); }\n  }\n  let pl = sstepJ(0.87, 0.93, abs(n.y));\n  if (pl > 0.0) { let lk = pl * sstepJ(0.58, 0.64, gn3(n * 171.0 + 1000.0, 470)); o.y -= 0.25 * lk; o.x -= 0.1 * pl; }\n  return o;\n}\nvar<private> tq3: vec3f;\nfn tn(S: f32, k: i32) -> f32 { return 0.5 + (gn3(tq3 / S + 20000.0, k) - 0.5) * 1.17; }\n// signed river field at the current terrain point plus an offset in metres (mirrors world.js)\nfn rvAt(o: vec3f) -> f32 {\n  let q = tq3 + o;\n  return gn3(q / 6000.0 + 20000.0, 480) * 1.17 + (gn3(q / 1500.0 + 20000.0, 481) - 0.5) * 0.14 - 0.585 + 0.5 * 0.17;\n}\nfn terrainAt(pIn: vec2f) -> vec4f {\n  let p0 = repP(pIn);\n  let p = p0;\n  let nv = geoN(p0 + u.reg.xy);\n  let g = geoField(nv);\n  tq3 = nv * 2575000.0;\n  let northM = asin(nv.y) * 2575000.0;\n  let dry = tn(4992.0, 203) * 0.65 + tn(2496.0, 204) * 0.35 + g.x;\n  let elev = tn(4992.0, 205) * 0.6 + tn(2496.0, 206) * 0.3 + tn(1248.0, 207) * 0.1 + g.y;\n  let edge = sstepJ(0.0, 1.0, (cityDist(p0) - cityR(p0)) / 1400.0);\n  if (edge <= 0.0) { return vec4f(0.0, -100.0, dry, elev); }\n  let w = biomeW(dry, elev);\n  var H = 0.0;\n  var W = -100.0;\n  if (w.sea > 0.0) { H += w.sea * (-6.0 - 34.0 * tn(1248.0, 260)); if (w.sea > 0.02) { W = 0.0; } }\n  if (w.mnt > 0.0) {\n    var m = 0.0;\n    var a = 1.0;\n    var sc = 1248.0;\n    for (var i = 0; i < 5; i++) { let n = 1.0 - abs(tn(sc, 210 + i) * 2.0 - 1.0); m += n * n * a; a *= 0.5; sc *= 0.5; }\n    m /= 1.9375;\n    H += w.mnt * (40.0 + 760.0 * m * m);\n  }\n  if (w.mid > 0.0) {\n    var hm = 0.0;\n    if (w.fo > 0.0) { let f = tn(1248.0, 240) * 0.6 + tn(624.0, 241) * 0.3 + tn(312.0, 242) * 0.1; hm += w.fo * (6.0 + 70.0 * f * f); }\n    if (w.des > 0.0) {\n      let d = sin(northM * 0.0242 + 6.0 * tn(1248.0, 230));\n      var hd = 8.0 + 26.0 * tn(2496.0, 231) + 14.0 * (0.5 + 0.5 * d) * (0.5 + 0.5 * d) * tn(624.0, 232);\n      if (w.des * w.mid > 0.5 && edge > 0.99) {\n        let oa = oasisAt(p0);\n        if (oa.x < 110.0) { hd = oa.y - 3.5 + (hd - oa.y + 3.5) * sstepJ(30.0, 100.0, oa.x); if (oa.x < 70.0) { W = max(W, oa.y - 1.2); } }\n      }\n      hm += w.des * hd;\n    }\n    if (w.bad > 0.0) {\n      let b = tn(624.0, 220) * 0.57 + tn(312.0, 221) * 0.29 + tn(156.0, 222) * 0.14;\n      let tb = b * 7.0;\n      let fl = floor(tb);\n      hm += w.bad * (15.0 + 190.0 * (fl + sstepJ(0.75, 0.95, tb - fl)) / 7.0);\n    }\n    if (w.swp > 0.0) { hm += w.swp * (0.6 + 2.2 * tn(156.0, 250) * tn(624.0, 251)); if (w.swp * w.mid > 0.35) { W = max(W, 1.4); } }\n    H += w.mid * hm;\n  }\n  // methane rivers (mirrors world.js)\n  let r0 = rvAt(vec3f(0.0));\n  let rv0 = abs(r0);\n  if (rv0 < 0.06 && edge > 0.99) {\n    let gr = vec3f(rvAt(vec3f(40.0, 0.0, 0.0)), rvAt(vec3f(0.0, 40.0, 0.0)), rvAt(vec3f(0.0, 0.0, 40.0))) - r0;\n    let dm = rv0 / max(length(gr) / 40.0, 1e-7);\n    let ch = sstepJ(55.0, 18.0, dm) * (1.0 - sstepJ(0.2, 0.5, w.mnt)) * (1.0 - sstepJ(0.3, 0.6, w.sea));\n    if (ch > 0.0) {\n      if (w.des < 0.5 && ch > 0.4 && H < 40.0) { W = max(W, H - 1.8); }\n      H -= 5.0 * ch;\n    }\n  }\n  var Hd = H;\n  if (g.w > 0.0 && w.des > 0.0) {\n    Hd += 90.0 * g.w * w.des * w.mid * pow(0.5 + 0.5 * sin(northM * 0.002618 + 3.0 * tn(5000.0, 471)), 2.5);\n  }\n  return vec4f(edge * Hd + g.z, select(-100.0, W, edge > 0.01), dry, elev);\n}\nfn wildTreeDens(tv: vec4f, p: vec2f) -> f32 {\n  if (tv.y > tv.x - 0.3) { return 0.0; }\n  let w = biomeW(tv.z, tv.w);\n  var d = w.mnt * 0.75 * sstepJ(440.0, 330.0, tv.x) + w.mid * (w.fo * 0.8 + w.swp * 0.45 + w.bad * 0.06 + w.des * 0.03) + w.sea * 0.1 * sstepJ(1.0, 4.0, tv.x);\n  if (w.des > 0.3) { let oa = oasisAt(p); if (oa.x < 120.0) { d = max(d, 0.9 * sstepJ(120.0, 70.0, oa.x)); } }\n  return d;\n}\nfn isHall(b: vec2i) -> bool {\n  let bw = vec2i(wrapN(b.x, 96), wrapN(b.y, 96));\n  return u.reg.w > 0.5 && all(bw == HALL_B) && length(repP((vec2f(b) + 0.5) * BIG) + u.reg.xy) < HALL_MAXD;\n}\nfn isFab(b: vec2i) -> bool { return u.reg.w > 0.5 && wrapN(b.x, 96) == FAB_B.x && wrapN(b.y, 96) == FAB_B.y; }\n// the landmarks' blocks and heights, BEAM_B (the beam from the orbital power station, pointing up it) and FAB_W\n// (the works' centre) come from src/design/landmarks.json through tools/gen-design.mjs (src/gen/design.wgsl)\nfn giantHasW(b: vec2i) -> bool {\n  if (isHall(b) || isHive(b) || isFab(b)) { return true; }\n  let bw = vec2i(wrapN(b.x, 96), wrapN(b.y, 96));\n  // placed, not scattered (spire in src/design/landmarks.json): the ringed spire in the core\n  return u.reg.w > 0.5 && all(bw == SPIRE_B);\n}\nfn giantTop(b: vec2i) -> f32 { if (isHall(b)) { return HALL_TOP; } if (isHive(b)) { return HIVE_BOUND_TOP; } if (isFab(b)) { return FAB_BOUND_TOP; } return 150.0 + 110.0 * hsh(wrapN(b.x, 96), wrapN(b.y, 96), 21); }\n\n// terrain samples: one texel per block corner, bilinear between them\nfn terrV(v: vec2i) -> vec4f { return textureLoad(terrTex, wrapT(v), 0); }\nfn terrAt(xz: vec2f) -> vec4f {\n  let g = xz / CS;\n  let i = vec2i(floor(g));\n  let f = g - vec2f(i);\n  return mix(mix(terrV(i), terrV(i + vec2i(1, 0)), f.x), mix(terrV(i + vec2i(0, 1)), terrV(i + vec2i(1, 1)), f.x), f.y);\n}\nfn surfH(t: vec4f) -> f32 { return max(t.x, t.y); }\n\n@compute @workgroup_size(8, 8) fn terrBuild(@builtin(global_invocation_id) gid: vec3u) {\n  if (gid.x >= u32(NWI) || gid.y >= u32(NWI)) { return; }\n  textureStore(terrOut, vec2i(gid.xy), terrainAt(vec2f(gid.xy) * CS));\n}\n// max-height pyramid for the far-field traversal: (max surface, min surface, max with buildings)\n@compute @workgroup_size(8, 8) fn mipBase(@builtin(global_invocation_id) gid: vec3u) {\n  if (gid.x >= u32(NWI) || gid.y >= u32(NWI)) { return; }\n  let c = mipCoord(gid);\n  let a = surfH(terrV(c));\n  let b = surfH(terrV(c + vec2i(1, 0)));\n  let cc = surfH(terrV(c + vec2i(0, 1)));\n  let d = surfH(terrV(c + vec2i(1, 1)));\n  let mx = max(max(a, b), max(cc, d));\n  textureStore(mipOut, c, vec4f(mx, min(min(a, b), min(cc, d)), max(mx, textureLoad(ffBTex, c, 0).x), 0.0));\n}\n@compute @workgroup_size(8, 8) fn mipDown(@builtin(global_invocation_id) gid: vec3u) {\n  let n = vec2i(textureDimensions(mipSrc));\n  let o = mipCoord(gid);\n  if (o.x * 2 >= n.x || o.y * 2 >= n.y) { return; }\n  let a = textureLoad(mipSrc, o * 2, 0);\n  let b = textureLoad(mipSrc, o * 2 + vec2i(1, 0), 0);\n  let c = textureLoad(mipSrc, o * 2 + vec2i(0, 1), 0);\n  let d = textureLoad(mipSrc, o * 2 + vec2i(1, 1), 0);\n  textureStore(mipOut, o, vec4f(max(max(a.x, b.x), max(c.x, d.x)), min(min(a.y, b.y), min(c.y, d.y)), max(max(a.z, b.z), max(c.z, d.z)), 0.0));\n}\n\n// ---------- shapes ----------\nfn prepCluster(r: f32, n: i32, spread: f32, tilt: f32, satH: f32, seed: i32, giant: bool) {\n  for (var i = 0; i < n; i++) {\n    let az = (f32(i) + hsh(seed, i, 30) * 0.6) / f32(n) * 2.0 * PI;\n    let od = spread * (0.6 + 0.4 * hsh(seed, i, 31));\n    let tl = tilt * (0.6 + 0.4 * hsh(seed, i, 32));\n    let a = vec4f(cos(az) * od, sin(az) * od, cos(az), sin(az));\n    let b = vec4f(cos(tl), sin(tl), satH * (0.55 + 0.45 * hsh(seed, i, 33)), r * (0.35 + 0.25 * hsh(seed, i, 34)));\n    if (giant) { gkA[i] = a; gkB[i] = b; } else { clA[i] = a; clB[i] = b; }\n  }\n}\n\nfn cluster(p: vec3f, h: f32, r: f32, n: i32, spread: f32, tilt: f32, satH: f32, seed: i32, tw: f32, giant: bool) -> f32 {\n  let key = seed * 8 + n;\n  if (giant) {\n    if (key != gkKey) { gkKey = key; prepCluster(r, n, spread, tilt, satH, seed, true); }\n  } else if (key != clKey) {\n    clKey = key;\n    prepCluster(r, n, spread, tilt, satH, seed, false);\n  }\n  let cz = rot2(p.xz, p.y * tw);\n  let rr = r * (1.0 + 0.03 * sin(p.y * 0.3 + f32(seed & 7)));\n  var d = sdCrystal(vec3f(cz.x, p.y, cz.y), rr, h) * 0.85;\n  for (var i = 0; i < n; i++) {\n    let A = select(clA[i], gkA[i], giant);\n    let B = select(clB[i], gkB[i], giant);\n    let q0 = p - vec3f(A.x, 0.0, A.y);\n    let qx = A.z * q0.x + A.w * q0.z;\n    let qz = -A.w * q0.x + A.z * q0.z;\n    let q = vec3f(B.x * qx - B.y * q0.y, B.y * qx + B.x * q0.y, qz);\n    d = smin(d, sdCrystal(q, B.w, B.z), r * 0.5);\n  }\n  return d;\n}\n\nfn modern(p: vec3f, c: Cell) -> vec2f {\n  let h = c.h;\n  let w = c.w;\n  var d = 0.0;\n  var m = 1.0;\n  if (c.v < 0.4) {\n    let d1 = sdBox(p - vec3f(0.0, h * 0.3, 0.0), vec3f(w.x, h * 0.3, w.y));\n    let d2 = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x * 0.74, h * 0.5, w.y * 0.74));\n    let d3 = sdBox(p - vec3f(0.0, h * 0.53, 0.0), vec3f(w.x * 0.5, h * 0.53, w.y * 0.5));\n    d = min(min(d1, d2), d3) - 0.2;\n  } else if (c.v < 0.72) {\n    let rr = min(w.x, w.y) * 0.85;\n    d = max(sdRoundRect(p.xz, w, rr), abs(p.y - h * 0.5) - h * 0.5);\n    let sy = p.y - 4.0 * round(p.y / 4.0);\n    let slab = max(max(sdRoundRect(p.xz, w + 0.45, rr + 0.45), abs(sy) - 0.22), p.y - h);\n    if (slab < d) { m = 10.0; }\n    d = min(d, slab);\n  } else {\n    var ww = min(w, vec2f(6.2));\n    ww *= min(1.0, (9.1 - length(c.off)) / length(ww));\n    let a = p.y * 0.011 * select(-1.0, 1.0, c.s > 0.5);\n    let qz = rot2(p.xz, a);\n    d = (sdBox(vec3f(qz.x, p.y - h * 0.5, qz.y), vec3f(ww.x, h * 0.5, ww.y)) - 0.3) * 0.85;\n  }\n  if (h > 80.0) {\n    let ant = max(length(p.xz) - 0.35, abs(p.y - (h + 7.0)) - 8.0);\n    if (ant < d) { m = 10.0; }\n    d = min(d, ant);\n  }\n  return vec2f(d, m);\n}\n\nfn historic(p: vec3f, c: Cell) -> vec2f {\n  let h = c.h;\n  let w = c.w;\n  var d = 0.0;\n  var m = 2.0;\n  if (c.v < 0.45) {\n    d = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x, h * 0.5, w.y));\n    d = min(d, sdBox(p - vec3f(0.0, h - 0.4, 0.0), vec3f(w.x + 0.35, 0.4, w.y + 0.35)));\n    let r = min(w.x, w.y) * 0.62;\n    d = min(d, max(length(p.xz) - r, abs(p.y - (h + 2.0)) - 2.0));\n    let dome = max(length(p - vec3f(0.0, h + 4.0, 0.0)) - r, h + 4.0 - p.y);\n    let lan = max(length(p.xz) - r * 0.16, abs(p.y - (h + 4.0 + r + 1.0)) - 1.6);\n    let dd = min(dome, lan);\n    if (dd < d) { m = 7.0; }\n    d = min(d, dd);\n  } else if (c.v < 0.78) {\n    // houses of worship, four ways (by the cell's second seed): a mosque, a twin-towered cathedral, an Orthodox\n    // church with an apse and onion domes, and the plain nave-and-steeple church\n    let kind = i32(floor(c.s * 4.0));\n    if (kind == 0) {\n      // a mosque: a low prayer hall, a drum and a great dome with a finial, two half domes, and two minarets at\n      // opposite corners with a balcony and a pointed cap\n      let hb = h * 0.55;\n      let r = min(w.x, w.y) * 0.6;\n      d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x * 0.9, hb * 0.5, w.y * 0.9));\n      let drum = max(length(p.xz) - r, abs(p.y - (hb + 0.9)) - 0.9);\n      d = min(d, drum);\n      let dome = max(length(p - vec3f(0.0, hb + 1.8, 0.0)) - r, hb + 1.8 - p.y);\n      let fin = sdSeg(p, vec3f(0.0, hb + 1.8 + r, 0.0), vec3f(0.0, hb + 1.8 + r + 2.2, 0.0)) - 0.12;\n      let semi = max(length(vec3f(abs(p.x) - w.x * 0.55, p.y - hb, p.z)) - r * 0.55, hb - p.y);\n      let dd = min(min(dome, fin), semi);\n      if (dd < d) { m = 7.0; }\n      d = min(d, dd);\n      let mq = vec3f(abs(p.x + p.z) * 0.7071, p.y, (p.x - p.z) * 0.7071);\n      let mc = vec3f(mq.x - length(w) * 0.9, p.y, mq.z);\n      let hm = h * 1.95;\n      var mn = max(length(mc.xz) - 0.75, max(-p.y, p.y - hm));\n      mn = min(mn, max(length(mc.xz) - 1.25, abs(p.y - hm * 0.78) - 0.28));\n      let cap = max((length(mc.xz) - 0.8 * (1.0 - (p.y - hm) / 3.2)) * 0.95, max(hm - p.y, p.y - hm - 3.2));\n      if (min(mn, cap) < d) { m = select(2.0, 7.0, cap < mn); }\n      d = min(d, min(mn, cap));\n    } else if (kind == 1) {\n      // a cathedral: a tall nave under a steep roof, and a west front of twin towers with pointed spires\n      let hb = h * 0.8;\n      d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x, hb * 0.5, w.y * 0.8));\n      let rh = w.y * 1.1;\n      let kk = rh / (w.y * 0.8);\n      let pl = ((p.y - hb - rh) + kk * abs(p.z)) / sqrt(1.0 + kk * kk);\n      let roofd = max(max(pl, hb - 0.05 - p.y), abs(p.x) - w.x);\n      if (roofd < d) { m = 11.0; }\n      d = min(d, roofd);\n      let tw = min(w.x, w.y) * 0.3;\n      let tp = vec3f(p.x - (w.x - tw), p.y, abs(p.z) - (w.y - tw));\n      let th = h * 1.25;\n      let tower = sdBox(tp - vec3f(0.0, th * 0.5, 0.0), vec3f(tw, th * 0.5, tw));\n      if (tower < d) { m = 2.0; }\n      d = min(d, tower);\n      let sh = h * 0.9;\n      let yy = tp.y - th;\n      let sp = (max(abs(tp.x), abs(tp.z)) - tw * (1.0 - yy / sh)) * sh / sqrt(sh * sh + tw * tw);\n      let spire = max(max(sp, -yy), yy - sh);\n      if (spire < d) { m = 7.0; }\n      d = min(d, spire);\n    } else if (kind == 2) {\n      // an Orthodox church: a nave with a round apse, a drum and an onion dome over the crossing, and four small\n      // onions at the corners\n      let hb = h * 0.65;\n      d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x * 0.75, hb * 0.5, w.y * 0.7));\n      d = min(d, max(length(vec2f(p.x + w.x * 0.75, p.z)) - w.y * 0.55, max(-p.y, p.y - hb * 0.85)));\n      let r = min(w.x, w.y) * 0.4;\n      d = min(d, max(length(p.xz) - r * 0.8, max(hb - 0.5 - p.y, p.y - (hb + 2.5))));\n      let oc = vec3f(p.x, p.y - (hb + 2.5 + r * 0.9), p.z);\n      let onion = smin(length(oc) - r, max(length(oc.xz) - r * 0.55 * (1.0 - (oc.y - r * 0.4) / (r * 1.6)), max(r * 0.4 - oc.y, oc.y - r * 2.0)), r * 0.35);\n      var dd = onion;\n      let sc = vec3f(abs(p.x) - w.x * 0.55, p.y - (hb + r * 0.45), abs(p.z) - w.y * 0.5);\n      dd = min(dd, smin(length(sc) - r * 0.4, max(length(sc.xz) - r * 0.2 * (1.0 - sc.y / (r * 0.9)), max(-sc.y, sc.y - r * 0.9)), r * 0.15));\n      if (dd < d) { m = 7.0; }\n      d = min(d, dd);\n    } else {\n      let hb = h * 0.75;\n      d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x, hb * 0.5, w.y));\n      let rh = w.y * 0.7;\n      let kk = rh / w.y;\n      let pl = ((p.y - hb - rh) + kk * abs(p.z)) / sqrt(1.0 + kk * kk);\n      let roofd = max(max(pl, hb - 0.05 - p.y), abs(p.x) - w.x);\n      if (roofd < d) { m = 11.0; }\n      d = min(d, roofd);\n      let tw = min(w.x, w.y) * 0.42;\n      let tp = p - vec3f(w.x - tw, 0.0, 0.0);\n      let th = h * 1.4;\n      let tower = sdBox(tp - vec3f(0.0, th * 0.5, 0.0), vec3f(tw, th * 0.5, tw));\n      if (tower < d) { m = 2.0; }\n      d = min(d, tower);\n      let sh = h * 0.8;\n      let yy = tp.y - th;\n      let sp = (max(abs(tp.x), abs(tp.z)) - tw * (1.0 - yy / sh)) * sh / sqrt(sh * sh + tw * tw);\n      let spire = max(max(sp, -yy), yy - sh);\n      if (spire < d) { m = 7.0; }\n      d = min(d, spire);\n    }\n  } else {\n    d = sdBox(p - vec3f(0.0, h * 0.5, -1.2), vec3f(w.x, h * 0.5, w.y - 1.2));\n    d = min(d, sdBox(p - vec3f(0.0, 0.3, 0.0), vec3f(w.x + 0.4, 0.3, w.y + 0.3)));\n    let cx = p.x - 2.2 * round(p.x / 2.2);\n    let col = max(length(vec2f(cx, p.z - (w.y - 1.0))) - 0.42, max(abs(p.x) - (w.x - 0.3), abs(p.y - h * 0.5) - h * 0.5));\n    d = min(d, col);\n    let ph = w.x * 0.32;\n    let kk = ph / w.x;\n    let pl = ((p.y - h - ph) + kk * abs(p.x)) / sqrt(1.0 + kk * kk);\n    let ped = max(max(pl, h - p.y), abs(p.z) - w.y);\n    d = min(d, ped);\n  }\n  return vec2f(d, m);\n}\n\nfn ruin(p: vec3f, c: Cell) -> vec2f {\n  let w = c.w * 0.7;\n  let h = c.h;\n  let top = h + 3.0 * sin(p.x * 1.1 + c.s * 9.0) + 2.5 * sin(p.z * 1.4 + c.v * 5.0);\n  var d = sdBox(p - vec3f(0.0, h * 0.5 + 2.0, 0.0), vec3f(w.x, h * 0.5 + 2.0, w.y));\n  d = max(d, (p.y - top) * 0.3);\n  d = max(d, -sdBox(p - vec3f(0.0, h * 0.5 + 4.0, 0.0), vec3f(w.x - 0.9, h * 0.5 + 4.0, w.y - 0.9)));\n  let wy = p.y - 5.0 * round(p.y / 5.0);\n  let slot = max(abs(wy) - 1.3, min(abs(p.x), abs(p.z)) - 0.9);\n  d = max(d, -slot);\n  return vec2f(d, 8.0);\n}\n\n// Life on the organic towers: which towers run it (tall ones mostly), and the board, a screen round the top of the\n// tower: the round board's 32 columns once round (no seam), square cells, 80 rows down from just under the cap.\n// Not turned per tower: column c faces the same way on every tower, so the gun (life.js) faces Conway Corner.\nconst LIFE_WIN: f32 = 32.0;\nfn organicLife(c: Cell) -> bool { return hsh(c.seed, 5, 781) < select(0.3, 0.9, c.h >= 12.0 * 4.2); }\nfn lifeCellH(c: Cell) -> f32 { return 6.2831853 * (3.8 + 1.4 * c.v) / LIFE_WIN; }\nfn lifeBoardFoot(c: Cell) -> f32 { return c.h - 1.5 - 80.0 * lifeCellH(c); }\nfn organic(p: vec3f, c: Cell) -> vec2f {\n  let h = c.h;\n  let ph = c.s * 6.2831;\n  let amp = (1.0 + 1.0 * c.v) * smoothstep(0.0, 30.0, p.y);\n  let q = p.xz - vec2f(sin(p.y * 0.045 + ph), cos(p.y * 0.038 + ph * 1.3)) * amp;\n  let r0 = 3.8 + 1.4 * c.v;\n  let R = r0 * (1.0 - 0.3 * clamp(p.y / h, 0.0, 1.0)) * (1.0 + 0.07 * sin(p.y * 0.19 + ph));\n  let rq = length(q);\n  var d = max(rq - R, p.y - h) * 0.8;\n  let cap = (length(vec3f(q.x, (p.y - h) * 1.5, q.y)) - r0 * 0.7) / 1.5;\n  d = smin(d, cap, 1.5);\n  var m = 15.0;\n  let sy = p.y - 4.2 * round(p.y / 4.2);\n  // a Life tower (the rule in material 15) has no floor rings over its board, which they would hide\n  let lifeB = select(1e5, lifeBoardFoot(c), organicLife(c));\n  let slab = max(max((rq - R - 0.85) * 0.8, abs(sy) - 0.22), max(p.y - min(h - 0.5, lifeB - 0.3), 1.0 - p.y));\n  if (slab < d) { m = 13.0; d = slab; }\n  return vec2f(d, m);\n}\n\nfn sdSeg(p: vec3f, a: vec3f, b: vec3f) -> f32 {\n  let pa = p - a;\n  let ba = b - a;\n  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));\n}\n\nfn waterField(xz: vec2f) -> f32 { return vnoise(xz / 420.0, 14) * 0.75 + vnoise(xz / 150.0, 15) * 0.25; }\n\n// Canal streets: some street lines run through water districts; the water follows whole block segments.\nfn canalAt(li: i32, axisK: i32, alongPos: f32) -> bool {\n  if (hsh(wrapS(li), axisK, 77) > 0.3) { return false; }\n  let segMid = (floor(alongPos / CS) + 0.5) * CS;\n  let lc = f32(li) * CS;\n  return waterField(wrapP(select(vec2f(segMid, lc), vec2f(lc, segMid), axisK == 1))) > 0.6;\n}\n\nfn vehicleSDF(q: vec3f, kind: i32) -> f32 {\n  switch kind {\n    // streamlined, in the old style: rounded vans, teardrop coaches with a fin, cars with a canopy and a tail fin\n    case 2: { return sdBox(q - vec3f(0.0, 1.05, 0.0), vec3f(0.6, 0.45, 1.95)) - 0.38; }\n    case 3, 7: {\n      return smin(sdEll(q - vec3f(0.0, 0.55, 0.0), vec3f(0.9, 0.36, 2.3)), sdEll(q - vec3f(0.0, 0.86, -0.35), vec3f(0.55, 0.26, 0.85)), 0.2);\n    }\n    case 5: {\n      let body = smin(sdEll(q - vec3f(0.0, 1.15, 0.0), vec3f(0.95, 0.88, 2.75)), sdBox(q - vec3f(0.0, 0.5, 0.0), vec3f(0.85, 0.22, 2.2)) - 0.12, 0.35);\n      let fin = sdBox(q - vec3f(0.0, 1.95, -1.5), vec3f(0.035, 0.28, 0.8)) - 0.02;\n      return min(min(body, fin), sdBox(q - vec3f(0.0, 2.08, 1.0), vec3f(0.55, 0.06, 0.12)));\n    }\n    case 6: {\n      let body = sdBox(q - vec3f(0.0, 1.1, 0.0), vec3f(0.95, 0.82, 3.0)) - 0.12;\n      let ladder = sdBox(q - vec3f(0.0, 2.1, -0.4), vec3f(0.28, 0.07, 2.4));\n      return min(body, min(ladder, sdBox(q - vec3f(0.0, 2.1, 2.5), vec3f(0.6, 0.06, 0.12))));\n    }\n    case 8: {\n      return min(sdBox(q - vec3f(0.0, 0.18, 0.0), vec3f(0.8, 0.28, 2.3)) - 0.15, sdBox(q - vec3f(0.0, 0.75, -0.4), vec3f(0.55, 0.32, 0.8)) - 0.08);\n    }\n    default: {\n      var d = smin(sdEll(q - vec3f(0.0, 0.75, 0.0), vec3f(0.9, 0.5, 2.3)), sdEll(q - vec3f(0.0, 1.15, -0.25), vec3f(0.66, 0.4, 1.25)), 0.25);\n      d = min(d, sdBox(q - vec3f(0.0, 1.15, -1.75), vec3f(0.03, 0.22, 0.4)) - 0.02);\n      if (kind == 1) { d = min(d, sdBox(q - vec3f(0.0, 1.66, -0.1), vec3f(0.32, 0.1, 0.14))); }\n      if (kind == 4) { d = min(d, sdBox(q - vec3f(0.0, 1.68, -0.1), vec3f(0.58, 0.06, 0.13))); }\n      return d;\n    }\n  }\n}\n\nfn vehicleKind(lineId: i32, key: i32) -> i32 {\n  let h = hsh(lineId, key, 76);\n  if (h < 0.03) { return 4; }\n  if (h < 0.045) { return 5; }\n  if (h < 0.057) { return 6; }\n  if (h < 0.2) { return 1; }\n  if (h < 0.33) { return 2; }\n  if (h < 0.42) { return 3; }\n  return 0;\n}\n\n// Distance travelled by every car on an axis: x-bound traffic moves during [0, G) of each signal\n// cycle, z-bound traffic during [G + A, 2G + A), with all-red gaps between. Each green moves a car\n// exactly one block, from one stop line to the next, easing in and out.\nfn laneDisp(t: f32, alongIsZ: bool) -> f32 {\n  let t0 = t - select(0.0, SIG_G + SIG_A, alongIsZ);\n  let n = floor(t0 / SIG_P);\n  let v = clamp((t0 - n * SIG_P) / SIG_G, 0.0, 1.0);\n  return CS * (n + v * v * (3.0 - 2.0 * v));\n}\n\nfn laneQ(sAlong: f32, lat: f32, y: f32, lineId: i32, laneK: i32, dirSign: f32, fixedCoord: f32, alongIsZ: bool) -> CarQ {\n  var r: CarQ;\n  r.ok = 0.0;\n  r.kind = 0;\n  let axisK = select(2, 1, alongIsZ);\n  let lk = lineId * 2 + laneK;\n  let dens = 0.2 + 0.55 * hsh(lk, axisK, 71);\n  // no signals any more: each lane has its own flow, surging and slowing over tens of seconds\n  let lsp = 14.0 + 10.0 * hsh(lk, axisK, 176);\n  let disp = lsp * u.time + 38.0 * (vnoise(vec2f(u.time * 0.045 + f32(lk % 97) * 3.1, f32(axisK)), 177) - 0.5) + 60.0 * hsh(lk, axisK, 178);\n  let sp = sAlong * dirSign - disp + SIG_PH;\n  let slot = floor(sp / CAR_L);\n  let si = i32(slot);\n  r.d = min(sp - slot * CAR_L, (slot + 1.0) * CAR_L - sp) + 8.0;\n  let key = si * 4 + laneK * 2 + axisK;\n  if (hsh(lineId, key, 74) < dens) {\n    // each pod drifts forward and back within its gap, so they bunch up and spread out\n    let jit = -0.8 * hsh(lineId, key, 75) + 7.0 * (vnoise(vec2f(u.time * 0.12, f32(key % 211) * 1.7 + f32(lineId % 53)), 179) - 0.5);\n    let la = sp - (slot + 0.5) * CAR_L - jit;\n    let li = laneK + select(2, 0, alongIsZ);\n    if (lcKey[li].x != lineId || lcKey[li].y != key) {\n      let cAlong = ((slot + 0.5) * CAR_L + jit + disp - SIG_PH) * dirSign;\n      let cc = select(vec2i(i32(floor(cAlong / CS)), i32(floor(fixedCoord / CS))), vec2i(i32(floor(fixedCoord / CS)), i32(floor(cAlong / CS))), alongIsZ);\n      lcKey[li] = vec2i(lineId, key);\n      let typ = cellHead(cc).typ;\n      var status = -1;\n      if (isCityTyp(typ)) {\n        status = select(0, 1, canalAt(select(lineId - 7777, lineId, alongIsZ), axisK, cAlong));\n      }\n      lcTyp[li] = status;\n    }\n    let status = lcTyp[li];\n    if (status >= 0) {\n      let kind = select(vehicleKind(lineId, key), 8, status == 1);\n      r.d = min(r.d, vehicleSDF(vec3f(lat, y, la), kind));\n      r.la = la;\n      r.lat = lat;\n      r.seed = key * 31 + lineId;\n      r.ok = 1.0;\n      r.kind = kind;\n    }\n  }\n  return r;\n}\n\n// Traffic runs overhead, in sealed tubes about 11 m up. Each street's pair of tubes is straight, rises and dips\n// gently, or twists around its partner; this gives the centre of a lane's tube (across the street, height).\nconst TUBE_Y: f32 = 11.0;\nfn tubeOff(k: i32, ax: i32, lane: i32, along: f32) -> vec2f {\n  let h = hsh(k, ax * 13 + 5, 870);\n  let ph = hsh(k, ax * 13 + 6, 871) * 6.2832;\n  let side = select(-1.6, 1.6, lane == 1);\n  if (h < 0.4) { return vec2f(side, TUBE_Y); }\n  if (h < 0.75) { return vec2f(side, TUBE_Y + 2.4 * sin(along / 52.0 + ph)); }\n  let th = along / 41.0 + ph + select(0.0, 3.14159, lane == 1);\n  return vec2f(1.7 * cos(th), TUBE_Y + 1.7 * sin(th));\n}\nfn carsQ(p: vec3f) -> CarQ {\n  var best: CarQ;\n  best.d = 1e5;\n  best.ok = 0.0;\n  best.kind = 0;\n  best.yb = 0.0;\n  let lx = round(p.x / CS);\n  let dx = p.x - lx * CS;\n  let lxi = i32(lx);\n  if (abs(dx) < 4.6) {\n    for (var ln = 0; ln < 2; ln++) {\n      let o = tubeOff(lxi, 0, ln, p.z);\n      let yb = o.y - 1.25;\n      var a = laneQ(p.z, dx - o.x, p.y - yb, lxi, ln, select(1.0, -1.0, ln == 1), lx * CS + o.x, true);\n      a.yb = yb;\n      if (a.d < best.d) { best = a; }\n    }\n  } else {\n    best.d = abs(dx) - 2.3;\n  }\n  let lz = round(p.z / CS);\n  let dz = p.z - lz * CS;\n  let lzi = i32(lz) + 7777;\n  if (abs(dz) < 4.6) {\n    for (var ln = 0; ln < 2; ln++) {\n      let o = tubeOff(lzi, 1, ln, p.x);\n      let yb = o.y - 1.25;\n      var a = laneQ(p.x, dz - o.x, p.y - yb, lzi, ln, select(1.0, -1.0, ln == 1), lz * CS + o.x, false);\n      a.yb = yb;\n      if (a.d < best.d) { best = a; }\n    }\n  } else {\n    best.d = min(best.d, abs(dz) - 2.3);\n  }\n  return best;\n}\n\n// ---------- what holds the tubes up ----------\n// At every crossing of two street lines, a junction drum on a column: the tubes span the 26 m between them (a\n// pylon at mid-block stood where the street views' cameras do). At some crossings (tubeStation) the junction is a\n// station, a wider glazed drum with a glass lift shaft down to the street. Traced analytically (tubeStructTrace), like the tubes themselves; tubeStructSDF is the\n// same shapes as a distance, for normals and occlusion.\nfn tubeStation(i: i32, j: i32) -> bool { return hsh(i, j, 880) < 0.07; }\nfn tubeStructSDF(p: vec3f) -> vec2f {\n  var r = vec2f(1e5, 64.0);\n  for (var ax = 0; ax < 2; ax++) {\n    let a = select(p.x, p.z, ax == 1);\n    let b = select(p.z, p.x, ax == 1);\n    let li = round(a / CS);\n    let da = a - li * CS;\n    // the junction at the crossing, or a station\n    let bj = round(b / CS);\n    let jc = vec2f(da, b - bj * CS);\n    let st = tubeStation(select(i32(li), i32(bj), ax == 1), select(i32(bj), i32(li), ax == 1));\n    let dr = select(3.2, 6.2, st);\n    let drum = max(length(jc) - dr, abs(p.y - TUBE_Y - select(0.0, 0.6, st)) - select(2.3, 3.4, st));\n    let col = max(length(jc) - select(0.7, 1.5, st), p.y - TUBE_Y);\n    if (drum < r.x) { r = vec2f(drum, select(64.0, 65.0, st)); }\n    if (col < r.x) { r = vec2f(col, select(64.0, 66.0, st)); }\n  }\n  return r;\n}\n// a vertical cylinder (centre c in xz, radius rad, from y0 to y1, with its caps): entry distance or -1\nfn cylV(ro: vec3f, rd: vec3f, c: vec2f, rad: f32, y0: f32, y1: f32) -> f32 {\n  let o = ro.xz - c;\n  let A = dot(rd.xz, rd.xz);\n  var best = -1.0;\n  if (A > 1e-8) {\n    let B = dot(o, rd.xz);\n    let C = dot(o, o) - rad * rad;\n    let disc = B * B - A * C;\n    if (disc >= 0.0) {\n      let t = (-B - sqrt(disc)) / A;\n      let y = ro.y + rd.y * t;\n      if (t > 0.0 && y >= y0 && y <= y1) { best = t; }\n    }\n  }\n  if (abs(rd.y) > 1e-6) {\n    for (var k = 0; k < 2; k++) {\n      let yc = select(y0, y1, k == 1);\n      let t = (yc - ro.y) / rd.y;\n      if (t > 0.0 && (best < 0.0 || t < best) && length(o + rd.xz * t) <= rad) { best = t; }\n    }\n  }\n  return best;\n}\n// nearest tube structure along a ray (within 220 m): (t, material), t < 0 for none\nfn tubeStructTrace(ro: vec3f, rd: vec3f, tEnd: f32) -> vec2f {\n  var best = vec2f(-1.0, 0.0);\n  var te = min(tEnd, 220.0);\n  let yHi = TUBE_Y + 4.2;\n  var t0 = 0.0;\n  var t1 = te;\n  if (abs(rd.y) < 1e-5) { if (ro.y > yHi) { return best; } }\n  else { let ta = (0.0 - ro.y) / rd.y; let tb = (yHi - ro.y) / rd.y; t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb)); }\n  if (t1 <= t0) { return best; }\n  // every crossing lies on an x street line, so walking those finds them all\n  for (var ax = 0; ax < 1; ax++) {\n    let a = select(ro.x, ro.z, ax == 1);\n    let da = select(rd.x, rd.z, ax == 1);\n    let b0 = select(ro.z, ro.x, ax == 1);\n    let db = select(rd.z, rd.x, ax == 1);\n    let aA = a + da * t0;\n    let aB = a + da * t1;\n    let k0 = i32(floor((min(aA, aB) - 7.0) / CS)) + 1;\n    let k1 = i32(ceil((max(aA, aB) + 7.0) / CS)) - 1;\n    var kk = k0;\n    for (var it = 0; it < 10; it++) {\n      if (kk > k1) { break; }\n      let lc = f32(kk) * CS;\n      // the stretch of the ray within 7 m of this line, and the street elements along it there\n      var sa = t0;\n      var sb = t1;\n      if (abs(da) > 1e-4) { let ta = (lc - 7.0 - a) / da; let tb = (lc + 7.0 - a) / da; sa = max(sa, min(ta, tb)); sb = min(sb, max(ta, tb)); }\n      if (sa < sb) {\n        let bA = b0 + db * sa;\n        let bB = b0 + db * sb;\n        let m0 = i32(floor(min(bA, bB) / CS));\n        let m1 = i32(ceil(max(bA, bB) / CS));\n        var mm = m0;\n        for (var j = 0; j < 8; j++) {\n          if (mm > m1) { break; }\n          // only where the street has the city on one side\n          let ce = select(vec2i(kk, mm), vec2i(mm, kk), ax == 1);\n          let cw = select(vec2i(kk - 1, mm), vec2i(mm, kk - 1), ax == 1);\n          if (isCityTyp(cellHead(ce).typ) || isCityTyp(cellHead(cw).typ)) {\n            // the crossing at the start of this block (each crossing is tested once, from the x lines)\n            var t = -1.0;\n            if (ax == 0) {\n              let jc = vec2f(lc, f32(mm) * CS);\n              let st = tubeStation(kk, mm);\n              let dr = select(3.2, 6.2, st);\n              let yc = TUBE_Y + select(0.0, 0.6, st);\n              let hh = select(2.3, 3.4, st);\n              t = cylV(ro, rd, jc, dr, yc - hh, yc + hh);\n              if (t > 0.0 && (best.x < 0.0 || t < best.x) && t < te) { best = vec2f(t, select(64.0, 65.0, st)); }\n              t = cylV(ro, rd, jc, select(0.7, 1.5, st), 0.0, yc - hh);\n              if (t > 0.0 && (best.x < 0.0 || t < best.x) && t < te) { best = vec2f(t, select(64.0, 66.0, st)); }\n            }\n          }\n          mm += 1;\n        }\n      }\n      kk += 1;\n    }\n  }\n  return best;\n}\n\n// The sealed, heated glass tubes the traffic runs in (outside, the air is at -179 C): a translucent layer over whatever\n// the ray hit, with a Fresnel reflection of the sky and faint glowing ribs. Curved tubes are followed by treating each\n// one as locally straight where the ray meets it, refined twice.\nfn tubesFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  var col = colIn;\n  let TRAD = 1.7;\n  var t0 = 0.0;\n  var t1 = min(tEnd, 260.0);\n  let yLo = TUBE_Y - 5.0;\n  let yHi = TUBE_Y + 5.5;\n  if (abs(rd.y) < 1e-5) { if (ro.y < yLo || ro.y > yHi) { return col; } }\n  else { let ta = (yLo - ro.y) / rd.y; let tb = (yHi - ro.y) / rd.y; t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb)); }\n  if (t1 <= t0) { return col; }\n  for (var ax = 0; ax < 2; ax++) {\n    let a = select(ro.x, ro.z, ax == 1);\n    let da = select(rd.x, rd.z, ax == 1);\n    let aA = a + da * t0;\n    let aB = a + da * t1;\n    let k0 = i32(floor((min(aA, aB) - 4.0) / CS));\n    let k1 = i32(ceil((max(aA, aB) + 4.0) / CS));\n    var kk = k0;\n    for (var it = 0; it < 12; it++) {\n      if (kk > k1) { break; }\n      let kid = select(kk, kk + 7777, ax == 1);\n      for (var ln = 0; ln < 2; ln++) {\n        var tc = clamp(select((f32(kk) * CS - a) / da, 0.5 * (t0 + t1), abs(da) < 1e-4), t0, t1);\n        var o = vec2f(0.0);\n        var hitA = -1.0;\n        var hitB = -1.0;\n        for (var rf = 0; rf < 2; rf++) {\n          let pc = ro + rd * tc;\n          o = tubeOff(kid, ax, ln, select(pc.z, pc.x, ax == 1));\n          let ox = a - (f32(kk) * CS + o.x);\n          let oy = ro.y - o.y;\n          let A = da * da + rd.y * rd.y;\n          if (A < 1e-8) { break; }\n          let B = ox * da + oy * rd.y;\n          let C = ox * ox + oy * oy - TRAD * TRAD;\n          let disc = B * B - A * C;\n          if (disc < 0.0) { hitA = -1.0; break; }\n          let sq = sqrt(disc);\n          hitA = (-B - sq) / A;\n          hitB = (-B + sq) / A;\n          tc = clamp(0.5 * (hitA + hitB), t0, t1);\n        }\n        if (hitA < 0.0 && hitB < 0.0) { continue; }\n        for (var e = 0; e < 2; e++) {\n          let t = select(hitA, hitB, e == 1);\n          if (t <= 0.0 || t >= min(tEnd, 260.0)) { continue; }\n          let p = ro + rd * t;\n          let b = select(p.z, p.x, ax == 1);\n          let cb = i32(floor(b / CS));\n          let cl = select(vec2i(kk - 1, cb), vec2i(cb, kk - 1), ax == 1);\n          let cr = select(vec2i(kk, cb), vec2i(cb, kk), ax == 1);\n          if (!isCityTyp(cellHead(cl).typ) && !isCityTyp(cellHead(cr).typ)) { continue; }\n          let q = vec2f(select(p.x, p.z, ax == 1) - (f32(kk) * CS + o.x), p.y - o.y) / TRAD;\n          let n = normalize(select(vec3f(q.x, q.y, 0.0), vec3f(0.0, q.y, q.x), ax == 1));\n          let cosi = abs(dot(rd, n));\n          let fr = 0.015 + 0.2 * pow(1.0 - cosi, 5.0);\n          let refl = skyCol(reflect(rd, n)) * (0.45 - 0.2 * u.windows);\n          let rib = sstepJ(0.12, 0.0, abs(fract(b / 8.0) - 0.5) - 0.44);\n          let glow = vec3f(0.35, 0.85, 1.0) * rib * 0.07 * (0.15 + 0.85 * u.windows) * (0.35 + 0.65 * cosi);\n          let fade = sstepJ(170.0, 90.0, t);\n          col = mix(col, col * vec3f(0.95, 0.98, 1.0) * (1.0 - fr) + refl * fr + glow, fade);\n        }\n      }\n      kk += 1;\n    }\n  }\n  return col;\n}\n\n// Titan's fliers: pale, translucent manta-like creatures that row through the dense, low-gravity air with slow\n// travelling waves along their wing margins, in flocks that glow faintly at their rims.\nfn mantaSDF(q: vec3f, ph: f32) -> f32 {\n  let ax = abs(q.x);\n  // the wave travels from front to back along each wing, larger toward the tips\n  let lift = 0.42 * ax * ax * sin(ph - q.z * 2.2) + 0.08 * sin(ph * 2.0 - q.z * 5.0) * ax;\n  // swept-back wings tapering to points, a thicker body along the spine\n  let sweep = 0.38 * ax * ax;\n  let qq = vec3f(q.x, q.y - lift, q.z + sweep);\n  let chord = 0.62 * (1.0 - 0.72 * pow(min(ax, 1.0), 1.6)) + 0.02;\n  var d = sdEll(qq, vec3f(1.0, 0.03 + 0.12 * exp(-ax * ax * 9.0), chord));\n  // a thin whip of a tail, swaying\n  let tz = clamp(-q.z - 0.5, 0.0, 1.3);\n  let tq = vec3f(q.x - 0.12 * sin(ph - tz * 3.0) * tz, q.y - lift * 0.3, q.z + 0.5 + tz);\n  d = min(d, length(tq) - 0.025 * (1.4 - tz));\n  return d;\n}\nfn flockFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  let n = i32(fl.n.x);\n  let per = n / 4;\n  var bestT = tEnd;\n  var bi = -1;\n  var bq = vec3f(0.0);\n  for (var i = 0; i < n; i++) {\n    // skip a whole flock when the ray misses its bounding sphere\n    if (i % per == 0) {\n      let G = fl.g[i / per];\n      let ocg = ro - G.xyz;\n      let bg = dot(ocg, rd);\n      let hg = ocg - bg * rd;\n      if (dot(hg, hg) > G.w * G.w || -bg + G.w < 0.0 || -bg - G.w > bestT) { i += per - 1; continue; }\n    }\n    let P = fl.a[i * 2];\n    let rb = P.w * 1.25;\n    let oc = ro - P.xyz;\n    let b = dot(oc, rd);\n    let h = oc - b * rd;\n    let d2 = rb * rb - dot(h, h);\n    if (d2 < 0.0) { continue; }\n    let t0 = -b - sqrt(d2);\n    if (t0 > bestT || -b + sqrt(d2) < 0.0) { continue; }\n    // march the creature in its own frame (x right, y up, z forward), in units of its size\n    let H = fl.a[i * 2 + 1];\n    let fw = normalize(H.xyz);\n    let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)) + vec3f(1e-4, 0.0, 0.0));\n    let up = cross(rt, fw);\n    var t = max(t0, 0.0);\n    let t1 = min(-b + sqrt(d2), bestT);\n    for (var k = 0; k < 28; k++) {\n      let w = (ro + rd * t - P.xyz) / P.w;\n      let q = vec3f(dot(w, rt), dot(w, up), dot(w, fw));\n      let d = mantaSDF(q, H.w) * P.w;\n      if (d < 0.004 * t + 0.02) { bestT = t; bi = i; bq = q; break; }\n      t += max(d * 0.8, 0.02);\n      if (t > t1) { break; }\n    }\n  }\n  if (bi < 0) { return colIn; }\n  let P = fl.a[bi * 2];\n  let H = fl.a[bi * 2 + 1];\n  let g = bi / max(per, 1);\n  let fw = normalize(H.xyz);\n  let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)) + vec3f(1e-4, 0.0, 0.0));\n  let upv = cross(rt, fw);\n  let e = 0.015;\n  let nl = normalize(vec3f(mantaSDF(bq + vec3f(e, 0.0, 0.0), H.w) - mantaSDF(bq - vec3f(e, 0.0, 0.0), H.w),\n                           mantaSDF(bq + vec3f(0.0, e, 0.0), H.w) - mantaSDF(bq - vec3f(0.0, e, 0.0), H.w),\n                           mantaSDF(bq + vec3f(0.0, 0.0, e), H.w) - mantaSDF(bq - vec3f(0.0, 0.0, e), H.w)));\n  let nw = normalize(rt * nl.x + upv * nl.y + fw * nl.z);\n  let hue = select(select(select(vec3f(0.35, 0.95, 0.85), vec3f(0.7, 0.5, 1.0), g == 1), vec3f(1.0, 0.7, 0.35), g == 2), vec3f(1.0, 0.45, 0.65), g == 3);\n  // translucent body: pale, darker along the spine, with a glowing margin and spots\n  let ax = abs(bq.x);\n  let edge = sstepJ(0.55, 0.95, ax + abs(bq.z) * 0.6);\n  let veins = pow(abs(sin(atan2(bq.z, bq.x + 0.001) * 9.0)), 12.0) * sstepJ(0.15, 0.6, ax);\n  let spine = exp(-bq.x * bq.x * 30.0);\n  // wrapped diffuse, sky fill, and light shining through the thin wings when the Sun is behind them\n  let dif = 0.5 + 0.5 * dot(nw, u.sunDir);\n  let thru = pow(max(dot(rd, u.sunDir), 0.0), 3.0) * (1.0 - spine);\n  var c = mix(vec3f(0.78, 0.74, 0.7), vec3f(0.32, 0.27, 0.3), spine * 0.75) * (u.sunCol * dif * 0.55 + u.skyTop * 0.35);\n  c += u.sunCol * vec3f(1.0, 0.75, 0.55) * thru * 0.8;\n  c += hue * (edge * 0.8 + veins * 0.25) * (0.15 + 1.2 * u.windows);\n  let alpha = 0.62 + 0.3 * spine + 0.1 * edge;\n  c = fogApply(c, ro, rd, bestT);\n  return mix(colIn, c, alpha);\n}\n\n// ---------- story props and characters: people, a tea stall, a ladder, a radio, heat lamps, a ferry, crates, a nest\n// of eggs, and small clue objects. Local frame: x right, y up, z toward the way the prop faces. Returns distance and\n// a part id for shading.\nfn propBound(kind: i32) -> f32 {\n  switch kind { case 1: { return 2.8; } case 2: { return 3.2; } case 4: { return 3.9; } case 5: { return 4.6; } case 8: { return 0.35; } case 9: { return 0.9; } default: { return 1.9; } }\n}\n// ---------- story people: bodies with weight, clothes and faces ----------\n// A person placed by a story (prop kind 0). The parameter picks the pose: 0 standing, 1 standing in a hat, 2 seated\n// on a stool, 3 leaning on a bar, 4 at a drum kit, 5 seated in a hat, 6 leaning in a hat. The hue (gPH) picks the\n// clothes' colour and, through its hash, the build, hair, a beard, spectacles. Parts: 20 coat, 21 skin, 22 scarf,\n// 23 hair, 24 trousers, 25 boots, 26 hat, 27 collar, 28 eyes, 29 a glass. Front is +z. The drift-city skill,\n// \"Interiors and people\", says how these were built and what to keep.\nvar<private> gPH: f32 = 0.0;\nfn pU(a: vec2f, b: vec2f) -> vec2f { return select(a, b, b.x < a.x); }\nfn propPerson(q0: vec3f, prm: f32) -> vec2f {\n  let pose = i32(prm + 0.5);\n  let hat = pose == 1 || pose == 5 || pose == 6;\n  let sit = pose == 2 || pose == 4 || pose == 5;\n  let lean = pose == 3 || pose == 6;\n  let hs = i32(gPH * 997.0);\n  let build = 0.92 + 0.16 * hsh(hs, 1, 901);\n  let tall = 0.95 + 0.1 * hsh(hs, 2, 902);\n  let q = vec3f(q0.x / build, q0.y / tall, q0.z / build);\n  let t = u.time + gPH * 40.0;\n  let band = rmBand();\n  // breathing, and a slow shift of weight from foot to foot\n  let br = 0.008 * sin(t * 1.3);\n  let sway = 0.018 * sin(t * 0.23);\n  var r = vec2f(1e5, 0.0);\n  // the hips and the spine's lean for the pose\n  let hipY = select(0.93, 0.8, sit);\n  let spine = select(select(0.04, 0.12, sit), 0.42, lean);\n  let hip = vec3f(sway, hipY, select(0.0, -0.05, sit));\n  // legs: thigh and shin in trousers, a boot on each foot\n  for (var lg = 0; lg < 2; lg++) {\n    let sg = select(-1.0, 1.0, lg == 1);\n    let h = hip + vec3f(0.095 * sg, 0.0, 0.0);\n    var foot = vec3f(0.12 * sg, 0.06, select(0.02, 0.1, lg == 1));\n    if (sit) { foot = vec3f(0.14 * sg, select(0.06, 0.34, lg == 0 && pose != 4), select(0.36, 0.3, lg == 0)); }\n    if (lean) { foot = vec3f(0.12 * sg, 0.06, select(-0.18, 0.02, lg == 1)); }\n    let knee = ik2(h, foot, 0.46, 0.45, vec3f(0.0, 0.2, 1.0));\n    let leg = smin(sdRC(q, h, knee, 0.082, 0.06), sdRC(q, knee, foot + vec3f(0.0, 0.05, 0.0), 0.056, 0.045), 0.04);\n    r = pU(r, vec2f(leg, 24.0));\n    let bq = q - foot - vec3f(0.0, -0.01, 0.07);\n    let boot = smin(sdEll(bq, vec3f(0.058, 0.055, 0.13)), sdRC(q, foot + vec3f(0.0, 0.02, 0.0), foot + vec3f(0.0, 0.16, -0.01), 0.055, 0.05), 0.03);\n    r = pU(r, vec2f(max(boot, -(q.y - 0.0)), 25.0));\n  }\n  // the upper body, tipped forward about the hips by the pose\n  let rel = q - hip;\n  let yz = rot2(vec2f(rel.y, rel.z), -spine);\n  let ub = vec3f(rel.x - sway * 0.5, yz.x, yz.y);\n  // a long coat: a waisted, tapering shell from the shoulders to below the knee (seated: to the seat), with folds\n  // that hang from the waist and a turned-back front edge\n  let coatLen = select(0.62, 0.12, sit);\n  let cy = clamp((ub.y + coatLen) / (0.52 + coatLen), 0.0, 1.0);\n  let crad = mix(select(0.29, 0.24, sit), 0.2, smoothstep(0.0, 0.55, cy)) + 0.035 * smoothstep(0.7, 1.0, cy) + br;\n  let ca = atan2(ub.x, ub.z);\n  let folds = 0.012 * sin(ca * 11.0 + ub.y * 2.0) * (1.0 - smoothstep(0.35, 0.7, cy));\n  let cq = vec3f(ub.x, ub.y, ub.z * 1.28);\n  let coat = (max(length(cq.xz) - crad - folds, max(-coatLen - ub.y, ub.y - 0.5)) - 0.01) * 0.78;\n  let chest = sdEll(ub - vec3f(0.0, 0.4, 0.01), vec3f(0.19, 0.14, 0.12) + vec3f(br));\n  var body = smin(coat, chest, 0.07);\n  // the front opening: a narrow V down the chest showing the collar underneath\n  let vcut = max(abs(ub.x) - (0.03 + 0.06 * clamp((ub.y - 0.15) / 0.35, 0.0, 1.0)), -ub.z + 0.02);\n  r = pU(r, vec2f(max(body, -max(vcut, -(ub.y - 0.1))), 20.0));\n  let collar = max(sdEll(ub - vec3f(0.0, 0.42, 0.03), vec3f(0.17, 0.13, 0.11)), ub.y - 0.5);\n  r = pU(r, vec2f(collar + 0.004, 27.0));\n  // arms in sleeves, hands by the pose: in the pockets, on the bar, a drink, drumsticks\n  for (var lg = 0; lg < 2; lg++) {\n    let sg = select(-1.0, 1.0, lg == 1);\n    let sh = vec3f(0.2 * sg, 0.46, 0.0);\n    var hand = vec3f(0.19 * sg, -0.02, 0.1);\n    if (lean) { hand = vec3f(0.17 * sg, 0.12, 0.34); }\n    if (sit && pose != 4) { hand = select(vec3f(-0.12, 0.08, 0.26), vec3f(0.14, 0.2, 0.3), lg == 1); }\n    if (pose == 4) {\n      let hit = select(0.5 + 0.5 * sin(t * 9.0 + f32(lg) * 2.4), 1.0 - exp(-fract(band.w * 2.0 + f32(lg) * 0.5) * 6.0), band.x > 0.5);\n      hand = vec3f(0.2 * sg, 0.05 + 0.14 * hit, 0.3);\n    }\n    let el = ik2(sh, hand, 0.29, 0.27, normalize(vec3f(0.4 * sg, -0.3, -1.0)));\n    let arm = smin(sdRC(ub, sh, el, 0.064, 0.056), sdRC(ub, el, hand, 0.056, 0.048), 0.03);\n    r = pU(r, vec2f(arm, 20.0));\n    let hq = ub - hand - vec3f(0.0, -0.035, 0.02);\n    r = pU(r, vec2f(sdEll(hq, vec3f(0.035, 0.05, 0.03)), 21.0));\n    if (pose == 4) { r = pU(r, vec2f(sdRC(ub, hand, hand + vec3f(0.05 * sg, 0.02, 0.3), 0.008, 0.006), 25.0)); }\n    if (sit && pose != 4 && lg == 1) {\n      let gq = ub - hand - vec3f(0.0, 0.05, 0.03);\n      r = pU(r, vec2f(max(length(gq.xz) - 0.035 - 0.006 * gq.y, abs(gq.y) - 0.06), 29.0));\n    }\n  }\n  // neck, head and face: jaw, cheekbones, nose, brow, ears; eyes set in; hair or a hat\n  let nq = ub - vec3f(0.0, 0.52, 0.0);\n  r = pU(r, vec2f(sdRC(nq, vec3f(0.0, 0.0, 0.0), vec3f(0.0, 0.11, 0.015), 0.052, 0.046), 21.0));\n  // in a venue while the band plays, most heads nod on the beat (each a little late or early), and the drummer's\n  // sticks come down on it\n  let nod = band.x * exp(-fract(band.w + 0.08 * (hsh(hs, 12, 912) - 0.5)) * 4.0) * select(0.0, 0.09, hsh(hs, 11, 911) < 0.75);\n  let tilt = 0.05 * sin(t * 0.4) - spine * 0.6 - nod;\n  let hy = rot2(vec2f(nq.y - 0.22, nq.z - 0.02), tilt);\n  let hq0 = vec3f(nq.x, hy.x, hy.y);\n  let turn = 0.25 * sin(t * 0.17 + gPH * 9.0);\n  let hq = rotY(hq0, turn);\n  var head = sdEll(hq, vec3f(0.082, 0.105, 0.095));\n  head = smin(head, sdEll(hq - vec3f(0.0, -0.06, 0.03), vec3f(0.062, 0.058, 0.07)), 0.04);\n  head = smin(head, sdEll(vec3f(abs(hq.x) - 0.045, hq.y + 0.01, hq.z - 0.06), vec3f(0.025, 0.02, 0.02)), 0.02);\n  head = smin(head, sdRC(hq, vec3f(0.0, 0.0, 0.085), vec3f(0.0, -0.035, 0.108), 0.012, 0.016), 0.012);\n  head = smin(head, sdEll(vec3f(hq.x, hq.y - 0.03, hq.z - 0.075), vec3f(0.06, 0.014, 0.02)), 0.015);\n  head = min(head, sdEll(vec3f(abs(hq.x) - 0.083, hq.y + 0.005, hq.z), vec3f(0.012, 0.028, 0.02)));\n  let eyes = length(vec3f(abs(hq.x) - 0.031, hq.y - 0.008, hq.z - 0.078)) - 0.012;\n  head = max(head, -eyes);\n  r = pU(r, vec2f(head, 21.0));\n  r = pU(r, vec2f(eyes + 0.004, 28.0));\n  if (hsh(hs, 3, 903) < 0.3) {\n    let beard = max(sdEll(hq - vec3f(0.0, -0.065, 0.035), vec3f(0.07, 0.06, 0.07)), -hq.y - 0.13);\n    r = pU(r, vec2f(max(beard, 0.018 - hq.z), 23.0));\n  }\n  if (hat) {\n    let hb = max(length(hq.xz - vec2f(0.0, -0.005)) - 0.17, abs(hq.y - 0.055) - 0.008);\n    let hc = max(length(hq.xz * vec2f(1.0, 0.9)) - 0.1 + 0.02 * smoothstep(0.1, 0.15, hq.y), abs(hq.y - 0.1) - 0.055);\n    let crease = length(vec2f(hq.x, hq.y - 0.16)) - 0.012;\n    r = pU(r, vec2f(max(smin(hb, hc, 0.01), -crease), 26.0));\n  } else {\n    // hair: a cap over the crown and the back, a parting, longer on some\n    let long = hsh(hs, 4, 904) < 0.35;\n    var hair = sdEll(hq - vec3f(0.0, 0.02, -0.012), vec3f(0.089, 0.103, 0.1));\n    hair = max(hair, hq.z - 0.02 - 0.6 * max(hq.y - 0.05, 0.0));\n    hair = max(hair, -hq.y - select(0.02, 0.14, long));\n    hair += 0.004 * sin(hq.x * 90.0 + hq.z * 40.0);\n    r = pU(r, vec2f(hair, 23.0));\n  }\n  // a scarf on one in two: wound round the neck, one end down the front\n  if (hsh(hs, 5, 905) < 0.5) {\n    let sc = length(vec2f(length(vec2f(nq.x, nq.z * 1.1)) - 0.07, nq.y - 0.02)) - 0.035;\n    let tail = sdBox(ub - vec3f(0.05, 0.3, 0.13), vec3f(0.035, 0.15, 0.012)) - 0.006;\n    r = pU(r, vec2f(min(sc, tail), 22.0));\n  }\n  return vec2f(r.x * min(build, tall) * 0.92, r.y);\n}\n\nfn propSDF(q: vec3f, kind: i32, prm: f32) -> vec2f {\n  var d = vec2f(1e5, 0.0);\n  switch kind {\n    case 0: { d = propPerson(q, prm); }\n    case 1: {\n      // a tea stall: a counter under a striped awning, a glowing kettle\n      d = vec2f(sdBox(q - vec3f(0.0, 0.55, 0.0), vec3f(1.3, 0.55, 0.45)) - 0.02, 5.0);\n      for (var i = 0; i < 4; i++) { let px = select(-1.35, 1.35, (i & 1) == 1); let pz = select(-0.5, 0.5, (i & 2) == 2); d.x = min(d.x, sdSeg(q, vec3f(px, 0.0, pz), vec3f(px, 2.35 - 0.25 * pz, pz)) - 0.04); }\n      let aw = sdBox(vec3f(q.x, q.y - 2.35 + 0.25 * q.z, q.z), vec3f(1.55, 0.03, 0.85));\n      if (aw < d.x) { d = vec2f(aw, 3.0); }\n      let kt = max(length(q.xz - vec2f(0.6, 0.0)) - 0.15, abs(q.y - 1.25) - 0.14);\n      if (kt < d.x) { d = vec2f(kt, 4.0); }\n    }\n    case 2: {\n      // a wooden ladder leaning back against a wall\n      let a = vec3f(0.0, 0.0, 0.0);\n      let b = vec3f(0.0, 4.2, -1.3);\n      let ax = normalize(b - a);\n      let rails = min(sdSeg(q, a + vec3f(-0.24, 0.0, 0.0), b + vec3f(-0.24, 0.0, 0.0)), sdSeg(q, a + vec3f(0.24, 0.0, 0.0), b + vec3f(0.24, 0.0, 0.0))) - 0.035;\n      let tt = clamp(dot(q - a, ax), 0.2, 4.2);\n      let tr = round(tt / 0.36) * 0.36;\n      let rung = sdSeg(q, a + ax * tr + vec3f(-0.24, 0.0, 0.0), a + ax * tr + vec3f(0.24, 0.0, 0.0)) - 0.022;\n      d = vec2f(min(rails, rung), 5.0);\n    }\n    case 3: {\n      // a wardrobe-sized old radio cabinet with a glowing dial\n      d = vec2f(sdBox(q - vec3f(0.0, 0.85, 0.0), vec3f(0.55, 0.85, 0.32)) - 0.03, 5.0);\n      let dial = max(length(q.xy - vec2f(0.0, 1.2)) - 0.14, abs(q.z - 0.34) - 0.02);\n      if (dial < d.x) { d = vec2f(dial, 4.0); }\n    }\n    case 4: {\n      // a heat lamp on a post: lit (parameter 1) or cold\n      d = vec2f(sdSeg(q, vec3f(0.0), vec3f(0.0, 3.4, 0.0)) - 0.06, 6.0);\n      let lan = sdBox(q - vec3f(0.0, 3.62, 0.0), vec3f(0.17, 0.24, 0.17)) - 0.02;\n      if (lan < d.x) { d = vec2f(lan, select(7.0, 4.0, prm > 0.5)); }\n    }\n    case 5: {\n      // a small ferry: a hull with a cabin and a lamp\n      let hq = vec3f(q.x * (1.0 + 0.25 * max(q.z - 2.5, 0.0)), q.y, q.z);\n      d = vec2f(sdBox(hq - vec3f(0.0, 0.35, 0.0), vec3f(1.25, 0.45, 3.9)) - 0.12, 8.0);\n      let cab = sdBox(q - vec3f(0.0, 1.35, -0.7), vec3f(0.85, 0.55, 1.1)) - 0.05;\n      if (cab < d.x) { d = vec2f(cab, 5.0); }\n      let lm = length(q - vec3f(0.0, 2.1, -0.7)) - 0.14;\n      if (lm < d.x) { d = vec2f(lm, 4.0); }\n    }\n    case 6: {\n      d = vec2f(min(min(sdBox(q - vec3f(0.0, 0.4, 0.0), vec3f(0.45, 0.4, 0.45)), sdBox(q - vec3f(0.9, 0.35, 0.2), vec3f(0.38, 0.35, 0.38))), sdBox(q - vec3f(0.3, 1.15, 0.1), vec3f(0.35, 0.35, 0.35))) - 0.02, 5.0);\n    }\n    case 7: {\n      // a nest of lamp-wick and knitting, with pale eggs glowing faintly\n      d = vec2f(max(abs(length(q - vec3f(0.0, 0.55, 0.0)) - 0.62) - 0.09, q.y - 0.42), 2.0);\n      for (var i = 0; i < 5; i++) {\n        let a = f32(i) * 1.2566;\n        let e = sdEll(q - vec3f(cos(a) * 0.26, 0.22, sin(a) * 0.26), vec3f(0.1, 0.14, 0.1));\n        if (e < d.x) { d = vec2f(e, 9.0); }\n      }\n    }\n    case 8: {\n      // a small clue object, glinting\n      d = vec2f(sdBox(q - vec3f(0.0, 0.035, 0.0), vec3f(0.12, 0.02, 0.08)) - 0.015, 4.0);\n    }\n    case 9: {\n      // your telepresence drone: an ovoid body, four ducted rotors, a camera eye, red and green navigation lights\n      let qb = q - vec3f(0.0, 0.45, 0.0);\n      d = vec2f(sdEll(qb, vec3f(0.26, 0.14, 0.34)), 6.0);\n      for (var i = 0; i < 4; i++) {\n        let rq = qb - vec3f(select(-0.36, 0.36, (i & 1) == 1), 0.05, select(-0.3, 0.3, (i & 2) == 2));\n        let duct = length(vec2f(length(rq.xz) - 0.15, rq.y)) - 0.024;\n        if (duct < d.x) { d = vec2f(duct, 6.0); }\n      }\n      let eye = length(qb - vec3f(0.0, -0.02, 0.32)) - 0.065;\n      if (eye < d.x) { d = vec2f(eye, 10.0); }\n      let lr = length(qb - vec3f(-0.5, 0.05, 0.0)) - 0.035;\n      if (lr < d.x) { d = vec2f(lr, 11.0); }\n      let lgn = length(qb - vec3f(0.5, 0.05, 0.0)) - 0.035;\n      if (lgn < d.x) { d = vec2f(lgn, 12.0); }\n    }\n    default: {}\n  }\n  return d;\n}\nfn propsFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  let n = i32(pr.n.x);\n  if (n == 0) { return colIn; }\n  var bestT = tEnd;\n  var bi = -1;\n  var bq = vec3f(0.0);\n  var bp = 0.0;\n  var glow = vec3f(0.0);\n  for (var i = 0; i < n; i++) {\n    let P = pr.a[i * 2];\n    let Q = pr.a[i * 2 + 1];\n    let kind = i32(P.w);\n    let sc = Q.y;\n    gPH = Q.z;\n    let rb = propBound(kind) * sc;\n    let cen = P.xyz + vec3f(0.0, rb * 0.5, 0.0);\n    let oc = ro - cen;\n    let b = dot(oc, rd);\n    let h = oc - b * rd;\n    let d2 = rb * rb - dot(h, h);\n    // clue objects and lit lamps glow a little in the haze around them\n    if (kind == 8 || (kind == 4 && Q.w > 0.5)) {\n      let gp = select(P.xyz + vec3f(0.0, 0.05, 0.0), P.xyz + vec3f(0.0, 3.62 * sc, 0.0), kind == 4);\n      let tg = max(dot(gp - ro, rd), 0.0);\n      if (tg < bestT) {\n        let dd = length(ro + rd * tg - gp);\n        let gc = select(vec3f(1.0, 0.72, 0.4), specCycle(0.0, 0.0) * 0.8 + 0.3, kind == 8);\n        glow += gc * exp(-dd * dd / select(0.9, 0.09, kind == 8)) * select(0.35, 1.1 * (0.6 + 0.4 * step(0.5, fract(u.time * 3.5))), kind == 8);\n      }\n    }\n    if (d2 < 0.0) { continue; }\n    let t0 = -b - sqrt(d2);\n    let t1 = min(-b + sqrt(d2), bestT);\n    if (t0 > bestT || t1 < 0.0) { continue; }\n    let cy = cos(Q.x);\n    let sy = sin(Q.x);\n    var t = max(t0, 0.0);\n    for (var k = 0; k < 40; k++) {\n      let w = (ro + rd * t - P.xyz) / sc;\n      let q = vec3f(cy * w.x - sy * w.z, w.y, sy * w.x + cy * w.z);\n      let dd = propSDF(q, kind, Q.w).x * sc;\n      if (dd < 0.002 * t + 0.004) { bestT = t; bi = i; bq = q; bp = Q.w; break; }\n      t += max(dd * 0.85, 0.005);\n      if (t > t1) { break; }\n    }\n  }\n  var col = colIn + glow;\n  if (bi < 0) { return col; }\n  let P = pr.a[bi * 2];\n  let Q = pr.a[bi * 2 + 1];\n  let kind = i32(P.w);\n  gPH = Q.z;\n  // the part that was hit, the normal (a tetrahedral gradient) and, for people, the occlusion within the figure\n  // (three steps out along the normal): one loop, ONE propSDF call site. There were nine, and each inlined a\n  // whole figure (propPerson) into the scene pipeline (the drift-city skill, \"Compile time\").\n  let e = 0.01;\n  var part = 0;\n  var ng = vec3f(0.0);\n  var nl = vec3f(0.0, 1.0, 0.0);\n  var o = 0.0;\n  let nS = select(5, 8, kind == 0);\n  for (var i = 0; i < nS; i++) {\n    var q = bq;\n    var kk = vec3f(0.0);\n    var hh = 1.0;\n    if (i >= 1 && i <= 4) {\n      let j = i - 1;\n      kk = vec3f(select(-1.0, 1.0, j == 0 || j == 3), select(-1.0, 1.0, j >= 2), select(-1.0, 1.0, j == 1 || j == 3));\n      q = bq + kk * e;\n    }\n    if (i >= 5) {\n      if (i == 5) { nl = normalize(ng); }\n      let j = f32(i - 4);\n      hh = 0.035 * j * j;\n      q = bq + nl * hh;\n    }\n    let r = propSDF(q, kind, bp);\n    if (i == 0) { part = i32(r.y); } else if (i <= 4) { ng += kk * r.x; } else { o += (hh - r.x) / hh; }\n  }\n  if (nS <= 5) { nl = normalize(ng); }\n  let cy = cos(Q.x);\n  let sy = sin(Q.x);\n  let nw = normalize(vec3f(cy * nl.x + sy * nl.z, nl.y, -sy * nl.x + cy * nl.z));\n  var alb = vec3f(0.3);\n  var emi = vec3f(0.0);\n  var spec = 0.1;\n  switch part {\n    case 0: { alb = mix(vec3f(0.12), hue3(Q.z) * 0.5, 0.65); }\n    case 1: { alb = vec3f(0.55, 0.4, 0.32); }\n    case 2: { alb = hue3(fract(Q.z + 0.45)) * 0.55 + 0.05; }\n    case 3: { alb = mix(vec3f(0.85, 0.8, 0.7), vec3f(0.7, 0.12, 0.1), step(0.5, fract(bq.x * 1.6))); }\n    case 4: { alb = vec3f(0.2); emi = select(vec3f(1.0, 0.7, 0.35), hue3(Q.z) * 0.8 + 0.4, kind == 8) * (1.2 + 0.4 * sin(u.time * 2.0 + f32(bi))); }\n    case 5: { alb = vec3f(0.28, 0.17, 0.09); }\n    case 6: { alb = vec3f(0.22, 0.23, 0.25); spec = 0.7; }\n    case 7: { alb = vec3f(0.05, 0.06, 0.07); spec = 0.6; }\n    case 8: { alb = hue3(Q.z) * 0.45 + 0.05; spec = 0.4; }\n    case 9: { alb = vec3f(0.8, 0.85, 0.8); emi = vec3f(0.45, 0.9, 0.85) * (0.5 + 0.3 * sin(u.time * 0.9 + f32(bi) * 2.0)); }\n    case 10: { alb = vec3f(0.02); emi = vec3f(0.3, 0.9, 1.0) * 1.4; spec = 1.0; }\n    case 11: { alb = vec3f(0.2); emi = vec3f(1.0, 0.1, 0.08) * 3.0 * step(0.5, fract(u.time * 0.8)); }\n    case 12: { alb = vec3f(0.2); emi = vec3f(0.1, 1.0, 0.3) * 3.0 * step(0.5, fract(u.time * 0.8 + 0.5)); }\n    // story people (propPerson): wool with a tweed fleck, skin with warmth in it, knit, hair, felt, leather\n    case 20: {\n      let wool = vn3(bq * 38.0, 910).x;\n      let base = mix(vec3f(0.1, 0.09, 0.08), hue3(Q.z) * 0.4, 0.3);\n      alb = base * (0.78 + 0.34 * wool) + vec3f(0.05) * step(0.93, hsh(i32(bq.x * 180.0), i32(bq.y * 180.0), 911));\n      spec = 0.06;\n    }\n    case 21: {\n      let tone = hsh(i32(Q.z * 997.0), 6, 906);\n      alb = mix(vec3f(0.66, 0.46, 0.36), vec3f(0.28, 0.17, 0.11), tone) * (0.92 + 0.12 * vn3(bq * 60.0, 912).x);\n      alb += vec3f(0.06, 0.0, 0.0) * sstepJ(0.02, 0.0, abs(bq.y - 1.6));\n      spec = 0.25;\n    }\n    case 22: { alb = mix(vec3f(0.3, 0.28, 0.25), hue3(fract(Q.z + 0.45)) * 0.5, 0.6) * mix(0.75, 1.05, step(0.5, fract(bq.y * 28.0 + bq.x * 6.0))); spec = 0.04; }\n    case 23: {\n      let hc = hsh(i32(Q.z * 997.0), 7, 907);\n      alb = select(select(select(vec3f(0.03, 0.022, 0.018), vec3f(0.16, 0.09, 0.04), hc > 0.45), vec3f(0.3, 0.12, 0.05), hc > 0.75), vec3f(0.42, 0.4, 0.38), hc > 0.9);\n      alb *= 0.8 + 0.4 * abs(sin(bq.x * 120.0 + bq.y * 30.0));\n      spec = 0.35;\n    }\n    case 24: { alb = mix(vec3f(0.05, 0.055, 0.07), vec3f(0.12, 0.1, 0.08), hsh(i32(Q.z * 997.0), 8, 908)) * (0.85 + 0.25 * vn3(bq * 30.0, 913).x); spec = 0.05; }\n    case 25: { alb = vec3f(0.035, 0.028, 0.024); spec = 0.6; }\n    case 26: { alb = mix(vec3f(0.06, 0.05, 0.045), hue3(fract(Q.z + 0.2)) * 0.18, 0.4) * (0.85 + 0.2 * vn3(bq * 50.0, 914).x); spec = 0.05; }\n    case 27: { alb = select(vec3f(0.7, 0.68, 0.62), vec3f(0.08, 0.08, 0.09), hsh(i32(Q.z * 997.0), 9, 909) < 0.4); spec = 0.1; }\n    case 28: { alb = vec3f(0.02); spec = 1.0; }\n    case 29: { alb = vec3f(0.3, 0.16, 0.03); emi = vec3f(0.35, 0.18, 0.03); spec = 1.0; }\n    default: {}\n  }\n  let dif = max(dot(nw, u.sunDir), 0.0) * 0.8 + 0.2;\n  let hv = normalize(u.sunDir - rd);\n  var c = alb * (u.sunCol * dif * 0.6 + u.skyTop * 0.5 + u.skyHor * 0.25) + u.sunCol * pow(max(dot(nw, hv), 0.0), 40.0) * spec * 0.3 + emi;\n  // findable things shimmer like a collectable in an old home-computer platform game: the hue wheel turned in eight\n  // hard steps, bands rolling up the object, bright whatever the light\n  if (kind == 8) { c = mix(c, specCycle(bq.y * 2.5 + bq.x * 0.8, f32(bi)) * (0.75 + 0.25 * dif), 0.85); }\n  // occlusion within the thing itself (armpits, under the hat brim, between the legs): three steps out along the normal\n  var occ = 1.0;\n  if (kind == 0) {\n    occ = clamp(1.0 - 0.28 * o, 0.3, 1.0);\n    c *= 0.5 + 0.5 * occ;\n  }\n  // in a venue's room: lit by the room's lamps (with the room's shadows), no sky and no fog\n  if (ev.wx.z > 0.5) {\n    let rk = roomK();\n    let hpL = rmLocal(ro + rd * bestT);\n    let nL = rmLocalDir(nw);\n    var rc = alb * rmLit(hpL, nL, rk, occ, true) * (0.55 + 0.45 * occ) + emi;\n    // an eye light: a soft fill from the viewer's side, so a face turned to you reads (a film's cheat, kept small)\n    rc += alb * vec3f(0.2, 0.17, 0.15) * max(dot(nL, -rmLocalDir(rd)), 0.0) * occ;\n    // skin: light scattered under it comes back warm and fills the shadow side (a cheap wrap term)\n    if (part == 21) { rc += alb * rmLit(hpL, vec3f(0.0, 1.0, 0.0), rk, occ, false) * vec3f(0.16, 0.07, 0.04); }\n    // a sheen on skin, leather, hair and glass from the key light\n    let Ld = rmLight(rk, 0);\n    let hv = normalize(normalize(Ld[0] - hpL) - rmLocalDir(rd));\n    rc += Ld[1] * spec * 0.05 * pow(max(dot(nL, hv), 0.0), 30.0);\n    if (kind == 8) { rc = mix(rc, specCycle(bq.y * 2.5 + bq.x * 0.8, f32(bi)), 0.85); }\n    return rc + glow * 0.5;\n  }\n  c = fogApply(c, ro, rd, bestT);\n  return c + glow * 0.5;\n}\n// the colour wheel stepped round: eight hues, a new one about seven times a second, offset by position along the thing\nfn specCycle(along: f32, k: f32) -> vec3f {\n  let step8 = floor(u.time * 7.0 + along * 8.0 + k * 3.0);\n  return hue3(fract(step8 / 8.0)) * 1.3 + 0.08;\n}\n\nfn pedDensity(c: vec2i) -> f32 {\n  if (c.x != pcKey.x || c.y != pcKey.y) {\n    pcKey = c;\n    let ce = cellHead(c);\n    var d = 0.0;\n    if (isCityTyp(ce.typ)) {\n      d = 0.16 + 0.45 * f32((ce.fl >> 10) & 1) + select(0.0, 0.3, (ce.fl & 16) != 0);\n    }\n    pcDens = d;\n  }\n  return pcDens;\n}\n\n// Pedestrians walk around each block on two rings between the buildings and the traffic lanes,\n// in opposite directions, so they never cross roads or each other. Titan: a seventh of Earth's gravity and air four\n// times as dense, so people lope in weighted boots, the thin ones glide under wing-capes, and some streets have a\n// cable overhead that skaters hang from. Robots are expensive and meant to be seen.\n// Kinds: 0 exoskeleton with rider, 1 android, 2 loper in weighted boots, 3 cape glider, 4 skater on the cable.\nfn pedPulley(c: vec2i, ln: i32) -> bool { return hsh(c.x * 11 + ln, c.y * 5, 183) < 0.22; }\nfn pedPace(c: vec2i, ln: i32) -> f32 {\n  return (0.5 + 1.1 * hsh(c.x * 5 + ln, c.y * 3, 180)) * select(1.0, 2.6, pedPulley(c, ln));\n}\nfn pedKind(c: vec2i, ln: i32, key: i32) -> i32 {\n  if (pedPulley(c, ln)) { return 4; }\n  let h = hsh(key, c.x * 7 + c.y, 98);\n  if (h < 0.28) { return 0; }\n  if (h < 0.46) { return 1; }\n  if (h < 0.82) { return 2; }\n  return 3;\n}\n// the gait's phase, and how high the body rides above its feet' ground contact\nfn pedPhase(kind: i32, pace: f32, key: i32) -> f32 {\n  var f = 4.2 * (0.6 + 0.5 * pace);\n  if (kind == 1) { f = 3.1; }\n  if (kind == 2) { f = 2.2; }\n  if (kind == 3) { f = 1.3; }\n  if (kind == 4) { f = 2.4; }\n  return u.time * f + f32(key);\n}\n// Walking kinds (0 exoskeleton, 1 android, 2 loper) take their phase from the DISTANCE walked, not the clock: a\n// full gait cycle is gaitLen metres, so the foot on the ground moves back exactly as fast as the body moves on and\n// stays planted, whatever the walker's speed. The cycle: each foot is down for the first `sf` of its half of the\n// cycle, sweeping back 2 * gaitS, then swings forward and lifts.\nfn gaitS(kind: i32) -> f32 { return array<f32, 3>(0.3, 0.13, 0.28)[clamp(kind, 0, 2)]; }\nfn gaitSf(kind: i32) -> f32 { return array<f32, 3>(0.56, 0.6, 0.4)[clamp(kind, 0, 2)]; }\nfn gaitLen(kind: i32) -> f32 { return 2.0 * gaitS(kind) / gaitSf(kind); }\nfn pedGait(kind: i32, dist: f32, key: i32) -> f32 { return dist / gaitLen(kind) * 6.2831853 + f32(key); }\n// one foot: (forward offset from the hip line, height above the ground) at leg phase lp\nfn gaitFoot(lp: f32, S: f32, sf: f32, lift: f32) -> vec2f {\n  let u = fract(lp / 6.2831853);\n  // on methane ice, under a seventh of Earth's weight, a landing foot skids on a few centimetres before it grips\n  if (u < sf) { let k = clamp(u / (0.18 * sf), 0.0, 1.0); return vec2f(S - 2.0 * S * u / sf + 0.05 * S * sin(3.14159 * k), 0.0); }\n  let w = (u - sf) / (1.0 - sf);\n  return vec2f(-S + 2.0 * S * w * w * (3.0 - 2.0 * w), lift * sin(3.14159 * w));\n}\n// the body's rise between steps: highest when both feet are off the ground (lopers), lowest mid-stance\nfn gaitBob(ph: f32, sf: f32, h: f32) -> f32 {\n  let u = fract(ph / 6.2831853);\n  return h * (0.5 - 0.5 * cos(12.566371 * (u - sf * 0.5)));\n}\n\n// ---------- the walkers' bodies ----------\n// Parts, so the material can dress each piece: pedPart() returns the id of the nearest one when gPT is set.\n// 0 skin, 1 suit, 2 boots and gloves, 3 visor glass, 4 pack and fittings, 5 cape, 6 suit light, 7 android shell,\n// 8 android light, 9 cable and tether, 10 exoskeleton frame, 11 skate wheels\nvar<private> gPT: bool = false;\nvar<private> gPB: f32 = 1e5;\nvar<private> gPP: i32 = 0;\nfn pp(d: f32, id: i32) -> f32 { if (gPT && d < gPB) { gPB = d; gPP = id; } return d; }\n// a capsule whose radius tapers from r1 at a to r2 at b\nfn sdRC(p: vec3f, a: vec3f, b: vec3f, r1: f32, r2: f32) -> f32 {\n  let ba = b - a;\n  let l2 = dot(ba, ba);\n  let rr = r1 - r2;\n  let a2 = l2 - rr * rr;\n  let il2 = 1.0 / l2;\n  let pa = p - a;\n  let y = dot(pa, ba);\n  let z = y - l2;\n  let xv = pa * l2 - ba * y;\n  let x2 = dot(xv, xv);\n  let y2 = y * y * l2;\n  let z2 = z * z * l2;\n  let k = sign(rr) * rr * rr * x2;\n  if (sign(z) * a2 * z2 > k) { return sqrt(x2 + z2) * il2 - r2; }\n  if (sign(y) * a2 * y2 < k) { return sqrt(x2 + y2) * il2 - r1; }\n  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;\n}\n// two-bone reach: where the middle joint goes, bending toward `bend`\nfn ik2(h: vec3f, f: vec3f, l1: f32, l2: f32, bend: vec3f) -> vec3f {\n  let d = f - h;\n  let dl = max(length(d), 1e-4);\n  let L = clamp(dl, 0.05, l1 + l2 - 0.002);\n  let dir = d / dl;\n  let a = (l1 * l1 - l2 * l2 + L * L) / (2.0 * L);\n  let r = sqrt(max(l1 * l1 - a * a, 0.0));\n  let pr = normalize(bend - dir * dot(bend, dir) + vec3f(0.0, 1e-4, 0.0));\n  return h + dir * a + pr * r;\n}\nstruct HP { ph: f32, stride: f32, fl: f32, arm: f32, bulk: f32, lean: f32, spread: f32, trail: f32, armOut: f32, reach: f32, sf: f32, bob: f32, roll: f32, lag: f32 };\n// where a foot is: planted-foot gait when hp.sf > 0, else the old sine sweep (gliders and skaters, who are not walking)\nfn pedFoot(hp: HP, lg: i32) -> vec3f {\n  let sg = select(-1.0, 1.0, lg == 1);\n  let lp = hp.ph + select(3.14159, 0.0, lg == 1);\n  if (hp.sf > 0.0) {\n    let g = gaitFoot(lp, hp.stride, hp.sf, hp.fl);\n    return vec3f(0.1 * sg + hp.spread * sg * step(hp.sf, fract(lp / 6.2831853)), 0.09 + g.y - hp.bob, g.x);\n  }\n  return vec3f(0.1 * sg + hp.spread * sg * max(0.0, sin(lp)), 0.09 + hp.fl * max(0.0, cos(lp)) + hp.trail * 0.5, hp.stride * sin(lp) - hp.trail);\n}\n// a person: legs placed by the gait and reached with a knee, the body above leaned about the hips, arms swinging\n// against the legs (or held out, or one reaching up). q is already lifted: its y = 0 is under the feet in the air.\nfn pedHuman(q: vec3f, hp: HP) -> f32 {\n  var d = 1e5;\n  let b = hp.bulk;\n  for (var lg = 0; lg < 2; lg++) {\n    let sg = select(-1.0, 1.0, lg == 1);\n    let foot = pedFoot(hp, lg);\n    let hip = vec3f(0.095 * sg, 0.93, 0.0);\n    let knee = ik2(hip, foot, 0.45, 0.44, vec3f(0.0, 0.1, 1.0));\n    // thigh and shin blended into one leg, with a knee pad and a calf that swells below the knee\n    var leg = smin(sdRC(q, hip, knee, 0.078 * b, 0.056 * b), sdRC(q, knee, foot, 0.054 * b, 0.04 * b), 0.05);\n    leg = smin(leg, sdEll(q - mix(knee, foot, 0.28) - vec3f(0.0, 0.0, -0.012), vec3f(0.052, 0.09, 0.056) * b), 0.04);\n    leg = min(leg, sdEll(q - knee - vec3f(0.0, 0.0, 0.035), vec3f(0.05, 0.05, 0.03) * b));\n    d = min(d, pp(leg, 1));\n    let tdir = normalize(knee - hip);\n    let pk = mix(hip, knee, 0.55) + vec3f(0.07 * sg * b, 0.0, 0.0);\n    d = min(d, pp(sdRC(q, pk - tdir * 0.06, pk + tdir * 0.06, 0.035 * b, 0.035 * b), 1));\n    // the foot rolls: heel first at touchdown, heel up at push-off, toes raised through the swing\n    var fa = 0.0;\n    if (hp.sf > 0.0) {\n      let fu = fract((hp.ph + select(3.14159, 0.0, lg == 1)) / 6.2831853);\n      fa = 0.22 * (1.0 - smoothstep(0.0, 0.12, fu)) - 0.55 * smoothstep(hp.sf - 0.14, hp.sf, fu) * (1.0 - smoothstep(hp.sf, hp.sf + 0.2, fu)) + 0.25 * smoothstep(hp.sf + 0.2, 0.9, fu) * (1.0 - smoothstep(0.9, 1.0, fu));\n    }\n    let fv = q - foot;\n    let fyz = rot2(fv.yz, fa);\n    let fq = vec3f(fv.x, fyz.x, fyz.y) - vec3f(0.0, -0.035, 0.065);\n    d = min(d, pp(sdBox(fq, vec3f(0.04 * b, 0.028 * b, 0.1)) - 0.022 * b, 2));\n  }\n  // the upper body, leaned forward about the hips, and turned a little against the stride (shoulders counter the hips)\n  let yz = rot2(vec2f(q.y - 0.93, q.z), -hp.lean);\n  let tw = rot2(vec2f(q.x, yz.y), 0.12 * sin(hp.ph) * step(0.001, hp.stride - 0.09));\n  // and rolled over whichever leg is carrying the weight\n  let rl = rot2(vec2f(tw.x, yz.x), hp.roll * sin(hp.ph));\n  let ub = vec3f(rl.x, rl.y + 0.93, tw.y);\n  let pel = sdEll(ub - vec3f(0.0, 0.97, 0.0), vec3f(0.15, 0.1, 0.1) * b);\n  let abd = sdRC(ub, vec3f(0.0, 1.0, 0.0), vec3f(0.0, 1.2, 0.01), 0.11 * b, 0.125 * b);\n  let chest = sdEll(ub - vec3f(0.0, 1.3, 0.015), vec3f(0.165, 0.135, 0.105) * b);\n  d = min(d, pp(smin(smin(pel, abd, 0.06), chest, 0.06), 1));\n  // a utility belt with a buckle, and a cargo pocket on the outside of each thigh (flat shapes read as clothes)\n  let bq = ub - vec3f(0.0, 1.02, 0.0);\n  d = min(d, pp(max(sdEll(bq, vec3f(0.155, 0.1, 0.112) * b), abs(bq.y) - 0.022), 4));\n  d = min(d, pp(sdBox(bq - vec3f(0.0, 0.0, 0.11 * b), vec3f(0.03, 0.022, 0.01)) - 0.004, 4));\n  d = min(d, pp(sdRC(ub, vec3f(0.0, 1.4, 0.0), vec3f(0.0, 1.52, 0.012), 0.05, 0.042), 0));\n  for (var lg = 0; lg < 2; lg++) {\n    let sg = select(-1.0, 1.0, lg == 1);\n    // arms swing against the legs, lagging behind them in the thick air, and bend as they come forward\n    let ap = hp.ph + select(0.0, 3.14159, lg == 1) - hp.lag;\n    let sh = vec3f(0.175 * sg * b, 1.385, 0.0);\n    var hand = sh + vec3f(0.045 * sg + 0.05 * hp.lag, -0.52 + 0.1 * max(0.0, -sin(ap)) * hp.arm / 0.22, -hp.arm * sin(ap) + 0.05);\n    hand = mix(hand, vec3f(0.74 * sg, 1.34 + 0.06 * sin(hp.ph * 1.7), -0.06), hp.armOut);\n    if (lg == 1) { hand = mix(hand, vec3f(0.04, 2.2, 0.2), hp.reach); }\n    let elbow = ik2(sh, hand, 0.29, 0.27, normalize(vec3f(0.25 * sg, -0.2, -1.0)));\n    d = min(d, pp(smin(sdRC(ub, sh, elbow, 0.052 * b, 0.042 * b), sdRC(ub, elbow, hand, 0.04 * b, 0.031 * b), 0.02), 1));\n    d = min(d, pp(sdEll(ub - hand - vec3f(0.0, -0.045, 0.0), vec3f(0.032, 0.055, 0.026) * b), 2));\n    d = min(d, pp(length(ub - sh) - 0.062 * b, 1));\n  }\n  return d;\n}\n// the head frame of a leaned body (for helmets and packs worn on it)\nfn pedUpper(q: vec3f, lean: f32) -> vec3f {\n  let yz = rot2(vec2f(q.y - 0.93, q.z), -lean);\n  return vec3f(q.x, yz.x + 0.93, yz.y);\n}\n// and back: a point on the leaned body, in the figure's frame\nfn pedUnlean(v: vec3f, lean: f32) -> vec3f {\n  let yz = rot2(vec2f(v.y - 0.93, v.z), lean);\n  return vec3f(v.x, yz.x + 0.93, yz.y);\n}\n\n// One figure in its own frame: x across the ring, y up from the pavement, z the way it is walking.\nfn pedFigure(q: vec3f, kind: i32, ph: f32, key: i32) -> f32 {\n  var dd = 1e5;\n  let s = sin(ph);\n  let co = cos(ph);\n  if (kind == 0) {\n    // an exoskeleton carrying its rider: long mechanical legs with pistons and two-toed feet, a hip frame, side\n    // struts up to a helmet ring, a power pack; the rider sits in it from the waist up\n    let sw = s * 0.3;\n    for (var lg = 0; lg < 2; lg++) {\n      let sx = select(-0.15, 0.15, lg == 1);\n      let pg = select(sw, -sw, lg == 1);\n      let hip = vec3f(sx, 1.08, 0.0);\n      let gf = gaitFoot(ph + select(3.14159, 0.0, lg == 1), gaitS(0), gaitSf(0), 0.1);\n      let foot = vec3f(sx, 0.07 + gf.y, gf.x);\n      let knee = ik2(hip, foot, 0.52, 0.56, vec3f(0.0, 0.0, 1.0));\n      dd = min(dd, pp(sdRC(q, hip, knee, 0.07, 0.05), 10));\n      dd = min(dd, pp(sdRC(q, knee, foot, 0.05, 0.035), 10));\n      dd = min(dd, pp(sdSeg(q, mix(hip, knee, 0.2) + vec3f(0.0, 0.0, -0.07), mix(knee, foot, 0.35) + vec3f(0.0, 0.0, -0.06)) - 0.02, 4));\n      dd = min(dd, pp(length(q - knee) - 0.075, 6));\n      for (var t = 0; t < 2; t++) {\n        let tx = select(-0.035, 0.035, t == 1);\n        dd = min(dd, pp(sdRC(q, foot, foot + vec3f(tx, -0.05, 0.17), 0.035, 0.022), 10));\n      }\n    }\n    dd = min(dd, pp(sdBox(q - vec3f(0.0, 1.08, 0.0), vec3f(0.21, 0.045, 0.11)) - 0.025, 10));\n    dd = min(dd, pp(min(sdRC(q, vec3f(-0.23, 1.1, -0.1), vec3f(-0.21, 1.74, -0.1), 0.03, 0.022), sdRC(q, vec3f(0.23, 1.1, -0.1), vec3f(0.21, 1.74, -0.1), 0.03, 0.022)), 10));\n    dd = min(dd, pp(sdBox(q - vec3f(0.0, 1.42, -0.23), vec3f(0.15, 0.2, 0.07)) - 0.03, 4));\n    dd = min(dd, pp(length(vec2f(length(q.xz) - 0.2, q.y - 1.9)) - 0.02, 6));\n    // the rider, waist up, riding the machine's steps a moment late (loosely strapped, in thick air)\n    let r = q - vec3f(0.0, 0.18 + 0.025 * sin(ph * 2.0 - 0.9), 0.0);\n    dd = min(dd, pp(smin(sdRC(r, vec3f(0.0, 1.0, 0.0), vec3f(0.0, 1.2, 0.01), 0.12, 0.13), sdEll(r - vec3f(0.0, 1.3, 0.015), vec3f(0.17, 0.14, 0.11)), 0.06), 1));\n    dd = min(dd, pp(sdRC(r, vec3f(0.0, 1.4, 0.0), vec3f(0.0, 1.52, 0.012), 0.05, 0.042), 0));\n    dd = min(dd, pp(sdEll(r - vec3f(0.0, 1.62, 0.01), vec3f(0.085, 0.105, 0.095)), 0));\n    dd = min(dd, pp(sdEll(r - vec3f(0.0, 1.66, -0.01), vec3f(0.092, 0.08, 0.1)), 2));\n    for (var lg = 0; lg < 2; lg++) {\n      let sg = select(-1.0, 1.0, lg == 1);\n      let sh = vec3f(0.17 * sg, 1.385, 0.0);\n      let hand = vec3f(0.2 * sg, 1.0, 0.18);\n      let el = ik2(sh, hand, 0.29, 0.27, vec3f(0.3 * sg, -0.2, -1.0));\n      dd = min(dd, pp(smin(sdRC(r, sh, el, 0.05, 0.04), sdRC(r, el, hand, 0.038, 0.03), 0.02), 1));\n    }\n    if (hsh(key, key * 7 + 3, 96) < 0.18) {\n      dd = min(dd, pp(sdSeg(q, vec3f(0.0, 1.6, -0.22), vec3f(0.0, 2.25, -0.22)) - 0.018, 4));\n      dd = min(dd, pp(max(length(q.xz - vec2f(0.0, -0.22)) - 0.6, abs(q.y - 2.26 + 0.25 * length(q.xz - vec2f(0.0, -0.22))) - 0.02), 5));\n    }\n  } else if (kind == 1) {\n    // an android in the old style, a head taller than the people around it: polished shell cinched at the waist,\n    // a keel down the chest, lit rings at neck and waist, a masked face with a lit visor slit and a crest. It is\n    // over-built for the gravity, so it shuffles in short, exact steps and turns its head in small jerks.\n    let q1r = rot2(vec2f(q.x, q.y - 0.95), 0.025 * sin(ph));\n    let q1 = vec3f(q1r.x, q1r.y + 0.95, q.z) / 1.12;\n    for (var lg = 0; lg < 2; lg++) {\n      let sg = select(-1.0, 1.0, lg == 1);\n      let lp = ph + select(3.14159, 0.0, lg == 1);\n      let gf = gaitFoot(lp, gaitS(1), gaitSf(1), 0.035);\n      let foot = vec3f(0.1 * sg, 0.08 + gf.y, gf.x);\n      let hip = vec3f(0.1 * sg, 0.92, 0.0);\n      let knee = ik2(hip, foot, 0.43, 0.43, vec3f(0.0, 0.0, 1.0));\n      dd = min(dd, pp(sdRC(q1, hip, knee, 0.085, 0.058), 7));\n      dd = min(dd, pp(length(q1 - knee) - 0.06, 8));\n      dd = min(dd, pp(sdRC(q1, knee, foot, 0.06, 0.038), 7));\n      dd = min(dd, pp(sdBox(q1 - foot - vec3f(0.0, -0.05, 0.05), vec3f(0.045, 0.02, 0.095)) - 0.02, 7));\n      let sh = vec3f(0.2 * sg, 1.38, 0.0);\n      let hand = vec3f(0.16 * sg, 1.05 + 0.005 * sin(u.time * 23.0 + f32(key)), 0.2);\n      let el = ik2(sh, hand, 0.27, 0.26, vec3f(0.2 * sg, 0.0, -1.0));\n      dd = min(dd, pp(length(q1 - sh) - 0.078, 7));\n      dd = min(dd, pp(sdRC(q1, sh, el, 0.048, 0.04), 7));\n      dd = min(dd, pp(sdRC(q1, el, hand, 0.038, 0.03), 7));\n      dd = min(dd, pp(sdEll(q1 - hand - vec3f(0.0, -0.03, 0.03), vec3f(0.03, 0.05, 0.04)), 7));\n    }\n    let hips = sdEll(q1 - vec3f(0.0, 0.95, 0.0), vec3f(0.19, 0.12, 0.13));\n    let waist = sdRC(q1, vec3f(0.0, 1.02, 0.0), vec3f(0.0, 1.16, 0.0), 0.1, 0.09);\n    let chest = sdEll(q1 - vec3f(0.0, 1.3, 0.01), vec3f(0.195, 0.165, 0.125));\n    dd = min(dd, pp(smin(smin(hips, waist, 0.05), chest, 0.05), 7));\n    dd = min(dd, pp(sdBox(q1 - vec3f(0.0, 1.28, 0.125), vec3f(0.01, 0.12, 0.025)) - 0.008, 8));\n    dd = min(dd, pp(length(vec2f(length(q1.xz * vec2f(1.0, 1.25)) - 0.11, q1.y - 1.1)) - 0.014, 8));\n    dd = min(dd, pp(sdRC(q1, vec3f(0.0, 1.44, 0.0), vec3f(0.0, 1.57, 0.0), 0.045, 0.04), 7));\n    dd = min(dd, pp(length(vec2f(length(q1.xz) - 0.052, q1.y - 1.5)) - 0.012, 8));\n    let yaw = 0.35 * floor(sin(u.time * 0.31 + f32(key)) * 2.5 + 0.5);\n    let hq = rotY(q1 - vec3f(0.0, 1.68, 0.0), yaw);\n    let skull = smin(sdEll(hq, vec3f(0.095, 0.125, 0.105)), sdEll(hq - vec3f(0.0, -0.06, 0.03), vec3f(0.065, 0.07, 0.085)), 0.04);\n    dd = min(dd, pp(skull, 7));\n    dd = min(dd, pp(max(sdEll(hq - vec3f(0.0, 0.0, 0.004), vec3f(0.097, 0.127, 0.107)), abs(hq.y - 0.012) - 0.012), 8));\n    dd = min(dd, pp(sdBox(hq - vec3f(0.0, 0.1, -0.02), vec3f(0.008, 0.05, 0.1)) - 0.01, 7));\n    if (hsh(key, key * 5 + 1, 99) < 0.5) {\n      dd = min(dd, pp(length(vec2f(length(q1.xy - vec2f(0.0, 1.68)) - 0.26, q1.z + 0.14)) - 0.012, 8));\n    }\n    dd *= 1.12;\n  } else if (kind == 2) {\n    // a loper: a pressure suit, a bubble helmet, a life-support pack and weighted boots, bounding along with a hang\n    // in every stride; the well-off bring a drone\n    // the body rises between steps (both feet off the ground: the low-gravity lope); the feet stay planted\n    // a crouch at mid-stance (knees take the landing), a float between steps\n    let h = gaitBob(ph, gaitSf(2), 0.12) - 0.05;\n    let ql = q - vec3f(0.0, h, 0.0);\n    var hp: HP;\n    // the upper body sits on the hips like a mass on a spring: each landing (two a cycle) nods it forward, and it\n    // swings back a quarter-period later (a damped response to the footfall, not a sway on the clock)\n    let lean = 0.1 + 0.04 * sin(2.0 * ph - 1.2);\n    hp.ph = ph; hp.stride = gaitS(2); hp.fl = 0.12; hp.arm = 0.22; hp.bulk = 1.3; hp.lean = lean; hp.spread = 0.0; hp.trail = 0.0; hp.armOut = 0.15; hp.reach = 0.0;\n    hp.sf = gaitSf(2); hp.bob = h; hp.roll = 0.05; hp.lag = 0.6;\n    dd = min(dd, pedHuman(ql, hp));\n    let ub = pedUpper(ql, lean);\n    dd = min(dd, pp(length(ub - vec3f(0.0, 1.64, 0.02)) - 0.165, 3));\n    dd = min(dd, pp(length(vec2f(length(ub.xz - vec2f(0.0, 0.0)) - 0.13, ub.y - 1.49)) - 0.035, 4));\n    // the life-support pack hangs from its top strap and swings behind the bob, later still\n    let pv = vec3f(0.0, 1.44, -0.16);\n    let pr = rot2((ub - pv).yz, 0.16 * sin(2.0 * ph - 1.9));\n    let pk = vec3f(ub.x, pr.x, pr.y) + pv;\n    dd = min(dd, pp(sdBox(pk - vec3f(0.0, 1.27, -0.2), vec3f(0.13, 0.17, 0.06)) - 0.04, 4));\n    dd = min(dd, pp(sdSeg(ub, vec3f(0.08, 1.4, -0.19), vec3f(0.1, 1.5, -0.07)) - 0.018, 2));\n    dd = min(dd, pp(sdBox(ub - vec3f(0.0, 1.3, 0.14), vec3f(0.05, 0.02, 0.01)), 6));\n    for (var lg = 0; lg < 2; lg++) {\n      let foot = pedFoot(hp, lg);\n      dd = min(dd, pp(sdBox(ql - foot - vec3f(0.0, -0.075, 0.07), vec3f(0.065, 0.02, 0.13)) - 0.012, 4));\n    }\n    if (hsh(key, key * 3 + 2, 99) < 0.3) {\n      let dq = q - vec3f(0.55, 2.05 + 0.07 * sin(u.time * 2.1 + f32(key)), 0.15);\n      dd = min(dd, pp(sdEll(dq, vec3f(0.1, 0.055, 0.1)), 7));\n      dd = min(dd, pp(length(vec2f(length(dq.xz) - 0.14, dq.y - 0.04)) - 0.011, 8));\n    }\n  } else if (kind == 3) {\n    // a cape glider: thin enough, in air this thick, to hang on a cape between long, low hops; pitched forward,\n    // arms out, legs trailing, a sleek helmet\n    // a real hop: a short touchdown (knees bent), then a long arc that rises fast and sinks slowly on the cape, the\n    // drag of the thick air stretching the fall; legs trail and arms spread only in the air\n    let hu = fract(ph / 12.566371);\n    var lift = -0.06 * sin(3.14159 * hu / 0.18);\n    if (hu >= 0.18) { let w = pow((hu - 0.18) / 0.82, 0.65); lift = 0.9 * 4.0 * w * (1.0 - w); }\n    let fly = smoothstep(0.0, 0.2, lift);\n    let ql = q - vec3f(0.0, lift, 0.0);\n    let lean = 0.2 + 0.38 * fly;\n    var hp: HP;\n    hp.ph = ph; hp.stride = 0.08; hp.fl = 0.0; hp.arm = 0.0; hp.bulk = 0.85; hp.lean = lean; hp.spread = 0.0; hp.trail = 0.32 * fly; hp.armOut = 0.35 + 0.65 * fly; hp.reach = 0.0;\n    dd = min(dd, pedHuman(ql, hp));\n    let ub = pedUpper(ql, lean);\n    dd = min(dd, pp(sdEll(ub - vec3f(0.0, 1.63, -0.02), vec3f(0.1, 0.115, 0.14)), 1));\n    dd = min(dd, pp(sdEll(ub - vec3f(0.0, 1.62, 0.045), vec3f(0.085, 0.06, 0.07)), 3));\n    // the cape, as cloth in thick air: hung from the shoulders, it drops nearly straight down at touchdown and\n    // streams out behind in the hop, at an angle set by the speed through the air; it bellies away from the back,\n    // ripples run down it toward the hem, and it spreads to the wrists as the arms open\n    let th = mix(0.12, 1.15, fly) + 0.06 * sin(ph * 1.7);\n    let T = pedUnlean(vec3f(0.0, 1.36, -0.13), lean);\n    let cd = vec3f(0.0, -cos(th), -sin(th));\n    let cn = vec3f(0.0, -sin(th), cos(th));\n    let rel = ql - T;\n    let cs = dot(rel, cd);\n    let cL = 1.0 + 0.07 * abs(sin(rel.x * 9.0));\n    let cu = clamp(cs / cL, 0.0, 1.0);\n    let belly = 0.09 * sin(3.14159 * cu) * (0.5 + fly) + 0.035 * sin(cs * 7.0 - u.time * 6.0 + rel.x * 3.0) * (0.25 + fly) * cu;\n    let cspan = 0.22 + (0.2 + 0.32 * fly) * cu;\n    let cape = max(max(abs(dot(rel, cn) + belly) - 0.012, abs(rel.x) - cspan), max(-cs, cs - cL));\n    dd = min(dd, pp(cape * 0.8, 5));\n  } else {\n    // a skater towed along by a tether from the cable overhead, leaning into it, pushing off side to side\n    var hp: HP;\n    hp.ph = ph; hp.stride = 0.1; hp.fl = 0.05; hp.arm = 0.3; hp.bulk = 1.15; hp.lean = 0.3; hp.spread = 0.16; hp.trail = 0.0; hp.armOut = 0.0; hp.reach = 1.0;\n    hp.roll = 0.1; hp.lag = 0.3;\n    dd = min(dd, pedHuman(q, hp));\n    let ub = pedUpper(q, 0.3);\n    dd = min(dd, pp(sdEll(ub - vec3f(0.0, 1.64, 0.0), vec3f(0.12, 0.12, 0.13)), 1));\n    dd = min(dd, pp(sdEll(ub - vec3f(0.0, 1.62, 0.06), vec3f(0.1, 0.055, 0.08)), 3));\n    for (var lg = 0; lg < 2; lg++) {\n      let sg = select(-1.0, 1.0, lg == 1);\n      let lp = ph + select(3.14159, 0.0, lg == 1);\n      let foot = vec3f(0.1 * sg + 0.16 * sg * max(0.0, sin(lp)), 0.09 + 0.05 * max(0.0, cos(lp)), 0.1 * sin(lp));\n      let wq = q - foot - vec3f(0.0, -0.1, 0.065);\n      dd = min(dd, pp(max(length(vec2f(fract(wq.z / 0.075 + 0.5) - 0.5, wq.y / 0.075)) * 0.075 - 0.024, max(abs(wq.x) - 0.014, abs(wq.z) - 0.12)), 11));\n    }\n    // the handle, the tether and a pulley on the cable\n    let hw = ub - vec3f(0.04, 2.2, 0.2);\n    dd = min(dd, pp(sdBox(hw - vec3f(0.0, 0.03, 0.0), vec3f(0.09, 0.012, 0.012)) - 0.006, 9));\n    let top = vec3f(0.0, 4.36, 0.22);\n    dd = min(dd, pp(sdSeg(q, pedUnlean(vec3f(0.04, 2.23, 0.2), 0.3), top) - 0.008, 9));\n    dd = min(dd, pp(length(vec2f(length(vec2f(q.y - top.y, q.z - top.z)) - 0.06, q.x)) - 0.014, 9));\n  }\n  return dd;\n}\n\nfn pedQ(p: vec3f) -> vec4f {\n  let c = vec2i(floor(p.xz / CS));\n  let lq = p.xz - (vec2f(c) + 0.5) * CS;\n  let m = max(abs(lq.x), abs(lq.y));\n  // blocks without pedestrians report the distance to the block's edge, so distant rays never register a false hit\n  let dens = pedDensity(c);\n  if (dens <= 0.0) { return vec4f(max(CS * 0.5 - m, 0.0) + 2.5, 0.0, 0.0, -1.0); }\n  var best = vec4f(max(abs(m - 10.2) - 0.95, 0.0) + 0.3, 0.0, 0.0, -1.0);\n  if (abs(m - 10.2) > 1.15 || p.y > 4.6) { return best; }\n  for (var ln = 0; ln < 2; ln++) {\n    let R = select(9.95, 10.45, ln == 1);\n    let dir = select(1.0, -1.0, ln == 1);\n    var sP = 0.0;\n    if (abs(lq.x) >= abs(lq.y)) { sP = select(6.0 * R + (R - lq.y), 2.0 * R + (lq.y + R), lq.x > 0.0); }\n    else { sP = select(lq.x + R, 4.0 * R + (R - lq.x), lq.y > 0.0); }\n    let per = 8.0 * R;\n    let n = floor(per / 4.4);\n    let spacing = per / n;\n    let pace = pedPace(c, ln);\n    // the drift and the sway below scale with the pace, so no walker ever slides backwards (at most 0.77 of the pace)\n    let sp = sP - dir * (u.time * pace + 3.0 * pace * (vnoise(vec2f(u.time * 0.07, f32(c.x * 13 + c.y * 7 + ln)), 181) - 0.5));\n    let k = floor(sp / spacing);\n    let ki = i32(((k % n) + n) % n);\n    let key = ki * 2 + ln;\n    let ds = sp - (k + 0.5) * spacing;\n    // distance to the edge of this walker's slot (never negative); only the figure itself sways around its spot\n    var d = spacing * 0.5 - abs(ds) + 0.2;\n    // the cable the skaters hook onto, over this ring of the pavement\n    if (pedPulley(c, ln)) { d = min(d, length(vec2f(m - R, p.y - 4.4)) - 0.015); }\n    if (hsh(c.x * 31 + key, c.y, 95) < dens) {\n      let kind = pedKind(c, ln, key);\n      // the walker's own frame faces the way it moves: +z along the ring for one lane, -z for the other\n      let sw = 0.3 + 0.4 * hsh(key, c.x + c.y * 7, 182);\n      let sway = select(min(0.8, 0.45 * pace / sw) * sin(u.time * sw + f32(key)), 0.0, kind == 4);\n      var q = vec3f(m - R, p.y, dir * (ds - sway));\n      // the selected person (pick.js, ev.sel) throbs bigger: scaled up from the feet, in and out once a second\n      let thr = select(1.0, 1.12 + 0.12 * sin(gSelP.w * 6.2831853), gSelP.z > -0.5 && all(c == vec2i(gSelP.xy)) && key == i32(gSelP.z));\n      q /= thr;\n      // a box round the figure: only rays that reach it pay for the body\n      let hy = select(1.4, 2.3, kind == 4);\n      let bnd = length(max(abs(q - vec3f(0.0, hy, 0.0)) - vec3f(0.95, hy + 0.1, 1.0), vec3f(0.0)));\n      var dd = bnd + 0.05;\n      if (bnd < 0.25) {\n        // distance walked so far: the ring's drift plus this walker's own sway, in its walking direction\n        let dist = u.time * pace + 3.0 * pace * (vnoise(vec2f(u.time * 0.07, f32(c.x * 13 + c.y * 7 + ln)), 181) - 0.5) + dir * sway;\n        var ph = pedPhase(kind, pace, key);\n        if (kind <= 2) { ph = pedGait(kind, dist, key); }\n        dd = pedFigure(q, kind, ph, key);\n      }\n      dd *= thr;\n      d = min(d, dd * 0.9);\n      if (d < best.x) { best = vec4f(d, ds, q.x, f32(key + 1)); }\n    }\n    best.x = min(best.x, d);\n  }\n  return best;\n}\n\nfn airQ(p: vec3f) -> vec4f {\n  var best = vec4f(1e5, 0.0, 0.0, 0.0);\n  for (var ax = 0; ax < 2; ax++) {\n    let dy = p.y - (AIR_Y - 2.0 + 4.0 * f32(ax));\n    let along = select(p.x, p.z, ax == 0);\n    let across = select(p.z, p.x, ax == 0);\n    let sp3 = CS * 3.0;\n    let li = round(across / sp3);\n    let off = across - li * sp3;\n    let lid = i32(li) * 2 + ax;\n    let isOn = hsh(lid, 0, 80) < 0.55;\n    var d = max(select(sp3 - abs(off) - 3.0, abs(off) - 2.8, isOn), max(-dy, dy - 6.0) - 1.5);\n    if (isOn && abs(off) < 6.0 && dy > -3.0 && dy < 9.0) {\n      let dir = select(-1.0, 1.0, hsh(lid, 0, 81) < 0.5);\n      let sp = along * dir - u.time * 22.0 + hsh(lid, 0, 82) * 300.0;\n      let slot = floor(sp / 90.0);\n      let key = i32(slot);\n      d = min(sp - slot * 90.0, (slot + 1.0) * 90.0 - sp) + 30.0;\n      if (hsh(lid, key, 83) < 0.6) {\n        let la = sp - (slot + 0.5) * 90.0;\n        let hy = AIR_Y - 2.0 + 4.0 * f32(ax);\n        let ctr = select(vec3f(along - la * dir, hy, li * sp3), vec3f(li * sp3, hy, along - la * dir), ax == 0);\n        let dc = ctr - u.camPos;\n        let lift = 6.0 * exp(-dot(dc, dc) / 400.0);\n        let q = vec3f(off, dy - lift - 0.25 * sin(u.time * 0.9 + f32(key)), la);\n        let body = (length(q / vec3f(0.9, 0.5, 2.4)) - 1.0) * 0.5;\n        let wing = sdBox(q - vec3f(0.0, 0.1, 0.4), vec3f(2.2, 0.05, 0.35));\n        let dd = min(body, wing);\n        if (dd < d) {\n          d = dd;\n          best = vec4f(d, la, off, f32(key + lid * 17));\n        }\n      }\n    }\n    if (d < best.x) { best.x = d; }\n  }\n  return best;\n}\n\n// Delivery drones: x-bound lanes at 44 m and z-bound lanes at 48 m, so they never cross at one height.\nfn droneQ(p: vec3f) -> vec4f {\n  var best = vec4f(1e5, 0.0, 0.0, 0.0);\n  // delivery drones serve the city only\n  if (cityDist(p.xz) > cityR(p.xz) + 600.0) { best.x = 40.0; return best; }\n  for (var ax = 0; ax < 2; ax++) {\n    let dy = p.y - (DRONE_Y + 4.0 * f32(ax));\n    let along = select(p.x, p.z, ax == 0);\n    let across = select(p.z, p.x, ax == 0);\n    let sp2 = CS * 2.0;\n    let li = round(across / sp2);\n    let off = across - li * sp2;\n    let lid = i32(li) * 2 + ax;\n    let isOn = hsh(lid, 3, 85) < 0.6;\n    var d = max(select(sp2 - abs(off) - 1.2, abs(off) - 1.0, isOn), max(-dy, dy - 3.0) - 0.8);\n    if (isOn && abs(off) < 3.0 && dy > -2.0 && dy < 5.0) {\n      let dir = select(-1.0, 1.0, hsh(lid, 3, 86) < 0.5);\n      let sp = along * dir - u.time * 13.0 + hsh(lid, 3, 87) * 200.0;\n      let slot = floor(sp / 34.0);\n      let key = i32(slot);\n      d = min(sp - slot * 34.0, (slot + 1.0) * 34.0 - sp) + 12.0;\n      if (hsh(lid, key, 88) < 0.55) {\n        let la = sp - (slot + 0.5) * 34.0;\n        let hy = DRONE_Y + 4.0 * f32(ax);\n        let ctr = select(vec3f(along - la * dir, hy, li * sp2), vec3f(li * sp2, hy, along - la * dir), ax == 0);\n        let dc = ctr - u.camPos;\n        let lift = 3.0 * exp(-dot(dc, dc) / 90.0);\n        let q = vec3f(off, dy - lift - 0.15 * sin(u.time * 2.0 + f32(key)), la);\n        let body = sdBox(q, vec3f(0.3, 0.1, 0.3)) - 0.04;\n        let qa = vec3f(abs(q.x) - 0.42, q.y - 0.08, abs(q.z) - 0.42);\n        let rotor = max(length(qa.xz) - 0.26, abs(qa.y) - 0.015);\n        let parcel = sdBox(q - vec3f(0.0, -0.3, 0.0), vec3f(0.18, 0.15, 0.18));\n        let dd = min(min(body, rotor), parcel);\n        if (dd < d) {\n          d = dd;\n          best = vec4f(d, la, off, f32(key + lid * 13));\n        }\n      }\n    }\n    if (d < best.x) { best.x = d; }\n  }\n  return best;\n}\n\n// Aerial police chases: a fugitive and a police spinner racing along street corridors at 64 m and 69 m,\n// on lines every 208 m (clear of the giants, which stand midway between them).\nfn chaseQ(p: vec3f) -> vec4f {\n  var best = vec4f(1e5, 0.0, 0.0, 0.0);\n  for (var ax = 0; ax < 2; ax++) {\n    let hy = CHASE_Y + 5.0 * f32(ax);\n    let dy = p.y - hy;\n    let along = select(p.x, p.z, ax == 0);\n    let across = select(p.z, p.x, ax == 0);\n    let li = round(across / 208.0);\n    let off = across - li * 208.0;\n    let lid = i32(li) * 2 + ax;\n    let isOn = hsh(lid, 5, 101) < 0.5;\n    var d = max(select(208.0 - abs(off) - 4.0, abs(off) - 3.6, isOn), max(-dy, dy - 7.0) - 3.0);\n    if (isOn && abs(off) < 8.0 && dy > -5.0 && dy < 11.0) {\n      let dir = select(-1.0, 1.0, hsh(lid, 5, 102) < 0.5);\n      let sp = along * dir - u.time * 40.0 + hsh(lid, 5, 103) * 2600.0;\n      let slot = floor(sp / 2600.0);\n      let key = i32(slot);\n      d = min(sp - slot * 2600.0, (slot + 1.0) * 2600.0 - sp) + 1280.0;\n      if (hsh(lid, key, 104) < 0.8) {\n        let la = sp - (slot + 0.5) * 2600.0;\n        if (abs(la) >= 16.0) { d = min(d, abs(la) - 14.0); }\n        else {\n          for (var k2 = 0; k2 < 2; k2++) {\n            let lc = select(-8.0, 8.0, k2 == 0);\n            let wa = along - (la - lc) * dir;\n            let lat = 1.8 * sin(wa * 0.03 + f32(lid));\n            let vy = 1.2 * sin(wa * 0.017 + f32(lid) * 2.0);\n            let ctr = select(vec3f(wa, hy + vy, li * 208.0 + lat), vec3f(li * 208.0 + lat, hy + vy, wa), ax == 0);\n            let dc = ctr - u.camPos;\n            let lift = 6.0 * exp(-dot(dc, dc) / 300.0);\n            let q = vec3f(off - lat, dy - vy - lift, la - lc);\n            let body = (length(q / vec3f(0.95, 0.45, 2.3)) - 1.0) * 0.45;\n            let fin = sdBox(q - vec3f(0.0, 0.25, -1.6), vec3f(1.4, 0.05, 0.35));\n            let dd = min(body, fin);\n            if (dd < d) { d = dd; best = vec4f(dd, la - lc, off - lat, f32(k2)); }\n          }\n        }\n      }\n    }\n    best.x = min(best.x, d);\n  }\n  return best;\n}\n\n// ---------- set pieces ----------\n// Car-park recess: wall position, outward sign, axis flag and face centre for the garage face.\nfn garageGeom(cell: Cell) -> vec4f {\n  let side = (i32(hsh(cell.seed, 1, 40) * 4.0) + 1) % 4;\n  let axisX = side < 2;\n  let sgn = select(-1.0, 1.0, (side & 1) == 0);\n  let wa = select(cell.w.y, cell.w.x, axisX);\n  let oa = select(cell.off.y, cell.off.x, axisX);\n  let ob = select(cell.off.x, cell.off.y, axisX);\n  return vec4f(oa + sgn * wa, sgn, select(0.0, 1.0, axisX), ob);\n}\n\n// A car lift in the recess: a car sits, sinks out of sight, the platform returns, another car rises.\nfn garageCar(q: vec3f, seed: i32) -> f32 {\n  let tt = u.time + f32(seed & 1023);\n  let cyc = floor(tt / 26.0);\n  let ph = tt - cyc * 26.0;\n  var sink = 0.0;\n  if (ph >= 6.0 && ph < 10.0) { sink = (ph - 6.0) / 4.0; }\n  else if (ph >= 10.0 && ph < 16.0) { return 1e5; }\n  else if (ph >= 16.0 && ph < 20.0) { sink = 1.0 - (ph - 16.0) / 4.0; }\n  sink = sink * sink * (3.0 - 2.0 * sink) * 2.4;\n  let kh = hsh(i32(cyc), seed + select(0, 1, ph >= 13.0), 78);\n  let kind = select(select(0, 2, kh < 0.3), 3, kh > 0.8);\n  return vehicleSDF(vec3f(q.x, q.y + sink, 2.8 - q.z), kind);\n}\n\nfn escGeom(cell: Cell) -> EscG {\n  var g: EscG;\n  g.ok = false;\n  let side = (i32(hsh(cell.seed, 1, 40) * 4.0) + 3) % 4;\n  let axisX = side < 2;\n  let sgn = select(-1.0, 1.0, (side & 1) == 0);\n  let wa = select(cell.w.y, cell.w.x, axisX);\n  let wb = select(cell.w.x, cell.w.y, axisX);\n  let oa = select(cell.off.y, cell.off.x, axisX);\n  let ob = select(cell.off.x, cell.off.y, axisX);\n  let wall = oa + sgn * wa;\n  if (abs(wall) > 7.45 || wb < 3.0) { return g; }\n  let ca = wall + sgn * 1.05;\n  let l0 = ob - (wb - 1.2);\n  let rise = min(10.0, (2.0 * wb - 2.4) / 1.5);\n  let l1 = l0 + rise * 1.5;\n  g.a = select(vec3f(l0, 0.3, ca), vec3f(ca, 0.3, l0), axisX);\n  g.b = select(vec3f(l1, 0.3 + rise, ca), vec3f(ca, 0.3 + rise, l1), axisX);\n  g.ok = true;\n  return g;\n}\n\nfn walkY(ax: i32, az: i32, axis: i32) -> f32 { return 14.0 + 20.0 * hsh(ax, az, 131 + axis); }\n\n// Skywalks cross the street between facing towers; each cell draws its own and its neighbours' halves.\nfn walkSDF(q: vec3f, c: vec2i, fl: i32) -> f32 {\n  var d = 1e5;\n  if ((fl & 2048) != 0) { d = min(d, sdBox(q - vec3f(13.0, walkY(c.x, c.y, 0), 0.0), vec3f(5.0, 1.6, 1.5)) - 0.1); }\n  if ((fl & 8192) != 0) { d = min(d, sdBox(q - vec3f(-13.0, walkY(c.x - 1, c.y, 0), 0.0), vec3f(5.0, 1.6, 1.5)) - 0.1); }\n  if ((fl & 4096) != 0) { d = min(d, sdBox(q - vec3f(0.0, walkY(c.x, c.y, 1), 13.0), vec3f(1.5, 1.6, 5.0)) - 0.1); }\n  if ((fl & 16384) != 0) { d = min(d, sdBox(q - vec3f(0.0, walkY(c.x, c.y - 1, 1), -13.0), vec3f(1.5, 1.6, 5.0)) - 0.1); }\n  return d;\n}\n\n// ---------- district set pieces and easter eggs ----------\nfn sdEll(q: vec3f, r: vec3f) -> f32 { return (length(q / r) - 1.0) * min(min(r.x, r.y), r.z); }\nfn sdCyl(q: vec3f, r: f32, y0: f32, y1: f32) -> f32 { return max(length(q.xz) - r, max(y0 - q.y, q.y - y1)); }\nfn sdCone(q: vec3f, r0: f32, y0: f32, y1: f32) -> f32 {\n  let t = clamp((q.y - y0) / (y1 - y0), 0.0, 1.0);\n  return max((length(q.xz) - r0 * (1.0 - t)) * 0.8, max(y0 - q.y, q.y - y1));\n}\nfn rotY(q: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); }\n\nfn industrialSDF(q: vec3f, cell: Cell) -> vec2f {\n  let v = cell.v;\n  let h = cell.h;\n  var d = 1e5;\n  var m = 36.0;\n  if (v < 0.22) {\n    // boiler house with twin banded smokestacks\n    d = sdBox(q - vec3f(0.0, 4.0, 0.0), vec3f(8.5, 4.0, 5.5));\n    for (var i = 0; i < 2; i++) {\n      let sq = q - vec3f(select(-4.0, 4.0, i == 1), 0.0, 0.0);\n      d = min(d, max(length(sq.xz) - mix(1.9, 1.25, clamp(q.y / h, 0.0, 1.0)), max(-q.y, q.y - h)) * 0.95);\n    }\n  } else if (v < 0.4) {\n    // refinery: flare stack, tanks, a pipe run and a burning flare\n    d = max(length(q.xz) - 0.9, max(-q.y, q.y - h));\n    d = min(d, sdCyl(q - vec3f(5.5, 0.0, 4.0), 2.6, 0.0, 9.0));\n    d = min(d, sdCyl(q - vec3f(-5.0, 0.0, -4.5), 3.0, 0.0, 12.0));\n    d = min(d, max(length(vec2f(q.y - 3.0, q.z + 4.5)) - 0.5, abs(q.x) - 8.0));\n    let fk = 0.85 + 0.15 * sin(u.time * 11.0 + q.y * 0.9);\n    let flame = sdEll(q - vec3f(sin(u.time * 3.0) * 0.3, h + 0.6 + 2.6 * fk, 0.0), vec3f(0.8, 3.0 * fk, 0.8));\n    if (flame < d) { d = flame; m = 37.0; }\n  } else if (v < 0.55) {\n    // cooling tower: a hyperboloid shell with steam rolling off the top\n    let k = (q.y - 0.72 * h) / (0.4 * h);\n    d = max(abs(length(q.xz) - 4.0 * sqrt(1.0 + k * k)) - 0.45, max(-q.y, q.y - h)) * 0.8;\n    let st = q - vec3f(0.0, h + 3.0 + sin(u.time * 0.5) * 0.5, 0.0);\n    let steam = sdEll(st, vec3f(5.5, 3.5, 5.5)) + 0.6 * sin(st.x * 0.9 + u.time) * sin(st.z * 0.8 - u.time * 0.7);\n    if (steam < d) { d = steam; m = 38.0; }\n  } else if (v < 0.75) {\n    // domed storage tanks\n    for (var i = 0; i < 3; i++) {\n      let a = f32(i) * 2.094 + 0.5;\n      let tq = q - vec3f(cos(a) * 5.0, 0.0, sin(a) * 5.0);\n      d = min(d, min(sdCyl(tq, 3.6, 0.0, h - 1.8), sdEll(tq - vec3f(0.0, h - 1.8, 0.0), vec3f(3.6, 1.8, 3.6))));\n    }\n  } else {\n    // factory shed with a sawtooth roof\n    d = max(sdBox(q - vec3f(0.0, h * 0.5 + 1.0, 0.0), vec3f(9.0, h * 0.5 + 1.0, 8.5)), q.y - (h + 2.2 * fract(q.x / 4.5))) * 0.85;\n  }\n  return vec2f(d, m);\n}\n\nfn spaceportSDF(q: vec3f, cell: Cell) -> vec2f {\n  let v = cell.v;\n  let h = cell.h;\n  var d = sdBox(q - vec3f(0.0, 0.25, 0.0), vec3f(9.4, 0.25, 9.4));\n  var m = 40.0;\n  if (v < 0.28) {\n    // rocket on its pad beside a service tower\n    let rq = q - vec3f(-1.5, 0.5, 0.0);\n    let bt = h * 0.8;\n    var rk = min(max(length(rq.xz) - 1.7, max(-rq.y, rq.y - bt)), sdCone(rq, 1.7, bt, h));\n    for (var i = 0; i < 2; i++) {\n      let bq = rq - vec3f(0.0, 0.0, select(-2.6, 2.6, i == 1));\n      rk = min(rk, min(sdCyl(bq, 0.85, 0.0, h * 0.42), sdCone(bq, 0.85, h * 0.42, h * 0.5)));\n    }\n    for (var i = 0; i < 4; i++) {\n      let fq = rotY(rq, f32(i) * 1.5708 + 0.7854);\n      rk = min(rk, sdBox(fq - vec3f(2.3, 2.2, 0.0), vec3f(0.9, 2.0, 0.1)));\n    }\n    if (rk < d) { d = rk; m = 39.0; }\n    let gq = q - vec3f(5.8, 0.0, 0.0);\n    let tower = max(sdBox(gq - vec3f(0.0, h * 0.45, 0.0), vec3f(1.6, h * 0.45, 1.6)), 1.25 - max(abs(gq.x), abs(gq.z)));\n    d = min(d, min(tower, sdBox(q - vec3f(2.9, h * 0.62, 0.0), vec3f(1.6, 0.3, 0.5))));\n  } else if (v < 0.43) {\n    // empty pad with a flame trench and two light masts (launches rise from here)\n    d = max(d, -sdBox(q - vec3f(0.0, 0.5, 0.0), vec3f(2.2, 0.6, 7.0)));\n    d = min(d, min(sdCyl(q - vec3f(7.5, 0.0, 7.5), 0.3, 0.0, 12.0), sdCyl(q - vec3f(-7.5, 0.0, -7.5), 0.3, 0.0, 12.0)));\n  } else if (v < 0.63) {\n    // landed freighter: slab hull, bridge block, cargo pods, engines and landing legs\n    let sq = q - vec3f(0.0, 9.5, 0.0);\n    var hull = sdBox(sq, vec3f(8.2, 3.0, 4.4)) - 0.6;\n    hull = min(hull, sdBox(sq - vec3f(5.4, 2.4, 0.0), vec3f(2.6, 2.2, 3.0)) - 0.4);\n    hull = min(hull, sdBox(sq - vec3f(-2.5, -2.6, 0.0), vec3f(4.6, 1.8, 5.4)) - 0.3);\n    for (var i = 0; i < 3; i++) {\n      let eq = sq - vec3f(-9.0, select(0.0, select(-1.6, 1.6, i == 2), i > 0), select(0.0, select(-2.4, 2.4, i == 2), i > 0));\n      hull = min(hull, max(length(eq.yz) - 1.2, abs(eq.x) - 1.2));\n    }\n    for (var i = 0; i < 4; i++) {\n      let lx = select(-5.5, 5.5, (i & 1) == 1);\n      let lz = select(-3.8, 3.8, (i & 2) == 2);\n      hull = min(hull, sdSeg(q, vec3f(lx, 7.0, lz), vec3f(lx * 1.15, 0.5, lz * 1.25)) - 0.35);\n    }\n    if (hull < d) { d = hull; m = 39.0; }\n  } else if (v < 0.78) {\n    // hangar vault\n    let arch = max(max(length(q.yz) - 8.4, abs(q.x) - 9.0), -q.y);\n    if (arch < d) { d = arch; m = 36.0; }\n  } else if (v < 0.9) {\n    // radar dish sweeping slowly\n    d = min(d, sdCyl(q, 1.2, 0.0, 11.0));\n    let dq = rotY(q - vec3f(0.0, 13.0, 0.0), u.time * 0.25);\n    let tq = vec3f(dq.x * 0.82 - dq.y * 0.57, dq.x * 0.57 + dq.y * 0.82, dq.z);\n    let dish = max(abs(length(tq - vec3f(0.0, 9.0, 0.0)) - 10.5) - 0.2, tq.y - 1.5);\n    d = min(d, max(dish, length(tq.xz) - 7.5));\n    m = 36.0;\n  } else {\n    // control tower\n    d = min(d, sdCyl(q, 2.2, 0.0, 31.0));\n    let cab = sdCyl(q, 4.4 - max(q.y - 33.0, 0.0) * 0.4, 30.0, 35.0);\n    if (cab < d) { d = cab; m = 39.0; }\n    d = min(d, sdCyl(q, 0.12, 35.0, 41.0));\n  }\n  return vec2f(d, m);\n}\n\nfn pyramidSDF(q: vec3f, h: f32) -> vec2f {\n  let d = max((max(abs(q.x), abs(q.z)) - 9.3 * (1.0 - q.y / h)) * 0.7, max(-q.y, q.y - h));\n  return vec2f(d, 41.0);\n}\n\nfn catSDF(q0: vec3f) -> f32 {\n  let q = q0 / 1.45;\n  var d = sdEll(q - vec3f(0.0, 0.42, 0.0), vec3f(0.3, 0.42, 0.24));\n  d = smin(d, length(q - vec3f(0.1, 0.92, 0.0)) - 0.2, 0.07);\n  let e = vec3f(q.x - 0.1, q.y, abs(q.z) - 0.1);\n  d = min(d, sdCone(e, 0.08, 1.02, 1.22));\n  d = min(d, sdSeg(q, vec3f(-0.24, 0.08, 0.0), vec3f(-0.3, 0.05, 0.38)) - 0.05);\n  return d * 1.45;\n}\n\n// small easter eggs in the wild land and the city; q is local, with the ground at y = 0\nfn eggSDF(egg: i32, q: vec3f, seed: i32) -> f32 {\n  switch egg {\n    case 1: {\n      var d = max(length(q.xz) - mix(2.6, 1.8, clamp(q.y / 22.0, 0.0, 1.0)), max(-q.y, q.y - 22.0)) * 0.95;\n      d = min(d, sdCyl(q, 2.5, 21.8, 22.2));\n      d = min(d, sdCyl(q, 1.6, 22.2, 24.8));\n      d = min(d, sdCone(q, 2.1, 24.8, 27.2));\n      return min(d, sdBox(q - vec3f(5.0, 2.0, 0.0), vec3f(2.5, 2.0, 3.0)));\n    }\n    case 2: {\n      var d = 1e5;\n      for (var i = 0; i < 3; i++) {\n        let mq = q - vec3f(f32(i - 1) * 4.0, 0.0, 0.0);\n        d = min(d, sdBox(mq - vec3f(0.0, 1.6, 0.0), vec3f(1.0, 1.6, 0.8)) - 0.2);\n        d = min(d, sdBox(mq - vec3f(0.0, 4.4, 0.1), vec3f(0.85, 1.4, 0.9)) - 0.2);\n        d = min(d, sdBox(mq - vec3f(0.0, 5.1, 0.95), vec3f(0.8, 0.2, 0.2)));\n        d = min(d, sdBox(mq - vec3f(0.0, 4.3, 1.0), vec3f(0.22, 0.65, 0.35)));\n      }\n      return d;\n    }\n    case 3: {\n      let ang = round(atan2(q.z, q.x) / 0.5236) * 0.5236;\n      let lq = rotY(q, ang) - vec3f(7.0, 0.0, 0.0);\n      var d = sdBox(lq - vec3f(0.0, 1.8, 0.0), vec3f(0.5, 1.8, 0.95));\n      let lin = rotY(q, ang + 0.2618) - vec3f(7.1, 3.85, 0.0);\n      return min(d, sdBox(lin, vec3f(0.45, 0.25, 2.1)));\n    }\n    case 4: {\n      var d = smin(length(q - vec3f(0.0, 1.2, 0.0)) - 1.3, length(q - vec3f(0.0, 3.0, 0.0)) - 0.9, 0.2);\n      d = smin(d, length(q - vec3f(0.0, 4.25, 0.0)) - 0.62, 0.15);\n      d = min(d, sdSeg(q, vec3f(0.5, 4.25, 0.0), vec3f(1.2, 4.2, 0.0)) - 0.08);\n      d = min(d, min(sdCyl(q, 0.42, 4.7, 5.35), sdCyl(q, 0.7, 4.7, 4.78)));\n      return min(d, sdSeg(q, vec3f(0.0, 3.2, 0.7), vec3f(0.3, 3.9, 1.6)) - 0.06);\n    }\n    case 5: {\n      // a Huygens-style lander, its parachute collapsed beside it\n      var d = sdEll(q - vec3f(0.0, 0.45, 0.0), vec3f(1.5, 0.45, 1.5));\n      d = min(d, sdCyl(q, 0.95, 0.5, 1.35));\n      d = min(d, sdCyl(q - vec3f(0.35, 0.0, 0.2), 0.1, 1.35, 2.0));\n      let cq = q - vec3f(6.0, 0.0, 2.0);\n      d = min(d, (max(abs(sdEll(cq, vec3f(4.2, 1.6, 3.6))) - 0.06, -cq.y) + 0.12 * sin(cq.x * 2.0) * sin(cq.z * 1.7)) * 0.8);\n      return min(d, sdSeg(q, vec3f(0.6, 1.1, 0.3), vec3f(3.0, 0.3, 1.4)) - 0.03);\n    }\n    case 6: {\n      let bob = sin(u.time * 0.8) * 0.5;\n      let sq = q - vec3f(0.0, 16.0 + bob, 0.0);\n      var d = min(sdEll(sq, vec3f(5.5, 1.1, 5.5)), max(length(sq - vec3f(0.0, 0.6, 0.0)) - 2.1, -sq.y));\n      let r = 1.9 + (15.0 - q.y) * 0.12;\n      d = min(d, max(abs(length(q.xz) - r) - 0.04, max(-q.y, q.y - 15.0)));\n      let cq = rotY(q - vec3f(0.0, 6.5 + 0.6 * sin(u.time * 0.7), 0.0), u.time * 0.6);\n      var cow = sdBox(cq, vec3f(0.95, 0.5, 0.42)) - 0.15;\n      cow = min(cow, sdBox(cq - vec3f(1.2, 0.35, 0.0), vec3f(0.35, 0.3, 0.28)));\n      for (var i = 0; i < 4; i++) { cow = min(cow, sdSeg(cq, vec3f(select(-0.7, 0.7, (i & 1) == 1), -0.4, select(-0.3, 0.3, (i & 2) == 2)), vec3f(select(-0.7, 0.7, (i & 1) == 1), -1.2, select(-0.3, 0.3, (i & 2) == 2))) - 0.1); }\n      return min(d, cow);\n    }\n    case 7: {\n      var d = sdSeg(q, vec3f(0.0), vec3f(0.0, 11.0, 0.0)) - 0.9;\n      d = min(d, sdEll(q - vec3f(0.0, 14.0, 0.0), vec3f(6.5, 4.5, 6.5)) + 0.3 * sin(q.x * 1.3) * sin(q.z * 1.1));\n      d = min(d, sdBox(q - vec3f(0.0, 8.0, 0.0), vec3f(3.2, 0.2, 3.2)));\n      d = min(d, sdBox(q - vec3f(0.6, 9.4, 0.6), vec3f(1.6, 1.2, 1.4)));\n      d = min(d, max(sdBox(q - vec3f(0.6, 11.2, 0.6), vec3f(2.0, 0.8, 1.8)), abs(q.x - 0.6) * 0.6 + (q.y - 11.9)));\n      return min(d, sdBox(q - vec3f(3.3, 4.0, 0.0), vec3f(0.06, 4.0, 0.4)));\n    }\n    case 8: {\n      var d = 1e5;\n      for (var i = 0; i < 3; i++) {\n        let cq = q - vec3f(f32(i - 1) * 4.5, 0.0, sin(f32(i) * 2.0));\n        d = min(d, sdEll(cq - vec3f(0.0, 1.9, 0.0), vec3f(1.3, 0.6, 0.5)));\n        d = min(d, sdEll(cq - vec3f(0.0, 2.5, 0.0), vec3f(0.6, 0.45, 0.4)));\n        d = min(d, sdSeg(cq, vec3f(1.1, 2.0, 0.0), vec3f(1.6, 2.8, 0.0)) - 0.22);\n        d = min(d, sdEll(cq - vec3f(1.85, 2.85, 0.0), vec3f(0.4, 0.2, 0.2)));\n        for (var j = 0; j < 4; j++) { let lx = select(-0.8, 0.8, (j & 1) == 1); let lz = select(-0.28, 0.28, (j & 2) == 2); d = min(d, sdSeg(cq, vec3f(lx, 1.6, lz), vec3f(lx, 0.0, lz)) - 0.12); }\n      }\n      return d;\n    }\n    case 9: {\n      var d = 1e5;\n      for (var i = 0; i < 5; i++) {\n        let a = f32(i) * 1.3 + f32(seed & 7);\n        let fq = rotY(q - vec3f(cos(a) * (2.0 + f32(i)), 0.0, sin(a) * (2.0 + f32(i))), a);\n        d = min(d, sdEll(fq - vec3f(0.0, 1.05, 0.0), vec3f(0.36, 0.24, 0.2)));\n        d = min(d, sdSeg(fq, vec3f(0.25, 1.1, 0.0), vec3f(0.4, 1.5, 0.0)) - 0.05);\n        d = min(d, sdSeg(fq, vec3f(0.4, 1.5, 0.0), vec3f(0.3, 1.8, 0.0)) - 0.05);\n        d = min(d, sdEll(fq - vec3f(0.42, 1.85, 0.0), vec3f(0.12, 0.08, 0.07)));\n        d = min(d, sdSeg(fq, vec3f(0.0, 0.9, 0.0), vec3f(0.0, 0.0, 0.0)) - 0.025);\n      }\n      return d;\n    }\n    case 10: {\n      var d = 1e5;\n      for (var i = 0; i < 3; i++) { d = min(d, sdEll(q - vec3f(f32(i) * 2.6 - 3.0, 0.0, 0.0), vec3f(1.1, 0.75, 0.55))); }\n      d = min(d, sdSeg(q, vec3f(3.0, 0.0, 0.0), vec3f(4.1, 2.6, 0.0)) - 0.35);\n      return min(d, sdEll(q - vec3f(4.5, 2.7, 0.0), vec3f(0.6, 0.35, 0.33)));\n    }\n    case 11: {\n      let ph = fract(u.time / 26.0 + f32(seed & 63) * 0.0157);\n      let rise = sstepJ(0.2, 0.3, ph) * (1.0 - sstepJ(0.45, 0.55, ph));\n      var d = sdEll(q - vec3f(0.0, -1.2 + 1.1 * rise, 0.0), vec3f(6.5, 1.3, 2.2));\n      let tq = q - vec3f(-7.5, -2.0 + 5.0 * rise, 0.0);\n      return min(d, min(sdEll(tq, vec3f(0.8, 0.3, 2.8)), sdSeg(q, vec3f(-6.0, -1.0 + rise, 0.0), tq) - 0.45));\n    }\n    case 12: {\n      // one cell's share of the hillside letters DRIFT CITY (5 x 7 glyphs of 1.8 m pixels)\n      var txt = array<i32, 10>(3, 13, 7, 5, 15, -1, 2, 7, 15, 38);\n      let face = select(-1.0, 1.0, fract(f32(seed) * 0.0) > 2.0);\n      return 1e5 + face;\n    }\n    case 15: {\n      var d = sdCyl(q, 1.4, 0.0, 9.0);\n      let tq = vec3f(q.x * 0.7 - (q.y - 12.0) * 0.71, q.x * 0.71 + (q.y - 12.0) * 0.7, q.z);\n      d = min(d, max(max(abs(length(tq - vec3f(0.0, 10.0, 0.0)) - 11.0) - 0.25, tq.y - 1.8), length(tq.xz) - 8.2));\n      return min(d, sdSeg(tq, vec3f(0.0, -1.0, 0.0), vec3f(0.0, 4.5, 0.0)) - 0.12);\n    }\n    case 17: {\n      var d = sdBox(q - vec3f(0.0, 1.6, 0.0), vec3f(3.2, 1.6, 2.4));\n      d = min(d, max(sdBox(q - vec3f(0.0, 3.6, 0.0), vec3f(3.6, 1.4, 2.8)), abs(q.z) * 0.8 + (q.y - 4.6)));\n      d = min(d, sdBox(q - vec3f(-2.2, 4.6, 1.0), vec3f(0.35, 1.3, 0.35)));\n      let st = q - vec3f(-2.2, 6.8 + fract(u.time * 0.2) * 2.0, 1.0);\n      return min(d, sdEll(st, vec3f(0.7, 0.9, 0.7)) + 0.2 * sin(st.y * 3.0 + u.time));\n    }\n    case 18: {\n      let rq = q - vec3f(0.0, 0.6, 0.0);\n      let tq = vec3f(rq.x, rq.y * 0.94 - rq.z * 0.34, rq.y * 0.34 + rq.z * 0.94);\n      var d = max(sdEll(tq, vec3f(7.0, 2.4, 2.6)), -tq.y - 1.5);\n      d = max(d, -sdEll(tq - vec3f(0.0, 1.0, 0.0), vec3f(6.4, 2.0, 2.1)));\n      return min(d, sdSeg(tq, vec3f(0.5, 0.0, 0.0), vec3f(1.5, 6.5, 0.0)) - 0.18);\n    }\n    case 19: {\n      var d = sdEll(q - vec3f(0.0, 2.6, 0.0), vec3f(6.0, 2.6, 3.0));\n      d = smin(d, length(q - vec3f(5.5, 5.5, 0.0)) - 2.6, 0.8);\n      let e = vec3f(q.x - 5.5, q.y, abs(q.z) - 1.3);\n      d = min(d, sdCone(e, 0.9, 7.4, 9.4));\n      d = min(d, min(sdSeg(q, vec3f(4.0, 0.7, 1.4), vec3f(8.2, 0.7, 1.4)) - 0.7, sdSeg(q, vec3f(4.0, 0.7, -1.4), vec3f(8.2, 0.7, -1.4)) - 0.7));\n      return min(d, sdSeg(q, vec3f(-5.5, 0.6, 0.0), vec3f(-4.0, 0.6, 3.6)) - 0.5);\n    }\n    case 20: {\n      let d = max(abs(length(q) - 3.2) - 0.35, -q.y);\n      return min(max(d, -max(length(q.yz) - 1.0, abs(q.x - 3.4) - 1.2)), max(max(abs(length(q.yz) - 1.1) - 0.25, -q.y), abs(q.x - 3.6) - 1.0));\n    }\n    case 21: { return catSDF(q); }\n    case 22: {\n      var d = sdCyl(q, 0.25, 0.0, 3.5);\n      let tq = q - vec3f(0.0, 5.2, 0.0);\n      return min(d, length(vec2f(length(tq.xy) - 2.4, tq.z)) - 1.05);\n    }\n    case 23: {\n      let sq = q - vec3f(0.0, 1.6, 0.0);\n      var d = min(sdEll(sq, vec3f(4.2, 0.8, 4.2)), max(length(sq - vec3f(0.0, 0.5, 0.0)) - 1.7, -sq.y));\n      for (var i = 0; i < 3; i++) { let a = f32(i) * 2.094; d = min(d, sdSeg(q, vec3f(cos(a) * 2.4, 1.2, sin(a) * 2.4), vec3f(cos(a) * 3.2, 0.0, sin(a) * 3.2)) - 0.12); }\n      return d;\n    }\n    case 24: {\n      var d = sdEll(q - vec3f(0.0, 3.2, 0.0), vec3f(4.0, 2.2, 1.9));\n      d = smin(d, sdSeg(q, vec3f(3.0, 4.0, 0.0), vec3f(5.5, 8.5, 0.0)) - 0.7, 0.8);\n      d = smin(d, sdEll(q - vec3f(6.0, 8.8, 0.0), vec3f(1.1, 0.7, 0.7)), 0.4);\n      d = smin(d, sdSeg(q, vec3f(-3.0, 3.0, 0.0), vec3f(-7.5, 1.0, 1.5)) - 0.6 + 0.04 * (q.x + 3.0), 0.8);\n      for (var i = 0; i < 4; i++) { d = min(d, sdSeg(q, vec3f(select(-2.0, 2.0, (i & 1) == 1), 2.0, select(-1.0, 1.0, (i & 2) == 2)), vec3f(select(-2.0, 2.0, (i & 1) == 1), 0.0, select(-1.0, 1.0, (i & 2) == 2))) - 0.55); }\n      return d + 0.08 * sin(q.x * 5.0) * sin(q.y * 5.0) * sin(q.z * 5.0);\n    }\n    case 25: {\n      var d = sdBox(q - vec3f(0.0, 1.0, 0.0), vec3f(3.2, 1.0, 3.2));\n      for (var i = 0; i < 2; i++) { let sx = select(-1.0, 1.0, i == 1); d = min(d, sdBox(q - vec3f(0.0, 5.2, sx * 1.3), vec3f(0.9, 3.2, 0.7)) - 0.1); }\n      d = min(d, sdBox(q - vec3f(0.0, 11.0, 0.0), vec3f(1.5, 2.8, 2.3)) - 0.2);\n      d = min(d, sdBox(q - vec3f(0.0, 14.8, 0.0), vec3f(1.0, 1.0, 1.0)) - 0.15);\n      d = min(d, sdCyl(q - vec3f(0.0, 0.0, 0.0), 0.08, 15.8, 17.8));\n      for (var i = 0; i < 2; i++) { let sx = select(-1.0, 1.0, i == 1); d = min(d, sdSeg(q, vec3f(0.0, 13.0, sx * 2.8), vec3f(1.8, 9.5, sx * 3.2)) - 0.55); }\n      return d;\n    }\n    case 26: {\n      let a = u.time * 0.15 + f32(seed & 15);\n      let dq = rotY(q - vec3f(cos(a) * 4.0, 0.0, sin(a) * 4.0), -a);\n      let bob = 0.08 * sin(u.time * 1.3);\n      var d = sdEll(dq - vec3f(0.0, 0.5 + bob, 0.0), vec3f(1.5, 0.9, 1.1));\n      d = smin(d, length(dq - vec3f(0.0, 1.8 + bob, 0.95)) - 0.7, 0.3);\n      return min(d, sdEll(dq - vec3f(0.0, 1.7 + bob, 1.75), vec3f(0.35, 0.12, 0.35)));\n    }\n    default: { return 1e5; }\n  }\n}\n\n// hillside letters: the part of DRIFT CITY that falls in this block (k = block index along the sign)\nfn signSDF(q: vec3f, k: i32, facePos: bool) -> f32 {\n  var txt = array<i32, 10>(3, 13, 7, 5, 15, -1, 2, 7, 15, 38);\n  let px = 1.8;\n  let xs = q.x + 13.0 + f32(k) * CS;\n  let u0 = select(10.0 * 6.0 * px - xs, xs, facePos) / px;\n  let bnd = max(abs(q.z) - 0.6, q.y - 12.8);\n  if (q.y < -30.0 || bnd > 3.0 || u0 < -3.0 || u0 > 63.0) { return max(max(bnd, -30.0 - q.y), 1.0); }\n  var d = 1e5;\n  let gy0 = floor(q.y / px);\n  let gx0 = floor(u0);\n  for (var j = -1; j <= 1; j++) {\n    for (var i = -1; i <= 1; i++) {\n      let gx = i32(gx0) + i;\n      let gy = i32(gy0) + j;\n      if (gx < 0 || gy < 0 || gy > 6) { continue; }\n      let ch = gx / 6;\n      let col = gx - ch * 6;\n      if (ch > 9 || col > 4) { continue; }\n      let g = txt[ch];\n      if (g < 0) { continue; }\n      if (glyphBit(u32(g), col, 6 - gy) < 0.5) { continue; }\n      let c = vec2f(f32(gx) + 0.5, f32(gy) + 0.5) * px;\n      d = min(d, sdBox(vec3f(u0 * px - c.x, q.y - c.y, q.z), vec3f(px * 0.5, px * 0.5, 0.5)));\n    }\n  }\n  // a beam under the letters and posts every 5.4 m down into the hill\n  d = min(d, sdBox(vec3f(0.0, q.y + 0.3, q.z), vec3f(1e4, 0.3, 0.3)) + max(0.0, max(-u0, u0 - 59.0)) * px);\n  let pu = u0 * px - (round(u0 * px / 5.4) * 5.4);\n  if (u0 > -0.5 && u0 < 59.5) { d = min(d, sdBox(vec3f(pu, q.y + 15.0, q.z), vec3f(0.18, 15.0, 0.18))); }\n  return min(d, max(bnd, 1.2));\n}\n\n// strings of red lanterns across Chinatown streets, sagging between the buildings\nfn lanternSDF(lq: vec2f, y: f32, bits: i32) -> vec2f {\n  if (y > 7.3 || y < 4.9) { return vec2f(max(y - 7.2, 5.0 - y), 43.0); }\n  var d = 1e5;\n  var m = 36.0;\n  for (var k = 0; k < 4; k++) {\n    if ((bits & (1 << u32(k))) == 0) { continue; }\n    let ax = k < 2;\n    let sg = select(-1.0, 1.0, (k & 1) == 0);\n    let a = select(lq.y, lq.x, ax) * sg - 13.0;\n    if (a < -3.6 || a > 0.05) { continue; }\n    let along = select(lq.x, lq.y, ax);\n    let dz = along - round(along / 4.33) * 4.33;\n    let t = a / 3.4;\n    let ys = 7.1 - 0.9 * (1.0 - t * t);\n    let wire = length(vec2f(y - ys, dz)) - 0.03;\n    if (wire * 0.8 < d) { d = wire * 0.8; m = 36.0; }\n    let ly = 7.1 - 0.9 * (1.0 - 0.25) - 0.6;\n    let lan = sdEll(vec3f(a + 1.7, y - ly, dz), vec3f(0.42, 0.55, 0.42));\n    if (lan < d) { d = lan; m = 43.0; }\n  }\n  return vec2f(d, m);\n}\n\nfn pagodaSDF(p: vec3f) -> vec2f {\n  var d = sdBox(p - vec3f(0.0, 1.0, 0.0), vec3f(8.3, 1.0, 8.3));\n  var m = 30.0;\n  let rr = max(abs(p.x), abs(p.z));\n  for (var i = 0; i < 5; i++) {\n    let y0 = 2.0 + f32(i) * 7.6;\n    let w = 5.6 - f32(i) * 0.75;\n    let body = sdBox(p - vec3f(0.0, y0 + 2.7, 0.0), vec3f(w, 2.7, w));\n    if (body < d) { d = body; m = 30.0; }\n    let yr = y0 + 5.6 + 0.45 * (w - rr) + 0.1 * max(rr - w, 0.0) * max(rr - w, 0.0);\n    let roof = max(abs(p.y - yr) - 0.3, rr - (w + 2.4)) * 0.7;\n    if (roof < d) { d = roof; m = 31.0; }\n  }\n  let spire = max(length(p.xz) - 0.3, abs(p.y - 42.0) - 4.5);\n  if (spire < d) { d = spire; m = 31.0; }\n  return vec2f(d, m);\n}\n\nfn towerSDF(p: vec3f) -> vec2f {\n  let y = max(p.y, 0.0);\n  let hw = 8.0 * pow(max(1.0 - y / 128.0, 0.0), 1.6) + 0.9;\n  let q = abs(p.xz);\n  let fy = abs(fract(y / 9.0) * 2.0 - 1.0);\n  var d = length(q - vec2f(hw)) - 0.36;\n  d = min(d, length(vec2f(q.x - hw, (q.y - hw * fy) * 0.7)) - 0.13);\n  d = min(d, length(vec2f(q.y - hw, (q.x - hw * fy) * 0.7)) - 0.13);\n  d = min(d, max(abs(max(q.x, q.y) - hw) - 0.12, abs(y - round(y / 9.0) * 9.0) - 0.12));\n  d = max(d * 0.6, p.y - 118.0);\n  var m = 34.0;\n  let dk = min(sdBox(p - vec3f(0.0, 76.0, 0.0), vec3f(4.3, 2.6, 4.3)) - 0.3, sdBox(p - vec3f(0.0, 100.0, 0.0), vec3f(2.3, 1.3, 2.3)) - 0.2);\n  if (dk < d) { d = dk; m = 35.0; }\n  let ant = max(length(p.xz) - 0.35, abs(p.y - 125.0) - 8.0);\n  if (ant < d) { d = ant; m = 34.0; }\n  return vec2f(d, m);\n}\n\nfn signGeom(cell: Cell) -> SignG {\n  var g: SignG;\n  g.ok = false;\n  let side = i32(hsh(cell.seed, 1, 40) * 4.0);\n  let axisX = side < 2;\n  let sgn = select(-1.0, 1.0, (side & 1) == 0);\n  let wa = select(cell.w.y, cell.w.x, axisX);\n  let wb = select(cell.w.x, cell.w.y, axisX);\n  let oa = select(cell.off.y, cell.off.x, axisX);\n  let ob = select(cell.off.x, cell.off.y, axisX);\n  let wall = oa + sgn * wa;\n  let pw = min(1.9, 9.45 - abs(wall));\n  var topY = cell.h;\n  if (cell.typ == 1 && cell.v < 0.4) { topY = cell.h * 0.6; }\n  if (cell.typ == 2 && cell.v >= 0.45 && cell.v < 0.78) { topY = cell.h * 0.75; }\n  let y0 = 4.5 + 3.0 * hsh(cell.seed, 2, 41);\n  let hs = min(3.5 + 11.0 * hsh(cell.seed, 3, 42), topY - y0 - 1.0);\n  if (pw < 0.7 || hs < 2.5) { return g; }\n  let tpos = ob + (hsh(cell.seed, 4, 43) - 0.5) * 2.0 * max(wb - 1.2, 0.0);\n  let ca = wall + sgn * pw * 0.5;\n  g.ok = true;\n  g.axisX = axisX;\n  g.sgn = sgn;\n  g.ctr = select(vec3f(tpos, y0 + hs * 0.5, ca), vec3f(ca, y0 + hs * 0.5, tpos), axisX);\n  g.half = select(vec3f(0.11, hs * 0.5, pw * 0.5), vec3f(pw * 0.5, hs * 0.5, 0.11), axisX);\n  return g;\n}\n\nfn wheelSDF(p: vec3f, seed: i32) -> vec2f {\n  let q = p - vec3f(0.0, 10.4, 0.0);\n  let rxy = length(q.xy);\n  let ang = u.time * 0.05 + f32(seed & 63);\n  var d = length(vec2f(rxy - 8.3, abs(q.z) - 0.5)) - 0.14;\n  let sec = 2.0 * PI / 16.0;\n  let a = atan2(q.y, q.x) - ang;\n  let ai = round(a / sec);\n  let la = a - ai * sec;\n  let spoke = max(abs(rxy * sin(la)) - 0.06, max(abs(abs(q.z) - 0.5) - 0.06, rxy - 8.3));\n  d = min(d, spoke * 0.9);\n  d = min(d, max(rxy - 0.8, abs(q.z) - 0.8));\n  d = min(d, sdSeg(vec3f(abs(p.x), p.y, abs(p.z)), vec3f(5.2, 0.0, 1.5), vec3f(0.4, 10.4, 0.9)) - 0.22);\n  var m = 19.0;\n  let ca = ai * sec + ang;\n  let cab = sdBox(q - vec3f(cos(ca) * 8.3, sin(ca) * 8.3 - 1.05, 0.0), vec3f(0.62, 0.72, 0.6)) - 0.1;\n  if (cab < d) { m = 20.0; d = cab; }\n  return vec2f(d, m);\n}\n\nfn marketSDF(p: vec3f) -> vec2f {\n  let row = select(-3.6, 3.6, p.z > 0.0);\n  let xi = clamp(round(p.x / 3.1), -2.0, 2.0);\n  let q = vec3f(p.x - xi * 3.1, p.y, (p.z - row) * sign(row));\n  var d = sdBox(q - vec3f(0.0, 0.5, 0.0), vec3f(1.25, 0.5, 0.55));\n  d = min(d, max(length(vec2f(abs(q.x) - 1.3, abs(q.z) - 0.75)) - 0.05, q.y - 2.4));\n  var m = 21.0;\n  let aw = max(max(abs(q.y - (2.3 + 0.22 * q.z)) - 0.04, abs(q.x) - 1.45), abs(q.z) - 0.95) * 0.95;\n  if (aw < d) { m = 22.0; d = aw; }\n  let lan = length(vec3f(abs(q.x) - 0.7, q.y - 2.0, q.z + 0.95)) - 0.13;\n  if (lan < d) { m = 23.0; d = lan; }\n  return vec2f(d, m);\n}\n\n// ---------- trees ----------\nfn treeParams(id: vec2i, ownTyp: i32, wild: bool) -> array<vec4f, 2> {\n  let iw = vec2i(wrapN(id.x, NWI * 4), wrapN(id.y, NWI * 4));\n  let mx = ((id.x % 4) + 4) % 4;\n  let mz = ((id.y % 4) + 4) % 4;\n  let inner = (mx == 1 || mx == 2) && (mz == 1 || mz == 2);\n  let pos = (vec2f(id) + 0.5 + (vec2f(hsh(iw.x, iw.y, 56), hsh(iw.x, iw.y, 57)) - 0.5) * 0.35) * TS;\n  var R = 0.0;\n  var th = 0.0;\n  var base = 0.0;\n  var sp = 0;\n  let h55 = hsh(iw.x, iw.y, 55);\n  let h59 = hsh(iw.x, iw.y, 59);\n  if (wild) {\n    if (ownTyp == 5) {\n      let tv = terrAt(pos);\n      if (hsh(iw.x, iw.y, 58) < wildTreeDens(tv, pos)) {\n        base = tv.x;\n        let w = biomeW(tv.z, tv.w);\n        let k = hsh(iw.x, iw.y, 62);\n        var oasis = false;\n        if (w.des > 0.3) { oasis = oasisAt(pos).x < 120.0; }\n        if (oasis) { sp = 2; }\n        else if (w.des * w.mid > 0.4) { sp = 3; }\n        else if (w.mnt > 0.4 || (w.fo > 0.5 && tv.x > 160.0 && k < 0.7)) { sp = 1; }\n        else if (w.swp * w.mid > 0.4 && k < 0.5) { sp = 4; }\n        else if (w.bad * w.mid > 0.4) { sp = 5; }\n        else { sp = select(0, 1, k < 0.25); }\n        switch sp {\n          case 1: { R = mix(1.8, 2.8, h59); th = 1.2 + h55; }\n          case 2: { R = mix(2.6, 3.4, h59); th = 7.0 + 4.0 * h55; }\n          case 3: { R = mix(0.35, 0.5, h59); th = 4.0 + 3.0 * h55; }\n          case 4: { R = mix(1.5, 2.5, h59); th = 3.0 + 3.0 * h55; }\n          case 5: { R = mix(0.9, 1.6, h59); th = 0.3; }\n          default: { R = mix(2.3, 4.0, h59); th = 2.2 + 3.0 * h55; }\n        }\n      }\n    }\n  } else if (!inner || ownTyp == 5) {\n    let dens = smoothstep(0.12, 0.55, forestF(wrapP(pos)));\n    // the Assembly Hall avenue is kept open (world.js: the civic axis, cells x 27-28, z -24 to -6)\n    let wp = wrapP(pos);\n    let avenue = u.reg.w > 0.5 && abs(wp.x - 728.0) < 40.0 && wp.y > -640.0 && wp.y < -140.0;\n    if (!avenue && hsh(iw.x, iw.y, 58) < dens * 1.1) {\n      R = mix(2.3, 4.0, h59) * (0.72 + 0.28 * dens);\n      th = 2.2 + 3.0 * h55 * (0.6 + 0.4 * dens);\n    }\n  }\n  return array<vec4f, 2>(vec4f(pos, R, th), vec4f(mix(0.85, 1.3, hsh(iw.x, iw.y, 60)), base, hsh(iw.x, iw.y, 53), f32(sp) + 0.999 * hsh(iw.x, iw.y, 54)));\n}\n\n@compute @workgroup_size(8, 8) fn treeBuild(@builtin(global_invocation_id) gid: vec3u) {\n  let slot = vec2i(gid.xy);\n  if (slot.x >= TN || slot.y >= TN) { return; }\n  let cs = slot / 4;\n  let t0 = textureLoad(cellTex, vec2i(cs.x * 3, cs.y), 0);\n  if (t0.x > 1.5e7) {\n    textureStore(treeOutA, slot, vec4f(1e9, 1e9, 0.0, 0.0));\n    return;\n  }\n  let c = vec2i(i32(round(t0.x)), i32(round(t0.y)));\n  let id = c * 4 + (slot % 4);\n  let code = i32(round(t0.z));\n  let prm = treeParams(id, code & 15, ((code >> 5) & 262144) != 0);\n  textureStore(treeOutA, slot, prm[0]);\n  textureStore(treeOutB, slot, prm[1]);\n}\n\nfn treeQuad(g: vec2i, ownTyp: i32) {\n  for (var k = 0; k < 4; k++) {\n    let id = g + vec2i(k & 1, k >> 1);\n    let slot = vec2i(((id.x % TN) + TN) % TN, ((id.y % TN) + TN) % TN);\n    let A = textureLoad(treeTexA, slot, 0);\n    if (i32(floor(A.x / TS)) == id.x && i32(floor(A.y / TS)) == id.y) {\n      tq[k] = A;\n      tq2[k] = textureLoad(treeTexB, slot, 0);\n    } else {\n      tq[k] = vec4f(0.0);\n    }\n  }\n}\n\nfn treesSDF(p: vec3f, ownTyp: i32) -> vec2f {\n  let g = vec2i(floor(p.xz / TS - 0.5));\n  if (g.x != tqId.x || g.y != tqId.y) {\n    tqId = g;\n    treeQuad(g, ownTyp);\n  }\n  var d = 1e5;\n  var dt = 1e5;\n  for (var k = 0; k < 4; k++) {\n    let t = tq[k];\n    if (t.z > 0.0) {\n      let t2 = tq2[k];\n      let sp = i32(floor(t2.w));\n      let ph = t2.z * 6.2831;\n      let rel = vec3f(p.x - t.x, p.y - t2.y, p.z - t.y);\n      if (sp == 0) {\n        let cy = t.w + t.z * 0.85 * t2.x;\n        let bound = length(rel - vec3f(0.0, cy + 0.2 * t.z * t2.x, 0.0)) - t.z * (1.25 * max(t2.x, 1.0) + 0.1) - 0.6;\n        if (bound > min(d, dt)) { continue; }\n        let hf = clamp((rel.y - t.w) / (t.z * 2.0), 0.0, 1.0);\n        let wv = vec2f(u.p3, u.p4) * (0.012 * t.z * hf * (0.75 + 0.25 * sin(u.time * 1.7 + ph)));\n        let e = rel - vec3f(wv.x, cy, wv.y);\n        let crown = (length(e / vec3f(t.z, t.z * 0.82 * t2.x, t.z)) - 1.0) * t.z * 0.82 * min(1.0, t2.x);\n        let crown2 = length(e - vec3f(t.z * 0.25, t.z * 0.55 * t2.x, -t.z * 0.15)) - t.z * 0.62;\n        let crown3 = length(e - vec3f(-t.z * 0.35, t.z * 0.2 * t2.x, t.z * 0.3)) - t.z * 0.55;\n        let lump = sin(e.x * 1.6 + ph) * sin(e.y * 1.9) * sin(e.z * 1.7 - ph) * 0.22;\n        var cd = (smin(smin(crown, crown2, t.z * 0.45), crown3, t.z * 0.4) + lump) * 0.8;\n        // near the camera and near the crown's skin, break the outline into clumps of leaves\n        if (cd < 1.6 && length(p - u.camPos) < 140.0) {\n          let n1 = vn3(e * 0.8 + vec3f(ph), 311).x;\n          let n2 = vn3(e * 2.4 + vec3f(ph), 312).x;\n          cd = (cd + (n1 - 0.5) * 1.0 + (n2 - 0.5) * 0.45) * 0.72;\n        }\n        d = min(d, cd);\n        dt = min(dt, max(length(rel.xz) - (0.22 + 0.06 * t.z), rel.y - t.w - 0.45 * t.z));\n        continue;\n      }\n      // other species share a cylinder bound\n      let topY = t.w + t.z * 3.6 + select(0.0, 1.5, sp == 2);\n      let rr = length(rel.xz);\n      let bnd = length(vec2f(max(rr - t.z - select(0.6, 3.8, sp == 2), 0.0), max(max(-rel.y, rel.y - topY), 0.0)));\n      if (bnd > min(d, dt)) { continue; }\n      switch sp {\n        case 1: {\n          // jellyfish tree: a curving stem under a scalloped umbrella, tendrils hanging from its rim and swaying\n          let lean = vec2f(cos(ph), sin(ph)) * t.z * 0.45;\n          let topC = vec3f(lean.x, t.w + t.z * 1.6, lean.y);\n          let midC = vec3f(lean.x * 0.25, (t.w + t.z * 1.6) * 0.55, lean.y * 0.25);\n          dt = min(dt, min(sdSeg(rel, vec3f(0.0), midC), sdSeg(rel, midC, topC)) - 0.2 - 0.06 * t.z);\n          let q = rel - topC;\n          let ang = atan2(q.z, q.x);\n          let R0 = t.z * (1.05 + 0.1 * sin(ang * 8.0 + ph));\n          let dome = max(abs(length(q) - R0) - 0.1, -(q.y + 0.3 * t.z));\n          d = min(d, dome * 0.8);\n          let sec = 6.2831853 / 9.0;\n          let a2 = (floor(ang / sec) + 0.5) * sec;\n          let rq = vec2f(cos(a2) * q.x + sin(a2) * q.z, -sin(a2) * q.x + cos(a2) * q.z);\n          let yy = clamp(q.y + 0.3 * t.z, -1.7 * t.z, 0.0);\n          let sway = 0.25 * sin(u.time * 0.8 + ph + yy * 1.3) * (-yy / t.z);\n          let ten = length(vec3f(rq.x - R0 * 0.92 - sway, q.y + 0.3 * t.z - yy, rq.y)) - 0.05;\n          d = min(d, ten);\n        }\n        case 2: {\n          // palm-like: a trunk that bends in two stages, fronds that arch up and then droop\n          let lean = vec2f(cos(ph), sin(ph)) * 1.6;\n          let mid = vec3f(lean.x * 0.2, t.w * 0.5, lean.y * 0.2);\n          let top = vec3f(lean.x, t.w, lean.y);\n          dt = min(dt, min(sdSeg(rel, vec3f(0.0), mid) - 0.28, sdSeg(rel, mid, top) - 0.22));\n          let q = rel - top;\n          for (var j = 0; j < 7; j++) {\n            let a = ph + f32(j) * 0.8976;\n            let fo = vec3f(cos(a), 0.0, sin(a));\n            let m1 = fo * 1.6 + vec3f(0.0, 0.7, 0.0);\n            let m2 = fo * 3.1 - vec3f(0.0, 0.9, 0.0);\n            d = min(d, min(sdSeg(q, vec3f(0.0, 0.2, 0.0), m1) - 0.26, sdSeg(q, m1, m2) - 0.16));\n          }\n        }\n        case 3: {\n          // glow stalks: a cluster of curving, tapering stalks, each ending in a luminous bulb\n          for (var j = 0; j < 5; j++) {\n            let a = ph + f32(j) * 1.2566;\n            let fj = fract(f32(j) * 0.618 + t2.z);\n            let L = vec3f(cos(a), 0.0, sin(a)) * (0.25 + 0.55 * fj);\n            let h = t.w * (0.55 + 0.45 * fract(f32(j) * 0.37 + t2.z * 3.0));\n            let m = L * 0.3 + vec3f(0.0, h * 0.55, 0.0);\n            let tp = L + vec3f(0.0, h, 0.0);\n            dt = min(dt, min(sdSeg(rel, vec3f(0.0), m) - t.z * 0.45, sdSeg(rel, m, tp) - t.z * 0.3));\n            d = min(d, length(rel - tp - vec3f(0.0, t.z * 0.6, 0.0)) - t.z * (0.8 + 0.4 * fj));\n          }\n        }\n        case 4: {\n          // dead tree: bare trunk and branches\n          let tt = vec3f(0.0, t.w, 0.0);\n          var b = sdSeg(rel, vec3f(0.0), tt + vec3f(0.0, t.z, 0.0)) - 0.26;\n          for (var j = 0; j < 3; j++) {\n            let a = ph + f32(j) * 2.1;\n            b = min(b, sdSeg(rel, tt * (0.6 + 0.15 * f32(j)), tt * (0.6 + 0.15 * f32(j)) + vec3f(cos(a), 0.9, sin(a)) * t.z) - 0.1);\n          }\n          dt = min(dt, b);\n        }\n        default: {\n          // shrub\n          d = min(d, (length((rel - vec3f(0.0, t.z * 0.55, 0.0)) / vec3f(1.0, 0.7, 1.0)) - t.z) * 0.7 + sin(rel.x * 3.0 + ph) * sin(rel.z * 3.0) * 0.08);\n        }\n      }\n    }\n  }\n  if (dt < d) { return vec2f(dt, 5.0); }\n  return vec2f(d, 4.0);\n}\n\nfn treeBk(p: vec3f) -> vec4f {\n  var best = 1e9;\n  var r = vec4f(1.0, 0.0, 0.5, 0.0);\n  for (var k = 0; k < 4; k++) {\n    let t = tq[k];\n    if (t.z > 0.0) {\n      let dd = length(vec3f(p.x - t.x, p.y - t.w - t.z * 0.85 * tq2[k].x, p.z - t.y)) - t.z;\n      if (dd < best) { best = dd; r = tq2[k]; }\n    }\n  }\n  return r;\n}\n\n// ---------- accretion: a city that was added to, patched and neglected, not generated in one pass ----------\n// On plain box buildings (modern stepped slabs, historic blocks): at street level an awning over a door, air\n// units and a vent box on the wall, a drain pipe down a corner, a recessed doorway; on some towers a floor gutted\n// to its core and columns. Everything stays inside the building's proxy box (footprint + 0.6 m, below the top), so\n// the proxy pass and the flight code's heights stay right. Materials 76 (awning), 77 (metal), 78 (bare concrete).\nfn accrete(p: vec3f, c: Cell, rIn: vec2f, gutted: bool) -> vec2f {\n  var r = rIn;\n  let w = c.w;\n  let hs = c.seed;\n  // a floor gutted to its core, on one tower in eight\n  if (gutted && c.h > 30.0 && hsh(hs, 21, 814) < 0.125) {\n    let y0 = 4.0 * floor(4.0 + hsh(hs, 22, 815) * min(c.h * 0.6, 60.0) / 4.0);\n    let band = sdBox(p - vec3f(0.0, y0 + 1.8, 0.0), vec3f(w.x + 1.0, 1.55, w.y + 1.0));\n    let core = sdBox(p, vec3f(w.x - 2.2, 1e3, w.y - 2.2));\n    let cq = vec2f(abs(p.x) - (w.x - 0.6), abs(p.z) - (w.y - 0.6));\n    let cols = length(max(cq, vec2f(0.0))) + min(max(cq.x, cq.y), 0.0) - 0.45;\n    let carve = max(max(band, -core), -cols);\n    if (-carve > r.x) { r = vec2f(-carve, 78.0); }\n  }\n  if (p.y > 12.0) { return r; }\n  // which face carries the street things: +x, -x, +z or -z\n  let side = i32(hsh(hs, 23, 816) * 4.0);\n  var q = p;\n  var hw = w;\n  if (side == 1) { q = vec3f(-p.x, p.y, -p.z); }\n  if (side == 2) { q = vec3f(p.z, p.y, -p.x); hw = w.yx; }\n  if (side == 3) { q = vec3f(-p.z, p.y, p.x); hw = w.yx; }\n  // q.x is out from the face at q.x = hw.x; q.z runs along it\n  let fx = q.x - hw.x;\n  if (fx > 1.2) { return r; }\n  let along = (hsh(hs, 24, 817) - 0.5) * max(hw.y * 2.0 - 5.0, 0.0);\n  // the doorway, cut 0.3 m in, and the awning over it, sloping down and out\n  let door = sdBox(vec3f(fx + 0.1, q.y - 1.25, q.z - along), vec3f(0.4, 1.25, 0.7));\n  let nd = max(r.x, -door);\n  if (nd > r.x) { r = vec2f(nd, 78.0); }\n  if (hsh(hs, 25, 818) < 0.7) {\n    // a canvas awning out to 0.55 m, sloping down, with a valance hanging along its front edge\n    let az0 = q.z - along;\n    var aw = sdBox(vec3f(fx - 0.27, q.y - 2.95 + fx * 0.45, az0), vec3f(0.28, 0.035, 1.35));\n    aw = min(aw, sdBox(vec3f(fx - 0.53, q.y - 2.62, az0), vec3f(0.018, 0.13, 1.35)));\n    if (aw < r.x) { r = vec2f(aw, 76.0); }\n  }\n  // air units and a vent box on the wall\n  for (var k = 0; k < 2; k++) {\n    let az = along + select(-2.6, 2.4, k == 1) + (hsh(hs, 26 + k, 819) - 0.5);\n    let ay = 4.6 + f32(k) * 1.7 + hsh(hs, 28 + k, 820) * 1.5;\n    if (abs(az) < hw.y - 0.5) {\n      let ac = sdBox(vec3f(fx - 0.22, q.y - ay, q.z - az), vec3f(0.22, 0.28, 0.42)) - 0.02;\n      if (ac < r.x) { r = vec2f(ac, 77.0); }\n    }\n  }\n  // a drain pipe down the corner\n  let pipe = length(vec2f(fx - 0.12, q.z - (hw.y - 0.25))) - 0.07;\n  if (pipe < r.x) { r = vec2f(pipe, 77.0); }\n  return r;\n}\n\n// ---------- cell SDF ----------\nfn cellSDF(p: vec3f, c: vec2i, cell: Cell) -> vec2f {\n  let lq = p.xz - (vec2f(c) + 0.5) * CS;\n  let lp = vec3f(lq.x - cell.off.x, p.y, lq.y - cell.off.y);\n  var r = vec2f(1e5, -1.0);\n  var eggId = -1;\n  var eggQ = vec3f(0.0);\n  var eggRep = false;\n  switch cell.typ {\n    case 1: { r = modern(lp, cell); if (cell.v < 0.4) { r = accrete(lp, cell, r, true); } }\n    case 2: { r = historic(lp, cell); if (cell.v < 0.45) { r = accrete(lp, cell, r, false); } }\n    case 3: {\n      var d = cluster(lp, cell.h, 3.4 + 2.0 * cell.s, 3 + i32(cell.v * 2.99), 2.0, 0.16, min(cell.h * 0.6, 18.0), cell.seed, (cell.v - 0.5) * 0.02, false);\n      d = smin(d, (length(lp / vec3f(7.5, 4.0, 7.5)) - 1.0) * 4.0, 3.0);\n      r = vec2f(d, 3.0);\n    }\n    case 4: { r = ruin(lp, cell); }\n    case 8: { r = organic(lp, cell); }\n    case 9: { r = industrialSDF(vec3f(lq.x, p.y, lq.y), cell); }\n    case 10: { r = spaceportSDF(vec3f(lq.x, p.y, lq.y), cell); }\n    case 11: { r = select(towerSDF(vec3f(lq.x, p.y, lq.y)), pagodaSDF(vec3f(lq.x, p.y, lq.y)), (cell.fl & 3) == 1); }\n    case 13: { r = pyramidSDF(vec3f(lq.x, p.y, lq.y), cell.h); }\n    case 14: {\n      let eg = cell.egg & 63;\n      if (eg == 12) {\n        r = vec2f(signSDF(vec3f(lq.x, p.y - cell.h, lq.y), i32(floor(fract(cell.v * 2.0) * 8.0 + 0.01)), cell.v >= 0.5), 46.0);\n      } else {\n        eggId = eg; eggQ = vec3f(lq.x, p.y - cell.h, lq.y); eggRep = true;\n      }\n    }\n    case 0: {\n      let eg0 = cell.egg & 63;\n      if ((cell.fl & 8) != 0) { r = wheelSDF(vec3f(lq.x, p.y, lq.y), cell.seed); }\n      else if ((cell.fl & 16) != 0) { r = marketSDF(vec3f(lq.x, p.y, lq.y)); }\n      else if (eg0 == 24 || eg0 == 25) { eggId = eg0; eggQ = vec3f(lq.x, p.y, lq.y); eggRep = true; }\n      else if ((cell.fl & 32) == 0 && ((cell.fl >> 15) & 7) == 7) { r = vec2f(cluster(lp, cell.h, 1.3, 3, 1.0, 0.15, cell.h * 0.6, cell.seed, 0.0, false), 3.0); }\n      if (eg0 == 26) { eggId = 26; eggQ = vec3f(lq.x, p.y, lq.y); }\n    }\n    default: {}\n  }\n  let eggC = cell.egg & 63;\n  if (cell.typ == 1 && eggC >= 21 && eggC <= 23) {\n    let roofY = cell.h * select(1.0, 1.06, cell.v < 0.4);\n    var eq = vec3f(lp.x, p.y - roofY, lp.z);\n    if (eggC == 21) { eq = vec3f(lp.x - (cell.w.x * select(1.0, 0.74, cell.v < 0.4) - 0.45), p.y - roofY, lp.z); }\n    eggId = eggC; eggQ = eq;\n  }\n  // the one call of eggSDF (about 180 lines): each case above only says which egg, where, and whether it replaces\n  // the cell's shape or joins it. Four call sites made four inlined copies in every cellSDF copy.\n  if (eggId >= 0) {\n    let de = eggSDF(eggId, eggQ, cell.seed);\n    if (eggRep || de < r.x) { r = vec2f(de, 45.0); }\n  }\n  if ((cell.egg >> 6) != 0) {\n    let ln = lanternSDF(lq, p.y, cell.egg >> 6);\n    if (ln.x < r.x) { r = ln; }\n  }\n  if ((cell.fl & 64) != 0 && cell.typ == 1) {\n    let gg = garageGeom(cell);\n    let k = (gg.x - select(lq.y, lq.x, gg.z > 0.5)) * gg.y;\n    let l = select(lq.x, lq.y, gg.z > 0.5) - gg.w;\n    let rb = sdBox(vec3f(l, p.y - 1.45, k - 2.55), vec3f(2.6, 1.95, 2.95));\n    r.x = max(r.x, -rb);\n    // the lift car stays inside the recess, so skip it when the recess is farther than what we have\n    if (rb < r.x) {\n      let gc = garageCar(vec3f(l, p.y, k), cell.seed);\n      if (gc < r.x) { r = vec2f(gc, 26.0); }\n    }\n  }\n  if ((cell.fl & 128) != 0) {\n    let eg = escGeom(cell);\n    if (eg.ok) {\n      let et = sdSeg(vec3f(lq.x, p.y, lq.y), eg.a, eg.b) - 0.85;\n      if (et < r.x) { r = vec2f(et, 25.0); }\n    }\n  }\n  if ((cell.fl & 30720) != 0) {\n    let wk = walkSDF(vec3f(lq.x, p.y, lq.y), c, cell.fl);\n    if (wk < r.x) { r = vec2f(wk, 32.0); }\n  }\n  if (isCityTyp(cell.typ) && p.y < 5.8) {\n    let cq2 = abs(lq) - vec2f(9.45);\n    if (max(abs(cq2.x), abs(cq2.y)) - 0.2 < r.x) {\n      let sg = min(max(length(cq2) - 0.09, p.y - 5.4), sdBox(vec3f(cq2.x, p.y - 4.55, cq2.y), vec3f(0.15, 0.5, 0.15)) - 0.03);\n      if (sg < r.x) { r = vec2f(sg, 27.0); }\n    }\n  }\n  if (cell.roof == 1) {\n    var base = 0.0;\n    var ch = cell.h * 1.1 + 6.0;\n    if (cell.typ == 1) {\n      base = cell.h * select(1.0, 1.06, cell.v < 0.4) - 2.0;\n      ch = 5.0 + 0.12 * cell.h;\n    }\n    let cr = cluster(lp - vec3f(0.0, base, 0.0), ch, 1.7, 3, 1.2, 0.1, ch * 0.6, cell.seed + 5, 0.01, false);\n    if (cr < r.x) { r = vec2f(cr, 3.0); }\n  }\n  if ((cell.fl & 1) != 0) {\n    let g = signGeom(cell);\n    if (g.ok) {\n      let sd = sdBox(vec3f(lq.x, p.y, lq.y) - g.ctr, g.half) - 0.03;\n      if (sd < r.x) { r = vec2f(sd, 16.0); }\n    }\n  }\n  if ((cell.fl & 2) != 0) {\n    let pp = lp - vec3f(0.0, cell.h * select(1.0, 1.06, cell.v < 0.4), 0.0);\n    let pin = smin(smin(length(pp - vec3f(0.0, 2.3, 0.0)) - 2.0, max(length(pp.xz) - 0.8, abs(pp.y - 4.3) - 1.1), 0.9), length(pp - vec3f(0.0, 5.7, 0.0)) - 1.05, 0.7);\n    if (pin < r.x) { r = vec2f(pin, 18.0); }\n  }\n  if (cell.treeTop > 0.0) {\n    let t = treesSDF(p, cell.typ);\n    if (t.x < r.x) { r = t; }\n  }\n  if (!noDyn()) {\n    if (p.y < 2.5) {\n      let cq = carsQ(p);\n      if (cq.d < r.x) { r = vec2f(cq.d, 12.0); }\n    }\n    if (p.y < 4.7) {\n      let pq = pedQ(p);\n      if (pq.x < r.x) { r = vec2f(pq.x, 24.0); }\n    }\n    if (p.y > AIR_Y - 4.8 && p.y < AIR_Y + 10.8) {\n      let aq = airQ(p);\n      if (aq.x < r.x) { r = vec2f(aq.x, 14.0); }\n    }\n    if (p.y > CHASE_Y - 5.5 && p.y < CHASE_Y + 16.5) {\n      let hq = chaseQ(p);\n      if (hq.x < r.x) { r = vec2f(hq.x, 28.0); }\n    }\n    if (p.y > DRONE_Y - 2.5 && p.y < DRONE_Y + 9.0) {\n      let dq = droneQ(p);\n      if (dq.x < r.x) { r = vec2f(dq.x, 17.0); }\n    }\n  }\n  return r;\n}\n\n// ---------- giants ----------\n// The Assembly Hall: a stone drum ringed with tall arches, a shallow ribbed glass dome 140 m across, a crown ring\n// and a needle spire rising to 96 m\n// ---------- the Hive ----------\n// The cattle-class pod block (HIVE_C in world.js): a patched, hulking castle 620 x 420 m and 240 m tall on the dorms'\n// outer edge. Plinth, body, upper storey, four crenellated corner towers, an off-centre keep, annexes bolted on\n// wherever there was room, exhaust stacks, and the boards facing the nicer city (north and west). Local metres.\nfn isHive(b: vec2i) -> bool {\n  let bw = vec2i(wrapN(b.x, 96), wrapN(b.y, 96));\n  return u.reg.w > 0.5 && all(bw >= HIVE_B0) && all(bw <= HIVE_B1);\n}\n// the boards: centre (u, y) and half size (w, h) in their wall's own axes\nfn hiveBoardC(i: i32) -> vec4f {\n  switch i {\n    case 0: { return vec4f(-150.0, 125.0, 55.0, 42.0); }\n    case 1: { return vec4f(20.0, 150.0, 65.0, 30.0); }\n    case 2: { return vec4f(150.0, 115.0, 45.0, 50.0); }\n    case 3: { return vec4f(-50.0, 120.0, 55.0, 45.0); }\n    default: { return vec4f(65.0, 150.0, 40.0, 30.0); }\n  }\n}\n// the nearest board as (distance, u, v in metres from its centre, index)\nfn hiveBoard(q: vec3f) -> vec4f {\n  var best = vec4f(1e5, 0.0, 0.0, 0.0);\n  for (var i = 0; i < 5; i++) {\n    let c = hiveBoardC(i);\n    // 0-2 on the north face (z = -171), 3-4 on the west face (x = -271)\n    var l = vec3f(q.x - c.x, q.y - c.y, q.z + 171.5);\n    if (i >= 3) { l = vec3f(q.z - c.x, q.y - c.y, q.x + 271.5); }\n    let d = sdBox(l, vec3f(c.z, c.w, 1.0));\n    // u runs left to right for someone facing the board (the north face is seen looking south)\n    if (d < best.x) { best = vec4f(d, select(1.0, -1.0, i < 3) * l.x, l.y, f32(i)); }\n  }\n  return best;\n}\nfn hiveSDF(q: vec3f) -> vec2f {\n  var d = sdBox(q - vec3f(0.0, 30.0, 0.0), vec3f(300.0, 30.0, 196.0));\n  d = min(d, sdBox(q - vec3f(0.0, 125.0, 0.0), vec3f(270.0, 65.0, 170.0)));\n  d = min(d, sdBox(q - vec3f(-20.0, 200.0, -5.0), vec3f(200.0, 12.0, 130.0)));\n  let tq = vec3f(abs(q.x) - 255.0, q.y, abs(q.z) - 150.0);\n  var tw = sdBox(tq - vec3f(0.0, 120.0, 0.0), vec3f(38.0, 120.0, 38.0));\n  tw = max(tw, -max(232.0 - q.y, 4.0 - abs(fract((q.x + q.z) / 16.0) - 0.5) * 16.0));\n  d = min(d, tw);\n  d = min(d, sdBox(q - vec3f(-40.0, 190.0, 10.0), vec3f(60.0, 50.0, 50.0)));\n  for (var i = 0; i < 8; i++) {\n    let h1 = hsh(i, 1, 500);\n    let h2 = hsh(i, 2, 500);\n    let h3 = hsh(i, 3, 500);\n    // annexes on the board faces (north, west) stay below the boards\n    let low = i % 2 == 0;\n    let sz = vec3f(14.0 + 22.0 * h3, select(10.0 + 20.0 * h2, 8.0 + 12.0 * h2, low), 8.0 + 10.0 * h1);\n    let y = select(70.0 + 100.0 * h2, 28.0 + 14.0 * h2, low);\n    var pos = vec3f((h1 - 0.5) * 460.0, y, -170.0 - sz.z);\n    if (i % 4 == 1) { pos = vec3f((h1 - 0.5) * 460.0, y, 170.0 + sz.z); }\n    if (i % 4 == 2) { pos = vec3f(-270.0 - sz.z, y, (h1 - 0.5) * 280.0); }\n    if (i % 4 == 3) { pos = vec3f(270.0 + sz.z, y, (h1 - 0.5) * 280.0); }\n    var bq = q - pos;\n    if (i % 4 >= 2) { bq = vec3f(bq.z, bq.y, bq.x); }\n    d = min(d, sdBox(bq, sz));\n  }\n  for (var i = 0; i < 3; i++) {\n    let sx = -150.0 + f32(i) * 120.0 + 20.0 * hsh(i, 5, 500);\n    d = min(d, sdCyl(q - vec3f(sx, 0.0, 40.0 * (hsh(i, 6, 500) - 0.5)), 7.0, 190.0, 272.0));\n  }\n  let bd = hiveBoard(q).x;\n  if (bd < d) { return vec2f(bd, 56.0); }\n  return vec2f(d, 55.0);\n}\n\n// ---------- advertosplats ----------\n// Projected advertising: camera-facing images hung in the air over the Hive and the neon strip, with scanlines,\n// flicker and a faint beam down to the projector. 0 a spinning toke coin, 1 a grinning headset face, 2 slogans.\nfn holoFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  var col = colIn;\n  for (var i = 0; i < 6; i++) {\n    var c = vec4f(728.0, 330.0, 1010.0, 90.0);\n    var kind = 0;\n    var hue = vec3f(1.0, 0.75, 0.2);\n    if (i == 1) { c = vec4f(400.0, 170.0, 1250.0, 60.0); kind = 1; hue = vec3f(0.3, 0.95, 1.0); }\n    if (i == 2) { c = vec4f(-520.0, 62.0, 40.0, 24.0); kind = 2; hue = vec3f(1.0, 0.3, 0.8); }\n    if (i == 3) { c = vec4f(620.0, 58.0, 40.0, 20.0); kind = 0; hue = vec3f(1.0, 0.8, 0.3); }\n    if (i == 4) { c = vec4f(420.0, 95.0, 620.0, 34.0); kind = 2; hue = vec3f(0.5, 0.8, 1.0); }\n    // the government's Earth, turning over the financial core, GO HOME TO EARTH beneath it\n    if (i == 5) { c = vec4f(40.0, 440.0, -60.0, 80.0); kind = 3; hue = vec3f(0.4, 0.7, 1.0); }\n    let cen = c.xyz;\n    let nh = vec3f(ro.x - cen.x, 0.0, ro.z - cen.z);\n    let ln = length(nh);\n    if (ln < 1.0) { continue; }\n    let n = nh / ln;\n    let dn = dot(rd, n);\n    if (abs(dn) < 1e-4) { continue; }\n    let t = dot(cen - ro, n) / dn;\n    if (t <= 0.0 || t > tEnd) { continue; }\n    let hp = ro + rd * t;\n    let rt = vec3f(n.z, 0.0, -n.x);\n    let uv = vec2f(dot(hp - cen, rt), hp.y - cen.y) / c.w;\n    // the beam from the projector on the ground\n    let bd = length((ro + rd * max(dot(vec3f(cen.x, 0.0, cen.z) - ro, rd), 0.0)).xz - cen.xz);\n    col += hue * 0.012 * exp(-bd * bd / (c.w * 0.4)) * (0.4 + u.windows);\n    if (abs(uv.x) > 1.2 || uv.y > 1.2 || uv.y < select(-1.2, -1.9, kind == 3)) { continue; }\n    var a = 0.0;\n    var hc = hue;\n    if (kind == 0) {\n      let w = cos(u.time * 1.3 + f32(i));\n      let cu = vec2f(uv.x / max(abs(w), 0.06), uv.y);\n      let r = length(cu);\n      a = step(r, 1.0) * (0.35 + 0.65 * step(0.82, r));\n      // the T of TOKE on its face\n      let g = glyphBit(15u, i32(floor((cu.x * sign(w) + 0.5) * 5.0)), i32(floor((0.6 - cu.y) * 5.8)));\n      a = max(a, g);\n    } else if (kind == 1) {\n      let r = length(uv);\n      a = step(abs(r - 0.95), 0.05);\n      a = max(a, step(abs(uv.y - 0.15), 0.16) * step(abs(uv.x), 0.8));\n      let sm = length(uv - vec2f(0.0, 0.1));\n      a = max(a, step(abs(sm - 0.55), 0.05) * step(uv.y, -0.2) * (0.6 + 0.4 * sin(u.time * 2.0)));\n    } else if (kind == 2) {\n      let slot = i32(floor(u.time / 5.0)) + i;\n      // over the strip, the emigration campaign; over the dorms, the tokes trade and sign-off work\n      var pk = 7 + ((slot % 3) + 3) % 3;\n      if (i == 4) { pk = array<i32, 4>(4, 5, 10, 6)[((slot % 4) + 4) % 4]; }\n      let l = ((slot / 3) % 3 + 3) % 3;\n      let L = posterLine(pk, l);\n      a = lineText(L, vec2f(uv.x * 22.0, (0.5 - uv.y) * 11.0));\n    } else {\n      // a globe: oceans and continents on a turning sphere, a lit limb, then two lines of text below\n      let r = length(uv);\n      if (r < 1.0) {\n        let z = sqrt(1.0 - r * r);\n        let lon = atan2(uv.x, z) + u.time * 0.12;\n        let lat = asin(clamp(uv.y, -1.0, 1.0));\n        let land = step(0.56, vnoise(vec2f(lon * 1.6, lat * 2.2), 572));\n        hc = mix(vec3f(0.04, 0.2, 1.0), vec3f(0.25, 0.9, 0.3), land);\n        a = 0.35 + 0.45 * z + 0.6 * step(r, 1.0) * step(0.93, r);\n      } else if (uv.y < -1.05) {\n        let l = select(0, 1, uv.y < -1.45);\n        a = lineText(posterLine(9, l), vec2f(uv.x * 26.0, (-1.08 - uv.y - f32(l) * 0.4) * 22.0));\n        hc = vec3f(1.0, 0.97, 0.9);\n      }\n    }\n    let scan = 0.55 + 0.45 * step(0.45, fract(uv.y * 28.0 - u.time * 2.0));\n    let flick = 0.8 + 0.2 * sin(u.time * 31.0 + f32(i) * 7.0);\n    let fade = exp(-t * u.fogDen * 0.4);\n    // the globe covers what is behind it, so its blue reads against the orange sky\n    if (kind == 3 && length(uv) < 1.0) { col = mix(col, hc * (0.7 + 0.6 * u.windows) * scan, min(a, 1.0) * 0.8 * fade); continue; }\n    col += hc * a * scan * flick * 0.9 * fade * (0.5 + u.windows);\n  }\n  return col;\n}\n\n// ---------- the pod fab ----------\n// Where the Hive's capsule homes are made: two long sawtooth-roofed sheds, a yard of finished pods stacked three\n// high, two cooling towers, and in the middle a tapering 100 m tower carrying the receiver cup that catches the beam\n// from the orbital power station. Block-local metres. Parts: 57 metal, 58 receiver (glowing), 59 concrete, 63 pods.\nfn fabSDF(q: vec3f) -> vec2f {\n  // sheds at x = +-70, 30 m wide, 160 m long, 16 m walls under a sawtooth roof\n  let sq = vec3f(abs(q.x) - 70.0, q.y, q.z);\n  let saw = 16.0 + 5.0 * fract(q.z / 12.0);\n  var r = vec2f(max(sdBox(sq - vec3f(0.0, 11.0, 0.0), vec3f(15.0, 11.0, 80.0)), q.y - saw) * 0.8, 57.0);\n  // the pod yard: capsules 2.4 x 2.4 x 4.4 m in rows, three high\n  let yb = sdBox(q - vec3f(0.0, 3.6, -75.0), vec3f(40.0, 3.6, 13.0));\n  if (yb < r.x + 2.0) {\n    let pc = vec3f(q.x - 3.0 * round(q.x / 3.0), q.y - 1.2 - 2.4 * clamp(round((q.y - 1.2) / 2.4), 0.0, 2.0), q.z + 75.0 - 5.2 * clamp(round((q.z + 75.0) / 5.2), -2.0, 2.0));\n    let pod = max(sdBox(pc, vec3f(1.15, 1.12, 2.1)) - 0.25, yb);\n    if (pod < r.x) { r = vec2f(pod, 63.0); }\n  }\n  // cooling towers: hyperbolic shells, open at the top\n  let ct = vec3f(abs(q.x) - 36.0, q.y, q.z - 70.0);\n  let cr = 11.0 + 0.0035 * (q.y - 38.0) * (q.y - 38.0);\n  let cool = max(abs(length(ct.xz) - cr) - 0.9, max(-q.y, q.y - 56.0)) * 0.8;\n  if (cool < r.x) { r = vec2f(cool, 59.0); }\n  // the receiver tower: tapering, cross-braced faces, and the cup at the top turned to face the beam\n  let w = 8.0 - 4.5 * clamp(q.y / 96.0, 0.0, 1.0);\n  let tw = max(max(abs(q.x), abs(q.z)) - w, max(-q.y, q.y - 96.0)) * 0.7;\n  if (tw < r.x) { r = vec2f(tw, 57.0); }\n  let cq = q - vec3f(0.0, 104.0, 0.0);\n  let al = dot(cq, BEAM_B);\n  let rr = length(cq - BEAM_B * al);\n  let cup = max(abs(al - rr * rr / 55.0 + 1.5) - 0.7, rr - 17.0) * 0.6;\n  if (cup < r.x) { r = vec2f(cup, 57.0); }\n  let core = length(cq - BEAM_B * 5.5) - 2.6;\n  if (core < r.x) { r = vec2f(core, 58.0); }\n  return r;\n}\n\n// The power beam: from the station in orbit down through the cloud deck to the receiver cup, day and night. A white\n// core, a violet halo where the haze scatters it, pulses of energy running down it, a lit patch where it pierces the\n// cloud deck (1.5 km up), and the station itself, a hard glint where the beam meets the sky.\nfn beamFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  var col = colIn;\n  if (u.reg.w < 0.5) { return col; }\n  // the fab nearest the camera (the city repeats every 96 big blocks)\n  let per = 96.0 * BIG;\n  let R0 = vec3f(FAB_W.x + per * round((ro.x - FAB_W.x) / per), 104.0, FAB_W.y + per * round((ro.z - FAB_W.y) / per)) + BEAM_B * 5.5;\n  let B = BEAM_B;\n  let w0 = ro - R0;\n  let b = dot(rd, B);\n  let den = max(1.0 - b * b, 1e-5);\n  var t = clamp((b * dot(B, w0) - dot(rd, w0)) / den, 0.0, tEnd);\n  let sB = max(dot(ro + rd * t - R0, B), 0.0);\n  t = clamp(dot(R0 + B * sB - ro, rd), 0.0, tEnd);\n  let dist = length(ro + rd * t - (R0 + B * sB));\n  let pulse = 0.75 + 0.25 * sin((sB + u.time * 700.0) / 45.0);\n  let fade = exp(-t * u.fogDen * 0.25);\n  let core = exp(-dist * dist / 3.0) * 3.0 + exp(-dist * dist / 40.0) * 0.8;\n  let halo = exp(-dist / 30.0) * (0.12 + 3.0 * u.fogDen);\n  col += (vec3f(1.0, 0.95, 1.0) * core * pulse + vec3f(0.62, 0.5, 1.0) * halo) * fade;\n  // where it pierces the cloud deck: the underside of the cloud lit for a few hundred metres round\n  let H = 1500.0;\n  if (rd.y > 0.0 && ro.y < H) {\n    let tc = (H - ro.y) / rd.y;\n    if (tc < tEnd) {\n      let pc = R0 + B * ((H - R0.y) / B.y);\n      let dd = length((ro + rd * tc).xz - pc.xz);\n      col += vec3f(0.75, 0.65, 1.0) * (exp(-dd / 180.0) * 0.5 + exp(-dd / 40.0) * 0.8) * exp(-tc * u.fogDen * 0.15);\n    }\n  }\n  // the station: where the beam meets the sky\n  if (tEnd >= FARMAX * 0.99) {\n    let g = dot(rd, B);\n    col += vec3f(1.0, 0.95, 0.9) * (smoothstep(0.99996, 0.99999, g) * 6.0 + pow(max(g, 0.0), 4000.0) * 1.5);\n  }\n  return col;\n}\n\nfn hallSDF(lp: vec3f) -> vec2f {\n  let r = length(lp.xz);\n  let ang = atan2(lp.z, lp.x);\n  var base = max(max(abs(r - 66.0) - 3.0, lp.y - 14.0), -lp.y);\n  let sec = 6.2831853 / 24.0;\n  let a2 = (fract(ang / sec) - 0.5) * sec * r;\n  let arch = max(abs(a2) - 4.5, lp.y - 8.0 - sqrt(max(20.25 - a2 * a2, 0.0)));\n  base = max(base, -arch);\n  // a broad plinth of steps\n  // a ring of steps around the outside of the drum; inside, a level floor\n  base = min(base, max(max(r - 76.0 + floor(lp.y / 0.9) * 2.5, 69.0 - r), max(lp.y - 2.7, -lp.y)));\n  // inside: an amphitheatre of six tiers of seats split by aisles, and a rostrum with a lectern at the centre\n  let tier = clamp(floor((r - 18.0) / 7.0), 0.0, 5.0);\n  var seats = max(max(lp.y - 0.5 * (tier + 1.0), -lp.y), max(18.0 - r, r - 60.0));\n  let aisle = abs(fract(ang / 0.7854) - 0.5) * 0.7854 * r;\n  seats = max(seats, 1.4 - aisle);\n  base = min(base, seats);\n  let rostrum = max(length(lp.xz) - 4.0, max(lp.y - 1.1, -lp.y));\n  let lectern = sdBox(lp - vec3f(-2.2, 1.7, 0.0), vec3f(0.35, 0.6, 0.5));\n  var brass = min(rostrum, lectern);\n  let e = lp - vec3f(0.0, 14.0, 0.0);\n  let dome = max((length(e / vec3f(70.0, 44.0, 70.0)) - 1.0) * 44.0, -e.y);\n  let shell = max(dome, -(dome + 1.2));\n  let spire = sdSeg(lp, vec3f(0.0, 55.0, 0.0), vec3f(0.0, 96.0, 0.0)) - mix(1.8, 0.15, clamp((lp.y - 55.0) / 41.0, 0.0, 1.0));\n  let crown = length(vec2f(length(e.xz) - 10.0, e.y - 43.0)) - 1.6;\n  var d = vec2f(base, 8.0);\n  if (shell < d.x) { d = vec2f(shell, 60.0); }\n  let sc = min(min(spire, crown), brass);\n  if (sc < d.x) { d = vec2f(sc, 61.0); }\n  return d;\n}\n// where a megatower's advertising screens hang: returns distance, and the screen's own coordinates (-1..1)\nfn adScreenUV(lp: vec3f, gh: f32, s1: f32, s2: f32) -> vec4f {\n  var best = vec4f(1e5, 0.0, 0.0, 0.0);\n  for (var i = 0; i < 2; i++) {\n    if (i == 1 && s2 > 0.33) { break; }\n    let ang = s1 * 6.2832 + f32(i) * 3.14159;\n    let ca = cos(ang);\n    let sa = sin(ang);\n    let lx = ca * lp.x + sa * lp.z;\n    let lz = -sa * lp.x + ca * lp.z;\n    let yc = gh * (0.38 + 0.1 * f32(i));\n    let q = vec3f(lx - 19.0, lp.y - yc, lz);\n    let dd = sdBox(q, vec3f(0.6, 20.0, 14.0));\n    if (dd < best.x) { best = vec4f(dd, lz / 14.0, q.y / 20.0, f32(i)); }\n  }\n  return best;\n}\nfn adScreen(lp: vec3f, gh: f32, s1: f32, s2: f32) -> vec2f { return vec2f(adScreenUV(lp, gh, s1, s2).x, 0.0); }\n// world point to Hive-local metres (the Hive spans several blocks, so go through the wrapped block)\nfn hiveQ(p: vec3f) -> vec3f {\n  let b = vec2i(floor(p.xz / BIG));\n  let bw = vec2i(wrapN(b.x, 96), wrapN(b.y, 96));\n  let hq = p.xz - (vec2f(b) + 0.5) * BIG + (vec2f(bw) + 0.5) * BIG - vec2f(728.0, 1248.0);\n  return vec3f(hq.x, p.y, hq.y);\n}\nfn giantSDF(p: vec3f, b: vec2i) -> vec2f {\n  if (isHive(b)) { return hiveSDF(hiveQ(p)); }\n  let gl = p.xz - (vec2f(b) + 0.5) * BIG;\n  let lp = vec3f(gl.x, p.y, gl.y);\n  if (isHall(b)) { return hallSDF(lp); }\n  if (isFab(b)) { return fabSDF(lp); }\n  let bw = vec2i(wrapN(b.x, 96), wrapN(b.y, 96));\n  let gh = 150.0 + 110.0 * hsh(bw.x, bw.y, 21);\n  let s1 = hsh(bw.x, bw.y, 22);\n  let s2 = hsh(bw.x, bw.y, 23);\n  let seed = bw.x * 1301 + bw.y * 7411;\n  var d = cluster(lp, gh, 12.0 + 4.0 * s1, 6, 12.0, 0.2 + 0.14 * s2, gh * 0.5, seed, 0.002, true);\n  d = smin(d, (length(lp / vec3f(30.0, 12.0, 30.0)) - 1.0) * 12.0, 12.0);\n  var m = 6.0;\n  // a giant advertising screen hung on the tower (a second on the far side of some)\n  let sc = adScreen(lp, gh, s1, s2);\n  if (sc.x < d) { d = sc.x; m = 62.0; }\n  var q = lp - vec3f(0.0, gh * 0.62, 0.0);\n  let rxz = rot2(q.xz, u.time * 0.04 + s1 * 6.0);\n  q = vec3f(rxz.x, q.y, rxz.y);\n  let rxy = rot2(q.xy, 0.25 + 0.2 * s2);\n  q = vec3f(rxy.x, rxy.y, q.z);\n  let ringW = 0.7 + 0.0025 * length(u.camPos.xz - (vec2f(b) + 0.5) * BIG);\n  let ring = length(vec2f(length(q.xz) - 42.0, q.y)) - ringW;\n  // only the spire in the core wears a ring: one landmark seen across the city\n  if (!noDyn() && ring < d && all(bw == SPIRE_B)) { m = 9.0; d = ring; }\n  return vec2f(d, m);\n}\n\n// ---------- tracing ----------\nfn safeDir(v: f32) -> f32 {\n  return select(v, select(-1e-6, 1e-6, v >= 0.0), abs(v) < 1e-6);\n}\n\nfn clipY(ro: vec3f, rd: vec3f, a0: f32, b0: f32, y0: f32, y1: f32) -> vec2f {\n  var a = a0;\n  var b = b0;\n  if (abs(rd.y) < 1e-5) {\n    if (ro.y < y0 || ro.y > y1) { b = -1.0; }\n  } else {\n    let t0 = (y0 - ro.y) / rd.y;\n    let t1 = (y1 - ro.y) / rd.y;\n    a = max(a, min(t0, t1));\n    b = min(b, max(t0, t1));\n  }\n  return vec2f(a, b);\n}\n\nfn traceSeg(ro: vec3f, rd: vec3f, seg: vec2f, c: vec2i, cell: Cell, maxSteps: i32, sh: ptr<function, f32>, shadowMode: bool) -> vec2f {\n  if (seg.x >= seg.y) { return vec2f(0.0, -1.0); }\n  var t = seg.x;\n  for (var k = 0; k < maxSteps; k++) {\n    let h = cellSDF(ro + rd * t, c, cell);\n    if (shadowMode) { *sh = min(*sh, 9.0 * h.x / max(t, 0.3)); }\n    if (h.x < 0.0012 * t + 0.002) { return vec2f(t, h.y); }\n    t += h.x * 0.88;\n    if (t > seg.y) { break; }\n  }\n  return vec2f(0.0, -1.0);\n}\n\nfn traceCells(ro: vec3f, rd: vec3f, tStart: f32, tEnd: f32, maxCells: i32, maxSteps: i32, sh: ptr<function, f32>, shadowMode: bool, bands: bool) -> Hit {\n  var hit: Hit;\n  hit.t = tEnd;\n  hit.m = -1.0;\n  hit.kind = 0;\n  let dx = safeDir(rd.x);\n  let dz = safeDir(rd.z);\n  let inv = vec2f(1.0 / dx, 1.0 / dz);\n  let stp = vec2i(select(-1, 1, dx > 0.0), select(-1, 1, dz > 0.0));\n  var c = vec2i(floor((ro.xz + rd.xz * tStart) / CS));\n  var tMax = vec2f(\n    ((f32(c.x) + select(0.0, 1.0, stp.x > 0)) * CS - ro.x) * inv.x,\n    ((f32(c.y) + select(0.0, 1.0, stp.y > 0)) * CS - ro.z) * inv.y);\n  let tDelta = abs(inv) * CS;\n  var tPrev = tStart;\n  for (var i = 0; i < maxCells; i++) {\n    let tOut = min(tMax.x, tMax.y);\n    let b0 = min(tOut, tEnd);\n    let cell = cellHead(c);\n    var iv = array<vec2f, 3>(vec2f(1e9, -1e9), vec2f(1e9, -1e9), vec2f(1e9, -1e9));\n    let maxTop = max(cell.top, cell.treeTop);\n    if (maxTop > 0.0) {\n      var s0 = clipY(ro, rd, tPrev, b0, -1.0, maxTop);\n      if (cell.treeTop <= 0.0 && s0.x < s0.y && (cell.fl & 30720) == 0 && ((cell.fl >> 15) & 7) != 3 && cell.typ != 14) {\n        let cen = (vec2f(c) + 0.5) * CS;\n        let t0 = (cen - FOOT - ro.xz) * inv;\n        let t1 = (cen + FOOT - ro.xz) * inv;\n        let tn = min(t0, t1);\n        let tf = max(t0, t1);\n        s0 = vec2f(max(s0.x, max(tn.x, tn.y)), min(s0.y, min(tf.x, tf.y)));\n      }\n      if (s0.x < s0.y) { iv[0] = s0; }\n    }\n    if (bands && cell.typ != 7) {\n      let s1 = clipY(ro, rd, tPrev, b0, -1.0, 2.4);\n      if (s1.x < s1.y) { iv[1] = s1; }\n    }\n    if (bands) {\n      let s2 = clipY(ro, rd, tPrev, b0, AIR_Y - 4.5, AIR_Y + 10.5);\n      if (s2.x < s2.y) { iv[2] = s2; }\n    }\n    if (iv[0].x < 1e8 || iv[1].x < 1e8 || iv[2].x < 1e8) {\n      if (iv[1].x < iv[0].x) { let tmp = iv[0]; iv[0] = iv[1]; iv[1] = tmp; }\n      if (iv[2].x < iv[1].x) { let tmp = iv[1]; iv[1] = iv[2]; iv[2] = tmp; }\n      if (iv[1].x < iv[0].x) { let tmp = iv[0]; iv[0] = iv[1]; iv[1] = tmp; }\n      let full = cellFull(c);\n      // merge the overlapping intervals first, then march them from ONE call site: GPU compilers inline every\n      // call, and traceSeg holds the whole cell distance function (the drift-city skill, \"Compile time\")\n      var seg = array<vec2f, 3>(iv[0], vec2f(1e9, -1e9), vec2f(1e9, -1e9));\n      var ns = 0;\n      for (var k = 1; k < 3; k++) {\n        if (iv[k].x <= seg[ns].y) { seg[ns].y = max(seg[ns].y, iv[k].y); }\n        else if (iv[k].x < 1e8) { ns++; seg[ns] = iv[k]; }\n      }\n      for (var q = 0; q <= ns; q++) {\n        let r = traceSeg(ro, rd, seg[q], c, full, maxSteps, sh, shadowMode);\n        if (r.y >= 0.0) { hit.t = r.x; hit.m = r.y; hit.kind = 2; hit.c = c; return hit; }\n      }\n    }\n    tPrev = tOut;\n    if (tPrev >= tEnd) { break; }\n    if (rd.y > 0.0 && ro.y + rd.y * tPrev > 205.0) { break; }\n    if (tMax.x < tMax.y) { tMax.x += tDelta.x; c.x += stp.x; } else { tMax.y += tDelta.y; c.y += stp.y; }\n  }\n  return hit;\n}\n\nfn traceGiants(ro: vec3f, rd: vec3f, tStart: f32, tEnd: f32, maxSteps: i32, sh: ptr<function, f32>, shadowMode: bool) -> Hit {\n  var hit: Hit;\n  hit.t = tEnd;\n  hit.m = -1.0;\n  hit.kind = 0;\n  let dx = safeDir(rd.x);\n  let dz = safeDir(rd.z);\n  let inv = vec2f(1.0 / dx, 1.0 / dz);\n  let stp = vec2i(select(-1, 1, dx > 0.0), select(-1, 1, dz > 0.0));\n  var c = vec2i(floor((ro.xz + rd.xz * tStart) / BIG));\n  var tMax = vec2f(\n    ((f32(c.x) + select(0.0, 1.0, stp.x > 0)) * BIG - ro.x) * inv.x,\n    ((f32(c.y) + select(0.0, 1.0, stp.y > 0)) * BIG - ro.z) * inv.y);\n  let tDelta = abs(inv) * BIG;\n  let A = dot(rd.xz, rd.xz);\n  var tIn = tStart;\n  for (var i = 0; i < 12; i++) {\n    if (giantHasW(c)) {\n      let top = giantTop(c) + 6.0;\n      let oc = ro.xz - (vec2f(c) + 0.5) * BIG;\n      let B = dot(oc, rd.xz);\n      let C0 = dot(oc, oc) - 80.0 * 80.0;\n      var a = 0.0;\n      var b = -1.0;\n      if (A < 1e-8) {\n        if (C0 < 0.0) { b = tEnd; }\n      } else {\n        let disc = B * B - A * C0;\n        if (disc > 0.0) {\n          let sq = sqrt(disc);\n          a = (-B - sq) / A;\n          b = (-B + sq) / A;\n        }\n      }\n      if (isHive(c) || isFab(c)) { a = tIn; b = min(tMax.x, tMax.y); }\n      a = max(a, tStart);\n      b = min(b, tEnd);\n      if (rd.y < -1e-5) { a = max(a, (top - ro.y) / rd.y); }\n      else if (rd.y > 1e-5) { b = min(b, (top - ro.y) / rd.y); }\n      else if (ro.y > top) { b = -1.0; }\n      if (a < b) {\n        var t = a;\n        for (var k = 0; k < maxSteps; k++) {\n          let h = giantSDF(ro + rd * t, c);\n          if (shadowMode) { *sh = min(*sh, 9.0 * h.x / max(t, 0.5)); }\n          if (h.x < 0.0012 * t + 0.003) {\n            hit.t = t;\n            hit.m = h.y;\n            hit.kind = 3;\n            hit.c = c;\n            return hit;\n          }\n          t += h.x * 0.9;\n          if (t > b) { break; }\n        }\n      }\n    }\n    let tp = min(tMax.x, tMax.y);\n    tIn = tp;\n    if (tp >= tEnd) { break; }\n    if (rd.y > 0.0 && ro.y + rd.y * tp > 350.0) { break; }\n    if (tMax.x < tMax.y) { tMax.x += tDelta.x; c.x += stp.x; } else { tMax.y += tDelta.y; c.y += stp.y; }\n  }\n  return hit;\n}\n\nfn traceScene(ro: vec3f, rd: vec3f, tmax: f32, cells: i32, steps: i32, gsteps: i32, sh: ptr<function, f32>, shadowMode: bool) -> Hit {\n  var tg = 1e9;\n  if (rd.y < -1e-5) { tg = -ro.y / rd.y; }\n  var tEnd = min(tmax, tg);\n  var best: Hit;\n  best.t = tEnd;\n  best.m = -1.0;\n  best.kind = 0;\n  let gh = traceGiants(ro, rd, 0.0, tEnd, gsteps, sh, shadowMode);\n  if (gh.kind == 3) {\n    best = gh;\n    tEnd = gh.t;\n    if (shadowMode) { return best; }\n  }\n  let ch = traceCells(ro, rd, 0.0, tEnd, cells, steps, sh, shadowMode, !noDyn());\n  if (ch.kind == 2) {\n    best = ch;\n  } else if (best.kind == 0 && tg <= tmax) {\n    best.t = tg;\n    best.kind = 1;\n    best.m = 0.0;\n  }\n  return best;\n}\n\nfn bandSDF(p: vec3f, which: i32) -> vec2f {\n  if (which == 1) { return vec2f(airQ(p).x, 14.0); }\n  if (which == 2) { return vec2f(droneQ(p).x, 17.0); }\n  if (which == 3) { return vec2f(chaseQ(p).x, 28.0); }\n  if (which == 4) { return vec2f(carsQ(p).d, 12.0); }\n  return vec2f(pedQ(p).x, 24.0);\n}\n\nfn traceBand(ro: vec3f, rd: vec3f, seg: vec2f, which: i32) -> vec2f {\n  if (seg.x >= seg.y) { return vec2f(0.0, -1.0); }\n  var t = seg.x;\n  for (var k = 0; k < 44; k++) {\n    let h = bandSDF(ro + rd * t, which);\n    if (h.x < select(0.0012, 0.0004, which == 0) * t + 0.002) { return vec2f(t, h.y); }\n    t += max(h.x, 0.01) * 0.9;\n    if (t > seg.y) { break; }\n  }\n  return vec2f(0.0, -1.0);\n}\n\n// Primary rays start at the rasterized proxy distance: no traversal through empty space.\nfn ffLoad(c: vec2i, lvl: i32) -> vec4f {\n  let n = NWI >> u32(lvl);\n  return textureLoad(ffMax, vec2i(((c.x % n) + n) % n, ((c.y % n) + n) % n), lvl);\n}\n\n// smallest s in [0, ds] where a ray (height y0, slope dy) meets a bilinear patch h = (h00, h10, h01, h11)\nfn patchRoot(y0: f32, dy: f32, u0: f32, w0: f32, du: f32, dw: f32, h: vec4f, ds: f32) -> f32 {\n  let B = h.y - h.x;\n  let Cc = h.z - h.x;\n  let D = h.x - h.y - h.z + h.w;\n  let k0 = h.x + B * u0 + Cc * w0 + D * u0 * w0;\n  let k1 = B * du + Cc * dw + D * (u0 * dw + w0 * du);\n  let a = -D * du * dw;\n  let b = dy - k1;\n  let c = y0 - k0;\n  if (c <= 0.0) { return 0.0; }\n  var root = 1e9;\n  if (abs(a) < 1e-9) {\n    if (b < 0.0) { root = -c / b; }\n  } else {\n    let disc = b * b - 4.0 * a * c;\n    if (disc >= 0.0) {\n      let q = -0.5 * (b + select(-sqrt(disc), sqrt(disc), b >= 0.0));\n      let r1 = q / a;\n      let r2 = select(1e9, c / q, abs(q) > 1e-12);\n      let lo = min(r1, r2);\n      let hi = max(r1, r2);\n      if (lo > 0.0) { root = lo; } else if (hi > 0.0) { root = hi; }\n    }\n  }\n  return select(1e9, root, root <= ds);\n}\n\nfn farCell(ro: vec3f, rd: vec3f, t0: f32, t1: f32, c: vec2i, withB: bool) -> f32 {\n  let v00 = terrV(c);\n  let v10 = terrV(c + vec2i(1, 0));\n  let v01 = terrV(c + vec2i(0, 1));\n  let v11 = terrV(c + vec2i(1, 1));\n  let p0 = ro + rd * t0;\n  let u0 = p0.x / CS - f32(c.x);\n  let w0 = p0.z / CS - f32(c.y);\n  let du = rd.x / CS;\n  let dw = rd.z / CS;\n  let ds = t1 - t0;\n  var s = min(patchRoot(p0.y, rd.y, u0, w0, du, dw, vec4f(v00.x, v10.x, v01.x, v11.x), ds),\n              patchRoot(p0.y, rd.y, u0, w0, du, dw, vec4f(v00.y, v10.y, v01.y, v11.y), ds));\n  var kind = 1;\n  if (withB && (t0 >= compactRange || cellHead(c).typ == 7)) {\n    let b = textureLoad(ffBTex, wrapT(c), 0);\n    if (b.x > 0.5) {\n      let cen = (vec2f(c) + 0.5) * CS;\n      let inv = 1.0 / vec3f(safeDir(rd.x), safeDir(rd.y), safeDir(rd.z));\n      let ta = (vec3f(cen.x - b.y, -2.0, cen.y - b.z) - ro) * inv;\n      let tb = (vec3f(cen.x + b.y, b.x, cen.y + b.z) - ro) * inv;\n      let tn = min(ta, tb);\n      let tf = max(ta, tb);\n      let e0 = max(max(tn.x, tn.y), tn.z);\n      let e1 = min(min(tf.x, tf.y), tf.z);\n      if (e0 <= e1 && e1 > t0 && e0 - t0 < s && e0 <= t1) { s = max(e0 - t0, 0.0); kind = 6; }\n    }\n  }\n  if (s > ds) { return -1.0; }\n  gFarKind = kind;\n  return t0 + s;\n}\n\n// Hierarchical walk over the world's height pyramid. withB adds the distant city blocks.\nfn traceFar(ro: vec3f, rd: vec3f, tA: f32, tB: f32, withB: bool) -> FarHit {\n  var fh: FarHit;\n  fh.t = tB;\n  fh.kind = 0;\n  fh.lvl = 0;\n  if (tA >= tB) { return fh; }\n  let dx = safeDir(rd.x);\n  let dz = safeDir(rd.z);\n  let inv = vec2f(1.0 / dx, 1.0 / dz);\n  var t = tA;\n  var lvl = 7;\n  for (var i = 0; i < 120; i++) {\n    if (t >= tB) { break; }\n    let p = ro + rd * t;\n    if (rd.y >= 0.0 && p.y > GMAX) { break; }\n    let sz = CS * f32(1 << u32(lvl));\n    let tc = vec2i(floor(p.xz / sz));\n    let lo = vec2f(tc) * sz;\n    let tx = (select(lo.x, lo.x + sz, dx > 0.0) - ro.x) * inv.x;\n    let tz = (select(lo.y, lo.y + sz, dz > 0.0) - ro.z) * inv.y;\n    let tExit = min(max(min(tx, tz), t), tB);\n    let m = ffLoad(tc, lvl);\n    let mh = select(m.x, m.z, withB);\n    if (min(p.y, ro.y + rd.y * tExit) > mh + 0.02) {\n      t = tExit + 0.01;\n      lvl = min(lvl + 1, 7);\n      continue;\n    }\n    if (m.x - m.y < 0.005 && (!withB || m.z <= m.x + 0.005)) {\n      // a flat stretch of ground or water: hit its plane directly\n      if (rd.y < 0.0) {\n        let tp = (m.x - ro.y) / rd.y;\n        if (tp <= tExit) {\n          fh.t = max(tp, t);\n          fh.kind = 1;\n          fh.c = vec2i(floor((ro.xz + rd.xz * fh.t) / CS));\n          return fh;\n        }\n      }\n      t = tExit + 0.01;\n      lvl = min(lvl + 1, 7);\n      continue;\n    }\n    // distant skyline: stop at coarser tiles far away and treat each as a box as tall as its tallest building\n    let minL = select(0, i32(clamp(floor(log2(max(t, 1.0) / 1600.0)) + 1.0, 0.0, 3.0)), withB);\n    if (lvl > minL) { lvl -= 1; continue; }\n    if (lvl > 0) {\n      if (m.z > m.x + 0.5) {\n        var th = t;\n        if (p.y > m.z && rd.y < 0.0) { th = (m.z - ro.y) / rd.y; }\n        if (th <= tExit) {\n          fh.t = max(th, t);\n          fh.kind = 6;\n          fh.c = tc;\n          fh.lvl = lvl;\n          return fh;\n        }\n        t = tExit + 0.01;\n        lvl = min(lvl + 1, 7);\n        continue;\n      }\n      lvl -= 1;\n      continue;\n    }\n    let th = farCell(ro, rd, t, tExit, tc, withB);\n    if (th >= 0.0) {\n      fh.t = th;\n      fh.kind = gFarKind;\n      fh.c = tc;\n      return fh;\n    }\n    t = tExit + 0.01;\n  }\n  return fh;\n}\n\nfn tracePrimary(ro: vec3f, rd: vec3f, tProxy: f32) -> Hit {\n  var best: Hit;\n  best.t = FARMAX;\n  best.m = -1.0;\n  best.kind = 0;\n  // the ground within the near field: flat city streets, or wild terrain and water\n  let f1 = traceFar(ro, rd, 0.0, TMAX, false);\n  var tEnd = TMAX;\n  if (f1.kind > 0) { best.t = f1.t; best.kind = 1; best.m = 0.0; best.c = f1.c; tEnd = f1.t; }\n  var dummy = 1.0;\n  if (tProxy < tEnd) {\n    let gh = traceGiants(ro, rd, tProxy, tEnd, 64, &dummy, false);\n    if (gh.kind == 3) { best = gh; tEnd = gh.t; }\n    let ch = traceCells(ro, rd, tProxy, tEnd, 110, 44, &dummy, false, false);\n    if (ch.kind == 2) { best = ch; tEnd = ch.t; }\n  }\n  let hd = traceBand(ro, rd, clipY(ro, rd, 0.0, tEnd, DRONE_Y - 1.5, DRONE_Y + 8.5), 2);\n  if (hd.y >= 0.0) {\n    best.t = hd.x; best.m = hd.y; best.kind = 2; best.c = vec2i(floor((ro.xz + rd.xz * hd.x) / CS));\n    tEnd = hd.x;\n  }\n  let hq = traceBand(ro, rd, clipY(ro, rd, 0.0, tEnd, CHASE_Y - 5.0, CHASE_Y + 16.0), 3);\n  if (hq.y >= 0.0) {\n    best.t = hq.x; best.m = hq.y; best.kind = 2; best.c = vec2i(floor((ro.xz + rd.xz * hq.x) / CS));\n    tEnd = hq.x;\n  }\n  let ha = traceBand(ro, rd, clipY(ro, rd, 0.0, tEnd, AIR_Y - 4.5, AIR_Y + 10.5), 1);\n  if (ha.y >= 0.0) {\n    best.t = ha.x; best.m = ha.y; best.kind = 2; best.c = vec2i(floor((ro.xz + rd.xz * ha.x) / CS));\n    tEnd = ha.x;\n  }\n  let tbl = traceBlimp(ro, rd, tEnd);\n  if (tbl >= 0.0) { best.t = tbl; best.m = 29.0; best.kind = 4; best.c = vec2i(0); tEnd = tbl; }\n  let tbw = traceBubble(ro, rd, tEnd);\n  if (tbw.x >= 0.0) { best.t = tbw.x; best.m = tbw.y; best.kind = 8; best.c = vec2i(0); tEnd = tbw.x; }\n  let tts = tubeStructTrace(ro, rd, tEnd);\n  if (tts.x >= 0.0) { best.t = tts.x; best.m = tts.y; best.kind = 7; best.c = vec2i(floor((ro.xz + rd.xz * tts.x) / CS)); tEnd = tts.x; }\n  let tsh = traceShips(ro, rd, tEnd);\n  if (tsh.x >= 0.0) { best.t = tsh.x; best.m = 70.0; best.kind = 4; best.c = vec2i(i32(tsh.y) + 1, 0); tEnd = tsh.x; }\n  let tbb = traceBalloons(ro, rd, tEnd);\n  if (tbb >= 0.0) { best.t = tbb; best.m = 47.0; best.kind = 5; tEnd = tbb; }\n  let hv = traceBand(ro, rd, clipY(ro, rd, 0.0, tEnd, TUBE_Y - 4.5, TUBE_Y + 5.0), 4);\n  if (hv.y >= 0.0) {\n    best.t = hv.x; best.m = hv.y; best.kind = 2; best.c = vec2i(floor((ro.xz + rd.xz * hv.x) / CS));\n    tEnd = hv.x;\n  }\n  // walkers only near the camera: further out they are sub-pixel, and the loosened hit test would turn their\n  // walking rings into coloured outlines around the blocks\n  let hc = traceBand(ro, rd, clipY(ro, rd, 0.0, min(tEnd, 150.0), -1.0, 4.7), 0);\n  if (hc.y >= 0.0) {\n    best.t = hc.x; best.m = hc.y; best.kind = 2; best.c = vec2i(floor((ro.xz + rd.xz * hc.x) / CS));\n  }\n  // beyond the near field: the rest of the city as simple blocks, and the land and sea around it\n  if (best.kind == 0) {\n    let f2 = traceFar(ro, rd, TMAX, FARMAX, true);\n    if (f2.kind > 0) { best.t = f2.t; best.kind = select(1, 6, f2.kind == 6); best.m = select(0.0, 50.0 + f32(f2.lvl), f2.kind == 6); best.c = f2.c; }\n  }\n  return best;\n}\n\nfn terrNormal(p: vec3f) -> vec3f {\n  let m0 = ffLoad(vec2i(floor(p.xz / CS)), 0);\n  if (m0.x - m0.y < 0.005) { return vec3f(0.0, 1.0, 0.0); }\n  let e = 13.0;\n  let hx0 = surfH(terrAt(p.xz - vec2f(e, 0.0)));\n  let hx1 = surfH(terrAt(p.xz + vec2f(e, 0.0)));\n  let hz0 = surfH(terrAt(p.xz - vec2f(0.0, e)));\n  let hz1 = surfH(terrAt(p.xz + vec2f(0.0, e)));\n  return normalize(vec3f(hx0 - hx1, 2.0 * e, hz0 - hz1));\n}\n\nfn sdfFor(p: vec3f, kind: i32, c: vec2i, cell: Cell) -> f32 {\n  if (kind == 3) { return giantSDF(p, c).x; }\n  if (kind == 4) { if (c.x > 0) { return shipSDF(p, c.x - 1).x; } return blimpSDF(p); }\n  if (kind == 7) { return tubeStructSDF(p).x; }\n  if (kind == 8) { return bubbleSDF(p).x; }\n  return cellSDF(p, c, cell).x;\n}\n\n// the normals that need no distance samples (terrain, balloons, far blocks, ...); w = 1 when handled here\nfn specialNormal(p: vec3f, hit: Hit) -> vec4f {\n  if (hit.kind == 1) { return vec4f(terrNormal(p), 1.0); }\n  if (hit.kind == 5) {\n    var bi = 0;\n    var bd = 1e9;\n    for (var i = 0; i < 3; i++) { let dd = length(p - ev.balloon[i].xyz); if (ev.balloon[i].w >= 0.0 && dd < bd) { bd = dd; bi = i; } }\n    let q = p - ev.balloon[bi].xyz;\n    let e = 0.05;\n    return vec4f(normalize(vec3f(balloonSDF(q + vec3f(e, 0.0, 0.0)) - balloonSDF(q - vec3f(e, 0.0, 0.0)), balloonSDF(q + vec3f(0.0, e, 0.0)) - balloonSDF(q - vec3f(0.0, e, 0.0)), balloonSDF(q + vec3f(0.0, 0.0, e)) - balloonSDF(q - vec3f(0.0, 0.0, e)))), 1.0);\n  }\n  if (hit.kind == 6 && hit.m > 50.5) {\n    let lv = i32(hit.m + 0.5) - 50;\n    let sz = CS * f32(1 << u32(lv));\n    if (p.y >= ffLoad(hit.c, lv).z - 0.3) { return vec4f(vec3f(0.0, 1.0, 0.0), 1.0); }\n    let lo = vec2f(hit.c) * sz;\n    let dd = vec4f(abs(p.x - lo.x), abs(p.x - lo.x - sz), abs(p.z - lo.y), abs(p.z - lo.y - sz));\n    let mn = min(min(dd.x, dd.y), min(dd.z, dd.w));\n    if (mn == dd.x) { return vec4f(vec3f(-1.0, 0.0, 0.0), 1.0); }\n    if (mn == dd.y) { return vec4f(vec3f(1.0, 0.0, 0.0), 1.0); }\n    if (mn == dd.z) { return vec4f(vec3f(0.0, 0.0, -1.0), 1.0); }\n    return vec4f(vec3f(0.0, 0.0, 1.0), 1.0);\n  }\n  if (hit.kind == 6) {\n    let b = textureLoad(ffBTex, wrapT(hit.c), 0);\n    let cen = (vec2f(hit.c) + 0.5) * CS;\n    let q = vec3f(p.x - cen.x, p.y - b.x * 0.5, p.z - cen.y) / vec3f(b.y, b.x * 0.5 + 1.0, b.z);\n    let aq = abs(q);\n    if (aq.y > aq.x && aq.y > aq.z) { return vec4f(vec3f(0.0, sign(q.y), 0.0), 1.0); }\n    if (aq.x > aq.z) { return vec4f(vec3f(sign(q.x), 0.0, 0.0), 1.0); }\n    return vec4f(vec3f(0.0, 0.0, sign(q.z)), 1.0);\n  }\n  return vec4f(0.0);\n}\n\n// The surface normal (a tetrahedral gradient) and, when wantAO, the ambient occlusion (steps out along that\n// normal), from ONE loop with ONE sdfFor call: GPU compilers inline every call, and sdfFor holds the whole cell,\n// giant and ship distance functions. The occlusion now steps along the geometric normal, before the surface's\n// bump and ripples (it used the bumped one when it was its own function). Returns (normal, occlusion).\nfn normalAO(p: vec3f, hit: Hit, wantAO: bool) -> vec4f {\n  let sp = specialNormal(p, hit);\n  var n = sp.xyz;\n  var aoKind = hit.kind;\n  var aoC = hit.c;\n  if (aoKind == 1) { aoC = vec2i(floor(p.xz / CS)); aoKind = 2; }\n  var cellN: Cell;\n  if (hit.kind == 2) { cellN = cellFull(hit.c); }\n  var cellA = cellN;\n  if (aoKind == 2 && hit.kind != 2) { cellA = cellFull(aoC); }\n  let e = max(0.0012 * hit.t, 0.002);\n  let nIt = select(4, 5, u.frame < -1.0);\n  let nA = select(3, 4, u.frame < -1.0);\n  var nn = vec3f(0.0);\n  var occ = 0.0;\n  var w = 1.0;\n  let i0 = select(0, nIt, sp.w > 0.5);\n  let i1 = nIt + select(0, nA, wantAO);\n  for (var i = i0; i < i1; i++) {\n    let ao = i >= nIt;\n    if (ao && i == nIt && sp.w < 0.5) { n = normalize(nn); }\n    let k = vec3f(select(-1.0, 1.0, i == 0 || i == 3), select(-1.0, 1.0, i >= 2), select(-1.0, 1.0, i == 1 || i == 3));\n    let j = i - nIt + 1;\n    let h = 0.25 + 0.55 * f32(j * j);\n    var q = p + k * e;\n    var kd = hit.kind;\n    var cc = hit.c;\n    var cl = cellN;\n    if (ao) { q = p + n * h; kd = aoKind; cc = aoC; cl = cellA; }\n    let d = sdfFor(q, kd, cc, cl);\n    if (ao) { occ += max(h - d, 0.0) / h * w; w *= 0.65; } else { nn += k * d; }\n  }\n  if (sp.w < 0.5 && !wantAO) { n = normalize(nn); }\n  return vec4f(n, clamp(1.0 - occ * 0.55, 0.0, 1.0));\n}\n\n// ---------- look ----------\nfn glowColor(p: vec3f) -> vec3f {\n  let k = vnoise(p.xz / 500.0, 11);\n  return mix(vec3f(0.3, 0.85, 1.0), vec3f(0.72, 0.48, 1.0), smoothstep(0.35, 0.65, k));\n}\n\nfn skyCol(rd: vec3f) -> vec3f {\n  let sh = max(rd.y, 0.0);\n  var col = mix(u.skyHor, u.skyTop, pow(sh, 0.5));\n  // Titan's detached haze layer: a bright band hanging just above the horizon\n  col += u.skyHor * 0.3 * exp(-abs(rd.y - 0.07) * 28.0) + u.fogCol * 0.15 * exp(-abs(rd.y - 0.2) * 12.0);\n  let sd = max(dot(rd, u.sunDir), 0.0);\n  col += u.sunCol * (0.07 * pow(sd, 5.0) + 0.25 * pow(sd, 64.0));\n  col += u.sunCol * smoothstep(0.99955, 0.99975, sd) * 10.0 * (1.0 - u.stars);\n  if (rd.y > 0.0) {\n    let cp = rd.xz / (rd.y + 0.12) * 0.8 + vec2f(u.p6, u.p7) * 0.0012;\n    let n = vnoise(cp * 1.3, 41) * 0.6 + vnoise(cp * 3.1, 42) * 0.3 + vnoise(cp * 7.3, 43) * 0.1;\n    let cov = smoothstep(0.55, 0.82, n) * smoothstep(0.02, 0.3, rd.y);\n    let lit = u.skyHor * 0.75 + u.sunCol * 0.1 * (0.4 + pow(sd, 4.0));\n    col = mix(col, lit, cov * 0.55);\n    if (u.stars > 0.01) {\n      let sp = rd.xz / (rd.y + 0.25) * 240.0;\n      let id = floor(sp);\n      let hs = hsh(i32(id.x), i32(id.y), 90);\n      if (hs > 0.994) {\n        let f = sp - id - 0.5;\n        col += vec3f(0.9, 0.93, 1.0) * u.stars * (1.0 - cov) * smoothstep(0.3, 0.0, length(f)) * (hs - 0.994) * 300.0 * smoothstep(0.0, 0.3, rd.y);\n      }\n    }\n  }\n  return skyExtras(rd, col);\n}\n\nfn hue3(h: f32) -> vec3f { return clamp(abs(fract(vec3f(h) + vec3f(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, vec3f(0.0), vec3f(1.0)); }\n\nfn skyExtras(rd: vec3f, colIn: vec3f) -> vec3f {\n  var c = colIn;\n  let alpha = mix(0.72, 0.97, u.stars);\n  // Saturn, where this landing site's position on Titan puts it. Titan orbits in the ring plane, so from here the\n  // rings are seen almost exactly edge-on: a thin bright line through the disc, and a dark shadow band across it.\n  let pd = ev.sat.xyz;\n  let R = ev.sat.w;\n  let cz = dot(rd, pd);\n  if (R > 0.0 && cz > 0.9) {\n    c += vec3f(1.0, 0.78, 0.45) * 0.06 * exp(-(1.0 - cz) * 60.0);\n    let e1 = normalize(cross(pd, vec3f(0.0, 1.0, 0.0)));\n    let e2 = cross(e1, pd);\n    let q = vec2f(dot(rd, e1), dot(rd, e2)) / cz;\n    let nR = ev.ringN.xyz;\n    let Dk = ev.ringN.w;\n    let Cs = pd * Dk;\n    let satRkm = Dk * R;\n    // Saturn's globe, flattened by 10 per cent along its axis (the ring normal)\n    let axis = normalize(vec2f(dot(nR, e1), dot(nR, e2)));\n    let qa = vec2f(dot(q, vec2f(axis.y, -axis.x)), dot(q, axis) / 0.902);\n    let r2 = dot(qa, qa) / (R * R);\n    var ringA = 0.0;\n    var ringC = vec3f(0.0);\n    // the ring line: where the ray passes closest to Saturn, how far is it from the ring plane\n    let tc = dot(Cs, rd);\n    let pc = rd * tc - Cs;\n    let yoff = dot(pc, nR);\n    let rr = length(pc - nR * yoff) / satRkm;\n    let pixA = u.fov * 2.0 / u.res.y;\n    let wy = abs(yoff) / max(tc * pixA, 1.0);\n    var tau = 0.0;\n    if (rr > 1.239 && rr < 2.27) { tau = select(select(0.55, 1.8, rr < 1.951), 0.08, rr < 1.527); if (rr > 1.951 && rr < 2.025) { tau = 0.08; } }\n    ringA = (1.0 - exp(-tau * 3.0)) * sstepJ(1.5, 0.0, wy) * 0.8;\n    ringC = vec3f(0.9, 0.82, 0.66) * (0.35 + 0.65 * sstepJ(-0.2, 0.3, u.sunDir.y + 0.3));\n    let alpha2 = mix(0.72, 0.97, u.stars);\n    if (r2 < 1.0) {\n      let n = vec3f(qa / R, -sqrt(1.0 - r2));\n      let sl = vec3f(dot(u.sunDir, e1), dot(u.sunDir, e2), dot(u.sunDir, pd));\n      let lit = clamp(dot(n, -sl) * 0.9 + 0.35, 0.08, 1.0);\n      let lat = qa.y / R + 0.12 * vnoise(vec2f(qa.x / R * 3.0, qa.y / R * 9.0), 98);\n      var pc2 = mix(vec3f(0.95, 0.84, 0.64), vec3f(0.8, 0.5, 0.32), 0.5 + 0.5 * sin(lat * 13.0));\n      pc2 = mix(pc2, vec3f(0.97, 0.9, 0.72), sstepJ(0.2, 0.0, abs(lat)) * 0.5);\n      // the rings' shadow falls in a band on the side away from the sun\n      let sb = qa.y / R + sign(dot(u.sunDir, nR)) * 0.28;\n      pc2 *= 1.0 - 0.6 * sstepJ(0.09, 0.03, abs(sb));\n      c = mix(c, pc2 * lit * (0.65 + 0.35 * sqrt(1.0 - r2)), alpha2);\n    }\n    // the near half of the ring line crosses in front of the disc\n    if (r2 >= 1.0 || dot(pc, cross(e1, e2)) > 0.0) { c = mix(c, ringC, ringA * alpha2); }\n  }\n  // two terraformed moons, lit from within, glowing through the haze\n  for (var mi = 0; mi < 2; mi++) {\n    let md = select(ev.moonA.xyz, ev.moonB.xyz, mi == 1);\n    let mc = select(vec3f(0.3, 1.0, 0.88), vec3f(1.0, 0.42, 0.62), mi == 1);\n    let mr = select(ev.moonA.w, ev.moonB.w, mi == 1);\n    let dm = dot(rd, md);\n    if (dm > 0.85) {\n      let ang = acos(min(dm, 1.0));\n      c += mc * (0.06 * exp(-ang * 10.0) + 0.3 * exp(-ang * 55.0)) * (0.55 + 0.45 * u.stars);\n      if (ang < mr) {\n        let e1 = normalize(cross(md, vec3f(0.0, 1.0, 0.0)));\n        let e2 = cross(e1, md);\n        let q = vec2f(dot(rd, e1), dot(rd, e2)) / mr;\n        let r2 = min(dot(q, q), 1.0);\n        let pat = vnoise(q * 3.0, 99 + mi) * 0.6 + vnoise(q * 9.0, 101) * 0.4;\n        c = mix(c, mc * (1.2 + 1.3 * pat) * (0.7 + 0.3 * sqrt(1.0 - r2)), 0.96);\n      }\n    }\n  }\n  if (rd.y > 0.0) {\n    // aurora curtains to the north on some nights\n    if (ev.sky.x > 0.01 && u.stars > 0.2) {\n      let az = atan2(rd.x, -rd.z);\n      var a = vec3f(0.0);\n      for (var i = 0; i < 3; i++) {\n        let fi = f32(i);\n        let curtain = vnoise(vec2f(az * 3.0 + fi * 1.7 + u.time * 0.02, fi), 91 + i);\n        let wave = rd.y - (0.1 + 0.07 * fi + 0.06 * vnoise(vec2f(az * 5.0 - u.time * 0.05, fi * 3.0), 94 + i));\n        let band = sstepJ(-0.015, 0.0, wave) * exp(-max(wave, 0.0) * 8.0);\n        let rays = 0.55 + 0.45 * vnoise(vec2f(az * 70.0, u.time * 0.3 + fi), 97);\n        a += mix(vec3f(0.1, 1.0, 0.45), vec3f(0.75, 0.2, 1.0), clamp(max(wave, 0.0) * 5.0 + fi * 0.2, 0.0, 1.0)) * band * rays * curtain * curtain;\n      }\n      c += a * ev.sky.x * u.stars * sstepJ(-0.2, 0.6, -rd.z) * 0.6;\n    }\n    // shooting star\n    if (ev.meteorA.w >= 0.0 && ev.meteorA.w < ev.meteorB.w) {\n      let f = ev.meteorA.w / ev.meteorB.w;\n      let a = normalize(mix(ev.meteorA.xyz, ev.meteorB.xyz, max(f - 0.3, 0.0)));\n      let b = normalize(mix(ev.meteorA.xyz, ev.meteorB.xyz, f));\n      let ab = b - a;\n      let t = clamp(dot(rd - a, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);\n      let d = length(rd - (a + ab * t));\n      c += vec3f(0.85, 0.95, 1.0) * exp(-d * d / 3e-6) * t * t * sin(3.1416 * f) * 2.5 * max(u.stars, 0.15);\n    }\n  }\n  // rainbow opposite the sun after rain\n  if (ev.sky.y > 0.01 && u.sunDir.y > 0.02 && rd.y > -0.02) {\n    let x = (acos(clamp(dot(rd, -u.sunDir), -1.0, 1.0)) - 0.855) / 0.04;\n    if (abs(x) < 1.0) { c += hue3(0.75 * (1.0 - (x + 1.0) * 0.5)) * (1.0 - x * x) * ev.sky.y * 0.3; }\n  }\n  return c;\n}\n\n// fireworks over the neon districts: sparks on expanding, drooping shells\nfn fireworksFx(ro: vec3f, rd: vec3f, tHit: f32) -> vec3f {\n  var add = vec3f(0.0);\n  for (var i = 0; i < 3; i++) {\n    let f = ev.fw[i];\n    if (f.w < 0.0 || f.w > 3.2) { continue; }\n    let age = f.w;\n    let fc = ev.fwCol[i];\n    let c = f.xyz - vec3f(0.0, 2.2 * age * age, 0.0);\n    let r = fc.w * (1.0 - exp(-age * 2.6));\n    let fade = exp(-age * 1.2) * (1.0 - sstepJ(2.6, 3.2, age));\n    let oc = ro - c;\n    let b = dot(oc, rd);\n    let disc = b * b - (dot(oc, oc) - r * r);\n    if (disc > 0.0) {\n      let sq = sqrt(disc);\n      for (var j = 0; j < 2; j++) {\n        let t = -b + select(-sq, sq, j == 1);\n        if (t <= 0.0 || t >= tHit) { continue; }\n        let dir = normalize(ro + rd * t - c);\n        let th = acos(clamp(dir.y, -1.0, 1.0)) / 0.21;\n        let ph = atan2(dir.z, dir.x) / 0.21;\n        let cell = vec2f(floor(th), floor(ph));\n        let hs = hsh(i32(cell.x) + i * 57, i32(cell.y), 110);\n        if (hs < 0.5) { continue; }\n        let fp = vec2f(th, ph) - cell - 0.5 - (vec2f(hsh(i32(cell.x), i32(cell.y), 111), hsh(i32(cell.x), i32(cell.y), 112)) - 0.5) * 0.5;\n        let spark = exp(-dot(fp, fp) * 30.0) * (0.7 + 0.3 * sin(u.time * 30.0 + hs * 50.0));\n        add += fc.rgb * spark * fade * 3.0 * (0.5 + 0.5 * f32(j));\n      }\n    }\n    let tc = dot(c - ro, rd);\n    if (tc > 0.0 && tc < tHit) {\n      let dc = length(ro + rd * tc - c);\n      add += fc.rgb * exp(-dc * dc / (r * r + 1.0) * 2.0) * fade * 0.12;\n    }\n  }\n  return add;\n}\n\n// a rocket launch from a spaceport pad: engine glow climbing on a widening smoke column\nfn launchFx(ro: vec3f, rd: vec3f, tHit: f32, colIn: vec3f) -> vec3f {\n  var col = colIn;\n  let age = ev.launch.w;\n  if (age < 0.0 || age > 95.0) { return col; }\n  let pad = ev.launch.xyz;\n  let climb = max(age - 4.0, 0.0);\n  let top = pad.y + 30.0 + 2.2 * climb * climb;\n  let fade = 1.0 - sstepJ(70.0, 95.0, age);\n  let dr = vec2f(0.8, 0.6);\n  // the plume bends downrange as it climbs (gravity turn)\n  var off = 0.0;\n  var tl = 0.0;\n  var y = 0.0;\n  for (var it = 0; it < 2; it++) {\n    let w = ro.xz - pad.xz - dr * off;\n    tl = -dot(w, rd.xz) / max(dot(rd.xz, rd.xz), 1e-6);\n    y = ro.y + rd.y * tl;\n    off = 0.00018 * max(y - pad.y, 0.0) * max(y - pad.y, 0.0);\n  }\n  if (tl > 0.0 && tl < tHit && y > pad.y && y < top) {\n    let dxz = length(ro.xz + rd.xz * tl - pad.xz - dr * off);\n    let k = clamp((top - y) / (top - pad.y + 1.0), 0.0, 1.0);\n    let wid = 6.0 + 34.0 * k * sstepJ(0.0, 40.0, age) + 20.0 * sstepJ(0.2, 0.0, (y - pad.y) / 200.0);\n    let billow = 0.75 + 0.25 * vnoise(vec2f(y * 0.05, age * 0.2), 113);\n    let a = exp(-(dxz * dxz) / (wid * wid)) * 0.55 * billow * fade * (1.0 - 0.5 * k * sstepJ(40.0, 90.0, age));\n    let sunLit = sstepJ(-0.1, 0.3, u.sunDir.y);\n    let lit = vec3f(0.8, 0.78, 0.76) * (0.12 + 0.6 * sunLit) + vec3f(1.0, 0.45, 0.15) * exp(-(top - y) / 50.0) * 0.9;\n    col = mix(col, lit, clamp(a, 0.0, 0.85));\n  }\n  let fy = top - 6.0 - pad.y;\n  let fp = pad + vec3f(dr.x * 0.00018 * fy * fy, fy, dr.y * 0.00018 * fy * fy);\n  let tp = dot(fp - ro, rd);\n  if (tp > 0.0 && tp < tHit) {\n    let d = length(ro + rd * tp - fp) / max(tp, 1.0);\n    col += vec3f(1.0, 0.72, 0.35) * (exp(-d * d / 2e-5) * 6.0 + exp(-d * d / 6e-4) * 0.35) * sstepJ(3.0, 5.0, age) * fade;\n  }\n  return col;\n}\n\nfn balloonSDF(q: vec3f) -> f32 {\n  var d = sdEll(q, vec3f(8.0, 9.5, 8.0));\n  d = min(d, sdCone(q - vec3f(0.0, -12.5, 0.0), 5.2, 3.0, 5.0 + 3.5));\n  d = min(d, sdSeg(q, vec3f(3.0, -9.0, 0.0), vec3f(1.0, -13.0, 0.0)) - 0.05);\n  d = min(d, sdSeg(q, vec3f(-3.0, -9.0, 0.0), vec3f(-1.0, -13.0, 0.0)) - 0.05);\n  return min(d, sdBox(q - vec3f(0.0, -13.6, 0.0), vec3f(1.1, 0.8, 1.1)));\n}\n\n// hot-air balloons drifting over the wild land by day\nfn traceBalloons(ro: vec3f, rd: vec3f, tEnd: f32) -> f32 {\n  var best = -1.0;\n  for (var i = 0; i < 3; i++) {\n    let b = ev.balloon[i];\n    if (b.w < 0.0) { continue; }\n    let oc = (ro - b.xyz - vec3f(0.0, -3.0, 0.0)) / vec3f(9.0, 13.5, 9.0);\n    let dr = rd / vec3f(9.0, 13.5, 9.0);\n    let A = dot(dr, dr);\n    let B = dot(oc, dr);\n    let h = B * B - A * (dot(oc, oc) - 1.0);\n    if (h < 0.0) { continue; }\n    var t = max((-B - sqrt(h)) / A, 0.0);\n    let t1 = min((-B + sqrt(h)) / A, tEnd);\n    for (var k = 0; k < 40; k++) {\n      if (t > t1) { break; }\n      let d = balloonSDF(ro + rd * t - b.xyz);\n      if (d < 0.02 * (1.0 + t * 0.01)) { if (best < 0.0 || t < best) { best = t; } break; }\n      t += max(d * 0.85, 0.05);\n    }\n  }\n  return best;\n}\n\nfn fogApply(col: vec3f, ro: vec3f, rd: vec3f, tIn: f32) -> vec3f {\n  let f = fogParts(ro, rd, tIn);\n  return col * f.w + f.xyz;\n}\n// The fog is an affine blend: fogApply(x) = x * w + xyz. The scene pass needs both parts for every segment, and\n// used to call fogApply twice (with black and with white) to get them; this computes them once.\nfn fogParts(ro: vec3f, rd: vec3f, tIn: f32) -> vec4f {\n  // the Warmhouse holds clear Earth air: the part of the ray inside it adds no haze\n  let bq = ro - bubbleC();\n  let bb = dot(bq, rd);\n  let bh = bb * bb - (dot(bq, bq) - BUB_R * BUB_R);\n  var t = tIn;\n  if (bh > 0.0) { t = tIn - max(min(-bb + sqrt(bh), tIn) - max(-bb - sqrt(bh), 0.0), 0.0); }\n  let b = 0.012;\n  let k = rd.y * b;\n  let tt = max(t - 35.0, 0.0) / (1.0 + max(t - 2000.0, 0.0) / 9000.0);\n  // below 5 m under the datum (pits, deep valleys) the fog stops thickening: integrate it linearly from there\n  let tA = select(tt, min(tt, (max(ro.y, 0.0) + 5.0) / max(-rd.y, 1e-5)), rd.y < 0.0);\n  var fy = tt;\n  if (abs(k) > 1e-5) { fy = (1.0 - exp(-tA * k)) / k + max(tt - tA, 0.0) * exp(-tA * k); }\n  let amt = 1.0 - exp(-u.fogDen * exp(-max(ro.y, 0.0) * b) * fy);\n  let sunAmt = pow(max(dot(rd, u.sunDir), 0.0), 8.0);\n  let fc = mix(u.fogCol, u.fogCol * 0.6 + u.sunCol * 0.22, sunAmt);\n  let a1 = clamp(amt, 0.0, 1.0);\n  // neon-lit smog hugging the streets at night, thickest in the neon districts\n  let b2 = 0.045;\n  let k2 = rd.y * b2;\n  var fy2 = tt;\n  if (abs(k2) > 1e-5) { fy2 = (1.0 - exp(-tA * k2)) / k2 + max(tt - tA, 0.0) * exp(-tA * k2); }\n  let sp2 = ro.xz + rd.xz * min(t, 200.0);\n  let neon = clamp(ev.sky.z * (0.7 + 0.6 * vnoise(sp2 / 350.0, 33)), 0.0, 1.0);\n  let smogAmt = 1.0 - exp(-0.02 * u.windows * (0.3 + neon) * exp(-max(ro.y, 0.0) * b2) * fy2);\n  let smogCol = mix(vec3f(0.22, 0.07, 0.25), vec3f(0.06, 0.2, 0.26), vnoise(sp2 / 140.0, 34)) * (0.4 + 0.6 * neon);\n  let a2 = clamp(smogAmt, 0.0, 0.7);\n  // mix(mix(x, fc, a1), smogCol, a2) = x * (1 - a1)(1 - a2) + fc * a1 (1 - a2) + smogCol * a2\n  return vec4f(fc * a1 * (1.0 - a2) + smogCol * a2, (1.0 - a1) * (1.0 - a2));\n}\n\n// ---------- neon text ----------\nfn glyphBit(g: u32, x: i32, y: i32) -> f32 {\n  if (x < 0 || x > 4 || y < 0 || y > 6) { return 0.0; }\n  let v = tb.glyph[g >> 1u];\n  let bit = u32(y * 5 + x);\n  let odd = (g & 1u) == 1u;\n  var w = select(v.x, v.z, odd);\n  if (bit >= 32u) { w = select(v.y, v.w, odd); }\n  return f32((w >> (bit & 31u)) & 1u);\n}\n\n// q is in glyph pixels: x to the right, y downward from the top of the first character.\n// a centred line of up to four words (word ids, -1 for none); q.x from the line's centre, q.y down from its top,\n// in glyph units (6 per character)\nfn lineText(L: vec4i, q: vec2f) -> f32 {\n  var total = 0.0;\n  for (var i = 0; i < 4; i++) { if (L[i] < 0) { break; } total += f32(tb.word[L[i]].z) * 6.0 + select(0.0, 6.0, i > 0); }\n  var x = q.x + total * 0.5;\n  var r = 0.0;\n  for (var i = 0; i < 4; i++) {\n    if (L[i] < 0) { break; }\n    if (i > 0) { x -= 6.0; }\n    let wl = f32(tb.word[L[i]].z) * 6.0;\n    if (x >= 0.0 && x < wl) { r = neonText(u32(L[i]), vec2f(x, q.y), false); }\n    x -= wl;\n  }\n  return r;\n}\n// the posters on the megatower screens: the government's emigration campaign, the Org's notices, the cult's graffiti\nfn posterLine(pk: i32, l: i32) -> vec4i {\n  switch pk {\n    case 0: { switch l { case 0: { return vec4i(20, 21, 22, -1); } case 1: { return vec4i(23, 24, 25, -1); } case 2: { return vec4i(26, 27, 28, -1); } default: { return vec4i(34, 35, 36, -1); } } }\n    case 1: { switch l { case 0: { return vec4i(29, -1, -1, -1); } case 1: { return vec4i(26, 30, -1, -1); } case 2: { return vec4i(31, 32, -1, -1); } default: { return vec4i(33, -1, -1, -1); } } }\n    case 2: { switch l { case 0: { return vec4i(24, 37, -1, -1); } case 1: { return vec4i(39, -1, -1, -1); } case 2: { return vec4i(43, -1, -1, -1); } default: { return vec4i(38, -1, -1, -1); } } }\n    case 3: { switch l { case 0: { return vec4i(40, -1, -1, -1); } case 1: { return vec4i(41, -1, -1, -1); } default: { return vec4i(42, -1, -1, -1); } } }\n    // the Hive's own boards and the tokes trade (words 44 on, see tables.js)\n    case 4: { switch l { case 0: { return vec4i(52, 53, -1, -1); } case 1: { return vec4i(61, 67, -1, -1); } default: { return vec4i(59, 51, -1, -1); } } }\n    case 5: { switch l { case 0: { return vec4i(47, 44, -1, -1); } case 1: { return vec4i(65, 56, -1, -1); } default: { return vec4i(64, 46, -1, -1); } } }\n    case 6: { switch l { case 0: { return vec4i(62, 55, -1, -1); } case 1: { return vec4i(60, 54, -1, -1); } default: { return vec4i(63, 58, -1, -1); } } }\n    // emigration, second wave: LEAVE TITAN / PASSAGE PAID / BOOK NOW; YOUR FUTURE / IS EARTH / SEATS LEFT;\n    // GO HOME / TO EARTH / SHIPS DAILY\n    case 7: { switch l { case 0: { return vec4i(68, 69, -1, -1); } case 1: { return vec4i(81, 82, -1, -1); } default: { return vec4i(77, 58, -1, -1); } } }\n    case 8: { switch l { case 0: { return vec4i(78, 79, -1, -1); } case 1: { return vec4i(80, 34, -1, -1); } default: { return vec4i(75, 76, -1, -1); } } }\n    case 9: { switch l { case 0: { return vec4i(70, 71, -1, -1); } case 1: { return vec4i(72, 34, -1, -1); } default: { return vec4i(73, 74, -1, -1); } } }\n    // work: WORK FROM BED / SIGN OFF / ORG APPROVED; EXO HIRE / HEAVY LIFT / LEGAL JOBS\n    case 10: { switch l { case 0: { return vec4i(83, 84, 66, -1); } case 1: { return vec4i(85, 86, -1, -1); } default: { return vec4i(37, 88, -1, -1); } } }\n    // the Asters' words in katakana: O TAWA MUN (go to the stars) / KON SELI (warm air) / JAN SUNO (people of the sun). Words 95 and 96 (the language's own name) are not shown anywhere: owner, September 2026\n    case 12: { switch l { case 0: { return vec4i(97, 98, 99, -1); } case 1: { return vec4i(100, 101, -1, -1); } default: { return vec4i(102, 105, -1, -1); } } }\n    default: { switch l { case 0: { return vec4i(89, 90, -1, -1); } case 1: { return vec4i(91, 92, -1, -1); } default: { return vec4i(93, 87, -1, -1); } } }\n  }\n}\n// which poster a screen shows, from a hash: emigration half the time (0, 1, 7, 8, 9), the tokes trade (4-6),\n// work (10, 11), the Asters' katakana (12), the cult's graffiti (2, 3)\nfn posterPick(h: f32) -> i32 {\n  if (h < 0.5) { return array<i32, 5>(0, 1, 7, 8, 9)[min(i32(h * 10.0), 4)]; }\n  if (h < 0.7) { return 4 + min(i32((h - 0.5) / 0.2 * 3.0), 2); }\n  if (h < 0.83) { return select(10, 11, h > 0.77); }\n  if (h < 0.92) { return 12; }\n  return select(2, 3, h > 0.96);\n}\nfn isEmig(pk: i32) -> bool { return pk <= 1 || (pk >= 7 && pk <= 9); }\n// a poster's look: uv in -1..1 across the panel, txt the lettering (0..1)\nfn posterLook(pk: i32, uv: vec2f, txt: f32) -> vec3f {\n  if (isEmig(pk)) {\n    // the government's campaign: deep blue, a red band, white letters, and a small Earth, blue and green\n    let band = sstepJ(-0.68, -0.72, uv.y);\n    var e = mix(mix(vec3f(0.03, 0.07, 0.24), vec3f(0.08, 0.16, 0.42), 0.5 + 0.5 * uv.y), vec3f(0.55, 0.05, 0.06), band);\n    let ed = length(uv - vec2f(0.72, 0.78)) / 0.16;\n    if (ed < 1.0) {\n      let land = step(0.55, vnoise(vec2f(uv.x * 9.0 + u.time * 0.05, uv.y * 9.0), 571));\n      e = mix(vec3f(0.1, 0.35, 0.9), vec3f(0.25, 0.6, 0.2), land) * (0.5 + 0.5 * sqrt(1.0 - ed * ed));\n    }\n    return e + vec3f(1.0, 0.97, 0.9) * txt;\n  }\n  if (pk >= 4 && pk <= 6) {\n    // the tokes trade: loud, flashing, never subtle\n    let fl2 = step(0.5, fract(u.time * 1.7));\n    return mix(vec3f(0.5, 0.0, 0.35), vec3f(0.95, 0.75, 0.0), fl2 * step(0.0, uv.y)) + mix(vec3f(1.0, 0.95, 0.2), vec3f(1.0, 0.2, 0.8), fl2) * txt * 1.3;\n  }\n  if (pk == 10) {\n    // the Org's sign-off jobs: a pale screen, black letters, the grey chequered border of an old home computer\n    let edge = step(0.86, max(abs(uv.x), abs(uv.y)));\n    let chk = step(0.5, fract((floor(uv.x * 40.0) + floor(uv.y * 40.0)) * 0.5));\n    return mix(vec3f(0.62, 0.64, 0.6) * (1.0 - txt), vec3f(0.35) * chk, edge);\n  }\n  if (pk == 11) {\n    // exo hire: black on yellow inside hazard stripes\n    let edge = step(0.84, max(abs(uv.x), abs(uv.y)));\n    let stripe = step(0.5, fract((uv.x + uv.y) * 6.0));\n    return mix(vec3f(0.9, 0.7, 0.05) * (1.0 - txt), vec3f(0.9, 0.7, 0.05) * stripe, edge);\n  }\n  if (pk == 12) {\n    // the Asters: silver lettering on black, under a cracked star\n    // the star in the top-left corner, clear of the lines\n    let sc = uv - vec2f(-0.8, 0.72);\n    let a = atan2(sc.x, sc.y);\n    let sr = length(sc) / (0.09 + 0.05 * cos(a * 5.0));\n    let crack = step(abs(sc.x + sc.y * 0.35 - 0.008 * sin(uv.y * 60.0)), 0.01);\n    let star = step(sr, 1.0) * (1.0 - crack);\n    return vec3f(0.015) + vec3f(0.78, 0.8, 0.85) * (txt + star * 0.9);\n  }\n  if (pk == 2) {\n    let ring = sstepJ(0.06, 0.0, abs(length(uv - vec2f(0.0, 0.72)) - 0.16));\n    return vec3f(0.02) + vec3f(1.0, 0.62, 0.2) * (txt + ring * 0.8);\n  }\n  return vec3f(0.01, 0.02, 0.03) + vec3f(0.3, 1.0, 0.95) * txt * (0.7 + 0.3 * step(0.1, fract(u.time * 2.3 + uv.y)));\n}\nfn neonText(word: u32, q: vec2f, vertical: bool) -> f32 {\n  if (q.x < 0.0 || q.y < 0.0) { return 0.0; }\n  let wd = tb.word[word];\n  var ci = 0;\n  var lp = q;\n  if (vertical) { ci = i32(floor(q.y / 8.0)); lp = vec2f(q.x, q.y - f32(ci) * 8.0); }\n  else { ci = i32(floor(q.x / 6.0)); lp = vec2f(q.x - f32(ci) * 6.0, q.y); }\n  if (ci >= i32(wd.z)) { return 0.0; }\n  let g = (select(wd.x, wd.y, ci >= 4) >> (u32(ci & 3) * 8u)) & 255u;\n  let f = fract(lp) - 0.5;\n  // solid square pixels that join up, as on a ZX81 screen (the old look was a dot matrix)\n  return glyphBit(g, i32(floor(lp.x)), i32(floor(lp.y))) * (1.0 - 0.15 * smoothstep(0.42, 0.5, max(abs(f.x), abs(f.y))));\n}\n\n// Signs that misbehave: now and then a sign stutters for a few seconds.\nfn fritz(seed: i32) -> f32 {\n  let bad = hsh(seed, i32(floor(u.time * 0.2)), 91) < 0.15;\n  let b = hsh(seed, i32(floor(u.time * 11.0)), 92);\n  return select(1.0, select(1.0, 0.06, b < 0.4), bad);\n}\n\nfn neonColor(k: f32) -> vec3f {\n  var pal = array<vec3f, 6>(vec3f(1.0, 0.12, 0.5), vec3f(0.1, 0.85, 1.0), vec3f(1.0, 0.55, 0.08), vec3f(0.45, 1.0, 0.2), vec3f(0.65, 0.25, 1.0), vec3f(1.0, 0.1, 0.12));\n  return pal[min(u32(k * 6.0), 5u)];\n}\n\nfn facadeFx(s: ptr<function, Surf>, p: vec3f, n: vec3f, ci: vec2i, lq: vec2f, detail: f32, fres: f32) {\n  let cf = cellFull(ci);\n  if (cf.typ != 1 && cf.typ != 2) { return; }\n  let fl = cf.fl;\n  let side = select(select(3, 2, n.z > 0.0), select(1, 0, n.x > 0.0), abs(n.x) > abs(n.z));\n  let xFace = side < 2;\n  let lsg = select(select(-1.0, 1.0, side == 2), select(1.0, -1.0, side == 0), xFace);\n  let lu = select(lq.x - cf.off.x, lq.y - cf.off.y, xFace) * lsg;\n  let hw = select(cf.w.x, cf.w.y, xFace);\n  let s0 = i32(hsh(cf.seed, 1, 40) * 4.0);\n  if ((fl & 64) != 0 && cf.typ == 1) {\n    let gg = garageGeom(cf);\n    let k = (gg.x - select(lq.y, lq.x, gg.z > 0.5)) * gg.y;\n    let l = select(lq.x, lq.y, gg.z > 0.5) - gg.w;\n    if (k > 0.02 && k < 5.7 && abs(l) < 2.7 && p.y < 3.5) {\n      (*s).alb = select(vec3f(0.1, 0.1, 0.11), vec3f(0.01), k > 5.3);\n      (*s).emi = vec3f(0.85, 0.92, 1.0) * 0.9 * step(3.0, p.y) * step(k, 5.3) * (0.3 + u.windows);\n      (*s).refl = 0.02;\n      (*s).spec = 0.1;\n      (*s).trans = 0.0;\n      return;\n    }\n  }\n  // a waving lucky cat in one shop window\n  if ((cf.egg & 63) == 27 && side == s0 && p.y < 3.0 && abs(lu) < 1.2) {\n    let q = vec2f(lu, p.y - 0.45);\n    let body = length((q - vec2f(0.0, 0.75)) / vec2f(0.36, 0.42)) - 1.0;\n    let head = length(q - vec2f(0.0, 1.38)) - 0.3;\n    let ear = max(abs(q.x) - 0.26 + (q.y - 1.62) * 0.9, max(0.0 - (q.y - 1.55), q.y - 1.85)) ;\n    let wa = 0.6 * sin(u.time * 4.0);\n    let pp = vec2f(0.32, 1.1) + vec2f(sin(wa), cos(wa)) * 0.32;\n    let pa = q - vec2f(0.32, 1.1);\n    let ba = pp - vec2f(0.32, 1.1);\n    let paw = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - 0.09;\n    let catD = min(min(body, head), min(select(1.0, -1.0, ear < 0.0 && abs(q.x) > 0.08), paw));\n    if (catD < 0.0) {\n      let collar = step(abs(q.y - 1.08), 0.035) * step(abs(q.x), 0.3);\n      let eye = step(length(vec2f(abs(q.x) - 0.1, q.y - 1.42)), 0.04);\n      (*s).alb = mix(mix(vec3f(0.95, 0.93, 0.88), vec3f(0.85, 0.12, 0.08), collar), vec3f(0.02), eye);\n      (*s).emi = (*s).alb * 0.35 * (0.3 + u.windows);\n      (*s).refl = 0.0;\n      return;\n    }\n  }\n  // street-level shops: lit windows with goods on shelves and a neon name above\n  if ((fl & 1024) != 0 && p.y < 4.2) {\n    let segW = 5.2;\n    let sidx = floor((lu + hw) / segW);\n    let sl = lu + hw - sidx * segW;\n    let sh = hsh(cf.seed + i32(sidx) * 17, side, 45);\n    let win = step(0.35, sl) * step(sl, segW - 0.35) * step(0.35, p.y) * step(p.y, 3.2);\n    let shelfY = fract(p.y / 0.36);\n    let item = hsh(i32(floor(sl * 5.0)) + i32(sidx) * 131, i32(floor(p.y / 0.36)) + cf.seed, 31);\n    let goods = step(0.35, item) * step(0.12, shelfY) * step(shelfY, 0.7) * step(0.12, fract(sl * 5.0));\n    let gcol = mix(vec3f(0.5), 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + item * 2.7 + sh)), 0.55);\n    let shelf = step(0.92, shelfY) * 0.5;\n    let interior = (mix(vec3f(1.0, 0.86, 0.66), gcol * 0.8, goods) * (1.0 - shelf)) * (0.3 + 0.7 * u.windows) * mix(0.5, 1.0, detail);\n    (*s).alb = mix((*s).alb, vec3f(0.02), win);\n    (*s).emi = mix((*s).emi, interior * 0.9, win);\n    (*s).refl = mix((*s).refl, 0.12 + 0.5 * fres, win);\n    (*s).trans = 0.0;\n    if (p.y > 3.3 && p.y < 4.15) {\n      var sw = array<u32, 16>(0u, 2u, 3u, 4u, 5u, 6u, 9u, 10u, 11u, 12u, 13u, 15u, 44u, 48u, 49u, 47u);\n      let word = sw[min(u32(sh * 16.0), 15u)];\n      let txt = neonText(word, vec2f((sl - 0.5) / 0.1, (4.1 - p.y) / 0.1), false);\n      (*s).alb = vec3f(0.03);\n      (*s).emi = neonColor(fract(sh * 7.3)) * mix(0.3, txt, detail) * 2.2 * fritz(cf.seed + i32(sidx)) * (0.25 + u.windows);\n      (*s).refl = 0.02;\n    }\n  }\n  // a burning window with soot above; its smoke plume is added near the camera\n  if ((fl & 512) != 0 && side == i32(hsh(wrapS(ci.x), wrapS(ci.y), 59) * 4.0)) {\n    let ys = floor(cf.h * 0.45 / 3.5) * 3.5 + 1.9;\n    if (abs(lu) < 0.9 && abs(p.y - ys) < 1.1) {\n      let fk = 0.6 + 0.4 * vnoise(vec2f(u.time * 6.0, f32(cf.seed & 63)), 112);\n      let tongue = vnoise(vec2f(lu * 3.0, (p.y - ys) * 2.2 - u.time * 4.0), 113);\n      let hgt = clamp((p.y - ys + 1.1) / 2.2, 0.0, 1.0);\n      let flame = smoothstep(hgt - 0.15, hgt + 0.25, tongue * 1.2);\n      (*s).alb = vec3f(0.02);\n      (*s).emi = mix(vec3f(0.35, 0.03, 0.0), mix(vec3f(1.0, 0.25, 0.02), vec3f(1.0, 0.75, 0.3), flame), flame) * 3.2 * fk;\n      (*s).refl = 0.0;\n    } else if (abs(lu) < 1.8 && abs(p.y - ys) < 2.0) {\n      let fk = 0.6 + 0.4 * vnoise(vec2f(u.time * 6.0, f32(cf.seed & 63)), 112);\n      (*s).emi += vec3f(1.0, 0.3, 0.05) * 0.35 * fk * (1.0 - smoothstep(0.9, 1.8, max(abs(lu), abs(p.y - ys) * 0.9)));\n    }\n    if (abs(lu) < 0.9 && abs(p.y - ys) < 1.1) {\n    } else if (abs(lu) < 1.4 && p.y > ys + 1.1 && p.y < ys + 6.0) {\n      let soot = (1.0 - smoothstep(0.6, 1.4, abs(lu))) * (1.0 - smoothstep(ys + 1.1, ys + 6.0, p.y));\n      (*s).alb *= 1.0 - 0.8 * soot;\n      (*s).emi *= 1.0 - 0.9 * soot;\n      (*s).refl *= 1.0 - 0.7 * soot;\n    }\n  }\n  if (cf.typ != 1) { return; }\n  // bowling alley: BOWLING in big letters below the roof pin, chasing lights\n  if ((fl & 2) != 0 && (side == s0 || side == (s0 + 2) % 4)) {\n    let px = min((2.0 * hw - 1.0) / 43.0, 0.42);\n    let q = vec2f((lu + 21.5 * px) / px, (cf.h - 1.0 - p.y) / px);\n    if (q.y > -0.5 && q.y < 7.5 && q.x > -0.5 && q.x < 42.5) {\n      let chase = 0.55 + 0.45 * step(0.5, fract(u.time * 1.5 - floor(q.x / 6.0) * 0.14));\n      (*s).alb = vec3f(0.03);\n      (*s).emi = mix(vec3f(1.0, 0.1, 0.12), vec3f(1.0, 0.95, 0.9), step(0.5, fract(u.time * 0.25))) * mix(0.35, neonText(19u, q, false), detail) * 2.4 * chase * fritz(cf.seed + 3) * (0.3 + u.windows);\n      (*s).refl = 0.02;\n    }\n  }\n  // karaoke tower: カラオケ stacked vertically, lit one character after another\n  if ((fl & 4) != 0 && side == s0) {\n    let q = vec2f((lu + 0.5) / 0.2, (13.4 - p.y) / 0.2);\n    if (q.x > -0.5 && q.x < 5.5 && q.y > -0.5 && q.y < 32.5) {\n      let chase = step(fract(u.time * 0.7 - floor(q.y / 8.0) * 0.25), 0.75);\n      (*s).alb = vec3f(0.03);\n      (*s).emi = (neonColor(0.0) * mix(0.4, neonText(16u, q, true), detail) * 2.6 * chase + neonColor(0.2) * 0.12) * fritz(cf.seed + 5) * (0.35 + u.windows);\n      (*s).refl = 0.02;\n    }\n  }\n  // animated billboard with the occasional glitch\n  if ((fl & 256) != 0 && side == ((s0 + 2) % 4)) {\n    let bw = min(hw - 0.4, 5.5);\n    let yb = cf.h * 0.45;\n    if (abs(lu) < bw && p.y > yb && p.y < yb + 12.0) {\n      var bq = vec2f((lu + bw) / (2.0 * bw), (p.y - yb) / 12.0);\n      if (hsh(cf.seed, i32(floor(u.time * 7.0)), 93) < 0.05) { bq.x = fract(bq.x + 0.08 * step(0.5, fract(bq.y * 9.0))); }\n      let bg = 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + fract(u.time * 0.04 + f32(cf.seed & 255) * 0.01) + bq.y * 0.35 + bq.x * 0.15));\n      var aw = array<u32, 9>(14u, 13u, 1u, 11u, 6u, 5u, 44u, 56u, 46u);\n      let word = aw[min(u32(hsh(cf.seed, 7, 46) * 9.0), 8u)];\n      let pxW = (2.0 * bw) / (f32(tb.word[word].z) * 6.0 + 2.0);\n      let txt = neonText(word, vec2f(bq.x * 2.0 * bw / pxW - 1.0, (yb + 7.5 - p.y) / pxW), false);\n      let scan = 0.8 + 0.2 * sin(p.y * 14.0 - u.time * 3.0);\n      var e = bg * 0.5 + vec3f(1.0) * mix(0.2, txt, detail) * 1.6;\n      if (hsh(cf.seed, 8, 47) < 0.6) {\n        // a poster instead: three lines, changing every 15 s\n        let pk = posterPick(hsh(cf.seed + i32(floor(u.time / 15.0)), 9, 48));\n        let gu = min(2.0 * bw / 78.0, 12.0 / 44.0);\n        let pu = vec2f(lu, p.y - yb - 6.0);\n        var t3 = 0.0;\n        for (var l = 0; l < 3; l++) {\n          let qy = 19.0 - f32(l) * 13.0 - pu.y / gu;\n          if (qy >= 0.0 && qy < 8.0) { t3 = max(t3, lineText(posterLine(pk, l), vec2f(pu.x / gu, qy))); }\n        }\n        e = posterLook(pk, vec2f(lu / bw, pu.y / 6.0), mix(0.2, t3, detail)) * 1.3;\n      }\n      (*s).alb = vec3f(0.02);\n      (*s).emi = e * scan * fritz(cf.seed + 9) * (0.35 + 0.9 * u.windows);\n      (*s).refl = 0.03;\n    }\n  }\n  // scrolling LED code strip below the crown\n  if ((fl & 260) != 0) {\n    let y0 = cf.h - 2.6;\n    if (p.y > y0 && p.y < y0 + 0.75) {\n      let qx = (lu + hw) / 0.1 + u.time * 9.0;\n      let chI = floor(qx / 6.0);\n      let g = 20u + u32(hsh(cf.seed + i32(chI), side, 94) * 10.0);\n      let bit = glyphBit(min(g, 29u), i32(floor(qx - chI * 6.0)), i32(floor((y0 + 0.72 - p.y) / 0.1)));\n      (*s).alb = vec3f(0.02);\n      (*s).emi = vec3f(0.2, 0.9, 1.0) * mix(0.25, bit, detail) * 1.8 * (0.3 + u.windows);\n    }\n  }\n  // underground car park entrance with a P sign\n  if ((fl & 64) != 0 && side == ((s0 + 1) % 4) && abs(lu) < 2.6) {\n    if (p.y > 3.5 && p.y < 4.5 && abs(lu) < 0.5) {\n      let txt = neonText(18u, vec2f((lu + 0.36) / 0.14, (4.45 - p.y) / 0.14), false);\n      (*s).alb = vec3f(0.05, 0.15, 0.6);\n      (*s).emi = mix(vec3f(0.05, 0.25, 1.0) * 0.5, vec3f(1.0), txt) * (0.3 + u.windows);\n    }\n  }\n}\n\n\nfn blimpSDF(p: vec3f) -> f32 {\n  let K = ev.blimp;\n  let fw = normalize(ev.blimpDir.xyz);\n  let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)));\n  let q0 = p - K.xyz;\n  let q = vec3f(dot(q0, rt), q0.y, dot(q0, fw)) / K.w;\n  let body = (length(q / vec3f(0.3, 0.3, 1.0)) - 1.0) * 0.3;\n  let finV = max(max(abs(q.x) - 0.012, abs(q.y) - 0.45), max(-(q.z + 1.0), q.z + 0.7));\n  let finH = max(max(abs(q.y) - 0.012, abs(q.x) - 0.45), max(-(q.z + 1.0), q.z + 0.7));\n  let gond = sdBox(q - vec3f(0.0, -0.31, 0.08), vec3f(0.05, 0.035, 0.13)) - 0.01;\n  return min(min(body, gond), min(finV, finH)) * K.w;\n}\n\n// ---------- the Warmhouse: a bubble of Earth air ----------\n// A membrane 340 m across, full of warm air at Earth's density (1.8 kg/m^3 against Titan's 5.3, so each cubic\n// metre lifts about 4.8 N), floating over the west edge of the city on four tethers. Inside, on a deck, a warm little\n// town: stucco houses with open windows, a jazz club under a dome, Earth-green trees, strings of lights. It bobs and\n// sways a little. BUB_C in world.js; bubbleC() here must match it.\nconst BUB_R: f32 = 170.0;\nfn bubbleC() -> vec3f { return vec3f(-1650.0 + 9.0 * sin(u.time * 0.031), 300.0 + 5.0 * sin(u.time * 0.047), 520.0 + 7.0 * cos(u.time * 0.027)); }\n// the contents (and the tethers): distance, and material 71 deck, 72 houses, 73 trees, 74 cables, 75 lights\nfn bubbleSDF(p: vec3f) -> vec2f {\n  let c = bubbleC();\n  let q = p - c;\n  let deckY = -95.0;\n  var r = vec2f(max(length(q.xz) - 138.0, abs(q.y - deckY) - 2.5), 71.0);\n  // houses: a ring of small blocks round a square, and a domed club in the middle\n  let a = atan2(q.z, q.x);\n  let sect = round(a / 0.3927) * 0.3927;\n  let hq = vec3f(dot(q.xz, vec2f(cos(sect), sin(sect))) - 80.0, q.y - deckY - 2.5, dot(q.xz, vec2f(-sin(sect), cos(sect))));\n  let hh = 9.0 + 7.0 * hsh(i32(round(a / 0.3927)), 3, 710);\n  let house = sdBox(hq - vec3f(0.0, hh * 0.5, 0.0), vec3f(9.0, hh * 0.5, 11.0)) - 0.4;\n  if (house < r.x) { r = vec2f(house, 72.0); }\n  let club = max(length(q - vec3f(0.0, deckY + 2.5, 0.0)) - 26.0, deckY + 2.5 - q.y);\n  if (club < r.x) { r = vec2f(club, 72.0); }\n  // trees between the houses and the square\n  // trees between the houses and the square: a trunk and a lumpy crown each\n  let ta = round(a / 0.2618 + 0.5) - 0.5;\n  let tq = q - vec3f(cos(ta * 0.2618) * 55.0, deckY + 2.5, sin(ta * 0.2618) * 55.0);\n  let trunk = sdSeg(tq, vec3f(0.0), vec3f(0.0, 5.5, 0.0)) - 0.35;\n  if (trunk < r.x) { r = vec2f(trunk, 74.0); }\n  let cq = tq - vec3f(0.0, 8.0, 0.0);\n  let crown = length(cq * vec3f(1.0, 1.25, 1.0)) - 3.6 + 0.5 * sin(cq.x * 1.7) * sin(cq.y * 1.9) * sin(cq.z * 1.3);\n  if (crown < r.x) { r = vec2f(crown * 0.8, 73.0); }\n  // lights strung round the square: bulbs on a sagging wire, 64 to the ring\n  let la = a / 0.09817;\n  let lf = fract(la) - 0.5;\n  let sag = deckY + 14.0 - 1.2 * (1.0 - 4.0 * lf * lf);\n  let lr = length(q.xz) - 40.0;\n  let wire = length(vec2f(lr, q.y - sag)) - 0.04;\n  if (wire < r.x) { r = vec2f(wire, 74.0); }\n  let bulb = length(vec3f(lr, q.y - (sag - 0.25), lf * 0.09817 * 40.0)) - 0.16;\n  if (bulb < r.x) { r = vec2f(bulb, 75.0); }\n  // four tethers from the membrane's equator to anchors on the ground\n  for (var k = 0; k < 4; k++) {\n    let ang = 0.785 + f32(k) * 1.5708;\n    let top = c + vec3f(cos(ang), 0.0, sin(ang)) * BUB_R * 0.98;\n    let foot = vec3f(c.x + cos(ang) * BUB_R * 1.35, 0.0, c.z + sin(ang) * BUB_R * 1.35);\n    let cab = sdSeg(p, top, foot) - 0.45;\n    if (cab < r.x) { r = vec2f(cab, 74.0); }\n  }\n  return r;\n}\n// the contents and tethers along a ray, inside a bound round the bubble and its anchors\nfn traceBubble(ro: vec3f, rd: vec3f, tEnd: f32) -> vec2f {\n  let c = bubbleC() - vec3f(0.0, 90.0, 0.0);\n  let R = BUB_R * 1.75;\n  let oc = ro - c;\n  let b = dot(oc, rd);\n  let h = b * b - (dot(oc, oc) - R * R);\n  if (h < 0.0) { return vec2f(-1.0, 0.0); }\n  let sq = sqrt(h);\n  var t = max(-b - sq, 0.0);\n  let t1 = min(-b + sq, tEnd);\n  for (var k = 0; k < 96; k++) {\n    if (t > t1) { break; }\n    let d = bubbleSDF(ro + rd * t);\n    if (d.x < 0.002 * t + 0.02) { return vec2f(t, d.y); }\n    t += max(d.x * 0.9, 0.05);\n  }\n  return vec2f(-1.0, 0.0);\n}\n// the membrane itself: thin and clear, a warm cast on what is seen through it, the sky caught at a glancing angle,\n// and an oily rainbow sheen that drifts\nfn bubbleFx(ro: vec3f, rd: vec3f, tEnd: f32, colIn: vec3f) -> vec3f {\n  var col = colIn;\n  let c = bubbleC();\n  let oc = ro - c;\n  let b = dot(oc, rd);\n  let h = b * b - (dot(oc, oc) - BUB_R * BUB_R);\n  if (h < 0.0) { return col; }\n  let sq = sqrt(h);\n  let inside = dot(oc, oc) < BUB_R * BUB_R;\n  // the far wall first, then the near one\n  for (var e = 1; e >= 0; e--) {\n    let t = -b + select(-sq, sq, e == 1);\n    if (t <= 0.0 || t >= tEnd) { continue; }\n    let pn = normalize(ro + rd * t - c);\n    let cosi = abs(dot(rd, pn));\n    let fr = 0.02 + 0.5 * pow(1.0 - cosi, 5.0);\n    let film = hue3(fract(dot(pn, vec3f(0.3, 0.8, 0.5)) * 2.0 + u.time * 0.02 + (1.0 - cosi) * 1.5));\n    col = col * mix(vec3f(1.0), vec3f(1.05, 0.97, 0.9), select(0.5, 0.0, inside)) * (1.0 - fr) + skyCol(reflect(rd, pn)) * fr * 0.9 + film * 0.07 * (1.0 - cosi) * (0.4 + u.windows);\n  }\n  return col;\n}\n\n// ---------- skyboats ----------\n// Craft on fixed routes over the city (main.js fills ev.ship: position and half-length s; ev.shipDir: heading and\n// kind). Kinds: 0 cargo zeppelin, 1 skyboat (a boat hull hung under a flat gas envelope, with side sails), 2 balloon\n// glider, 3 ad dirigible, 4 hover barge. Local frame: x right, y up, z forward, in units of s. Returns (distance in\n// metres, part): 0 envelope, 1 hull and metal, 2 windows, 3 screen, 4 rotor, 5 cargo.\nfn shipLocal(p: vec3f, i: i32) -> vec3f {\n  let fw = normalize(ev.shipDir[i].xyz);\n  let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)));\n  let q0 = p - ev.ship[i].xyz;\n  return vec3f(dot(q0, rt), q0.y, dot(q0, fw)) / ev.ship[i].w;\n}\nfn shipSDF(p: vec3f, i: i32) -> vec2f {\n  let q = shipLocal(p, i);\n  let kind = i32(ev.shipDir[i].w + 0.5);\n  var r = vec2f(1e5, 0.0);\n  if (kind == 0 || kind == 3) {\n    // a long rigid envelope with shallow ribs, cross fins, a gondola; the zeppelin carries cargo pods, the ad\n    // dirigible screens along both sides\n    let rib = 0.004 * sin(q.z * 60.0) * step(abs(q.z), 0.9);\n    r = vec2f((length(q / vec3f(0.22, 0.2, 1.0)) - 1.0) * 0.2 + rib, 0.0);\n    let fin = min(max(max(abs(q.x) - 0.01, abs(q.y) - 0.34), max(-(q.z + 0.98), q.z + 0.72)), max(max(abs(q.y) - 0.01, abs(q.x) - 0.34), max(-(q.z + 0.98), q.z + 0.72)));\n    if (fin < r.x) { r = vec2f(fin, 1.0); }\n    let gond = sdBox(q - vec3f(0.0, -0.22, 0.45), vec3f(0.045, 0.03, 0.14)) - 0.01;\n    if (gond < r.x) { r = vec2f(gond, 2.0); }\n    if (kind == 0) {\n      for (var k = 0; k < 3; k++) {\n        let c = sdBox(q - vec3f(0.0, -0.27, -0.35 + f32(k) * 0.3), vec3f(0.08, 0.05, 0.12)) - 0.006;\n        if (c < r.x) { r = vec2f(c, 5.0); }\n      }\n      let eng = length(vec2f(length(vec2f(abs(q.x) - 0.26, q.y + 0.05)) - 0.035, max(abs(q.z + 0.2) - 0.05, 0.0))) - 0.012;\n      if (eng < r.x) { r = vec2f(eng, 4.0); }\n    } else {\n      let scr = sdBox(vec3f(abs(q.x) - 0.2, q.y, q.z), vec3f(0.012, 0.11, 0.55));\n      if (scr < r.x) { r = vec2f(scr, 3.0); }\n    }\n  } else if (kind == 1) {\n    // a skyboat: flat envelope above, a keeled hull below on struts, a deckhouse, and a wing-sail each side\n    r = vec2f((length((q - vec3f(0.0, 0.34, 0.0)) / vec3f(0.3, 0.13, 0.85)) - 1.0) * 0.13, 0.0);\n    var hull = sdEll(q - vec3f(0.0, -0.08, 0.02), vec3f(0.16, 0.13, 0.7));\n    hull = max(hull, q.y + 0.02);\n    hull = min(hull, sdBox(q - vec3f(0.0, -0.04, -0.1), vec3f(0.08, 0.05, 0.18)) - 0.01);\n    if (hull < r.x) { r = vec2f(hull, 1.0); }\n    let win = sdBox(q - vec3f(0.0, -0.035, -0.1), vec3f(0.082, 0.018, 0.16));\n    if (win < r.x + 0.002 && win < 0.004) { r = vec2f(max(win, r.x), 2.0); }\n    let strut = min(sdSeg(vec3f(abs(q.x), q.y, q.z), vec3f(0.1, 0.0, 0.4), vec3f(0.18, 0.26, 0.35)), sdSeg(vec3f(abs(q.x), q.y, q.z), vec3f(0.1, 0.0, -0.4), vec3f(0.18, 0.26, -0.35))) - 0.008;\n    if (strut < r.x) { r = vec2f(strut, 1.0); }\n    let sail = max(sdBox(vec3f(abs(q.x) - 0.36, q.y - 0.12 + 0.3 * (abs(q.x) - 0.2), q.z + 0.05), vec3f(0.18, 0.006, 0.28 - 0.5 * max(abs(q.x) - 0.25, 0.0))), 0.0);\n    if (sail < r.x) { r = vec2f(sail, 0.0); }\n  } else if (kind == 2) {\n    // a personal balloon glider: a round envelope over a narrow wing and a one-seat pod\n    r = vec2f(length(q - vec3f(0.0, 0.62, 0.0)) - 0.5, 0.0);\n    let wing = sdBox(q - vec3f(0.0, -0.02, 0.05), vec3f(0.9, 0.012, 0.13 - 0.05 * abs(q.x))) - 0.004;\n    if (wing < r.x) { r = vec2f(wing, 1.0); }\n    let pod = sdEll(q - vec3f(0.0, -0.12, 0.05), vec3f(0.09, 0.1, 0.22));\n    if (pod < r.x) { r = vec2f(pod, 2.0); }\n    let line = sdSeg(vec3f(abs(q.x), q.y, q.z), vec3f(0.05, -0.05, 0.05), vec3f(0.3, 0.3, 0.0)) - 0.004;\n    if (line < r.x) { r = vec2f(line, 1.0); }\n  } else {\n    // a hover barge: a flat hull with four ducted rotors at the corners and containers stacked on deck\n    r = vec2f(sdBox(q, vec3f(0.42, 0.06, 0.95)) - 0.03, 1.0);\n    let cq = vec3f(abs(q.x) - 0.5, q.y - 0.02, abs(q.z) - 0.75);\n    let duct = length(vec2f(length(cq.xz) - 0.16, cq.y)) - 0.035;\n    if (duct < r.x) { r = vec2f(duct, 4.0); }\n    for (var k = 0; k < 3; k++) {\n      let c = sdBox(q - vec3f(0.0, 0.16 + 0.05 * f32(k % 2), -0.55 + f32(k) * 0.55), vec3f(0.3, 0.1 + 0.05 * f32(k % 2), 0.22)) - 0.01;\n      if (c < r.x) { r = vec2f(c, 5.0); }\n    }\n  }\n  return vec2f(r.x * ev.ship[i].w, r.y);\n}\n// the nearest skyboat along a ray: (t, index), or t < 0\nfn traceShips(ro: vec3f, rd: vec3f, tEnd: f32) -> vec2f {\n  var best = vec2f(-1.0, 0.0);\n  var te = tEnd;\n  for (var i = 0; i < 8; i++) {\n    let S = ev.ship[i];\n    if (S.w <= 0.0) { continue; }\n    let R = S.w * 1.25;\n    let oc = ro - S.xyz;\n    let b = dot(oc, rd);\n    let h = b * b - (dot(oc, oc) - R * R);\n    if (h < 0.0) { continue; }\n    let sq = sqrt(h);\n    var t = max(-b - sq, 0.0);\n    let t1 = min(-b + sq, te);\n    for (var k = 0; k < 72; k++) {\n      if (t > t1) { break; }\n      let d = shipSDF(ro + rd * t, i).x;\n      if (d < 0.002 * t + 0.01) { best = vec2f(t, f32(i)); te = t; break; }\n      t += d * 0.9;\n    }\n  }\n  return best;\n}\n\nfn traceBlimp(ro: vec3f, rd: vec3f, tEnd: f32) -> f32 {\n  if (ev.blimp.w <= 0.0) { return -1.0; }\n  let R = ev.blimp.w * 1.05;\n  let oc = ro - ev.blimp.xyz;\n  let b = dot(oc, rd);\n  let h = b * b - (dot(oc, oc) - R * R);\n  if (h < 0.0) { return -1.0; }\n  let sq = sqrt(h);\n  var t = max(-b - sq, 0.0);\n  let t1 = min(-b + sq, tEnd);\n  for (var i = 0; i < 64; i++) {\n    if (t > t1) { break; }\n    let d = blimpSDF(ro + rd * t);\n    if (d < 0.002 * t + 0.01) { return t; }\n    t += d;\n  }\n  return -1.0;\n}\n\n// District blackouts: the lights go out across one area for a while, stuttering as they fail and return.\nfn blackoutF(p: vec3f) -> f32 {\n  if (ev.bo.w <= 0.0) { return 1.0; }\n  return 1.0 - ev.bo.w * (1.0 - smoothstep(ev.bo.z * 0.75, ev.bo.z, length(p.xz - ev.bo.xy)));\n}\n\nfn zoneLamp(z: i32) -> vec3f {\n  var c = array<vec3f, 8>(vec3f(0.85, 0.9, 1.0), vec3f(1.0, 0.55, 0.6), vec3f(1.0, 0.68, 0.38), vec3f(1.0, 0.36, 0.18),\n                          vec3f(1.0, 0.5, 0.14), vec3f(0.8, 0.9, 1.0), vec3f(1.0, 0.72, 0.42), vec3f(0.72, 0.52, 1.0));\n  return c[z & 7];\n}\n\nfn terrainSurf(p: vec3f, n: vec3f, t: f32, tv: vec4f, ndv: f32, fres: f32) -> Surf {\n  var s: Surf;\n  s.alb = vec3f(0.3);\n  s.emi = vec3f(0.0);\n  s.spec = 0.1;\n  s.refl = 0.0;\n  s.rough = 0.0;\n  s.trans = 0.0;\n  s.tint = vec3f(1.0);\n  s.wet = 0.0;\n  let w = biomeW(tv.z, tv.w);\n  let H = tv.x;\n  let nz = vnoise(p.xz / 37.0, 61) * 0.6 + vnoise(p.xz / 9.0, 62) * 0.4;\n  if (tv.y > H + 0.01) {\n    // water: crystal blue sea and oases, murky swamp pools, surf along the shore\n    let depth = tv.y - H;\n    let swampy = w.swp * w.mid;\n    // liquid methane: near-black glass over dark sediment\n    var deep = vec3f(0.006, 0.005, 0.004);\n    var shallow = vec3f(0.09, 0.055, 0.025);\n    if (w.des > 0.3) { deep = vec3f(0.01, 0.03, 0.03); shallow = vec3f(0.05, 0.25, 0.22); }\n    if (swampy > 0.3) { deep = vec3f(0.03, 0.022, 0.012); shallow = vec3f(0.1, 0.07, 0.03); }\n    s.alb = mix(shallow, deep, sstepJ(0.0, 14.0, depth));\n    let foam = (1.0 - sstepJ(0.0, 0.7, depth)) * step(0.5, vnoise(p.xz * 0.4 + vec2f(u.time * 0.08, 0.0), 63)) * (1.0 - swampy);\n    s.alb = mix(s.alb, vec3f(0.62, 0.52, 0.38), foam);\n    if (w.des > 0.3) { s.emi = vec3f(0.1, 0.6, 0.5) * 0.25 * (1.0 - sstepJ(0.0, 6.0, depth)) * (0.3 + u.windows); }\n    s.refl = (0.04 + 0.85 * fres) * (1.0 - foam);\n    s.rough = 0.004;\n    s.spec = 1.6;\n    s.wet = 0.6;\n    s.tint = vec3f(0.85, 0.95, 1.0);\n    return s;\n  }\n  let slope = 1.0 - n.y;\n  // tholin soils, dark organic dunes, water-ice bedrock\n  let grass = mix(vec3f(0.11, 0.065, 0.05), vec3f(0.19, 0.11, 0.07), nz);\n  let sand = mix(vec3f(0.2, 0.12, 0.065), vec3f(0.36, 0.22, 0.11), nz);\n  let band = fract(H / 11.0 + vnoise(p.xz / 300.0, 64) * 0.6);\n  let strata = mix(mix(vec3f(0.62, 0.6, 0.58), vec3f(0.42, 0.3, 0.2), step(0.33, band)), vec3f(0.72, 0.42, 0.18), step(0.7, band));\n  let swampC = mix(vec3f(0.07, 0.05, 0.035), vec3f(0.13, 0.09, 0.05), nz);\n  let rock = mix(vec3f(0.5, 0.54, 0.58), vec3f(0.66, 0.68, 0.7), nz);\n  // faint glowing moss in the soil\n  s.emi = hue3(0.45 + 0.15 * vnoise(p.xz / 40.0, 67)) * step(0.9, vnoise(p.xz * 0.9, 68)) * (1.0 - w.des) * w.mid * 0.3 * (0.2 + u.windows);\n  var col = w.mid * (w.fo * grass + w.des * sand + w.bad * strata + w.swp * swampC) + w.mnt * mix(grass * 0.8, rock, sstepJ(120.0, 380.0, H)) + w.sea * sand;\n  if (w.des > 0.3) { let oa = oasisAt(p.xz); if (oa.x < 130.0) { col = mix(col, vec3f(0.08, 0.2, 0.18), sstepJ(130.0, 80.0, oa.x)); s.emi += vec3f(0.2, 0.9, 0.75) * 0.12 * sstepJ(130.0, 70.0, oa.x) * (0.3 + u.windows); } }\n  col = mix(col, sand * 1.05, (1.0 - sstepJ(0.5, 3.5, H)) * sstepJ(-50.0, -1.0, tv.y));\n  col = mix(col, rock, sstepJ(0.35, 0.6, slope) * (1.0 - w.bad * 0.6));\n  let snowLine = 220.0 + 80.0 * (vnoise(p.xz / 120.0, 65) - 0.5) - 150.0 * ev.sky.w;\n  let snow = sstepJ(snowLine, snowLine + 50.0, H) * sstepJ(0.55, 0.3, slope);\n  s.alb = mix(col, vec3f(0.9, 0.86, 0.78), snow);\n  s.spec = 0.08 + 0.3 * snow;\n  return s;\n}\n\nfn rippleN(p: vec3f) -> vec3f {\n  let t = u.time;\n  let gx = 0.05 * cos(p.x * 1.7 + t * 1.3) + 0.035 * cos((p.x + p.z) * 2.9 - t * 1.9) + 0.02 * cos(p.x * 5.3 - p.z * 2.1 + t * 2.7);\n  let gz = 0.05 * cos(p.z * 1.9 - t * 1.1) + 0.035 * cos((p.x + p.z) * 2.9 - t * 1.9) + 0.02 * cos(p.z * 4.7 + p.x * 1.3 - t * 2.3);\n  return vec3f(gx, 0.0, gz);\n}\n\nfn beamSpot(p: vec3f) -> vec3f {\n  var acc = vec3f(0.0);\n  for (var i = 0; i < 4; i++) {\n    let bp = ev.beamPos[i];\n    if (bp.w > 0.0) {\n      let bd = ev.beamDir[i];\n      let v = p - bp.xyz;\n      let along = dot(v, bd.xyz);\n      if (along > 0.0 && along < 150.0) {\n        let rad = 0.4 + along * bd.w;\n        let rr = length(v - bd.xyz * along);\n        acc += vec3f(0.9, 0.95, 1.0) * exp(-rr * rr / (rad * rad)) * bp.w * 2.5 * (1.0 - along / 150.0);\n      }\n    }\n  }\n  return acc;\n}\n\n// Searchlight beams from air taxis, scattered by the haze.\nfn beamGlow(ro: vec3f, rd: vec3f, tHit: f32) -> vec3f {\n  var acc = vec3f(0.0);\n  for (var i = 0; i < 4; i++) {\n    let bp = ev.beamPos[i];\n    if (bp.w > 0.0) {\n      let bd = ev.beamDir[i];\n      let w0 = ro - bp.xyz;\n      let b = dot(rd, bd.xyz);\n      let tr = clamp((b * dot(bd.xyz, w0) - dot(rd, w0)) / max(1.0 - b * b, 1e-4), 0.0, tHit);\n      let pr = ro + rd * tr;\n      let L = select(150.0, 900.0, bp.w > 1.5);\n      let k = select(bp.w, (bp.w - 1.0) * 2.0, bp.w > 1.5);\n      let sb = clamp(dot(pr - bp.xyz, bd.xyz), 0.0, L);\n      let dist = length(pr - bp.xyz - bd.xyz * sb);\n      let rad = 0.4 + sb * bd.w;\n      acc += vec3f(0.8, 0.9, 1.0) * exp(-dist * dist / (rad * rad)) * (1.0 - sb / L) * k * 0.5 / (1.0 + rad * 0.2);\n    }\n  }\n  return acc;\n}\n\nfn smokeFx(ro: vec3f, rd: vec3f, tHit: f32, col: vec3f) -> vec3f {\n  var c = col;\n  let ax = normalize(vec3f(u.p3 * 0.15, 1.0, u.p4 * 0.15));\n  for (var i = 0; i < 4; i++) {\n    let sm = ev.smoke[i];\n    if (sm.w > 0.0) {\n      let w0 = ro - sm.xyz;\n      let b = dot(rd, ax);\n      let tr = clamp((b * dot(ax, w0) - dot(rd, w0)) / max(1.0 - b * b, 1e-4), 0.0, tHit);\n      let pr = ro + rd * tr;\n      let sb = clamp(dot(pr - sm.xyz, ax), 0.0, 60.0);\n      let dist = length(pr - sm.xyz - ax * sb);\n      let rad = 0.5 + sb * 0.3;\n      let nz = vnoise(vec2f(sb * 0.35 - u.time * 1.1, dist * 0.6 + f32(i) * 7.0), 98);\n      let dens = exp(-dist * dist / (rad * rad)) * (1.0 - sb / 60.0) * (0.45 + 0.55 * nz) * sm.w;\n      let lit = u.fogCol * 0.35 + vec3f(0.3, 0.29, 0.28) * (0.15 + 0.85 * max(u.sunDir.y, 0.0));\n      c = mix(c, lit, clamp(dens * 0.75, 0.0, 0.8));\n    }\n  }\n  return c;\n}\n\n// A giant holographic koi drifting over the rooftops now and then.\nfn koiFx(ro: vec3f, rd: vec3f, tHit: f32) -> vec3f {\n  let K = ev.koi;\n  if (K.w <= 0.0 || ev.koiDir.w <= 0.0) { return vec3f(0.0); }\n  let S = K.w;\n  let oc = ro - K.xyz;\n  let b = dot(oc, rd);\n  let h = b * b - (dot(oc, oc) - S * S * 0.36);\n  if (h < 0.0) { return vec3f(0.0); }\n  let sq = sqrt(h);\n  let t0 = max(-b - sq, 0.0);\n  let t1 = min(-b + sq, tHit);\n  if (t0 >= t1) { return vec3f(0.0); }\n  let fw = normalize(ev.koiDir.xyz);\n  let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)));\n  let upv = cross(rt, fw);\n  var acc = vec3f(0.0);\n  let dt = (t1 - t0) / 28.0;\n  for (var i = 0; i < 28; i++) {\n    let pw = ro + rd * (t0 + dt * (f32(i) + 0.5));\n    let q0 = (pw - K.xyz) / S;\n    var q = vec3f(dot(q0, rt), dot(q0, upv), dot(q0, fw));\n    q.x += 0.06 * sin(q.z * 7.0 - u.time * 1.8) * (0.35 - q.z);\n    // body tapering to the tail, big fluttering tail fin, pectoral and dorsal fins\n    let rz = 0.12 * sqrt(max(1.0 - pow((q.z - 0.05) / 0.42, 2.0), 0.0)) + 0.012;\n    let body = (length(vec2f(q.x, q.y * 1.15)) - rz) * 3.0;\n    let tq = q - vec3f(0.0, 0.0, -0.42);\n    let tail = max(max(abs(tq.x + 0.03 * sin(u.time * 3.0)) - 0.01, length(vec2f(tq.y * 0.7, tq.z + 0.02)) - 0.13) * 8.0, (tq.z - 0.02) * 8.0);\n    let pec = length((vec3f(abs(q.x), q.y, q.z) - vec3f(0.15, -0.05, 0.14)) / vec3f(0.09, 0.012, 0.06)) - 1.0;\n    let dor = max(abs(q.x) * 30.0 - 0.3, length(vec2f((q.y - 0.12) * 1.6, q.z + 0.02) / 0.16) - 1.0);\n    let f = min(min(body, tail), min(pec, dor));\n    let edge = exp(-abs(f) * 7.0);\n    let fill = select(0.0, 0.3, f < 0.0);\n    let kpat = step(0.52, vnoise(q.zy * 7.0 + vec2f(3.0, 1.0), 99));\n    let colr = mix(vec3f(1.0, 0.94, 0.88), vec3f(1.0, 0.35, 0.08), kpat);\n    let scan = 0.6 + 0.4 * step(0.45, fract(pw.y * 0.35 - u.time * 1.2));\n    acc += (colr * fill + vec3f(0.35, 0.85, 1.0) * edge * 0.6) * scan;\n  }\n  return acc * (dt / S) * 4.0 * ev.koiDir.w * (0.4 + 0.8 * u.windows);\n}\n\nfn surface(p: vec3f, n: vec3f, m: f32, rd: vec3f, t: f32) -> Surf {\n  var s: Surf;\n  s.alb = vec3f(0.5);\n  s.emi = vec3f(0.0);\n  s.spec = 0.2;\n  s.refl = 0.0;\n  s.rough = 0.0;\n  s.trans = 0.0;\n  s.tint = vec3f(1.0);\n  s.wet = 0.0;\n  let mi = i32(m + 0.5);\n  let ci = vec2i(floor(p.xz / CS));\n  let lq = p.xz - (vec2f(ci) + 0.5) * CS;\n  let e = HALF - max(abs(lq.x), abs(lq.y));\n  let ndv = clamp(dot(-rd, n), 0.0, 1.0);\n  let fres = pow(1.0 - ndv, 5.0);\n  let ciw = wrapC(ci);\n  let cseed = ciw.x * 7919 + ciw.y * 104729;\n  let detail = 1.0 - smoothstep(110.0, 360.0, t);\n  let facU = select(p.x, p.z, abs(n.x) > abs(n.z));\n  switch mi {\n    case 0: {\n      let cellG = cellHead(ci);\n      var farGround = false;\n      if (cellG.typ == 7 || (cellG.fl & 262144) != 0) {\n        let tv = terrAt(p.xz);\n        farGround = true;\n        if (cellG.typ != 7 || tv.x > 0.25 || tv.y > tv.x || cityDist(p.xz) > cityR(p.xz) - 5.0) {\n          s = terrainSurf(p, n, t, tv, ndv, fres);\n        } else {\n          // distant city streets beyond the block window\n          s.alb = vec3f(0.05, 0.05, 0.055);\n          s.spec = 0.4;\n          s.refl = 0.05 + 0.4 * fres;\n          s.emi = vec3f(1.0, 0.6, 0.3) * 0.05 * u.windows;\n        }\n      }\n      if (!farGround) {\n      let dens = smoothstep(0.12, 0.55, forestF(wrapP(p.xz)));\n      let road = 1.0 - smoothstep(3.25, 3.45, e);\n      var col = mix(vec3f(0.23, 0.22, 0.21), vec3f(0.032, 0.034, 0.04), road);\n      let along = select(p.x, p.z, abs(lq.x) > abs(lq.y));\n      let line = (1.0 - smoothstep(0.05, 0.09, e)) * step(0.5, fract(along / 5.0)) * detail;\n      col = mix(col, vec3f(0.55, 0.5, 0.38), line * 0.65);\n      let cell = cellHead(ci);\n      if ((cell.typ == 0 || cell.typ == 6) && e > 3.4) {\n        let g = abs(fract(p.xz / 3.0) - 0.5);\n        col = vec3f(0.26, 0.245, 0.23) * (1.0 - 0.18 * smoothstep(0.46, 0.49, max(g.x, g.y)) * detail);\n      }\n      col = mix(col, vec3f(0.035, 0.05, 0.022) * (0.85 + 0.3 * vnoise(p.xz * 0.35, 12)), dens);\n      s.alb = col;\n      s.spec = 0.5 * road * (1.0 - dens);\n      s.refl = (0.05 + 0.55 * fres) * road * (1.0 - dens);\n      s.rough = 0.012;\n      let lampA = 9.0 * round(along / 9.0);\n      let ld = vec2f(along - lampA, e - 2.9);\n      s.emi = zoneLamp((cell.fl >> 15) & 7) * exp(-dot(ld, ld) * 0.35) * u.windows * 0.16 * road * (1.0 - dens);\n      // the car over this bit of road, found once for its shadow, its police lights and its head and tail lights\n      let carHere = road > 0.5 && (t < 250.0 || u.windows > 0.15);\n      var cq: CarQ;\n      cq.ok = 0.0;\n      if (carHere) { cq = carsQ(vec3f(p.x, 0.6, p.z)); }\n      if (road > 0.5 && t < 250.0) {\n        if (cq.ok > 0.5) {\n          let under = (1.0 - smoothstep(1.7, 2.8, abs(cq.la))) * (1.0 - smoothstep(0.75, 1.35, abs(cq.lat)));\n          s.alb *= 1.0 - 0.7 * under;\n          s.refl *= 1.0 - 0.8 * under;\n          if (cq.kind >= 4 && cq.kind <= 6) {\n            let fl2 = step(0.5, fract(u.time * 2.6 + f32(cq.seed & 7) * 0.1));\n            s.emi += select(vec3f(0.1, 0.25, 1.0), vec3f(1.0, 0.1, 0.08), fl2 > 0.5) * exp(-(cq.la * cq.la * 0.05 + cq.lat * cq.lat * 0.3)) * 0.5 * (0.3 + u.windows);\n          }\n        }\n      }\n      if (u.windows > 0.15 && road > 0.5) {\n        if (cq.ok > 0.5 && cq.la > 2.0) {\n          s.emi += vec3f(1.0, 0.9, 0.75) * exp(-(cq.la - 7.0) * (cq.la - 7.0) / 22.0) * exp(-cq.lat * cq.lat * 0.5) * 0.22 * u.windows;\n        }\n        if (cq.ok > 0.5 && cq.la < -2.0) {\n          s.emi += vec3f(1.0, 0.08, 0.04) * exp(-(cq.la + 3.0) * (cq.la + 3.0) / 3.0) * exp(-cq.lat * cq.lat) * 0.12 * u.windows;\n        }\n      }\n      var wet = 0.0;\n      let lxI = round(p.x / CS);\n      let lzI = round(p.z / CS);\n      let nearX = abs(p.x - lxI * CS) < 3.4;\n      let nearZ = abs(p.z - lzI * CS) < 3.4;\n      let cX = nearX && canalAt(i32(lxI), 1, p.z);\n      let cZ = nearZ && canalAt(i32(lzI), 2, p.x);\n      if ((cX && !(nearZ && !cZ)) || (cZ && !(nearX && !cX))) { wet = 1.0; }\n      if ((cell.fl & 32) != 0 && e > 4.0) { wet = 1.0; }\n      // rain wets the streets; puddles form and low districts flood, then drain as it dries\n      let wetG = u.p9;\n      let flood = max(smoothstep(0.92 - 0.28 * wetG, 0.96 - 0.28 * wetG, vnoise(p.xz / 650.0, 16)),\n                      smoothstep(0.74 - 0.16 * wetG, 0.78 - 0.16 * wetG, vnoise(p.xz / 7.0, 17)) * wetG) * road;\n      s.alb *= 1.0 - 0.3 * wetG * road;\n      s.refl = mix(s.refl, 0.08 + 0.55 * fres, 0.6 * wetG * road);\n      if (wet > 0.5) {\n        s.alb = vec3f(0.008, 0.016, 0.02);\n        s.refl = 0.2 + 0.75 * fres;\n        s.spec = 1.4;\n        s.rough = 0.004;\n        s.emi *= 0.3;\n        s.wet = 1.0;\n      } else if (flood > 0.0) {\n        s.refl = mix(s.refl, 0.15 + 0.7 * fres, flood);\n        s.rough = mix(s.rough, 0.004, flood);\n        s.wet = 0.5 * flood;\n      }\n      if ((cell.fl & 64) != 0 && cell.typ == 1) {\n        let gg = garageGeom(cellFull(ci));\n        let k = (gg.x - select(lq.y, lq.x, gg.z > 0.5)) * gg.y;\n        let l = select(lq.x, lq.y, gg.z > 0.5) - gg.w;\n        if (k > -0.05 && k < 5.6 && abs(l) < 2.65) {\n          let edge = max(abs(l) - 2.2, max(0.4 - k, k - 5.1));\n          let stripe = step(0.5, fract((l + k) * 1.5));\n          s.alb = select(vec3f(0.12, 0.12, 0.13), mix(vec3f(0.05), vec3f(0.9, 0.7, 0.05), stripe), edge > 0.0);\n          s.emi = vec3f(0.0);\n          s.refl = 0.05;\n          s.wet = 0.0;\n        }\n      }\n      let bg = vec2i(floor(p.xz / BIG));\n      if (giantHasW(bg) && !isHall(bg)) {\n        let gd = length(p.xz - (vec2f(bg) + 0.5) * BIG);\n        let vein = 1.0 - smoothstep(0.0, 0.025, abs(vnoise(p.xz * 0.1, 13) - 0.5));\n        s.emi += glowColor(p) * vein * (1.0 - smoothstep(30.0, 85.0, gd)) * (0.25 + 0.8 * u.windows) * detail;\n      }\n      }\n    }\n    case 1: {\n      let tsel = hsh(cseed, 0, 61);\n      let warmGlass = step(0.62, tsel);\n      if (abs(n.y) > 0.6) {\n        s.alb = vec3f(0.09, 0.09, 0.1);\n        s.spec = 0.2;\n      } else {\n        let cfz = cellFull(ci);\n        let mega = ((cfz.fl >> 15) & 7) == 6;\n        // Life: about two in five round towers run the shared board in their windows, one column per window\n        // tall towers first: twelve floors or more hold a gun and room for its gliders, so most of them run it; shorter\n        // ones only now and then (not never: a few rows of blinkers and gliders still read)\n        let lifeP = select(0.25, 0.85, cfz.h >= 12.0 * 3.6);\n        let lifeT = cfz.v >= 0.4 && cfz.v < 0.72 && !mega && hsh(cseed, 5, 781) < lifeP;\n        let lang = fract(atan2(lq.y - cfz.off.y, lq.x - cfz.off.x) / 6.2831853 + 1.0);\n        let fx = select(facU / select(1.5, 1.1, mega), lang * 32.0, lifeT);\n        let fy = p.y / select(3.6, 3.0, mega);\n        let gx = fract(fx);\n        let gy = fract(fy);\n        let mull = (1.0 - smoothstep(0.02, select(0.045, 0.12, mega), min(gx, 1.0 - gx))) * detail;\n        let span = smoothstep(select(0.84, 0.72, mega), select(0.86, 0.74, mega), gy) * detail;\n        let opaque = max(mull, span);\n        let glass = mix(vec3f(0.018, 0.03, 0.045), vec3f(0.045, 0.036, 0.028), warmGlass);\n        s.alb = mix(glass, mix(vec3f(0.13, 0.135, 0.145), vec3f(0.17, 0.15, 0.12), warmGlass), opaque);\n        s.tint = mix(vec3f(0.82, 0.9, 1.0), vec3f(1.0, 0.9, 0.78), warmGlass);\n        s.spec = 1.0;\n        s.rough = 0.012;\n        let wid = i32(floor(fx)) + cseed;\n        let fl = i32(floor(fy));\n        let ep = i32(floor(u.time / 40.0 + hsh(wid, fl, 67) * 7.0));\n        let hr = hsh(wid, fl * 131 + ep * 7, 62);\n        let litP = 0.03 + 0.13 * u.windows;\n        var lit = step(hr, litP) * (1.0 - opaque);\n        if (hsh(cseed, 1, 69) < 0.14) { lit = step(0.72, 0.5 + 0.5 * sin(floor(fx) * 0.9 + floor(fy) * 0.45 - u.time * 1.6)) * (1.0 - opaque); }\n        let wc = mix(vec3f(1.0, 0.66, 0.38), vec3f(0.7, 0.84, 1.0), step(0.78, fract(hr * 13.7)));\n        let nearE = lit * (0.2 + 0.6 * fract(hr * 7.3));\n        let farE = litP * 0.55;\n        s.emi = wc * mix(farE, nearE, detail) * u.windows * 0.85;\n        if (lifeT) {\n          // the cells stay sharp much further out than the other windows (they are what a visitor looks for), and\n          // bright enough to see by day\n          // the round towers' board (lifeColR, its gun facing Conway Corner), 32 columns round; a row as tall as a\n          // column is wide (a 64-column board in 3.6 m floors read as thin stripes, as on the organic towers)\n          let lifeD = 1.0 - smoothstep(350.0, 900.0, t);\n          let rrL = min(cfz.w.x, cfz.w.y) * 0.85;\n          let cellHL = max(0.8, (4.0 * (cfz.w.x + cfz.w.y) - 1.717 * rrL) / 32.0);\n          let rowL = (cfz.h - p.y) / cellHL;\n          let gyL = fract(rowL);\n          let opL = max(mull, (1.0 - smoothstep(0.03, 0.07, min(gyL, 1.0 - gyL))) * detail);\n          let lc = lifeColR(i32(floor(fx)), i32(floor(rowL)));\n          lit = max(lc.x, max(lc.y, lc.z)) * (1.0 - opL);\n          s.alb = mix(glass, mix(vec3f(0.13, 0.135, 0.145), vec3f(0.17, 0.15, 0.12), warmGlass), opL);\n          s.emi = mix(vec3f(0.06, 0.12, 0.09), lc * (1.0 - opL), lifeD) * (1.6 + 0.8 * u.windows);\n        }\n        // Life on the flat faces of the stepped towers (owner, September 2026: their window grid \"looks more naturally\n        // Conway-esque\" than the round towers). A cell is a pane split by a transom, 1.5 m by 1.8 m; 40 rows from the\n        // top of the top tier; each face shows its own run of columns (16 apart), so no face repeats another\n        let lifeF = cfz.v < 0.4 && !mega && hsh(cseed, 5, 781) < select(0.15, 0.5, cfz.h >= 12.0 * 3.6);\n        let fyF = (cfz.h * 1.06 - p.y) / 1.8;\n        let onBoard = lifeF && fyF >= 0.0 && fyF < 40.0;\n        if (onBoard) {\n          let face = select(select(2, 0, n.x > 0.0), select(3, 1, n.z > 0.0), abs(n.z) > abs(n.x));\n          let gyF = fract(fyF);\n          let opF = max(mull, (1.0 - smoothstep(0.03, 0.07, min(gyF, 1.0 - gyF))) * detail);\n          let lifeD = 1.0 - smoothstep(350.0, 900.0, t);\n          let lc = lifeCol(i32(floor(facU / 1.5)) + face * 16 + (cseed & 63), i32(floor(fyF)));\n          lit = max(lc.x, max(lc.y, lc.z)) * (1.0 - opF);\n          s.alb = mix(glass, mix(vec3f(0.13, 0.135, 0.145), vec3f(0.17, 0.15, 0.12), warmGlass), opF);\n          s.emi = mix(vec3f(0.06, 0.12, 0.09), lc * (1.0 - opF), lifeD) * (1.6 + 0.8 * u.windows);\n        }\n        s.refl = (0.05 + 0.85 * pow(1.0 - ndv, 4.0)) * (1.0 - opaque * 0.75) * (1.0 - lit * 0.8);\n        // rebuilt, not generated: on one tower in three a band of floors was redone in concrete with small windows;\n        // elsewhere a pane in sixteen was replaced with glass that does not quite match\n        if (!lifeT && !onBoard && !mega) {\n          let b0 = floor(hsh(cseed, 9, 811) * max(cfz.h / 3.6, 1.0) * 0.7);\n          let bn = 2.0 + floor(hsh(cseed, 10, 812) * 5.0);\n          if (hsh(cseed, 11, 813) < 0.33 && fy >= b0 && fy < b0 + bn) {\n            let small = step(0.3, gx) * step(gx, 0.7) * step(0.35, gy) * step(gy, 0.72);\n            s.alb = mix(vec3f(0.3, 0.27, 0.24) * (0.8 + 0.3 * vnoise(vec2f(facU * 0.7, p.y * 0.5), 824)), glass, small);\n            s.emi *= small;\n            s.refl *= small;\n            s.spec = mix(0.15, 1.0, small);\n            s.rough = mix(0.3, 0.012, small);\n          } else if (hsh(i32(floor(fx)) + cseed, i32(floor(fy)), 825) < 0.0625) {\n            s.alb += vec3f(0.03, 0.035, 0.018);\n            s.tint = vec3f(0.88, 1.0, 0.82);\n            s.rough = 0.05;\n          }\n        }\n        if (mega) {\n          // the dorms, where the people are: capsule homes two to a floor, one round window each, pastel bands of\n          // panelling, and nearly everyone in, lit blue and violet by their headsets at any hour\n          let fy2 = p.y / 1.5;\n          let pr = length(vec2f((gx - 0.5) * 1.1, (fract(fy2) - 0.5) * 1.5));\n          let port = (1.0 - smoothstep(0.38, 0.42, pr)) * detail + (1.0 - detail) * 0.35;\n          let rim = smoothstep(0.4, 0.43, pr) * (1.0 - smoothstep(0.46, 0.5, pr)) * detail;\n          let pal = hsh(i32(floor(fy2 / 6.0)), cseed, 72);\n          let panel = 0.3 + 0.3 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + pal));\n          s.alb = mix(panel, vec3f(0.015, 0.02, 0.03), port);\n          s.alb = mix(s.alb, vec3f(0.6, 0.62, 0.66), rim);\n          s.spec = mix(0.4, 1.0, port + rim);\n          s.rough = mix(0.5, 0.02, port);\n          let pw = i32(floor(fx)) + cseed;\n          let pf = i32(floor(fy2));\n          let hp = hsh(pw, pf, 73);\n          let home = step(hp, 0.9);\n          let flick = 0.45 + 0.55 * hsh(pw, pf * 7 + i32(floor(u.time * (3.0 + 4.0 * hp) + hp * 9.0)), 74);\n          var sc = mix(vec3f(0.3, 0.45, 1.0), vec3f(0.75, 0.35, 1.0), fract(hp * 5.3));\n          if (fract(hp * 17.1) > 0.85) { sc = vec3f(1.0, 0.62, 0.35); }\n          let nearD = sc * flick * home;\n          let farD = mix(vec3f(0.3, 0.45, 1.0), vec3f(0.75, 0.35, 1.0), 0.4) * 0.6;\n          s.emi = mix(farD, nearD, detail) * port * (0.35 + 0.9 * u.windows);\n          s.refl = (0.05 + 0.6 * pow(1.0 - ndv, 4.0)) * (port + rim) * 0.5;\n        }\n        if ((cfz.egg & 63) == 28 && u.windows > 0.2) {\n          // one tower shows a heart in its lit windows\n          let lu2 = select(lq.y - cfz.off.y, lq.x - cfz.off.x, abs(n.x) < abs(n.z));\n          let hx = (floor(lu2 / 1.5) + 0.5) / 4.5;\n          let hy = (floor((p.y - cfz.h * 0.6) / 3.6) + 0.5) / 4.0;\n          if (abs(hx) < 1.4 && abs(hy) < 1.4) {\n            let k = hx * hx + hy * hy - 1.0;\n            let inH = step(k * k * k - hx * hx * hy * hy * hy, 0.0);\n            s.emi = vec3f(1.0, 0.25, 0.45) * inH * (1.0 - opaque) * u.windows * 1.6;\n          }\n        }\n      }\n    }\n    case 10: {\n      s.alb = vec3f(0.3, 0.3, 0.31);\n      s.spec = 0.3;\n      if (p.y > cellHead(ci).h + 13.0) {\n        var blink = smoothstep(0.75, 0.8, fract(u.time * 0.6 + f32(cseed & 63) * 0.13));\n        // two masts in five key the city's Morse (morse.js, ev.wx.y) instead of the steady beat\n        if (hsh(cseed, 9, 790) < 0.4) { blink = ev.wx.y; }\n        s.emi = vec3f(1.0, 0.08, 0.04) * (0.4 + 5.0 * blink);\n      }\n    }\n    case 12: {\n      let cq = carsQ(p);\n      let py = p.y - cq.yb;\n      let k = cq.kind;\n      let pal = hsh(cq.seed, 0, 76);\n      var paint = vec3f(0.5, 0.52, 0.55);\n      if (pal < 0.22) { paint = vec3f(0.025, 0.027, 0.03); } else if (pal < 0.4) { paint = vec3f(0.78, 0.77, 0.74); }\n      else if (pal < 0.5) { paint = vec3f(0.42, 0.04, 0.035); } else if (pal < 0.6) { paint = vec3f(0.04, 0.11, 0.28); }\n      var hl = 2.0;\n      var glassY = 1.22;\n      var barY = 99.0;\n      switch k {\n        case 1: { paint = vec3f(0.85, 0.62, 0.05); }\n        case 2: { hl = 2.2; glassY = 1.45; }\n        case 3: { hl = 2.1; glassY = 0.95; }\n        case 4: { paint = select(vec3f(0.02, 0.03, 0.06), vec3f(0.9), py > 0.9); barY = 1.63; }\n        case 5: { paint = select(vec3f(0.92), vec3f(0.85, 0.08, 0.06), abs(py - 1.0) < 0.12); hl = 2.4; glassY = 1.7; barY = 2.03; }\n        case 6: { paint = vec3f(0.7, 0.05, 0.03); hl = 3.0; glassY = 1.6; }\n        case 7: { paint = vec3f(0.6, 0.02, 0.02); hl = 2.1; glassY = 0.95; }\n        case 8: { paint = select(vec3f(0.3, 0.17, 0.08), vec3f(0.85, 0.83, 0.78), py > 0.46); hl = 99.0; glassY = 0.95; }\n        default: {}\n      }\n      let glassy = step(glassY, py) * step(py, min(barY, 1.95) - 0.02) * select(1.0, 0.0, k == 8 || k == 6);\n      s.alb = mix(paint, vec3f(0.015), glassy);\n      s.spec = 1.4;\n      // chrome speed stripes along the flanks\n      if (k != 8 && k != 6 && (abs(py - 0.7) < 0.025 || abs(py - 0.6) < 0.018)) { s.alb = vec3f(0.85, 0.86, 0.88); s.spec = 2.0; }\n      s.refl = 0.08 + 0.6 * pow(1.0 - ndv, 3.0);\n      let lampY = 1.0 - smoothstep(0.08, 0.16, abs(py - select(0.78, 1.0, k == 2 || k == 5 || k == 6)));\n      let side = smoothstep(0.3, 0.42, abs(cq.lat));\n      let on = 0.3 + 1.2 * u.windows;\n      if (cq.la > hl) { s.emi = vec3f(1.0, 0.95, 0.85) * lampY * side * on * 3.0; }\n      if (cq.la < -hl) { s.emi = vec3f(1.0, 0.05, 0.03) * lampY * side * on * 2.2; }\n      if (k == 1 && py > 1.54) { s.emi = vec3f(1.0, 0.75, 0.2) * on * 1.5; }\n      let flash = step(0.5, fract(u.time * 2.6 + f32(cq.seed & 7) * 0.1));\n      if (py > barY || (k == 6 && py > 2.03 && cq.la > 2.2)) {\n        s.emi = select(vec3f(0.1, 0.3, 1.0), vec3f(1.0, 0.08, 0.06), (cq.lat < 0.0) != (flash > 0.5)) * 4.0;\n      }\n      if (k == 8 && cq.la < -1.9 && py > 0.9) { s.emi = vec3f(1.0, 0.6, 0.25) * on * 1.2; }\n    }\n    case 14: {\n      let aq = airQ(p);\n      s.alb = vec3f(0.78, 0.8, 0.83);\n      s.spec = 1.2;\n      s.refl = 0.3 * pow(1.0 - ndv, 3.0);\n      let strobe = step(0.93, fract(u.time * 0.9 + aq.w * 0.37));\n      if (abs(aq.z) > 1.7) {\n        s.emi = select(vec3f(1.0, 0.1, 0.08), vec3f(0.1, 1.0, 0.35), aq.z > 0.0) * (0.8 + 1.5 * u.windows) + vec3f(6.0) * strobe;\n      }\n      if (n.y < -0.5) { s.emi += vec3f(0.45, 0.8, 1.0) * (0.25 + 1.2 * u.windows); }\n    }\n    case 13: {\n      if (n.y > 0.5) {\n        s.alb = mix(vec3f(0.04, 0.085, 0.028), vec3f(0.1, 0.14, 0.04), vnoise(p.xz * 1.1 + vec2f(p.y), 22));\n        s.trans = 0.6;\n        s.spec = 0.05;\n      } else {\n        s.alb = vec3f(0.74, 0.72, 0.66);\n        s.spec = 0.3;\n      }\n    }\n    case 15: {\n      let lc = p.xz - (vec2f(ci) + 0.5) * CS;\n      let fy = fract(p.y / 4.2);\n      let rib = smoothstep(0.3, 0.34, fy) * (1.0 - smoothstep(0.84, 0.88, fy));\n      s.alb = mix(vec3f(0.74, 0.72, 0.66), vec3f(0.018, 0.028, 0.034), rib * mix(0.6, 1.0, detail));\n      s.spec = mix(0.3, 1.0, rib);\n      s.refl = rib * (0.05 + 0.7 * pow(1.0 - ndv, 4.0));\n      let sec = i32(floor((atan2(lc.y, lc.x) + PI) * 3.0));\n      let fl = i32(floor(p.y / 4.2));\n      let hr = hsh(sec + cseed, fl * 131 + i32(floor(u.time / 45.0 + hsh(sec, fl, 66) * 5.0)) * 7, 65);\n      let litP = 0.05 + 0.2 * u.windows;\n      s.emi = vec3f(1.0, 0.72, 0.45) * rib * mix(litP * 0.5, step(hr, litP) * 0.8, detail) * u.windows * 0.8;\n      // Life (life.js): a screen of square cells round the top of the tower (organicLife, above). The angle is taken\n      // round the tower's own leaning axis, as organic() bends it, so the columns stay upright\n      let cfo = cellFull(ci);\n      let cH = lifeCellH(cfo);\n      let rowF = (cfo.h - 1.5 - p.y) / cH;\n      if (organicLife(cfo) && rowF >= 0.0 && rowF < 80.0) {\n        let ph = cfo.s * 6.2831;\n        let q = lc - cfo.off - vec2f(sin(p.y * 0.045 + ph), cos(p.y * 0.038 + ph * 1.3)) * (1.0 + cfo.v) * smoothstep(0.0, 30.0, p.y);\n        let fxL = fract(atan2(q.y, q.x) / 6.2831853 + 1.0) * LIFE_WIN;\n        let gx = fract(fxL);\n        let gy = fract(rowF);\n        // a pale grid between the cells, so the board reads as a board even when most of it is dead\n        let grid = (1.0 - smoothstep(0.015, 0.045, min(min(gx, 1.0 - gx), min(gy, 1.0 - gy)))) * detail;\n        let lifeD = 1.0 - smoothstep(350.0, 900.0, t);\n        let lcol = lifeColR(i32(floor(fxL)), i32(floor(rowF)));\n        s.alb = mix(vec3f(0.012, 0.018, 0.022), vec3f(0.16, 0.16, 0.15), grid);\n        s.spec = mix(1.0, 0.3, grid);\n        s.refl = (1.0 - grid) * (0.04 + 0.4 * pow(1.0 - ndv, 4.0)) * (1.0 - min(1.0, dot(lcol, vec3f(1.0))));\n        s.emi = mix(vec3f(0.06, 0.12, 0.09), lcol * (1.0 - grid), lifeD) * (2.0 + 0.6 * u.windows);\n      }\n    }\n    case 2: {\n      let pick = hsh(cseed, 0, 63);\n      var stone = vec3f(0.6, 0.54, 0.46);\n      if (pick > 0.7) { stone = vec3f(0.64, 0.62, 0.58); } else if (pick < 0.25) { stone = vec3f(0.46, 0.29, 0.22); }\n      let china = ((cellHead(ci).fl >> 15) & 7) == 3;\n      if (china) { stone = select(vec3f(0.55, 0.08, 0.05), vec3f(0.62, 0.5, 0.2), pick > 0.8); }\n      if (n.y > 0.35) {\n        s.alb = select(stone * 0.9, vec3f(0.06, 0.28, 0.22), china);\n      } else if (abs(n.y) < 0.3) {\n        let fx = facU / 3.0;\n        let fy = p.y / 4.8;\n        let gx = fract(fx) - 0.5;\n        let gy = fract(fy);\n        let wx = abs(gx) - 0.16;\n        let archd = select(max(wx, 0.22 - gy), length(vec2f(gx, gy - 0.62)) - 0.16, gy > 0.62);\n        let win = (1.0 - smoothstep(-0.01, 0.01, archd)) * step(1.2, p.y) * detail;\n        let course = smoothstep(0.44, 0.5, abs(fract(p.y / 0.9) - 0.5)) * 0.1 * detail;\n        s.alb = mix(stone * (1.0 - course), vec3f(0.02, 0.02, 0.025), win);\n        let wid = i32(floor(fx)) + cseed;\n        let fl = i32(floor(fy));\n        let hr = hsh(wid, fl * 131 + i32(floor(u.time / 50.0 + hsh(wid, fl, 68) * 7.0)) * 7, 64);\n        let litP = 0.05 + 0.2 * u.windows;\n        s.emi = vec3f(1.0, 0.58, 0.28) * mix(litP * 0.12, win * step(hr, litP), detail) * u.windows * 0.6;\n        s.refl = win * 0.25 * pow(1.0 - ndv, 3.0);\n      } else {\n        s.alb = stone * 0.8;\n      }\n      s.alb *= 0.72 + 0.28 * smoothstep(0.0, 9.0, p.y);\n      s.spec = 0.15;\n    }\n    case 11: {\n      s.alb = vec3f(0.12, 0.13, 0.15);\n      s.spec = 0.35;\n      s.refl = 0.06 * pow(1.0 - ndv, 3.0);\n    }\n    case 7: {\n      let streak = vnoise(vec2f(facU * 0.8, p.y * 0.15), 15);\n      s.alb = mix(vec3f(0.2, 0.42, 0.37), vec3f(0.13, 0.28, 0.26), streak * detail);\n      s.spec = 0.45;\n      s.refl = 0.08 * pow(1.0 - ndv, 3.0);\n    }\n    case 8: {\n      let stone = vec3f(0.42, 0.4, 0.35);\n      let mossy = smoothstep(0.35, 0.75, n.y * 0.4 + 0.5 + (vnoise(vec2f(p.x + p.z, p.y * 0.35), 17) - 0.5) * 0.8 - p.y * 0.01);\n      s.alb = mix(stone, vec3f(0.06, 0.1, 0.03), mossy);\n      s.spec = 0.1;\n    }\n    case 4: {\n      let tb = treeBk(p);\n      let hc = tb.z;\n      let ha = tb.w;\n      let sp = i32(floor(ha));\n      let hf = fract(ha);\n      var leaf = mix(vec3f(0.032, 0.058, 0.024), vec3f(0.07, 0.098, 0.034), hc);\n      switch sp {\n        case 1: { leaf = mix(vec3f(0.018, 0.045, 0.03), vec3f(0.035, 0.07, 0.04), hc); }\n        case 2: { leaf = mix(vec3f(0.09, 0.2, 0.04), vec3f(0.16, 0.26, 0.05), hc); }\n        case 3: { leaf = vec3f(0.12, 0.24, 0.09) * (0.8 + 0.2 * step(0.5, fract(atan2(p.z - floor(p.z), p.x - floor(p.x)) * 2.0))); }\n        case 5: { leaf = mix(vec3f(0.14, 0.15, 0.06), vec3f(0.2, 0.2, 0.08), hc); }\n        default: { if (hf > 0.93) { leaf = vec3f(0.24, 0.085, 0.025); } else if (hf > 0.87) { leaf = vec3f(0.24, 0.18, 0.04); } }\n      }\n      let clump = vnoise(p.xz * 1.4 + vec2f(p.y * 0.9, 0.0), 18);\n      leaf *= mix(1.0, 0.75 + 0.5 * clump, detail);\n      // Titan flora: dark, waxy fronds in muted ochres, maroons and olive, varying from plant to plant, with\n      // sparse bioluminescent points that only show after dark; the glow stalks' bulbs light up fully\n      let tone = hue3(0.02 + 0.14 * hc + 0.06 * hf);\n      leaf = mix(leaf, mix(vec3f(0.06, 0.035, 0.03), tone * 0.12, 0.6), 0.6) * (0.8 + 0.4 * clump);\n      let glowHue = select(select(select(0.47, 0.55, sp == 1), 0.12, sp == 3), 0.9, sp == 5) + hc * 0.1;\n      let tip = step(0.84, vnoise(p.xz * 2.6 + vec2f(p.y * 3.1, 0.0), 131)) * (0.65 + 0.35 * sin(u.time * 0.9 + hc * 25.0));\n      let bulb = select(0.0, 1.0, sp == 3);\n      s.emi = hue3(glowHue) * (tip * 0.7 + bulb * 0.6 + 0.01) * (0.02 + 1.2 * u.windows * u.windows) * select(select(1.0, 0.3, sp == 0), 0.6, sp == 1);\n      s.alb = leaf;\n      s.spec = 0.08;\n      s.trans = 1.0;\n    }\n    case 5: {\n      let tbk = treeBk(p);\n      let spk = i32(floor(tbk.w));\n      s.alb = select(select(vec3f(0.07, 0.058, 0.046), vec3f(0.3, 0.24, 0.16) * (0.8 + 0.2 * step(0.5, fract(p.y * 2.5))), spk == 2), vec3f(0.26, 0.24, 0.22), spk == 4);\n      s.spec = 0.05;\n    }\n    case 16: {\n      let cf = cellFull(ci);\n      let g = signGeom(cf);\n      let lc = vec3f(lq.x, p.y, lq.y) - g.ctr;\n      let wdt = select(g.half.z, g.half.x, g.axisX) * 2.0;\n      var uu = select(lc.z, lc.x, g.axisX) * g.sgn + wdt * 0.5;\n      let fN = select(n.x, n.z, g.axisX) * g.sgn;\n      if (select(fN > 0.0, fN < 0.0, g.axisX)) { uu = wdt - uu; }\n      let vv = g.half.y - lc.y;\n      let pxs = wdt / 7.0;\n      var bw = array<u32, 10>(16u, 17u, 0u, 1u, 6u, 11u, 2u, 5u, 44u, 50u);\n      let word = bw[min(u32(hsh(cf.seed, 6, 45) * 10.0), 9u)];\n      let txt = mix(0.35, neonText(word, vec2f(uu / pxs - 1.0, vv / pxs - 0.6), true), detail);\n      let border = 1.0 - smoothstep(0.0, pxs * 0.35, min(min(uu, wdt - uu), min(vv, 2.0 * g.half.y - vv)));\n      let colr = neonColor(hsh(cf.seed, 5, 44));\n      let on = fritz(cf.seed + 11) * (0.2 + 1.1 * u.windows);\n      s.alb = vec3f(0.025, 0.025, 0.03);\n      s.spec = 0.5;\n      if (abs(select(n.z, n.x, g.axisX)) > 0.7 || abs(n.y) > 0.7) { s.emi = colr * 0.3 * on; }\n      else { s.emi = (colr * txt * 2.6 + colr * border * 0.9) * on; }\n    }\n    case 17: {\n      let dq = droneQ(p);\n      s.alb = vec3f(0.07, 0.07, 0.08);\n      s.spec = 0.8;\n      if (abs(dq.y) > 0.3 && abs(dq.z) > 0.3) {\n        let blink = step(0.8, fract(u.time * 1.5 + dq.w * 0.13));\n        s.emi = select(vec3f(1.0, 0.1, 0.1), vec3f(0.1, 1.0, 0.3), dq.z > 0.0) * (0.5 + 3.0 * blink);\n      }\n    }\n    case 18: {\n      let cf = cellFull(ci);\n      let ly = p.y - cf.h * select(1.0, 1.06, cf.v < 0.4);\n      s.alb = select(vec3f(0.9, 0.9, 0.88), vec3f(0.8, 0.05, 0.05), abs(ly - 4.0) < 0.22 || abs(ly - 4.6) < 0.12);\n      s.spec = 0.9;\n      s.refl = 0.1 + 0.4 * pow(1.0 - ndv, 3.0);\n      s.emi = vec3f(1.0, 0.3, 0.4) * 0.15 * u.windows;\n    }\n    case 19: {\n      let q = vec3f(lq.x, p.y - 10.4, lq.y);\n      let a = atan2(q.y, q.x);\n      s.alb = vec3f(0.55, 0.56, 0.6);\n      s.spec = 0.8;\n      let bulbs = step(0.6, fract(a / (2.0 * PI) * 64.0)) * step(7.9, length(q.xy));\n      s.emi = mix(vec3f(1.0, 0.8, 0.4), vec3f(1.0, 0.2, 0.6), 0.5 + 0.5 * sin(a * 8.0 - u.time * 3.0)) * bulbs * (0.1 + 1.2 * u.windows);\n    }\n    case 20: {\n      let a = atan2(p.y - 10.4, lq.x) - (u.time * 0.05 + f32(cseed & 63));\n      let hc = hsh(i32(round(a / (2.0 * PI / 16.0))), cseed, 70);\n      s.alb = neonColor(hc) * 0.6;\n      s.spec = 0.6;\n      s.emi = vec3f(1.0, 0.8, 0.55) * step(0.5, fract(p.y * 1.3)) * 0.4 * u.windows;\n    }\n    case 21: {\n      s.alb = vec3f(0.3, 0.18, 0.1);\n      let top = step(0.95, p.y) * step(p.y, 1.05);\n      s.emi = (0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + vnoise(p.xz * 3.0, 32) * 2.0))) * top * 0.25 * (0.3 + u.windows);\n    }\n    case 22: {\n      let stall = round(lq.x / 3.1) + select(0.0, 10.0, lq.y > 0.0);\n      let c1 = neonColor(hsh(i32(stall), cseed, 71));\n      s.alb = mix(c1 * 0.7, vec3f(0.85), step(0.5, fract(lq.x * 2.0)));\n      s.trans = 0.5;\n    }\n    case 23: {\n      s.alb = vec3f(0.5, 0.1, 0.05);\n      s.emi = vec3f(1.0, 0.3, 0.1) * (0.4 + 2.0 * u.windows);\n    }\n    case 24: {\n      // the walkers, dressed part by part (see pedFigure for the ids)\n      gPT = true;\n      gPB = 1e5;\n      let pq = pedQ(p);\n      gPT = false;\n      let key = i32(pq.w) - 1;\n      let ln = key & 1;\n      let kind = pedKind(ci, ln, key);\n      let hs = hsh(key, ci.x * 7 + ci.y, 97);\n      let lit = 0.35 + 1.4 * u.windows;\n      let fr = pow(1.0 - ndv, 3.0);\n      s.rough = 0.55;\n      s.spec = 0.4;\n      switch gPP {\n        case 0: { s.alb = mix(vec3f(0.55, 0.38, 0.28), vec3f(0.28, 0.18, 0.13), fract(hs * 3.7)); s.rough = 0.6; }\n        case 1: {\n          // suits: dusty workwear for the lopers, dark for the gliders, bright for the fast lane, coats on the riders\n          var suit = vec3f(0.62, 0.42, 0.2);\n          if (hs < 0.25) { suit = vec3f(0.16, 0.36, 0.38); } else if (hs < 0.5) { suit = vec3f(0.7, 0.68, 0.62); } else if (hs < 0.7) { suit = vec3f(0.5, 0.12, 0.08); }\n          if (kind == 3) { suit = vec3f(0.07, 0.07, 0.08); }\n          if (kind == 4) { suit = neonColor(fract(hs * 3.1)) * 0.45 + vec3f(0.1); }\n          if (kind == 0) { suit = mix(vec3f(0.05, 0.05, 0.06), vec3f(0.25, 0.22, 0.2), hs); if (hs > 0.8) { suit = neonColor(fract(hs * 9.1)) * 0.35; } }\n          // workwear, not a toy: quilted insulation in bands, a stitched seam down each side, a retroreflective band\n          // at the chest and the shins that flares when it faces you, wear and grime in the weave, and tholin dust\n          // climbing from the boots (heaviest on the lopers, who bound through it)\n          let wv = vn3(p * 55.0, 931).x;\n          let mo = vn3(p * 6.0, 932).x;\n          let quilt = 1.0 - 0.22 * pow(abs(sin(p.y * 26.0)), 12.0) * step(0.95, p.y) * step(p.y, 1.45);\n          var a = suit * quilt * (0.82 + 0.26 * wv) * (0.85 + 0.25 * mo);\n          a = mix(a, a * 0.55 + vec3f(0.03), step(0.985, fract(p.x * 3.0 + p.z * 3.0 + hs * 7.0)) * step(0.9, p.y));\n          if (kind != 3 && kind != 0) {\n            let band = max(step(abs(p.y - 1.24), 0.025), step(abs(p.y - 0.34), 0.02));\n            a = mix(a, vec3f(0.6, 0.62, 0.58), band * 0.8);\n            s.emi = vec3f(0.9, 0.95, 0.85) * band * pow(ndv, 4.0) * (0.04 + 0.35 * u.windows);\n          }\n          let dustH = select(0.35, 0.7, kind == 2) + 0.2 * mo;\n          a = mix(a, vec3f(0.32, 0.2, 0.1) * (0.8 + 0.3 * wv), smoothstep(dustH, 0.05, p.y) * 0.85);\n          s.alb = a;\n          s.rough = 0.75;\n          s.spec = 0.22 + 0.2 * mo;\n        }\n        case 2: {\n          // boots and gloves: scuffed rubber, caked with tholin at the soles\n          let sc = vn3(p * 40.0, 933).x;\n          s.alb = mix(vec3f(0.05, 0.05, 0.055) * (0.8 + 0.5 * sc), vec3f(0.28, 0.17, 0.09), smoothstep(0.14, 0.02, p.y) * 0.9);\n          s.rough = 0.45 + 0.3 * sc;\n          s.spec = 0.5;\n        }\n        case 3: {\n          // visors: black glass with the sky in it, the face faintly lit inside; gold for the gliders and skaters\n          s.alb = vec3f(0.012);\n          s.refl = 0.3 + 0.6 * fr;\n          s.spec = 1.6;\n          s.rough = 0.02;\n          if (kind >= 3) { s.tint = vec3f(1.0, 0.78, 0.4); }\n          s.emi = vec3f(1.0, 0.7, 0.45) * (0.03 + 0.18 * u.windows);\n        }\n        case 4: {\n          // packs, belts and fittings: painted metal chipped to bare at the edges, a stencilled stripe on some\n          let ch = vn3(p * 30.0, 934).x;\n          s.alb = mix(mix(vec3f(0.34, 0.35, 0.37), vec3f(0.42, 0.3, 0.12), step(0.6, hs)), vec3f(0.55, 0.56, 0.58), step(0.72, ch));\n          s.alb *= 0.8 + 0.3 * vn3(p * 7.0, 935).x;\n          s.spec = 0.9;\n          s.rough = 0.3 + 0.3 * ch;\n        }\n        case 5: {\n          let cc = neonColor(fract(hs * 5.7));\n          s.alb = cc * 0.6;\n          s.trans = 0.45;\n          s.emi = cc * (0.05 + 0.4 * u.windows);\n        }\n        case 6: { s.alb = vec3f(0.1); s.emi = select(vec3f(1.0, 0.55, 0.2), vec3f(0.35, 0.9, 1.0), p.y > 1.5 || kind == 2) * lit; }\n        case 7: {\n          // android shells: lacquer, chrome, brass or porcelain\n          var shell = vec3f(0.75, 0.76, 0.78);\n          if (hs < 0.25) { shell = vec3f(0.03, 0.03, 0.035); } else if (hs < 0.55) { shell = vec3f(0.72, 0.52, 0.25); } else if (hs < 0.75) { shell = vec3f(0.82, 0.8, 0.74); }\n          s.alb = shell;\n          s.spec = 1.3;\n          s.rough = 0.12;\n          s.refl = 0.2 + 0.6 * fr;\n        }\n        case 8: {\n          let glow = mix(vec3f(1.0, 0.75, 0.35), vec3f(0.5, 0.9, 1.0), step(0.5, fract(hs * 7.3)));\n          s.alb = vec3f(0.75, 0.6, 0.3);\n          s.emi = glow * (0.6 + 1.4 * u.windows);\n        }\n        case 9: { s.alb = vec3f(0.08, 0.08, 0.09); s.spec = 0.9; s.rough = 0.3; }\n        case 10: { s.alb = mix(vec3f(0.34, 0.36, 0.4), vec3f(0.55, 0.5, 0.42), step(0.6, hs)); s.spec = 0.85; s.rough = 0.25; }\n        default: { s.alb = vec3f(0.05); s.emi = neonColor(fract(hs * 11.3)) * (0.5 + 1.5 * u.windows); }\n      }\n    }\n    case 25: {\n      let eg = escGeom(cellFull(ci));\n      let P = vec3f(lq.x, p.y, lq.y);\n      let ab = eg.b - eg.a;\n      let hh = clamp(dot(P - eg.a, ab) / dot(ab, ab), 0.0, 1.0);\n      let below = step(P.y, eg.a.y + ab.y * hh - 0.1);\n      let stp = step(0.72, fract(hh * length(ab) / 0.42 - u.time * 0.9));\n      s.alb = vec3f(0.05, 0.07, 0.09);\n      s.refl = 0.25 + 0.6 * pow(1.0 - ndv, 4.0);\n      s.spec = 1.4;\n      s.emi = vec3f(0.6, 0.9, 1.0) * (0.12 + 0.7 * stp * below) * (0.3 + u.windows);\n    }\n    case 26: {\n      let cf = cellFull(ci);\n      let tt = u.time + f32(cf.seed & 1023);\n      let cyc = floor(tt / 26.0);\n      let pal = hsh(i32(cyc), cf.seed + select(0, 1, tt - cyc * 26.0 >= 13.0), 79);\n      var paint = vec3f(0.5, 0.52, 0.55);\n      if (pal < 0.3) { paint = vec3f(0.03); } else if (pal < 0.5) { paint = vec3f(0.8, 0.79, 0.76); } else if (pal < 0.65) { paint = vec3f(0.45, 0.05, 0.04); }\n      s.alb = mix(paint, vec3f(0.015), step(1.22, p.y));\n      s.spec = 1.4;\n      s.refl = 0.08 + 0.6 * pow(1.0 - ndv, 3.0);\n    }\n    case 27: {\n      s.alb = vec3f(0.06, 0.065, 0.07);\n      s.spec = 0.4;\n      if (p.y > 4.02 && abs(n.y) < 0.5) {\n        let cq2 = abs(lq) - vec2f(9.45);\n        let xFacing = abs(n.x) > 0.5;\n        let fu = select(cq2.x, cq2.y, xFacing);\n        let t0 = u.time - select(SIG_G + SIG_A, 0.0, xFacing);\n        let mm = t0 - floor(t0 / SIG_P) * SIG_P;\n        let state = select(select(0, 1, mm >= SIG_G * 0.75 && mm < SIG_G), 2, mm < SIG_G * 0.75);\n        for (var li = 0; li < 3; li++) {\n          let dl = length(vec2f(fu, p.y - (4.88 - f32(li) * 0.33)));\n          let lc = select(select(vec3f(1.0, 0.08, 0.04), vec3f(1.0, 0.6, 0.05), li == 1), vec3f(0.1, 1.0, 0.4), li == 2);\n          s.emi += lc * (1.0 - smoothstep(0.08, 0.11, dl)) * select(0.06, 3.5, li == state);\n        }\n      }\n    }\n    case 28: {\n      let cq = chaseQ(p);\n      let police = cq.w > 0.5;\n      s.alb = select(vec3f(0.04, 0.04, 0.05), vec3f(0.85, 0.86, 0.9), police);\n      s.spec = 1.3;\n      s.refl = 0.1 + 0.5 * pow(1.0 - ndv, 3.0);\n      if (cq.y > 1.9) { s.emi = vec3f(1.0, 0.95, 0.85) * 2.5; }\n      if (cq.y < -2.0) { s.emi = vec3f(1.0, 0.05, 0.03) * 2.5; }\n      if (police && abs(cq.y) < 1.2 && abs(cq.z) > 0.6) {\n        s.emi = select(vec3f(0.1, 0.3, 1.0), vec3f(1.0, 0.08, 0.06), (cq.z < 0.0) != (fract(u.time * 3.2) > 0.5)) * 3.5;\n      }\n      if (!police && abs(cq.z) < 0.5) { s.emi += vec3f(0.1, 0.8, 1.0) * 0.6; }\n    }\n    // accretion (see accrete): a striped awning, grey wall metal, bare concrete where a floor was gutted\n    case 76: {\n      let hc = hsh(cseed, 25, 821);\n      let base = select(select(vec3f(0.55, 0.12, 0.1), vec3f(0.1, 0.32, 0.3), hc > 0.4), vec3f(0.6, 0.45, 0.12), hc > 0.75);\n      s.alb = mix(base, vec3f(0.75, 0.72, 0.64), step(0.5, fract(facU * 2.2)));\n      s.spec = 0.1;\n      s.trans = 0.35;\n    }\n    case 77: {\n      s.alb = vec3f(0.27, 0.28, 0.29) * (0.8 + 0.3 * vnoise(p.xz * 3.0 + vec2f(p.y), 822));\n      s.spec = 0.5;\n      s.rough = 0.2;\n      s.refl = 0.06;\n    }\n    case 78: {\n      s.alb = vec3f(0.16, 0.155, 0.15) * (0.75 + 0.4 * vnoise(vec2f(facU, p.y) * 1.3, 823));\n      s.spec = 0.05;\n    }\n    case 71: {\n      // the Warmhouse deck: a paved square round the club, a ring of lawn under the trees, timber boards outside that\n      let rr = length(p.xz - bubbleC().xz);\n      let board = mix(vec3f(0.55, 0.42, 0.28), vec3f(0.62, 0.48, 0.3), step(0.5, fract(p.x * 0.5)));\n      let paving = vec3f(0.5, 0.47, 0.42) * (0.85 + 0.3 * hsh(i32(floor(p.x * 0.8)), i32(floor(p.z * 0.8)), 713));\n      let lawn = vec3f(0.16, 0.36, 0.1) * (0.8 + 0.4 * vnoise(p.xz * 1.3, 714));\n      s.alb = select(select(board, lawn, rr < 66.0), paving, rr < 44.0);\n      s.spec = select(0.3, 0.1, rr < 66.0 && rr > 44.0);\n    }\n    case 72: {\n      // warm stucco, open windows lit gold, balconies\n      let fu = select(p.x, p.z, abs(n.x) > abs(n.z));\n      let win = step(0.55, fract(fu / 3.0)) * step(0.4, fract(p.y / 3.2)) * step(abs(n.y), 0.5);\n      s.alb = mix(vec3f(0.85, 0.66, 0.5), vec3f(0.95, 0.85, 0.7), hsh(i32(floor(fu / 20.0)), i32(floor(p.y / 30.0)), 711));\n      s.emi = vec3f(1.0, 0.78, 0.45) * win * (0.3 + 1.4 * u.windows);\n      s.spec = 0.2;\n    }\n    case 73: { s.alb = vec3f(0.12, 0.42, 0.1) * (0.8 + 0.4 * vnoise(p.xz * 0.8, 712)); s.trans = 0.4; }\n    case 74: { s.alb = vec3f(0.3, 0.3, 0.32); s.spec = 0.8; }\n    case 75: { s.alb = vec3f(0.2); s.emi = mix(vec3f(1.0, 0.72, 0.38), hue3(fract(floor(atan2(p.z - bubbleC().z, p.x - bubbleC().x) / 0.09817) * 0.37)), 0.35) * 3.0; }\n    case 64: {\n      // the tube structure: bronze-green paint in the old style, a brass band under each drum, rivets, rust at the base\n      s.alb = mix(vec3f(0.16, 0.26, 0.22), vec3f(0.3, 0.2, 0.12), 0.5 * smoothstep(3.0, 0.0, p.y) * vnoise(p.xz * 3.0 + vec2f(p.y), 580));\n      s.spec = 0.5;\n      s.refl = 0.05;\n      if (abs(p.y - (TUBE_Y - 2.35)) < 0.18) { s.alb = vec3f(0.62, 0.48, 0.22); s.spec = 0.9; s.refl = 0.2; }\n      if (abs(p.y - (TUBE_Y + 2.1)) < 0.12) { s.emi = vec3f(0.35, 0.85, 1.0) * (0.15 + 1.2 * u.windows); }\n    }\n    case 65: {\n      // a station: glazed drum, lit inside, a band of lettering (TUBE) round it\n      let a = atan2(p.z - round(p.z / CS) * CS, p.x - round(p.x / CS) * CS);\n      let lit = step(0.18, fract(a * 6.0));\n      s.alb = vec3f(0.04, 0.06, 0.07);\n      s.refl = 0.25;\n      s.spec = 1.0;\n      s.emi = vec3f(1.0, 0.82, 0.55) * lit * (0.2 + 1.3 * u.windows) * step(abs(p.y - TUBE_Y - 0.6), 2.4);\n      if (abs(p.y - (TUBE_Y + 3.4)) < 0.9) {\n        let txt = neonText(94u, vec2f(fract(a / 6.2831853 * 3.0) * 24.0 - 4.0, (TUBE_Y + 4.1 - p.y) / 0.2), false);\n        s.emi = vec3f(0.3, 0.9, 1.0) * (0.15 + txt * 2.5) * (0.4 + u.windows);\n      }\n    }\n    case 66: {\n      // the lift shaft: glass round a lit car that rides up and down\n      s.alb = vec3f(0.05, 0.07, 0.08);\n      s.refl = 0.35;\n      let car = abs(p.y - (TUBE_Y - 4.0) * (0.5 + 0.5 * sin(u.time * 0.3 + p.x * 0.01)));\n      s.emi = vec3f(1.0, 0.85, 0.6) * (0.08 + 1.4 * step(car, 1.2)) * (0.3 + u.windows);\n    }\n    case 57: {\n      // the fab's metal: corrugated sheds and the tower's braced faces, stained\n      let fu = select(p.x, p.z, abs(n.x) > abs(n.z));\n      let cor = 0.5 + 0.5 * sin(fu * 6.0);\n      let brace = step(abs(abs(fract(fu / 8.0 + p.y / 8.0) - 0.5) - 0.25), 0.03) + step(abs(abs(fract(fu / 8.0 - p.y / 8.0) - 0.5) - 0.25), 0.03);\n      s.alb = mix(vec3f(0.36, 0.38, 0.38), vec3f(0.3, 0.2, 0.12), 0.35 * vnoise(vec2f(fu, p.y) * 0.1, 570)) * (0.85 + 0.15 * cor) * (1.0 - 0.4 * min(brace, 1.0) * step(28.0, p.y));\n      s.spec = 0.5;\n      s.refl = 0.05;\n      // lit roof glazing along the sawtooth, and hazard lights up the tower\n      if (n.y > 0.3 && n.y < 0.95 && p.y < 30.0) { s.alb = vec3f(0.12, 0.14, 0.16); s.refl = 0.3; s.emi = vec3f(1.0, 0.85, 0.6) * 1.2 * u.windows; }\n      if (p.y > 30.0 && fract(p.y / 20.0) < 0.03) { s.emi = vec3f(1.0, 0.1, 0.05) * 3.0 * step(0.5, fract(u.time * 0.8)); }\n    }\n    case 58: {\n      s.alb = vec3f(0.9, 0.85, 1.0);\n      s.emi = vec3f(1.0, 0.9, 1.0) * (6.0 + 2.0 * sin(u.time * 30.0));\n    }\n    case 59: {\n      s.alb = vec3f(0.5, 0.48, 0.45) * (0.8 + 0.2 * vnoise(vec2f(atan2(p.z, p.x) * 20.0, p.y * 0.3), 571));\n      s.spec = 0.1;\n    }\n    case 63: {\n      // finished pods: white shells with one round window each, a shipping number, some still in wrap\n      let id = hsh(i32(floor(p.x / 3.0)), i32(floor(p.z / 5.2)) * 7 + i32(floor(p.y / 2.4)), 572);\n      s.alb = mix(vec3f(0.82, 0.8, 0.76), vec3f(0.35, 0.55, 0.6), step(0.8, id));\n      let fz = fract(p.z / 5.2) - 0.5;\n      let fy = fract((p.y - 1.2) / 2.4 + 0.5) - 0.5;\n      if (abs(n.z) < 0.5 && length(vec2f(fz * 5.2, fy * 2.4)) < 0.5) { s.alb = vec3f(0.05, 0.08, 0.1); s.refl = 0.3; }\n      s.spec = 0.6;\n    }\n    case 70: {\n      // skyboats: envelope fabric by kind, painted hulls, lit windows, emigration screens, running lights\n      // which ship: the hit carries it (traceShips sets c.x = index + 1); this used to test all eight\n      let si = clamp(gHitC.x - 1, 0, 7);\n      let sp = shipSDF(p, si);\n      let q = shipLocal(p, si);\n      let kind = i32(ev.shipDir[si].w + 0.5);\n      let part = i32(sp.y + 0.5);\n      let hs = hsh(si, kind, 700);\n      let nav = select(vec3f(0.1, 1.0, 0.2), vec3f(1.0, 0.08, 0.05), q.x < 0.0);\n      s.spec = 0.4;\n      s.rough = 0.1;\n      switch part {\n        case 0: {\n          // envelopes: silvered for cargo, patched colour for skyboats and gliders, with panel seams\n          var env = vec3f(0.62, 0.63, 0.66);\n          if (kind == 1) { env = mix(vec3f(0.62, 0.22, 0.12), vec3f(0.85, 0.72, 0.45), step(0.5, fract(q.z * 4.0 + hs))); }\n          if (kind == 2) { env = mix(neonColor(hs), vec3f(0.9, 0.88, 0.8), step(0.5, fract(atan2(q.x, q.z) * 1.91 + 0.25))); }\n          if (kind == 3) { env = vec3f(0.12, 0.2, 0.42); }\n          s.alb = env * (1.0 - 0.2 * step(0.94, fract(q.z * 14.0)));\n          s.refl = 0.06 + 0.3 * pow(1.0 - ndv, 4.0);\n          // a nav light each side at the widest point, and a white one at the tail\n          if (abs(abs(q.x) - 0.22) < 0.03 && abs(q.y) < 0.03 && abs(q.z) < 0.04) { s.emi = nav * (1.0 + 3.0 * step(0.5, fract(u.time * 0.9 + hs))); }\n        }\n        case 1: { s.alb = mix(vec3f(0.18, 0.12, 0.08), vec3f(0.35, 0.36, 0.38), f32(kind != 1)); s.spec = 0.6; s.refl = 0.1; }\n        case 2: {\n          s.alb = vec3f(0.03);\n          s.refl = 0.3;\n          let wl = step(0.4, fract(q.z * 40.0)) * step(0.35, hsh(i32(floor(q.z * 40.0)), si, 701));\n          s.emi = vec3f(1.0, 0.78, 0.45) * wl * (0.3 + 1.2 * u.windows);\n        }\n        case 3: {\n          // the ad dirigible's screens: the emigration campaign, a line at a time\n          let bslot = i32(floor(u.time / 5.0)) + si;\n          let pk = 7 + ((bslot / 3) % 3 + 3) % 3;\n          let L = posterLine(pk, ((bslot % 3) + 3) % 3);\n          let uv = vec2f(q.z * sign(q.x) / 0.55, q.y / 0.11);\n          let txt = lineText(L, vec2f(uv.x * 40.0, (0.5 - uv.y) * 8.0 + 0.5));\n          s.alb = vec3f(0.02);\n          s.refl = 0.04;\n          s.emi = posterLook(pk, uv, txt) * (1.3 + 1.0 * u.windows);\n        }\n        case 4: { s.alb = vec3f(0.08); s.spec = 0.8; s.emi = vec3f(0.3, 0.7, 1.0) * 0.4 * (0.4 + u.windows) * step(0.6, fract(u.time * 7.0 + q.x * 3.0)); }\n        default: { s.alb = mix(vec3f(0.7, 0.3, 0.1), vec3f(0.15, 0.35, 0.6), step(0.5, hsh(i32(floor(q.z * 6.0)), si, 702))); s.spec = 0.3; }\n      }\n    }\n    case 29: {\n      let K = ev.blimp;\n      let fw = normalize(ev.blimpDir.xyz);\n      let rt = normalize(cross(fw, vec3f(0.0, 1.0, 0.0)));\n      let q0 = p - K.xyz;\n      let q = vec3f(dot(q0, rt), q0.y, dot(q0, fw)) / K.w;\n      s.alb = vec3f(0.6, 0.62, 0.66) * (1.0 - 0.25 * step(0.93, fract(q.z * 9.0)));\n      s.spec = 1.0;\n      s.refl = 0.08 + 0.4 * pow(1.0 - ndv, 4.0);\n      if (abs(q.y) < 0.14 && abs(q.z + 0.05) < 0.52 && abs(q.x) > 0.12) {\n        let sgnS = select(-1.0, 1.0, q.x > 0.0);\n        let sw = 1.04 * K.w;\n        let sh = 0.28 * K.w;\n        let sx = ((q.z + 0.05) * sgnS + 0.52) * K.w;\n        let sy = (0.14 - q.y) * K.w;\n        // the emigration campaign, a line at a time\n        let bslot = i32(floor(u.time / 4.0));\n        let L = posterLine(7 + ((bslot / 3) % 3), bslot % 3);\n        let pxm = min(sw / 78.0, sh / 10.0);\n        let txt = lineText(L, vec2f((sx - sw * 0.5) / pxm, (sy - (sh - 7.0 * pxm) * 0.5) / pxm));\n        let bg = 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + u.time * 0.05 + sx / sw * 0.4));\n        s.alb = vec3f(0.02);\n        s.refl = 0.03;\n        s.emi = (bg * 0.35 + vec3f(1.0) * txt * 1.5) * (0.8 + 0.2 * sin(sy * 9.0 - u.time * 4.0)) * (0.5 + u.windows);\n      }\n      if (q.y < -0.27) { s.emi += vec3f(1.0, 0.85, 0.6) * step(0.5, fract(q.z * 40.0)) * 0.8 * (0.2 + u.windows); }\n    }\n    case 30: {\n      if (p.y < 2.05) { s.alb = vec3f(0.42, 0.4, 0.37); }\n      else {\n        let ly = fract((p.y - 2.0) / 7.6) * 7.6;\n        let fu = fract(select(p.x, p.z, abs(n.x) > 0.5) / 1.4);\n        let win = step(1.2, ly) * step(ly, 4.4) * step(0.2, fu) * step(fu, 0.8);\n        s.alb = mix(vec3f(0.55, 0.06, 0.04), vec3f(0.9, 0.8, 0.6), win * 0.6);\n        s.emi = vec3f(1.0, 0.72, 0.4) * win * (0.1 + 0.9 * u.windows) * 0.8;\n      }\n      s.spec = 0.5;\n    }\n    case 31: {\n      s.alb = vec3f(0.08, 0.12, 0.1);\n      s.spec = 0.6;\n      s.refl = 0.05 + 0.3 * pow(1.0 - ndv, 4.0);\n      let rr = max(abs(lq.x), abs(lq.y));\n      let w = 5.6 - clamp(floor((p.y - 2.0) / 7.6), 0.0, 4.0) * 0.75;\n      let lamps = step(0.7, fract((abs(lq.x) + abs(lq.y)) / 1.3));\n      s.emi = vec3f(1.0, 0.18, 0.08) * step(w + 1.9, rr) * lamps * (0.2 + 1.4 * u.windows);\n    }\n    case 32: {\n      let alongW = select(lq.y, lq.x, abs(lq.y) < 1.8);\n      let rib = step(0.88, fract(alongW / 2.2));\n      s.alb = mix(vec3f(0.06, 0.08, 0.1), vec3f(0.7, 0.72, 0.75), rib);\n      s.refl = (0.2 + 0.7 * pow(1.0 - ndv, 4.0)) * (1.0 - rib * 0.8);\n      s.spec = 1.5;\n      s.emi = vec3f(0.55, 0.85, 1.0) * (1.0 - rib) * 0.25 * (0.2 + u.windows);\n    }\n    case 34: {\n      let band = step(0.5, fract(p.y / 18.0));\n      s.alb = mix(vec3f(0.75, 0.12, 0.06), vec3f(0.85, 0.85, 0.83), band);\n      s.spec = 0.6;\n      s.emi = vec3f(1.0, 0.55, 0.2) * 0.25 * u.windows * (0.5 + 0.5 * band);\n      if (p.y > 128.0) { s.emi = vec3f(1.0, 0.1, 0.05) * step(0.5, fract(u.time * 0.8)) * 3.0; }\n    }\n    case 35: {\n      s.alb = vec3f(0.08, 0.09, 0.1);\n      s.refl = 0.2 + 0.6 * pow(1.0 - ndv, 4.0);\n      s.spec = 1.0;\n      s.emi = vec3f(1.0, 0.85, 0.65) * step(0.3, fract(p.y * 0.8)) * (0.1 + 0.8 * u.windows);\n    }\n    case 36: {\n      let cfi = cellHead(ci);\n      s.alb = mix(vec3f(0.3, 0.29, 0.28), vec3f(0.36, 0.24, 0.16), vnoise(p.xz * 0.3 + vec2f(p.y * 0.2), 71));\n      s.spec = 0.4;\n      if (cfi.typ == 9) {\n        let band = step(cfi.h * 0.55, p.y) * step(abs(n.y), 0.5);\n        s.alb = mix(s.alb, select(vec3f(0.62, 0.1, 0.07), vec3f(0.85, 0.85, 0.82), fract(p.y / 12.0) > 0.5), band);\n        s.emi = vec3f(1.0, 0.08, 0.05) * step(cfi.h - 1.5, p.y) * step(0.5, fract(u.time * 0.7)) * 4.0 + vec3f(1.0, 0.5, 0.15) * 0.06 * u.windows;\n      } else if (cfi.typ == 10) {\n        s.alb = vec3f(0.55, 0.56, 0.58);\n        s.emi = vec3f(0.9, 0.95, 1.0) * step(0.9, abs(n.x)) * step(p.y, 6.0) * 0.5 * u.windows;\n      }\n    }\n    case 37: {\n      let fk = 0.8 + 0.2 * sin(u.time * 17.0 + p.y * 2.0);\n      s.alb = vec3f(0.0);\n      s.emi = mix(vec3f(1.0, 0.22, 0.02), vec3f(1.0, 0.7, 0.25), clamp(ndv * 1.3, 0.0, 1.0)) * 2.2 * fk;\n    }\n    case 38: {\n      s.alb = vec3f(0.82, 0.83, 0.86);\n      s.trans = 0.6;\n      s.spec = 0.0;\n      s.emi = vec3f(1.0, 0.6, 0.35) * 0.06 * u.windows;\n    }\n    case 39: {\n      // 1970s paperback spacecraft: cream hulls, bold bands, panel lines, glowing engines\n      let cfs = cellFull(ci);\n      let pal = hsh(cfs.seed, 3, 73);\n      let bandA = 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + pal));\n      let panel = step(0.94, fract(p.y / 1.7)) + step(0.96, fract(facU / 2.3));\n      var hull = vec3f(0.86, 0.83, 0.76);\n      hull = mix(hull, bandA * 0.9, step(0.6, fract(p.y / 5.0 + pal)) * step(fract(p.y / 5.0 + pal), 0.8));\n      hull = mix(hull, select(vec3f(0.95, 0.7, 0.05), vec3f(0.05), fract((facU + p.y) * 0.8) > 0.5), step(abs(p.y - 9.5 - 3.0), 0.35) * step(cfs.v, 0.63) * step(0.43, cfs.v));\n      s.alb = hull * (1.0 - 0.25 * min(panel, 1.0));\n      s.spec = 0.9;\n      s.refl = 0.05 + 0.3 * fres;\n      if (cfs.v > 0.43 && cfs.v < 0.63 && lq.x < -8.8) { s.emi = vec3f(0.4, 0.75, 1.0) * 3.0; }\n      if (cfs.v >= 0.9) { s.alb = vec3f(0.05, 0.07, 0.09); s.refl = 0.3 + 0.6 * fres; s.emi = vec3f(0.6, 0.9, 1.0) * 0.4 * u.windows; }\n    }\n    case 40: {\n      let cfp = cellHead(ci);\n      s.alb = vec3f(0.55, 0.54, 0.5) * (0.85 + 0.15 * vnoise(p.xz * 0.5, 74));\n      let ring = abs(length(lq) - 6.0);\n      s.alb = mix(s.alb, vec3f(0.9, 0.7, 0.05), step(ring, 0.25));\n      let edge = step(9.0, max(abs(lq.x), abs(lq.y))) * step(0.5, fract((lq.x + lq.y) * 0.25));\n      s.emi = vec3f(0.3, 0.55, 1.0) * edge * 1.5 * u.windows + vec3f(1.0, 0.8, 0.5) * step(ring, 0.25) * 0.15 * u.windows;\n      s.spec = 0.2;\n      if (cfp.typ != 10) { s.emi = vec3f(0.0); }\n    }\n    case 41: {\n      let cfq = cellHead(ci);\n      let band = step(0.72, fract(p.y / 4.0));\n      s.alb = mix(vec3f(0.12, 0.1, 0.07), vec3f(0.5, 0.38, 0.18), band * 0.4);\n      s.spec = 0.9;\n      s.refl = 0.1 + 0.5 * fres;\n      s.emi = vec3f(1.0, 0.72, 0.38) * band * step(0.35, hsh(i32(floor(facU / 3.0)), i32(floor(p.y / 4.0)), 75)) * u.windows * 0.9;\n      s.emi += vec3f(1.0, 0.3, 0.1) * step(cfq.h - 3.0, p.y) * 3.0 * (0.4 + 0.6 * u.windows);\n    }\n    case 43: {\n      let fk = 0.85 + 0.15 * sin(u.time * 3.0 + p.x * 1.7);\n      let cap = step(0.25, abs(fract(p.y * 2.78) - 0.5) * 2.0 - 0.6);\n      s.alb = mix(vec3f(0.7, 0.1, 0.05), vec3f(0.8, 0.6, 0.15), cap);\n      s.emi = vec3f(1.0, 0.25, 0.08) * (0.3 + 1.8 * u.windows) * fk * (1.0 - cap);\n      s.trans = 0.5;\n    }\n    case 55: {\n      // the Hive's shell: patched panels in odd tints, rust streaks, and a grid of round pod windows, each one lit\n      // by whatever its sleeper's headset is showing\n      let q = hiveQ(p);\n      let fu = select(q.x, q.z, abs(n.x) > abs(n.z));\n      let pc = floor(vec2f(fu / 9.0, q.y / 6.5));\n      let ph = hsh(i32(pc.x), i32(pc.y), 560);\n      var tint = mix(vec3f(0.2, 0.19, 0.17), vec3f(0.3, 0.24, 0.18), ph);\n      if (ph > 0.82) { tint = vec3f(0.34, 0.16, 0.1); }\n      if (ph < 0.1) { tint = vec3f(0.16, 0.2, 0.2); }\n      let seam = sstepJ(0.12, 0.0, min(abs(fract(fu / 9.0) - 0.5), abs(fract(q.y / 6.5) - 0.5)) - 0.46);\n      let rust = vnoise(vec2f(fu * 0.08, q.y * 0.02), 561) * sstepJ(0.0, 1.0, vnoise(vec2f(fu * 0.3, 1.0), 562));\n      s.alb = mix(tint * (0.8 + 0.3 * vnoise(vec2f(fu, q.y) * 0.4, 563)), vec3f(0.08, 0.05, 0.03), seam * 0.8 + rust * 0.5 * detail);\n      s.spec = 0.15;\n      s.rough = 0.8;\n      if (abs(n.y) < 0.5) {\n        let wc = vec2f(fu / 4.0, q.y / 4.2);\n        let wi = floor(wc);\n        let r = length(fract(wc) - 0.5);\n        let occ = step(0.62, hsh(i32(wi.x), i32(wi.y), 564));\n        let hue = hsh(i32(wi.x), i32(wi.y) + i32(floor(u.time * 0.7 + hsh(i32(wi.y), i32(wi.x), 565) * 5.0)), 566);\n        let glow = mix(vec3f(0.3, 0.5, 1.0), select(vec3f(1.0, 0.25, 0.7), vec3f(0.3, 1.0, 0.6), hue > 0.7), step(0.55, hue));\n        let win = sstepJ(0.3, 0.24, r) * step(8.0, q.y);\n        s.alb = mix(s.alb, vec3f(0.03), win * (1.0 - occ) * 0.6);\n        s.emi = glow * win * occ * (0.15 + 0.7 * u.windows) * (0.8 + 0.2 * sin(u.time * 9.0 + hue * 40.0)) * mix(1.0, 0.4, 1.0 - detail);\n      }\n    }\n    case 56: {\n      // the Hive's boards: the tokes trade in flashing colours, three lines of it, cycling\n      let hb = hiveBoard(hiveQ(p));\n      let bc = hiveBoardC(i32(hb.w));\n      let uv = hb.yz / bc.zw;\n      // glyph size: three lines of up to eleven characters, as large as the board allows\n      let gu = min(bc.z * 2.0 / 74.0, bc.w * 2.0 / 42.0);\n      let slot = i32(floor(u.time / 7.0)) + i32(hb.w);\n      // the tokes trade, the Org's jobs, and one slot in five the Asters' tag in katakana (kind 12)\n      let pk = array<i32, 5>(4, 5, 10, 6, 12)[((slot % 5) + 5) % 5];\n      let fl2 = step(0.5, fract(u.time * 1.3 + hb.w * 0.37));\n      var txt = 0.0;\n      for (var l = 0; l < 3; l++) {\n        let qy = 17.0 - f32(l) * 13.0 - hb.z / gu;\n        if (qy >= 0.0 && qy < 8.0) { txt = max(txt, lineText(posterLine(pk, l), vec2f(hb.y / gu, qy))); }\n      }\n      let bg = mix(vec3f(0.45, 0.0, 0.3), vec3f(0.9, 0.55, 0.0), fl2 * step(0.0, sin(uv.x * 3.0 + u.time * 2.0)));\n      let edge = step(0.94, max(abs(uv.x), abs(uv.y)));\n      let chase = step(0.5, fract((uv.x + uv.y) * 12.0 - u.time * 4.0)) * edge;\n      s.alb = vec3f(0.02);\n      s.spec = 0.5;\n      s.refl = 0.05;\n      s.emi = (bg * 0.6 * (1.0 - edge) + mix(vec3f(1.0, 0.95, 0.3), vec3f(0.2, 1.0, 1.0), fl2) * txt * 1.6 + vec3f(1.0, 0.9, 0.5) * chase)\n        * (1.2 + 1.3 * u.windows) * mix(0.6, 1.0, detail);\n      if (pk == 10 || pk == 12) { s.emi = posterLook(pk, uv, txt) * (0.9 + 0.8 * u.windows) * mix(0.6, 1.0, detail); }\n    }\n    case 62: {\n      // the megatower's screen: one of four kinds of ad, changing every dozen seconds or so\n      let bb = vec2i(floor(p.xz / BIG));\n      let bw = vec2i(wrapN(bb.x, 96), wrapN(bb.y, 96));\n      let gl = p.xz - (vec2f(bb) + 0.5) * BIG;\n      let gh = 150.0 + 110.0 * hsh(bw.x, bw.y, 21);\n      let sd = adScreenUV(vec3f(gl.x, p.y, gl.y), gh, hsh(bw.x, bw.y, 22), hsh(bw.x, bw.y, 23));\n      let uv = sd.yz;\n      let slot = floor(u.time / 12.0 + hsh(bw.x, bw.y, 190) * 7.0 + sd.w * 3.0);\n      let kind = i32(hsh(bw.x * 7 + i32(slot), bw.y, 191) * 7.0);\n      let h1 = hsh(bw.x, i32(slot), 192);\n      let ca = hue3(h1);\n      let cb = hue3(fract(h1 + 0.35 + 0.3 * hsh(bw.y, i32(slot), 193)));\n      var e = vec3f(0.0);\n      if (kind >= 2) {\n        // a poster: centred lines of words in glyph units, square glyphs across the 28 x 40 m screen\n        let pk = posterPick(hsh(bw.y * 5 + i32(slot), bw.x, 198));\n        let nl = select(3, 4, pk <= 1);\n        let gx = uv.x * 50.0;\n        let gy = uv.y * 50.0 * (20.0 / 14.0);\n        let top = f32(nl) * 6.5;\n        var txt = 0.0;\n        for (var l = 0; l < 4; l++) {\n          if (l >= nl) { break; }\n          let qy = top - f32(l) * 13.0 - gy;\n          if (qy >= 0.0 && qy < 8.0) { txt = max(txt, lineText(posterLine(pk, l), vec2f(gx, qy))); }\n        }\n        e = posterLook(pk, uv, txt);\n      } else {\n      switch kind {\n        case 0: {\n          e = mix(ca, cb, sstepJ(-0.6, 0.6, uv.x * 0.7 + uv.y * 0.5 + sin(u.time * 0.4) * 0.5));\n          e += vec3f(1.0) * sstepJ(0.42, 0.38, length(uv - vec2f(0.3 * sin(u.time * 0.3), 0.1))) * (0.6 + 0.4 * sin(u.time * 2.0));\n        }\n        case 1: {\n          let g = floor((uv + 1.0) * vec2f(4.0, 3.0));\n          let on = step(0.45, hsh(i32(g.x) + i32(slot) * 7, i32(g.y) + i32(floor(u.time * 1.5)), 194));\n          let inner = step(0.12, fract((uv.x + 1.0) * 4.0)) * step(0.12, fract((uv.y + 1.0) * 3.0));\n          e = mix(ca * 0.15, cb, on * inner);\n        }\n        case 2: {\n          let row = floor((uv.y + 1.0) * 6.0);\n          let xs = (uv.x + 1.0) * 10.0 + u.time * (1.5 + hsh(i32(row), i32(slot), 195) * 2.0);\n          let dash = step(0.3, fract(xs * 0.9)) * step(0.35, hsh(i32(floor(xs * 0.9)), i32(row) + i32(slot) * 13, 196));\n          e = mix(ca * 0.1, mix(ca, vec3f(1.0), 0.4), dash * step(0.2, fract((uv.y + 1.0) * 6.0)));\n        }\n        default: {\n          let r = length(uv * vec2f(1.4, 1.0));\n          e = mix(ca, cb, 0.5 + 0.5 * sin(r * 14.0 - u.time * 3.0)) * sstepJ(1.3, 0.2, r);\n        }\n      }\n      }\n      // scanlines, and now and then a glitch\n      let glitch = step(0.985, hsh(i32(floor(u.time * 8.0)), bw.x + bw.y * 17, 197));\n      e *= (0.85 + 0.15 * sin((uv.y + 1.0) * 120.0)) * (1.0 - 0.6 * glitch * step(0.5, fract(uv.y * 3.0 + u.time)));\n      s.alb = vec3f(0.02);\n      s.spec = 0.6;\n      s.refl = 0.08;\n      s.emi = e * (1.6 + 1.2 * u.windows);\n    }\n    case 60: {\n      // the hall's dome: dark glass panels between pale ribs, warm light from inside after dark\n      let gl = p.xz - (floor(p.xz / BIG) + 0.5) * BIG;\n      let e = vec3f(gl.x, p.y - 14.0, gl.y);\n      let a = atan2(e.z, e.x) / 6.2831853 * 32.0;\n      let el = asin(clamp(e.y / 44.0, 0.0, 1.0)) / 1.5708 * 9.0;\n      let rib = max(sstepJ(0.08, 0.0, abs(fract(a) - 0.5) - 0.42), sstepJ(0.08, 0.0, abs(fract(el) - 0.5) - 0.42));\n      s.alb = mix(vec3f(0.04, 0.05, 0.06), vec3f(0.62, 0.58, 0.52), rib);\n      s.spec = 0.8;\n      s.refl = 0.3 * (1.0 - rib);\n      s.rough = 0.04;\n      s.emi = vec3f(1.0, 0.72, 0.42) * (1.0 - rib) * (0.08 + 0.9 * u.windows) * (0.6 + 0.4 * vnoise(vec2f(a, el) * 1.3, 151));\n    }\n    case 61: {\n      s.alb = vec3f(0.7, 0.62, 0.45);\n      s.spec = 0.9;\n      s.emi = vec3f(1.0, 0.8, 0.5) * 0.4 * u.windows;\n    }\n    case 45: {\n      let cfe = cellFull(ci);\n      let eg = cfe.egg & 63;\n      var q = vec3f(lq.x, p.y - cfe.h, lq.y);\n      if (cfe.typ == 1) { q = vec3f(lq.x - cfe.off.x, p.y - cfe.h * select(1.0, 1.06, cfe.v < 0.4), lq.y - cfe.off.y); }\n      if (cfe.typ == 0) { q = vec3f(lq.x, p.y, lq.y); }\n      let hv = hsh(cfe.seed, 9, 76);\n      s.spec = 0.3;\n      switch eg {\n        case 1: {\n          s.alb = select(vec3f(0.9, 0.9, 0.88), vec3f(0.75, 0.1, 0.08), fract(q.y / 5.0) > 0.5 && q.y < 21.8);\n          if (q.y > 22.2 && q.y < 24.8) { s.alb = vec3f(0.2); s.emi = vec3f(1.0, 0.9, 0.6) * (0.5 + 3.0 * u.windows); }\n          if (q.y >= 24.8) { s.alb = vec3f(0.6, 0.08, 0.05); }\n          if (q.y < 4.2 && length(q.xz) > 2.7) { s.alb = vec3f(0.85, 0.83, 0.78); }\n        }\n        case 2, 3: { s.alb = mix(vec3f(0.38, 0.34, 0.3), vec3f(0.2, 0.28, 0.12), 0.35 * vnoise(p.xz * 2.0 + vec2f(p.y), 77) * step(0.5, n.y + 0.4)); }\n        case 4, 20: {\n          s.alb = vec3f(0.93, 0.94, 0.97);\n          if (eg == 4) {\n            if (q.x > 0.45 && abs(q.y - 4.23) < 0.12) { s.alb = vec3f(0.95, 0.45, 0.05); }\n            if (q.y > 4.66) { s.alb = vec3f(0.03); }\n            if (abs(q.y - 3.62) < 0.12) { s.alb = vec3f(0.8, 0.1, 0.1); }\n            if (q.x > 0.3 && abs(q.y - 4.45) < 0.08 && abs(abs(q.z) - 0.22) < 0.08) { s.alb = vec3f(0.02); }\n          } else {\n            s.alb *= 1.0 - 0.15 * step(0.9, fract(q.y * 1.4)) - 0.15 * step(0.92, fract(atan2(q.z, q.x) * 3.0));\n          }\n          s.spec = 0.5;\n        }\n        case 5: {\n          if (length(q.xz - vec2f(6.0, 2.0)) < 4.6) { s.alb = select(vec3f(0.92, 0.9, 0.85), vec3f(0.9, 0.38, 0.08), fract(atan2(q.z - 2.0, q.x - 6.0) / 6.2831 * 12.0) > 0.5); s.trans = 0.4; }\n          else { s.alb = mix(vec3f(0.85, 0.62, 0.2), vec3f(0.2), step(1.3, q.y)); s.spec = 1.2; s.emi = vec3f(0.3, 1.0, 0.5) * step(1.9, q.y) * step(0.5, fract(u.time * 0.5)) * 3.0; }\n        }\n        case 6: {\n          s.alb = vec3f(0.7, 0.72, 0.76);\n          s.spec = 1.0;\n          if (q.y < 15.1) {\n            s.alb = vec3f(0.02);\n            s.emi = vec3f(0.3, 1.0, 0.6) * 0.8;\n            if (q.y > 4.5 && q.y < 8.5 && length(q.xz) < 1.6) { s.emi = vec3f(0.0); s.alb = select(vec3f(0.95), vec3f(0.03), vnoise(q.xz * 3.0 + vec2f(q.y * 2.0), 78) > 0.55); }\n          }\n          if (abs(q.y - 16.0) < 0.35 && length(q.xz) > 4.8) { s.emi = (0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + atan2(q.z, q.x) + u.time))) * 2.5; }\n        }\n        case 7: {\n          s.alb = select(select(vec3f(0.12, 0.25, 0.08), vec3f(0.32, 0.22, 0.12), length(q.xz) < 1.05 && q.y < 11.0), vec3f(0.5, 0.36, 0.2), q.y > 7.8 && q.y < 12.2 && length(q.xz) < 3.3 && length(q.xz) > 1.05);\n          if (abs(q.y - 9.5) < 0.4 && abs(q.x - 2.2) < 0.1 && abs(q.z - 0.6) < 0.5) { s.emi = vec3f(1.0, 0.7, 0.35) * (0.3 + 1.5 * u.windows); }\n        }\n        case 8: { s.alb = vec3f(0.62, 0.47, 0.3); }\n        case 9: { s.alb = select(vec3f(0.95, 0.45, 0.55), vec3f(0.02), q.y > 1.8 && fract(q.x) > 0.95); }\n        case 10: { s.alb = vec3f(0.1, 0.2, 0.12); s.spec = 0.6; }\n        case 11: { s.alb = mix(vec3f(0.14, 0.17, 0.22), vec3f(0.7, 0.72, 0.74), step(n.y, -0.3)); s.spec = 0.8; }\n        case 15: { s.alb = vec3f(0.86, 0.86, 0.85); }\n        case 17: {\n          s.alb = vec3f(0.4, 0.26, 0.14) * (0.85 + 0.15 * step(0.5, fract(q.y * 3.0)));\n          if (q.y > 3.3 && abs(q.z) > 0.2) { s.alb = vec3f(0.12, 0.1, 0.1); }\n          if (q.y > 6.0) { s.alb = vec3f(0.6, 0.6, 0.62); s.trans = 0.5; }\n          if (abs(q.x - 3.2) < 0.1 && abs(q.y - 1.6) < 0.5 && abs(q.z) < 0.7) { s.emi = vec3f(1.0, 0.65, 0.3) * (0.3 + 1.6 * u.windows); }\n        }\n        case 18: { s.alb = vec3f(0.25, 0.17, 0.1); }\n        case 19: { s.alb = vec3f(0.8, 0.65, 0.45) * (0.9 + 0.1 * vnoise(q.xz * 3.0, 79)); }\n        case 21: {\n          s.alb = select(select(vec3f(0.04), vec3f(0.85, 0.45, 0.12), hv > 0.4), vec3f(0.9, 0.88, 0.84), hv > 0.75);\n          if (q.y > 1.2 && q.x > 0.3 && abs(abs(q.z) - 0.1) < 0.06) { s.emi = vec3f(0.5, 1.0, 0.3) * 2.0 * u.windows; }\n        }\n        case 22: {\n          let icing = step(0.1, n.z * sign(q.z)) * step(0.0, abs(q.z) - 0.2);\n          let sprinkle = step(0.93, hsh(i32(floor(q.x * 5.0)), i32(floor(q.y * 5.0)), 80));\n          s.alb = select(vec3f(0.3, 0.3, 0.3), mix(vec3f(0.78, 0.5, 0.24), mix(vec3f(0.95, 0.45, 0.65), 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + hv * 7.0 + q.x)), sprinkle), icing), q.y > 3.4);\n          s.emi = s.alb * 0.25 * u.windows;\n        }\n        case 23: { s.alb = vec3f(0.72, 0.74, 0.78); s.spec = 1.0; if (abs(q.y - 1.6) < 0.2) { s.emi = vec3f(0.3, 1.0, 0.8) * step(0.5, fract(atan2(q.z, q.x) * 1.6 + u.time)) * 2.0; } }\n        case 24: { s.alb = mix(vec3f(0.06, 0.2, 0.05), vec3f(0.14, 0.32, 0.08), vnoise(p.xz * 2.0 + vec2f(p.y * 2.0), 81)); }\n        case 25: {\n          s.alb = vec3f(0.88, 0.88, 0.86);\n          if (q.y > 7.9 && q.y < 13.5 && abs(q.x) < 1.7) { s.alb = vec3f(0.75, 0.1, 0.08); }\n          if (q.y > 2.0 && q.y < 8.2) { s.alb = vec3f(0.1, 0.2, 0.55); }\n          if (q.y > 14.6 && q.y < 15.2 && q.x > 0.9) { s.alb = vec3f(0.95, 0.8, 0.1); s.emi = vec3f(1.0, 0.85, 0.2) * (0.3 + 2.0 * u.windows); }\n          s.spec = 0.8;\n        }\n        case 26: { s.alb = select(vec3f(0.98, 0.82, 0.1), vec3f(0.95, 0.45, 0.05), length(q.xz - vec2f(0.0)) > 0.0 && p.y > 1.55 && p.y < 1.9 && hv > 2.0); s.spec = 0.8; }\n        default: { s.alb = vec3f(0.6); }\n      }\n    }\n    case 47: {\n      var bi = 0;\n      var bd = 1e9;\n      for (var i = 0; i < 3; i++) { let dd = length(p - ev.balloon[i].xyz); if (ev.balloon[i].w >= 0.0 && dd < bd) { bd = dd; bi = i; } }\n      let b = ev.balloon[bi];\n      let q = p - b.xyz;\n      let gore = step(0.5, fract(atan2(q.z, q.x) / 6.2831 * 12.0));\n      s.alb = mix(hue3(b.w), select(vec3f(0.95, 0.92, 0.85), hue3(b.w + 0.5), fract(b.w * 7.0) > 0.5), gore);\n      if (q.y < -9.0) { s.alb = vec3f(0.3, 0.25, 0.2); }\n      if (q.y < -12.7) { s.alb = vec3f(0.4, 0.26, 0.12); }\n      s.trans = 0.4;\n      s.spec = 0.2;\n    }\n    case 46: {\n      s.alb = vec3f(0.93, 0.92, 0.88);\n      s.emi = vec3f(1.0, 0.95, 0.85) * 0.35 * u.windows;\n      s.spec = 0.3;\n    }\n    case 50, 51, 52, 53: {\n      let fc = vec2i(floor(p.xz / CS));\n      let b = textureLoad(ffBTex, wrapT(fc), 0);\n      let style = i32(b.w + 0.5);\n      let typ = style & 15;\n      let zone = style >> 4;\n      let hr = hsh(i32(floor(facU / 2.8)) + fc.x * 13, i32(floor(p.y / 3.6)) + fc.y * 7, 51);\n      let lp2 = 0.08 + 0.3 * u.windows;\n      let lit = mix(step(hr, lp2), lp2, sstepJ(1800.0, 4500.0, t));\n      var base = vec3f(0.1, 0.11, 0.13);\n      var wc = vec3f(1.0, 0.72, 0.45);\n      switch typ {\n        case 2: { base = vec3f(0.38, 0.33, 0.27); }\n        case 3: { base = vec3f(0.32, 0.22, 0.48); wc = vec3f(0.8, 0.5, 1.0); }\n        case 4, 5: { base = vec3f(0.07, 0.16, 0.06); wc = vec3f(0.0); }\n        case 6: { base = vec3f(0.06, 0.08, 0.1); wc = vec3f(0.4, 0.9, 1.0); }\n        case 8: { base = vec3f(0.2, 0.26, 0.2); }\n        case 9: { base = vec3f(0.14, 0.12, 0.1); wc = vec3f(1.0, 0.45, 0.12); }\n        case 10: { base = vec3f(0.62, 0.62, 0.6); wc = vec3f(0.8, 0.9, 1.0); }\n        case 11: { base = vec3f(0.55, 0.12, 0.08); wc = vec3f(1.0, 0.3, 0.2); }\n        case 13: { base = vec3f(0.2, 0.16, 0.08); wc = vec3f(1.0, 0.8, 0.4); }\n        default: {}\n      }\n      if (zone == 1) { wc = mix(wc, vec3f(1.0, 0.3, 0.8), 0.4); }\n      s.alb = base;\n      s.emi = wc * lit * step(abs(n.y), 0.5) * u.windows * 0.9;\n      s.spec = 0.3;\n      s.refl = 0.05 + 0.3 * fres;\n    }\n    default: {\n      let irid = 0.5 + 0.5 * cos(6.2831 * (vec3f(0.0, 0.33, 0.67) + (1.0 - ndv) * 0.9 + p.y * 0.003));\n      let gc = glowColor(p);\n      s.alb = vec3f(0.012, 0.016, 0.026);\n      s.refl = 0.06 + 0.8 * pow(1.0 - ndv, 3.0);\n      s.tint = mix(vec3f(1.0), mix(gc, irid, 0.5), 0.6);\n      s.spec = 1.5;\n      let band = pow(0.5 + 0.5 * sin(p.y * 0.16 + (p.x + p.z) * 0.04 - u.time * 0.8), 24.0);\n      let core = ndv * ndv;\n      let lvl = 0.03 + 0.2 * u.windows;\n      var em = gc * mix(vec3f(1.0), irid, 0.3) * lvl * (0.35 + 0.65 * core) + gc * band * (0.25 + 0.9 * u.windows) * detail;\n      if (mi == 6) { em *= 0.8; }\n      if (mi == 9) { em = gc * (0.9 + 1.1 * u.windows) * mix(0.3, 1.0, detail); }\n      s.emi = em + gc * pow(1.0 - ndv, 6.0) * (0.1 + 0.35 * u.windows);\n    }\n  }\n  if ((mi == 1 || mi == 2) && abs(n.y) < 0.5) { facadeFx(&s, p, n, ci, lq, detail, pow(1.0 - ndv, 4.0)); }\n  if (mi == 1 || mi == 2 || mi == 8 || mi == 10 || mi == 15 || mi == 13) {\n    let dens = smoothstep(0.08, 0.55, forestF(wrapP(p.xz)));\n    if (dens > 0.01 && abs(n.y) < 0.75) {\n      let strand = vnoise(vec2f(facU * 1.3, 5.0), 20);\n      let ivyH = dens * 26.0 * (0.3 + 1.1 * strand);\n      let fall = 1.0 - smoothstep(ivyH - 5.0, ivyH, p.y);\n      let clumps = smoothstep(0.3, 0.6, vnoise(vec2f(facU * 1.2, p.y * 0.18), 21) + 0.45 * (1.0 - p.y / max(ivyH, 1.0)));\n      let iv = fall * clumps * select(1.0, 0.7, mi == 1);\n      s.alb = mix(s.alb, vec3f(0.045, 0.085, 0.028) * (0.8 + 0.4 * vnoise(vec2f(facU, p.y) * 2.3, 23)), iv);\n      s.emi *= 1.0 - iv;\n      s.refl *= 1.0 - iv;\n      s.trans = max(s.trans, iv * 0.5);\n    }\n  }\n  if (mi != 12 && mi != 14 && mi != 17 && mi != 24 && mi != 26 && mi != 28 && mi != 29) { s.emi *= blackoutF(p); }\n  return s;\n}\n\n// methane frost settles on up-facing surfaces, heavier during and after snowfall\n// 3D value noise with its gradient (x: value 0..1, yzw: d/dp), for weathering and bump\nfn vn3(q: vec3f, k: i32) -> vec4f {\n  let i = floor(q);\n  let f = q - i;\n  let w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\n  let dw = 30.0 * f * f * (f * (f - 2.0) + 1.0);\n  let x = i32(i.x);\n  let y = i32(i.y);\n  let z = i32(i.z) * 1013;\n  let a = hsh(x + z, y, k);\n  let b = hsh(x + 1 + z, y, k);\n  let c = hsh(x + z, y + 1, k);\n  let d = hsh(x + 1 + z, y + 1, k);\n  let e = hsh(x + z + 1013, y, k);\n  let f1 = hsh(x + 1 + z + 1013, y, k);\n  let g = hsh(x + z + 1013, y + 1, k);\n  let h = hsh(x + 1 + z + 1013, y + 1, k);\n  let k1 = b - a;\n  let k2 = c - a;\n  let k3 = e - a;\n  let k4 = a - b - c + d;\n  let k5 = a - c - e + g;\n  let k6 = a - b - e + f1;\n  let k7 = -a + b + c - d + e - f1 - g + h;\n  let v = a + k1 * w.x + k2 * w.y + k3 * w.z + k4 * w.x * w.y + k5 * w.y * w.z + k6 * w.z * w.x + k7 * w.x * w.y * w.z;\n  let gr = dw * vec3f(k1 + k4 * w.y + k6 * w.z + k7 * w.y * w.z, k2 + k5 * w.z + k4 * w.x + k7 * w.z * w.x,\n    k3 + k6 * w.x + k5 * w.y + k7 * w.x * w.y);\n  return vec4f(v, gr);\n}\n\n// Weathering for every surface near the camera (first hit only): patchy tone, tholin dust (the orange-brown fallout\n// of Titan's haze) settling on whatever faces up, dark streaks running down walls, grime at street level, and a\n// bumped normal so flat faces stop reading as clean planes. Glass gets a dirt film only; lit signs and screens, and\n// the walkers, are left alone.\nfn weathering(sIn: Surf, nIn: vec3f, p: vec3f, m: i32, t: f32, nOut: ptr<function, vec3f>) -> Surf {\n  var s = sIn;\n  *nOut = nIn;\n  let det = 1.0 - smoothstep(50.0, 170.0, t);\n  if (det <= 0.0 || m == 56 || m == 62 || m == 16 || luma(s.emi) > 2.0 * luma(s.alb) + 0.05 || s.wet >= 1.0) { return s; }\n  let n = nIn;\n  if (m == 24) {\n    // walkers: no dirt, only the weave and creases of their suits, fine and close up\n    let wv = vn3(p * 40.0, 305);\n    let cr = vn3(p * vec3f(6.0, 22.0, 6.0), 306);\n    let gw = wv.yzw * 0.004 + cr.yzw * 0.01;\n    *nOut = normalize(n - (gw - n * dot(gw, n)) * 6.0 * det * (1.0 - smoothstep(0.3, 0.8, s.spec)));\n    s.alb *= 0.9 + 0.2 * cr.x;\n    return s;\n  }\n  let big = vn3(p * 0.3, 301);\n  let mid = vn3(p * 1.9, 302);\n  let fine = vn3(p * 9.0, 303);\n  let mot = big.x * 0.65 + mid.x * 0.35;\n  let glass = smoothstep(0.25, 0.5, s.refl);\n  let vert = 1.0 - smoothstep(0.35, 0.7, abs(n.y));\n  let facU = select(p.x, p.z, abs(n.x) > abs(n.z));\n  // streaks: long thin runs down walls, strongest just under where something sticks out\n  let run = smoothstep(0.55, 0.85, vnoise(vec2f(facU * 1.6, p.y * 0.06), 304)) * vert;\n  let dust = smoothstep(0.35, 0.95, n.y) * (0.45 + 0.55 * mot);\n  let low = exp(-max(p.y, 0.0) * 0.45) * vert;\n  var a = s.alb * (0.68 + 0.64 * mot) * (1.0 - 0.45 * run) * (1.0 - 0.45 * low * (0.6 + 0.4 * mid.x)) * (0.85 + 0.3 * fine.x);\n  a = mix(a, vec3f(0.3, 0.19, 0.1) * (0.8 + 0.4 * fine.x), dust * 0.6);\n  a = mix(a, a * vec3f(0.85, 0.72, 0.55), run * 0.4);\n  s.alb = mix(s.alb, mix(a, s.alb * (0.9 + 0.2 * mot), glass), det);\n  s.refl *= 1.0 - 0.35 * det * (dust + 0.5 * run) * (1.0 - 0.4 * glass);\n  s.spec *= 1.0 - 0.4 * det * mot;\n  // bump: the gradient of the middle and fine noise, less on glass and metal-smooth surfaces\n  let amp = 0.2 * det * (1.0 - glass) * (1.0 - 0.6 * smoothstep(0.3, 0.9, s.spec));\n  let gv = mid.yzw * 0.06 + fine.yzw * 0.012;\n  let gt = gv - n * dot(gv, n);\n  *nOut = normalize(n - gt * amp * 8.0);\n  return s;\n}\n\nfn frostify(sfIn: Surf, n: vec3f, p: vec3f, m: f32) -> Surf {\n  var s = sfIn;\n  // settled snow (ev.wx.x, 0..1, built up by the page while it snows): on whatever faces up, first in patches that\n  // grow and join as it deepens. It melts off anything warm: lit surfaces (lamp pools, signs, glazing), wet streets\n  // (they go to slush), glass, the ground round the pod fab.\n  let cov0 = ev.wx.x;\n  let mi = i32(m + 0.5);\n  // not on things that move (walkers, vehicles, drones, craft): the patches are fixed in the world\n  let moving = mi == 24 || mi == 12 || mi == 14 || mi == 17 || mi == 28 || mi == 29 || mi == 70;\n  if (cov0 > 0.001 && !moving) {\n    let up = smoothstep(0.55, 0.85, n.y);\n    let nz = vnoise(p.xz * 0.35, 590) * 0.6 + vnoise(p.xz * 1.7, 591) * 0.4;\n    var cov = up * smoothstep(1.05 - cov0, 1.2 - cov0, nz + 0.15 * cov0);\n    cov *= 1.0 - smoothstep(0.04, 0.35, luma(s.emi));\n    cov *= 1.0 - 0.3 * smoothstep(0.3, 0.6, s.refl);\n    cov *= 1.0 - smoothstep(60.0, 20.0, length(p.xz - FAB_W - vec2f(0.0, 0.0)) - 90.0);\n    let slush = s.wet;\n    if (cov > 0.001 && s.trans < 0.5) {\n      let snow = mix(vec3f(0.95, 0.93, 0.9), vec3f(0.36, 0.33, 0.3), slush);\n      s.alb = mix(s.alb, snow * (0.92 + 0.08 * vnoise(p.xz * 9.0, 592)), cov);\n      s.spec = mix(s.spec, 0.35, cov);\n      s.refl = mix(s.refl, 0.02 + 0.2 * slush, cov);\n      s.rough = mix(s.rough, 0.2, cov);\n      s.emi *= 1.0 - 0.5 * cov;\n    }\n  }\n  let f = ev.sky.w * sstepJ(0.5, 0.92, n.y) * (0.7 + 0.3 * vnoise(p.xz * 0.7, 132));\n  if (f > 0.001 && s.refl < 0.5 && s.trans < 0.5) {\n    s.alb = mix(s.alb, vec3f(0.86, 0.82, 0.74), f);\n    s.spec = mix(s.spec, 0.5, f);\n  }\n  return s;\n}\n\nfn lightSurf(n: vec3f, rd: vec3f, sf: Surf, sha: f32, occ: f32) -> vec3f {\n  let L = u.sunDir;\n  let ndl = dot(n, L);\n  let wrap = mix(max(ndl, 0.0), clamp((ndl + 0.45) / 1.45, 0.0, 1.0), sf.trans);\n  let dif = wrap * sha;\n  let hal = normalize(L - rd);\n  let spe = pow(max(dot(n, hal), 0.0), 80.0) * sf.spec * max(ndl, 0.0) * sha;\n  var amb = mix(u.fogCol * 0.16 + u.skyHor * 0.08, u.skyTop * 1.1, 0.5 + 0.5 * n.y) * occ;\n  // by day a cool fill in the shade (the orange sky alone put everything in one honey-brown range): lit faces warm,\n  // shaded faces cooler, so form and depth read\n  let dayK = clamp(1.0 - (u.windows - 0.35) / 0.6, 0.0, 1.0);\n  amb += vec3f(0.05, 0.085, 0.13) * dayK * (0.55 + 0.45 * n.y) * occ * (1.0 - 0.75 * sha);\n  let bounce = u.sunCol * 0.03 * clamp(0.5 - 0.5 * n.y, 0.0, 1.0) * occ;\n  let moonL = (vec3f(0.16, 0.5, 0.45) * max(dot(n, ev.moonA.xyz), 0.0) + vec3f(0.5, 0.18, 0.3) * max(dot(n, ev.moonB.xyz), 0.0)) * (0.08 + 0.3 * u.stars) * occ;\n  var col = sf.alb * (u.sunCol * dif + amb + bounce + moonL);\n  col += min(u.sunCol * spe * 0.5, vec3f(3.0));\n  let back = pow(clamp(dot(rd, L), 0.0, 1.0), 3.0);\n  col += sf.alb * sf.trans * u.sunCol * back * 0.8 * (0.3 + 0.7 * sha) * occ;\n  return col + sf.emi;\n}\n\n// ---------- the venues' rooms (tales.js ROOMS; keep the walls in step with it) ----------\n// While you stand in a venue, ev.wx.z holds its kind (1 the Cold Tap, 2 the Low Orbit, 3 the Lantern Cellar, 4 the\n// Warmhouse club) and ev.room its origin (the floor under the place) and heading. The rooms are not in this file:\n// rooms.wgsl and rooms/*.wgsl are their own pipeline, one per place (main.js, roomPipe), which draws the room round\n// the camera with its own lights and nothing of the city. What stays here is what the city's code shares with\n// them: room coordinates and the band's beat (the people on the stands use it). Room axes: x forward along the heading, z to\n// the right, y up from the floor. How these rooms are made, and the rules that keep them from looking like a toy\n// house: the drift-city skill, \"Interiors and people\".\nfn rmLocalDir(v: vec3f) -> vec3f {\n  let c = cos(ev.room.w);\n  let s = sin(ev.room.w);\n  return vec3f(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);\n}\nfn rmLocal(p: vec3f) -> vec3f { return rmLocalDir(p - ev.room.xyz); }\n// the band (venue.js, through ev.wx.w): x playing (0 between tunes), y a pulse on each beat, z the bar, w the beat\nfn rmBand() -> vec4f {\n  let w = ev.wx.w;\n  let play = step(0.0, w);\n  let beat = max(w, 0.0);\n  return vec4f(play, exp(-fract(beat) * 5.0) * play, floor(beat / 4.0), beat);\n}\n// the stage's colour, changed every two bars: amber, rose, deep blue, warm white\nfn rmStageCol(n: f32) -> vec3f {\n  let i = i32(n) & 3;\n  if (i == 0) { return vec3f(1.0, 0.62, 0.25); }\n  if (i == 1) { return vec3f(1.0, 0.3, 0.55); }\n  if (i == 2) { return vec3f(0.35, 0.45, 1.0); }\n  return vec3f(1.0, 0.9, 0.75);\n}\n\n// ---------- sun shadow map (world-anchored, toroidal, filled incrementally) ----------\nfn smKey(id: vec2i) -> u32 {\n  return u32(id.x & 0x3fff) | (u32(id.y & 0x3fff) << 14u) | (u32(sp.gen) << 28u);\n}\n\nfn shadowLookup(p: vec3f, n: vec3f, jit: vec2f) -> f32 {\n  let ndl = clamp(dot(n, sp.lz), 0.08, 1.0);\n  let slope = min(sqrt(1.0 - ndl * ndl) / ndl, 5.0);\n  let pb = p + n * (0.1 + sp.ts * (0.6 + 0.6 * (1.0 - ndl)));\n  let uvf = vec2f(dot(pb, sp.lx), dot(pb, sp.ly)) / sp.ts - 0.5 + jit;\n  let i0 = vec2i(floor(uvf));\n  let f = uvf - floor(uvf);\n  let wp = dot(pb, sp.lz);\n  let nn = i32(sp.n);\n  var s = vec4f(0.0);\n  for (var k = 0; k < 4; k++) {\n    let id = i0 + vec2i(k & 1, k >> 1);\n    let slot = vec2i(((id.x % nn) + nn) % nn, ((id.y % nn) + nn) % nn);\n    let tx = textureLoad(shadowTex, slot, 0);\n    if (tx.y != smKey(id)) { return -1.0; }\n    s[k] = select(1.0, 0.0, wp < bitcast<f32>(tx.x) - sp.ts * (0.5 + 1.1 * slope) - 0.1);\n  }\n  return mix(mix(s.x, s.y, f.x), mix(s.z, s.w, f.x), f.y);\n}\n\n@compute @workgroup_size(8, 8) fn shadowBuild(@builtin(global_invocation_id) gid: vec3u) {\n  let r = rectU;\n  if (i32(gid.x) >= r.z || i32(gid.y) >= r.w) { return; }\n  let id = vec2i(r.x + i32(gid.x), r.y + i32(gid.y));\n  let uu = (f32(id.x) + 0.5) * sp.ts;\n  let vv = (f32(id.y) + 0.5) * sp.ts;\n  let w0 = (275.0 - sp.ly.y * vv) / sp.lz.y;\n  let ro = sp.lx * uu + sp.ly * vv + sp.lz * w0;\n  gNoDyn = true;\n  var dummy = 1.0;\n  let hit = traceScene(ro, -sp.lz, 1250.0, 140, 24, 40, &dummy, false);\n  var wHit = -1e9;\n  if (hit.kind >= 2) { wHit = w0 - hit.t; }\n  let nn = i32(sp.n);\n  let slot = vec2i(((id.x % nn) + nn) % nn, ((id.y % nn) + nn) % nn);\n  textureStore(shadowOut, slot, vec4u(bitcast<u32>(wHit), smKey(id), 0u, 0u));\n}\n\n// ---------- rasterized proxies: conservative ray start distances ----------\nstruct PxOut { @builtin(position) pos: vec4f, @location(0) wp: vec3f };\n\n// The proxy pipelines set PX_REVERSED_Z from the engine's depth convention (src/engine/depth.js: reversed Z, float\n// depth, cleared to 0, compare greater): clip z' = w - z. x, y and w do not change, so neither do the start distances.\noverride PX_REVERSED_Z: bool = false;\nfn projectPx(wp: vec3f) -> vec4f {\n  let v = wp - u.camPos;\n  let z = dot(v, u.camFwd);\n  let nearZ = 0.1;\n  let farZ = 2000.0;\n  let zc = z * farZ / (farZ - nearZ) - farZ * nearZ / (farZ - nearZ);\n  return vec4f(dot(v, u.camRight) / (u.fov * u.res.x / u.res.y), dot(v, u.camUp) / u.fov, select(zc, z - zc, PX_REVERSED_Z), z);\n}\n\n// Only the faces that face the camera, up to three of six (vertex_index 0..17: axis x, y, z, six vertices each):\n// the nearest surface of a box seen from outside is on them, so the start distances are the same with half the\n// vertices and half the triangles. A face pair seen edge-on (the camera between its planes) draws nothing. The\n// camera inside a box is the u.p5 case, where the scene does not read the proxies.\nfn boxVertex(vi: u32, lo: vec3f, hi: vec3f) -> PxOut {\n  var o: PxOut;\n  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);\n  o.wp = vec3f(0.0);\n  let a = i32(vi / 6u);\n  let cp = u.camPos;\n  var side = 0.0;\n  if (cp[a] < lo[a]) { side = 0.0; } else if (cp[a] > hi[a]) { side = 1.0; } else { return o; }\n  let j = vi % 6u;\n  let fc = vec2f(select(0.0, 1.0, j == 1u || j == 2u || j == 4u), select(0.0, 1.0, j == 2u || j == 4u || j == 5u));\n  var k = vec3f(0.0);\n  k[a] = side;\n  k[(a + 1) % 3] = fc.x;\n  k[(a + 2) % 3] = fc.y;\n  var wp = mix(lo, hi, k);\n  let m = 0.25 + length(wp - u.camPos) * (3.0 * u.fov / u.res.y);\n  wp += (k * 2.0 - 1.0) * m;\n  o.wp = wp;\n  o.pos = projectPx(wp);\n  return o;\n}\n\n@vertex fn vsCell(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PxOut {\n  var o: PxOut;\n  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);\n  o.wp = vec3f(0.0);\n  let sx = i32(ii) % NC;\n  let sz = i32(ii) / NC;\n  let t0 = textureLoad(cellTex, vec2i(sx * 3, sz), 0);\n  let t1 = textureLoad(cellTex, vec2i(sx * 3 + 1, sz), 0);\n  let top = max(t1.y, t0.w);\n  if (top <= 0.0 || t0.x > 1.5e7) { return o; }\n  let cen = (t0.xy + 0.5) * CS;\n  var lo = vec3f(cen.x - HALF, -0.5, cen.y - HALF);\n  var hi = vec3f(cen.x + HALF, top + 0.5, cen.y + HALF);\n  if (t0.w <= 0.0 && ((i32(round(t0.z)) >> 5) & 30720) == 0 && ((i32(round(t0.z)) >> 20) & 7) != 3 && (i32(round(t0.z)) & 15) != 14) {\n    let typ = i32(round(t0.z)) & 15;\n    var ctr = cen;\n    var ext = vec2f(FOOT);\n    if (typ == 1 || typ == 2) {\n      let t2 = textureLoad(cellTex, vec2i(sx * 3 + 2, sz), 0);\n      ctr = cen + t2.xy;\n      ext = t1.zw + 0.6;\n      if (typ == 1 && t2.z >= 0.72) { ext = vec2f(max(t1.z, t1.w) * 1.42 + 0.6); }\n    }\n    lo = vec3f(max(ctr.x - ext.x, cen.x - FOOT), -0.5, max(ctr.y - ext.y, cen.y - FOOT));\n    hi = vec3f(min(ctr.x + ext.x, cen.x + FOOT), top + 0.5, min(ctr.y + ext.y, cen.y + FOOT));\n  }\n  if (proxyCulled(lo, hi)) { return o; }\n  return boxVertex(vi, lo, hi);\n}\n\n// A box no primary ray can use: its nearest point is beyond TMAX (a pixel with no box starts at 1e9, and the\n// cells are traced only to TMAX, so the result is the same), or its bounding sphere is behind the camera or\n// outside the view. Of the 9,216 cell boxes most are one or the other; the rasterizer then skips them.\nfn proxyCulled(lo: vec3f, hi: vec3f) -> bool {\n  let dmin = length(max(max(lo - u.camPos, u.camPos - hi), vec3f(0.0)));\n  if (dmin > TMAX) { return true; }\n  let c = (lo + hi) * 0.5;\n  let r = length(hi - lo) * 0.5 + 2.0 + dmin * (3.0 * u.fov / u.res.y);\n  let v = c - u.camPos;\n  let z = dot(v, u.camFwd);\n  if (z < -r) { return true; }\n  let ax = u.fov * u.res.x / u.res.y;\n  let ay = u.fov;\n  if (abs(dot(v, u.camRight)) - ax * z > r * sqrt(1.0 + ax * ax)) { return true; }\n  if (abs(dot(v, u.camUp)) - ay * z > r * sqrt(1.0 + ay * ay)) { return true; }\n  return false;\n}\n\n@vertex fn vsGiant(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PxOut {\n  var o: PxOut;\n  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);\n  o.wp = vec3f(0.0);\n  let b = vec2i(floor(u.camPos.xz / BIG)) + vec2i(i32(ii) % 13 - 6, i32(ii) / 13 - 6);\n  if (!giantHasW(b)) { return o; }\n  let cen = (vec2f(b) + 0.5) * BIG;\n  let top = giantTop(b) + 8.0;\n  let hw = select(82.0, 104.5, isHive(b) || isFab(b));\n  return boxVertex(vi, vec3f(cen.x - hw, -0.5, cen.y - hw), vec3f(cen.x + hw, top, cen.y + hw));\n}\n\n@fragment fn fsProxy(i: PxOut) -> @location(0) vec4f {\n  return vec4f(length(i.wp - u.camPos), 0.0, 0.0, 1.0);\n}\n\nfn rnd3(fc: vec2f, k: i32) -> vec3f {\n  let f = i32(u.frame);\n  return vec3f(hsh(i32(fc.x), i32(fc.y), f * 5 + k), hsh(i32(fc.x), i32(fc.y), f * 5 + k + 1), hsh(i32(fc.x), i32(fc.y), f * 5 + k + 2)) - 0.5;\n}\n\n// ---------- the selection (pick.js pickSelGPU): ev.sel = cell x, cell z, kind (1 building, 2 person), person key;\n// ev.sel2 = building top, real time, city paused. Owner, September 2026: \"strong, thick glowing\n// edge + shimmer and jelly\"; people \"throb bigger\" (pedQ).\nconst SEL_HI: vec3f = vec3f(0.35, 1.0, 0.8);\n// where the shader puts person `key` of cell c now: pedQ's own sums run backwards (as main.js walkerAt does), so\n// the highlight follows the figure the shader draws even where the page's copy of the sums disagrees\nfn pedPos(c: vec2i, key: i32) -> vec2f {\n  let ln = key & 1;\n  let R = select(9.95, 10.45, ln == 1);\n  let dir = select(1.0, -1.0, ln == 1);\n  let per = 8.0 * R;\n  let n = floor(per / 4.4);\n  let spacing = per / n;\n  let pace = pedPace(c, ln);\n  let A = u.time * pace + 3.0 * pace * (vnoise(vec2f(u.time * 0.07, f32(c.x * 13 + c.y * 7 + ln)), 181) - 0.5);\n  let kind = pedKind(c, ln, key);\n  let sw = 0.3 + 0.4 * hsh(key, c.x + c.y * 7, 182);\n  let sway = select(min(0.8, 0.45 * pace / sw) * sin(u.time * sw + f32(key)), 0.0, kind == 4);\n  let s0 = (f32(key >> 1) + 0.5) * spacing + sway + dir * A;\n  let s = s0 - per * floor(s0 / per);\n  var lp = vec2f(-R, 7.0 * R - s);\n  if (s < 2.0 * R) { lp = vec2f(s - R, -R); } else if (s < 4.0 * R) { lp = vec2f(R, s - 3.0 * R); } else if (s < 6.0 * R) { lp = vec2f(5.0 * R - s, R); }\n  return (vec2f(c) + 0.5) * CS + lp;\n}\n// does this hit belong to the selection?\nfn selIs(p: vec3f, m: f32) -> bool {\n  if (ev.sel.z < 0.5) { return false; }\n  let ci = vec2i(floor(p.xz / CS));\n  if (!all(ci == vec2i(ev.sel.xy))) { return false; }\n  let mi = i32(m + 0.5);\n  // a person: the figure at the selected slot's place (pedPos; not pedQ again, every call is inlined)\n  if (ev.sel.z > 1.5) { return mi == 24 && length(p.xz - pedPos(ci, i32(ev.sel.w))) < 0.9; }\n  let lq = p.xz - (vec2f(ci) + 0.5) * CS;\n  return max(abs(lq.x), abs(lq.y)) < 9.7 && p.y > 0.4 && mi != 24 && mi != 12 && mi != 14 && mi != 17 && mi != 28;\n}\n// the selection's box: a building's plot up to its top, a person's body\nfn selBox() -> array<vec3f, 2> {\n  if (ev.sel.z > 1.5) {\n    let pp = pedPos(vec2i(ev.sel.xy), i32(ev.sel.w));\n    let c = vec3f(pp.x, 1.1, pp.y);\n    // the same 0.9 m as selIs: a hit counted as the person must be inside the box the jelly pass leaves through\n    return array<vec3f, 2>(c - vec3f(0.95, 1.1, 0.95), c + vec3f(0.95, 1.6, 0.95));\n  }\n  let c = (vec2f(ev.sel.xy) + 0.5) * CS;\n  return array<vec3f, 2>(vec3f(c.x - 9.7, 0.0, c.y - 9.7), vec3f(c.x + 9.7, ev.sel2.x + 3.0, c.y + 9.7));\n}\n// the selection's colour: a thick rim, bands of light running up it, sparks\nfn selGlow(p: vec3f, n: vec3f, rd: vec3f) -> vec3f {\n  let rt = ev.sel2.y;\n  let rim = pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 1.4);\n  let band = pow(0.5 + 0.5 * sin(p.y * 1.6 - rt * 4.0 + (p.x + p.z) * 0.35), 6.0);\n  let spark = step(0.992, hsh(i32(floor(p.x * 2.5)) + i32(floor(rt * 9.0)) * 977, i32(floor(p.y * 2.5)), i32(floor(p.z * 2.5)) + 811));\n  return SEL_HI * (3.0 * rim + 1.4 * band + 4.0 * spark) * (0.8 + 0.4 * sin(rt * 3.0));\n}\n// where a ray enters and leaves a box: (enter, leave); enter > leave is a miss, leave < 0 is behind. A ray that starts\n// inside has enter < 0 < leave. (The only ray-box test in this module; the far field's inline slab keeps its own.)\nfn boxHit(ro: vec3f, rd: vec3f, lo: vec3f, hi: vec3f) -> vec2f {\n  let inv = 1.0 / select(rd, vec3f(1e-6), abs(rd) < vec3f(1e-6));\n  let t0 = (lo - ro) * inv;\n  let t1 = (hi - ro) * inv;\n  let tn = min(t0, t1);\n  let tf = max(t0, t1);\n  return vec2f(max(tn.x, max(tn.y, tn.z)), min(tf.x, min(tf.y, tf.z)));\n}\n// While the city is paused, the selection's neighbours (pick.js pickNearSet, ev.nb: centre x, centre z, half width,\n// top; top 0 = none): a thin shimmering outline round each one's box, so their extents show and a tap on one's ring\n// makes it the selection (owner, September 2026: \"the neighbouring entities of THAT item in turn are shimmering and\n// their extents determined\")\nfn nbHalo(ro: vec3f, rd: vec3f, tHit: f32) -> vec3f {\n  if (ev.sel2.z < 0.5) { return vec3f(0.0); }\n  var col = vec3f(0.0);\n  for (var i = 0; i < 8; i++) {\n    let b = ev.nb[i];\n    if (b.w <= 0.0) { break; }\n    let lo = vec3f(b.x - b.z, 0.0, b.y - b.z);\n    let hi = vec3f(b.x + b.z, b.w, b.y + b.z);\n    let core = boxHit(ro, rd, lo, hi);\n    if (core.x <= core.y && core.y > 0.0) { continue; }\n    let w = max(length(vec3f(b.x, b.w * 0.5, b.y) - ro) * 0.007, 0.08);\n    let g = boxHit(ro, rd, lo - vec3f(w, 0.0, w), hi + vec3f(w));\n    if (g.x > g.y || g.y <= 0.0 || tHit < g.x - w * 6.0) { continue; }\n    let q = ro + rd * max(g.x, 0.0);\n    col += vec3f(0.45, 1.0, 0.65) * (0.35 + 0.35 * sin(q.y * 0.6 - ev.sel2.y * 3.0 + f32(i)));\n  }\n  return col;\n}\n// the thick edge round the selection's box: the ray against the box grown by one to four widths, a width being\n// about 1.2% of the distance, so the edge is as thick on screen far away as near. Hidden where something nearer\n// stands in front; inside the box's own outline the thing glows itself (selGlow)\nfn selHalo(ro: vec3f, rd: vec3f, tHit: f32) -> vec3f {\n  if (ev.sel.z < 0.5) { return vec3f(0.0); }\n  let b = selBox();\n  let core = boxHit(ro, rd, b[0], b[1]);\n  if (core.x <= core.y && core.y > 0.0) { return vec3f(0.0); }\n  let w = max(length((b[0] + b[1]) * 0.5 - ro) * 0.012, 0.12);\n  var g = 0.0;\n  var tn = 1e9;\n  for (var i = 1; i <= 4; i++) {\n    let e = w * f32(i);\n    let hb = boxHit(ro, rd, b[0] - vec3f(e, 0.0, e), b[1] + vec3f(e));\n    if (hb.x <= hb.y && hb.y > 0.0) { g += 0.25; tn = min(tn, max(hb.x, 0.0)); }\n  }\n  if (g <= 0.0 || tHit < tn - w * 6.0) { return vec3f(0.0); }\n  return SEL_HI * g * g * 2.2 * (0.8 + 0.2 * sin(ev.sel2.y * 3.0));\n}\n\n// the pixel this fragment shades (half-width, checkerboarded by frame) and its view ray; the rooms' pass uses them too\nfn primaryPx(fc: vec4f) -> vec2f { return vec2f(floor(fc.x) * 2.0 + f32((i32(fc.y) + i32(u.frame)) & 1) + 0.5, fc.y); }\nfn primaryDir(px: vec2f) -> vec3f {\n  let fj = px + u.jitter;\n  let uv = vec2f(fj.x * 2.0 - u.res.x, u.res.y - fj.y * 2.0) / u.res.y;\n  return normalize(u.camFwd + (uv.x * u.camRight + uv.y * u.camUp) * u.fov);\n}\n@fragment fn scene(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let px = primaryPx(fc);\n  let ro = u.camPos;\n  let rd = primaryDir(px);\n  if (ev.sel.z > 1.5) { gSelP = vec4f(ev.sel.xy, ev.sel.w, ev.sel2.y); }\n  // inside a venue the rooms' own pipeline draws (rooms.wgsl); this frame shows only until that one is built\n  if (ev.wx.z > 0.5) { return vec4f(0.03, 0.02, 0.015, 1.0); }\n  var tProxy = 0.0;\n  if (u.p5 < 0.5) { tProxy = max(textureLoad(proxyTex, vec2i(i32(px.x), i32(fc.y)), 0).r - 0.5, 0.0); }\n  let hit = tracePrimary(ro, rd, tProxy);\n  var col = vec3f(0.0);\n  var tOut = TMAX;\n  // The primary hit and, for reflective surfaces, the reflected hit are shaded by the same code in a two-pass\n  // loop. GPU compilers inline every call, so a single call site keeps the pipeline small and quick to build.\n  var cro = ro;\n  var crd = rd;\n  var h = hit;\n  var wgt = vec3f(1.0);\n  var tBase = 0.0;\n  let nPass = select(2, 3, u.frame < -1.0);\n  for (var bounce = 0; bounce < nPass; bounce++) {\n    let first = bounce == 0;\n    if (h.kind == 0) {\n      var sc = fogApply(skyCol(crd), cro, crd, TMAX);\n      if (!first) { sc *= min(1.0, 2.5 / max(luma(sc), 1e-4)); }\n      col += wgt * sc;\n      break;\n    }\n    let p = cro + crd * h.t;\n    if (first) { tOut = h.t; }\n    // the normal, and on the first hit the ambient occlusion, in one pass of distance samples (normalAO)\n    let nao = normalAO(p, h, first && h.t < 300.0 && h.kind != 5);\n    var n = nao.xyz;\n    // weathering first, then frost and settled snow on top of it (the tholin dust would brown fresh snow)\n    gHitC = h.c;\n    var sf = surface(p, n, h.m, crd, h.t + tBase);\n    if (first) { var nb = n; sf = weathering(sf, n, p, i32(h.m + 0.5), h.t, &nb); n = nb; }\n    sf = frostify(sf, n, p, h.m);\n    // the selection: glowing, shimmering, and jelly (the view goes on through it, below)\n    let jelly = first && selIs(p, h.m);\n    if (jelly) {\n      sf.alb = mix(sf.alb, SEL_HI * 0.35, 0.5);\n      sf.emi += selGlow(p, n, crd);\n      sf.refl = 0.0;\n    }\n    // the map overlay (map.js MAPO): each district's colour on the ground and the roofs, as on the flat map, and the\n    // street lines; not on the wild land\n    if (first && (i32(ev.sel2.w) & 1) != 0 && (p.y < 0.6 || n.y > 0.7)) {\n      let cM = vec2i(floor(p.xz / CS));\n      let hM = cellHead(cM);\n      if (hM.typ != 7) {\n        var zc = array<vec3f, 8>(vec3f(0.79, 0.64, 0.42), vec3f(0.88, 0.34, 0.6), vec3f(0.73, 0.54, 0.37), vec3f(0.82, 0.32, 0.24),\n          vec3f(0.49, 0.45, 0.41), vec3f(0.6, 0.64, 0.68), vec3f(0.44, 0.37, 0.53), vec3f(0.37, 0.66, 0.63));\n        let zcol = zc[(hM.fl >> 15) & 7];\n        sf.alb = mix(sf.alb, zcol * 0.6, 0.6);\n        sf.emi += zcol * (0.05 + 0.12 * u.windows);\n        if (p.y < 0.6) {\n          let lqM = p.xz - (vec2f(cM) + 0.5) * CS;\n          let eM = HALF - max(abs(lqM.x), abs(lqM.y));\n          let wM = 0.25 + h.t * 0.002;\n          sf.emi += vec3f(1.0, 0.95, 0.8) * (1.0 - smoothstep(wM, wM * 2.0, eM)) * (0.5 + 0.8 * u.windows);\n        }\n      }\n    }\n    // the city paused: the street grid glows green, with a pulse running out from the selection\n    if (first && ev.sel2.z > 0.5 && p.y < 0.6) {\n      let lqG = p.xz - (floor(p.xz / CS) + 0.5) * CS;\n      let eG = HALF - max(abs(lqG.x), abs(lqG.y));\n      let wG = 0.12 + h.t * 0.0025;\n      let lineG = 1.0 - smoothstep(wG, wG * 2.2, eG);\n      let sc = select(p.xz, (vec2f(ev.sel.xy) + 0.5) * CS, ev.sel.z > 0.5);\n      let pulse = 0.5 + 0.5 * sin(length(p.xz - sc) * 0.08 - ev.sel2.y * 3.0);\n      sf.emi += vec3f(0.25, 1.0, 0.35) * lineG * (0.6 + 1.2 * pulse) * (1.0 - smoothstep(600.0, 1400.0, h.t));\n    }\n    var sha = 0.75;\n    var occ = 0.85;\n    if (first) {\n      if (sf.wet > 0.0) { n = normalize(n + rippleN(p) * sf.wet * (0.6 + 0.8 * u.p8)); }\n      sha = 0.0;\n      if (u.sunDir.y > 0.0 && dot(n, u.sunDir) > -0.3) {\n        let sm = shadowLookup(p, n, rnd3(px, 0).xy * 0.9);\n        sha = select(0.8, sm, sm >= 0.0);\n      }\n      occ = 1.0;\n      if (h.t < 300.0 && h.kind != 5) { occ = nao.w; }\n    }\n    var c = lightSurf(n, crd, sf, sha, occ);\n    // fog along this segment is an affine blend, fogApply(x) = x * fT + f0\n    let fp = fogParts(cro, crd, h.t);\n    let f0 = fp.xyz;\n    let fT = fp.w;\n    if (!first) {\n      var rc = c * fT + f0;\n      rc *= min(1.0, 2.5 / max(luma(rc), 1e-4));\n      col += wgt * rc;\n      break;\n    }\n    c += sf.alb * beamSpot(p);\n    // the next ray: on through the selection (jelly), or reflected. One traceScene call site for both: the GPU\n    // compilers inline every call, and a second one doubled the pipeline's build time\n    var nro = p + n * 0.08;\n    var nrd = crd;\n    if (jelly) {\n      // jelly: part of the light comes through from behind, tinted, from where the ray leaves the selection's box\n      let b = selBox();\n      let tEx = max(boxHit(p, crd, b[0], b[1]).y, 0.05);\n      col += c * 0.6 * fT + f0;\n      wgt = mix(vec3f(1.0), SEL_HI, 0.35) * 0.4 * fT;\n      tBase = h.t + tEx;\n      nro = p + crd * (tEx + 0.1);\n    } else {\n      if (sf.refl <= 0.02) { col += c * fT + f0; break; }\n      var r = reflect(crd, n);\n      r = normalize(r + rnd3(px, 3) * sf.rough * 2.0);\n      if (h.kind == 1) { r.y = abs(r.y); }\n      let w = clamp(sf.refl, 0.0, 1.0);\n      if (!(u.refl > 0.5 && h.t < 350.0 && sf.refl > 0.1)) {\n        var rc = fogApply(skyCol(r), p, r, TMAX);\n        rc *= min(1.0, 2.5 / max(luma(rc), 1e-4));\n        col += mix(c, rc * sf.tint, w) * fT + f0;\n        break;\n      }\n      col += c * (1.0 - w) * fT + f0;\n      wgt = sf.tint * w * fT;\n      tBase = h.t;\n      nrd = r;\n    }\n    var d2 = 1.0;\n    cro = nro;\n    crd = nrd;\n    h = traceScene(cro, crd, 320.0, 22, 12, 18, &d2, false);\n  }\n  col += beamGlow(ro, rd, tOut) * (0.3 + u.windows);\n  col += selHalo(ro, rd, tOut);\n  col += nbHalo(ro, rd, tOut);\n  let tEv = select(tOut, FARMAX, hit.kind == 0);\n  col += fireworksFx(ro, rd, tEv);\n  col = launchFx(ro, rd, tEv, col);\n  col = smokeFx(ro, rd, tOut, col);\n  col = tubesFx(ro, rd, tOut, col);\n  col = holoFx(ro, rd, tEv, col);\n  col = beamFx(ro, rd, tEv, col);\n  col = bubbleFx(ro, rd, tEv, col);\n  col = flockFx(ro, rd, tOut, col);\n  col = propsFx(ro, rd, tOut, col);\n  // a power cut: everything in the area goes dark (with a flicker as it fails and comes back)\n  if (ev.blk.w > 0.0) {\n    let hp = ro + rd * min(tOut, 3000.0);\n    let bd = length(hp.xz - ev.blk.xy);\n    col *= 1.0 - ev.blk.w * sstepJ(ev.blk.z, ev.blk.z * 0.55, bd) * sstepJ(400.0, 250.0, hp.y) * (0.4 + 0.6 * u.windows);\n  }\n  // a burst heat pipe: a rising, spreading plume of warm steam\n  if (ev.steam.w > 0.0) {\n    let age = u.time - ev.steam.w;\n    if (age > 0.0 && age < 30.0) {\n      let base = ev.steam.xyz;\n      var acc = 0.0;\n      let tc = clamp(dot(base + vec3f(0.0, 12.0, 0.0) - ro, rd), 0.0, tOut);\n      for (var i = 0; i < 10; i++) {\n        let t = tc + (f32(i) - 4.5) * 3.0;\n        if (t < 0.0 || t > tOut) { continue; }\n        let q = ro + rd * t - base;\n        let h = max(q.y, 0.0);\n        let rad = 1.5 + h * 0.35 + age * 0.3;\n        let r = length(q.xz - vec2f(h * 0.25, 0.0));\n        acc += exp(-r * r / (rad * rad)) * exp(-h / (6.0 + age * 1.5)) * step(-1.0, q.y) * (0.6 + 0.4 * vnoise(q.xz * 0.4 + vec2f(0.0, u.time * 0.8), 183));\n      }\n      let fade = sstepJ(0.0, 1.5, age) * sstepJ(30.0, 18.0, age);\n      col = mix(col, (u.skyHor * 0.6 + u.sunCol * 0.15 + vec3f(0.55, 0.5, 0.48) * (0.3 + 0.5 * u.windows)), clamp(acc * 0.3 * fade, 0.0, 0.8));\n    }\n  }\n  col += koiFx(ro, rd, tOut);\n  col = max(col, vec3f(0.0));\n  col *= min(1.0, 12.0 / max(luma(col), 1e-4));\n  return vec4f(col, tOut);\n}\n","wgsl-rooms-off":"// ---------- the city's pipeline without the rooms ----------\n// propsFx lights people with the room's lamps when they stand in a venue; that happens only in the rooms' pipelines\n// (rooms.wgsl). These stand-ins let the city's module compile without the rooms' code.\nfn roomK() -> i32 { return 0; }\nfn rmLit(q: vec3f, n: vec3f, k: i32, occ: f32, shadowed: bool) -> vec3f { return vec3f(0.0); }\nfn rmLight(k: i32, i: i32) -> array<vec3f, 2> { return array<vec3f, 2>(vec3f(0.0), vec3f(0.0)); }\n","wgsl-rooms":"// ---------- the venues' rooms: the shared part (rooms/*.wgsl hold each place's walls and things) ----------\n// Built as its own module: common.wgsl + scene.wgsl + this file + every rooms/*.wgsl + the dispatch main.js writes\n// (roomDispatch). One pipeline per place: ROOM_K is set when the pipeline is made, so the compiler keeps only that\n// place's branches. The city's pipeline has none of this; rooms-off.wgsl stands in for the few calls it makes.\n// Why: the drift-city skill, \"Rooms have their own pipelines\".\noverride ROOM_K: i32 = 1;\nfn roomK() -> i32 { return ROOM_K; }\n// a row of n things spaced `stp` apart from `start` along one axis: the offset from the nearest\nfn rmRep(x: f32, start: f32, stp: f32, n: f32) -> f32 { return x - start - stp * clamp(round((x - start) / stp), 0.0, n - 1.0); }\nfn rmIdx(x: f32, start: f32, stp: f32, n: f32) -> f32 { return clamp(round((x - start) / stp), 0.0, n - 1.0); }\nfn rmU(a: vec2f, b: vec2f) -> vec2f { return select(a, b, b.x < a.x); }\nfn rmTorusX(p: vec3f, R: f32, r: f32) -> f32 { return length(vec2f(length(p.yz) - R, p.x)) - r; }\nfn rmTorusY(p: vec3f, R: f32, r: f32) -> f32 { return length(vec2f(length(p.xz) - R, p.y)) - r; }\nfn rmCapX(p: vec3f, x0: f32, x1: f32, r: f32) -> f32 { return length(vec3f(max(max(x0 - p.x, p.x - x1), 0.0), p.y, p.z)) - r; }\n// bottles on three shelves along a wall, each slot its own shape: u runs along the wall, v is out from it\nfn rmBottles(u: f32, y: f32, v: f32, u0: f32, n: f32, y0: f32) -> f32 {\n  let si = floor((y - y0 - 0.14) / 0.4 + 0.5);\n  let sy = y - y0 - 0.4 * clamp(si, 0.0, 2.0);\n  let bi = rmIdx(u, u0, 0.17, n);\n  let bu = u - u0 - 0.17 * bi;\n  let hk = hsh(i32(bi), i32(clamp(si, 0.0, 2.0)), 931);\n  let bh = 0.16 + 0.12 * hk;\n  let br = 0.032 + 0.018 * fract(hk * 7.3);\n  let p = vec3f(bu, sy, v);\n  let body = sdCyl(p, br, 0.02, 0.02 + bh) - 0.004;\n  let shoulder = sdEll(p - vec3f(0.0, 0.02 + bh, 0.0), vec3f(br, br * 0.9, br));\n  let neck = sdCyl(p, 0.012 + 0.004 * fract(hk * 3.1), 0.02 + bh, 0.1 + bh + 0.04 * fract(hk * 5.7));\n  return min(smin(body, shoulder, 0.01), neck);\n}\n// a pendant lamp: a cord from the ceiling, a conical enamel shade open below, a bulb in it\nfn rmPendant(q: vec3f, at: vec3f, top: f32) -> vec2f {\n  let p = q - at;\n  var r = vec2f(sdCyl(p, 0.006, 0.12, top - at.y), 17.0);\n  let h = clamp(p.y / 0.26, 0.0, 1.0);\n  let cone = abs(length(p.xz) - mix(0.2, 0.035, h)) - 0.006;\n  r = rmU(r, vec2f(max(cone * 0.8, max(-p.y, p.y - 0.26)), 21.0));\n  r = rmU(r, vec2f(length(p - vec3f(0.0, 0.035, 0.0)) - 0.045, 8.0));\n  return r;\n}\n// a paper lantern: ribbed, capped top and bottom, a tassel; it sways a little on its cord\nfn rmLantern(q: vec3f, at: vec3f, rad: f32, seed: f32) -> vec2f {\n  let sw = vec3f(0.03 * sin(u.time * 0.7 + seed * 6.0), 0.0, 0.02 * sin(u.time * 0.53 + seed * 4.0));\n  let p = q - at - sw;\n  let a = atan2(p.z, p.x);\n  var body = sdEll(p, vec3f(rad, rad * 1.25, rad)) + 0.006 * abs(sin(a * 8.0));\n  body = max(body, abs(p.y) - rad * 1.1);\n  var r = vec2f(body, 22.0);\n  r = rmU(r, vec2f(max(sdCyl(p, rad * 0.45, -rad * 1.2, rad * 1.2), abs(abs(p.y) - rad * 1.12) - 0.02), 14.0));\n  r = rmU(r, vec2f(sdCyl(p - vec3f(0.0, -rad * 1.2, 0.0), 0.01, -0.22, 0.0) - 0.004, 22.0));\n  r = rmU(r, vec2f(sdCyl(p, 0.004, rad * 1.1, 3.2 - at.y), 17.0));\n  return r;\n}\n// a drum kit (the bass drum's centre on the floor at k): shells, rims, cymbals on chrome stands\nfn rmDrums(q: vec3f, k: vec3f) -> vec2f {\n  let p = q - k;\n  var r = vec2f(max(length(p.xy - vec2f(0.0, 0.28)) - 0.28, abs(p.z) - 0.17), 14.0);\n  r = rmU(r, vec2f(length(vec2f(length(p.xy - vec2f(0.0, 0.28)) - 0.285, abs(p.z) - 0.17)) - 0.012, 17.0));\n  let sn = p - vec3f(-0.55, 0.0, -0.35);\n  r = rmU(r, vec2f(sdCyl(sn, 0.17, 0.5, 0.62), 14.0));\n  r = rmU(r, vec2f(length(vec2f(length(sn.xz) - 0.17, sn.y - 0.62)) - 0.01, 17.0));\n  r = rmU(r, vec2f(sdCyl(p - vec3f(-0.3, 0.0, 0.45), 0.2, 0.42, 0.62), 14.0));\n  let c1 = p - vec3f(-0.5, 1.05, 0.55);\n  r = rmU(r, vec2f(max(length(c1.xz) - 0.25, abs(c1.y + 0.02 * length(c1.xz)) - 0.006), 29.0));\n  let c2 = p - vec3f(-0.75, 0.88, -0.6);\n  r = rmU(r, vec2f(max(length(c2.xz) - 0.19, abs(c2.y + 0.02 * length(c2.xz)) - 0.006), 29.0));\n  r = rmU(r, vec2f(min(sdSeg(p, vec3f(-0.5, 0.0, 0.55), vec3f(-0.5, 1.05, 0.55)), sdSeg(p, vec3f(-0.75, 0.0, -0.6), vec3f(-0.75, 0.88, -0.6))) - 0.011, 17.0));\n  return r;\n}\n// an upright bass on its stand, scroll up\nfn rmBass(q: vec3f, k: vec3f) -> vec2f {\n  let p = q - k;\n  var body = smin(sdEll(p - vec3f(0.0, 0.45, 0.0), vec3f(0.12, 0.34, 0.33)), sdEll(p - vec3f(0.0, 0.95, 0.0), vec3f(0.1, 0.26, 0.25)), 0.08);\n  body = max(body, -max(sdEll(p - vec3f(0.12, 0.72, 0.0), vec3f(0.05, 0.08, 0.02)), 0.0));\n  var r = vec2f(body, 33.0);\n  r = rmU(r, vec2f(sdRC(p, vec3f(0.0, 1.15, 0.0), vec3f(0.0, 1.85, 0.0), 0.025, 0.02), 14.0));\n  r = rmU(r, vec2f(length(vec2f(length(p.xy - vec2f(0.0, 1.9)) - 0.04, p.z)) - 0.014, 14.0));\n  return r;\n}\n// a round table on one leg, a cloth on some, something lit on it\nfn rmTable(q: vec3f, k: vec2f, cloth: bool) -> vec2f {\n  let p = q - vec3f(k.x, 0.0, k.y);\n  var r = vec2f(min(sdCyl(p, 0.42, 0.72, 0.755), sdCyl(p, 0.045, 0.0, 0.72)), 4.0);\n  r = rmU(r, vec2f(sdCyl(p, 0.24, 0.0, 0.025), 17.0));\n  if (cloth) {\n    let a = atan2(p.z, p.x);\n    let hem = 0.5 + 0.03 * sin(a * 9.0);\n    let dr = max(abs(length(p.xz) - mix(0.43, 0.5, clamp((0.76 - p.y) / 0.3, 0.0, 1.0)) - 0.01 * sin(a * 9.0)) - 0.006, max(p.y - 0.765, hem - p.y + 0.0));\n    r = rmU(r, vec2f(min(dr, sdCyl(p, 0.44, 0.755, 0.765)), 25.0));\n  }\n  return r;\n}\nfn rmStool(q: vec3f, k: vec2f) -> vec2f {\n  let p = q - vec3f(k.x, 0.0, k.y);\n  var r = vec2f(sdCyl(p, 0.2, 0.0, 0.02), 17.0);\n  r = rmU(r, vec2f(sdCyl(p, 0.024, 0.0, 0.72), 17.0));\n  r = rmU(r, vec2f(rmTorusY(p - vec3f(0.0, 0.3, 0.0), 0.16, 0.012), 17.0));\n  r = rmU(r, vec2f(sdCyl(p, 0.18, 0.72, 0.8) - 0.025, 10.0));\n  return r;\n}\n\n\n// the place's walls and things: rmPlaceMap is written by main.js (roomDispatch) from tales.js ROOMS\nfn rmMap(q: vec3f, k: i32) -> vec2f { return rmPlaceMap(q); }\nfn rmNormal(q: vec3f, k: i32) -> vec3f {\n  let e = vec2f(0.0012, -0.0012);\n  return normalize(e.xyy * rmMap(q + e.xyy, k).x + e.yyx * rmMap(q + e.yyx, k).x + e.yxy * rmMap(q + e.yxy, k).x + e.xxx * rmMap(q + e.xxx, k).x);\n}\n\n// the lamps as the music moves them: the stage key changes colour with the tune and lifts on the beat, the\n// footlights pulse, the house lights come up between tunes while the stage dims, candles and lanterns flicker,\n// and the jukebox's light turns through its colours\nfn rmLight(k: i32, i: i32) -> array<vec3f, 2> {\n  var L = rmLight0(k, i);\n  let B = rmBand();\n  let gap = select(0.0, 1.0, ev.wx.w < -0.5);\n  if ((k == 3 || k == 4) && i == 0) {\n    let c = mix(vec3f(1.0), rmStageCol(floor(B.z / 2.0) + f32(k)) * 1.5, 0.5);\n    L[1] = L[1] * mix(vec3f(0.5), c * (0.85 + 0.4 * B.y), B.x);\n  }\n  if (k == 4 && i == 1) { L[1] *= mix(0.35, 0.9 + 0.6 * B.y, B.x); }\n  if ((k == 4 && i == 5) || (k == 3 && i == 3)) { L[1] *= 1.0 + 2.5 * gap; }\n  if ((k == 4 && i >= 2 && i <= 4) || (k == 3 && (i == 1 || i == 2))) { L[1] *= 0.9 + 0.1 * sin(u.time * (11.0 + f32(i) * 3.7)) * sin(u.time * 7.3 + f32(i)); }\n  if (k == 1 && i == 4) { L[1] = (hue3(fract(u.time * 0.04)) * 0.8 + 0.2) * 1.5 * (0.7 + 0.5 * B.y + 0.3 * B.x); }\n  return L;\n}\n// the lights of each room: position (local) and colour times strength; the first one casts a soft shadow. Warm\n// against cold in every room: tungsten and candle against a window, a porthole or a stair.\nfn rmLight0(k: i32, i: i32) -> array<vec3f, 2> {\n  let z = array<vec3f, 2>(vec3f(0.0, -50.0, 0.0), vec3f(0.0));\n  switch k {\n    case 1: {\n      if (i == 0) { return array<vec3f, 2>(vec3f(3.0, 2.34, 1.55), vec3f(1.0, 0.72, 0.42) * 4.5); }\n      if (i == 1) { return array<vec3f, 2>(vec3f(6.2, 2.34, 1.55), vec3f(1.0, 0.72, 0.42) * 4.0); }\n      if (i == 2) { return array<vec3f, 2>(vec3f(3.8, 2.24, -2.7), vec3f(1.0, 0.7, 0.4) * 2.6); }\n      if (i == 3) { return array<vec3f, 2>(vec3f(9.0, 1.4, 0.3), vec3f(0.3, 0.5, 1.0) * 2.2); }\n      if (i == 4) { return array<vec3f, 2>(vec3f(7.2, 1.95, -3.1), vec3f(1.0, 0.2, 0.12) * 1.3); }\n      if (i == 5) { return array<vec3f, 2>(vec3f(4.6, 1.5, 3.05), vec3f(1.0, 0.75, 0.4) * 1.4); }\n      if (i == 6) { return array<vec3f, 2>(RM_FANL, vec3f(1.0, 0.84, 0.6) * 7.0); }\n      return z;\n    }\n    case 2: {\n      if (i == 0) { return array<vec3f, 2>(vec3f(15.0, 3.25, -0.6), vec3f(1.0, 0.8, 0.55) * 4.0); }\n      if (i == 1) { return array<vec3f, 2>(vec3f(9.0, 2.2, -4.4), vec3f(0.35, 0.55, 1.0) * 4.5); }\n      if (i == 2) { return array<vec3f, 2>(vec3f(7.0, 3.25, -0.6), vec3f(1.0, 0.8, 0.55) * 3.5); }\n      if (i == 3) { return array<vec3f, 2>(vec3f(3.0, 3.25, -0.6), vec3f(1.0, 0.8, 0.55) * 3.0); }\n      if (i == 4) { return array<vec3f, 2>(vec3f(19.7, 3.0, 0.9), vec3f(0.3, 1.0, 0.5) * 1.2); }\n      if (i == 5) { return array<vec3f, 2>(vec3f(17.2, 2.4, 0.9), vec3f(1.0, 0.7, 0.4) * 2.0); }\n      return z;\n    }\n    case 3: {\n      if (i == 0) { return array<vec3f, 2>(vec3f(10.6, 2.8, 0.2), vec3f(1.0, 0.82, 0.6) * 6.0); }\n      if (i == 1) { return array<vec3f, 2>(vec3f(3.8, 2.2, -2.1), vec3f(1.0, 0.3, 0.12) * 2.6); }\n      if (i == 2) { return array<vec3f, 2>(vec3f(6.0, 2.2, 2.1), vec3f(1.0, 0.35, 0.12) * 2.6); }\n      if (i == 3) { return array<vec3f, 2>(vec3f(-1.2, 2.4, 0.0), vec3f(0.35, 0.5, 0.9) * 0.7); }\n      if (i == 4) { return array<vec3f, 2>(vec3f(4.7, 1.05, -3.0), vec3f(1.0, 0.6, 0.25) * 0.6); }\n      if (i == 5) { return array<vec3f, 2>(vec3f(4.7, 1.05, 3.0), vec3f(1.0, 0.6, 0.25) * 0.6); }\n      return z;\n    }\n    default: {\n      if (i == 0) { return array<vec3f, 2>(vec3f(19.0, 6.5, 0.0), vec3f(1.0, 0.88, 0.7) * 24.0); }\n      if (i == 1) { return array<vec3f, 2>(vec3f(18.5, 0.9, 0.0), vec3f(1.0, 0.7, 0.4) * 3.0); }\n      if (i == 2) { return array<vec3f, 2>(vec3f(12.0, 1.1, -7.8), vec3f(1.0, 0.35, 0.2) * 2.4); }\n      if (i == 3) { return array<vec3f, 2>(vec3f(12.0, 1.1, 7.8), vec3f(1.0, 0.35, 0.2) * 2.4); }\n      if (i == 4) { return array<vec3f, 2>(vec3f(4.2, 1.1, 0.0), vec3f(1.0, 0.35, 0.2) * 2.4); }\n      if (i == 5) { return array<vec3f, 2>(vec3f(12.0, 9.0, 0.0), vec3f(0.35, 0.4, 0.9) * 3.0); }\n      return z;\n    }\n  }\n}\n// beams in the haze under the lamps: apex (w: its own distance falloff, 0 for the usual 0.35), axis, cosine of the\n// half angle, colour\n// the stage beams swing slowly and take the stage's colour while the band plays; in the club two follow-spots from\n// the dome ribs sweep the stand, and go dark between tunes\nfn rmBeam(k: i32, i: i32) -> array<vec4f, 3> {\n  var b = rmBeam0(k, i);\n  let B = rmBand();\n  if ((k == 3 || k == 4) && i == 0) {\n    let a = 0.28 * sin(u.time * 0.37) * B.x;\n    let ax = b[1].xyz;\n    b[1] = vec4f(ax.x * cos(a) - ax.z * sin(a), ax.y, ax.x * sin(a) + ax.z * cos(a), b[1].w);\n    b[2] = vec4f(b[2].xyz * mix(vec3f(0.6), mix(vec3f(1.0), rmStageCol(floor(B.z / 2.0) + f32(k)), 0.6) * (0.9 + 0.4 * B.y), B.x), 0.0);\n  }\n  if (k == 4 && (i == 1 || i == 2)) {\n    let sg = select(-1.0, 1.0, i == 2);\n    let ap = vec3f(9.0, 9.2, 6.5 * sg);\n    let aim = vec3f(18.6, 1.4, 1.8 * sin(u.time * 0.23 + sg * 1.7) + 0.6 * sg);\n    b = array<vec4f, 3>(vec4f(ap, 0.012), vec4f(normalize(aim - ap), 0.965), vec4f(select(vec3f(1.0, 0.45, 0.7), vec3f(1.0, 0.8, 0.5), i == 2) * 2.5 * B.x, 0.0));\n    if (B.x < 0.5) { b[1].w = 2.0; }\n  }\n  if (k == 3 && i == 1 && B.x > 0.5) {\n    b = array<vec4f, 3>(vec4f(7.5, 2.85, 0.0, 0.0), vec4f(normalize(vec3f(3.0, -1.6, 0.4 * sin(u.time * 0.31))), 0.93), vec4f(rmStageCol(floor(B.z / 2.0) + 1.0) * 2.5 * (0.8 + 0.4 * B.y), 0.0));\n  }\n  return b;\n}\nfn rmBeam0(k: i32, i: i32) -> array<vec4f, 3> {\n  let none = array<vec4f, 3>(vec4f(0.0), vec4f(0.0, -1.0, 0.0, 2.0), vec4f(0.0));\n  if (k == 1) {\n    if (i == 0) { return array<vec4f, 3>(vec4f(3.0, 2.36, 1.55, 0.0), vec4f(0.0, -1.0, 0.0, 0.72), vec4f(1.0, 0.72, 0.42, 0.0)); }\n    if (i == 1) { return array<vec4f, 3>(vec4f(6.2, 2.36, 1.55, 0.0), vec4f(0.0, -1.0, 0.0, 0.72), vec4f(1.0, 0.72, 0.42, 0.0)); }\n    // the fan's lamp: a wide cone down through the turning blades (their shadows cut it into rays, in roomRender)\n    return array<vec4f, 3>(vec4f(RM_FANL, 0.5), vec4f(0.0, -1.0, 0.0, 0.62), vec4f(1.0, 0.84, 0.6, 0.0) * 1.1);\n  }\n  if (k == 2) {\n    if (i == 0) { return array<vec4f, 3>(vec4f(9.0, 2.3, -4.8, 0.0), vec4f(0.25, -0.35, 0.9, 0.75), vec4f(0.2, 0.3, 0.55, 0.0)); }\n    if (i == 1) { return array<vec4f, 3>(vec4f(15.0, 3.25, -0.6, 0.0), vec4f(0.0, -1.0, 0.0, 0.5), vec4f(1.0, 0.8, 0.55, 0.0)); }\n    return array<vec4f, 3>(vec4f(7.0, 3.25, -0.6, 0.0), vec4f(0.0, -1.0, 0.0, 0.5), vec4f(1.0, 0.8, 0.55, 0.0));\n  }\n  if (k == 3) {\n    if (i == 0) { return array<vec4f, 3>(vec4f(10.6, 2.9, 0.2, 0.0), normalize(vec4f(1.0, -1.2, 0.0, 0.0)) + vec4f(0.0, 0.0, 0.0, 0.82), vec4f(1.0, 0.82, 0.6, 0.0)); }\n    return none;\n  }\n  if (i == 0) { return array<vec4f, 3>(vec4f(19.0, 7.5, 0.0, 0.0), normalize(vec4f(0.9, -1.0, 0.0, 0.0)) + vec4f(0.0, 0.0, 0.0, 0.93), vec4f(1.0, 0.88, 0.7, 0.0)); }\n  return none;\n}\nvar<private> gRmJ: f32 = 0.0;\nfn rmShadow(q: vec3f, lp: vec3f, k: i32) -> f32 {\n  let d = lp - q;\n  let L = length(d);\n  let dir = d / L;\n  // a start jittered per pixel and frame: banding in the penumbra becomes noise the anti-aliasing averages away\n  var t = 0.02 + 0.03 * gRmJ;\n  var s = 1.0;\n  for (var i = 0; i < 40; i++) {\n    if (t > L - 0.15) { break; }\n    let h = rmMap(q + dir * t, k).x;\n    s = min(s, 12.0 * h / t);\n    if (s < 0.02) { break; }\n    t += clamp(h, 0.01, 0.35);\n  }\n  return clamp(s, 0.0, 1.0);\n}\n// light arriving at a point (local position and normal): the room's lamps and a dim ambient tinted by the room\nfn rmLit(q: vec3f, n: vec3f, k: i32, occ: f32, shadowed: bool) -> vec3f {\n  var c = vec3f(0.0);\n  for (var i = 0; i < 7; i++) {\n    let Ld = rmLight(k, i);\n    if (Ld[0].y < -40.0) { continue; }\n    let d = Ld[0] - q;\n    let l2 = dot(d, d);\n    var sh = 1.0;\n    if (i == 0 && shadowed) { sh = rmShadow(q + n * 0.02, Ld[0], k); }\n    if (i == 6) { sh = rmFanMask(q); }\n    c += Ld[1] * max(dot(n, d * inverseSqrt(l2)), 0.0) * sh / (l2 * 0.45 + 0.6);\n  }\n  let amb = select(select(select(vec3f(0.035, 0.03, 0.04), vec3f(0.025, 0.035, 0.05), k == 2), vec3f(0.05, 0.022, 0.015), k == 3), vec3f(0.04, 0.028, 0.022), k == 1);\n  if (k == 4) {\n    // the glitterball's spots, and slow washes of colour round the dome, two stage colours turning against each other\n    let B = rmBand();\n    c += vec3f(1.0, 0.95, 0.88) * rmBallSpots(q) * (0.5 + 0.6 * B.x) * max(dot(n, normalize(RM_BALL - q)), 0.0);\n    let az = atan2(q.z, q.x - 12.0);\n    let wash = mix(rmStageCol(floor(B.z / 4.0) + 1.0), rmStageCol(floor(B.z / 4.0) + 2.0), 0.5 + 0.5 * sin(az * 2.0 + u.time * 0.25));\n    c += wash * 0.07 * occ * (0.6 + 0.4 * B.x);\n  }\n  return c + amb * (0.5 + 0.5 * n.y) * occ;\n}\nfn rmAO(q: vec3f, n: vec3f, k: i32) -> f32 {\n  var o = 0.0;\n  for (var i = 1; i <= 5; i++) {\n    let h = 0.03 * f32(i * i);\n    o += (h - rmMap(q + n * h, k).x) / h * (1.0 / f32(i));\n  }\n  return clamp(1.0 - 0.45 * o, 0.15, 1.0);\n}\n// what the Low Orbit's window shows: the pads at night across the apron, a launch light, now and then a lift-off\nfn rmWindowView(v: vec3f) -> vec3f {\n  let hz = v.y;\n  var c = mix(vec3f(0.09, 0.05, 0.03), vec3f(0.02, 0.025, 0.05), sstepJ(0.0, 0.5, hz));\n  if (hz < 0.0) { c = vec3f(0.015, 0.014, 0.016) + vec3f(0.08, 0.05, 0.02) * exp(hz * 30.0); }\n  let az = atan2(v.x, -v.z);\n  let row = exp(-pow((hz + 0.012) * 180.0, 2.0));\n  c += vec3f(1.0, 0.8, 0.5) * row * step(0.6, fract(az * 40.0)) * 0.8;\n  let blink = step(0.55, fract(u.time * 0.7));\n  c += vec3f(1.0, 0.1, 0.05) * exp(-(pow((az - 0.25) * 90.0, 2.0) + pow((hz - 0.01) * 120.0, 2.0))) * blink * 4.0;\n  let lt = fract(u.time / 70.0) * 70.0;\n  if (lt < 14.0) {\n    let hy = lt * lt * 0.0016;\n    let g = exp(-(pow((az + 0.3) * 60.0, 2.0) + pow((hz - hy) * 50.0, 2.0)));\n    let trail = exp(-pow((az + 0.3) * 80.0, 2.0)) * step(0.0, hz) * step(hz, hy) * 0.4;\n    c += vec3f(1.0, 0.85, 0.6) * (g * 6.0 + trail) * sstepJ(14.0, 9.0, lt);\n  }\n  return c;\n}\nstruct RmS { alb: vec3f, emi: vec3f, spec: f32, refl: f32, bump: vec3f };\n// the distance of the point being shaded: fine patterns (tiles, grain, mortar, gaps) fade out as they shrink below a\n// few pixels, or they alias into rings and speckle (the first Cold Tap ceiling did)\nvar<private> gRmT: f32 = 1.0;\nfn rmFine(size: f32) -> f32 { return 1.0 - smoothstep(size * 180.0, size * 420.0, gRmT); }\n// grime: darker into corners and low down, stains in blotches\nfn rmGrime(q: vec3f, occ: f32) -> f32 {\n  let st = vn3(q * vec3f(1.3, 0.7, 1.3), 940).x;\n  return (0.55 + 0.45 * occ) * (0.82 + 0.3 * smoothstep(0.35, 0.7, st));\n}\nfn rmSurface(q: vec3f, n: vec3f, m: i32, k: i32, ld: vec3f, occ: f32) -> RmS {\n  var s: RmS;\n  s.alb = vec3f(0.3);\n  s.emi = vec3f(0.0);\n  s.spec = 0.1;\n  s.refl = 0.0;\n  s.bump = vec3f(0.0);\n  let g = rmGrime(q, occ);\n  switch m {\n    case 1: {\n      if (k == 3) {\n        // flagstones, irregular, worn smooth where people stand\n        let cell = floor(q.xz * vec2f(1.3, 1.6) + vec2f(floor(q.z * 1.6) * 0.5, 0.0));\n        let fq = fract(q.xz * vec2f(1.3, 1.6) + vec2f(floor(q.z * 1.6) * 0.5, 0.0));\n        let edge = min(min(fq.x, 1.0 - fq.x), min(fq.y, 1.0 - fq.y));\n        let hv = hsh(i32(cell.x), i32(cell.y), 941);\n        s.alb = mix(vec3f(0.14, 0.12, 0.11), vec3f(0.24, 0.2, 0.17), hv) * mix(0.35, 1.0, smoothstep(0.0, 0.05, edge));\n        s.alb *= 0.85 + 0.3 * vn3(q * 3.0, 942).x;\n        s.bump = vn3(q * 9.0, 943).yzw * 0.04;\n        s.spec = 0.25; s.refl = 0.04;\n      } else if (k == 2) {\n        // tread plate, 1.2 m sheets, worn bright down the walkway\n        let d = fract(vec2f(q.x + q.z, q.x - q.z) * 7.0) - 0.5;\n        let dia = step(abs(d.x) + abs(d.y) * 3.0, 0.35);\n        let seam = min(abs(fract(q.x / 1.2) - 0.5), abs(fract(q.z / 1.2) - 0.5));\n        let wear = 1.0 - smoothstep(0.5, 2.2, abs(q.z + 0.4));\n        s.alb = vec3f(0.14, 0.15, 0.16) * (0.8 + 0.4 * vn3(q * 2.0, 944).x) * mix(0.4, 1.0, step(0.006, 0.5 - seam));\n        s.alb += vec3f(0.08) * dia * (0.3 + 0.7 * wear);\n        s.spec = 0.6; s.refl = 0.12 + 0.2 * wear;\n        s.bump = vec3f(0.0, 0.0, 0.0);\n      } else {\n        // planks: narrow boards, each its own tone and grain, dark in the gaps, the varnish worn where feet go\n        let bw = select(0.11, 0.075, k == 4);\n        var u2 = q.z;\n        var v2 = q.x;\n        if (k == 4) {\n          // herringbone parquet\n          let hb = floor(q.x / bw + floor(q.z / (bw * 4.0)));\n          u2 = select(q.z, q.x, (i32(hb) & 1) == 0);\n          v2 = select(q.x, q.z, (i32(hb) & 1) == 0);\n        }\n        let pi = floor(u2 / bw);\n        let pv = hsh(i32(pi), 7, 945);\n        let off = pv * 3.7;\n        let seg = floor((v2 + off) / 2.4);\n        let tone = hsh(i32(pi), i32(seg), 946);\n        let grain = 0.5 + 0.5 * sin((v2 + off) * 3.0 + vn3(vec3f(u2 * 30.0, v2 * 1.5, 0.0), 947).x * 6.0 + u2 * 40.0);\n        let gap = smoothstep(0.0, 0.006, min(fract(u2 / bw), 1.0 - fract(u2 / bw)) * bw) * smoothstep(0.0, 0.004, min(fract((v2 + off) / 2.4), 1.0 - fract((v2 + off) / 2.4)) * 2.4);\n        var base = mix(vec3f(0.11, 0.06, 0.035), vec3f(0.2, 0.11, 0.06), tone);\n        if (k == 4) { base = mix(vec3f(0.2, 0.11, 0.05), vec3f(0.3, 0.17, 0.08), tone); }\n        let fp = rmFine(0.02);\n        s.alb = base * (0.8 + 0.28 * mix(0.5, grain, fp)) * mix(0.25, 1.0, mix(0.85, gap, fp));\n        let path = select(1.0 - smoothstep(0.3, 1.2, abs(q.z - 0.9)), 1.0 - smoothstep(0.0, 3.0, abs(length(q.xz - vec2f(12.0, 0.0)) - 3.0)), k == 4);\n        s.alb *= 1.0 + 0.18 * path;\n        s.spec = 0.35; s.refl = select(0.08, 0.2, k == 4) * (1.0 - 0.6 * path) * gap;\n        s.bump = vec3f(0.0, 0.0, 0.03 * (grain - 0.5));\n      }\n      s.alb *= g;\n    }\n    case 2: {\n      if (k == 2) {\n        // riveted steel panels: pale green-grey over a darker band, stencils and patches\n        let pu = select(q.x, q.z, abs(n.z) < 0.5);\n        let seam = min(abs(fract(pu / 1.5) - 0.5), abs(fract(q.y / 1.2) - 0.5));\n        let rv = length(vec2f(fract(pu / 0.25) - 0.5, (fract(q.y / 1.2 + 0.5) - 0.5) * 4.8)) ;\n        s.alb = mix(vec3f(0.12, 0.14, 0.13), vec3f(0.36, 0.4, 0.37), step(1.1, q.y)) * (0.75 + 0.35 * vn3(q * 1.5, 948).x);\n        s.alb *= mix(0.45, 1.0, step(0.012, 0.5 - seam));\n        s.alb *= mix(0.7, 1.0, step(0.09, rv));\n        s.spec = 0.35;\n        // an Aster patch pinned every few metres: the cracked star on black\n        let px = fract(pu / 4.3 + 0.3) * 4.3 - 2.15;\n        let sq = vec2f(px, q.y - 1.75);\n        if (abs(sq.x) < 0.14 && abs(sq.y) < 0.14 && abs(n.z) > 0.5) {\n          let a = atan2(sq.y, sq.x);\n          let rr = length(sq) / (1.0 + 0.5 * pow(abs(cos(a * 2.5)), 5.0));\n          s.alb = select(vec3f(0.02), vec3f(0.75, 0.72, 0.6), rr < 0.07 && abs(sq.y - 0.3 * sq.x) > 0.006);\n        }\n      } else if (k == 1) {\n        // oxblood plaster, darkened by the heater, water stains, a patch where it has fallen away to the brick\n        s.alb = vec3f(0.24, 0.07, 0.05) * (0.8 + 0.35 * vn3(q * vec3f(0.9, 0.5, 0.9), 949).x);\n        let stain = smoothstep(0.55, 0.8, vn3(q * vec3f(0.6, 0.25, 0.6) + vec3f(0.0, q.y * 0.3, 0.0), 950).x);\n        s.alb = mix(s.alb, vec3f(0.13, 0.07, 0.04), stain * 0.7);\n        s.alb *= mix(1.0, 0.55, smoothstep(2.2, 2.95, q.y));\n        let fall = smoothstep(0.66, 0.7, vn3(q * 0.9 + vec3f(3.0), 951).x);\n        if (fall > 0.0) {\n          let yy = q.y / 0.075;\n          let u3 = select(q.z, q.x, abs(n.x) < 0.5) / 0.22 + 0.5 * floor(yy);\n          let mortar = min(abs(fract(yy) - 0.5), abs(fract(u3) - 0.5) * 0.34);\n          s.alb = mix(s.alb, mix(vec3f(0.18, 0.15, 0.12), vec3f(0.3, 0.12, 0.07), step(0.03, 0.5 - mortar)), fall);\n        }\n        s.spec = 0.08;\n      } else {\n        s.alb = vec3f(0.3, 0.2, 0.14);\n      }\n      s.alb *= g;\n    }\n    case 3: {\n      if (k == 1) {\n        // pressed tin, brown with old fumes: a grid of raised squares with a boss in each\n        let t = fract(q.xz / 0.6) - 0.5;\n        let sq = max(abs(t.x), abs(t.y));\n        let boss = length(t);\n        let fz = rmFine(0.05);\n        s.alb = vec3f(0.17, 0.13, 0.09) * (0.8 + 0.3 * vn3(q * 2.0, 952).x);\n        s.alb *= 1.0 + fz * (0.18 * smoothstep(0.4, 0.46, sq) + 0.14 * sstepJ(0.17, 0.11, boss) - 0.12);\n        s.spec = 0.3;\n      } else if (k == 2) {\n        s.alb = vec3f(0.07, 0.075, 0.09);\n        let st = q.xz - vec2f(10.0, 0.0);\n        let a = atan2(st.y, st.x);\n        let rr = length(st) / (1.0 + 0.55 * pow(abs(cos(a * 2.5)), 6.0));\n        let crack = abs(st.y - 0.25 * st.x - 0.12 * sin(st.x * 5.0)) < 0.05;\n        if (rr < 1.9 && !crack) { s.alb = vec3f(0.8, 0.74, 0.55) * (0.75 + 0.3 * vn3(q * 4.0, 953).x); s.emi = vec3f(0.06, 0.05, 0.03); }\n      } else {\n        // the club's dome: a night sky, painted, stars in gold leaf, strings of bulbs between the ribs\n        let cq = q - vec3f(12.0, -5.0, 0.0);\n        let el = asin(clamp(cq.y / 16.57, -1.0, 1.0));\n        let az = atan2(cq.z, cq.x);\n        s.alb = mix(vec3f(0.05, 0.05, 0.1), vec3f(0.02, 0.02, 0.05), smoothstep(0.3, 1.2, el)) * (0.8 + 0.3 * vn3(q * 0.8, 954).x);\n        let sp = vec2f(az * 30.0, el * 30.0);\n        let si = floor(sp);\n        let sf = fract(sp) - 0.5;\n        if (hsh(i32(si.x), i32(si.y), 955) < 0.12 && length(sf) < 0.08) { s.alb = vec3f(0.8, 0.6, 0.25); s.spec = 0.9; }\n        let ring = abs(fract(el * 5.0) - 0.5);\n        let bulb = abs(fract(az * 11.0 * cos(el) + floor(el * 5.0) * 0.5) - 0.5);\n        if (ring < 0.02 && bulb < 0.04 && q.y > 4.0) { s.emi = vec3f(1.0, 0.72, 0.38) * 3.0; }\n        if (q.x > 20.5 && q.y < 6.5) {\n          // the curtain behind the stand: deep folds of velvet, a sheen on each crest\n          let f = sin(az * 90.0);\n          s.alb = vec3f(0.3, 0.02, 0.04) * (0.4 + 0.6 * (0.5 + 0.5 * f));\n          s.spec = 0.4 * smoothstep(0.7, 1.0, f);\n          s.bump = vec3f(0.0, 0.0, cos(az * 90.0) * 0.4);\n        }\n      }\n      s.alb *= g;\n    }\n    case 4: {\n      // dark wood, polished: long grain, a deep gloss that takes the lamps\n      let gr = 0.5 + 0.5 * sin(q.x * 5.0 + vn3(q * vec3f(1.0, 20.0, 20.0), 956).x * 5.0);\n      s.alb = mix(vec3f(0.06, 0.03, 0.018), vec3f(0.14, 0.07, 0.035), gr) * g;\n      s.spec = 0.7; s.refl = 0.22;\n    }\n    case 5: { s.alb = vec3f(0.5, 0.36, 0.14) * (0.8 + 0.3 * vn3(q * 12.0, 957).x); s.spec = 1.0; s.refl = 0.45; }\n    case 6: {\n      // bottle glass, lit from behind by the strip under the shelf: the colour glows through, a paper label on most\n      let h = hsh(i32(floor(q.x * 5.9 + q.z * 5.9)), i32(floor(q.y * 2.5)), 958);\n      let tint = select(select(vec3f(0.15, 0.4, 0.12), vec3f(0.45, 0.22, 0.05), h > 0.35), vec3f(0.5, 0.5, 0.55), h > 0.75);\n      s.alb = tint * 0.25;\n      s.emi = tint * 0.22 * (0.5 + 0.5 * smoothstep(0.0, 0.3, fract(q.y * 2.5)));\n      let ly = fract(q.y * 2.5 - 0.1);\n      if (ly > 0.2 && ly < 0.45 && fract(h * 13.0) > 0.25) { s.alb = mix(vec3f(0.7, 0.62, 0.45), hue3(fract(h * 7.0)) * 0.5, 0.4); s.emi = vec3f(0.0); }\n      s.spec = 1.0; s.refl = 0.3;\n    }\n    case 7: {\n      // the window, frosted at its edges\n      let fr = sstepJ(0.35, 0.0, min(min(q.x - 1.9, 17.1 - q.x), min(q.y - 0.9, 3.4 - q.y)) ) * (0.6 + 0.4 * vn3(q * 6.0, 959).x);\n      s.alb = vec3f(0.02);\n      s.emi = rmWindowView(ld) * 1.4 + vec3f(0.12, 0.16, 0.22) * fr;\n      s.refl = 0.1; s.spec = 1.0;\n    }\n    case 8: {\n      s.alb = vec3f(0.2);\n      s.emi = select(vec3f(1.0, 0.78, 0.5), vec3f(1.0, 0.85, 0.65), k == 2) * select(4.0, 2.5, k == 4);\n      if (k == 4 && q.y < 1.0) { s.emi = vec3f(1.0, 0.7, 0.4) * 3.0; }\n    }\n    case 9: { s.alb = vec3f(0.2, 0.11, 0.06) * mix(0.5, 1.0, step(0.04, fract(q.x * 6.0))) * (0.8 + 0.3 * vn3(q * 4.0, 960).x) * g; s.spec = 0.3; s.refl = 0.06; }\n    case 10: {\n      // leather: cracked, shiny on the crowns\n      let cr = vn3(q * 28.0, 961);\n      s.alb = select(select(vec3f(0.2, 0.04, 0.03), vec3f(0.08, 0.14, 0.16), k == 2), vec3f(0.12, 0.05, 0.03), k == 3) * (0.75 + 0.4 * cr.x) * g;\n      s.spec = 0.6; s.refl = 0.06;\n      s.bump = cr.yzw * 0.01;\n    }\n    case 11: {\n      // brick: courses 7.5 cm high, each brick its own colour, the mortar set back; soot at the crown, damp below\n      let yy = q.y / 0.075;\n      let u2 = select(q.z, q.x, abs(n.x) < 0.5) / 0.22 + 0.5 * floor(yy);\n      let mortar = min(abs(fract(yy) - 0.5), abs(fract(u2) - 0.5) * 0.34);\n      let bh = hsh(i32(floor(u2)), i32(floor(yy)), 962);\n      let brick = mix(vec3f(0.3, 0.1, 0.05), vec3f(0.42, 0.2, 0.1), bh) * (0.75 + 0.35 * vn3(q * 8.0, 963).x);\n      s.alb = mix(mix(vec3f(0.16, 0.14, 0.12), brick, 0.8), brick, mix(0.8, step(0.03, 0.5 - mortar), rmFine(0.03)));\n      s.alb *= mix(1.0, 0.35, smoothstep(2.3, 3.2, q.y));\n      let damp = sstepJ(0.6, 0.0, q.y + 0.4 * vn3(q * 2.0, 964).x);\n      s.alb *= 1.0 - 0.35 * damp;\n      s.spec = 0.1 + 0.5 * damp; s.refl = 0.05 * damp;\n      s.bump = vec3f(0.0, (0.5 - fract(yy)) * 0.3, 0.0) * step(0.5 - mortar, 0.03);\n      s.alb *= g;\n    }\n    case 12: { s.alb = vec3f(0.12); s.emi = vec3f(1.0, 0.32, 0.06) * (1.3 + 0.3 * sin(u.time * 1.7)) * step(0.35, fract(q.y * 9.0)); }\n    case 13: {\n      // chalk on a slate: rows of prices, rubbed out and written over\n      s.alb = vec3f(0.035, 0.04, 0.038);\n      let row = fract(q.y * 7.0);\n      let ch = hsh(i32(floor(q.x * 22.0)), i32(floor(q.y * 7.0)), 965);\n      if (row > 0.3 && row < 0.72 && ch > 0.3) { s.alb = vec3f(0.62, 0.62, 0.58) * (0.6 + 0.4 * vn3(q * 60.0, 966).x); }\n      s.alb += vec3f(0.04) * smoothstep(0.5, 0.9, vn3(q * 3.0, 967).x);\n    }\n    case 14: { s.alb = vec3f(0.02, 0.018, 0.02); s.spec = 1.0; s.refl = 0.3; }\n    case 15: {\n      // panelling: raised panels in dark stained wood with a moulded edge\n      let pu = select(q.z, q.x, abs(n.x) < 0.5);\n      let pf = abs(fract(pu / 0.6) - 0.5);\n      let py = abs(q.y - 0.53) / 0.45;\n      let edge = smoothstep(0.42, 0.45, max(pf, py * 0.5));\n      s.alb = vec3f(0.08, 0.04, 0.022) * (0.8 + 0.35 * vn3(q * vec3f(4.0, 30.0, 4.0), 968).x) * (1.0 - 0.35 * edge) * g;\n      s.bump = vec3f(0.0, 0.0, 0.0);\n      s.spec = 0.5; s.refl = select(0.1, 0.0, q.y > 2.5);\n      if (q.y > 2.8) { s.alb = vec3f(0.1, 0.06, 0.035) * g; s.spec = 0.1; }\n    }\n    case 16: { s.alb = vec3f(0.04, 0.045, 0.05) * (0.7 + 0.3 * vn3(q * 5.0, 969).x); s.spec = 1.0; s.refl = 0.75 - 0.4 * smoothstep(0.55, 0.8, vn3(q * 2.0, 970).x); }\n    case 17: { s.alb = vec3f(0.3, 0.31, 0.32) * (0.75 + 0.3 * vn3(q * 6.0, 971).x) * g; s.spec = 0.8; s.refl = 0.25; }\n    case 18: { s.alb = vec3f(0.3, 0.05, 0.03); s.emi = vec3f(1.0, 0.18, 0.1) * 2.2 * (0.92 + 0.08 * step(0.5, fract(u.time * 7.3 + q.x * 0.1))); }\n    case 19: {\n      // the jukebox: walnut with bubbling colour tubes in its face\n      s.alb = vec3f(0.12, 0.05, 0.025);\n      s.spec = 0.8; s.refl = 0.2;\n      if (q.x < 8.6) {\n        let band = fract(q.y * 3.0 + q.z * 0.5);\n        s.emi = hue3(fract(q.y * 0.4 + u.time * 0.05)) * 1.6 * step(0.6, band) + vec3f(1.0, 0.7, 0.3) * 0.6 * step(band, 0.1);\n      }\n    }\n    case 21: {\n      // an enamel shade: green outside, white inside where the bulb lights it\n      let inside = step(0.0, -n.y);\n      s.alb = mix(select(vec3f(0.05, 0.18, 0.1), vec3f(0.35, 0.03, 0.03), k == 4), vec3f(0.85, 0.82, 0.75), inside);\n      s.emi = vec3f(1.0, 0.8, 0.55) * 1.2 * inside;\n      s.spec = 0.9; s.refl = 0.15;\n    }\n    case 22: {\n      // lantern paper: lit through, brighter in the middle, the ribs darker, and a few of them another colour\n      let hh = hsh(i32(floor(q.x / 2.2 + 0.5)), i32(floor(q.z / 2.1 + 0.5)), 972);\n      let col = select(vec3f(0.9, 0.12, 0.04), select(vec3f(1.0, 0.38, 0.06), vec3f(0.95, 0.75, 0.45), hh > 0.9), hh > 0.65);\n      let a = atan2(q.z, q.x);\n      s.alb = col * 0.3;\n      s.emi = col * 0.9 * (0.75 + 0.25 * abs(sin(a * 8.0 + 1.5)));\n    }\n    case 23: {\n      // pictures and posters: a frame round a print of blocks and lines, faded\n      let ph = hsh(i32(floor(q.x * 1.3)), i32(floor(q.y * 1.1)), 973);\n      let pu = select(q.z, q.x, abs(n.x) < 0.5);\n      let blocks = hue3(fract(ph + floor(pu * 3.0) * 0.21 + floor(q.y * 4.0) * 0.13)) * 0.35 + 0.1;\n      s.alb = mix(blocks, vec3f(0.5, 0.42, 0.3) * (0.7 + 0.3 * sin(q.y * 60.0)), select(0.2, 0.8, k == 1)) * 0.7;\n      s.spec = 0.4; s.refl = select(0.0, 0.2, k == 1);\n    }\n    case 24: { s.alb = vec3f(0.02, 0.03, 0.05); s.emi = vec3f(0.25, 0.45, 0.9) * 1.6; s.refl = 0.3; s.spec = 1.0; }\n    case 25: {\n      if (k == 3) {\n        let ch = step(0.5, fract(q.x * 8.0)) + step(0.5, fract(q.z * 8.0));\n        s.alb = mix(vec3f(0.55, 0.52, 0.46), vec3f(0.45, 0.05, 0.04), step(0.5, fract(ch * 0.5)) * 0.8);\n      } else { s.alb = vec3f(0.7, 0.68, 0.62) * (0.9 + 0.1 * vn3(q * 20.0, 974).x); }\n      s.alb *= g;\n      s.spec = 0.05;\n    }\n    case 26: { s.alb = vec3f(0.5); s.emi = vec3f(1.0, 0.65, 0.25) * 8.0; }\n    case 27: {\n      // a worn rug: a border and a field of medallions, the pile rubbed through in the middle\n      let ru = abs(q.xz - vec2f(12.3, 0.4)) / vec2f(1.1, 1.6);\n      let border = step(0.85, max(ru.x, ru.y));\n      let med = 0.5 + 0.5 * sin(q.x * 18.0) * sin(q.z * 14.0);\n      s.alb = mix(mix(vec3f(0.28, 0.05, 0.04), vec3f(0.35, 0.22, 0.08), med * 0.6), vec3f(0.06, 0.08, 0.16), border) * (0.7 + 0.35 * vn3(q * 25.0, 975).x);\n      s.alb *= mix(0.7, 1.0, smoothstep(0.0, 0.5, max(ru.x, ru.y)));\n    }\n    case 28: {\n      // the departures screen: rows of green text, one blinking\n      s.alb = vec3f(0.01);\n      let row = floor(q.y * 9.0);\n      let ch = hsh(i32(floor(q.z * 26.0)), i32(row), 976);\n      let on = step(0.35, fract(q.y * 9.0)) * step(fract(q.y * 9.0), 0.75) * step(0.3, ch);\n      s.emi = vec3f(0.25, 1.0, 0.45) * on * select(1.3, 1.3 * step(0.5, fract(u.time)), row == 27.0);\n    }\n    case 29: { s.alb = vec3f(0.55, 0.4, 0.12) * (0.8 + 0.2 * sin(length(q.xz) * 200.0)); s.spec = 1.0; s.refl = 0.35; }\n    case 30: { s.alb = vec3f(0.18, 0.19, 0.2) * (0.7 + 0.35 * vn3(q * 3.0, 977).x) * g; s.spec = 0.6; s.refl = 0.12; }\n    case 31: { s.alb = vec3f(0.75, 0.72, 0.65); s.spec = 0.7; s.refl = 0.1; }\n    case 32: { let tq = hsh(i32(floor(q.x / 0.36 + 0.5)), 1, 978); s.alb = select(vec3f(0.02), hue3(tq) * 0.5, q.y > 1.55); s.spec = 0.9; s.refl = 0.2; }\n    case 33: { s.alb = vec3f(0.26, 0.11, 0.04) * (0.75 + 0.25 * sin(q.y * 80.0 + vn3(q * 20.0, 979).x * 4.0)); s.spec = 0.9; s.refl = 0.2; }\n    case 34: {\n      // the bar front: vertical tongue-and-groove boards\n      let sl = abs(fract(select(q.x, q.z, abs(n.z) < 0.5) / 0.09) - 0.5);\n      s.alb = vec3f(0.1, 0.05, 0.03) * mix(0.45, 1.0, sstepJ(0.44, 0.4, sl)) * (0.8 + 0.3 * vn3(q * vec3f(4.0, 40.0, 4.0), 980).x) * g;\n      s.spec = 0.5; s.refl = 0.08;\n    }\n    case 36: { s.alb = vec3f(0.35, 0.18, 0.03); s.emi = vec3f(0.2, 0.1, 0.02); s.spec = 1.0; s.refl = 0.2; }\n    case 37: {\n      // the glitterball: small mirror facets, a few catching the light and flashing\n      let dv = normalize(q - RM_BALL);\n      let rot = u.time * 0.35;\n      let dr = vec3f(dv.x * cos(rot) - dv.z * sin(rot), dv.y, dv.x * sin(rot) + dv.z * cos(rot));\n      let cl = i32(round(acos(clamp(dr.y, -1.0, 1.0)) / 0.1));\n      let co = i32(round(atan2(dr.z, dr.x) / 0.1));\n      let fh = hsh(cl, co, 956);\n      let grout = step(0.42, abs(fract(acos(clamp(dr.y, -1.0, 1.0)) / 0.1) - 0.5)) + step(0.42, abs(fract(atan2(dr.z, dr.x) / 0.1) - 0.5));\n      s.alb = mix(vec3f(0.18 + 0.12 * fh), vec3f(0.03), min(grout, 1.0));\n      s.spec = 1.0;\n      s.refl = 0.7 * (1.0 - min(grout, 1.0));\n      s.emi = vec3f(1.0, 0.95, 0.9) * 4.0 * step(0.9, hsh(cl, co + i32(floor(u.time * 5.0)) * 131, 957)) * (1.0 - min(grout, 1.0));\n    }\n    default: {}\n  }\n  return s;\n}\n// the room's shading of one hit: the lamps, soft shadow, occlusion, a gloss sheen for each lamp\nfn rmShade(q: vec3f, n0: vec3f, m: f32, k: i32, ld: vec3f, shadowed: bool) -> array<vec3f, 3> {\n  let occ = rmAO(q, n0, k);\n  let sf = rmSurface(q, n0, i32(m + 0.5), k, ld, occ);\n  let n = normalize(n0 + sf.bump);\n  var col = sf.alb * rmLit(q, n, k, occ, shadowed) + sf.emi;\n  for (var i = 0; i < 3; i++) {\n    let Ld = rmLight(k, i);\n    let hv = normalize(normalize(Ld[0] - q) - ld);\n    col += Ld[1] * sf.spec * 0.045 * pow(max(dot(n, hv), 0.0), 60.0) / (1.0 + 0.2 * dot(Ld[0] - q, Ld[0] - q));\n  }\n  return array<vec3f, 3>(col, n, vec3f(sf.refl, 0.0, 0.0));\n}\n// smoke: slow layered drifts, so the beams show swirls rather than an even glow\nfn rmSmoke(sp: vec3f) -> f32 {\n  return 0.3 + 1.4 * vn3(sp * vec3f(0.9, 1.7, 0.9) + vec3f(u.time * 0.12, u.time * 0.03, -u.time * 0.07), 951).x;\n}\nfn rmTrace(ro: vec3f, rd: vec3f, k: i32, steps: i32, tMax: f32) -> vec2f {\n  var t = 0.015;\n  for (var i = 0; i < steps; i++) {\n    let r = rmMap(ro + rd * t, k);\n    if (r.x < 0.0006 * t + 0.0008) { return vec2f(t, r.y); }\n    t += r.x * 0.9;\n    if (t > tMax) { break; }\n  }\n  return vec2f(t, -1.0);\n}\nfn roomRender(ro: vec3f, rd: vec3f, px: vec2f) -> vec4f {\n  let k = ROOM_K;\n  let lo = rmLocal(ro);\n  let ld = rmLocalDir(rd);\n  gRmJ = hsh(i32(px.x) * 3 + 1, i32(px.y), i32(u.frame) + 41);\n  let h = rmTrace(lo, ld, k, 140, 60.0);\n  let t = h.x;\n  // the Cold Tap is thicker than it was (0.032): owner, September 2026, \"maybe thicker fog?\"\n  let hazeK = select(select(select(select(0.032, 0.042, k == 1), 0.03, k == 2), 0.05, k == 3), 0.028, k == 4);\n  let haze = select(select(select(vec3f(0.07, 0.035, 0.025), vec3f(0.03, 0.04, 0.06), k == 2), vec3f(0.12, 0.05, 0.03), k == 3), vec3f(0.07, 0.05, 0.06), k == 4);\n  var col = haze;\n  if (h.y >= 0.0) {\n    let q = lo + ld * t;\n    gRmT = t;\n    let sh = rmShade(q, rmNormal(q, k), h.y, k, ld, true);\n    col = sh[0];\n    let n = sh[1];\n    // one bounce off the glossy things (bar tops, mirror, brass, varnish, the tread plate), for the lamps in them\n    let rf = sh[2].x;\n    if (rf > 0.02) {\n      let fres = rf + (1.0 - rf) * pow(1.0 - clamp(dot(-ld, n), 0.0, 1.0), 5.0) * 0.6;\n      let jit = (vec3f(hsh(i32(px.x), i32(px.y), i32(u.frame)), hsh(i32(px.y), i32(px.x), i32(u.frame) + 7), hsh(i32(px.x) + 3, i32(px.y), i32(u.frame) + 9)) - 0.5) * (0.08 * (1.0 - rf));\n      let r2 = normalize(reflect(ld, n) + jit);\n      let h2 = rmTrace(q + n * 0.012, r2, k, 60, 16.0);\n      var rc = haze;\n      if (h2.y >= 0.0) {\n        let q2 = q + n * 0.012 + r2 * h2.x;\n        gRmT = t + h2.x * 2.0;\n        let s2 = rmShade(q2, rmNormal(q2, k), h2.y, k, r2, false);\n        rc = mix(haze, s2[0], exp(-h2.x * hazeK));\n      }\n      col = mix(col, rc, clamp(fres, 0.0, 0.85));\n    }\n  }\n  // haze, and light beams in it: sample along the ray, adding what each beam's cone scatters toward the eye\n  col = mix(haze, col, exp(-min(t, 60.0) * hazeK));\n  var beams = vec3f(0.0);\n  var ice = 0.0;\n  let tb = min(t, 30.0);\n  let j0 = hsh(i32(px.x), i32(px.y), i32(u.frame) + 31);\n  // the Cold Tap's fan has its own samples in the smoke (rmFanFog), after this loop\n  let ns = 10;\n  let smoky = k == 1 || k == 3;\n  for (var s = 0; s < ns; s++) {\n    let sp = lo + ld * (tb * (f32(s) + j0) / f32(ns));\n    var smoke = 1.0;\n    if (smoky) { smoke = rmSmoke(sp); }\n    for (var b = 0; b < 3; b++) {\n      let B = rmBeam(k, b);\n      if (B[1].w > 1.5 || (k == 1 && b == 2)) { continue; }\n      let v = sp - B[0].xyz;\n      let dl = length(v);\n      let cs = dot(v / max(dl, 1e-3), B[1].xyz);\n      var bl = B[2].xyz * smoothstep(B[1].w, B[1].w + 0.06, cs) / (1.0 + dl * dl * select(0.35, B[0].w, B[0].w > 0.0));\n      beams += bl * smoke;\n    }\n    // dry ice: a low, rolling layer on the club's floor near the stand and across the cellar's stage end\n    if (k >= 3) {\n      let base = select(0.0, 0.7, (k == 4 && sp.x > 21.6) || (k == 3 && sp.x > 9.5));\n      let near = select(smoothstep(4.0, 9.0, sp.x), smoothstep(15.0, 20.0, sp.x), k == 4);\n      ice += exp(-max(sp.y - base, 0.0) / 0.4) * near * (0.3 + vn3(sp * 1.4 + vec3f(-u.time * 0.25, 0.0, u.time * 0.08), 952).x);\n    }\n  }\n  col += beams * tb / f32(ns) * hazeK * select(3.0, 5.0, k == 3);\n  if (k == 1) { col += rmFanFog(lo, ld, tb, j0) * hazeK * 3.0; }\n  if (k >= 3) {\n    let Bd = rmBand();\n    let iceC = mix(vec3f(0.5, 0.45, 0.5), rmStageCol(floor(Bd.z / 2.0) + f32(k)), 0.55) * select(0.06, 0.09, k == 4);\n    col = mix(col, iceC * 3.0, clamp(ice * tb / f32(ns) * select(0.3, 0.2, k == 4), 0.0, 0.55));\n  }\n  if (k == 4) { col += rmLasers(lo, ld, t); }\n  col = propsFx(ro, rd, t, col);\n  return vec4f(max(col, vec3f(0.0)), t);\n}\n\n@fragment fn roomScene(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let px = primaryPx(fc);\n  return roomRender(u.camPos, primaryDir(px), px);\n}\n","wgsl-space":"// ---------- space view: Titan as a globe with its haze, Saturn and its rings, the moons ----------\n// Titan-fixed frame in kilometres, Titan's centre at the origin, +Y north, Saturn along +X in the ring plane (y = 0).\nstruct SP {\n  camPos: vec3f, alpha: f32,\n  camFwd: vec3f, fov: f32,\n  camRight: vec3f, exposure: f32,\n  camUp: vec3f, haze: f32,\n  sunDir: vec3f, night: f32,\n  satPos: vec3f, cityOn: f32,\n  homeDir: vec3f, time: f32,\n  sunCol: vec3f, pad: f32,\n  moonPos: array<vec4f, 7>,\n  moonCol: array<vec4f, 7>,\n  feat: array<vec4f, 17>,\n  ringLoc: vec4f,\n};\n@group(0) @binding(1) var<uniform> sv: SP;\n\nconst TRK: f32 = 2575.0;\nconst ATM: f32 = 600.0;\nconst HS: f32 = 55.0;\nconst SATR: f32 = 60268.0;\nconst SATRP: f32 = 54364.0;\n\nfn sst(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\n// ray-sphere intersection in a numerically stable form; returns (near, far), or (-1, -1) for a miss\nfn sph(ro: vec3f, rd: vec3f, c: vec3f, r: f32) -> vec2f {\n  let oc = ro - c;\n  let b = dot(oc, rd);\n  let h = oc - b * rd;\n  let d2 = r * r - dot(h, h);\n  if (d2 < 0.0) { return vec2f(-1.0, -1.0); }\n  let q = sqrt(d2);\n  return vec2f(-b - q, -b + q);\n}\nfn n3(p: vec3f, k: i32) -> f32 {\n  let i = vec3i(floor(p));\n  let f = fract(p);\n  let w = f * f * (3.0 - 2.0 * f);\n  let a = mix(hsh(i.x + i.z * 7919, i.y, k), hsh(i.x + 1 + i.z * 7919, i.y, k), w.x);\n  let b = mix(hsh(i.x + i.z * 7919, i.y + 1, k), hsh(i.x + 1 + i.z * 7919, i.y + 1, k), w.x);\n  let c = mix(hsh(i.x + (i.z + 1) * 7919, i.y, k), hsh(i.x + 1 + (i.z + 1) * 7919, i.y, k), w.x);\n  let d = mix(hsh(i.x + (i.z + 1) * 7919, i.y + 1, k), hsh(i.x + 1 + (i.z + 1) * 7919, i.y + 1, k), w.x);\n  return mix(mix(a, b, w.y), mix(c, d, w.y), w.z);\n}\nfn fbm(p: vec3f, k: i32) -> f32 {\n  var s = 0.0;\n  var a = 0.5;\n  var q = p;\n  for (var i = 0; i < 5; i++) { s += a * n3(q, k + i); q *= 2.03; a *= 0.5; }\n  return s / 0.97;\n}\nfn phaseHG(c: f32, g: f32) -> f32 { let g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }\n\n// Titan's surface as seen through the near-infrared windows of enhanced-vision goggles; w = 1 on liquid\nfn titanAlb(n: vec3f) -> vec4f {\n  let lat = asin(clamp(n.y, -1.0, 1.0));\n  let big = fbm(n * 6.0, 300);\n  let mid = fbm(n * 26.0, 310);\n  var c = vec3f(0.3, 0.25, 0.19) * (0.8 + 0.45 * big) * (0.9 + 0.2 * mid);\n  var liquid = 0.0;\n  for (var i = 0; i < 17; i++) {\n    let f = sv.feat[i];\n    let r = f.w - floor(f.w / 10000.0) * 10000.0;\n    let typ = i32(floor(f.w / 10000.0));\n    let k = acos(clamp(dot(n, f.xyz), -1.0, 1.0)) * TRK / r;\n    if (k > 1.5) { continue; }\n    let wob = (big - 0.5) * 0.5 + (mid - 0.5) * 0.2;\n    let w = sst(1.05, 0.8, k + wob);\n    switch typ {\n      case 1: { liquid = max(liquid, w); }\n      case 3: {\n        let streak = 0.5 + 0.5 * sin(n.y * 1400.0 + mid * 9.0 + big * 4.0);\n        c = mix(c, vec3f(0.1, 0.075, 0.058) * (0.8 + 0.4 * streak), w);\n      }\n      case 4: { c = mix(c, vec3f(0.56, 0.5, 0.43) * (0.75 + 0.5 * fbm(n * 60.0, 320)), w); }\n      case 5: { c = mix(c, vec3f(0.44, 0.38, 0.3) * (0.85 + 0.3 * mid), w); }\n      case 6: {\n        let rim = exp(-pow((k - 0.9) / 0.07, 2.0));\n        c = mix(c, c * 0.7, w * (1.0 - rim));\n        c += vec3f(0.25, 0.22, 0.18) * rim;\n      }\n      case 7: {\n        let flow = sst(0.55, 0.62, fbm(n * 90.0, 330)) * w;\n        c = mix(c, vec3f(0.08, 0.07, 0.07), flow);\n        c += vec3f(0.3, 0.27, 0.22) * exp(-pow(k / 0.18, 2.0));\n      }\n      case 8: { c = mix(c, vec3f(0.5, 0.45, 0.4), exp(-k * k * 2.5) * 0.8); }\n      default: {}\n    }\n  }\n  // polar lake districts: many small lakes above about 62 degrees\n  let polar = sst(1.05, 1.2, abs(lat));\n  liquid = max(liquid, polar * step(0.63, fbm(n * 80.0, 340)));\n  return vec4f(mix(c, vec3f(0.012, 0.01, 0.008), liquid), liquid);\n}\n\n// ---------- the same planet the ground renderer draws, for views from a few km to a few hundred km up ----------\n// Mirrors geoField and terrainAt in world.js / scene.wgsl: identical features, noise and biome rules.\nfn tnS(q: vec3f, S: f32, k: i32) -> f32 { return 0.5 + (n3(q / S + 20000.0, k) - 0.5) * 1.17; }\nfn geoFieldS(n: vec3f) -> vec4f {\n  var o = vec4f(0.0);\n  let wob = (n3(n * 64.0 + 1000.0, 460) - 0.5) * 0.3;\n  for (var i = 0; i < 17; i++) {\n    let f = sv.feat[i];\n    let typ = i32(floor(f.w / 10000.0));\n    let rm = (f.w - f32(typ) * 10000.0) * 1000.0;\n    let k = 2.0 * 2575000.0 * asin(min(length(n - f.xyz) * 0.5, 1.0)) / rm;\n    if (k > 1.6) { continue; }\n    if (typ == 1) { let q = sst(1.0, 0.8, k + wob); o.y -= 0.3 * q; o.x -= 0.05 * q; }\n    else if (typ == 3) { let q = sst(1.1, 0.85, k + wob); o.x += 0.3 * q; o.y += 0.02 * q; o.w = max(o.w, q); }\n    else if (typ == 4) { o.y += 0.2 * sst(1.1, 0.8, k + wob); }\n    else if (typ == 5) { let q = sst(1.1, 0.8, k + wob); o.y += 0.07 * q; o.x += 0.05 * q; }\n    else if (typ == 6) { let hr = clamp(0.012 * rm, 150.0, 700.0); let e = (k - 1.0) / 0.1; o.z += hr * exp(-e * e) - 0.7 * hr * sst(1.0, 0.8, k) + 0.3 * hr * exp(-max(k - 1.0, 0.0) / 0.35) * sst(0.95, 1.05, k); }\n    else if (typ == 7) { o.z -= 1700.0 * sst(1.05, 0.7, k); }\n    else if (typ == 8) { o.z += 1450.0 * exp(-k * k * 2.5); }\n  }\n  let pl = sst(0.87, 0.93, abs(n.y));\n  if (pl > 0.0) { let lk = pl * sst(0.58, 0.64, n3(n * 171.0 + 1000.0, 470)); o.y -= 0.25 * lk; o.x -= 0.1 * pl; }\n  return o;\n}\nstruct BWs { sea: f32, mnt: f32, mid: f32, des: f32, bad: f32, swp: f32, fo: f32 };\nvar<private> bBlur: f32 = 0.0;\nfn biomeS(dry: f32, elev: f32) -> BWs {\n  var w: BWs;\n  let b = bBlur;\n  w.sea = sst(0.40 + b, 0.34 - b, elev); w.mnt = sst(0.60 - b, 0.70 + b, elev); w.mid = max(0.0, 1.0 - w.sea - w.mnt);\n  w.des = sst(0.56 - b, 0.63 + b, dry); w.bad = sst(0.46 - b, 0.52 + b, dry) * (1.0 - w.des);\n  w.swp = sst(0.40 + b, 0.34 - b, dry) * sst(0.52 + b, 0.45 - b, elev); w.fo = max(0.0, 1.0 - w.des - w.bad - w.swp);\n  return w;\n}\n// surface at a point: rgb albedo, w = liquid; hOut receives an approximate height in km for relief shading\nfn nearSurf(n: vec3f, hOut: ptr<function, f32>) -> vec4f {\n  let q = n * 2575000.0;\n  let g = geoFieldS(n);\n  let dry = tnS(q, 4992.0, 203) * 0.65 + tnS(q, 2496.0, 204) * 0.35 + g.x;\n  let elev = tnS(q, 4992.0, 205) * 0.6 + tnS(q, 2496.0, 206) * 0.3 + tnS(q, 1248.0, 207) * 0.1 + g.y;\n  let w = biomeS(dry, elev);\n  let nz = tnS(q, 700.0, 61);\n  let northM = asin(clamp(n.y, -1.0, 1.0)) * 2575000.0;\n  let streak = pow(0.5 + 0.5 * sin(northM * 0.002618 + 3.0 * tnS(q, 5000.0, 471)), 2.5);\n  let grass = mix(vec3f(0.11, 0.065, 0.05), vec3f(0.19, 0.11, 0.07), nz);\n  let forest = mix(grass, vec3f(0.045, 0.035, 0.04), 0.6);\n  let sand = mix(vec3f(0.2, 0.12, 0.065), vec3f(0.36, 0.22, 0.11), nz) * (0.75 + 0.45 * streak * g.w);\n  let strata = mix(vec3f(0.5, 0.42, 0.34), vec3f(0.62, 0.45, 0.25), nz);\n  let swampC = mix(vec3f(0.07, 0.05, 0.035), vec3f(0.13, 0.09, 0.05), nz);\n  let rock = mix(vec3f(0.36, 0.36, 0.37), vec3f(0.5, 0.49, 0.48), nz);\n  var land = forest * w.fo + sand * w.des + strata * w.bad + swampC * w.swp;\n  land = mix(land, rock, w.mnt);\n  let liquid = sst(0.35, 0.65, w.sea);\n  *hOut = (w.mnt * (0.04 + 0.5 * tnS(q, 1248.0, 210)) + w.des * 0.09 * g.w * streak + w.bad * 0.1 + g.z / 1000.0) * (1.0 - liquid);\n  return vec4f(mix(land, vec3f(0.012, 0.01, 0.008), liquid), liquid);\n}\n\n// ---------- the moons, close up ----------\n// A crater field on a unit sphere: for the cells around the point, one crater per cell at random. Returns the\n// albedo factor in x and a tangent-plane slope (for relief shading) in yzw.\nfn craters(n: vec3f, K: f32, k: i32) -> vec4f {\n  let p = n * K;\n  let c0 = floor(p);\n  var alb = 1.0;\n  var sl = vec3f(0.0);\n  for (var dz = -1; dz <= 1; dz++) {\n    for (var dy = -1; dy <= 1; dy++) {\n      for (var dx = -1; dx <= 1; dx++) {\n        let c = c0 + vec3f(f32(dx), f32(dy), f32(dz));\n        let ci = vec3i(c) + 5000;\n        let h = hsh(ci.x + ci.z * 7919, ci.y, k);\n        if (h > 0.55) { continue; }\n        let cc = normalize(c + vec3f(hsh(ci.x, ci.y + ci.z * 31, k + 1), hsh(ci.y, ci.z + ci.x * 17, k + 2), hsh(ci.z, ci.x + ci.y * 13, k + 3)));\n        let r = (0.25 + 0.6 * pow(hsh(ci.x * 3, ci.y * 5 + ci.z, k + 4), 2.0)) / K;\n        let v = n - cc;\n        let d = length(v) / r;\n        if (d > 1.6) { continue; }\n        // bowl inside, raised rim, slope pointing away from the centre on the rim and toward it in the bowl\n        let prof = select(exp(-(d - 1.0) * (d - 1.0) * 30.0) * 0.8, d * d - 1.0 + exp(-(d - 1.0) * (d - 1.0) * 30.0) * 0.8, d < 1.0);\n        let dpr = select(-(d - 1.0) * 48.0 * exp(-(d - 1.0) * (d - 1.0) * 30.0), 2.0 * d - (d - 1.0) * 48.0 * exp(-(d - 1.0) * (d - 1.0) * 30.0), d < 1.0);\n        sl += normalize(v + vec3f(1e-6)) * dpr * 0.12;\n        alb *= 1.0 - 0.12 * sst(1.0, 0.3, d) + 0.1 * exp(-(d - 1.0) * (d - 1.0) * 30.0);\n        _ = prof;\n      }\n    }\n  }\n  return vec4f(alb, sl);\n}\n// each moon's surface: albedo and shading normal. Every moon has its own crater character and signature landforms.\nfn rimProfile(n0: vec3f, c: vec3f, rad: f32, depth: f32) -> vec4f {\n  // one large named crater: albedo factor and slope, with a raised rim and a central peak\n  let v = n0 - c;\n  let d = length(v) / rad;\n  if (d > 1.7) { return vec4f(1.0, 0.0, 0.0, 0.0); }\n  let dir = normalize(v + vec3f(1e-6));\n  let rim = exp(-(d - 1.0) * (d - 1.0) * 22.0);\n  let slope = select(-(d - 1.0) * 44.0 * rim, 2.0 * d * depth - (d - 1.0) * 44.0 * rim, d < 1.0) * 0.08 - exp(-d * d * 60.0) * 0.9 * depth * d;\n  let alb = mix(1.0, 0.82, sst(1.0, 0.5, d) * depth) + 0.18 * rim;\n  return vec4f(alb, dir * slope);\n}\nfn moonSurf(i: i32, n0: vec3f, base: vec3f, vel: vec3f, dist: f32, pixA: f32) -> array<vec3f, 2> {\n  var a = base;\n  let detail = sst(0.03, 0.004, pixA);\n  let lead = normalize(vel);\n  var K1 = 9.0;\n  var K2 = 26.0;\n  var st = 1.0;\n  switch i {\n    case 0: { K1 = 7.0; K2 = 22.0; st = 1.5; }\n    case 1: { K1 = 11.0; K2 = 32.0; st = 0.45; }\n    case 2: { K1 = 8.0; K2 = 24.0; st = 0.9; }\n    case 3: { K1 = 9.0; K2 = 28.0; st = 0.9; }\n    case 4: { K1 = 12.0; K2 = 34.0; st = 1.4; }\n    case 5: { K1 = 10.0; K2 = 22.0; st = 2.2; }\n    default: { K1 = 8.0; K2 = 24.0; st = 1.0; }\n  }\n  let c1 = craters(n0, K1, 600 + i * 10);\n  let c2 = craters(n0, K2, 700 + i * 10);\n  var alb = mix(1.0, c1.x * c2.x, detail);\n  var sl = (c1.yzw + c2.yzw * 0.6) * detail * st;\n  switch i {\n    case 0: {\n      // Mimas: saturated with craters, and Herschel, a third of the moon wide, with its central peak\n      let h = rimProfile(n0, lead, 0.33, 1.3);\n      alb *= h.x; sl += h.yzw * 1.3;\n    }\n    case 1: {\n      // Enceladus: fresh snow-white ice, craters only in the north, grooved terrain, and four blue tiger stripes\n      let north = sst(-0.25, 0.35, n0.y);\n      alb = mix(1.0, alb, north); sl *= north;\n      let g = pow(abs(sin(dot(n0, normalize(vec3f(0.8, 0.25, 0.55))) * 38.0)), 8.0) * (1.0 - north) * 0.5;\n      sl += normalize(cross(n0, vec3f(0.8, 0.25, 0.55)) + vec3f(1e-6)) * g * 0.3;\n      let lon = atan2(n0.z, n0.x);\n      let band = fract((n0.x * 0.7 + n0.z * 0.7) * 5.5 + 0.15 * sin(lon * 3.0));\n      let stripes = sst(-0.72, -0.9, n0.y) * sst(0.12, 0.02, abs(band - 0.5));\n      a = mix(a, vec3f(0.45, 0.75, 1.0), stripes);\n    }\n    case 2: {\n      // Tethys: the huge shallow Odysseus, the wide canyon Ithaca Chasma, a bluish band on the leading side\n      let h = rimProfile(n0, normalize(lead + vec3f(0.0, 0.5, 0.0)), 0.45, 0.5);\n      alb *= h.x; sl += h.yzw;\n      let ax = normalize(cross(normalize(lead + vec3f(0.0, 0.5, 0.0)), vec3f(0.0, 1.0, 0.0)));\n      let gc = abs(dot(n0, ax));\n      alb *= 1.0 - 0.45 * sst(0.07, 0.025, gc);\n      sl += ax * sign(dot(n0, ax)) * sst(0.08, 0.02, gc) * 0.8;\n      a = mix(a, a * vec3f(0.82, 0.9, 1.05), sst(0.3, 0.0, abs(n0.y)) * sst(-0.1, 0.5, dot(n0, lead)));\n    }\n    case 3: {\n      // Dione: a darker trailing hemisphere laced with bright cliffs of fractured ice; a brighter, cratered leading side\n      let tr = sst(0.1, -0.5, dot(n0, lead));\n      a *= mix(1.0, 0.7, tr);\n      let w1 = pow(abs(sin((n0.y * 2.6 + n3(n0 * 3.0 + 50.0, 650) * 3.5) * 8.0)), 14.0);\n      let w2 = pow(abs(sin((dot(n0, vec3f(0.6, 0.3, 0.74)) * 3.0 + n3(n0 * 5.0 + 90.0, 651) * 2.5) * 10.0)), 18.0);\n      a = mix(a, vec3f(1.0, 1.0, 1.0), max(w1, w2 * 0.8) * tr);\n      alb = mix(alb, 1.0, tr * 0.5);\n    }\n    case 4: {\n      // Rhea: old ice saturated with craters, and the bright young rays of Inktomi\n      let ic = normalize(lead + vec3f(0.3, -0.25, 0.2));\n      let v = n0 - ic;\n      let d = length(v);\n      let ang = atan2(dot(v, cross(ic, vec3f(0.0, 1.0, 0.0))), dot(v, vec3f(0.0, 1.0, 0.0)));\n      let rays = pow(abs(sin(ang * 11.0 + n3(n0 * 6.0, 652) * 2.0)), 6.0) * sst(0.7, 0.05, d);\n      alb = mix(alb, 1.25, rays * 0.7 + sst(0.06, 0.02, d) * 0.5);\n    }\n    case 5: {\n      // Hyperion: so porous it is like a sponge: deep pits with dark, reddish floors\n      let c3 = craters(n0, 16.0, 760);\n      alb = c1.x * c2.x * c3.x * c3.x;\n      sl = (c1.yzw + c2.yzw + c3.yzw * 1.3) * 1.8;\n      a = mix(vec3f(0.32, 0.2, 0.13), base, alb);\n    }\n    case 6: {\n      // Iapetus: the leading side as dark as coal (the poles stay bright), the trailing side bright, and a ridge\n      // up to 13 km high right along the equator of the dark side\n      let ld = dot(n0, lead) + (n3(n0 * 5.0 + 50.0, 660) - 0.5) * 0.3;\n      let dark = sst(-0.15, 0.1, ld) * sst(0.88, 0.62, abs(n0.y));\n      a = mix(vec3f(0.8, 0.77, 0.7), vec3f(0.035, 0.024, 0.016), dark);\n      let ridge = exp(-n0.y * n0.y * 1600.0) * sst(-0.3, 0.2, ld);\n      sl += vec3f(0.0, -sign(n0.y), 0.0) * ridge * 2.5;\n      a = mix(a, vec3f(0.5, 0.46, 0.4), ridge * 0.6);\n    }\n    default: {}\n  }\n  let n = normalize(n0 - sl);\n  return array<vec3f, 2>(a * alb, n);\n}\n// Enceladus's jets: columns of fine ice above the south polar region, bright when the Sun is behind them\nfn plumes(ro: vec3f, rd: vec3f, m: vec4f, sun: vec3f, tMax: f32) -> vec3f {\n  let axis = vec3f(0.0, -1.0, 0.0);\n  let base = m.xyz + axis * m.w * 0.97;\n  let len = m.w * 1.6;\n  let tc = clamp(dot(base + axis * len * 0.5 - ro, rd), 0.0, tMax);\n  var acc = 0.0;\n  for (var j = 0; j < 12; j++) {\n    let t = tc + (f32(j) - 5.5) * m.w * 0.15;\n    if (t < 0.0 || t > tMax) { continue; }\n    let q = ro + rd * t - base;\n    let along = dot(q, axis);\n    if (along < 0.0 || along > len) { continue; }\n    let rad = length(q - axis * along);\n    let wdt = m.w * (0.08 + 0.5 * along / len);\n    acc += exp(-rad * rad / (wdt * wdt)) * exp(-along / (len * 0.35)) * 0.15;\n  }\n  let fw = 1.0 + 6.0 * pow(max(dot(rd, sun), 0.0), 6.0);\n  return vec3f(0.8, 0.9, 1.0) * acc * fw * 0.5;\n}\n\nfn airmass(mu: f32) -> f32 {\n  let m = max(mu, 0.0);\n  let ang = acos(clamp(m, 0.0, 1.0)) * 57.29578;\n  return 1.0 / (m + 0.15 * pow(max(93.885 - ang, 0.5), -1.253));\n}\n// fraction of sunlight reaching a point at radius rr (km) with the sun at cosine mu from the local vertical\nfn sunTrans(p: vec3f) -> f32 {\n  let rr = length(p);\n  let mu = dot(p / rr, sv.sunDir);\n  let h = rr - TRK;\n  let sig0 = sv.haze / HS;\n  let shadowD = rr * sqrt(max(1.0 - mu * mu, 0.0)) - TRK;\n  let lit = select(1.0, sst(-15.0, 25.0, shadowD), mu < 0.0);\n  return exp(-sig0 * HS * exp(-h / HS) * airmass(mu)) * lit;\n}\n\n// ring optical depth by distance from Saturn's centre (km)\n// size of a pixel on the rings (km), so ringlet structure finer than a couple of pixels fades out instead of aliasing\nvar<private> rFoot: f32 = 0.0;\nfn rq(freq: f32) -> f32 { return sst(2.0, 4.0, 6.2832 * SATR / freq / max(rFoot, 1e-3)); }\nfn ringTau(r: f32) -> f32 {\n  let x = r / SATR;\n  var t = 0.0;\n  if (x > 1.11 && x < 1.236) { t = 0.02; }\n  else if (x >= 1.239 && x < 1.527) { t = 0.08 + 0.06 * sin(x * 900.0) * rq(900.0); }\n  else if (x >= 1.527 && x < 1.951) { t = 1.6 + 0.9 * sin(x * 260.0) * rq(260.0) * sin(x * 41.0); }\n  else if (x >= 1.951 && x < 2.025) { t = 0.08 + 0.05 * sin(x * 1200.0) * rq(1200.0); }\n  else if (x >= 2.025 && x < 2.27) { t = 0.55 + 0.15 * sin(x * 500.0) * rq(500.0); if (abs(x - 2.214) < 0.0045) { t = 0.02; } }\n  else if (abs(x - 2.326) < 0.0015) { t = 0.5; }\n  return max(t, 0.0);\n}\nfn ringCol(r: f32) -> vec3f {\n  let x = r / SATR;\n  if (x < 1.527) { return vec3f(0.6, 0.55, 0.5); }\n  if (x < 1.951) { return vec3f(0.86, 0.77, 0.62); }\n  return vec3f(0.78, 0.72, 0.62);\n}\n// Inside the rings: individual ice particles near the camera. ringLoc holds the camera's position in metres (x and\n// z within a 100 km tile, y = height above the ring plane), so the field keeps metre precision 1.2 million km from Titan.\nfn ringParticles(rd: vec3f, tau: f32, sun: vec3f) -> vec4f {\n  let o = vec3f(sv.ringLoc.x, sv.ringLoc.z, sv.ringLoc.y);\n  let HH = 14.0;\n  let G = 3.0;\n  var t0 = 0.0;\n  var t1 = 1500.0;\n  if (abs(rd.y) > 1e-6) {\n    let ta = (HH - o.y) / rd.y;\n    let tb = (-HH - o.y) / rd.y;\n    t0 = max(min(ta, tb), 0.0);\n    t1 = min(max(ta, tb), 1500.0);\n  } else if (abs(o.y) > HH) { return vec4f(0.0, 0.0, 0.0, -1.0); }\n  let dens = clamp(tau * 0.45, 0.0, 0.92);\n  if (t1 <= t0 || dens < 0.01) { return vec4f(0.0, 0.0, 0.0, -1.0); }\n  let p0 = o + rd * (t0 + 0.01);\n  var cell = floor(p0 / G);\n  let stp = sign(rd);\n  let inv = 1.0 / max(abs(rd), vec3f(1e-6));\n  var tMax = ((cell + max(stp, vec3f(0.0))) * G - o) / rd;\n  tMax = select(tMax, vec3f(1e9), abs(rd) < vec3f(1e-6));\n  let tDelta = G * inv;\n  var best = 1e9;\n  var bn = vec3f(0.0);\n  var bc = 0.0;\n  var by = 0.0;\n  for (var i = 0; i < 110; i++) {\n    let ci = vec3i(cell);\n    let wx = ((ci.x % 40000) + 40000) % 40000;\n    let wz = ((ci.z % 40000) + 40000) % 40000;\n    let h = hsh(wx + wz * 7919, ci.y + 50, 800);\n    if (h < dens) {\n      let c = (cell + 0.2 + 0.6 * vec3f(hsh(wx, wz + ci.y * 13, 801), hsh(wz, wx + ci.y * 7, 802), hsh(wx + ci.y, wz, 803))) * G;\n      let rad = G * (0.1 + 0.35 * pow(hsh(wz + ci.y, wx, 804), 3.0));\n      if (abs(c.y) < HH) {\n        let hit = sph(o, rd, c, rad);\n        if (hit.x > 0.0 && hit.x < best) {\n          best = hit.x;\n          // lumpy aggregates of ice rather than perfect spheres\n          let q = (o + rd * hit.x - c) / rad;\n          let bump = vec3f(n3(q * 2.2 + 30.0, 820), n3(q * 2.4 + 60.0, 821), n3(q * 2.0 + 90.0, 822)) - 0.5;\n          bn = normalize(normalize(q) + bump * 1.1);\n          bc = hsh(wx * 3, wz * 5, 805); by = c.y;\n        }\n      }\n    }\n    if (best < 1e8) { break; }\n    let tm = min(tMax.x, min(tMax.y, tMax.z));\n    if (tm > t1) { break; }\n    if (tMax.x <= tMax.y && tMax.x <= tMax.z) { cell.x += stp.x; tMax.x += tDelta.x; }\n    else if (tMax.y <= tMax.z) { cell.y += stp.y; tMax.y += tDelta.y; }\n    else { cell.z += stp.z; tMax.z += tDelta.z; }\n  }\n  if (best > 1e8) { return vec4f(0.0, 0.0, 0.0, -1.0); }\n  // sunlight reaching into the layer, Saturnshine from the planet's lit face, and a little light scattered between particles\n  let depth = select(HH + by, HH - by, sun.y > 0.0) / (2.0 * HH);\n  let shade = exp(-tau * depth / max(abs(sun.y), 0.08));\n  let sd = normalize(sv.satPos - sv.camPos);\n  let alb = vec3f(0.9, 0.86, 0.8) * (0.75 + 0.35 * bc);\n  let c = alb * (max(dot(bn, sun), 0.0) * shade * sv.sunCol + vec3f(1.0, 0.85, 0.6) * max(dot(bn, sd), 0.0) * 0.12 + vec3f(0.03));\n  return vec4f(c, best);\n}\nfn satHit(ro: vec3f, rd: vec3f) -> f32 {\n  let s = SATR / SATRP;\n  let oq = (ro - sv.satPos) * vec3f(1.0, s, 1.0);\n  let rq = rd * vec3f(1.0, s, 1.0);\n  let a = dot(rq, rq);\n  let tc = -dot(oq, rq) / a;\n  let c = oq + rq * tc;\n  let d2 = SATR * SATR - dot(c, c);\n  if (d2 < 0.0) { return -1.0; }\n  return tc - sqrt(d2 / a);\n}\nfn satShade(p: vec3f) -> vec3f {\n  let s = SATR / SATRP;\n  let q = (p - sv.satPos) * vec3f(1.0, s, 1.0);\n  let n = normalize(q * vec3f(1.0, s, 1.0));\n  let lat = asin(clamp(n.y, -1.0, 1.0));\n  let tw = fbm(vec3f(n.x * 3.0, lat * 40.0, n.z * 3.0), 350);\n  var c = mix(vec3f(0.93, 0.83, 0.62), vec3f(0.76, 0.58, 0.36), 0.5 + 0.5 * sin(lat * 22.0 + tw * 2.5));\n  c = mix(c, vec3f(0.97, 0.9, 0.72), sst(0.25, 0.0, abs(lat)) * 0.5);\n  // the hexagonal jet stream around the north pole\n  let phi = atan2(n.z, n.x);\n  let hx = cos(0.5236) / cos((phi - floor(phi / 1.0472) * 1.0472) - 0.5236);\n  let pr = (1.5708 - lat) / 0.26;\n  c = mix(c, vec3f(0.36, 0.45, 0.55), step(pr, hx) * step(0.0, lat));\n  // close up, the bands break into turbulent streaks sheared east-west by the zonal winds\n  let dcam = length(p - sv.camPos);\n  let near = sst(60000.0, 2500.0, dcam);\n  if (near > 0.0) {\n    let q = vec3f(n.x * 90.0, lat * 900.0, n.z * 90.0);\n    let tb = fbm(q + vec3f(fbm(q * 0.5 + 7.0, 361) * 3.0, 0.0, 0.0), 362);\n    let fine = fbm(q * 6.0, 363);\n    c = mix(c, c * (0.35 + 1.1 * tb + 0.3 * (fine - 0.5)) * mix(vec3f(0.95, 0.85, 0.7), vec3f(1.05, 0.97, 0.85), tb), near);\n  }\n  let ndl = dot(n, sv.sunDir);\n  var lit = max(ndl, 0.0);\n  // shadow of the rings on the globe\n  let pr0 = p - sv.satPos;\n  if (sv.sunDir.y * pr0.y < 0.0) {\n    let t = -pr0.y / sv.sunDir.y;\n    let h = pr0 + sv.sunDir * t;\n    lit *= exp(-ringTau(length(h.xz)) * 1.2);\n  }\n  return c * lit * sv.sunCol * mix(1.4, 0.85, near);\n}\n\n@fragment fn space(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  // same half-width checkerboard layout as the scene pass; the anti-aliasing pass fills in the other columns\n  let px = vec2f(floor(fc.x) * 2.0 + f32((i32(fc.y) + i32(u.frame)) & 1) + 0.5, fc.y);\n  let fj = px + u.jitter;\n  let uv = vec2f(fj.x * 2.0 - u.res.x, u.res.y - fj.y * 2.0) / u.res.y;\n  let ro = sv.camPos;\n  let rd = normalize(sv.camFwd + (uv.x * sv.camRight + uv.y * sv.camUp) * sv.fov);\n  let pix = sv.fov * 2.0 / u.res.y;\n  let sun = sv.sunDir;\n\n  // background: stars and the distant, tiny Sun (Saturn is 9.5 times farther from it than Earth)\n  var col = vec3f(0.0);\n  var starC = vec3f(0.0);\n  let sc = rd * 420.0;\n  let sid = floor(sc);\n  let sh = hsh(i32(sid.x) + i32(sid.z) * 7919, i32(sid.y), 360);\n  if (sh > 0.9965) { starC = mix(vec3f(0.7, 0.8, 1.0), vec3f(1.0, 0.85, 0.7), hsh(i32(sid.x), i32(sid.z), 361)) * (sh - 0.9965) * 900.0 * sst(0.45, 0.1, length(fract(sc) - 0.5)); }\n  let sa = acos(clamp(dot(rd, sun), -1.0, 1.0));\n  col += sv.sunCol * (sst(0.0012, 0.0004, sa) * 30.0 + exp(-sa * 60.0) * 0.25);\n  var tOpaque = 1e12;\n\n  // Saturn\n  let ts = satHit(ro, rd);\n  if (ts > 0.0) { tOpaque = ts; col = satShade(ro + rd * ts); }\n  // Saturn's upper atmosphere: a haze layer about 1,500 km deep over the clouds, pale gold, bluish at the top\n  {\n    let sc = SATR / SATRP;\n    let oq = (ro - sv.satPos) * vec3f(1.0, sc, 1.0);\n    let rq = rd * vec3f(1.0, sc, 1.0);\n    let aa = dot(rq, rq);\n    let RA = SATR + 1500.0;\n    let tc = -dot(oq, rq) / aa;\n    let cq = oq + rq * tc;\n    let d2 = RA * RA - dot(cq, cq);\n    if (d2 > 0.0) {\n      let hw = sqrt(d2 / aa);\n      let ta0 = max(tc - hw, 0.0);\n      var ta1 = tc + hw;\n      if (ts > 0.0) { ta1 = min(ta1, ts); }\n      if (ta1 > ta0) {\n        let L = (ta1 - ta0) * sqrt(aa);\n        let pm = normalize(oq + rq * (0.5 * (ta0 + ta1)));\n        let litA = max(dot(pm, sv.sunDir), 0.0) * 0.9 + 0.05;\n        let hz = 1.0 - exp(-L / 2600.0);\n        let hc = mix(vec3f(0.95, 0.82, 0.6), vec3f(0.55, 0.7, 1.0), sst(0.3, 1.0, 1.0 - min(L / 12000.0, 1.0)));\n        col = col * exp(-L / 14000.0) + hc * sv.sunCol * hz * litA * 0.22;\n      }\n    }\n  }\n\n  // moons: small lit spheres, drawn at least one pixel wide; Rhea and Hyperion glow\n  for (var i = 0; i < 7; i++) {\n    let m = sv.moonPos[i];\n    let mc = sv.moonCol[i];\n    let tm = sph(ro, rd, m.xyz, m.w);\n    let dm = length(m.xyz - ro);\n    let ang = acos(clamp(dot(rd, normalize(m.xyz - ro)), -1.0, 1.0));\n    if (mc.w > 0.5) { col += mc.rgb * (exp(-ang / 0.003) * 0.5 + exp(-ang / 0.02) * 0.05); }\n    // Hyperion is not round: 360 x 266 x 205 km\n    var tmh = tm;\n    let hsc = select(vec3f(1.0), vec3f(135.0 / 180.0, 135.0 / 103.0, 135.0 / 133.0), i == 5);\n    if (i == 5) {\n      // an irregular, sponge-like body: march an ellipsoid (180 x 133 x 103 km) with a lumpy, displaced surface\n      tmh = vec2f(-1.0);\n      let bnd = sph(ro, rd, m.xyz, 200.0);\n      if (bnd.y > 0.0) {\n        var t = max(bnd.x, 0.0);\n        for (var k = 0; k < 48; k++) {\n          let q = ro + rd * t - m.xyz;\n          let e = q / vec3f(180.0, 103.0, 133.0);\n          let dE = (length(e) - 1.0) * 103.0;\n          let dq = dE + (n3(q / 38.0 + 300.0, 770) - 0.5) * 34.0 + (n3(q / 15.0 + 500.0, 771) - 0.5) * 10.0;\n          if (dq < 0.02 * t / 1000.0 + 0.2) { tmh = vec2f(t); break; }\n          t += max(dq * 0.6, 0.3);\n          if (t > bnd.y) { break; }\n        }\n      }\n    }\n    if (i == 1 && dm < m.w * 40.0) { col += plumes(ro, rd, m, sun, tOpaque); }\n    if (tmh.x > 0.0 && tmh.x < tOpaque) {\n      tOpaque = tmh.x;\n      var n0 = normalize((ro + rd * tmh.x - m.xyz) * hsc * hsc);\n      if (i == 5) {\n        // the lumpy surface's own normal\n        let q = ro + rd * tmh.x - m.xyz;\n        let hf = vec3f(2.0, 0.0, 0.0);\n        let f = (length(q / vec3f(180.0, 103.0, 133.0)) - 1.0) * 103.0 + (n3(q / 38.0 + 300.0, 770) - 0.5) * 34.0;\n        let fx = (length((q + hf.xyy) / vec3f(180.0, 103.0, 133.0)) - 1.0) * 103.0 + (n3((q + hf.xyy) / 38.0 + 300.0, 770) - 0.5) * 34.0;\n        let fy = (length((q + hf.yxy) / vec3f(180.0, 103.0, 133.0)) - 1.0) * 103.0 + (n3((q + hf.yxy) / 38.0 + 300.0, 770) - 0.5) * 34.0;\n        let fz = (length((q + hf.yyx) / vec3f(180.0, 103.0, 133.0)) - 1.0) * 103.0 + (n3((q + hf.yyx) / 38.0 + 300.0, 770) - 0.5) * 34.0;\n        n0 = normalize(vec3f(fx - f, fy - f, fz - f));\n      }\n      // the direction each moon travels along its orbit (Saturn is at the centre of the orbit)\n      let rel = m.xyz - sv.satPos;\n      let vel = normalize(vec3f(rel.z, 0.0, -rel.x));\n      // the glowing moons are still ice and rock underneath: grey Rhea, tan Hyperion\n      let baseC = select(mc.rgb, select(vec3f(0.8, 0.79, 0.76), vec3f(0.62, 0.5, 0.4), i == 5), mc.w > 0.5);\n      let ms = moonSurf(i, n0, baseC, vel, tmh.x, pix * tmh.x / m.w);\n      let a = ms[0];\n      let n = ms[1];\n      col = a * (max(dot(n, sun), 0.0) * sv.sunCol + select(vec3f(0.0), mc.rgb * 0.35 * (0.4 + 0.6 * max(dot(n, n0), 0.0)), mc.w > 0.5));\n    } else if (ang < pix * 1.2 && dm < tOpaque) {\n      col += mc.rgb * (0.4 + 1.6 * mc.w) * sst(pix * 1.2, 0.0, ang);\n    }\n  }\n\n  // Titan's surface\n  let tt = sph(ro, rd, vec3f(0.0), TRK);\n  if (tt.x > 0.0 && tt.x < tOpaque) {\n    tOpaque = tt.x;\n    let p = ro + rd * tt.x;\n    let n = normalize(p);\n    var al = titanAlb(n);\n    var ns = n;\n    // close to the surface, draw the same terrain the ground renderer uses, with relief shading\n    let near = sst(400.0, 60.0, tt.x);\n    if (near > 0.0) {\n      var h0 = 0.0;\n      var h1 = 0.0;\n      var h2 = 0.0;\n      bBlur = clamp(tt.x / 900.0, 0.0, 0.12);\n      let a0 = nearSurf(n, &h0);\n      let e1 = normalize(cross(n, vec3f(0.0, 1.0, 0.0001)));\n      let e2 = cross(n, e1);\n      let ea = max(tt.x * pix * 1.5, 0.15) / TRK;\n      _ = nearSurf(normalize(n + e1 * ea), &h1);\n      _ = nearSurf(normalize(n + e2 * ea), &h2);\n      let slope = (e1 * (h1 - h0) + e2 * (h2 - h0)) / (ea * TRK);\n      ns = normalize(mix(n, normalize(n - slope), near));\n      al = vec4f(mix(al.rgb, a0.rgb * 1.25, near), mix(al.w, a0.w, near));\n    }\n    let ndl = dot(ns, sun);\n    let ts2 = sunTrans(p + n * 0.5);\n    var c = al.rgb * sv.sunCol * max(ndl, 0.0) * ts2 * 1.3 * sst(-0.05, 0.1, dot(n, sun) + 0.08);\n    c += al.rgb * vec3f(0.9, 0.55, 0.25) * 0.18 * sst(-0.2, 0.3, ndl) * sv.sunCol;\n    // sunglint on the methane seas\n    let rf = reflect(rd, n);\n    c += sv.sunCol * pow(max(dot(rf, sun), 0.0), 350.0) * 9.0 * sst(0.8, 0.95, al.w) * ts2;\n    // the city's lights on the night side\n    let ca = acos(clamp(dot(n, sv.homeDir), -1.0, 1.0)) * TRK;\n    c += vec3f(1.0, 0.7, 0.4) * sv.cityOn * (exp(-pow(ca / 5.0, 2.0)) * 3.0 + exp(-ca / 18.0) * 0.4) * sst(0.1, -0.1, ndl);\n    col = c;\n  }\n\n  // Titan's atmosphere: thick orange haze with strong forward scattering, and the detached layer near 500 km\n  let ta = sph(ro, rd, vec3f(0.0), TRK + ATM);\n  var aCol = vec3f(0.0);\n  var aT = 1.0;\n  var aT0 = 1e12;\n  if (ta.y > 0.0) {\n    let t0 = max(ta.x, 0.0);\n    let t1 = min(ta.y, tOpaque);\n    aT0 = t0;\n    if (t1 > t0) {\n      let N = 18;\n      let ds = (t1 - t0) / f32(N);\n      let cth = dot(rd, sun);\n      let ph = phaseHG(cth, 0.62) * 0.8 + phaseHG(cth, -0.2) * 0.2;\n      let phD = phaseHG(cth, 0.25);\n      let sig0 = sv.haze / HS;\n      for (var i = 0; i < N; i++) {\n        let p = ro + rd * (t0 + (f32(i) + 0.5) * ds);\n        let h = length(p) - TRK;\n        let sg = sig0 * exp(-h / HS) + 0.07 * exp(-max(h, 0.0) / 2.0);\n        let sd = sig0 * 0.035 * exp(-pow((h - 500.0) / 14.0, 2.0));\n        let ts3 = sunTrans(p);\n        aCol += aT * (sg * vec3f(1.0, 0.56, 0.2) * ph + sd * vec3f(0.3, 0.55, 1.0) * phD * 2.0) * ts3 * ds * 6.0;\n        aT *= exp(-(sg + sd) * ds);\n      }\n      aCol *= sv.sunCol;\n    }\n  }\n\n  // Saturn's rings: semi-transparent, lit or backlit, with Saturn's shadow across them\n  var rA = 0.0;\n  var rC = vec3f(0.0);\n  var tR = 1e13;\n  if (abs(rd.y) > 1e-7) {\n    let t = -ro.y / rd.y;\n    if (t > 0.0 && t < tOpaque) {\n      let h = ro + rd * t;\n      let r = length(h.xz - sv.satPos.xz);\n      rFoot = t * pix / max(abs(rd.y), 0.02);\n      let tau = ringTau(r);\n      if (tau > 0.0) {\n        rA = 1.0 - exp(-tau / max(abs(rd.y), 0.03));\n        tR = t;\n        let same = sign(sun.y) == sign(ro.y);\n        let dens = 1.0 - exp(-tau);\n        var b = select(dens * exp(-tau) * 2.2, 0.35 + 0.65 * dens, same) * max(abs(sun.y), 0.05) * 3.0;\n        let s2 = sph(h, sun, sv.satPos, SATR);\n        if (s2.x > 0.0) { b *= 0.03; }\n        // fine radial ringlets, visible from a few km up\n        let rl = 0.78 + 0.3 * n3(vec3f(r / 2.3, 0.5, 0.5), 810) * sst(4.0, 1.0, rFoot) + 0.12 * n3(vec3f(r / 0.4, 0.5, 0.5), 811) * sst(0.8, 0.2, rFoot) + 0.21 * (1.0 - sst(4.0, 1.0, rFoot));\n        rC = ringCol(r) * sv.sunCol * b * rl;\n      }\n    }\n  }\n  // seen almost edge-on (as from Titan), the rings shrink to a line thinner than a pixel: draw it anti-aliased\n  if (rA < 0.02) {\n    let tc = dot(sv.satPos - ro, rd);\n    if (tc > 0.0 && tc < tOpaque) {\n      let pc = ro + rd * tc;\n      let wy = abs(pc.y) / max(tc * pix, 1.0);\n      let r = length(pc.xz - sv.satPos.xz);\n      let tau = ringTau(r);\n      if (wy < 1.5 && tau > 0.0) {\n        let a = (1.0 - exp(-tau * 3.0)) * sst(1.5, 0.0, wy) * 0.8;\n        if (a > rA) { rA = a; tR = tc; rC = ringCol(r) * sv.sunCol * 0.9; }\n      }\n    }\n  }\n\n  // close to the ring plane, the nearest few hundred metres resolve into individual particles\n  if (sv.ringLoc.w > 0.5) {\n    let rc = length(ro.xz - sv.satPos.xz);\n    let tauC = ringTau(rc);\n    let rp = ringParticles(rd, tauC, sun);\n    if (rp.w > 0.0) {\n      col = mix(rp.rgb, rC, sst(300.0, 900.0, rp.w) * rA);\n      rA = 0.0;\n    } else if (abs(rd.y) > 1e-6 && tR < 1.5) {\n      rA *= 0.35;\n    }\n  }\n  // composite the two translucent layers back to front\n  // stars are washed out by the glow of the sky around the camera\n  if (tOpaque > 1e11) { col += starC * exp(-dot(aCol, vec3f(0.3, 0.5, 0.2)) * 12.0); }\n  if (tR > aT0) {\n    col = mix(col, rC, rA);\n    col = col * aT + aCol;\n  } else {\n    col = col * aT + aCol;\n    col = mix(col, rC, rA);\n  }\n  return vec4f(col * sv.exposure, sv.alpha);\n}\n","wgsl-post":"@group(0) @binding(2) var curTex: texture_2d<f32>;\n@group(0) @binding(3) var histTex: texture_2d<f32>;\n@group(0) @binding(4) var samp: sampler;\n@group(0) @binding(5) var srcTex: texture_2d<f32>;\n@group(0) @binding(6) var bloomTex: texture_2d<f32>;\n\nfn tmw(c: vec3f) -> vec3f { return c / (1.0 + luma(c)); }\nfn itmw(c: vec3f) -> vec3f { return c / max(1.0 - luma(c), 1e-3); }\n\nfn halfLoad(q: vec2i, hsz: vec2i) -> vec4f {\n  return textureLoad(curTex, clamp(q, vec2i(0), hsz - 1), 0);\n}\n\n@fragment fn taa(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let X = i32(fc.x);\n  let Y = i32(fc.y);\n  let hsz = vec2i(textureDimensions(curTex));\n  let par = (Y + i32(u.frame)) & 1;\n  let own = (X & 1) == par;\n  let hx = X >> 1;\n  var m1 = vec3f(0.0);\n  var m2 = vec3f(0.0);\n  for (var j = -1; j <= 1; j++) {\n    for (var i = -1; i <= 1; i++) {\n      let c = tmw(halfLoad(vec2i(hx + i, Y + j), hsz).rgb);\n      m1 += c;\n      m2 += c * c;\n    }\n  }\n  let mu = m1 / 9.0;\n  let sig = sqrt(max(m2 / 9.0 - mu * mu, vec3f(0.0)));\n  var cur: vec4f;\n  if (own) {\n    cur = halfLoad(vec2i(hx, Y), hsz);\n  } else {\n    let l = halfLoad(vec2i((X - 1) >> 1, Y), hsz);\n    let r = halfLoad(vec2i((X + 1) >> 1, Y), hsz);\n    let a = halfLoad(vec2i(hx, Y - 1), hsz);\n    let b = halfLoad(vec2i(hx, Y + 1), hsz);\n    cur = vec4f((l.rgb + r.rgb + a.rgb + b.rgb) * 0.25, min(min(l.a, r.a), min(a.a, b.a)));\n  }\n  let cc = tmw(cur.rgb);\n  var outc = cc;\n  if (u.histValid > 0.5) {\n    let fj = fc.xy + select(vec2f(0.0), u.jitter, own);\n    let uv = vec2f(fj.x * 2.0 - u.res.x, u.res.y - fj.y * 2.0) / u.res.y;\n    let rd = normalize(u.camFwd + (uv.x * u.camRight + uv.y * u.camUp) * u.fov);\n    let t = select(cur.a, 40000.0, cur.a >= 1199.0);\n    let v = u.camPos + rd * t - u.prevPos;\n    let z = dot(v, u.prevFwd);\n    if (z > 0.1) {\n      let pu = vec2f(dot(v, u.prevRight), dot(v, u.prevUp)) / (z * u.fov);\n      let ppx = vec2f((pu.x * u.res.y + u.res.x) * 0.5, (u.res.y - pu.y * u.res.y) * 0.5) - select(vec2f(0.0), u.jitter, own);\n      let huv = ppx / u.res;\n      if (all(huv > vec2f(0.0)) && all(huv < vec2f(1.0))) {\n        var hc = tmw(textureSampleLevel(histTex, samp, huv, 0.0).rgb);\n        hc = clamp(hc, mu - 1.3 * sig, mu + 1.3 * sig);\n        let vel = clamp(length(ppx - fc.xy) / 24.0, 0.0, 1.0);\n        let alpha = select(0.045 + 0.15 * vel, 0.085 + 0.22 * vel, own);\n        outc = mix(hc, cc, alpha);\n      }\n    }\n  }\n  return vec4f(itmw(outc), cur.a);\n}\n\n@fragment fn bloomDown(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let sz = vec2f(textureDimensions(srcTex));\n  let uv = fc.xy * 4.0 / sz;\n  let o = 1.0 / sz;\n  var c = textureSampleLevel(srcTex, samp, uv + vec2f(-1.0, -1.0) * o, 0.0).rgb;\n  c += textureSampleLevel(srcTex, samp, uv + vec2f(1.0, -1.0) * o, 0.0).rgb;\n  c += textureSampleLevel(srcTex, samp, uv + vec2f(-1.0, 1.0) * o, 0.0).rgb;\n  c += textureSampleLevel(srcTex, samp, uv + vec2f(1.0, 1.0) * o, 0.0).rgb;\n  c *= 0.25;\n  c *= smoothstep(1.3, 4.0, luma(c));\n  return vec4f(min(c, vec3f(10.0)), 1.0);\n}\n\nfn blur(fc: vec2f, dir: vec2f) -> vec4f {\n  let sz = vec2f(textureDimensions(srcTex));\n  let uv = fc / sz;\n  let o = dir / sz;\n  var c = textureSampleLevel(srcTex, samp, uv, 0.0).rgb * 0.227;\n  c += (textureSampleLevel(srcTex, samp, uv + o * 1.385, 0.0).rgb + textureSampleLevel(srcTex, samp, uv - o * 1.385, 0.0).rgb) * 0.316;\n  c += (textureSampleLevel(srcTex, samp, uv + o * 3.231, 0.0).rgb + textureSampleLevel(srcTex, samp, uv - o * 3.231, 0.0).rgb) * 0.07;\n  return vec4f(c, 1.0);\n}\n@fragment fn blurH(@builtin(position) fc: vec4f) -> @location(0) vec4f { return blur(fc.xy, vec2f(1.6, 0.0)); }\n@fragment fn blurV(@builtin(position) fc: vec4f) -> @location(0) vec4f { return blur(fc.xy, vec2f(0.0, 1.6)); }\n\nfn pnoise(p: vec2f, k: i32) -> f32 {\n  let i = vec2i(floor(p));\n  let f = fract(p);\n  let w = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hsh(i.x, i.y, k), hsh(i.x + 1, i.y, k), w.x), mix(hsh(i.x, i.y + 1, k), hsh(i.x + 1, i.y + 1, k), w.x), w.y);\n}\n\nfn aces(x: vec3f) -> vec3f {\n  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));\n}\n\n// One layer of falling snow, as flakes fixed in a moving 3D grid of cells of size s: the ray steps cell to cell\n// (to tMax, or the scene depth), and each cell holds at most one flake. The grid falls and drifts with the wind, so\n// flakes keep their place in the world as the camera moves, with true parallax, and nothing is tied to the view.\n// A flake is a disc of world radius r (no smaller than a pixel, with its light spread out) drawn along mv, the\n// camera's travel this frame; very near flakes are out of focus. Returns the light the layer lets through.\nfn snowLayer(ro: vec3f, rd: vec3f, dep: f32, s: f32, tMax: f32, r: f32, dens: f32, fall: f32, k: i32, mv: vec3f, pw: f32, n: i32) -> f32 {\n  let T = u.time;\n  let off = vec3f(u.p6 / 3.0, -fall * T, u.p7 / 3.0) + vec3f(f32(k) * 0.37 * s);\n  let o = ro - off;\n  let tEnd = min(tMax, dep);\n  // streaks stay inside a flake's own cell, or they would be cut off square\n  var m = mv;\n  let ml = length(m);\n  if (ml > 0.3 * s) { m *= 0.3 * s / ml; }\n  var cell = floor(o / s);\n  let st = sign(rd);\n  let ird = 1.0 / max(abs(rd), vec3f(1e-6));\n  var tn = ((cell + max(st, vec3f(0.0))) * s - o) * st * ird;\n  let td = s * ird;\n  var tr = 1.0;\n  var t = 0.0;\n  for (var i = 0; i < n; i++) {\n    if (t > tEnd) { break; }\n    let ci = vec3i(cell);\n    if (hsh(ci.x * 7 + ci.y * 131, ci.z, 160 + k) < dens) {\n      let h1 = hsh(ci.x, ci.y * 7 + ci.z, 161 + k);\n      let h2 = hsh(ci.y, ci.z * 7 + ci.x, 162 + k);\n      let h3 = hsh(ci.z, ci.x * 7 + ci.y, 163 + k);\n      // a flake near the middle of its cell, swaying and tumbling as it falls\n      var fc = (cell + vec3f(h1, h2, h3) * 0.4 + 0.3) * s;\n      fc += vec3f(sin(T * (0.7 + h2) + h1 * 6.3), 0.0, cos(T * (0.6 + h3) + h2 * 6.3)) * 0.1 * s;\n      // closest approach of the ray to the segment fc .. fc + m\n      let w0 = o - fc;\n      let bb = dot(rd, m);\n      let cc = max(dot(m, m), 1e-8);\n      let dd = dot(rd, w0);\n      let ee = dot(m, w0);\n      let den = cc - bb * bb;\n      var sc = select(clamp((ee - bb * dd) / den, 0.0, 1.0), 0.0, den < 1e-6);\n      if (cc < 1e-7) { sc = 0.0; }\n      let tc = max(dot(fc + m * sc - o, rd), 0.0);\n      let dist = length(o + rd * tc - (fc + m * sc));\n      if (tc > 0.05 && tc < tEnd) {\n        let rr = r * (0.6 + 0.8 * h1);\n        // out of focus close to the lens; at least half a pixel far away\n        let blur = rr * 1.6 / max(tc, 0.25);\n        let re = max(max(rr, pw * tc * 0.6), rr + blur * 0.12);\n        var a = (rr * rr) / (re * re) * (1.0 - smoothstep(re * 0.35, re, dist));\n        a /= 1.0 + length(m - rd * dot(m, rd)) / (2.0 * re);\n        a *= 0.9 * (1.0 - smoothstep(tMax * 0.6, tMax, tc));\n        tr *= 1.0 - clamp(a, 0.0, 0.95);\n      }\n    }\n    // step to the next cell\n    if (tn.x < tn.y && tn.x < tn.z) { t = tn.x; tn.x += td.x; cell.x += st.x; }\n    else if (tn.y < tn.z) { t = tn.y; tn.y += td.y; cell.y += st.y; }\n    else { t = tn.z; tn.z += td.z; cell.z += st.z; }\n  }\n  return tr;\n}\n\n// Heat shimmer: warm air rising off lamps, lit windows, stalls, vents and the Warmhouse bends the light above them.\n// The bloom texture says where the warm light is; a pixel is displaced by a rising noise in proportion to the warm\n// light just below it on the screen (heat rises), and only for things within a few hundred metres (by the depth).\nfn heatShift(uv0: vec2f) -> vec2f {\n  let below = textureSampleLevel(bloomTex, samp, uv0 + vec2f(0.0, 0.03), 0.0).rgb;\n  let warm = max(below.r - below.b * 0.8, 0.0);\n  let d0 = textureSampleLevel(srcTex, samp, uv0, 0.0).a;\n  let near = 1.0 - smoothstep(60.0, 450.0, d0);\n  let k = clamp(warm * 1.6, 0.0, 1.0) * near;\n  if (k < 0.02) { return vec2f(0.0); }\n  let q = uv0 * vec2f(u.outRes.x / u.outRes.y, 1.0) * vec2f(70.0, 34.0) + vec2f(0.0, u.time * 3.2);\n  let w = vec2f(pnoise(q, 131) - 0.5, pnoise(q * 1.3 + vec2f(7.1, 3.3), 132) - 0.5);\n  return w * k * 0.0045;\n}\n\n@fragment fn comp(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let uv = fc.xy / u.outRes + heatShift(fc.xy / u.outRes);\n  let ts = 1.0 / u.res;\n  var c = textureSampleLevel(srcTex, samp, uv, 0.0).rgb;\n  let n0 = textureSampleLevel(srcTex, samp, uv + vec2f(ts.x, 0.0), 0.0).rgb;\n  let n1 = textureSampleLevel(srcTex, samp, uv - vec2f(ts.x, 0.0), 0.0).rgb;\n  let n2 = textureSampleLevel(srcTex, samp, uv + vec2f(0.0, ts.y), 0.0).rgb;\n  let n3 = textureSampleLevel(srcTex, samp, uv - vec2f(0.0, ts.y), 0.0).rgb;\n  let lo = min(min(min(n0, n1), min(n2, n3)), c);\n  let hi = max(max(max(n0, n1), max(n2, n3)), c);\n  // focus: whatever the lens is on stays crisp (and is sharpened harder); nearer and further things soften with\n  // their distance from it. u.reg2.z is the focus distance the page asks for (the story's scene), 0 for the\n  // centre of the view; u.reg2.w switches the effect on.\n  let dep = min(textureSampleLevel(srcTex, samp, uv, 0.0).a, 1200.0);\n  var coc = 0.0;\n  if (u.reg2.w > 0.01) {\n    var fd = u.reg2.z;\n    if (fd <= 0.0) {\n      let cd = vec4f(textureSampleLevel(srcTex, samp, vec2f(0.5, 0.5), 0.0).a, textureSampleLevel(srcTex, samp, vec2f(0.46, 0.5), 0.0).a,\n        textureSampleLevel(srcTex, samp, vec2f(0.54, 0.5), 0.0).a, textureSampleLevel(srcTex, samp, vec2f(0.5, 0.55), 0.0).a);\n      fd = clamp(min(min(cd.x, cd.y), min(cd.z, cd.w)), 3.0, 900.0);\n    }\n    coc = clamp(abs(1.0 / max(dep, 0.3) - 1.0 / fd) * fd * 0.75 - 0.12, 0.0, 1.0) * u.reg2.w;\n  }\n  c = clamp(c + (c - (n0 + n1 + n2 + n3) * 0.25) * (0.3 + 0.5 * (1.0 - coc)), lo, hi);\n  if (coc > 0.02) {\n    let rad = coc * 3.2 * (u.outRes.y / 720.0) / u.outRes;\n    var acc = c;\n    var wsum = 1.0;\n    for (var k = 0; k < 8; k++) {\n      let a = f32(k) * 2.3998 + 0.5;\n      let rr = sqrt((f32(k) + 0.5) / 8.0);\n      let tuv = uv + vec2f(cos(a), sin(a)) * rr * rad;\n      let tap = textureSampleLevel(srcTex, samp, tuv, 0.0);\n      // a sharp foreground must not bleed over a soft background\n      let w = select(1.0, 0.15, tap.a < dep * 0.7);\n      acc += tap.rgb * w;\n      wsum += w;\n    }\n    c = mix(c, acc / wsum, smoothstep(0.0, 0.6, coc));\n  }\n  // warm halation around lights\n  c += textureSampleLevel(bloomTex, samp, uv, 0.0).rgb * vec3f(0.36, 0.3, 0.24);\n  // by day, depth planes: near things keep their local colour and contrast, far ones sink into the haze (the fog does\n  // the far part; this lifts the near part, the day grade used to flatten both into one honey-brown range)\n  // (not in a venue's room: it has its own light)\n  let dayK = clamp(1.0 - (u.windows - 0.35) / 0.6, 0.0, 1.0) * (1.0 - u.reg.z);\n  let nearK = (1.0 - smoothstep(40.0, 700.0, dep)) * dayK;\n  let farK = smoothstep(400.0, 1100.0, dep) * step(dep, 1190.0) * dayK;\n  let lc = luma(c);\n  c = max(mix(vec3f(lc), c, 1.0 + 0.55 * nearK - 0.35 * farK), vec3f(0.0));\n  c = max(c * (1.0 + 0.3 * nearK) - vec3f(lc * 0.24 * nearK), vec3f(0.0));\n  c = aces(c * 1.05);\n  c = pow(c, vec3f(1.0 / 2.2));\n  c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);\n  c = mix(vec3f(luma(c)), c, 1.2);\n  // 1970s paperback cover grading: faded blacks, violet-teal shadows, peach highlights\n  let lum = luma(c);\n  c = mix(c, c * vec3f(0.82, 0.95, 1.08) + vec3f(0.015, 0.03, 0.045), 1.0 - smoothstep(0.0, 0.45, lum));\n  c = mix(c, c * vec3f(1.08, 0.98, 0.86), smoothstep(0.45, 1.0, lum));\n  c = c * 0.93 + vec3f(0.035, 0.03, 0.045);\n  // methane snowfall: flakes in the world (see snowLayer), drawn after anti-aliasing\n  if (u.p8 > 0.0) {\n    let sv = vec2f((2.0 * fc.x - u.outRes.x) / u.outRes.y, (u.outRes.y - 2.0 * fc.y) / u.outRes.y);\n    let rdr = normalize(u.camFwd + (sv.x * u.camRight + sv.y * u.camUp) * u.fov);\n    // camera travel this frame: each flake is drawn along it, so fast flight streaks the near snow\n    var mv = select(vec3f(0.0), u.camPos - u.prevPos, u.histValid > 0.5);\n    if (length(mv) > 20.0) { mv = vec3f(0.0); }\n    let pw = 2.0 * u.fov / u.outRes.y;\n    let dens = clamp(u.p8, 0.0, 1.0);\n    // four nested grids: flakes by the lens (0.6 m cells, to 4 m), near (1.3 m, to 12 m), middle (5 m, to 50 m) and\n    // far specks (16 m, to 200 m); a ray crosses about 1.7 cells per cell size it travels, which sets each loop\n    var tr = snowLayer(u.camPos, rdr, dep, 0.6, 4.0, 0.025, 0.5 * dens, 0.9, 3, mv, pw, 12);\n    tr *= snowLayer(u.camPos, rdr, dep, 1.3, 12.0, 0.045, 0.8 * dens, 1.0, 0, mv, pw, 16);\n    tr *= snowLayer(u.camPos, rdr, dep, 5.0, 50.0, 0.12, 0.9 * dens, 1.25, 1, mv, pw, 17);\n    tr *= snowLayer(u.camPos, rdr, dep, 16.0, 200.0, 0.35, 0.9 * dens, 1.5, 2, mv, pw, 21);\n    let lit = mix(vec3f(0.55, 0.52, 0.5), vec3f(0.97, 0.92, 0.84), clamp(luma(u.skyHor) * 2.2, 0.35, 1.0));\n    c = mix(c, lit, 1.0 - tr);\n  }\n  let q = uv;\n  c *= 0.74 + 0.26 * pow(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.2);\n  // fixed paper grain, then per-frame dither\n  let pg = pnoise(fc.xy * 0.9, 120) * 0.6 + pnoise(fc.xy * 0.23, 121) * 0.4;\n  c *= 0.975 + 0.05 * pg;\n  c += (hsh(i32(fc.x), i32(fc.y), i32(u.frame)) - 0.5) / 255.0;\n  return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), 1.0);\n}\n","wgsl-phys":"// ---------- Titan physics: loose things near the camera ----------\n// A few thousand small things (grit, litter, snow clumps, ice chips) with real state: position and velocity, stepped\n// every frame under Titan's gravity and air, touching the city through a distance function. See the drift-city skill,\n// \"Physics\". Particle i is three vec4s: (position, radius), (velocity, kind), (age, seed, rest time, 0).\n@group(0) @binding(1) var cellTex: texture_2d<f32>;\n@group(0) @binding(23) var<storage, read_write> parts: array<vec4f>;\n@group(0) @binding(24) var<uniform> ph: PhysU;\n// the same buffer, read-only, for drawing (a vertex shader may not bind read-write storage)\n@group(0) @binding(25) var<storage, read> partsR: array<vec4f>;\nstruct PhysU { drone: vec4f, wind: vec4f, anchor: vec4f, step: vec4f, body: vec4f, bodyV: vec4f, feet: array<vec4f, 8> };\n// drone: position, downdraft strength 0..1; wind: air velocity (x, y, z), gust; anchor: centre of the live area\n// (x, z), its radius, snow cover; step: dt, substeps, particle count, snowfall; body: the drone's own body as a\n// sphere (centre, radius; radius 0 when there is none), bodyV its velocity; feet: the walkers' last footfalls near\n// the camera (x, z, seconds since, strength)\n\nconst NC: i32 = 96;\nconst CS: f32 = 26.0;\nconst G: f32 = 1.352;         // Titan surface gravity, m/s^2\n// Drag as a = -K |v - wind| (v - wind), with K = rho Cd A / (2 m) and rho = 5.3 kg/m^3 (4.4 times Earth's air).\n// Terminal speed is sqrt(G / K): grit 2.9 m/s, snow clumps 0.9, litter 0.35, ice chips 1.9.\nconst K_DRAG = array<f32, 4>(0.16, 1.7, 11.0, 0.38);\nconst RAD = array<f32, 4>(0.035, 0.07, 0.09, 0.05);\n// on methane ice: friction and bounce, by kind\nconst MU = array<f32, 4>(0.25, 0.35, 0.5, 0.05);\nconst BOUNCE = array<f32, 4>(0.25, 0.05, 0.02, 0.3);\n\nstruct PCell { typ: i32, h: f32, w: vec2f, off: vec2f };\n// the cell table, read as scene.wgsl reads it (cellHead / cellFull): keep in step with it\nfn pcell(c: vec2i) -> PCell {\n  var o: PCell;\n  let s = vec2i(((c.x % NC) + NC) % NC, ((c.y % NC) + NC) % NC);\n  let t0 = textureLoad(cellTex, vec2i(s.x * 3, s.y), 0);\n  if (i32(round(t0.x)) != c.x || i32(round(t0.y)) != c.y) { o.typ = 7; return o; }\n  o.typ = i32(round(t0.z)) & 15;\n  let t1 = textureLoad(cellTex, vec2i(s.x * 3 + 1, s.y), 0);\n  o.h = t1.x;\n  o.w = t1.zw;\n  o.off = textureLoad(cellTex, vec2i(s.x * 3 + 2, s.y), 0).xy;\n  return o;\n}\nfn isCityCell(t: i32) -> bool { return t <= 3 || t == 8 || t == 9 || t == 10 || t == 11 || t == 13; }\n// the world as the particles feel it: the city floor, and each building as the box of its footprint and height\n// Return the signed distance and its derivative from the same cell lookup.\n// Outside the box the gradient points away from its closest point. Inside,\n// choose the nearest face with deterministic ties at edges and the centre.\nfn contactField(p: vec3f) -> vec4f {\n  let floorHit = vec4f(0., 1., 0., p.y);\n  let c = vec2i(floor(p.xz / CS));\n  let ce = pcell(c);\n  if (!isCityCell(ce.typ) || ce.h <= .5) { return floorHit; }\n  let cen = (vec2f(c)+.5)*CS+ce.off;\n  let v = p - vec3f(cen.x,ce.h*.5,cen.y);\n  let q = abs(v) - vec3f(ce.w.x, ce.h*.5, ce.w.y);\n  let side = max(q.x,max(q.y,q.z));\n  let offset = max(q,vec3f(0.));\n  let radius = length(offset);\n  let d = radius + min(side,0.);\n  if (p.y <= d) { return floorHit; }\n  let dir = select(vec3f(-1.),vec3f(1.),v >= vec3f(0.));\n  if (radius > .000001) { return vec4f(dir*offset/radius,d); }\n  if (q.y >= side) { return vec4f(0.,dir.y,0.,d); }\n  if (q.x >= side) { return vec4f(dir.x,0.,0.,d); }\n  return vec4f(0.,0.,dir.z,d);\n}\nfn rnd(i: u32, k: u32) -> f32 { return hsh(i32(i), i32(k), 777); }\n\n// a new particle somewhere in the live area: on the city floor, or up in the air when snow is falling\nfn spawn(i: u32, gen: f32) {\n  let seed = rnd(i, u32(gen * 97.0) & 4095u);\n  let a = seed * 6.2831853;\n  let r = ph.anchor.z * sqrt(rnd(i, 3u + u32(gen * 13.0) % 97u));\n  var p = vec3f(ph.anchor.x + cos(a) * r, 0.0, ph.anchor.y + sin(a) * r);\n  // kinds: 0 grit, 1 snow clump, 2 litter, 3 ice chip. Snow clumps fall from the sky while it snows, lie about while\n  // snow covers the ground, and are grit otherwise; everything else starts at rest on the floor\n  let rk = rnd(i, 5u);\n  var kind = select(select(select(1, 3, rk < 0.75), 2, rk < 0.55), 0, rk < 0.35);\n  if (kind == 1 && ph.step.w > 0.2) { p.y = 6.0 + 20.0 * rnd(i, 7u); }\n  else if (kind == 1 && ph.anchor.w < 0.2) { kind = 0; }\n  let c = pcell(vec2i(floor(p.xz / CS)));\n  var rad = RAD[kind];\n  if (!isCityCell(c.typ) || contactField(p + vec3f(0.0, 0.3, 0.0)).w < 0.0) { rad = 0.0; }\n  parts[i * 3u] = vec4f(p + vec3f(0.0, rad, 0.0), rad);\n  parts[i * 3u + 1u] = vec4f(0.0, 0.0, 0.0, f32(kind));\n  parts[i * 3u + 2u] = vec4f(0.0, seed, 0.0, gen);\n}\n\n@compute @workgroup_size(64) fn physStep(@builtin(global_invocation_id) gid: vec3u) {\n  let i = gid.x;\n  if (i >= u32(ph.step.z)) { return; }\n  var P = parts[i * 3u];\n  var V = parts[i * 3u + 1u];\n  var A = parts[i * 3u + 2u];\n  // far from the camera (or never started): start again near it\n  if ((P.w <= 0.0 && A.x > 3.0) || length(P.xz - ph.anchor.xy) > ph.anchor.z * 1.35 || A.w == 0.0) {\n    spawn(i, A.w + 1.0 + floor(u.time));\n    return;\n  }\n  if (P.w <= 0.0) { A.x += ph.step.x; parts[i * 3u + 2u] = A; return; }\n  let kind = i32(V.w);\n  let n = max(ph.step.y, 1.0);\n  let dt = ph.step.x / n;\n  var p = P.xyz;\n  var v = V.xyz;\n  for (var s = 0; s < 4; s++) {\n    if (f32(s) >= n) { break; }\n    // the air: the wind (stronger with height), a little turbulence, and the drone's downdraft\n    var air = ph.wind.xyz * (0.35 + 0.65 * smoothstep(0.0, 6.0, p.y));\n    let tq = p * 0.4 + vec3f(u.time * 0.3);\n    air += vec3f(sin(tq.y * 1.7 + tq.z), sin(tq.x * 1.3 + tq.z * 0.7) * 0.4, cos(tq.x * 1.1 + tq.y)) * 0.35 * ph.wind.w;\n    let dd = p - ph.drone.xyz;\n    let rh = length(dd.xz);\n    if (dd.y < 0.5 && dd.y > -14.0 && rh < 7.0) {\n      // straight down under the rotors, turning outward along the ground\n      let fall = (1.0 - rh / 7.0) * smoothstep(-14.0, -1.0, dd.y);\n      air += (vec3f(0.0, -7.0, 0.0) * fall + vec3f(dd.x, 0.0, dd.z) / max(rh, 0.3) * 5.0 * smoothstep(3.0, 0.0, p.y) * (1.0 - rh / 7.0)) * ph.drone.w;\n      // where the outflow meets still air at the rim it rolls up: light things are lifted and tumble there\n      air.y += 4.0 * smoothstep(3.5, 5.5, rh) * smoothstep(7.0, 5.8, rh) * smoothstep(2.5, 0.0, p.y) * ph.drone.w;\n    }\n    let rel = v - air;\n    var acc = vec3f(0.0, -G, 0.0) - K_DRAG[kind] * length(rel) * rel;\n    // a foot coming down near a loose thing on the floor flicks it up and away (for a tenth of a second)\n    if (p.y < 0.35) {\n      for (var f = 0; f < 8; f++) {\n        let F = ph.feet[f];\n        if (F.w <= 0.0 || F.z > 0.12) { continue; }\n        let fd = p.xz - F.xy;\n        let fr = length(fd);\n        if (fr < 0.55) { acc += (vec3f(fd.x, 0.0, fd.y) / max(fr, 0.05) * 7.0 + vec3f(0.0, 9.0, 0.0)) * (1.0 - fr / 0.55) * F.w; }\n      }\n    }\n    // litter flutters: its drag turns part of the fall sideways, and flips with its tumble\n    if (kind == 2) { acc += vec3f(sin(u.time * 3.1 + A.y * 40.0), 0.0, cos(u.time * 2.3 + A.y * 30.0)) * 0.9 * min(length(rel), 1.0); }\n    v += acc * dt;\n    p += v * dt;\n    // touching the world: out along the normal, the inward speed turned round (a little) and the sliding speed\n    // reduced by friction in proportion to how hard it hit\n    // the drone's body: a thing it runs into is pushed out of it and carried along at its speed\n    if (ph.body.w > 0.0) {\n      let bq = p - ph.body.xyz;\n      let bl = length(bq);\n      if (bl < ph.body.w + P.w) {\n        let bn = bq / max(bl, 1e-4);\n        p = ph.body.xyz + bn * (ph.body.w + P.w);\n        let vr = v - ph.bodyV.xyz;\n        let vn = dot(vr, bn);\n        if (vn < 0.0) { v = ph.bodyV.xyz + vr - bn * vn * 1.4; }\n      }\n    }\n    let contact = contactField(p);\n    let d = contact.w - P.w;\n    if (d < 0.0) {\n      let nn = contact.xyz;\n      p -= nn * d;\n      let vn = dot(v, nn);\n      if (vn < 0.0) {\n        var vt = v - nn * vn;\n        let vtl = length(vt);\n        let slow = MU[kind] * (-vn) + MU[kind] * G * dt;\n        vt *= max(vtl - slow, 0.0) / max(vtl, 1e-5);\n        v = vt - nn * vn * BOUNCE[kind];\n      }\n    }\n  }\n  // settled: count the time at rest (a resting grain is drawn, but not re-stepped at full cost forever)\n  A.z = select(0.0, A.z + ph.step.x, length(v) < 0.02);\n  A.x += ph.step.x;\n  parts[i * 3u] = vec4f(p, P.w);\n  parts[i * 3u + 1u] = vec4f(v, V.w);\n  parts[i * 3u + 2u] = A;\n}\n\n// ---------- drawing them ----------\n// One small camera-facing disc per particle, drawn over the finished frame, hidden behind the scene by its depth.\n@group(0) @binding(5) var depthTex: texture_2d<f32>;\nstruct PVOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) col: vec3f, @location(2) dist: f32 };\n@vertex fn physVs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PVOut {\n  var o: PVOut;\n  o.pos = vec4f(2.0, 2.0, 2.0, 1.0);\n  let P = partsR[ii * 3u];\n  let kind = i32(partsR[ii * 3u + 1u].w);\n  if (P.w <= 0.0) { return o; }\n  let v = P.xyz - u.camPos;\n  let z = dot(v, u.camFwd);\n  if (z < 0.3) { return o; }\n  var corner = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));\n  let cq = corner[vi];\n  // at least a pixel and a half across\n  let aspect = u.outRes.x / u.outRes.y;\n  let px = 2.0 / u.outRes.y;\n  let r = max(P.w / (z * u.fov), 1.5 * px);\n  let sx = dot(v, u.camRight) / (z * u.fov * aspect);\n  let sy = dot(v, u.camUp) / (z * u.fov);\n  o.pos = vec4f(sx + cq.x * r / aspect, sy + cq.y * r, 0.5, 1.0);\n  o.uv = cq;\n  o.dist = length(v);\n  var c = vec3f(0.36, 0.33, 0.3);\n  if (kind == 1) { c = vec3f(0.9, 0.88, 0.85); }\n  if (kind == 2) { c = mix(vec3f(0.85, 0.8, 0.6), vec3f(0.9, 0.5, 0.35), hsh(i32(ii), 1, 778)); }\n  if (kind == 3) { c = vec3f(0.7, 0.8, 0.85); }\n  o.col = c * (u.sunCol * 0.35 + u.skyTop * 0.6 + u.skyHor * 0.3);\n  return o;\n}\n@fragment fn physFs(i: PVOut) -> @location(0) vec4f {\n  let r = length(i.uv);\n  if (r > 1.0) { discard; }\n  let dep = textureLoad(depthTex, vec2i(i.pos.xy * vec2f(textureDimensions(depthTex)) / u.outRes), 0).a;\n  if (i.dist > dep + 0.1) { discard; }\n  // fog as the scene's (a plain exponential), then the same soft tone curve as the composite, roughly\n  let fogK = exp(-i.dist * u.fogDen);\n  var c = mix(u.fogCol, i.col, fogK);\n  c = 1.0 - exp(-c * 1.4);\n  return vec4f(c, (1.0 - smoothstep(0.7, 1.0, r)) * fogK);\n}\n","wgsl-compact":"// Compact shades the streamed city with one field evaluation site. The\n// normal probes share the march loop to avoid inlining a city per tap.\nfn compactField(q:vec3f,a:Cell) -> vec2f {\n  let p = q-vec3f(a.off.x,0,a.off.y);\n  var r = vec2f(1e5,-1.);\n  switch a.typ {\n    case 0: {\n      if ((a.fl & 16)!=0) {r=marketSDF(q);}\n      else if ((a.fl & 8)!=0) {r=wheelSDF(q,a.seed);}\n    }\n    case 1: { r=modern(p,a); }\n    case 2: { r=historic(p,a); }\n    case 3: {\n      let axis=rot2(p.xz,p.y*(a.v-.5)*.02);\n      let crystal=sdCrystal(vec3f(axis.x,p.y,axis.y),3.4+2.*a.s,a.h);\n      let base=(length(p/vec3f(7.5,4.,7.5))-1.)*4.;\n      r=vec2f(smin(crystal*.85,base,3.),3.);\n    }\n    case 4: { r=ruin(p,a); }\n    case 8: { r=organic(p,a); }\n    case 9: { r=industrialSDF(q,a); }\n    case 10: { r=spaceportSDF(q,a); }\n    case 11: {\n      if ((a.fl&3)==1) {r=pagodaSDF(q);}\n      else {r=towerSDF(q);}\n    }\n    case 13: {r=pyramidSDF(q,a.h);}\n    default: {}\n  }\n  // The fallback scene strips these set pieces if pipeline creation fails.\n  if((a.typ==9 || a.typ==10) && r.y==0.){\n    let tank=sdCyl(vec3f(abs(q.x)-3.6,q.y,q.z),2.9,0.,max(3.,a.h));\n    r=vec2f(min(tank,sdBox(q,vec3f(8.,1.4,7.))),36.);\n  }\n  // Approach the street strips conservatively. Only evaluate the hanging\n  // lanterns and their wires when they can win against the main building.\n  if((a.egg>>6)!=0){\n    let strip=max(abs(q.y-6.1)-1.3,9.35-max(abs(q.x),abs(q.z)));\n    if(strip<r.x){\n      if(strip>.24){r.x=strip;}\n      else{r=pU(r,lanternSDF(q.xz,q.y,a.egg>>6));}\n    }\n  }\n  return r;\n}\n\n// The initial slab encloses a whole block. Rule out intervals that only\n// pass through the street, the gap between stall rows, or the space above\n// a setback. Keep the original sample positions on every surviving ray.\nfn compactCandidate(a:Cell,first:vec3f,last:vec3f)->bool{\n  if(a.typ!=0 && a.typ!=1){return true;}\n  let low=min(first,last);\n  let high=max(first,last);\n  // Lanterns can extend beyond a footprint. The strip guard in\n  // compactField only samples them within 4.56..7.64 metres.\n  if((a.egg>>6)!=0 && high.y>=4.55 && low.y<=7.65){return true;}\n  if(a.typ==0){\n    if((a.fl&8)!=0){return true;}\n    if((a.fl&16)==0){return false;}\n    // marketSDF puts rows at +/-3.6 and lamps at +/-2.65. Include the\n    // entire overhanging awning, sloped roof and maximum .14 hit tolerance.\n    return low.y<2.85 && low.x<7.9 && high.x> -7.9 &&\n      ((low.z<4.8 && high.z>2.3) || (high.z> -4.8 && low.z< -2.3));\n  }\n  if(a.v>=.72){return true;}\n  var halfSpan=a.w+.61; // .45 floor slabs, .14 hit tolerance and rounding\n  if(a.v<.4){\n    // modern() offsets the three tiers by .2. The narrowest tier\n    // also contains the entire .35 radius antenna.\n    var scale=select(1.,.74,low.y>.6*a.h+.36);\n    if(low.y>a.h+.36){scale=.5;}\n    halfSpan=max(a.w*scale+.36,vec2f(.5));\n  }\n  return all(low.xz<=a.off+halfSpan) && all(high.xz>=a.off-halfSpan);\n}\n\nstruct CompactHit {t:f32,mat:i32,n:vec3f}\nfn compactWalk(localEye:vec3f,rd:vec3f,a:Cell,start:f32,end:f32)->CompactHit{\n  var t=start;\n  var phase=0u;\n  var grad=vec3f(0.);\n  var material=-1;\n  var hitD=0.;\n  let eps=clamp(.0014*t,.011,.14);\n  let dx=eps*.6;\n  for(var j=0u;j<32u;j++){\n    var p=localEye+rd*t;\n    if(phase==1u){p.x+=dx;}\n    if(phase==2u){p.y+=dx;}\n    if(phase==3u){p.z+=dx;}\n    let f=compactField(p,a);\n    if(phase==0u){\n      if(abs(f.x)>eps){\n        t+=abs(f.x)*.94;\n        if(t>end){break;}\n        continue;\n      }\n      material=i32(f.y);\n      hitD=f.x;\n    }else{\n      if(phase==1u){grad.x=f.x-hitD;}\n      if(phase==2u){grad.y=f.x-hitD;}\n      if(phase==3u){\n        grad.z=f.x-hitD;\n        return CompactHit(t,material,normalize(grad+vec3f(1.e-8)));\n      }\n    }\n    phase++;\n  }\n  return CompactHit(1.e9,-1,vec3f(0.));\n}\n\n// Level four stores the larger of the water and terrain heights over\n// each 16 x 16 block tile. For an eye-to-hit segment spanning at most\n// two tiles per axis, these corners cover its entire horizontal extent.\n// Its lowest point is at one of the two endpoints. Any uncertainty falls\n// back to the regular hierarchical walk, including rays below the surface.\nfn aboveSurface(ro:vec3f,p:vec3f)->bool{\n  let a=vec2i(floor(ro.xz/(16.*CS)));\n  let b=vec2i(floor(p.xz/(16.*CS)));\n  if(any(abs(a-b)>vec2i(1))){return false;}\n  var top=ffLoad(a,4).x;\n  if(any(a!=b)){\n    top=max(top,ffLoad(b,4).x);\n    if(all(a!=b)){\n      top=max(top,max(ffLoad(vec2i(a.x,b.y),4).x,ffLoad(vec2i(b.x,a.y),4).x));\n    }\n  }\n  return min(ro.y,p.y)>top+.02;\n}\n\n// Shared sky, height pyramid, weather, fog and temporal resolve. The near\n// walk replaces only the city proxies of cells that have streamed in.\n@fragment fn compactCity(@builtin(position) fc: vec4f) -> @location(0) vec4f {\n  let rd=primaryDir(primaryPx(fc));\n  let ro=u.camPos;\n  compactRange=select(0.,206.,u.reg.w>.5 && ro.y<800.);\n  var far=FarHit(FARMAX,0,vec2i(0),0);\n  var loaded=true;\n  var t=far.t;\n  var kind=far.kind;\n  var c=far.c;\n  var n=vec3f(0.,1.,0.);\n  var height=0.;\n  var mat=0;\n  var cell:Cell;\n  if(compactRange>0.){\n    // No compact proxy reaches below -.1. End the street walk there\n    // even when the ground or skyline query has been deferred.\n    var limit=compactRange;\n    if(rd.y<0.){limit=min(limit,(-.1-ro.y)/rd.y);}\n    let inv=1./vec3f(safeDir(rd.x),safeDir(rd.y),safeDir(rd.z));\n    let delta=abs(inv.xz)*CS;\n    var grid=vec2i(floor(ro.xz/CS));\n    // A submerged eye can meet the terrain at t=0. A nonflat tile\n    // (max with buildings minus min surface) forces traceFar down to\n    // the actual patch on every parent level. Let that query own the\n    // pixel instead of marching streets behind the surface.\n    if(ro.y<0.){\n      let tile=ffLoad(grid,0);\n      if(tile.z-tile.y>.02 && ro.y+.02<surfH(terrAt(ro.xz))){limit=0.;}\n    }\n    let stepC=select(vec2i(-1),vec2i(1),rd.xz>=vec2f(0.));\n    var edge=((vec2f(grid)+step(vec2f(0.),rd.xz))*CS-ro.xz)*inv.xz;\n    for(var i=0;i<14 && limit>0.;i++){\n      let a=cellFull(grid);\n      loaded=loaded && a.typ!=7;\n      let boundary=min(edge.x,edge.y);\n      let strings=(a.egg>>6)!=0;\n      if(a.typ!=7 && a.top>.01 && (a.typ!=0 || (a.fl&24)!=0 || strings)){\n        let center=(vec2f(grid)+.5)*CS;\n        let origin=ro-vec3f(center.x,0,center.y);\n        var halfBox=vec2f(FOOT+.2);\n        if(a.typ==0 && (a.fl&16)!=0){halfBox=vec2f(7.75,4.7);}\n        if(a.typ==10){halfBox=vec2f(10.4);}\n        if(strings){halfBox=vec2f(HALF);}\n        let low=(vec3f(-halfBox.x,-.1,-halfBox.y)-origin)*inv;\n        let high=(vec3f(halfBox.x,a.top+.1,halfBox.y)-origin)*inv;\n        let enter=min(low,high);\n        let exit=max(low,high);\n        let start=max(.04,max(max(enter.x,enter.y),enter.z));\n        let end=min(t,min(min(exit.x,exit.y),exit.z));\n        if(start<end && compactCandidate(a,origin+rd*start,origin+rd*end)){\n          let hit=compactWalk(origin,rd,a,start,end);\n          if(hit.mat>=0){\n            t=hit.t;n=hit.n;mat=hit.mat;c=grid;kind=6;height=a.h;cell=a;\n            break;\n          }\n        }\n      }\n      if(boundary>=min(limit,t)){break;}\n      if(edge.x<edge.y){grid.x+=stepC.x;edge.x+=delta.x;}\n      else{grid.y+=stepC.y;edge.y+=delta.y;}\n    }\n  }\n  // A nearer opaque hit hides the distant skyline. An unloaded cell can\n  // still own a coarse building in front of it, so keep the full query\n  // in that case. The .01 margin matches the far walk's boundary bias.\n  if(mat==0 || t>=compactRange-.01 || !loaded || !aboveSurface(ro,ro+rd*t)){\n    far=traceFar(ro,rd,0.,FARMAX,u.reg.w>.5);\n  }\n  if(far.t<t){\n    t=far.t;kind=far.kind;c=far.c;mat=0;cell=Cell();\n  }\n  if(kind==6 && mat==0){\n    n=specialNormal(ro+rd*t,Hit(t,50.+f32(far.lvl),6,c)).xyz;\n    height=textureLoad(ffBTex,wrapT(c),0).x;\n  }\n  if(kind==0){return vec4f(skyCol(rd),FARMAX);}\n  let p=ro+t*rd;\n  let seed=hsh(c.x,c.y,31);\n  let q=p.xz-(vec2f(c)+.5)*CS;\n  let warm=vec3f(1.,.4,.11);\n  var rgb=vec3f(.06,.07,.085);\n  var emission=vec3f(0.);\n  var shade=1.;\n  if(kind==6){\n    let x=select(p.x,p.z,abs(n.x)>abs(n.z));\n    let edge=pow(1.-clamp(abs(dot(rd,n)),0.,1.),3.);\n    let stone=mat==2 || mat==8 || mat==30;\n    let zone=(cell.fl>>15)&7;\n    let china=zone==3 || mat==30;\n    let detail=1.-smoothstep(100.,420.,t);\n    shade=.55+.45*smoothstep(-.1,9.,p.y);\n    if(mat==21 || mat==22 || mat==23){\n      // Match stall spacing and lamp positions in marketSDF.\n      let id=round(q.x/3.1);\n      let stall=id+select(0.,10.,q.y>0.);\n      let paint=neonColor(hsh(i32(stall),cell.seed,71));\n      let lamp=vec3f(abs(q.x-id*3.1)-.7,p.y-2.,abs(q.y)-2.65);\n      let wood=.85+.15*sin(p.y*45.+q.x*2.);\n      rgb=vec3f(.28,.115,.05)*wood;\n      if(mat==22){\n        let stripe=smoothstep(.42,.57,fract(q.x*1.6));\n        rgb=mix(paint*.62,vec3f(.88,.75,.51),stripe);\n        emission=(.32+.25*u.windows)*rgb;\n      }else if(mat==23){\n        rgb=vec3f(.45,.04,.016);\n        emission=warm*(1.6+2.*u.windows);\n      }else if(n.y>.6){\n        rgb=mix(rgb,paint,vnoise(p.xz*5.,32));\n      }\n      emission+=warm*.15/(.15+dot(lamp,lamp));\n    }else if(mat==43){\n      // Pleated paper around the small amber core, with dark metal caps.\n      let tip=abs(p.y-5.825)/.55;\n      let paper=1.-smoothstep(.72,.89,tip);\n      let ribs=.83+.17*cos((p.y-5.825)*34.);\n      rgb=mix(vec3f(.028,.021,.015),vec3f(.32,.035,.01),paper);\n      let filament=(1.-edge)*(1.-smoothstep(.02,.72,tip));\n      emission=mix(vec3f(.23,.015,.005),vec3f(1.,.29,.06),filament)*ribs*paper*(.75+.6*u.windows);\n    }else if(mat==36 || mat==37 || mat==38 || mat==39 || mat==40){\n      rgb=mix(vec3f(.16,.14,.13),vec3f(.35,.39,.4),seed);\n      if(mat==37){emission=warm*3.;}\n      if(mat==38){rgb=vec3f(.55,.54,.5);}\n      if(mat==39){rgb=mix(vec3f(.64),vec3f(.58,.08,.02),step(.86,fract(p.y*.09)));}\n    }else if(mat==3){\n      let vein=.5+.5*sin(p.y*1.8+vnoise(p.xz*.56,17)*8.);\n      rgb=vec3f(.025,.06,.14);\n      emission=glowColor(p)*(.07+.14*vein+.46*edge);\n    }else if(mat==7 || mat==31 || mat==10 || mat==13 || mat==34 || mat==19 || mat==20){\n      rgb=select(vec3f(.11,.15,.18),vec3f(.03,.18,.14),mat==7 || mat==31);\n      emission=u.skyHor*.12*edge;\n      if(mat==19 || mat==20){emission=neonColor(fract(p.y*.03+u.time*.08))*.8;}\n      if(mat==31 || mat==13){emission+=warm*(.18+.55*u.windows)*step(.6,fract(x*.7));}\n      if(mat==10 && p.y>height+12.){emission=vec3f(1.,.06,.01)*step(.45,fract(u.time*.7+seed));}\n    }else if(stone){\n      let gypsum=mix(vec3f(.27,.16,.12),vec3f(.48,.45,.36),seed);\n      rgb=select(gypsum,vec3f(.41,.047,.024),china);\n      let uv=vec2f(x/3.,p.y/4.8);\n      let g=fract(uv);\n      let band=smoothstep(.91,.96,g.y);\n      let arch=length(vec2f(g.x-.5,max(0.,g.y-.62)))-.17;\n      let win=(1.-smoothstep(-.02,.015,arch))*step(.21,g.y)*step(1.15,p.y)*step(abs(n.y),.44);\n      let lit=hsh(i32(floor(uv.x)),i32(floor(uv.y)),cell.seed);\n      rgb*=.8+.2*vnoise(vec2f(x,p.y)*1.35,27);\n      rgb=mix(rgb,vec3f(.038,.055,.063),max(win,.6*band));\n      emission=warm*win*(.09+.64*smoothstep(.4,.83,lit))*(.5+u.windows);\n      if(china){emission+=vec3f(.9,.18,.03)*band*(.2+.55*u.windows);}\n    }else if(abs(n.y)<.65){\n      // Read the actual Life boards. Flat towers index each face separately.\n      // Cylindrical and organic boards wrap around the leaning tower axis.\n      let organicBoard=mat==15 && organicLife(cell);\n      let board=hsh(cell.seed,5,781);\n      let tall=cell.h>=43.2;\n      let flat=mat==1 && zone!=6 && cell.v<.4 && board<select(.15,.5,tall);\n      let roundBoard=mat==1 && zone!=6 && cell.v>=.4 && cell.v<.72 && board<select(.25,.85,tall);\n      var uv=vec2f(x/1.5,p.y/3.6);\n      var live=vec3f(0.);\n      var screen=false;\n      if(flat && p.y>cell.h*1.06-72.){\n        let face=select(select(2,0,n.x>0.),select(3,1,n.z>0.),abs(n.z)>abs(n.x));\n        uv.y=(cell.h*1.06-p.y)/1.8;\n        live=lifeCol(i32(floor(uv.x))+face*16+(cell.seed&63),i32(floor(uv.y)));\n        screen=true;\n      }else if(roundBoard || organicBoard){\n        var axis=q-cell.off;\n        let r=min(cell.w.x,cell.w.y)*.85;\n        var row=(cell.h-p.y)/max(.8,(4.*(cell.w.x+cell.w.y)-1.717*r)/32.);\n        if(organicBoard){\n          let ph=cell.s*6.2831;\n          axis-=vec2f(sin(p.y*.045+ph),cos(p.y*.038+ph*1.3))*(1.+cell.v)*smoothstep(0.,30.,p.y);\n          row=(cell.h-1.5-p.y)/lifeCellH(cell);\n        }\n        if(row>=0. && row<80.){\n          uv=vec2f(fract(atan2(axis.y,axis.x)/(2.*PI))*32.,row);\n          live=lifeColR(i32(floor(uv.x)),i32(floor(uv.y)));\n          screen=true;\n        }\n      }\n      let pane=abs(fract(uv)-.5);\n      let glass=1.-smoothstep(.38,.49,max(pane.x,pane.y*select(1.12,1.,screen)));\n      let lightID=hsh(i32(floor(uv.x)),i32(floor(uv.y)),i32(seed*500.));\n      let skyRef=mix(u.skyHor,u.skyTop,clamp(.38+.48*reflect(rd,n).y,0.,1.));\n      rgb=mix(vec3f(.085,.105,.13),vec3f(.015,.028,.043),glass);\n      emission=skyRef*(.036+.26*edge)*glass;\n      if(screen){emission+=live*glass*(1.3+.6*u.windows);}\n      else{\n        let lamps=mix(vec3f(.35,.71,1.),vec3f(1.,.52,.23),step(.23,seed));\n        emission+=lamps*mix(.036,glass*smoothstep(.63,.87,lightID),detail)*(.22+.94*u.windows);\n      }\n    }\n  }else{\n    n=terrNormal(p);\n    let v=vnoise(p.xz*.06,61);\n    rgb=mix(vec3f(.13,.07,.055),vec3f(.42,.23,.1),v);\n    if(p.y<.15 && u.reg.w>.5){\n      let ci=vec2i(floor(p.xz/CS));\n      let tile=cellHead(ci);\n      let local=p.xz-(vec2f(ci)+.5)*CS;\n      let lane=HALF-max(abs(local.x),abs(local.y));\n      let kerb=smoothstep(3.2,3.45,lane);\n      let along=select(p.x,p.z,abs(local.x)>abs(local.y));\n      let joint=abs(fract(p.xz/1.5)-.5);\n      let brick=.64+.28*vnoise(p.xz*1.2,44)-.16*step(.45,max(joint.x,joint.y));\n      rgb=mix(vec3f(.028,.03,.04),vec3f(.16,.14,.125)*brick,kerb);\n      let stripe=1.-smoothstep(.045,.13,lane);\n      rgb+=stripe*step(.5,fract(along/5.))*vec3f(.46,.35,.24);\n      let glint=pow(max(0.,dot(reflect(rd,n),u.sunDir)),80.);\n      emission=u.skyHor*.044+u.sunCol*glint*(.11+.24*v)*(1.-.85*kerb);\n      if(tile.typ==0 && (tile.fl&16)!=0){\n        let dx=local.x-clamp(round(local.x/3.1),-2.,2.)*3.1;\n        let foot=vec2f(dx,abs(local.y)-3.6);\n        shade=.28+.72*smoothstep(.46,2.,length(foot*vec2f(.48,1.)));\n        emission+=warm*.18*exp(-.65*dx*dx-2.*pow(abs(abs(local.y)-2.42),2.));\n      }\n    }\n  }\n  let light=.24+u.skyHor*.24+u.sunCol*max(.0,dot(n,u.sunDir))*.41;\n  return vec4f(fogApply(rgb*light*shade+emission,ro,rd,t),t);\n}\n","wgsl-room-cellar":"// the Lantern Cellar: a brick barrel vault forty steps down, sooted at the crown and damp at the foot, red paper\n// lanterns at every height, small tables with checked cloths and candles in bottles, and the stand at the far end\n// on a worn rug: Oskar's kit, a bass, an amp, a microphone.\nfn rmCellar(q: vec3f) -> vec2f {\n  let box = sdBox(q - vec3f(5.95, 1.6, 0.0), vec3f(7.75, 1.6, 5.2));\n  let vault = length(vec2f(q.y + 8.67, q.z)) - 11.87;\n  var r = vec2f(-max(box, vault), select(11.0, 1.0, q.y < 0.02));\n  // the stand, a rug on it, the band's things\n  r = rmU(r, vec2f(sdBox(q - vec3f(12.2, 0.15, 0.0), vec3f(1.6, 0.15, 4.6)), 9.0));\n  r = rmU(r, vec2f(sdBox(q - vec3f(12.3, 0.305, 0.4), vec3f(1.1, 0.006, 1.6)), 27.0));\n  if (q.x > 10.0) {\n    r = rmU(r, rmDrums(q, vec3f(12.6, 0.3, 1.0)));\n    r = rmU(r, rmBass(q, vec3f(12.4, 0.3, -1.3)));\n    r = rmU(r, vec2f(sdBox(q - vec3f(13.2, 0.62, -2.3), vec3f(0.22, 0.32, 0.3)) - 0.02, 14.0));\n    r = rmU(r, vec2f(min(sdSeg(q, vec3f(11.4, 0.3, -0.2), vec3f(11.4, 1.55, -0.2)) - 0.01, length(q - vec3f(11.36, 1.58, -0.2)) - 0.03), 17.0));\n  }\n  // tables with checked cloths, a candle in a bottle on each\n  if (abs(q.z) > 1.4 && q.x < 9.6) {\n    let tx = rmRep(q.x, 2.0, 2.8, 3.0);\n    let tz = q.z - 3.0 * sign(q.z);\n    r = rmU(r, rmTable(vec3f(tx, q.y, tz), vec2f(0.0, 0.0), true));\n    let cb = vec3f(tx - 0.1, q.y, tz + 0.05);\n    r = rmU(r, vec2f(min(sdCyl(cb, 0.035, 0.765, 0.93) - 0.005, sdCyl(cb, 0.013, 0.93, 1.0)), 6.0));\n    r = rmU(r, vec2f(sdEll(cb - vec3f(0.0, 1.035 + 0.004 * sin(u.time * 13.0 + q.x), 0.0), vec3f(0.01, 0.024, 0.01)), 26.0));\n  }\n  // lanterns at every height through the vault\n  let lxi = rmIdx(q.x, 1.6, 2.2, 5.0);\n  let lzi = clamp(round(q.z / 2.1), -2.0, 2.0);\n  if (!(abs(lxi) < 0.5 && abs(lzi) < 0.5)) {\n    let lh = hsh(i32(lxi), i32(lzi), 934);\n    let lr = 0.14 + 0.1 * lh;\n    r = rmU(r, rmLantern(q, vec3f(1.6 + 2.2 * lxi, 2.0 + 0.5 * fract(lh * 7.0), lzi * 2.1), lr, lh));\n  }\n  // gig posters pasted on the brick either side of the stand\n  let pz = abs(q.z) - 5.12;\n  r = rmU(r, vec2f(sdBox(vec3f(rmRep(q.x, 3.0, 2.6, 3.0), q.y - 1.45, pz), vec3f(0.32, 0.45, 0.012)), 23.0));\n  return r;\n}\n","wgsl-room-club":"// the club's glitterball hangs at the top of the dome\nconst RM_BALL = vec3f(12.0, 7.4, 0.0);\n// the glitterball's spots: the direction from the ball, turned with it, cut into facets; one facet in two or so\n// catches the follow-spots and throws a small spot wherever that direction lands\nfn rmBallSpots(q: vec3f) -> f32 {\n  let dv = normalize(q - RM_BALL);\n  let rot = u.time * 0.35;\n  let dr = vec3f(dv.x * cos(rot) - dv.z * sin(rot), dv.y, dv.x * sin(rot) + dv.z * cos(rot));\n  let lat = acos(clamp(dr.y, -1.0, 1.0));\n  let gl = lat / 0.1;\n  let go = atan2(dr.z, dr.x) / 0.1;\n  let cl = round(gl);\n  let co = round(go);\n  let d = length(vec2f(gl - cl, (go - co) * max(sin(lat), 0.2)));\n  let on = step(0.45, hsh(i32(cl), i32(co), 955));\n  return on * (1.0 - smoothstep(0.1, 0.2, d));\n}\n// lasers from the lip of the stand, fanning and sweeping, green and red, in the second half of each eight bars\nfn rmLasers(o: vec3f, d: vec3f, tHit: f32) -> vec3f {\n  let B = rmBand();\n  let on = B.x * step(4.0, B.z - 8.0 * floor(B.z / 8.0));\n  if (on < 0.5) { return vec3f(0.0); }\n  var c = vec3f(0.0);\n  let src = vec3f(21.9, 2.2, 0.0);\n  for (var i = 0; i < 6; i++) {\n    let fi = f32(i);\n    let yaw = 3.14159 + (fi - 2.5) * 0.2 + 0.35 * sin(u.time * 0.6 + fi * 0.3);\n    let el = 0.04 + 0.16 * (0.5 + 0.5 * sin(u.time * 0.9 + fi * 1.3));\n    let L = vec3f(cos(yaw) * cos(el), sin(el), sin(yaw) * cos(el));\n    let w = o - src;\n    let b = dot(d, L);\n    let dd = dot(d, w);\n    let e = dot(L, w);\n    let den = max(1.0 - b * b, 1e-4);\n    let t = (b * e - dd) / den;\n    let sl = (e - b * dd) / den;\n    if (t < 0.0 || t > tHit || sl < 0.0 || sl > 28.0) { continue; }\n    let dist = length(w + d * t - L * sl);\n    let wd = 0.004 + 0.0012 * t;\n    let lc = select(vec3f(0.2, 1.0, 0.3), vec3f(1.0, 0.15, 0.2), (i & 1) == 1);\n    c += lc * exp(-dist * dist / (wd * wd)) * (0.004 / wd) * 5.0 * (0.6 + 0.6 * B.y);\n  }\n  return c;\n}\n\n// the Warmhouse club: a round room under a ribbed dome painted as a night sky, strings of bulbs, a parquet floor\n// polished by dancing, tables in white cloths with little red lamps, a velvet curtain and footlights at the stand.\nfn rmClub(q: vec3f) -> vec2f {\n  let cq = q - vec3f(12.0, -5.0, 0.0);\n  let dome = length(cq) - 16.57;\n  var r = vec2f(-dome, select(3.0, 1.0, q.y < 0.02));\n  // gilt ribs up the dome\n  let az = atan2(cq.z, cq.x);\n  let ra = (fract(az / 0.3491 + 0.5) - 0.5) * 0.3491 * length(cq.xz);\n  r = rmU(r, vec2f(max(abs(ra) - 0.07, -dome - 0.14), 5.0));\n  // the glitterball on its cord from the top of the dome\n  r = rmU(r, vec2f(length(q - RM_BALL) - 0.38, 37.0));\n  r = rmU(r, vec2f(sdSeg(q, RM_BALL, vec3f(12.0, 11.6, 0.0)) - 0.008, 5.0));\n  // the stand, footlights along its lip, the band's things\n  let sq = q - vec3f(24.0, 0.0, 0.0);\n  r = rmU(r, vec2f(max(sdCyl(sq, 6.2, 0.0, 0.7), -sq.x - 2.4), 9.0));\n  if (q.x > 20.0) {\n    let fa = atan2(sq.z, sq.x);\n    let fl = vec3f(length(sq.xz) - 6.15, q.y - 0.72, (fract(fa / 0.12 + 0.5) - 0.5) * 0.12 * 6.15);\n    r = rmU(r, vec2f(max(length(fl) - 0.035, -sq.x - 2.4), 8.0));\n    r = rmU(r, vec2f(sdBox(q - vec3f(25.0, 1.25, -2.8), vec3f(0.35, 0.55, 0.8)) - 0.01, 14.0));\n    r = rmU(r, vec2f(sdBox(q - vec3f(24.62, 1.18, -2.8), vec3f(0.06, 0.02, 0.7)), 31.0));\n    r = rmU(r, rmDrums(q, vec3f(24.8, 0.7, 2.6)));\n    r = rmU(r, rmBass(q, vec3f(23.4, 0.7, 0.9)));\n    r = rmU(r, vec2f(min(sdSeg(q, vec3f(21.3, 0.7, -0.5), vec3f(21.3, 2.2, -0.5)) - 0.01, length(q - vec3f(21.26, 2.24, -0.5)) - 0.03), 17.0));\n  }\n  // tables in two rings, each in a white cloth with a small red-shaded lamp\n  let cz = q.xz - vec2f(12.0, 0.0);\n  let a = atan2(cz.y, cz.x);\n  let ai = round(a / 6.2832 * 10.0);\n  if (abs(ai) >= 1.5 && length(cz) < 9.5) {\n    let aa = ai / 10.0 * 6.2832;\n    let tq = vec2f(cos(aa), sin(aa)) * 7.8;\n    let p = vec3f(cz.x, q.y, cz.y);\n    r = rmU(r, rmTable(p, tq, true));\n    r = rmU(r, rmPendant(p - vec3f(tq.x, 0.0, tq.y), vec3f(0.0, 0.9, 0.0), 0.9));\n    r = rmU(r, vec2f(sdCyl(p - vec3f(tq.x, 0.0, tq.y), 0.012, 0.76, 0.95), 5.0));\n  }\n  let ai2 = round(a / 6.2832 * 14.0 + 0.5) - 0.5;\n  if (abs(ai2) >= 2.0 && length(cz) > 9.5) {\n    let aa = ai2 / 14.0 * 6.2832;\n    let tq = vec2f(cos(aa), sin(aa)) * 12.0;\n    let p = vec3f(cz.x, q.y, cz.y);\n    r = rmU(r, rmTable(p, tq, true));\n    r = rmU(r, rmPendant(p - vec3f(tq.x, 0.0, tq.y), vec3f(0.0, 0.9, 0.0), 0.9));\n    r = rmU(r, vec2f(sdCyl(p - vec3f(tq.x, 0.0, tq.y), 0.012, 0.76, 0.95), 5.0));\n  }\n  return r;\n}\n","wgsl-room-coldtap":"// the Cold Tap: a narrow old bar. Oxblood plaster over dark panelling, a pressed-tin ceiling browned by decades of\n// heater fumes, a long bar with a brass rail and taps, a mirrored back bar full of odd bottles, green-shaded lamps,\n// a jukebox glowing in the corner, and the airlock at the far end with a porthole onto the blue street.\n// ---------- noir and disco: the Cold Tap's fan, the club's glitterball and lasers, smoke and dry ice ----------\n// All cheap by construction: the fan's shadow is found by projecting a point onto the fan's disc from the lamp above\n// it (no shadow march), the glitterball's spots are a pattern on the sphere of directions round the ball, a laser is\n// the closest approach between the view ray and a line, smoke and dry ice are noise on the haze samples already taken.\nconst RM_FAN = vec3f(4.6, 2.6, -0.7);\nconst RM_FANL = vec3f(4.6, 3.34, -0.7);\nfn rmFanRot() -> f32 { return u.time * 2.3; }\nfn rmFan(q: vec3f) -> vec2f {\n  let p = q - RM_FAN;\n  let bb = sdBox(p - vec3f(0.0, 0.2, 0.0), vec3f(0.68, 0.24, 0.68));\n  if (bb > 0.05) { return vec2f(bb, 9.0); }\n  var r = vec2f(sdSeg(p, vec3f(0.0), vec3f(0.0, 0.42, 0.0)) - 0.013, 5.0);\n  r = rmU(r, vec2f(sdEll(p, vec3f(0.1, 0.05, 0.1)), 5.0));\n  let sec = 1.2566371;\n  let a = atan2(p.z, p.x) - rmFanRot();\n  let ai = a - sec * round(a / sec);\n  let rr = length(p.xz);\n  let bp = vec3f(rr * cos(ai), p.y + 0.02 * sin(ai * 8.0), rr * sin(ai));\n  r = rmU(r, vec2f(sdBox(bp - vec3f(0.38, -0.01, 0.0), vec3f(0.25, 0.006, 0.055)) - 0.003, 9.0));\n  return r;\n}\n// 1 where the fan's lamp reaches a point, less in the blades' and the hub's shadow; the penumbra widens further down\nfn rmFanMask(p: vec3f) -> f32 { return rmFanMaskW(p, 1.0); }\n// `wide` scales the blades' width: 1 for the floor and the walls, more for the smoke (rmFanFog)\nfn rmFanMaskW(p: vec3f, wide: f32) -> f32 {\n  let L = RM_FANL;\n  let dl = normalize(p - L);\n  let cone = smoothstep(0.5, 0.62, -dl.y);\n  if (p.y > RM_FAN.y - 0.01) { return cone; }\n  let sc = (L.y - RM_FAN.y) / (L.y - p.y);\n  let c = L.xz + (p.xz - L.xz) * sc - RM_FAN.xz;\n  let r = length(c);\n  let soft = 0.01 + 0.035 * (1.0 - sc);\n  let sec = 1.2566371;\n  let a = atan2(c.y, c.x) - rmFanRot();\n  let ai = a - sec * round(a / sec);\n  let across = abs(r * sin(ai));\n  let along = r * cos(ai);\n  let bw = 0.055 * wide;\n  let blade = (1.0 - smoothstep(bw, bw + soft, across)) * smoothstep(0.12, 0.12 + soft, along) * (1.0 - smoothstep(0.63, 0.63 + soft, along));\n  let hub = 1.0 - smoothstep(0.1, 0.1 + soft, r);\n  return cone * (1.0 - 0.93 * max(blade, hub));\n}\n\nfn rmColdTap(q: vec3f) -> vec2f {\n  // the room, and a round lightwell in the ceiling over the fan with a lamp at its top\n  let well = max(length(q.xz - RM_FAN.xz) - 0.45, abs(q.y - 3.2) - 0.22);\n  let s = -min(sdBox(q - vec3f(3.75, 1.5, 0.0), vec3f(5.55, 1.5, 3.5)), well);\n  var m = 2.0;\n  if (q.y < 0.02) { m = 1.0; } else if (q.y > 2.98) { m = 3.0; } else if (q.y < 1.05) { m = 15.0; }\n  if (q.z > 3.45 && q.y > 1.2 && q.y < 2.45 && q.x > 1.0 && q.x < 8.2) { m = 16.0; }\n  var r = vec2f(s, m);\n  r = rmU(r, vec2f(max(length(q.xz - RM_FAN.xz) - 0.16, abs(q.y - 3.41) - 0.012), 26.0));\n  r = rmU(r, rmFan(q));\n  // dado rail and a crown moulding along every wall\n  r = rmU(r, vec2f(max(s - 0.035, abs(q.y - 1.07) - 0.028), 4.0));\n  r = rmU(r, vec2f(max(s - 0.07, abs(q.y - 2.92) - 0.06), 15.0));\n  // the bar: slatted front, dark body, a thick top with a brass bullnose; a foot rail on posts\n  if (q.z > 1.4 && q.x > 0.6 && q.x < 8.6) {\n    r = rmU(r, vec2f(sdBox(q - vec3f(4.6, 0.52, 2.35), vec3f(3.6, 0.52, 0.4)), 34.0));\n    r = rmU(r, vec2f(sdBox(q - vec3f(4.6, 1.09, 2.2), vec3f(3.72, 0.035, 0.5)) - 0.005, 4.0));\n    r = rmU(r, vec2f(rmCapX(q - vec3f(0.0, 1.08, 1.72), 0.9, 8.3, 0.04), 5.0));\n    r = rmU(r, vec2f(rmCapX(q - vec3f(0.0, 0.22, 1.66), 0.9, 8.3, 0.022), 5.0));\n    let px = rmRep(q.x, 1.0, 1.2, 7.0);\n    r = rmU(r, vec2f(sdSeg(vec3f(px, q.y, q.z), vec3f(0.0, 0.0, 1.66), vec3f(0.0, 0.22, 1.66)) - 0.014, 5.0));\n    // beer taps: brass columns, black handles with a coloured top\n    if (q.y > 1.1 && q.y < 1.75 && q.z > 2.1 && q.z < 2.45) {\n      let tx = rmRep(q.x, 3.2, 0.36, 4.0);\n      let tp = vec3f(tx, q.y, q.z - 2.3);\n      r = rmU(r, vec2f(sdCyl(tp, 0.028, 1.12, 1.4), 5.0));\n      r = rmU(r, vec2f(sdSeg(tp, vec3f(0.0, 1.38, 0.0), vec3f(0.0, 1.33, -0.09)) - 0.014, 5.0));\n      r = rmU(r, vec2f(sdSeg(tp, vec3f(0.0, 1.42, 0.0), vec3f(0.0, 1.62, 0.02)) - 0.018, 32.0));\n    }\n    // a few glasses left on the bar\n    let gx = rmRep(q.x, 1.8, 1.55, 4.0);\n    r = rmU(r, vec2f(max(abs(length(vec2f(gx, q.z - 1.95)) - 0.038 - 0.004 * (q.y - 1.125)) - 0.003, max(1.125 - q.y, q.y - 1.28)), 6.0));\n    r = rmU(r, vec2f(sdCyl(vec3f(gx, q.y, q.z - 1.95), 0.035, 1.13, 1.23 - 0.05 * rmIdx(q.x, 1.8, 1.55, 4.0) * 0.3), 36.0));\n  }\n  // the back bar: a cabinet, shelves in front of the mirror, a light strip under each, the bottles\n  if (q.z > 2.7) {\n    r = rmU(r, vec2f(sdBox(q - vec3f(4.6, 0.5, 3.25), vec3f(3.8, 0.5, 0.25)), 4.0));\n    let si = clamp(round((q.y - 1.45) / 0.4), 0.0, 2.0);\n    let sy = q.y - 1.45 - 0.4 * si;\n    r = rmU(r, vec2f(sdBox(vec3f(q.x - 4.6, sy, q.z - 3.28), vec3f(3.6, 0.014, 0.2)), 6.0));\n    r = rmU(r, vec2f(sdBox(vec3f(q.x - 4.6, sy + 0.022, q.z - 3.1), vec3f(3.6, 0.006, 0.01)), 8.0));\n    r = rmU(r, vec2f(rmBottles(q.x, q.y, q.z - 3.3, 1.0, 42.0, 1.45), 6.0));\n  }\n  // stools along the bar\n  if (q.z > 0.9 && q.z < 1.7) { r = rmU(r, rmStool(vec3f(rmRep(q.x, 1.7, 0.95, 7.0), q.y, q.z), vec2f(0.0, 1.3))); }\n  // booths on the left: tables, leather benches against the panelling, framed photographs above\n  if (q.z < -1.9) {\n    let bx = rmRep(q.x, 2.2, 3.2, 2.0);\n    r = rmU(r, rmTable(vec3f(bx, q.y, q.z), vec2f(0.0, -2.75), false));\n    r = rmU(r, vec2f(sdBox(vec3f(bx, q.y - 0.24, q.z + 3.22), vec3f(1.1, 0.24, 0.26)) - 0.03, 10.0));\n    r = rmU(r, vec2f(sdBox(vec3f(bx, q.y - 0.75, q.z + 3.42), vec3f(1.1, 0.34, 0.06)) - 0.03, 10.0));\n    let fx = rmRep(q.x, 0.6, 0.72, 11.0);\n    let fi = rmIdx(q.x, 0.6, 0.72, 11.0);\n    let fh = 0.18 + 0.12 * hsh(i32(fi), 2, 932);\n    r = rmU(r, vec2f(sdBox(vec3f(fx, q.y - 1.72 - 0.1 * hsh(i32(fi), 3, 933), q.z + 3.49), vec3f(0.2, fh, 0.02)), 23.0));\n  }\n  // the price board, the neon glass on the wall, the heater, the jukebox in the corner\n  r = rmU(r, vec2f(sdBox(q - vec3f(4.0, 2.05, -3.47), vec3f(0.9, 0.34, 0.03)), 13.0));\n  {\n    let w = vec2f(q.x - 7.2, q.y - 1.95);\n    let glass = abs(max(abs(w.x) - (0.16 + 0.05 * (w.y + 0.3) / 0.6), abs(w.y) - 0.3)) - 0.0;\n    let foam = abs(length(w - vec2f(0.0, 0.34)) - 0.12);\n    let tube = min(glass, max(foam, 0.3 - w.y));\n    r = rmU(r, vec2f(length(vec2f(tube, q.z + 3.43)) - 0.012, 18.0));\n  }\n  r = rmU(r, vec2f(sdBox(q - vec3f(9.15, 0.8, -2.3), vec3f(0.12, 0.45, 0.5)) - 0.02, 12.0));\n  {\n    let j = q - vec3f(8.85, 0.0, 2.95);\n    let jb = min(sdBox(j - vec3f(0.0, 0.62, 0.0), vec3f(0.3, 0.62, 0.33)), max(length(j.yz - vec2f(1.24, 0.0)) - 0.33, abs(j.x) - 0.3)) - 0.02;\n    r = rmU(r, vec2f(jb, 19.0));\n  }\n  // the airlock: a riveted ring, the door, its wheel, a porthole of cold street light\n  {\n    let hq = q - vec3f(9.3, 1.12, 0.3);\n    r = rmU(r, vec2f(rmTorusX(hq, 0.86, 0.075), 30.0));\n    let ra = atan2(hq.z, hq.y);\n    let ri = round(ra / 0.3927) * 0.3927;\n    r = rmU(r, vec2f(length(hq - vec3f(-0.07, cos(ri) * 0.86, sin(ri) * 0.86)) - 0.022, 5.0));\n    r = rmU(r, vec2f(max(length(hq.yz) - 0.8, abs(hq.x + 0.02) - 0.03), 30.0));\n    r = rmU(r, vec2f(rmTorusX(hq + vec3f(0.07, 0.35, 0.0), 0.16, 0.014), 5.0));\n    r = rmU(r, vec2f(max(length(hq.yz - vec2f(0.28, 0.0)) - 0.17, abs(hq.x + 0.05) - 0.01), 24.0));\n  }\n  // pipes along the ceiling on brackets, and three lamps\n  let pipe = min(length(q.yz - vec2f(2.78, -3.1)), length(q.yz - vec2f(2.78, -2.84))) - 0.06;\n  r = rmU(r, vec2f(pipe, 17.0));\n  r = rmU(r, rmPendant(q, vec3f(3.0, 2.3, 1.55), 3.0));\n  r = rmU(r, rmPendant(q, vec3f(6.2, 2.3, 1.55), 3.0));\n  r = rmU(r, rmPendant(q, vec3f(3.8, 2.2, -2.7), 3.0));\n  return r;\n}\n\n// The fan's lamp in the smoke (owner, September 2026: the fan \"only cuts one ray thru the reflective (smokey?) air\n// even while making five circle on the floor\"; asked for \"darker blade shadows in the fog\"). From the side a blade's\n// shadow is a thin sheet that a line of sight crosses in a few centimetres, so it hardly darkens the smoke; only\n// the hub's column read. So the smoke gets its own 16 samples, only where the ray is inside the cylinder the lamp's\n// cone can reach, the blades are twice as wide here as on the floor, and the share of the ray they cut is raised to\n// the third power. Tuned on a CPU copy of these formulas; why and the numbers: the drift-city skill, \"The fan's rays\".\nfn rmFanFog(o: vec3f, d: vec3f, tEnd: f32, j: f32) -> vec3f {\n  let B = rmBeam(1, 2);\n  let R = 4.3;\n  let oc = o.xz - RM_FANL.xz;\n  let a = dot(d.xz, d.xz);\n  let bq = dot(oc, d.xz);\n  let disc = bq * bq - a * (dot(oc, oc) - R * R);\n  if (disc <= 0.0 || a < 1e-6) { return vec3f(0.0); }\n  let sq = sqrt(disc);\n  let t0 = max((-bq - sq) / a, 0.0);\n  let t1 = min((-bq + sq) / a, tEnd);\n  if (t1 <= t0) { return vec3f(0.0); }\n  var open = 0.0;\n  var lit = 0.0;\n  for (var s = 0; s < 16; s++) {\n    let sp = o + d * (t0 + (t1 - t0) * (f32(s) + j) / 16.0);\n    let v = sp - B[0].xyz;\n    let dl = length(v);\n    let w = smoothstep(B[1].w, B[1].w + 0.06, dot(v / max(dl, 1e-3), B[1].xyz)) / (1.0 + dl * dl * B[0].w) * rmSmoke(sp);\n    open += w;\n    lit += w * rmFanMaskW(sp, 2.0);\n  }\n  let r = lit / max(open, 1e-5);\n  return B[2].xyz * open * r * r * r * (t1 - t0) / 16.0 * 1.6;\n}\n","wgsl-room-loworbit":"// the Low Orbit: a crew bar built like a ship's mess. Riveted steel panels between ribbed frames, ducts and cable\n// trays overhead, tread-plate floor worn bright down the middle, a long window on the pads with frost at its edges,\n// steel tables with mugs, caged lamps, a departures screen over the bar.\nfn rmLowOrbit(q: vec3f) -> vec2f {\n  let s = -sdBox(q - vec3f(9.15, 2.1, 0.0), vec3f(10.95, 2.1, 4.8));\n  var m = 2.0;\n  if (q.y < 0.02) { m = 1.0; } else if (q.y > 4.15) { m = 3.0; }\n  if (q.z < -4.7 && q.x > 1.9 && q.x < 17.1 && q.y > 0.9 && q.y < 3.4) { m = 7.0; }\n  var r = vec2f(s, m);\n  // ribbed frames every three metres, round the walls and over the ceiling\n  let fx = rmRep(q.x, 0.5, 3.0, 7.0);\n  r = rmU(r, vec2f(max(abs(fx) - 0.1, s - 0.16), 30.0));\n  // ducts and a cable tray\n  r = rmU(r, vec2f(length(q.yz - vec2f(3.75, 3.2)) - 0.34, 17.0));\n  r = rmU(r, vec2f(max(sdBox(vec3f(0.0, q.y - 3.95, q.z + 1.5), vec3f(1e3, 0.05, 0.25)), -sdBox(vec3f(0.0, q.y - 4.0, q.z + 1.5), vec3f(1e3, 0.05, 0.22))), 30.0));\n  // tables along the window, bolted down, benches, mugs\n  if (q.z < -1.8) {\n    let tx = rmRep(q.x, 3.5, 3.0, 5.0);\n    let tp = vec3f(tx, q.y, q.z + 3.5);\n    r = rmU(r, vec2f(sdBox(tp - vec3f(0.0, 0.74, 0.0), vec3f(0.55, 0.025, 0.42)) - 0.01, 17.0));\n    r = rmU(r, vec2f(sdBox(tp - vec3f(0.0, 0.37, 0.0), vec3f(0.05, 0.37, 0.05)), 17.0));\n    r = rmU(r, vec2f(sdBox(vec3f(abs(tx) - 0.95, q.y - 0.45, q.z + 3.5), vec3f(0.2, 0.03, 0.45)) - 0.02, 10.0));\n    let mq = tp - vec3f(0.15, 0.765, 0.1);\n    r = rmU(r, vec2f(max(abs(length(mq.xz) - 0.042) - 0.005, max(-mq.y, mq.y - 0.1)), 31.0));\n  }\n  // the bar across the far end: steel front with a padded edge, a wooden top, bottles behind, the screen above\n  if (q.x > 16.5) {\n    r = rmU(r, vec2f(sdBox(q - vec3f(17.6, 0.55, 0.9), vec3f(0.35, 0.55, 3.2)), 17.0));\n    r = rmU(r, vec2f(sdBox(q - vec3f(17.55, 1.12, 0.9), vec3f(0.45, 0.035, 3.3)) - 0.005, 4.0));\n    r = rmU(r, vec2f(length(vec2f(q.x - 17.2, q.y - 1.02)) - 0.06, 10.0));\n    let si = clamp(round((q.y - 1.45) / 0.4), 0.0, 2.0);\n    r = rmU(r, vec2f(sdBox(vec3f(q.x - 19.9, q.y - 1.45 - 0.4 * si, q.z - 0.9), vec3f(0.18, 0.014, 3.0)), 30.0));\n    r = rmU(r, vec2f(rmBottles(q.z, q.y, q.x - 19.9, -2.0, 30.0, 1.45), 6.0));\n    r = rmU(r, vec2f(sdBox(q - vec3f(20.05, 3.0, 0.9), vec3f(0.04, 0.45, 1.5)), 28.0));\n  }\n  // the window's mullions\n  let mx = rmRep(q.x, 2.0, 3.0, 6.0);\n  r = rmU(r, vec2f(sdBox(vec3f(mx, q.y - 2.15, q.z + 4.72), vec3f(0.07, 1.3, 0.08)), 30.0));\n  r = rmU(r, vec2f(sdBox(vec3f(q.x - 9.5, abs(q.y - 2.15) - 1.28, q.z + 4.72), vec3f(7.6, 0.06, 0.1)), 30.0));\n  // caged lamps down the middle\n  let lx = rmRep(q.x, 3.0, 4.0, 4.0);\n  let lp = vec3f(lx, q.y - 3.25, q.z + 0.6);\n  r = rmU(r, vec2f(length(lp) - 0.07, 8.0));\n  let la = atan2(lp.z, lp.x);\n  let cage = max(abs(length(lp) - 0.14) - 0.006, abs(fract(la / 0.785 + 0.5) - 0.5) * 0.785 * length(lp.xz) - 0.006);\n  r = rmU(r, vec2f(max(cage, -lp.y - 0.12), 17.0));\n  r = rmU(r, vec2f(sdCyl(lp, 0.006, 0.1, 1.0), 17.0));\n  return r;\n}\n"}
export function mount(bridge) {
const {document,window,location,addEventListener,setTimeout,setInterval,requestAnimationFrame} = bridge;
// Generated by tools/tables.mjs: edit that, not this. Glyphs (5 x 7, 64 slots) then words (107).
// Word ids (scene.wgsl uses these numbers; struct TB there must have word: array<vec4u, 107>):
//   0 BAR, 1 HOTEL, 2 RAMEN, 3 OPEN, 4 24H, 5 SUSHI, 6 CLUB, 7 BOWL, 8 TAXI, 9 CAFE, 10 NOODLE, 11 LIVE
//   12 SALE, 13 ARCADE, 14 NEON, 15 DINER, 16 {30}{31}{32}{33}, 17 {34}{35}{36}, 18 P, 19 BOWLING, 20 A, 21 NEW, 22 LIFE, 23 IN
//   24 THE, 25 MOTHER, 26 OF, 27 ALL, 28 COLONIES, 29 DREAMING, 30 THAT, 31 GOOD, 32 OLD, 33 LIFE?, 34 EARTH, 35 TAX
//   36 CREDIT, 37 ORG, 38 HOTBEF1, 39 HEAT, 40 STARS, 41 ARE, 42 CALLING, 43 BREATHE, 44 TOKES, 45 WIN, 46 SPIN, 47 LUCKY
//   48 CLAW, 49 SLOTS, 50 BET, 51 PODS, 52 SLEEP, 53 MORE, 54 LOANS, 55 FAST, 56 BONUS, 57 XR, 58 NOW, 59 HIVE
//   60 TOKE, 61 SPEND, 62 DREAM, 63 PLAY, 64 FREE, 65 2X, 66 BED, 67 LESS, 68 LEAVE, 69 TITAN, 70 GO, 71 HOME
//   72 TO, 73 SHIPS, 74 DAILY, 75 SEATS, 76 LEFT, 77 BOOK, 78 YOUR, 79 FUTURE, 80 IS, 81 PASSAGE, 82 PAID, 83 WORK
//   84 FROM, 85 SIGN, 86 OFF, 87 JOBS, 88 APPROVED, 89 EXO, 90 HIRE, 91 HEAVY, 92 LIFT, 93 LEGAL, 94 TUBE, 95 スノ
//   96 マ, 97 オ, 98 タワ, 99 ムン, 100 コン, 101 セリ, 102 ヤン, 103 {31}ワ, 104 {35}ロ, 105 スノ, 106 マ
const GLYPH_TABLE = new Uint32Array([589284927,0,521715247,0,1041269823,0,521717295,0,1041284159,0,34651199,0,588840497,0,1044517023,0,1041269793,0,588830577,0,589092465,0,1058588223,0,34668095,0,580058687,0,1057520703,0,138547359,0,1058588209,0,145278513,0,599442993,0,581046609,0,1060820799,0,1044517060,0,1041301023,0,1057520159,0,277849377,0,1057520703,0,1058602047,0,138551839,0,1058602559,0,1057521215,0,555305954,3,3364387854,0,312878056,3,2286168002,0,2304414692,1,1145207822,0,1537550666,1,1058964543,0,138553905,0,1058554384,0,134378015,0,0,0,588553521,0,0,0,2217023554,0,139432932,1,2304185332,1,1145181156,0,1058310212,4,3364372545,0,3364538306,0,3364374079,0,1057505823,0,2225699906,7,2290394409,0,138759138,1,312878056,3,136487455,0,581050911,0,1145315856,0,1058588223,0,0,0,0,0,0,0,851969,0,3,0,68094726,8,5,0,67698701,10,5,0,168037387,0,4,0,399382,0,3,0,101584910,7,5,0,17827842,0,4,0,135400193,0,4,0,118685711,0,4,0,67436546,0,4,0,51055370,1032,6,0,68224776,0,4,0,67633166,0,4,0,134400,1027,6,0,168494090,0,4,0,67766019,13,5,0,555753246,0,4,0,2368290,0,3,0,12,0,1,0,135400193,2427399,7,0,0,0,1,0,1180682,0,3,0,67438344,0,4,0,2567,0,2,0,263695,0,3,0,101649161,3332,6,0,1291,0,2,0,526336,0,3,0,185076482,235144970,8,0,265475,621414153,8,0,251659791,0,4,0,51055397,0,4,0,198667,0,3,0,67438344,40,5,0,252510212,6,5,0,1245199,0,3,0,50597122,3847,6,0,2428171,0,3,0,17763078,1377540,7,0,251659270,0,4,0,218107662,14,5,0,265472,0,3,0,134742018,2427399,7,0,265473,263695,7,0,69864207,14,5,0,657170,0,3,0,168233998,0,4,0,704778248,38,5,0,301991938,0,4,0,252381198,14,5,0,984065,0,3,0,235080460,0,4,0,67373070,12,5,0,67963657,0,4,0,167774984,14,5,0,252575749,0,4,0,269093633,14,5,0,3347,0,2,0,1182474,0,3,0,68224774,0,4,0,69864207,0,4,0,168037390,3,5,0,265475,9,5,0,637536268,0,4,0,67374341,0,4,0,4886,0,2,0,197633,0,3,0,235799560,0,4,0,285213704,4,5,0,984847,10,5,0,2853,0,2,0,67701510,0,4,0,2831,0,2,0,201786894,14,5,0,134676483,38,5,0,251659278,14,5,0,251986952,0,4,0,705366785,0,4,0,219155238,0,4,0,269422597,1037,6,0,3591,0,2,0,235798540,271616,7,0,50790412,0,4,0,705497874,0,4,0,151719173,0,4,0,170198798,0,4,0,328971,0,3,0,234949415,0,4,0,218893312,50598155,8,0,725764,0,3,0,67962630,0,4,0,285213702,38,5,0,251987720,0,4,0,2425864,8,5,0,67178511,0,4,0,15162,0,2,0,57,0,1,0,56,0,1,0,13106,0,2,0,12592,0,2,0,12596,0,2,0,13877,0,2,0,12599,0,2,0,13087,0,2,0,15395,0,2,0,15162,0,2,0,57,0,1,0]);

// GENERATED by drift-city/tools/gen-design.mjs from drift-city/src/design/landmarks.json. Do not edit: edit the JSON.
const DESIGN = {"hall":{"block":[3,-4],"top":96,"maxDist":14000},"hive":{"blocksX":[2,4],"blocksZ":[5,6],"centre":[728,1248],"top":240,"boundTop":272},"fab":{"block":[5,5],"top":110,"boundTop":124},"spire":{"block":[0,-1]},"beamDir":[-0.3215206485222377,0.9186304243492507,0.22965760608731267],"fabW":[1144,1144]};

const C = 26, HALF = 13, BIG = 208, NC = 96, NW = 768, LW = NW * C;

function hsh(x, y, k) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h & 0xffffff) / 16777216;
}
function vnoise(px, py, k) {
  const ix = Math.floor(px), iy = Math.floor(py);
  const fx = px - ix, fy = py - iy;
  const wx = fx * fx * (3 - 2 * fx), wy = fy * fy * (3 - 2 * fy);
  const a = hsh(ix, iy, k), b = hsh(ix + 1, iy, k), c = hsh(ix, iy + 1, k), d = hsh(ix + 1, iy + 1, k);
  const m0 = a + (b - a) * wx, m1 = c + (d - c) * wx;
  return m0 + (m1 - m0) * wy;
}
function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
// The world is a torus of NW x NW blocks (about 20 km across) with the city in the middle. Block indices wrap
// to [-384, 383] so the seam runs through the wild land, and every static feature repeats exactly across it.
function wrapS(i) { return ((((i + 384) % NW) + NW) % NW) - 384; }
function wrapN(i, n) { const h = n >> 1; return ((((i + h) % n) + n) % n) - h; }
function wrapP(x) { return x - LW * Math.round(x / LW); }
// value noise on a lattice of spacing s metres that repeats over the world
function pvn(x, z, s, k) {
  const n = Math.round(LW / s);
  const px = x / s, pz = z / s;
  const ix = Math.floor(px), iz = Math.floor(pz);
  const fx = px - ix, fz = pz - iz;
  const wx = fx * fx * (3 - 2 * fx), wz = fz * fz * (3 - 2 * fz);
  const x0 = ((ix % n) + n) % n, z0 = ((iz % n) + n) % n, x1 = (x0 + 1) % n, z1 = (z0 + 1) % n;
  const a = hsh(x0, z0, k), b = hsh(x1, z0, k), c = hsh(x0, z1, k), d = hsh(x1, z1, k);
  const m0 = a + (b - a) * wx, m1 = c + (d - c) * wx;
  return m0 + (m1 - m0) * wz;
}
function cityDist(x, z) { return Math.hypot(wrapP(x), wrapP(z)); }
// Current landing site: dryness and elevation offsets, a noise offset so each site differs, a landform at the
// local origin (1 impact crater, 2 cryovolcano) and whether the city is here.
// Titan is one fixed function of absolute position. Local coordinates (x east, z south, metres) sit on a tangent
// frame at an anchor point on the sphere; REG.ox/oz is where the local origin is relative to the anchor, and
// REG.cx/cz the centre of the 20 km window that the GPU terrain texture holds. Storage wraps every 20 km, so each
// stored point stands for the copy of itself nearest the window centre, and the window follows the camera.
const REG = { city: 1, ox: 0, oz: 0, cx: 0, cz: 0 };
// the anchor starts at Drift city (58 N, 318 W), so everything computed while the page loads is already in place
const GEO = (() => {
  const f = 58 * Math.PI / 180, l = 42 * Math.PI / 180;
  const U = [Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)], E = [-Math.sin(l), 0, Math.cos(l)];
  const N = [E[1] * U[2] - E[2] * U[1], E[2] * U[0] - E[0] * U[2], E[0] * U[1] - E[1] * U[0]];
  return { E, U, N, feats: [] };
})();
const TITAN_RM = 2575000;
function repX(x) { return REG.cx + wrapP(x - REG.cx); }
function repZ(z) { return REG.cz + wrapP(z - REG.cz); }
// The city's shape: a core about 3.4 km across round the origin, and the harbour arm, a strip 760 m wide running
// north-east from the core to the shore of Kraken Mare. citySdf is negative inside (a union of a disc and a capsule);
// cityR is written so that cityDist - cityR = citySdf, which every "am I in the city, how far past its edge" test
// already uses. Mirrored in scene.wgsl and fallback.js.
const CITY_CORE = 1700, CITY_ARM = [3300, -3300], CITY_ARM_W = 380;
function citySdf(x, z) {
  const px = wrapP(x), pz = wrapP(z);
  const core = CITY_CORE + 380 * (pvn(x, z, 1248, 201) - 0.5) + 200 * (pvn(x, z, 624, 202) - 0.5);
  const ax = CITY_ARM[0], az = CITY_ARM[1], t = Math.max(0, Math.min(1, (px * ax + pz * az) / (ax * ax + az * az)));
  return Math.min(Math.hypot(px, pz) - core, Math.hypot(px - ax * t, pz - az * t) - CITY_ARM_W);
}
function cityR(x, z) {
  if (!REG.city || Math.hypot(repX(x) + REG.ox, repZ(z) + REG.oz) > 14000) return -1e9;
  return cityDist(x, z) - citySdf(x, z); }
// 3D value noise on the sphere, for the irregular edges of the large features
function gn3(x, y, z, k) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const wx = fx * fx * (3 - 2 * fx), wy = fy * fy * (3 - 2 * fy), wz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hsh(a + c * 7919, b, k), m = (a, b, t) => a + (b - a) * t;
  const a0 = m(h(ix, iy, iz), h(ix + 1, iy, iz), wx), b0 = m(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), wx);
  const c0 = m(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), wx), d0 = m(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), wx);
  return m(m(a0, b0, wy), m(c0, d0, wy), wz);
}
// Large-scale geography at an absolute point (metres from the anchor): [dryness shift, elevation shift, added height,
// dune strength]. Features are real ones at true size: seas as basins, dune belts, Xanadu's uplands, bright plains,
// crater rims, the Sotra pit beside Doom Mons, and the polar lake fields.
function geoN(ax, az) {
  const R0 = TITAN_RM, U = GEO.U, E = GEO.E, N = GEO.N;
  const nx = U[0] * R0 + E[0] * ax - N[0] * az, ny = U[1] * R0 + E[1] * ax - N[1] * az, nz = U[2] * R0 + E[2] * ax - N[2] * az;
  const l = Math.hypot(nx, ny, nz);
  return [nx / l, ny / l, nz / l];
}
function geoField(n) {
  const out = [0, 0, 0, 0];
  if (!GEO.feats.length) return out;
  const R0 = TITAN_RM, nx = n[0], ny = n[1], nz = n[2];
  const wob = (gn3(nx * 64 + 1000, ny * 64 + 1000, nz * 64 + 1000, 460) - 0.5) * 0.3;
  for (const f of GEO.feats) {
    const k = 2 * R0 * Math.asin(Math.min(Math.hypot(nx - f[0], ny - f[1], nz - f[2]) * 0.5, 1)) / f[3];
    if (k > 1.6) continue;
    const t = f[4];
    if (t === 1) { const q = sstep(1.0, 0.8, k + wob); out[1] -= 0.3 * q; out[0] -= 0.05 * q; }
    else if (t === 3) { const q = sstep(1.1, 0.85, k + wob); out[0] += 0.3 * q; out[1] += 0.02 * q; out[3] = Math.max(out[3], q); }
    else if (t === 4) out[1] += 0.2 * sstep(1.1, 0.8, k + wob);
    else if (t === 5) { const q = sstep(1.1, 0.8, k + wob); out[1] += 0.07 * q; out[0] += 0.05 * q; }
    else if (t === 6) { const hr = Math.min(700, Math.max(150, 0.012 * f[3])); out[2] += hr * Math.exp(-(((k - 1) / 0.1) ** 2)) - 0.7 * hr * sstep(1.0, 0.8, k) + 0.3 * hr * Math.exp(-Math.max(k - 1, 0) / 0.35) * sstep(0.95, 1.05, k); }
    else if (t === 7) out[2] -= 1700 * sstep(1.05, 0.7, k);
    else if (t === 8) out[2] += 1450 * Math.exp(-k * k * 2.5);
  }
  const pl = sstep(0.87, 0.93, Math.abs(ny));
  if (pl > 0) { const lk = pl * sstep(0.58, 0.64, gn3(nx * 171 + 1000, ny * 171 + 1000, nz * 171 + 1000, 470)); out[1] -= 0.25 * lk; out[0] -= 0.1 * pl; }
  return out;
}
// one possible oasis per 1248 m square of desert
function oasisAt(x, z) {
  const S = 1248, gx = Math.floor(x / S), gz = Math.floor(z / S), hx = ((gx % 16) + 16) % 16, hz = ((gz % 16) + 16) % 16;
  if (hsh(hx, hz, 233) > 0.35) return [1e9, 0];
  const ox = (gx + 0.3 + 0.4 * hsh(hx, hz, 234)) * S, oz = (gz + 0.3 + 0.4 * hsh(hx, hz, 235)) * S;
  return [Math.hypot(x - ox, z - oz), 8 + 26 * pvn(ox, oz, 2496, 231)];
}
function biomeW(dry, elev) {
  const sea = sstep(0.40, 0.34, elev), mnt = sstep(0.60, 0.70, elev), mid = Math.max(0, 1 - sea - mnt);
  const des = sstep(0.56, 0.63, dry), bad = sstep(0.46, 0.52, dry) * (1 - des);
  const swp = sstep(0.40, 0.34, dry) * sstep(0.52, 0.45, elev), fo = Math.max(0, 1 - des - bad - swp);
  return { sea, mnt, mid, des, bad, swp, fo };
}
// Terrain at a point: [ground height, water level (-100 = none), dryness, elevation]. The GPU builds the same
// values per block corner (terrBuild) and draws the bilinear surface between them.
function terrainAt(xIn, zIn) {
  const x0 = repX(xIn), z0 = repZ(zIn), x = x0, z = z0;
  // everything below is sampled at the absolute point on the sphere, so a place looks the same from any anchor
  const nv = geoN(x0 + REG.ox, z0 + REG.oz);
  const g = geoField(nv);
  const qx = nv[0] * TITAN_RM, qy = nv[1] * TITAN_RM, qz = nv[2] * TITAN_RM, northM = Math.asin(nv[1]) * TITAN_RM;
  const tn = (S, k) => 0.5 + (gn3(qx / S + 20000, qy / S + 20000, qz / S + 20000, k) - 0.5) * 1.17;
  const dry = tn(4992, 203) * 0.65 + tn(2496, 204) * 0.35 + g[0];
  const elev = tn(4992, 205) * 0.6 + tn(2496, 206) * 0.3 + tn(1248, 207) * 0.1 + g[1];
  const edge = sstep(0, 1, (cityDist(x0, z0) - cityR(x0, z0)) / 1400);
  if (edge <= 0) return [0, -100, dry, elev];
  const w = biomeW(dry, elev);
  let H = 0, W = -100;
  if (w.sea > 0) { H += w.sea * (-6 - 34 * tn(1248, 260)); if (w.sea > 0.02) W = 0; }
  if (w.mnt > 0) {
    let m = 0, a = 1;
    for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(tn(1248 / (1 << i), 210 + i) * 2 - 1); m += n * n * a; a *= 0.5; }
    m /= 1.9375;
    H += w.mnt * (40 + 760 * m * m);
  }
  if (w.mid > 0) {
    let hm = 0;
    if (w.fo > 0) { const f = tn(1248, 240) * 0.6 + tn(624, 241) * 0.3 + tn(312, 242) * 0.1; hm += w.fo * (6 + 70 * f * f); }
    if (w.des > 0) {
      const d = Math.sin(northM * 0.0242 + 6 * tn(1248, 230));
      let hd = 8 + 26 * tn(2496, 231) + 14 * (0.5 + 0.5 * d) * (0.5 + 0.5 * d) * tn(624, 232);
      if (w.des * w.mid > 0.5 && edge > 0.99) {
        const oa = oasisAt(x0, z0);
        if (oa[0] < 110) { hd = oa[1] - 3.5 + (hd - oa[1] + 3.5) * sstep(30, 100, oa[0]); if (oa[0] < 70) W = Math.max(W, oa[1] - 1.2); }
      }
      hm += w.des * hd;
    }
    if (w.bad > 0) {
      const b = tn(624, 220) * 0.57 + tn(312, 221) * 0.29 + tn(156, 222) * 0.14;
      const tb = b * 7, fl = Math.floor(tb);
      hm += w.bad * (15 + 190 * (fl + sstep(0.75, 0.95, tb - fl)) / 7);
    }
    if (w.swp > 0) { hm += w.swp * (0.6 + 2.2 * tn(156, 250) * tn(624, 251)); if (w.swp * w.mid > 0.35) W = Math.max(W, 1.4); }
    H += w.mid * hm;
  }
  // methane rivers: a meandering contour of large-scale noise on the sphere, about 150 m wide, carved into the land
  // and filled with liquid (dry channels in deserts); none in mountain cores or out at sea
  // distance to the centreline is the noise value over its gradient, so the channel keeps a steady width
  const rvAt = (ox, oy, oz) => gn3((qx + ox) / 6000 + 20000, (qy + oy) / 6000 + 20000, (qz + oz) / 6000 + 20000, 480) * 1.17 + (gn3((qx + ox) / 1500 + 20000, (qy + oy) / 1500 + 20000, (qz + oz) / 1500 + 20000, 481) - 0.5) * 0.14 - 0.585 + 0.5 * 0.17;
  const r0 = rvAt(0, 0, 0), rv0 = Math.abs(r0);
  if (rv0 < 0.06 && edge > 0.99) {
    const gx = rvAt(40, 0, 0) - r0, gy = rvAt(0, 40, 0) - r0, gz = rvAt(0, 0, 40) - r0;
    const dm = rv0 / Math.max(Math.hypot(gx, gy, gz) / 40, 1e-7);
    const ch = sstep(55, 18, dm) * (1 - sstep(0.2, 0.5, w.mnt)) * (1 - sstep(0.3, 0.6, w.sea));
    if (ch > 0) {
      if (w.des < 0.5 && ch > 0.4 && H < 40) W = Math.max(W, H - 1.8);
      H -= 5 * ch;
    }
  }
  // Titan's great dune fields: ridges up to about 90 m high and 2.4 km apart, running east to west
  if (g[3] > 0 && w.des > 0) H += 90 * g[3] * w.des * w.mid * Math.pow(0.5 + 0.5 * Math.sin(northM * 0.002618 + 3 * tn(5000, 471)), 2.5);
  return [edge * H + g[2], edge > 0.01 ? W : -100, dry, elev];
}
// the drawn surface: bilinear between block-corner values, as on the GPU
const vtxCache = new Map();
function vtxSurf(i, j) {
  const key = wrapS(i) * 1000 + wrapS(j);
  let v = vtxCache.get(key);
  if (v === undefined) {
    const t = terrainAt(i * C, j * C);
    v = Math.max(t[0], t[1]);
    if (vtxCache.size > 60000) vtxCache.clear();
    vtxCache.set(key, v);
  }
  return v;
}
function terrSurfAt(x, z) {
  const gx = x / C, gz = z / C, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  const a = vtxSurf(ix, iz), b = vtxSurf(ix + 1, iz), c = vtxSurf(ix, iz + 1), d = vtxSurf(ix + 1, iz + 1);
  const m0 = a + (b - a) * fx, m1 = c + (d - c) * fx;
  return m0 + (m1 - m0) * fz;
}
// tree cover in the wild land, from the biome (same rule as treeParams on the GPU)
function wildTreeDens(H, W, dry, elev, x, z) {
  if (W > H - 0.3) return 0;
  const w = biomeW(dry, elev);
  let d = w.mnt * 0.75 * sstep(440, 330, H) + w.mid * (w.fo * 0.8 + w.swp * 0.45 + w.bad * 0.06 + w.des * 0.03) + w.sea * 0.1 * sstep(1, 4, H);
  if (w.des > 0.3) { const oa = oasisAt(x, z); if (oa[0] < 120) d = Math.max(d, 0.9 * sstep(120, 70, oa[0])); }
  return d;
}
// Districts, laid out by hand so the city has a geography you can learn. From the centre: the financial core, with
// the neon strip along the main east-west avenue through it; then by compass bearing, the old town round the
// Assembly Hall (north-east), the dorms (south-east), Chinatown (south-west) and the crystal gardens (north-west);
// the industrial works and then the spaceport along the harbour arm to the shore. Borders wobble a little.
// Ids: 0 financial core, 1 neon strip, 2 old town, 3 Chinatown, 4 industrial, 5 spaceport, 6 dorms, 7 crystal gardens.
function zoneAt(cx, cz) {
  const x = (cx + 0.5) * C, z = (cz + 0.5) * C, px = wrapP(x), pz = wrapP(z), r = Math.hypot(px, pz);
  const ax = CITY_ARM[0], az = CITY_ARM[1], t = Math.max(0, Math.min(1, (px * ax + pz * az) / (ax * ax + az * az)));
  if (Math.hypot(px - ax * t, pz - az * t) < CITY_ARM_W + 80 && r > CITY_CORE * 0.9) return t < 0.72 ? 4 : 5;
  if (Math.abs(pz - 40) < 95 && Math.abs(px) < 1250) return 1;
  if (r < 480 + 120 * (pvn(x, z, 624, 211) - 0.5)) return 0;
  const b = ((Math.atan2(px, -pz) * 180 / Math.PI) + 360 + 50 * (pvn(x, z, 624, 210) - 0.5)) % 360;
  return b < 115 ? 2 : b < 205 ? 6 : b < 290 ? 3 : 7;
}
// Landmarks are placed, not scattered: one Lumen pyramid and one ringed spire in the financial core, one plain
// megatower over the dorms (big-block coordinates, 8 x 8 cells). Mirrored in scene.wgsl (giantHasW, the ring).
// the landmarks' places and heights: src/design/landmarks.json, as DESIGN (src/gen/design.js, written by tools/gen-design.mjs)
const PYRAMID_CELL = [-6, -3], PAGODA_CELL = [-35, 16], SPIRE_BLOCK = DESIGN.spire.block, GIANT_BLOCKS = [DESIGN.spire.block];
// The Hive: the cattle-class pod block, a patched, hulking castle 620 x 420 m and 240 m tall on the dorms' outer edge,
// looming over the nicer city. Big blocks x 2..4, z 5..6 (centre HIVE_C); mirrored as isHive and hiveSDF in scene.wgsl.
const HIVE_C = DESIGN.hive.centre, HIVE_H = DESIGN.hive.top;
function hiveHas(bx, bz) { const wx = wrapN(bx, 96), wz = wrapN(bz, 96), H = DESIGN.hive; return !!REG.city && wx >= H.blocksX[0] && wx <= H.blocksX[1] && wz >= H.blocksZ[0] && wz <= H.blocksZ[1]; }
// its silhouette for the distant skyline: plinth, body, corner towers and the off-centre keep (local metres)
function hiveTopAt(lx, lz) {
  const ax = Math.abs(lx), az = Math.abs(lz);
  if ((ax > 217 && ax < 293 && az > 112 && az < 188) || (Math.abs(lx + 40) < 60 && Math.abs(lz - 10) < 50)) return HIVE_H;
  if (ax < 270 && az < 170) return 190;
  return ax < 300 && az < 196 ? 60 : 0;
}
// The pod fab: where the Hive's capsule homes are made, on big block (5, 5) beside it, powered by a beam from an orbital
// power station (the receiver cup tops a 100 m tower). Mirrored as isFab / fabSDF / beamFx in scene.wgsl.
const FAB_C = DESIGN.fabW, FAB_H = DESIGN.fab.top;
// the beam comes down from the station along this direction (unit vector, pointing up the beam)
const BEAM_DIR = DESIGN.beamDir;
// The Warmhouse: a 170 m bubble of warm Earth air that floats over the west edge of the city, tethered at four points.
// Mirrored as bubbleC / bubbleSDF / bubbleFx in scene.wgsl (keep the drift the same). Why it floats: the skill, "Warmhouse".
const BUB_R = 170;
function bubbleAt(t) { return [-1650 + 9 * Math.sin(t * 0.031), 300 + 5 * Math.sin(t * 0.047), 520 + 7 * Math.cos(t * 0.027)]; }
const BUB_C = bubbleAt(0);
function fabHas(bx, bz) { return !!REG.city && wrapN(bx, 96) === DESIGN.fab.block[0] && wrapN(bz, 96) === DESIGN.fab.block[1]; }
function fabTopAt(lx, lz) { return Math.abs(lx) < 14 && Math.abs(lz) < 14 ? FAB_H : 26; }
// Hillside letters spelling DRIFT CITY on the first hill north of the city, facing it.
const SIGN = (() => {
  for (const dir of [-1, 1]) for (const x0 of [0, -20, 20, -40, 40, -60, 60]) {
    const r0 = cityR(x0 * C, dir * 6000);
    for (let d = r0 + 250; d < r0 + 3500; d += C) {
      const z = dir * d;
      let ok = true, hs = 1e9, hl = -1e9;
      for (let k = -3; k <= 2 && ok; k++) {
        const t = terrainAt((x0 + k + 0.5) * C, z);
        if (t[1] > t[0] - 1 || t[0] < 12) ok = false;
        hs = Math.min(hs, t[0]); hl = Math.max(hl, t[0]);
      }
      if (ok && hl - hs < 16) {
        const zc = (Math.floor(z / C) + 0.5) * C;
        let base = -1e9;
        for (let x = (x0 - 3) * C; x <= (x0 + 2) * C; x += 4) for (const dz of [-2, 0, 2]) base = Math.max(base, terrainAt(x, zc + dz)[0]);
        return { cz: wrapS(Math.floor(z / C)), cx0: x0 - 3, face: -dir, base: base + 2 };
      }
    }
  }
  return null;
})();
const EGG_TOP = { 1: 30, 2: 9, 3: 6, 4: 5, 5: 14, 6: 22, 7: 17, 8: 4, 9: 2.5, 10: 3.5, 11: 7, 12: 15, 15: 21, 17: 8, 18: 7, 19: 14, 20: 4 };
// The story's stone circle, on a rise north-north-east of the city, and the treehouse in the forest below it:
// placed, so the fliers' bearing in the story points at them. Nowhere else has either.
const STONES_AT = [1162, -3194], TREEHOUSE_AT = [1436, -3946];
function wildEgg(cx, cz, t, relief, x, z) {
  if (cx === wrapS(Math.floor(STONES_AT[0] / C)) && cz === wrapS(Math.floor(STONES_AT[1] / C))) return 3;
  if (cx === wrapS(Math.floor(TREEHOUSE_AT[0] / C)) && cz === wrapS(Math.floor(TREEHOUSE_AT[1] / C))) return 7;
  if (hsh(cx, cz, 400) > 0.0025 || relief > 6) return 0;
  const k = hsh(cx, cz, 401), H = t[0], W = t[1], w = biomeW(t[2], t[3]);
  if (W > H + 0.3) {
    const depth = W - H;
    if (W === 0 && depth > 15) return k < 0.6 ? 11 : 0;
    if (depth > 2.5 && depth < 12) return k < 0.4 ? 10 : 0;
    if (W > 1 && depth < 1.2) return 9;
    return 0;
  }
  if (w.sea > 0.3 && H < 12) return k < 0.4 ? 1 : k < 0.7 ? 2 : k < 0.9 ? 18 : 0;
  if (w.mnt > 0.6) return H > 420 ? (k < 0.55 ? 4 : 20) : (k < 0.4 ? 17 : 0);
  if (w.des * w.mid > 0.5) { const oa = oasisAt(x, z); if (oa[0] < 130) return 9; return k < 0.35 ? 8 : k < 0.6 ? 19 : k < 0.75 ? 15 : 0; }
  if (w.bad * w.mid > 0.5) return k < 0.45 ? 5 : k < 0.75 ? 15 : 0;
  if (w.swp * w.mid > 0.5) return k < 0.4 ? 17 : 0;
  return k < 0.55 ? 6 : k < 0.9 ? 17 : 0;
}
function wildCell(o, cx, cz, ccx, ccz, lite) {
  o.wild = true; o.typ = 5; o.h = 0; o.offx = 0; o.offz = 0; o.top = 0; o.treeTop = 0;
  if (lite) return o;
  const tc = terrainAt(ccx, ccz);
  let hmax = -1e9, hmin = 1e9, dmax = wildTreeDens(tc[0], tc[1], tc[2], tc[3], ccx, ccz);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const t = terrainAt((cx + i) * C, (cz + j) * C), sf = Math.max(t[0], t[1]);
    hmax = Math.max(hmax, sf); hmin = Math.min(hmin, sf);
    dmax = Math.max(dmax, wildTreeDens(t[0], t[1], t[2], t[3], (cx + i) * C, (cz + j) * C));
  }
  if (dmax > 0.02) o.treeTop = hmax + 26;
  let egg = 0;
  if (REG.city && SIGN && cz === SIGN.cz && cx >= SIGN.cx0 && cx < SIGN.cx0 + 5) { egg = 12; o.v = (cx - SIGN.cx0) / 16 + (SIGN.face > 0 ? 0.5 : 0); }
  else egg = wildEgg(cx, cz, tc, hmax - hmin, ccx, ccz);
  if (egg) { o.typ = 14; o.egg = egg; o.h = egg === 12 ? SIGN.base : Math.max(tc[0], tc[1]); o.top = Math.max(o.h, hmax) + EGG_TOP[egg]; o.treeTop = 0; }
  return o;
}

function forestF(x, z) { return sstep(0.5, 0.66, vnoise(x / 260, z / 260, 7) * 0.7 + vnoise(x / 90, z / 90, 8) * 0.3); }
function treeDens(x, z) { return sstep(0.12, 0.55, forestF(x, z)); }
// the Assembly Hall stands on one giant cell about 1 km south-east of the centre
function hallAt(bx, bz) { const H = DESIGN.hall; return REG.city && wrapN(bx, 96) === H.block[0] && wrapN(bz, 96) === H.block[1] && Math.hypot(repX((bx + 0.5) * BIG) + REG.ox, repZ((bz + 0.5) * BIG) + REG.oz) < H.maxDist; }
function giantHas(bx, bz) {
  if (hallAt(bx, bz) || hiveHas(bx, bz) || fabHas(bx, bz)) return true;
  const wx = wrapN(bx, 96), wz = wrapN(bz, 96);
  return REG.city && GIANT_BLOCKS.some((g) => g[0] === wx && g[1] === wz);
}
function giantH(bx, bz) { return hallAt(bx, bz) ? DESIGN.hall.top : hiveHas(bx, bz) ? HIVE_H : fabHas(bx, bz) ? FAB_H : 150 + 110 * hsh(wrapN(bx, 96), wrapN(bz, 96), 21); }

function computeBase(cx0, cz0, lite) {
  const cx = wrapS(cx0), cz = wrapS(cz0);
  const ccx = (cx + 0.5) * C, ccz = (cz + 0.5) * C;
  const r0 = hsh(cx, cz, 1), r1 = hsh(cx, cz, 2), r2 = hsh(cx, cz, 3), r3 = hsh(cx, cz, 4), r4 = hsh(cx, cz, 5);
  let v = hsh(cx, cz, 6);
  const s = hsh(cx, cz, 7);
  let wx = 5 + 3.5 * r2, wz = 5 + 3.5 * r3;
  const o = { typ: 5, roof: 0, fl: 0, h: 0, top: 0, wx, wz, offx: (r3 - 0.5) * 2 * (9 - wx), offz: (r4 - 0.5) * 2 * (9 - wz), v, s, treeTop: 0, egg: 0, zone: 0, wild: false };
  if (cityDist(ccx, ccz) > cityR(ccx, ccz) - 13) return wildCell(o, cx, cz, ccx, ccz, lite);
  const zone = zoneAt(cx, cz);
  o.zone = zone;
  const fin = (fl) => { o.fl = fl | (zone << 15); if (o.typ !== 4 && o.typ !== 5 && o.typ !== 6 && o.top < 5.6) o.top = 5.6; return o; };
  if (!lite) {
    let dmax = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) dmax = Math.max(dmax, treeDens(cx * C - 5 + i * 12, cz * C - 5 + j * 12));
    o.treeTop = dmax > 0.015 ? 17 : 0;
  }
  const bx = Math.floor((cx + 0.5) / 8), bz = Math.floor((cz + 0.5) / 8);
  const ax = cx - bx * 8, az = cz - bz * 8;
  if (hiveHas(bx, bz) || fabHas(bx, bz)) { o.typ = 6; o.treeTop = 0; return fin(0); }
  if (ax >= 1 && ax <= 6 && az >= 1 && az <= 6 && hallAt(bx, bz)) { o.typ = 6; o.treeTop = 0; return fin(0); }
  if ((ax === 3 || ax === 4) && (az === 3 || az === 4) && giantHas(bx, bz)) { o.typ = 6; return fin(0); }
  // the old town's civic axis: an open avenue two cells wide running south from the Assembly Hall along x = 728,
  // walled on both sides by unbroken rows of crowned stone blocks of one height
  if (zone === 2 && cz >= -24 && cz <= -6) {
    if (cx === 27 || cx === 28) { o.typ = 5; o.h = 0; o.top = 0; o.treeTop = 0; return fin(32); }
    if (cx === 26 || cx === 29) {
      o.typ = 1; o.wx = o.wz = 8.8; o.offx = 0; o.offz = 0;
      o.v = 0.5; o.h = 38; o.roof = 1; o.top = 38 + 5 + 0.12 * 38 + 0.5;
      return fin(1024);
    }
  }
  const F = forestF(ccx, ccz);
  if (F > (zone === 7 ? 0.47 : 0.55)) {
    if (r0 < 0.3) { o.typ = 4; o.h = 14 + 24 * r1; o.offx = 0; o.offz = 0; o.top = o.h + 4.5; }
    return fin(0);
  }
  // district set pieces: industrial works, spaceport, corporate pyramids
  if (zone === 4 && r0 < 0.72) {
    o.typ = 9; o.offx = 0; o.offz = 0;
    if (v < 0.22) o.h = 70 + 30 * r1; else if (v < 0.4) o.h = 48 + 12 * r1; else if (v < 0.55) o.h = 50 + 12 * r1; else if (v < 0.75) o.h = 16 + 5 * r1; else o.h = 11 + 3 * r1;
    o.top = o.h + (v >= 0.22 && v < 0.4 ? 17 : 2.5);
    return fin(0);
  }
  if (zone === 5 && r0 < 0.62) {
    o.typ = 10; o.offx = 0; o.offz = 0;
    if (v < 0.28) { o.h = 44 + 22 * r1; o.top = o.h + 4; }
    else if (v < 0.43) { o.h = 0; o.top = 4; }
    else if (v < 0.63) { o.h = 18; o.top = 24; }
    else if (v < 0.78) { o.h = 15; o.top = 17; }
    else if (v < 0.9) { o.h = 20; o.top = 27; }
    else { o.h = 34; o.top = 42; }
    return fin(0);
  }
  if (cx === wrapS(PYRAMID_CELL[0]) && cz === wrapS(PYRAMID_CELL[1])) { o.typ = 13; o.offx = 0; o.offz = 0; o.h = 80; o.top = o.h + 3; return fin(0); }
  const cb = vnoise(ccx / 420, ccz / 420, 9), hb = vnoise(ccx / 310, ccz / 310, 10);
  let pc = 0.02 + 0.14 * cb * cb, po = 0.06 + 0.22 * cb, ph = 0.12 + 0.45 * hb, hs = 1;
  if (zone === 0) { pc *= 0.5; po *= 0.7; ph *= 0.3; hs = 1.35; }
  else if (zone === 1) { pc *= 0.3; po *= 0.4; ph = 0.35; hs = 0.55; }
  else if (zone === 2) { pc *= 0.3; po *= 0.3; ph = 0.72; hs = 0.5; }
  else if (zone === 3) { pc = 0; po = 0; ph = 0.62; hs = 0.6; }
  else if (zone === 4) { pc = 0; po *= 0.3; ph = 0.2; hs = 0.3; }
  else if (zone === 5) { pc *= 0.3; po *= 0.5; ph = 0.1; hs = 0.4; }
  else if (zone === 6) { pc *= 0.2; po *= 0.3; ph = 0.08; }
  else { pc = 0.3; po = 0.3; ph *= 0.5; }
  // crystal towers belong to the crystal gardens; elsewhere they are rare
  if (zone !== 7) pc *= 0.3;
  const h0 = (typ) => typ === 1 ? (v < 0.4 ? 1.06 : 1) : 1;
  if (r0 < 0.07) { o.typ = 0; o.h = 4 + 8 * r1; o.top = o.h + 0.5; }
  else if (r0 < 0.07 + pc) { o.typ = 3; o.h = 16 + 50 * r1 * r1; o.offx = 0; o.offz = 0; o.top = o.h + 0.5; }
  else if (r0 < 0.07 + pc + po) { o.typ = 8; o.h = 26 + 70 * r1 * r1; o.offx = 0; o.offz = 0; o.top = o.h + 4.5; }
  else if (r0 < 0.07 + pc + po + ph) {
    o.typ = 2; o.h = 10 + 16 * r1;
    if (v < 0.45) o.top = o.h + 4 + Math.min(wx, wz) * 0.62 + 2.8;
    else if (v < 0.78) o.top = o.h * 2.2 + 0.5;
    else o.top = o.h + wx * 0.32 + 0.5;
  } else {
    o.typ = 1;
    if (zone === 6) {
      // the dorms: broad residential slabs of capsule homes, where most people are, under their headsets
      v = 0.4 + 0.31 * v; o.v = v;
      wx = 8 + r2; wz = 8 + r3; o.wx = wx; o.wz = wz;
      o.offx = (r3 - 0.5) * 2 * (9 - wx); o.offz = (r4 - 0.5) * 2 * (9 - wz);
      o.h = 45 + 65 * r1;
    } else o.h = Math.max(12, (18 + 130 * r1 * r1 * r1) * hs);
    o.top = o.h * h0(1) + 0.3 + (o.h > 80 ? 15 : 0);
  }
  // districts by their form, not only their signs:
  // Lumen, the financial core: severe. Full-footprint slabs, all tall, one dark-glass style, no crowns, few signs.
  if (zone === 0 && o.typ === 1) {
    wx = wz = 8.6; o.wx = wx; o.wz = wz; o.offx = 0; o.offz = 0;
    v = 0.05 + 0.3 * v; o.v = v;
    o.h = 70 + 50 * r1; o.top = o.h * h0(1) + 0.3 + 15;
  }
  // Chinatown: tight. Low blocks that fill their lots, so the streets between them are alleys.
  if (zone === 3 && (o.typ === 1 || o.typ === 2)) {
    wx = 8.4 + 0.5 * r2; wz = 8.4 + 0.5 * r3; o.wx = wx; o.wz = wz; o.offx = 0; o.offz = 0;
    if (o.typ === 1) { o.h = 12 + 18 * r1; o.top = o.h * h0(1) + 0.3; }
  }
  const crown = zone === 7 ? 0 : 0.1;
  if ((o.typ === 1 && r4 > 0.86 - 0.2 * cb + crown) || (o.typ === 2 && r4 > 0.92 + crown * 0.5)) {
    o.roof = 1;
    if (o.typ === 1) o.top = Math.max(o.top, o.h * h0(1) - 2 + 5 + 0.12 * o.h + 0.5);
    else o.top = Math.max(o.top, o.h * 1.1 + 6.5);
  }
  if (zone === 0 && o.typ === 1) o.roof = 0;
  // the pagoda: one, in the middle of Chinatown
  if (cx === wrapS(PAGODA_CELL[0]) && cz === wrapS(PAGODA_CELL[1])) { o.typ = 11; o.roof = 0; o.h = 0; o.offx = 0; o.offz = 0; o.top = 47; return fin(1); }
  // one landmark per 32 x 32 block region: a pagoda (always in Chinatown) or a lattice tower
  const rgx = Math.floor(cx / 32), rgz = Math.floor(cz / 32);
  if (cx === rgx * 32 + 4 + Math.floor(hsh(rgx, rgz, 140) * 24) && cz === rgz * 32 + 4 + Math.floor(hsh(rgx, rgz, 141) * 24)
      && o.typ <= 2 && (zone === 2 || zone === 0) && hsh(rgx, rgz, 144) < 0.4) {
    // lattice towers only in the old town and the core, and not in every region
    const id = 2;
    o.typ = 11; o.roof = 0; o.h = 0; o.offx = 0; o.offz = 0; o.top = id === 1 ? 47 : 134;
    return fin(id);
  }
  // feature flags: signs, shops and set pieces, dense in the neon district and Chinatown
  const nd = zone === 1 ? 1 : zone === 3 ? 0.85 : zone === 0 ? 0.05 : 0.12 + 0.3 * sstep(0.42, 0.7, vnoise(ccx / 350, ccz / 350, 33));
  let fl = 0;
  const seed = (Math.imul(cx, 7919) + Math.imul(cz, 104729)) | 0;
  const s0 = Math.floor(hsh(seed, 1, 40) * 4);
  const face = (side) => {
    const ax = side < 2, sg = (side & 1) === 0 ? 1 : -1;
    return { wall: (ax ? o.offx : o.offz) + sg * (ax ? o.wx : o.wz), wa: ax ? o.wx : o.wz, wb: ax ? o.wz : o.wx };
  };
  if (o.typ === 1 || o.typ === 2) {
    const twisted = o.typ === 1 && v >= 0.72;
    if (!twisted && hsh(cx, cz, 50) < 0.15 + 0.6 * nd) fl |= 1;
    if (o.typ === 1 && v >= 0.4 && !twisted && o.h < 32 && hsh(cx, cz, 51) < (zone === 1 ? 0.2 : 0.07)) { fl |= 2; o.roof = 0; o.top = o.h + 7.3; }
    if (o.typ === 1 && nd > 0.35 && hsh(cx, cz, 53) < 0.18) fl |= 4;
    if (hsh(cx, cz, 54) < 0.3 + 0.6 * nd) fl |= 1024;
    const fg = face((s0 + 1) % 4), fe = face((s0 + 3) % 4);
    if (o.typ === 1 && !twisted && fg.wa >= 3.5 && fg.wb >= 3 && hsh(cx, cz, 55) < 0.3) fl |= 64;
    if (o.typ === 1 && !twisted && Math.abs(fe.wall) <= 7.45 && fe.wb >= 3 && hsh(cx, cz, 56) < 0.35) fl |= 128;
    if (o.typ === 1 && o.h > 45 && hsh(cx, cz, 57) < 0.3 + 0.5 * nd) fl |= 256;
    if (hsh(cx, cz, 58) < 0.035) fl |= 512;
  }
  if (o.typ === 0) {
    const r = hsh(cx, cz, 52);
    // a Ferris wheel or two on the neon strip; night markets in Chinatown and on the strip
    if (r < 0.25 && zone === 1 && hsh(cx, cz, 59) < 0.12) { fl |= 8; o.top = 19.3; }
    else if (r >= 0.25 && r < 0.6 && (zone === 3 || zone === 1) && hsh(cx, cz, 60) < (zone === 3 ? 0.75 : 0.4)) { fl |= 16; o.top = 2.8; }
    else if (r < 0.8) { fl |= 32; o.top = 0; }
  }
  // small city easter eggs
  let egg = 0;
  const e = hsh(cx, cz, 70);
  if (o.typ === 1 && v < 0.72 && !o.roof && !(fl & 2)) {
    const roofY = o.h * h0(1);
    if (e < 0.014) { egg = 21; o.top = Math.max(o.top, roofY + 1.3); }
    else if (zone === 1 && o.h < 30 && e < 0.08) { egg = 22; o.top = Math.max(o.top, roofY + 7.5); }
    else if ((zone === 5 || zone === 0) && o.h < 60 && e < 0.06) { egg = 23; o.top = Math.max(o.top, roofY + 4.5); }
    else if (o.h > 60 && e > 0.965) egg = 28;
  }
  if (egg === 0 && (zone === 1 || zone === 3) && (fl & 1024) && hsh(cx, cz, 71) < 0.3) egg = 27;
  if (o.typ === 0 && !(fl & 56) && e < 0.4) { egg = (zone === 5 || zone === 0) ? 25 : 24; o.top = Math.max(o.top, egg === 25 ? 22 : 10); }
  if (o.typ === 0 && (fl & 32) && e < 0.45) egg = 26;
  o.egg = egg;
  return fin(fl);
}

// Distant skyline: [body top, half width x, half width z, style = typ + 16 * zone] for one block, or null.
function farInfo(cx, cz) {
  if (!REG.city) return null;
  const w0 = wrapS(cx), z0 = wrapS(cz);
  if (w0 * w0 + z0 * z0 > 292 * 292) return null;
  const o = computeBase(cx, cz, true);
  if (o.wild) return null;
  const st = o.typ + 16 * o.zone, v = o.v;
  switch (o.typ) {
    case 0: return (o.fl & 8) ? [19, 9, 1.5, st] : null;
    case 1: return [o.h * (v < 0.4 ? 1.06 : 1), o.wx, o.wz, st];
    case 2: return [o.h, o.wx, o.wz, st];
    case 3: return [o.h, 3.5, 3.5, st];
    case 4: return [o.h, 6, 6, st];
    case 5: return [14, 12.5, 12.5, st];
    case 6: { const w = wrapS(cx), z = wrapS(cz), bx = Math.floor((w + 0.5) / 8), bz = Math.floor((z + 0.5) / 8); if (hiveHas(bx, bz)) { const t = hiveTopAt((w + 0.5) * C - HIVE_C[0], (z + 0.5) * C - HIVE_C[1]); return t > 0 ? [t, 13, 13, st] : null; } if (fabHas(bx, bz)) return [fabTopAt((w + 0.5) * C - FAB_C[0], (z + 0.5) * C - FAB_C[1]), 13, 13, st]; return [giantH(bx, bz), 13, 13, st]; }
    case 8: return [o.h, 6.5, 6.5, st];
    case 9: return v < 0.22 ? [o.h, 3.5, 3.5, st] : v < 0.4 ? [o.h, 2.5, 2.5, st] : [o.h, v < 0.75 ? 8.5 : 9, v < 0.75 ? 8.5 : 9, st];
    case 10: return v < 0.28 ? [o.h, 3, 3, st] : v < 0.43 ? [2, 9, 9, st] : v < 0.63 ? [18, 9, 6, st] : v < 0.78 ? [15, 9, 9, st] : v < 0.9 ? [20, 5, 5, st] : [34, 3, 3, st];
    case 11: return (o.fl & 3) === 1 ? [44, 6, 6, st] : [130, 2.5, 2.5, st];
    case 13: return [o.h, 5, 5, st];
  }
  return null;
}

const cellCache = new Map();
function clearTerrainCache() { vtxCache.clear(); }
function resetWorldCaches() { vtxCache.clear(); cellCache.clear(); baseCache.clear(); for (let i = 0; i < cellData.length; i += 12) cellData[i] = 1e9; }
const baseCache = new Map();
function baseAt(cx, cz) {
  const key = cx * 100003 + cz;
  let v = baseCache.get(key);
  if (v === undefined) {
    v = computeBase(cx, cz, false);
    if (baseCache.size > 30000) { let n = 0; for (const k of baseCache.keys()) { baseCache.delete(k); if (++n >= 5000) break; } }
    baseCache.set(key, v);
  }
  return v;
}
function walkY(ax, az, axis) { return 14 + 20 * hsh(ax, az, 131 + axis); }
// A skywalk joins two facing towers across a street when both are tall and wide enough there.
function walkOK(a, b, ax, az, axis) {
  if (a.typ !== 1 || b.typ !== 1 || a.v >= 0.72 || b.v >= 0.72 || (a.fl & 2) || (b.fl & 2)) return false;
  if (hsh(ax, az, 132 + axis) > (a.zone === 0 ? 0.8 : 0.5)) return false;
  const y = walkY(ax, az, axis);
  const ha = a.v < 0.4 ? a.h * 0.6 : a.h, hb = b.v < 0.4 ? b.h * 0.6 : b.h;
  if (y + 1.7 > Math.min(ha, hb) - 2) return false;
  if (axis === 0) {
    if (a.offx + a.wx < 8 || b.offx - b.wx > -8) return false;
    return !(a.offz - a.wz > -1.7 || a.offz + a.wz < 1.7 || b.offz - b.wz > -1.7 || b.offz + b.wz < 1.7);
  }
  if (a.offz + a.wz < 8 || b.offz - b.wz > -8) return false;
  return !(a.offx - a.wx > -1.7 || a.offx + a.wx < 1.7 || b.offx - b.wx > -1.7 || b.offx + b.wx < 1.7);
}
function computeCell(cx0, cz0) {
  const cx = wrapS(cx0), cz = wrapS(cz0);
  const o = Object.assign({}, baseAt(cx, cz));
  if (o.wild) { o.fl |= 262144; return o; }
  const xp = wrapS(cx + 1), xm = wrapS(cx - 1), zp = wrapS(cz + 1), zm = wrapS(cz - 1);
  if (walkOK(o, baseAt(xp, cz), cx, cz, 0)) o.fl |= 2048;
  if (walkOK(baseAt(xm, cz), o, xm, cz, 0)) o.fl |= 8192;
  if (walkOK(o, baseAt(cx, zp), cx, cz, 1)) o.fl |= 4096;
  if (walkOK(baseAt(cx, zm), o, cx, zm, 1)) o.fl |= 16384;
  if (o.zone === 3) {
    const china = (b) => !b.wild && b.zone === 3 && b.typ !== 4 && b.typ !== 5 && b.typ !== 6;
    let bits = 0;
    if (china(baseAt(xp, cz))) bits |= 1;
    if (china(baseAt(xm, cz))) bits |= 2;
    if (china(baseAt(cx, zp))) bits |= 4;
    if (china(baseAt(cx, zm))) bits |= 8;
    if (china(o)) { o.egg += 64 * bits; if (bits) o.top = Math.max(o.top, 7.3); }
  }
  if (o.fl & 1) {
    const s0 = Math.floor(hsh((Math.imul(cx, 7919) + Math.imul(cz, 104729)) | 0, 1, 40) * 4);
    if (o.fl & [2048, 8192, 4096, 16384][s0]) o.fl &= ~1;
  }
  return o;
}
function cellAt(cx0, cz0) {
  const cx = wrapS(cx0), cz = wrapS(cz0);
  const key = cx * 100003 + cz;
  let v = cellCache.get(key);
  if (v === undefined) {
    v = computeCell(cx, cz);
    if (cellCache.size > 20000) { let n = 0; for (const k of cellCache.keys()) { cellCache.delete(k); if (++n >= 3000) break; } }
    cellCache.set(key, v);
  }
  return v;
}

function heightAt(x, z, yRef = 1e9) {
  let hgt = Math.max(0, terrSurfAt(x, z));
  const cx = Math.floor(x / C), cz = Math.floor(z / C);
  const lx = x - (cx + 0.5) * C, lz = z - (cz + 0.5) * C;
  const e = HALF - Math.max(Math.abs(lx), Math.abs(lz));
  const cell = cellAt(cx, cz);
  if (cell.wild) {
    if (cell.treeTop > 0) hgt = Math.max(hgt, cell.treeTop);
    if (cell.typ === 14 && e > 2.0) hgt = Math.max(hgt, cell.top);
    return hgt;
  }
  if (e > 3.0) hgt = Math.max(hgt, cell.top);
  if (treeDens(wrapP(x), wrapP(z)) > 0.004) hgt = Math.max(hgt, 19);
  const bx = Math.floor(x / BIG), bz = Math.floor(z / BIG);
  if (giantHas(bx, bz)) {
    const gd = Math.hypot(x - (bx + 0.5) * BIG, z - (bz + 0.5) * BIG);
    const gh = giantH(bx, bz);
    if (gd < 42) hgt = Math.max(hgt, gh + 4);
    else if (gd < 80) hgt = Math.max(hgt, gh * 0.72);
  }
  // skywalks over the street: an obstacle unless the drone is well below them
  if (e <= 3.4) {
    const wl = (ax, az, axis) => { const y = walkY(wrapS(ax), wrapS(az), axis); if (yRef > y - 5.2) hgt = Math.max(hgt, y + 1.8); };
    if (Math.abs(lz) < 1.8) {
      if (lx > 9 && (cell.fl & 2048)) wl(cx, cz, 0);
      if (lx < -9 && (cellAt(cx - 1, cz).fl & 2048)) wl(cx - 1, cz, 0);
    }
    if (Math.abs(lx) < 1.8) {
      if (lz > 9 && (cell.fl & 4096)) wl(cx, cz, 1);
      if (lz < -9 && (cellAt(cx, cz - 1).fl & 4096)) wl(cx, cz - 1, 1);
    }
    // lantern strings across Chinatown streets
    if (((cell.fl >> 15) & 7) === 3 && yRef > 3) hgt = Math.max(hgt, 7.4);
  }
  return hgt;
}

const cellData = new Float32Array(NC * NC * 12);
for (let i = 0; i < NC * NC; i++) { cellData[i * 12] = 16000000; cellData[i * 12 + 1] = 16000000; }
function updateWindow(camCx, camCz) {
  const rowCount = new Int32Array(NC), touched = [];
  for (let dz = -NC / 2; dz < NC / 2; dz++) {
    for (let dx = -NC / 2; dx < NC / 2; dx++) {
      const cx = camCx + dx, cz = camCz + dz;
      const sx = ((cx % NC) + NC) % NC, sz = ((cz % NC) + NC) % NC;
      const i = (sz * NC + sx) * 12;
      if (cellData[i] === cx && cellData[i + 1] === cz) continue;
      const c = cellAt(cx, cz);
      cellData[i] = cx; cellData[i + 1] = cz; cellData[i + 2] = c.typ + 16 * c.roof + 32 * c.fl; cellData[i + 3] = c.treeTop;
      cellData[i + 4] = c.h; cellData[i + 5] = c.top; cellData[i + 6] = c.wx; cellData[i + 7] = c.wz;
      cellData[i + 8] = c.offx; cellData[i + 9] = c.offz; cellData[i + 10] = c.v; cellData[i + 11] = c.egg + c.s * 0.999;
      rowCount[sz]++; touched.push(sx, sz);
    }
  }
  const rows = new Set(), cols = new Set();
  for (let z = 0; z < NC; z++) if (rowCount[z] === NC) rows.add(z);
  for (let k = 0; k < touched.length; k += 2) if (!rows.has(touched[k + 1])) cols.add(touched[k]);
  return { count: touched.length / 2, rows, cols };
}

// ---------- Titan: global map, sky geometry, space flight and navigation ----------
// Titan-fixed frame, kilometres: +Y is the north pole, +X points at the sub-Saturn point (latitude 0, longitude 0).
// Titan is tidally locked and orbits in Saturn's equatorial (ring) plane, so Saturn sits still in the sky of any
// given place and the rings lie in this frame's XZ plane. Longitudes are west, as on Titan maps.
const TR = 2575;
const SAT_D = 1221870;
const SAT_R = 60268;
const DEG = Math.PI / 180;

function llDir(lat, lonW) { const f = lat * DEG, l = -lonW * DEG; return [Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)]; }
function frameAt(u) {
  const lam = Math.atan2(u[2], u[0]);
  const E = [-Math.sin(lam), 0, Math.cos(lam)];
  return { E, U: u, N: cross3(E, u) };
}
// local drone frame: x east, y up, z south
function toTitan(f, v) { return [v[0] * f.E[0] + v[1] * f.U[0] - v[2] * f.N[0], v[0] * f.E[1] + v[1] * f.U[1] - v[2] * f.N[1], v[0] * f.E[2] + v[1] * f.U[2] - v[2] * f.N[2]]; }
function toLocal(f, v) { return [dot3(v, f.E), dot3(v, f.U), -dot3(v, f.N)]; }
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul3(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function len3(a) { return Math.hypot(a[0], a[1], a[2]); }
function slerp3(a, b, t) {
  const d = clampv(dot3(a, b), -1, 1), w = Math.acos(d);
  if (w < 1e-7) return a.slice();
  const s = Math.sin(w), ka = Math.sin((1 - t) * w) / s, kb = Math.sin(t * w) / s;
  return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
}

// Saturn and the moons. Positions are Saturn-centred, on circular orbits in the ring plane (Iapetus inclined);
// the angle is measured from the Saturn-Titan line. Over the minutes of a flight they barely move, so they are fixed.
const SAT_POS = [SAT_D, 0, 0];
const MOONS = [
  { name: "Mimas", a: 185539, th: 40, inc: 0, r: 198, col: [0.64, 0.63, 0.61], glow: 0 },
  { name: "Enceladus", a: 237948, th: 205, inc: 0, r: 252, col: [0.98, 0.99, 1.0], glow: 0 },
  { name: "Tethys", a: 294619, th: 110, inc: 0, r: 531, col: [0.94, 0.92, 0.87], glow: 0 },
  { name: "Dione", a: 377396, th: 300, inc: 0, r: 561, col: [0.8, 0.79, 0.77], glow: 0 },
  { name: "Rhea", a: 527108, th: 64, inc: 0, r: 764, col: [0.3, 1.0, 0.88], glow: 1 },
  { name: "Hyperion", a: 1481010, th: 60, inc: 0, r: 135, col: [1.0, 0.42, 0.62], glow: 1 },
  { name: "Iapetus", a: 3560820, th: 150, inc: 15.5, r: 734, col: [0.7, 0.66, 0.6], glow: 0 },
];
for (const m of MOONS) {
  const t = m.th * DEG;
  m.pos = add3(SAT_POS, [-m.a * Math.cos(t), m.a * Math.sin(m.inc * DEG) * Math.sin(t), m.a * Math.sin(t) * Math.cos(m.inc * DEG)]);
}

// Real Titan regions, with approximate centres and sizes (km). The local terrain around a landing site takes the
// character of its region; craters and the cryovolcano are scaled down to fit the 20 km local area.
const FEATURES = [
  { name: "Kraken Mare", lat: 68, lon: 310, r: 380, type: 1 },
  { name: "Ligeia Mare", lat: 79, lon: 248, r: 200, type: 1 },
  { name: "Punga Mare", lat: 85.1, lon: 339.7, r: 115, type: 1 },
  { name: "Ontario Lacus", lat: -72, lon: 183, r: 70, type: 1 },
  { name: "Xanadu", lat: -12, lon: 100, r: 1700, type: 4 },
  { name: "Shangri-La", lat: -8, lon: 165, r: 1250, type: 3 },
  { name: "Belet", lat: -5, lon: 255, r: 1100, type: 3 },
  { name: "Fensal", lat: 12, lon: 30, r: 850, type: 3 },
  { name: "Aztlan", lat: -12, lon: 35, r: 750, type: 3 },
  { name: "Adiri", lat: -10, lon: 210, r: 420, type: 5 },
  { name: "Tui Regio", lat: -24, lon: 125, r: 330, type: 5 },
  { name: "Hotei Regio", lat: -26, lon: 78, r: 300, type: 5 },
  { name: "Menrva", lat: 19, lon: 87, r: 200, type: 6 },
  { name: "Selk", lat: 7, lon: 199, r: 45, type: 6 },
  { name: "Sinlap", lat: 11, lon: 16, r: 40, type: 6 },
  { name: "Sotra Patera", lat: -14.5, lon: 40, r: 15, type: 7 },
  { name: "Doom Mons", lat: -14.7, lon: 40.4, r: 25, type: 8 },
];
for (const f of FEATURES) f.dir = llDir(f.lat, f.lon);
GEO.feats = FEATURES.map((f) => [f.dir[0], f.dir[1], f.dir[2], f.r * 1000, f.type]);
// a point at a fraction of a feature's radius from its centre, toward a bearing (0 north, 90 east)
function pointNear(lat, lon, km, bearingDeg) {
  const f = frameAt(llDir(lat, lon)), b = bearingDeg * DEG, a = km / TR;
  const dir = norm3(add3(mul3(f.U, Math.cos(a)), mul3(add3(mul3(f.N, Math.cos(b)), mul3(f.E, Math.sin(b))), Math.sin(a))));
  return [Math.asin(dir[1]) / DEG, ((-Math.atan2(dir[2], dir[0]) / DEG) % 360 + 360) % 360];
}
// dryness and elevation offsets that push the local biome mix toward each kind of region
const RTYPE = [
  { dd: 0, de: 0, feat: 0, city: 1 },
  { dd: -0.04, de: -0.15, feat: 0, city: 0 },
  { dd: -0.14, de: -0.05, feat: 0, city: 0 },
  { dd: 0.25, de: 0.03, feat: 0, city: 0 },
  { dd: 0.02, de: 0.2, feat: 0, city: 0 },
  { dd: 0.06, de: 0.08, feat: 0, city: 0 },
  { dd: 0.12, de: 0.05, feat: 1, city: 0 },
  { dd: 0.03, de: 0.06, feat: 2, city: 0 },
  { dd: -0.02, de: 0.04, feat: 0, city: 0 },
];
function regionAt(d) {
  let best = null, bk = 1;
  for (const f of FEATURES) { const k = Math.acos(clampv(dot3(d, f.dir), -1, 1)) * TR / f.r; if (k < bk) { bk = k; best = f; } }
  if (best) return { type: best.type, name: best.name };
  const lat = Math.asin(d[1]) / DEG;
  if (Math.abs(lat) > 62) return { type: 2, name: lat > 0 ? "Northern lake district" : "Southern lake district" };
  return { type: 8, name: "Mid-latitude plains" };
}

const DESTS = [
  { id: "home", name: "Drift city", lat: 58, lon: 318, type: 0, note: "Drift city, about 90 km south of Kraken Mare's shore. Saturn hangs low in the south-west and never moves: Titan always keeps the same face towards it." },
  { id: "kraken", name: "Kraken Mare", at: ["Kraken Mare", 0.9, 200], type: 1, note: "The shore of Kraken Mare, Titan's largest sea of liquid methane and ethane: about 400,000 square km, larger than the Caspian Sea." },
  { id: "ligeia", name: "Ligeia Mare", at: ["Ligeia Mare", 0.9, 180], type: 1, note: "Ligeia Mare: the second largest sea, mostly methane, measured by Cassini's radar at up to about 160 m deep." },
  { id: "punga", name: "Punga Mare", at: ["Punga Mare", 0.9, 180], type: 1, note: "Punga Mare, near the north pole." },
  { id: "lakes", name: "Northern lakes", lat: 74, lon: 120, type: 2, note: "The northern lake district: many methane lakes, a few km to tens of km across, in steep-sided basins." },
  { id: "ontario", name: "Ontario Lacus", at: ["Ontario Lacus", 0.97, 0], type: 1, note: "The north shore of Ontario Lacus, the largest lake in the south. From this far side of Titan, Saturn is never visible." },
  { id: "xanadu", name: "Xanadu", lat: -12, lon: 100, type: 4, note: "Xanadu: a bright, rugged region about 4,000 km across, full of eroded water-ice mountains." },
  { id: "shangrila", name: "Shangri-La", lat: -8, lon: 165, type: 3, note: "Shangri-La: a dark equatorial sea of dunes about 100 m high, a few km apart and hundreds of km long, made of organic grains." },
  { id: "belet", name: "Belet dunes", lat: -5, lon: 255, type: 3, note: "Belet: another great dune sea; the dunes run east to west, shaped by the winds." },
  { id: "huygens", name: "Huygens site", lat: -10.3, lon: 192.3, type: 5, note: "Where the Huygens probe landed on 14 January 2005: a damp plain strewn with rounded pebbles of water ice, where the bright Adiri highlands meet the dunes." },
  { id: "selk", name: "Selk crater", at: ["Selk", 1.0, 0], type: 6, note: "The northern rim of Selk crater, about 90 km across, so the far rim is beyond the horizon. NASA's Dragonfly rotorcraft is due to fly here in the 2030s." },
  { id: "menrva", name: "Menrva crater", at: ["Menrva", 1.0, 0], type: 6, note: "The rim of Menrva, Titan's largest known impact crater, about 400 km across." },
  { id: "sotra", name: "Sotra Patera", at: ["Sotra Patera", 1.0, 300], type: 7, note: "The edge of Sotra Patera, a pit about 1.7 km deep beside the 1.45 km peak Doom Mons: a proposed cryovolcano that erupted water and ammonia." },
  { id: "orbit", name: "Titan orbit", space: 1, note: "1,500 km up. Titan's hazy atmosphere reaches about 600 km; look for the thin blue detached haze layer along the limb." },
  { id: "saturn", name: "Saturn system", space: 2, note: "The Saturn system from above the ring plane. Titan orbits 1.22 million km out, in the plane of the rings, which is why they look edge-on from Titan's surface." },
  { id: "rings", name: "Inside the rings", space: 4, note: "20 m above the B ring, 105,000 km from Saturn's centre. The main rings are about 280,000 km across but mostly only tens of metres thick: countless particles of water ice, from grains to boulders, each on its own orbit. Saturn fills a third of the sky." },
  { id: "clouds", name: "Saturn's cloud tops", space: 5, note: "800 km above Saturn's clouds at 45 degrees north. Winds here reach hundreds of metres per second, stretching the clouds into bands; the rings arch across the southern sky and their shadow falls across the planet." },
  { id: "mimas", name: "Mimas", space: 3, moon: 0, note: "Mimas, 396 km across. The crater Herschel is 130 km wide, a third of the moon's diameter." },
  { id: "enceladus", name: "Enceladus", space: 3, moon: 1, note: "Enceladus, 504 km across and the most reflective body in the Solar System. Jets of water vapour and ice rise from the 'tiger stripe' fractures near its south pole, from an ocean under the ice, and feed Saturn's E ring." },
  { id: "tethys", name: "Tethys", space: 3, moon: 2, note: "Tethys, 1,062 km across: the crater Odysseus is 450 km wide, and the canyon Ithaca Chasma runs about 2,000 km around the moon." },
  { id: "dione", name: "Dione", space: 3, moon: 3, note: "Dione, 1,123 km across. The bright wisps on its trailing side are ice cliffs along fractures, hundreds of metres high." },
  { id: "rhea", name: "Rhea", space: 3, moon: 4, note: "Rhea, 1,527 km across, Saturn's second largest moon: old, heavily cratered ice. In this story it has been made to glow." },
  { id: "hyperion", name: "Hyperion", space: 3, moon: 5, note: "Hyperion, about 360 by 266 by 205 km: so porous that it looks like a sponge, and it tumbles chaotically. It glows here too." },
  { id: "iapetus", name: "Iapetus", space: 3, moon: 6, note: "Iapetus, 1,469 km across: its leading side is as dark as coal and its trailing side bright as snow, and a ridge up to 13 km high runs along its equator." },
];
for (const d of DESTS) if (d.at) { const f = FEATURES.find((x) => x.name === d.at[0]); [d.lat, d.lon] = pointNear(f.lat, f.lon, f.r * d.at[1], d.at[2]); }
const HOME_DEST = DESTS[0];
function destById(id) { return DESTS.find((d) => d.id === id); }

// ---------- navigation state ----------
const NAV = {
  mode: "surface", site: HOME_DEST, siteF: frameAt(llDir(HOME_DEST.lat, HOME_DEST.lon)), siteName: HOME_DEST.name,
  trip: null, space: null, tour: null, sunT: null, sunFrozen: false, sunOverride: null, spaceMix: 0,
  cam: null, heading: null, arrivedAt: -1e9,
};

// Put the local frame's origin at a point on Titan. Nothing about the planet changes: the same function is sampled
// from a new anchor. The city exists in one place only, so it is drawn when the anchor is the city.
function setAnchor(lat, lon, isHome) {
  const f = frameAt(llDir(lat, lon));
  GEO.E = f.E; GEO.U = f.U; GEO.N = f.N;
  REG.ox = 0; REG.oz = 0; REG.cx = 0; REG.cz = 0; REG.city = isHome ? 1 : 0;
  resetWorldCaches();
}

// sun direction in the Titan frame, from the local time-of-day preset at the current site; its declination is kept
// within Saturn's 26.7 degree axial tilt
function sunTitanFromLocal(loc) {
  const s = toTitan(NAV.siteF, loc);
  s[1] = clampv(s[1], -0.44, 0.44);
  return norm3(s);
}

// Camera in the Titan frame from the drone state near the current site
function flatCamTitan() {
  const f = NAV.siteF, cv = cameraVectors();
  const P = add3(mul3(f.U, TR + st.y / 1000), toTitan(f, [st.x / 1000, 0, st.z / 1000]));
  return { P, F: toTitan(f, cv.f), R: toTitan(f, cv.r), Up: toTitan(f, cv.up) };
}
function camBasis(P, F, upHint) {
  const R = norm3(cross3(upHint, F));
  return { P, F, R, Up: cross3(F, R) };
}

function startTrip(dest, opts) {
  if (!NAV.cam) NAV.cam = flatCamTitan();
  const P0 = NAV.cam.P, a0 = Math.max(len3(P0) - TR, 0.05), d0 = norm3(P0);
  let d1, a1, look = null, end = null;
  if (dest.space === 1) {
    // go to where the sun is about 40 degrees up, so the view from orbit is of the day side
    const sT = NAV.sunT || d0;
    const ang = Math.acos(clampv(dot3(sT, d0), -1, 1));
    if (ang > 50 * DEG) d1 = norm3(slerp3(sT, d0, 50 * DEG / ang));
    else d1 = rotAbout(d0, sT, 0.5);
    a1 = 1500;
  } else if (dest.space === 2) {
    end = satViewPos(35, 14, 620000);
    d1 = norm3(end); a1 = len3(end) - TR; look = SAT_POS;
  } else if (dest.space === 4) {
    end = ringPoint(RING_VIEW.r, RING_VIEW.a, RING_VIEW.h);
    d1 = norm3(end); a1 = len3(end) - TR;
    const tg = [-Math.sin(RING_VIEW.a), 0, Math.cos(RING_VIEW.a)];
    look = add3(end, add3(mul3(tg, 1.0), [0, -0.06 * Math.sign(end[1]), 0]));
  } else if (dest.space === 5) {
    const cv = cloudView(45, 800, 0, 0.12);
    end = cv.P; d1 = norm3(end); a1 = len3(end) - TR; look = add3(cv.P, mul3(cv.F, 1000));
  } else if (dest.space === 3) {
    const m = MOONS[dest.moon];
    end = moonViewPos(m);
    d1 = norm3(end); a1 = len3(end) - TR; look = m.pos;
  } else { d1 = llDir(dest.lat, dest.lon); a1 = 0.25; }
  const arc = Math.acos(clampv(dot3(d0, d1), -1, 1)) * TR;
  const aTop = dest.space ? Math.max(a0, a1) : clampv(arc * 0.35, 90, 2500);
  const T = opts && opts.T ? opts.T : 12 + 8 * Math.log10(1 + arc / 20) + 4 * Math.log10(1 + Math.max(a0, a1, aTop) / 100);
  NAV.trip = { dest, d0, d1, a0, a1, aTop, T, t: 0, look, end, switched: dest.space ? true : false, H: NAV.cam.F, F0: NAV.cam.F.slice(), Up0: NAV.cam.Up.slice() };
  NAV.mode = "trip";
  NAV.space = null;
  NAV.sunFrozen = true;
  NAV.trip.quiet = !!(opts && opts.quiet);
  audioDepart();
  if (!NAV.trip.quiet) showHint((dest.space ? "Climbing out to " : "Flying to ") + dest.name + "\u2026", 4000);
}
// a view of a moon from about three of its radii, lit from the Sun's side, with Saturn beyond it where possible
function moonViewPos(m) {
  // the Sun about 65 degrees to one side, so the terminator crosses the disc and craters cast shadows
  const s = NAV.sunT || [0.6, 0.3, 0.7];
  const away = norm3(sub3(m.pos, SAT_POS));
  let side = sub3(away, mul3(s, dot3(away, s)));
  if (len3(side) < 1e-3) side = cross3([0, 1, 0], s);
  if (m.name === "Iapetus") {
    // look square to its orbital motion, so the dark leading and bright trailing halves share the disc
    const rel = sub3(m.pos, SAT_POS), vel = norm3([rel[2], 0, -rel[0]]);
    const d = norm3(sub3(s, mul3(vel, dot3(s, vel))));
    return add3(m.pos, mul3(norm3(add3(mul3(d, 0.9), mul3(norm3(cross3(d, vel)), 0.45))), m.r * 3.4));
  }
  // small moons are seen from relatively farther away, so their size reads; the composition varies per moon
  const k = MOONS.indexOf(m), far = clampv(Math.pow(600 / m.r, 0.35), 0.8, 1.7);
  const up = [0, 0.25 * Math.sin(k * 1.9), 0], sw = 0.3 + 0.25 * Math.cos(k * 2.3);
  return add3(m.pos, mul3(norm3(add3(add3(mul3(s, sw), mul3(norm3(side), 0.9)), add3(up, mul3(away, 0.25)))), m.r * 3.4 * far));
}
// a point in the ring plane's frame: distance from Saturn (km), angle around it, height above the plane (km,
// on the sunlit side)
const RING_VIEW = { r: 105000, a: 3.4, h: 0.02 };
function ringPoint(r, a, h) {
  const side = NAV.sunT && NAV.sunT[1] < 0 ? -1 : 1;
  return [SAT_POS[0] + r * Math.cos(a), h * side, SAT_POS[2] + r * Math.sin(a)];
}
// a viewpoint above Saturn's clouds: latitude (degrees), altitude (km), heading from south (radians), pitch;
// its longitude is chosen so that the Sun is well up
const SAT_RP = 54364;
function satSurfaceR(lat) { const c = Math.cos(lat), s = Math.sin(lat); return 1 / Math.sqrt(c * c / (SAT_R * SAT_R) + s * s / (SAT_RP * SAT_RP)); }
function cloudView(latDeg, alt, yaw, pitch, lon) {
  const lat = latDeg * DEG, s = NAV.sunT || [0.6, 0.3, 0.7];
  const L = lon === undefined ? Math.atan2(s[2], s[0]) + 0.5 : lon;
  const d = [Math.cos(lat) * Math.cos(L), Math.sin(lat), Math.cos(lat) * Math.sin(L)];
  const P = add3(SAT_POS, mul3(d, satSurfaceR(lat) + alt));
  const E = norm3([-Math.sin(L), 0, Math.cos(L)]), N = cross3(E, d), S = mul3(N, -1);
  const H = norm3(add3(mul3(S, Math.cos(yaw)), mul3(E, Math.sin(yaw))));
  const F = norm3(add3(mul3(H, Math.cos(pitch)), mul3(d, Math.sin(pitch))));
  return { P, F, d, lon: L };
}
function satViewPos(azDeg, elDeg, dist) {
  const az = azDeg * DEG, el = elDeg * DEG;
  return add3(SAT_POS, [dist * Math.cos(el) * Math.cos(az), dist * Math.sin(el), dist * Math.cos(el) * Math.sin(az)]);
}

function tripPose(tr) {
  const s = clampv(tr.t / tr.T, 0, 1);
  const la0 = Math.log(tr.a0), la1 = Math.log(tr.a1), lt = Math.log(tr.aTop);
  const hump = Math.max(0, lt - Math.max(la0, la1));
  // the ground at the destination may stand well above the datum: that allowance is added gently near the end
  const alt = Math.exp(la0 + (la1 - la0) * sstep(0, 1, s) + hump * sstep(0, 0.42, s) * sstep(1, 0.58, s)) + (tr.aEnd || 0) * sstep(0.7, 1.0, s);
  const d = norm3(slerp3(tr.d0, tr.d1, sstep(0.1, 0.9, s)));
  let P = mul3(d, TR + alt);
  // far destinations are reached exactly: the last part of the trip closes on the end point
  if (tr.end) { const k = sstep(0.55, 1.0, s); P = add3(mul3(P, 1 - k), mul3(tr.end, k)); }
  let H = sub3(tr.d1, mul3(d, dot3(d, tr.d1)));
  if (len3(H) < 1e-5) H = sub3(tr.H, mul3(d, dot3(d, tr.H)));
  H = norm3(H);
  tr.H = H;
  const dip = Math.acos(TR / (TR + alt));
  const w = sstep(0.8, 3.2, Math.log10(alt + 1e-3));
  const pitch = -(0.1 + (dip + 0.25) * w);
  let F = norm3(add3(mul3(H, Math.cos(pitch)), mul3(d, Math.sin(pitch))));
  // heading out into space, look where we are going (turning early, while the angle is small), then settle on
  // the destination; this never swings the view through a half-turn
  if (tr.end && tr.dest.space >= 2) {
    const toEnd = sub3(tr.end, P);
    if (len3(toEnd) > 1e-3) F = norm3(slerp3(F, norm3(toEnd), sstep(0.02, 0.3, s)));
  }
  if (tr.look) F = norm3(slerp3(F, norm3(sub3(tr.look, P)), sstep(0.5, 0.95, s)));
  if (tr.dest.space === 1) F = norm3(slerp3(F, orbitCam(P).F, sstep(0.5, 1, s)));
  // on the way to the Saturn system, 'up' turns from Titan's local vertical to the ring plane's north
  let upH = tr.dest.space >= 2 ? norm3(slerp3(d, [0, 1, 0], sstep(0.2, 0.8, s))) : d;
  // arriving over Saturn's clouds, 'up' becomes Saturn's local vertical
  if (tr.dest.space === 5) upH = norm3(slerp3(upH, norm3(sub3(tr.end, SAT_POS)), sstep(0.6, 1.0, s)));
  // for the first few seconds, turn gently from wherever we were looking toward the way we are going
  const kT = sstep(0, Math.min(3.5, tr.T * 0.22), tr.t);
  if (kT < 1) { F = norm3(slerp3(tr.F0, F, kT)); upH = norm3(slerp3(tr.Up0, upH, kT)); }
  return { s, alt, camb: camBasis(P, F, upH), d, H };
}
function rotAbout(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), kv = cross3(k, v), kd = dot3(k, v);
  return [v[0] * c + kv[0] * s + k[0] * kd * (1 - c), v[1] * c + kv[1] * s + k[1] * kd * (1 - c), v[2] * c + kv[2] * s + k[2] * kd * (1 - c)];
}
// in orbit, look down and across the sun's direction, so the ground is side-lit and the limb haze catches the light
function orbitHeading(d) {
  const sT = NAV.sunT || [1, 0, 0];
  let h = cross3(d, sub3(sT, mul3(d, dot3(d, sT))));
  if (len3(h) < 1e-4) h = cross3([0, 1, 0], d);
  return norm3(h);
}
function orbitCam(P) {
  const d = norm3(P), H = orbitHeading(d), dist = len3(P);
  const lookDown = clampv(Math.acos(TR / dist) + 0.55, 0.3, 1.5);
  return camBasis(P, norm3(add3(mul3(H, Math.cos(lookDown)), mul3(d, -Math.sin(lookDown)))), d);
}

// Free camera in space: orbit around Titan, or view the Saturn system; drag to swing around, zoom to change distance
function enterSpace(kind, P) {
  if (kind === 5) {
    const rel = sub3(P, SAT_POS), rr = len3(rel);
    const lat = Math.asin(rel[1] / rr);
    NAV.space = { kind, lat, lon: Math.atan2(rel[2], rel[0]), alt: rr - satSurfaceR(lat), yaw: 0, pitch: 0.12 };
    NAV.mode = "space";
    return;
  }
  if (kind === 4) {
    const rel = sub3(P, SAT_POS);
    NAV.space = { kind, r: Math.hypot(rel[0], rel[2]), a: Math.atan2(rel[2], rel[0]), h: Math.abs(P[1]), side: Math.sign(P[1]) || 1, yaw: 0, pitch: -0.06 };
    NAV.mode = "space";
    return;
  }
  if (kind === 1) {
    const d = norm3(P);
    NAV.space = { kind, az: Math.atan2(d[2], d[0]), el: Math.asin(d[1]), dist: len3(P), drift: 0.012 };
  } else {
    const focus = kind === 3 ? MOONS[NAV.trip ? NAV.trip.dest.moon : NAV.spaceMoon].pos : SAT_POS;
    const rel = sub3(P, focus);
    NAV.space = { kind, focus, moon: kind === 3 ? (NAV.trip ? NAV.trip.dest.moon : NAV.spaceMoon) : -1, az: Math.atan2(rel[2], rel[0]), el: Math.asin(rel[1] / len3(rel)), dist: len3(rel), drift: kind === 3 ? 0.02 : 0.004 };
  }
  NAV.mode = "space";
}
function spaceStep(dt, input) {
  const S = NAV.space;
  if (S.kind === 5) {
    S.lon += 0.0015 * dt;
    S.yaw -= input.dx * 1.2 * dt;
    S.pitch = clampv(S.pitch - input.dy * 1.0 * dt, -1.4, 1.4);
    S.alt = clampv(S.alt * Math.exp(input.zoom * dt * 0.8), 150, 300000);
    const cv = cloudView(S.lat / DEG, S.alt, S.yaw, S.pitch, S.lon);
    NAV.cam = camBasis(cv.P, cv.F, cv.d);
    NAV.spaceAlt = len3(cv.P) - TR;
    return;
  }
  if (S.kind === 4) {
    // drift slowly along with the ring particles; drag to look around, zoom to rise or sink toward the ring plane
    S.a += 0.03 / S.r * dt;
    S.yaw -= input.dx * 1.2 * dt;
    S.pitch = clampv(S.pitch - input.dy * 1.0 * dt, -1.45, 1.45);
    S.h = clampv(S.h * Math.exp(input.zoom * dt * 0.8), 0.015, 200);
    const P = [SAT_POS[0] + S.r * Math.cos(S.a), S.h * S.side, SAT_POS[2] + S.r * Math.sin(S.a)];
    const tg = [-Math.sin(S.a), 0, Math.cos(S.a)], rad = [Math.cos(S.a), 0, Math.sin(S.a)];
    const cp = Math.cos(S.pitch);
    const F = norm3(add3(add3(mul3(tg, Math.cos(S.yaw) * cp), mul3(rad, Math.sin(S.yaw) * cp)), [0, Math.sin(S.pitch) * S.side, 0]));
    NAV.cam = camBasis(P, F, [0, S.side, 0]);
    NAV.spaceAlt = len3(P) - TR;
    return;
  }
  S.az += (S.drift + input.dx * 1.4) * dt;
  S.el = clampv(S.el + input.dy * 1.0 * dt, -1.35, 1.35);
  if (S.kind === 1) S.dist = clampv(S.dist * Math.exp(input.zoom * dt * 0.8), TR + 60, 60000);
  else if (S.kind === 3) { const r = MOONS[S.moon].r; S.dist = clampv(S.dist * Math.exp(input.zoom * dt * 0.8), r * 1.25, r * 80); }
  else S.dist = clampv(S.dist * Math.exp(input.zoom * dt * 0.8), 90000, 4.5e6);
  const dir = [Math.cos(S.el) * Math.cos(S.az), Math.sin(S.el), Math.cos(S.el) * Math.sin(S.az)];
  if (S.kind === 1) {
    const P = mul3(dir, S.dist);
    NAV.cam = orbitCam(P);
    if (NAV.gate) {
      const bias = innerWidth < innerHeight ? -.34 : -.19;
      NAV.cam = camBasis(P, norm3(add3(mul3(dir,-1),mul3(NAV.cam.Up,bias))), NAV.cam.Up);
    }
    NAV.spaceAlt = S.dist - TR;
  } else {
    const P = add3(S.focus, mul3(dir, S.dist));
    NAV.cam = camBasis(P, norm3(sub3(S.focus, P)), [0, 1, 0]);
    NAV.spaceAlt = len3(P) - TR;
  }
}

// switch the local world to a new landing site
let worldResetHook = null;
function arriveRegion(dest, quiet) {
  NAV.site = dest;
  NAV.siteF = frameAt(llDir(dest.lat, dest.lon));
  NAV.siteName = dest.name;
  setAnchor(dest.lat, dest.lon, dest.id === "home");
  // pick the lighting that matches where the sun now is in this place's sky
  if (NAV.sunT) {
    const ls = toLocal(NAV.siteF, NAV.sunT);
    const idx = ls[1] > 0.22 ? 0 : ls[1] > -0.05 ? 1 : 2;
    if (idx !== todIdx) { todFrom = currentTod(); todIdx = idx; todT = 0; todAuto = 0; }
    NAV.sunOverride = ls[1] > -0.05 ? norm3(ls) : null;
    syncLabels();
  }
  if (worldResetHook) worldResetHook();
  if (!quiet) syncGoLabel();
}

// ---------- flying by hand, anywhere, from the ground to orbit ----------
function startFree(cam) {
  const d = norm3(cam.P);
  let H = sub3(cam.F, mul3(d, dot3(cam.F, d)));
  if (len3(H) < 1e-4) H = cross3([0, 1, 0], d);
  NAV.free = { P: cam.P.slice(), H: norm3(H), look: 0 };
  tourHold(); NAV.mode = "free"; NAV.trip = null; NAV.space = null; NAV.sunFrozen = true;
  showHint("Flying by hand: left stick up and down to climb, left and right to turn; right stick to look (E and Q on a keyboard).", 7000);
  syncGoLabel();
}
function freeStep(dt, inp) {
  const S = NAV.free;
  const d = norm3(S.P);
  let alt = len3(S.P) - TR;
  alt += inp.climb * Math.max(0.05, alt * 0.8) * dt;
  // near the ground, stay above the terrain of the local world
  if (alt < 5) {
    const loc = toLocal(NAV.siteF, sub3(S.P, mul3(NAV.siteF.U, TR)));
    const g = Math.max(terrSurfAt(loc[0] * 1000, loc[2] * 1000), 0) / 1000;
    alt = Math.max(alt, g + 0.04);
  }
  alt = Math.min(Math.max(alt, 0.03), 4.0e6);
  const H0 = rotAbout(S.H, d, -inp.dx * 1.1 * dt);
  S.look = clampv(S.look - inp.dy * 0.8 * dt, -0.9, 0.5);
  const speed = Math.max(0.04, alt * 0.12);
  const ang = speed * dt / (TR + alt);
  const d2 = norm3(add3(mul3(d, Math.cos(ang)), mul3(H0, Math.sin(ang))));
  S.H = norm3(sub3(mul3(H0, Math.cos(ang)), mul3(d, Math.sin(ang))));
  S.P = mul3(d2, TR + alt);
  const dip = Math.acos(TR / (TR + alt));
  const w = sstep(0.8, 3.2, Math.log10(alt + 1e-3));
  const pitch = clampv(-(0.1 + (dip + 0.25) * w) + S.look, -1.55, 1.2);
  NAV.cam = camBasis(S.P, norm3(add3(mul3(S.H, Math.cos(pitch)), mul3(d2, Math.sin(pitch)))), d2);
  return alt;
}
// anchor the local world at any point: the nearest named place, or the city when close to it
function anchorHere(d) {
  const home = llDir(HOME_DEST.lat, HOME_DEST.lon);
  if (Math.acos(clampv(dot3(d, home), -1, 1)) * TR < 30) { arriveRegion(HOME_DEST, true); return; }
  const lat = Math.asin(d[1]) / DEG, lon = ((-Math.atan2(d[2], d[0]) / DEG) % 360 + 360) % 360;
  arriveRegion({ id: "here", name: regionAt(d).name, lat, lon, type: 8 }, true);
}
function driveDrone(P, F) {
  const f = NAV.siteF;
  const loc = toLocal(f, sub3(P, mul3(f.U, TR)));
  st.x = loc[0] * 1000; st.z = loc[2] * 1000;
  st.y = Math.max((len3(P) - TR) * 1000, Math.max(terrSurfAt(st.x, st.z), 0) + 40);
  const fl = toLocal(f, F);
  st.yaw = Math.atan2(fl[2], fl[0]); st.pitch = Math.asin(clampv(fl[1], -1, 1)); st.roll = 0;
}

// one step of navigation; returns true when the drone's own flight model should run
function navStep(dt, input) {
  if (NAV.mode === "intro") { introStep(dt); NAV.spaceMix = 0; NAV.cam = null; return false; }
  if (NAV.mode === "visit") { visitStep(dt, input); NAV.spaceMix = 0; NAV.cam = null; return false; }
  if (NAV.mode === "surface") {
    NAV.cam = null;
    NAV.spaceMix = 0;
    if (!NAV.sunFrozen) NAV.sunT = sunTitanFromLocal(currentTod().sun);
    if (NAV.tour) {
      // taking the controls pauses the tour; it carries on a few seconds after you let go
      if (clock - lastInput < 5) NAV.arrivedAt += dt;
      if (clock - NAV.arrivedAt > NAV.tour.stay) tourNext();
    }
    if (input.climb > 0.5 && st.y > 270) startFree(flatCamTitan());
    return NAV.mode === "surface";
  }
  if (NAV.mode === "free") {
    const alt = freeStep(dt, input);
    const d = norm3(NAV.free.P);
    const off = Math.acos(clampv(dot3(d, NAV.siteF.U), -1, 1)) * TR;
    // move the local world's anchor under the camera; above about 4 km the space view covers the change
    if (off > 25 && (alt > 4.2 || off > 60)) anchorHere(d);
    if (alt < 5) driveDrone(NAV.free.P, NAV.cam.F);
    NAV.spaceMix = sstep(2.5, 4.0, alt);
    if (alt < 0.35 && input.climb <= 0) {
      NAV.mode = "surface"; NAV.sunFrozen = false; NAV.cam = null; NAV.spaceMix = 0;
      st.vx = Math.cos(st.yaw) * 20; st.vz = Math.sin(st.yaw) * 20; st.vy = 0; st.altBias = 0; st.mode = "high"; st.tour = null;
      lastInput = clock;
      syncGoLabel();
    }
    return false;
  }
  if (input.climb !== 0 && (NAV.mode === "trip" || (NAV.mode === "space" && NAV.space.kind === 1 && input.climb < 0))) { startFree(NAV.cam); return false; }
  if (NAV.mode === "trip") {
    const tr = NAV.trip;
    tr.t += dt;
    const pose = tripPose(tr);
    // a little inertia in the view (about a quarter of a second), as a real camera would have
    if (tr.Fs && dt > 0) {
      const Fs = norm3(slerp3(tr.Fs, pose.camb.F, 1 - Math.exp(-dt * 4)));
      pose.camb = camBasis(pose.camb.P, Fs, pose.camb.Up);
    }
    tr.Fs = pose.camb.F;
    NAV.cam = pose.camb;
    if (!tr.switched && pose.s > 0.5 && pose.alt < 600) {
      tr.switched = true; arriveRegion(tr.dest);
      // end the descent above the real ground here: crater rims and mountains stand well above the datum
      tr.aEnd = Math.max(0, Math.max(terrSurfAt(0, 0), 0) / 1000 + 0.25 - tr.a1);
    }
    // near the ground, drive the drone camera so the detailed local world can be drawn and cross-faded
    if (pose.alt < 5) driveDrone(pose.camb.P, pose.camb.F);
    NAV.spaceMix = sstep(2.5, 4.0, pose.alt);
    if (pose.s >= 1) {
      const dest = tr.dest;
      NAV.trip = null;
      if (tr.quiet && INTRO.on && !dest.space) { introPath(); return false; }
      if (dest.space) { NAV.spaceMoon = dest.moon; enterSpace(dest.space, pose.camb.P); NAV.arrivedAt = clock; showHint(dest.note, 9000); }
      else {
        NAV.mode = "surface"; NAV.spaceMix = 0; NAV.sunFrozen = false; NAV.arrivedAt = clock;
        const sp = 20;
        st.vx = Math.cos(st.yaw) * sp; st.vz = Math.sin(st.yaw) * sp; st.vy = 0; st.pitch = clampv(st.pitch, -0.5, 0.3);
        st.mode = "high"; st.tour = null;
        showHint(dest.note, 9000);
      }
    }
    return false;
  }
  spaceStep(dt, input);
  NAV.spaceMix = 1;
  if (NAV.tour && clock - NAV.arrivedAt > 25) tourNext();
  return false;
}
const TOUR = ["orbit", "kraken", "ligeia", "xanadu", "selk", "huygens", "shangrila", "sotra", "saturn", "rings", "clouds", "enceladus", "iapetus", "ontario", "menrva", "home"];
// Leaving the Grand tour to look at something (a long press, a story place, a hop, flying by hand, a trip from the
// menu) holds it rather than ending it: Menu > Travel > "Carry on the Grand tour" picks it up at the same stop.
function tourHold() {
  if (!NAV.tour) return;
  NAV.tourHeld = NAV.tour; NAV.tour = null;
  showHint("Grand tour paused. Menu > Travel > Carry on the Grand tour.", 5000);
}
function tourResume() {
  const t = NAV.tourHeld;
  if (!t) return;
  leaveCityActivity();
  NAV.tourHeld = null; NAV.tour = t; t.i--; tourNext(); syncGoLabel();
}
function tourNext() {
  const t = NAV.tour;
  t.i = (t.i + 1) % TOUR.length;
  startTrip(destById(TOUR[t.i]));
}
// A deliberate new destination owns the camera. The guide remains
// resumable, and a pending story load cannot pull the visitor back.
function leaveCityActivity() {
  if (GUIDE.on) { guidePause(false); GUIDE.menuPaused = false; }
  if (TALE.on) taleClose();
}
function visitAddress(id) {
  const p = placeById(id);
  if (!p) return;
  closeGoPanel();
  leaveCityActivity();
  tourHold();
  taleGo(id, false);
  showHint(p.name + ". " + p.blurb, 6000);
  syncGoLabel();
}
function goTo(id) {
  closeGoPanel();
  leaveCityActivity();
  if (id === "tour") { NAV.tourHeld = null; NAV.tour = { i: -1, stay: 50 }; tourNext(); syncGoLabel(); return; }
  tourHold();
  const d = destById(id);
  if (!d) return;
  if (NAV.mode === "surface" && !d.space && d.id === NAV.site.id) { showHint(d.note, 7000); return; }
  startTrip(d);
  syncGoLabel();
}

// ---------- the travel drawer: collapsible sections, travel, story places, and developer tools ----------
let goPanel = null;
function drawerSection(parent, label, open) {
  const d = document.createElement("details");
  if (open) d.open = true;
  const s = document.createElement("summary");
  s.textContent = label;
  d.appendChild(s);
  const g = document.createElement("div");
  g.className = "gg";
  d.appendChild(g);
  parent.appendChild(d);
  return g;
}
function drawerButton(parent, label, fn, title) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label;
  if (title) b.title = title;
  b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
  parent.appendChild(b);
  return b;
}
// an instant jump, for testing: no trip, no animation
function hop(dest) {
  closeGoPanel();
  leaveCityActivity();
  NAV.tour = null; NAV.trip = null; NAV.free = null; NAV.visit = null; NAV.cam = null;
  if (dest.space) {
    let P;
    if (dest.space === 1) { const d0 = NAV.siteF.U, sT = NAV.sunT || d0, ang = Math.acos(clampv(dot3(sT, d0), -1, 1)); P = mul3(ang > 50 * DEG ? norm3(slerp3(sT, d0, 50 * DEG / ang)) : d0, TR + 1500); }
    else if (dest.space === 2) P = satViewPos(35, 14, 620000);
    else if (dest.space === 3) P = moonViewPos(MOONS[dest.moon]);
    else if (dest.space === 4) P = ringPoint(RING_VIEW.r, RING_VIEW.a, RING_VIEW.h);
    else P = cloudView(45, 800, 0, 0.12).P;
    NAV.spaceMoon = dest.moon;
    enterSpace(dest.space, P);
    // API clients can read the destination before the next animation frame.
    spaceStep(0, {dx:0,dy:0,zoom:0,climb:0});
    NAV.spaceMix = 1;
  } else {
    arriveRegion(dest);
    NAV.mode = "surface"; NAV.spaceMix = 0; NAV.sunFrozen = false;
    st.x = 0; st.z = 0; st.y = Math.max(terrSurfAt(0, 0), 0) + 250; st.vx = Math.cos(st.yaw) * 20; st.vz = Math.sin(st.yaw) * 20; st.vy = 0; st.mode = "high"; st.tour = null;
  }
  NAV.arrivedAt = clock;
  showHint(dest.note || dest.name, 6000);
  syncGoLabel();
}
// drop into one of the story places and look around; "Fly on" carries on from there
function hopPlace(id, fromGuide = false) {
  closeGoPanel();
  const p = placeById(id);
  if (!p) return;
  if (!fromGuide) leaveCityActivity();
  tourHold(); NAV.trip = null; NAV.free = null; NAV.space = null; NAV.cam = null; NAV.spaceMix = 0;
  if (NAV.site.id !== "home") arriveRegion(HOME_DEST, true);
  NAV.visit = { from: p, to: p, t: 1, T: 1, ly: 0, lp: 0 };
  NAV.mode = "visit";
  // A hop is synchronous, including spatial audio and the next trip's origin.
  Object.assign(st, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, roll: 0, vx: 0, vy: 0, vz: 0 });
  showHint(p.name + ". " + p.blurb, 6000);
  syncGoLabel();
}
function routeName() { return st.forced === "low" ? "street level" : st.forced === "high" ? "over the rooftops" : "automatic"; }
function flyOn() {
  if (NAV.mode !== "visit") return;
  NAV.mode = "surface"; NAV.visit = null;
  // carry on from the view as it is: same height, the way you face, from a standstill. (It used to drop to street
  // level, snap to a street axis and head for a random place: a lurch, then somewhere you did not choose.)
  const hy = Math.cos(st.yaw), hz = Math.sin(st.yaw);
  st.vx = 0; st.vz = 0; st.vy = 0; st.tour = { x: st.x + hy * 2500, z: st.z + hz * 2500, out: false, until: clock + 240 };
  const agl = st.y - Math.max(terrSurfAt(st.x, st.z), 0);
  // a street place can stand inside the flight code's coarse building boxes; lift out of them slowly (the push-out
  // was instant: the lurch), and only go on at street level when the view is clear of them
  st.soft = clock + 15;
  const boxed = heightAt(st.x, st.z, st.y) > st.y + 2;
  if (agl < 20 && !boxed && !cellAt(Math.floor(st.x / C), Math.floor(st.z / C)).wild) { st.mode = "low";
    // street level: take the street direction nearest the way you face that is open (a street place faces a wall)
    let bestA = 0, bs = -1e9;
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      let blocked = 0;
      // the same test the autopilot makes: 36 m ahead, a metre either side
      for (let d = 0; d <= 36 && !blocked; d += 4) for (const l of [-1, 0, 1]) if (heightAt(st.x + ca * d - sa * l, st.z + sa * d + ca * l, st.y) > st.y + 2) { blocked = 1; break; }
      const sc = Math.cos(a - st.yaw) - 3 * blocked;
      if (sc > bs) { bs = sc; bestA = a; }
    }
    st.axisYaw = bestA; st.realign = false; st.altBias = clampv(st.y - 8.5, -80, 260); }
  else { st.mode = "high"; st.altBias = boxed ? 0 : clampv(st.y - 52, -80, 260); }
  st.modeT = 40;
  lastInput = clock;
}
// The menu is a drill-down: one short list at a time, with a back button, so nothing floods the screen.
const MENU = { stack: [], el: null, list: null, title: null, back: null };
const GROUPS_TITAN = [["Seas and lakes", ["kraken", "ligeia", "punga", "lakes", "ontario"]], ["Dunes and plains", ["shangrila", "belet", "huygens"]], ["Mountains and craters", ["xanadu", "selk", "menrva", "sotra"]]];
function destPages(act, verb) {
  const d = (id) => destById(id);
  const item = (id) => ({ label: d(id).name, act: () => act(d(id)) });
  return {
    title: verb,
    items: () => [
      { label: "Titan", sub: () => ({ title: "Titan", items: () => [item("home"), ...GROUPS_TITAN.map(([g, ids]) => ({ label: g, sub: () => ({ title: g, items: () => ids.map(item) }) })), item("orbit")] }) },
      { label: "The Saturn system", sub: () => ({ title: "The Saturn system", items: () => [
        { label: "Saturn from afar", act: () => act(d("saturn")) }, item("rings"), item("clouds"),
        { label: "Moons", sub: () => ({ title: "Saturn's moons", items: () => DESTS.filter((x) => x.space === 3).map((x) => item(x.id)) }) }] }) },
    ],
  };
}
function placeGroups() {
  if (!PLACES) buildPlaces();
  const groups = new Map();
  for (const p of PLACES) {
    const dn = DISTRICTS.find((x) => p.name.endsWith(x));
    const g = p.id.startsWith("hall") ? "The Assembly Hall" : dn ? dn[0].toUpperCase() + dn.slice(1) : "Beyond the city";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(p);
  }
  return [...groups.entries()];
}
function placePages(act, title) {
  return { title, items: () => placeGroups().map(([g, ps]) => ({ label: g, detail: String(ps.length), sub: () => ({ title: g, items: () => ps.map((p) => ({ label: p.name.split(",")[0], act: () => act(p) })) }) })) };
}
// What is going on now, at the top of the menu: the tour's controls and "Explore from here" live here, not on the
// screen over the view (owner, September 2026).
function menuNow() {
  // first: the city's own pause (the world stops; the view, the menus and the sound go on; the picker shows
  // neighbours and the street grid). Not the foafos pause, which stops the whole app
  const rows = [{ label: "Pause the city: look and tap on", check: CITYP.on, closes: true, act: () => { cityPause(!CITYP.on); renderMenu(); } }];
  if (GUIDE.on) {
    rows.push(GUIDE.paused ? { label: "Carry on with the tour", detail: guideWhere(), now: true, act: () => { closeGoPanel(); guideResume(); } }
      : { label: "Pause the tour", detail: guideWhere(), now: true, act: () => { GUIDE.menuPaused = false; closeGoPanel(); } });
    rows.push({ label: "End the tour", now: true, act: () => { closeGoPanel(); guideStop(true); } });
  }
  if (NAV.tourHeld) rows.push({ label: "Carry on the Grand tour", now: true, act: () => { closeGoPanel(); tourResume(); } });
  if (NAV.tour) rows.push({ label: "End the Grand tour", now: true, act: () => { NAV.tour = null; closeGoPanel(); syncGoLabel(); } });
  if (NAV.mode === "visit" && !TALE.on) rows.push({ label: "Explore from here", now: true, act: () => { closeGoPanel(); if (GUIDE.on) guideStop(false); flyOn(); } });
  return rows;
}
function menuRoot() {
  const story = TALE.on ? "open" : (TALE.story || taleFetch(taleKey())) ? "paused" : "";
  const times = [["Day", 0], ["Dusk", 1], ["Night", 2], ["Methane snow", 3]];
  return {
    title: "Menu",
    items: () => [
      ...menuNow(),
      { label: "Return to opening", act: () => { closeGoPanel(); if (TALE.on) taleClose(); introStart(); } },
      // as the world beside a story in foafos, the story is the runner's: no Story menu here
      ...(worldOn() ? [] : [{ label: "Story", detail: story, sub: () => ({ title: TALE.title ? "Story: " + TALE.title : "Story", items: () => [
        { label: TALE.on ? "Close the story" : TALE.story || taleFetch(taleKey()) ? "Resume the story" : "Play the story", act: () => { closeGoPanel(); taleToggle(); } },
        { label: "Start again", act: () => { closeGoPanel(); taleRestart(); } },
        { label: "Clues as choices (for reading without the view)", check: TALE.textClues, act: () => { TALE.textClues = !TALE.textClues; taleStore("drift.textClues", TALE.textClues); if (TALE.story && TALE.scene) { TALE.story.ChoosePathString(TALE.scene); taleAdvance(); } renderMenu(); } },
        { label: "Feel the choices: slide a thumb over them, lift to choose", check: FEEL.on, act: () => { FEEL.on = !FEEL.on; taleStore("drift.feel", FEEL.on); feelArm(); renderMenu(); } },
        { label: "Put the story panel back in its usual place", act: () => { taleResetGeom(); closeGoPanel(); } },
        { label: "Episodes: every story in this city", act: () => { closeGoPanel(); taleLink(TALE_DOOR); } }] }) }]),
      { label: "Travel", detail: NAV.mode === "trip" ? "on the way" : "", sub: () => ({ ...destPages((d) => goTo(d.id), "Travel"), items: () => [...destPages((d) => goTo(d.id), "Travel").items(), { label: "Grand tour", check: !!NAV.tour, act: () => goTo("tour") }, ...(NAV.tourHeld ? [{ label: "Carry on the Grand tour", act: () => { closeGoPanel(); tourResume(); } }] : [])] }) },
      { label: "Map", detail: MAPV.on ? "from above" : MAPO.on ? "overlay" : "", sub: () => ({ title: "Map", items: () => [
        { label: "Map view: the city from above", check: MAPV.on, closes: true, act: () => { closeGoPanel(); mapViewSet(!MAPV.on); renderMenu(); } },
        { label: "Map overlay: districts, streets and places on the city", check: MAPO.on, closes: true, act: () => { mapOverlaySet(!MAPO.on); closeGoPanel(); renderMenu(); } },
        { label: "Flat map, with directions in words", act: () => { closeGoPanel(); mapOpen(); } }] }) },
      ...(GUIDE.on ? [] : [
        { label: "Guided flight: the ship's computer shows you the city (3 minutes)", act: () => { closeGoPanel(); guideStart("short"); } },
        { label: "Full tour: the city and four of its bars, Life towers, Morse masts (8 minutes)", act: () => { closeGoPanel(); guideStart("full"); } }]),
      { label: "Places in the city", sub: () => placePages((p) => visitAddress(p.id), "Places in the city") },
      { label: "Time and weather", detail: presets[todIdx].name, sub: () => ({ title: "Time and weather", items: () => [
        ...times.map(([n, i]) => ({ label: n, check: todIdx === i, act: () => { NAV.sunOverride = null; NAV.sunFrozen = false; todFrom = currentTod(); todIdx = i; todT = 0; todAuto = 0; syncLabels(); renderMenu(); } })),
        { label: "Weather: its own cycle", check: WX.forced === null || WX.forced === undefined, act: () => { WX.forced = null; renderMenu(); } },
        { label: "Weather: snowing", check: WX.forced > 0, act: () => { WX.forced = 0.75; renderMenu(); } },
        { label: "Weather: clear", check: WX.forced === 0, act: () => { WX.forced = 0; renderMenu(); } }] }) },
      // in foafos the shell's volume and mute are the sound control (hostGain)
      ...(hostOn() ? [] : [{ label: "Sound", check: AU.on, act: () => { audioSetOn(!AU.on); renderMenu(); } }]),
      { label: "View", sub: () => ({ title: "View", items: () => [
        { label: "Sharper (a lower frame rate on a slow device)", check: QUALITY.sharp, act: () => { QUALITY.sharp = !QUALITY.sharp; try { localStorage.setItem("drift.sharp", QUALITY.sharp ? "1" : "0"); } catch (e) {} renderMenu(); } },
        ...[["Route: automatic", null], ["Route: street level", "low"], ["Route: over the rooftops", "high"]].map(([n, v]) => ({ label: n, check: st.forced === v, act: () => { st.forced = v; if (v === null) st.modeT = 20; st.realign = true; syncLabels(); renderMenu(); } })),
        { label: "Opening sequence when the page loads", check: introEnabled(), act: () => { try { localStorage.setItem("drift.intro", introEnabled() ? "0" : "1"); } catch (e) {} renderMenu(); } },
        { label: "Loose things with Titan physics (grit, litter, snow)", check: PHYS_ON, act: () => { PHYS_ON = !PHYS_ON; try { localStorage.setItem("drift.phys", PHYS_ON ? "1" : "0"); } catch (e) {} renderMenu(); } },
        { label: "Camera assist in flight (frames what is ahead)", check: ASSIST.on, act: () => { ASSIST.on = !ASSIST.on; taleStore("drift.assist", ASSIST.on); renderMenu(); } },
        { label: "Focus on what matters (depth of field)", check: FOCUS.on, act: () => { FOCUS.on = !FOCUS.on; try { localStorage.setItem("drift.focus", FOCUS.on ? "1" : "0"); } catch (e) {} renderMenu(); } },
        { label: "Follow the drone (see yourself)", check: FOLLOW, act: () => { FOLLOW = !FOLLOW; try { localStorage.setItem("drift.follow", FOLLOW ? "1" : "0"); } catch (e) {} renderMenu(); } },
        // with the foafos sticks (host.js) the city's own are hidden, and so is this switch
        ...(hostState().sticks ? [] : [{ label: "On-screen gamepad", check: PAD.on, act: () => { padShow(!PAD.on); renderMenu(); } }]),
        { label: "Hide the controls (tap the scene to bring them back)", act: () => { closeGoPanel(); setUiHidden(true); } }] }) },
      { label: "Fly by hand", sub: () => ({ title: "Fly by hand", items: () => [
        { label: "Take the controls here", act: () => { closeGoPanel(); if (!hostState().sticks) padShow(true); startFree(NAV.cam || flatCamTitan()); } },
        { label: "Carry on flying from a place", act: () => { closeGoPanel(); flyOn(); } }] }) },
      { label: "Developer", sub: () => ({ title: "Developer", items: () => [
        { label: "Quick hops", sub: () => destPages(hop, "Quick hops (instant)") },
        { label: "Quick hops to places", sub: () => placePages((p) => hopPlace(p.id), "Quick hops to places") },
        { label: "Frame stats", check: statsOn, act: () => { statsOn = !statsOn; statsEl.hidden = !statsOn; renderMenu(); } },
        { label: "Flocks", check: FLOCKS_ON, act: () => { FLOCKS_ON = !FLOCKS_ON; renderMenu(); } },
        { label: "Home, instantly", act: () => hop(HOME_DEST) },
        { label: "Character and room sheets (new tab)", act: () => open("./titan/bible/index.html", "_blank", "noopener") },
        { label: "Forget the saved story", act: () => { taleForget(); showHint("Saved story cleared.", 2500); } }] }) },
    ],
  };
}
function renderMenu() {
  if (!MENU.el) return;
  const page = MENU.stack[MENU.stack.length - 1];
  MENU.title.textContent = page.title;
  MENU.back.hidden = MENU.stack.length < 2;
  MENU.list.innerHTML = "";
  for (const it of page.items()) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "row" + (it.sub ? " more" : "") + (it.check ? " on" : "") + (it.now ? " now" : "");
    const l = document.createElement("span"); l.className = "rl"; l.textContent = it.label; b.appendChild(l);
    if (it.detail) { const d = document.createElement("span"); d.className = "rd"; d.textContent = it.detail; b.appendChild(d); }
    if (it.check !== undefined) b.setAttribute("aria-pressed", it.check ? "true" : "false");
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (it.sub) { MENU.stack.push(it.sub()); renderMenu(); MENU.list.scrollTop = 0; MENU.list.firstChild && MENU.list.firstChild.focus && MENU.list.firstChild.focus(); }
      else it.act();
    });
    MENU.list.appendChild(b);
  }
}
function menuBack() { if (MENU.stack.length > 1) { MENU.stack.pop(); renderMenu(); } else menuDismiss(); }
function buildGoPanel() {
  goPanel = document.createElement("nav");
  goPanel.className = "drawer";
  goPanel.id = "goPanel";
  goPanel.setAttribute("aria-label", "Menu");
  const hd = document.createElement("div");
  hd.className = "drawerHead";
  const bk = document.createElement("button");
  bk.type = "button"; bk.className = "back"; bk.innerHTML = "&#8249;"; bk.setAttribute("aria-label", "Back");
  bk.addEventListener("click", (e) => { e.stopPropagation(); menuBack(); });
  const ti = document.createElement("span"); ti.className = "drawerTitle";
  const cb = document.createElement("button");
  cb.type = "button"; cb.innerHTML = "&times;"; cb.setAttribute("aria-label", "Close the menu");
  cb.addEventListener("click", (e) => { e.stopPropagation(); menuDismiss(); });
  hd.appendChild(bk); hd.appendChild(ti); hd.appendChild(cb);
  const list = document.createElement("div"); list.className = "rows";
  goPanel.appendChild(hd); goPanel.appendChild(list);
  if (document.body) document.body.appendChild(goPanel);
  MENU.el = goPanel; MENU.list = list; MENU.title = ti; MENU.back = bk;
}
function toggleGoPanel() {
  if (!goPanel) buildGoPanel();
  if (goPanel.classList.contains("open")) { closeGoPanel(); return; }
  if (GUIDE.on && !GUIDE.paused) guidePause(true);
  MENU.stack = [menuRoot()];
  renderMenu();
  goPanel.classList.add("open"); document.body?.classList?.add("drawerOn");
}
function closeGoPanel() { if (goPanel) { goPanel.classList.remove("open"); document.body?.classList?.remove("drawerOn"); } }
// the menu put away without choosing anything: a tour it paused carries on
function menuDismiss() {
  const was = goPanel && goPanel.classList.contains("open");
  closeGoPanel();
  if (was && GUIDE.menuPaused && GUIDE.paused) guideResume();
}
function spaceName() { const k = NAV.space.kind; return k === 1 ? "Titan orbit" : k === 3 ? MOONS[NAV.space.moon].name : k === 4 ? "Inside the rings" : k === 5 ? "Saturn's cloud tops" : "Saturn system"; }
function syncGoLabel() {
  const v = document.getElementById("vGo");
  if (!v) return;
  v.textContent = NAV.tour ? "Grand tour" : NAV.mode === "trip" ? NAV.trip.dest.name : NAV.mode === "space" ? spaceName() : NAV.mode === "free" ? "Flying by hand" : NAV.siteName;
}

// sky geometry for the current site, for the surface renderer: Saturn, the ring plane, the two glowing moons
function skyGeometry() {
  const f = NAV.siteF;
  const Ps = mul3(f.U, TR);
  const sv = sub3(SAT_POS, Ps), sd = len3(sv);
  const out = { sat: toLocal(f, mul3(sv, 1 / sd)), satR: SAT_R / sd, satD: sd, ringN: toLocal(f, [0, 1, 0]) };
  const m = (mo) => { const v = sub3(mo.pos, Ps), dd = len3(v); return { dir: toLocal(f, mul3(v, 1 / dd)), r: Math.max(mo.r / dd, 0.0022) }; };
  out.moonA = m(MOONS[4]); out.moonB = m(MOONS[5]);
  return out;
}

// Uniform block for the space renderer (160 floats; see struct SP in space.wgsl)
const SPACE_DATA = new Float32Array(160);
{
  for (let i = 0; i < 7; i++) {
    const m = MOONS[i];
    SPACE_DATA.set([m.pos[0], m.pos[1], m.pos[2], m.r], 32 + i * 4);
    SPACE_DATA.set([m.col[0], m.col[1], m.col[2], m.glow], 60 + i * 4);
  }
  FEATURES.forEach((f, i) => SPACE_DATA.set([f.dir[0], f.dir[1], f.dir[2], f.type * 10000 + f.r], 88 + i * 4));
  SPACE_DATA.set(SAT_POS, 20);
}
function fillSpaceData(cam, sunT, sunCol, alpha, fov, time) {
  const S = SPACE_DATA;
  S.set(cam.P, 0); S[3] = alpha;
  S.set(cam.F, 4); S[7] = fov;
  S.set(cam.R, 8); S[11] = 0.9;
  S.set(cam.Up, 12); S[15] = 0.5;
  S.set(sunT || [0.6, 0.3, 0.7], 16); S[19] = 0;
  S[23] = 1;
  S.set(llDir(HOME_DEST.lat, HOME_DEST.lon), 24); S[27] = time;
  S.set(sunCol, 28);
  // camera position for the ring-particle field: metres within a 100 km tile, height above the plane
  const rx = cam.P[0] - SAT_POS[0], rz = cam.P[2] - SAT_POS[2], rr = Math.hypot(rx, rz);
  const near = Math.abs(cam.P[1]) < 3 && rr > 66000 && rr < 141000;
  const md = (v) => ((v * 1000) % 100000 + 100000) % 100000;
  S.set([md(rx), md(rz), cam.P[1] * 1000, near ? 1 : 0], 156);
  return S;
}

// ---------- the opening sequence: from orbit, down through the haze, over the towers, along a street, to the stall ----------
const INTRO = { on: false, path: null };
function introEnabled() {
  if (globalThis.__noIntro) return false;
  if (typeof location !== "undefined" && /[?&]bench\b/.test(location.search || "")) return false;
  try { return localStorage.getItem("drift.intro") !== "0"; } catch (e) { return true; }
}
// the opening page: backstory and a button, over Titan from orbit; its tap is the gesture that lets sound start
function gateShow() {
  const f = frameAt(llDir(HOME_DEST.lat, HOME_DEST.lon));
  NAV.tour = null; NAV.free = null; NAV.visit = null;
  enterSpace(1, mul3(norm3(add3(f.U, mul3(f.N, -0.35))), TR * 4.8));
  spaceStep(0, { dx: 0, dy: 0, zoom: 0, climb: 0 });
  NAV.gate = true;
  document.body?.classList?.add("gateOn");
  const g = document.getElementById("gate");
  if (g) g.hidden = false;
}
function gateEnter(sound) {
  INTRO.started = true;
  NAV.gate = false;
  document.body?.classList?.remove("gateOn");
  const g = document.getElementById("gate");
  if (g) g.hidden = true;
  audioSetOn(sound);
  if (sound && AU.ctx && AU.ctx.state !== "running") AU.ctx.resume();
  if (introEnabled()) introStart();
  else hop(HOME_DEST);
}
// captions during the descent, then the title
const INTRO_CAPS = [[0.8, 5.0, "Titan. Year 212 of the settlement."], [5.6, 10.0, "The heat tariff has risen eleven quarters running."],
  [10.6, 15.0, "The Org still keeps the city breathing. Mostly."], [15.6, 20.5, "Tonight the Assembly votes to shut the last unlicensed oxygen stores."]];
function introCaptions() {
  const a = clock - INTRO.t0, cap = document.getElementById("introCap"), card = document.getElementById("introCard");
  if (!cap || !cap.classList) return;
  const c = INTRO_CAPS.find((x) => a >= x[0] && a < x[1]);
  if (c && cap.textContent !== c[2]) cap.textContent = c[2];
  cap.classList.toggle("show", !!c);
  if (card) card.classList.toggle("show", a >= 21.5 && a < 31);
}
function introStart() {
  leaveCityActivity();
  INTRO.on = true;
  INTRO.t0 = clock;
  document.body?.classList?.add("introOn");
  const el = document.getElementById("intro");
  if (el) { el.hidden = false; el.classList?.remove("done"); el.classList?.add("play"); }
  closeGoPanel();
  // dusk, with snow falling
  todFrom = currentTod(); todIdx = 1; todT = 0.9; todAuto = 0; NAV.sunOverride = null; syncLabels();
  WX.forced = 0.6;
  // from orbit, a little south of the city, down to above it
  const f = frameAt(llDir(HOME_DEST.lat, HOME_DEST.lon));
  NAV.tour = null; NAV.free = null; NAV.visit = null;
  enterSpace(1, mul3(norm3(add3(f.U, mul3(f.N, -0.35))), TR + 1200));
  spaceStep(0, { dx: 0, dy: 0, zoom: 0, climb: 0 });
  startTrip(HOME_DEST, { T: 20, quiet: true });
}
// the flight path over the city: a smooth curve through key points, ending at the story's first place
function introPath() {
  const p = placeById("market_3");
  if (!p) { introEnd(); return; }
  const toBlock = [Math.cos(p.yaw), Math.sin(p.yaw)];
  let s = [-toBlock[1], toBlock[0]];
  const start = [st.x, Math.max(st.y, 200), st.z];
  if (s[0] * (start[0] - p.x) + s[1] * (start[2] - p.z) < 0) s = [-s[0], -s[1]];
  const along = (d, y, lat) => [p.x + s[0] * d + toBlock[0] * lat, y, p.z + s[1] * d + toBlock[1] * lat];
  // over the towers, down into the street's canyon along its centre line (above the trees and the tubes, below the
  // rooftops), then down and across to the stall's view only at the very end
  const K = [start, along(620, 190, 3.6), along(260, 30, 3.6), along(40, 18, 3.6), [p.x, p.y, p.z]];
  let L = 0; const seg = [0];
  for (let i = 1; i < K.length; i++) { L += Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1], K[i][2] - K[i - 1][2]); seg.push(L); }
  INTRO.path = { K, seg, L, t: 0, T: 26, place: p };
  NAV.mode = "intro"; NAV.spaceMix = 0; NAV.sunFrozen = false;
}
function introPos(u) {
  const I = INTRO.path, K = I.K, d = u * I.L;
  let i = 1; while (i < K.length - 1 && I.seg[i] < d) i++;
  const a = (d - I.seg[i - 1]) / Math.max(I.seg[i] - I.seg[i - 1], 1e-3);
  const P0 = K[Math.max(i - 2, 0)], P1 = K[i - 1], P2 = K[i], P3 = K[Math.min(i + 1, K.length - 1)];
  const cr = (k) => 0.5 * (2 * P1[k] + (-P0[k] + P2[k]) * a + (2 * P0[k] - 5 * P1[k] + 4 * P2[k] - P3[k]) * a * a + (-P0[k] + 3 * P1[k] - 3 * P2[k] + P3[k]) * a * a * a);
  return [cr(0), cr(1), cr(2)];
}
function introStep(dt) {
  const I = INTRO.path;
  I.t += dt;
  const u = Math.min(I.t / I.T, 1), e = u * u * (3 - 2 * u);
  const P = introPos(e), Q = introPos(Math.min(e + 0.01, 1));
  st.x = P[0]; st.y = P[1]; st.z = P[2];
  // look along the path, then settle onto the stall's view
  const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], hz = Math.hypot(dx, dz);
  let yaw = hz > 1e-3 ? Math.atan2(dz, dx) : I.place.yaw, pitch = clampv(Math.atan2(dy, hz) * 0.7, -0.6, 0.3);
  const k = sstep(0.82, 1.0, u);
  let dyaw = I.place.yaw - yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  st.yaw = yaw + dyaw * k; st.pitch = pitch + (I.place.pitch - pitch) * k; st.roll = 0;
  st.vx = 0; st.vy = 0; st.vz = 0;
  if (u >= 1) introEnd();
}
function introEnd(openStory = true) {
  if (!INTRO.on) return;
  INTRO.on = false;
  document.body?.classList?.remove("introOn");
  const el = document.getElementById("intro");
  if (el) { el.classList?.remove("play"); el.classList?.add("done"); setTimeout(() => { el.hidden = true; }, 900); }
  WX.forced = null;
  NAV.trip = null; NAV.tour = null;
  if (NAV.site.id !== "home") arriveRegion(HOME_DEST, true);
  const p = placeById("market_3");
  if (p) { NAV.visit = { from: p, to: p, t: 1, T: 1, ly: 0, lp: 0 }; NAV.mode = "visit"; NAV.spaceMix = 0; NAV.cam = null; st.x = p.x; st.y = p.y; st.z = p.z; st.yaw = p.yaw; st.pitch = p.pitch; }
  if (openStory) taleOpen();
}
function introSkip(openStory = true) { if (INTRO.on) { NAV.trip = null; NAV.space = null; introEnd(openStory); } }

// ---------- coordinates on Titan, for anything outside this page (the drift-city skill, "Coordinates") ----------
// Owner, September 2026: "We need a coordinate system for the planet including view vectors for cameras; use
// anything from nasa/esa that makes sense". Positions are reported in IAU_2015:60600, "Titan (2015) - Sphere /
// Ocentric" (IAU WGCCRE 2015, as registered for OGC use): a sphere of radius 2575 km, planetocentric latitude
// north-positive, longitude EAST-positive from the reference meridian, which faces Saturn. Our own frame is the same
// body-fixed frame with the axes named differently (Y north, longitudes west, as on the Cassini-era maps), so:
//   IAU_TITAN body-fixed (X to 0°N 0°E, Y to 0°N 90°E, Z to the north pole) = [our X, our Z, our Y]
//   longitude east = -(longitude west), in [-180, 180)
// A view is a unit vector: azimuth clockwise from north and elevation above the local horizon, the same vector in
// local east-north-up, and in IAU_TITAN body-fixed axes. Altitude is metres above the 2575 km sphere.
const TITAN_CRS = "IAU_2015:60600";
function iauOf(v) { return [v[0], v[2], v[1]]; }
function wrap180(d) { return ((d + 180) % 360 + 360) % 360 - 180; }
function geoOfDir(d) {
  const lat = Math.asin(Math.max(-1, Math.min(1, d[1]))) / DEG;
  const lonE = wrap180(Math.atan2(d[2], d[0]) / DEG);
  return { lat, lon: lonE, lonW: ((-lonE % 360) + 360) % 360 };
}
function viewOf(F, frame) {
  const e = dot3(F, frame.E), n = dot3(F, frame.N), u = dot3(F, frame.U);
  return { az: ((Math.atan2(e, n) / DEG) + 360) % 360, el: Math.asin(Math.max(-1, Math.min(1, u))) / DEG,
           enu: [e, n, u], iau: iauOf(F) };
}
const r6 = (v) => Math.round(v * 1e6) / 1e6;
function titanReport(dir, altM, view) {
  const g = geoOfDir(dir);
  const out = { crs: TITAN_CRS, lat: r6(g.lat), lon: r6(g.lon), lonW: r6(g.lonW), alt: Math.round(altM * 10) / 10,
    iau: iauOf(dir).map((c) => r6(c * (TR + altM / 1000))) };
  if (view) out.view = { az: Math.round(view.az * 100) / 100, el: Math.round(view.el * 100) / 100,
    enu: view.enu.map(r6), iau: view.iau.map(r6) };
  return out;
}
// A point of the city (local metres; y above the datum) and, optionally, a local direction from it.
function titanPoint(x, y, z, fLocal) {
  const dir = geoN(repX(x) + REG.ox, repZ(z) + REG.oz);
  const fr = frameAt(dir);
  return titanReport(dir, y, fLocal ? viewOf(toTitan(fr, fLocal), fr) : null);
}
// Where the camera is and where it looks, in every mode.
function titanWhere() {
  if (NAV.cam && NAV.cam.P) {                       // trip, space, free flight: the Titan frame, km
    const P = NAV.cam.P, r = Math.hypot(P[0], P[1], P[2]);
    const dir = [P[0] / r, P[1] / r, P[2] / r];
    return { mode: NAV.mode, ...titanReport(dir, (r - TR) * 1000, viewOf(NAV.cam.F, frameAt(dir))) };
  }
  return { mode: NAV.mode, ...titanPoint(st.x, st.y, st.z, cameraVectors().f) };
}

// ---------- sound: synthesised live with Web Audio, and placed in the world ----------
// Every source has a position in the local frame (metres); the listener follows the camera, and with headphones the
// HRTF panners make each sound come from its direction and distance. Sound on Titan travels at about 200 m/s in the
// cold nitrogen, so distant bangs arrive late. Starts on the first tap; Menu > Sound switches it off.
const AU = { ctx: null, on: true, ready: false, t: {}, pad: [], chord: -1, chordStep: 0, src: {}, radios: [], lpos: [0, 0, 0] };
const SOUND_SPEED = 198;
try { const s = localStorage.getItem("drift.sound"); if (s === "0") AU.on = false; } catch (e) {}
const rr = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function audioInit() {
  if (AU.ctx || !AU.on) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  const c = new AC();
  AU.ctx = c;
  AU.master = c.createGain(); AU.master.gain.value = 0;
  AU.muffle = c.createBiquadFilter(); AU.muffle.type = "lowpass"; AU.muffle.frequency.value = 12000;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
  // a smooth saturation last, so coinciding events can never clip (a second compressor would add make-up gain)
  const lim = c.createWaveShaper(), lc = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 4 - 2; lc[i] = Math.tanh(x) * 0.84; }
  lim.curve = lc;
  // the world outside; in a venue's room it drops to a murmur through the walls (venue.js)
  AU.outside = c.createGain(); AU.outside.gain.value = 1;
  AU.muffle.connect(AU.outside); AU.outside.connect(AU.master); AU.master.connect(comp); comp.connect(lim); lim.connect(c.destination);
  const len = c.sampleRate * 6.5, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < c.sampleRate * 0.04 ? i / (c.sampleRate * 0.04) : 1); }
  AU.verb = c.createConvolver(); AU.verb.buffer = ir;
  AU.verbIn = c.createGain(); AU.verbIn.gain.value = 0.4;
  AU.verbIn.connect(AU.verb); AU.verb.connect(AU.muffle);
  const nb = (brown) => { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; };
  AU.white = nb(false); AU.brown = nb(true);
  // buses: every group can be faded as a whole
  AU.bus = {};
  for (const k of ["amb", "babble", "clank", "whoosh", "fliers", "env", "radio", "cue", "own"]) { const g = c.createGain(); g.gain.value = 0; g.connect(AU.muffle); AU.bus[k] = g; }
  AU.bus.cue.gain.value = 0.5;
  // wind and the pad (not placed: they are the air itself)
  const w = c.createBufferSource(); w.buffer = AU.brown; w.loop = true;
  AU.windF = c.createBiquadFilter(); AU.windF.type = "lowpass"; AU.windF.frequency.value = 400;
  AU.windG = c.createGain(); AU.windG.gain.value = 0;
  w.connect(AU.windF); AU.windF.connect(AU.windG); AU.windG.connect(AU.muffle); w.start();
  AU.padF = c.createBiquadFilter(); AU.padF.type = "lowpass"; AU.padF.frequency.value = 900;
  AU.padG = c.createGain(); AU.padG.gain.value = 0;
  AU.padF.connect(AU.padG); AU.padG.connect(AU.muffle); AU.padG.connect(AU.verbIn);
  for (let i = 0; i < 4; i++) {
    const o = c.createOscillator(); o.type = i % 2 ? "triangle" : "sine";
    const g = c.createGain(); g.gain.value = 0.25;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.05 + 0.03 * i; const lg = c.createGain(); lg.gain.value = 1.5;
    lfo.connect(lg); lg.connect(o.detune); lfo.start(); o.connect(g); g.connect(AU.padF); o.start();
    AU.pad.push(o);
  }
  // everyone outdoors is in a pressure suit, so all speech reaches us over suit radios: a narrow band, a little
  // clipping, and the squelch of each key-up (auKey)
  AU.babbleF = c.createBiquadFilter(); AU.babbleF.type = "highpass"; AU.babbleF.frequency.value = 330;
  const rlp = c.createBiquadFilter(); rlp.type = "lowpass"; rlp.frequency.value = 3000; rlp.Q.value = 1.2;
  const rpk = c.createBiquadFilter(); rpk.type = "peaking"; rpk.frequency.value = 1700; rpk.gain.value = 5;
  const rclip = c.createWaveShaper(), rc = new Float32Array(512);
  for (let i = 0; i < 512; i++) { const x = (i / 511) * 2 - 1; rc[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
  rclip.curve = rc;
  const rout = c.createGain(); rout.gain.value = 0.5; // the clipper's curve lifts quiet speech 2.6 times; take that back
  AU.babbleF.connect(rpk); rpk.connect(rlp); rlp.connect(rclip); rclip.connect(rout); rout.connect(AU.bus.babble);
  // our own drone: a faint rotor hum that follows airspeed
  const r1 = c.createOscillator(); r1.type = "sawtooth"; r1.frequency.value = 118;
  const r2 = c.createOscillator(); r2.type = "sawtooth"; r2.frequency.value = 121.5;
  AU.rotorF = c.createBiquadFilter(); AU.rotorF.type = "lowpass"; AU.rotorF.frequency.value = 500;
  AU.rotorG = c.createGain(); AU.rotorG.gain.value = 0;
  r1.connect(AU.rotorF); r2.connect(AU.rotorF); AU.rotorF.connect(AU.rotorG); AU.rotorG.connect(AU.bus.own); r1.start(); r2.start();
  AU.rotor = [r1, r2];
  // a brassy synth pad in a vast space: detuned saws under a slowly sweeping filter, drowned in reverb
  AU.brassF = c.createBiquadFilter(); AU.brassF.type = "lowpass"; AU.brassF.frequency.value = 700; AU.brassF.Q.value = 2;
  const bl = c.createOscillator(); bl.frequency.value = 0.04; const blg = c.createGain(); blg.gain.value = 450; bl.connect(blg); blg.connect(AU.brassF.frequency); bl.start();
  AU.brassG = c.createGain(); AU.brassG.gain.value = 0;
  AU.brassF.connect(AU.brassG); AU.brassG.connect(AU.muffle);
  const bsend = c.createGain(); bsend.gain.value = 1.6; AU.brassG.connect(bsend); bsend.connect(AU.verbIn);
  AU.brass = [];
  for (let i = 0; i < 6; i++) { const o = c.createOscillator(); o.type = "sawtooth"; o.detune.value = (i % 2 ? 7 : -7) + i; const g = c.createGain(); g.gain.value = 0.12; o.connect(g); g.connect(AU.brassF); o.start(); AU.brass.push(o); }
  AU.master.gain.setTargetAtTime(0.5 * hostGain(), c.currentTime, 1.5);
  AU.ready = true;
}
function audioSetOn(on) {
  AU.on = on;
  // The guide and the recorded lines use media elements alongside the city's Web Audio graph.
  if (TALE.speech) TALE.speech.el.muted = !on;
  if (GUIDE.audio) GUIDE.audio.muted = !on;
  try { localStorage.setItem("drift.sound", on ? "1" : "0"); } catch (e) {}
  if (on) { if (!AU.ctx) audioInit(); else AU.ctx.resume(); if (AU.ready) AU.master.gain.setTargetAtTime(0.5 * hostGain(), AU.ctx.currentTime, 0.5); }
  else if (AU.ready) AU.master.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.2);
}
// iOS counts only some events as a user gesture that may start or resume audio (a touch's pointerup and touchend,
// click, keydown; not a touch's pointerdown), and it suspends audio when the app goes to the background: listen for all
for (const ev of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(ev, () => { if (!AU.on) return; if (!AU.ctx) audioInit(); else if (AU.ctx.state !== "running") AU.ctx.resume(); }, { passive: true });
// Silent with no way back (owner, September 2026: "bg audio isn't always there and i dont see how to restore"). A
// browser starts or resumes a frame's audio only for a tap IN that frame: a tap on the story, the shell or its menu
// cannot do it for the city. So while the sound is on but not playing, the city shows one button of its own, the
// one piece of city UI that must stay in the city's frame, and says so in its status (audioBlocked).
function audioBlocked() {
  if (!AU.on || (typeof hostPaused === "function" && hostPaused())) return false;
  return !AU.ctx || AU.ctx.state !== "running";
}
function audioChipTick() {
  const b = document.getElementById("soundChip");
  if (!b) return;
  const want = audioBlocked() && clock > 2;
  if (b.hidden === !want) return;
  b.hidden = !want;
}
if (typeof document !== "undefined" && document.getElementById) {
  const b = document.getElementById("soundChip");
  if (b && b.addEventListener) b.addEventListener("click", (e) => { e.stopPropagation(); if (!AU.ctx) audioInit(); else AU.ctx.resume(); b.hidden = true; });
  if (typeof setInterval === "function") setInterval(audioChipTick, 700);
}

// ---------- placing sounds ----------
function auSetPos(p, pos, tc) {
  const now = AU.ctx.currentTime;
  if (p.positionX) { p.positionX.setTargetAtTime(pos[0], now, tc || 0.05); p.positionY.setTargetAtTime(pos[1], now, tc || 0.05); p.positionZ.setTargetAtTime(pos[2], now, tc || 0.05); }
  else if (p.setPosition) p.setPosition(pos[0], pos[1], pos[2]);
}
function auPanner(pos, ref, roll) {
  const p = AU.ctx.createPanner();
  p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = ref || 6; p.maxDistance = 4000; p.rolloffFactor = roll === undefined ? 1.1 : roll;
  if (p.positionX) { p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2]; } else if (p.setPosition) p.setPosition(pos[0], pos[1], pos[2]);
  return p;
}
function audioListener(pos, f, up) {
  if (!AU.ready) return;
  AU.lpos = pos;
  const L = AU.ctx.listener, now = AU.ctx.currentTime, k = 0.03;
  if (L.positionX) {
    L.positionX.setTargetAtTime(pos[0], now, k); L.positionY.setTargetAtTime(pos[1], now, k); L.positionZ.setTargetAtTime(pos[2], now, k);
    L.forwardX.setTargetAtTime(f[0], now, k); L.forwardY.setTargetAtTime(f[1], now, k); L.forwardZ.setTargetAtTime(f[2], now, k);
    L.upX.setTargetAtTime(up[0], now, k); L.upY.setTargetAtTime(up[1], now, k); L.upZ.setTargetAtTime(up[2], now, k);
  } else if (L.setPosition) { L.setPosition(pos[0], pos[1], pos[2]); L.setOrientation(f[0], f[1], f[2], up[0], up[1], up[2]); }
}
// route a sound's output through a panner at pos into a bus
function auOut(node, pos, bus, ref, roll) { const p = auPanner(pos, ref, roll); node.connect(p); p.connect(bus); return p; }
function auDelay(pos) { const l = AU.lpos; return Math.hypot(pos[0] - l[0], pos[1] - l[1], pos[2] - l[2]) / SOUND_SPEED; }

// ---------- one-shot sounds ----------
const VOWELS = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [640, 1190], [440, 1020], [390, 1990], [660, 1720]];
function auSyllable(pos, voice, gain) {
  const c = AU.ctx, t = c.currentTime, dur = rr(0.07, 0.22);
  const o = c.createOscillator(); o.type = "sawtooth";
  const f0 = voice * rr(0.92, 1.12);
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * rr(0.85, 1.15), t + dur);
  const V = pick(VOWELS), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
  f1.type = f2.type = "bandpass"; f1.frequency.value = V[0] * (voice > 160 ? 1.15 : 1); f2.frequency.value = V[1] * (voice > 160 ? 1.12 : 1); f1.Q.value = 6; f2.Q.value = 8;
  mix.gain.value = gain * 0.4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.25);
  o.connect(g); g.connect(f1); g.connect(f2); f1.connect(mix); f2.connect(mix);
  auOut(mix, pos, AU.babbleF, 4, 1.3);
  o.start(t); o.stop(t + dur + 0.2);
}
// a radio key-up or key-down: a burst of squelch, and sometimes a roger beep at the end
function auKey(pos, gain, end, rig) {
  const c = AU.ctx, t = c.currentTime, len = end ? rr(0.12, 0.22) : rr(0.03, 0.06);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = rr(1500, 2600); bp.Q.value = 0.9;
  const g = c.createGain(); g.gain.setValueAtTime(gain * (0.25 + 0.35 * rig), t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(bp); bp.connect(g); auOut(g, pos, AU.babbleF, 4, 1.3);
  n.start(t, Math.random() * 2, len + 0.05);
  if (end && Math.random() < 0.3) {
    const o = c.createOscillator(); o.frequency.setValueAtTime(1250, t + len); o.frequency.setValueAtTime(950, t + len + 0.05);
    const og = c.createGain(); og.gain.setValueAtTime(0, t + len); og.gain.linearRampToValueAtTime(gain * 0.12, t + len + 0.01); og.gain.setValueAtTime(gain * 0.12, t + len + 0.09); og.gain.linearRampToValueAtTime(0, t + len + 0.1);
    o.connect(og); auOut(og, pos, AU.babbleF, 4, 1.3); o.start(t + len); o.stop(t + len + 0.12);
  }
}
// a phrase over a suit radio: key-up, syllables rising or falling like a sentence (a few lost to crackle on a poor
// rig), key-down. rig: 0 a clean, expensive set; 1 an old one. Returns how long it lasts, in seconds.
function auPhrase(pos, gain, voice, n, rig, rate, storyGeneration) {
  const current = () => AU.ready && (storyGeneration === undefined || storyGeneration === (AU.voiceGeneration || 0));
  voice = voice || pick([100, 115, 130, 185, 205, 230, 270]);
  n = n || Math.floor(rr(3, 9));
  rig = rig === undefined ? rr(0.2, 0.7) : rig;
  rate = rate || 1;
  auKey(pos, gain, false, rig);
  const step = () => rr(110, 190) * rate;
  let at = 70;
  for (let i = 0; i < n; i++) {
    const lost = Math.random() < 0.08 * rig;
    setTimeout(() => { if (!current()) return; if (lost) auKey(pos, gain * 0.6, false, 1); else auSyllable(pos, voice * (1 + 0.08 * Math.sin(i * 0.9)), gain); }, at);
    at += step();
  }
  setTimeout(() => { if (current()) auKey(pos, gain, true, rig); }, at + 60);
  return (at + 300) / 1000;
}
// the story's people, each with a voice, a pace and a radio set that says what they can afford
const AU_VOICES = {
  bo: [195, 1.2, 0.6], tam: [100, 1.3, 0.85], obi: [122, 1.1, 0.4], castellane: [112, 1.0, 0.05],
  mei: [215, 0.85, 0.5], sato: [205, 0.8, 0.25], wren: [182, 1.35, 0.9],
  you: [150, 1.0, 0.3],
  // Per Aspera
  mags: [205, 1.15, 0.5], dex: [118, 1.25, 0.6], oskar: [108, 0.9, 0.35], nuala: [190, 0.95, 0.45], pell: [140, 0.8, 0.0], ruth: [200, 1.05, 0.2],
  // the Org's polite public voice, and an Elder with the filters off
  org: [235, 0.85, 0.0], elder: [172, 1.2, 0.3],
};
// a line of dialogue: queued after the line before it, as long as the line is, from the nearest story person
// (or, with nobody placed, from just in front of Pip, whose receiver picks it up)
function audioVoice(who, words, from) {
  if (!AU.ready || !AU.on) return;
  const v = AU_VOICES[who];
  if (!v) return;
  const c = AU.ctx, now = c.currentTime;
  const start = Math.max(now + 0.15, AU.vEnd || 0);
  const n = Math.max(3, Math.min(26, Math.round(words * 0.9)));
  AU.vEnd = start + n * 0.15 * v[1] + 0.8;
  // A dismissed conversation must not keep calling from a distant room.
  const generation = AU.voiceGeneration || 0;
  setTimeout(() => {
    if (!AU.ready || !AU.on || generation !== (AU.voiceGeneration || 0)) return;
    const at = (typeof from === "function" ? from() : from) || [AU.lpos[0], AU.lpos[1] - 0.3, AU.lpos[2]];
    auPhrase(at, 0.9, v[0], n, v[2], v[1], generation);
  }, (start - now) * 1000);
}
// a vendor's call: long sung vowels with a falling tune
function auVendor(pos) {
  const c = AU.ctx, t = c.currentTime, f0 = pick([150, 175, 210]);
  [0, 0.45, 0.9].forEach((dt, i) => {
    const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * [1.26, 1.12, 1][i], t + dt); o.frequency.linearRampToValueAtTime(f0 * [1.19, 1.06, 0.94][i], t + dt + 0.4);
    const V = pick(VOWELS), bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = V[0]; bp.Q.value = 5;
    const bp2 = c.createBiquadFilter(); bp2.type = "bandpass"; bp2.frequency.value = V[1]; bp2.Q.value = 7;
    const g = c.createGain(); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.35, t + dt + 0.06); g.gain.setTargetAtTime(0, t + dt + 0.32, 0.08);
    o.connect(g); g.connect(bp); g.connect(bp2); const m = c.createGain(); bp.connect(m); bp2.connect(m);
    auOut(m, pos, AU.babbleF, 8, 1.1);
    o.start(t + dt); o.stop(t + dt + 0.6);
  });
}
// an exoskeleton footfall: a ringing clank (steel, aluminium or a heavy frame) over a thud
function auClank(pos, gain) {
  const c = AU.ctx, t = c.currentTime;
  const mat = pick([[900, 2.76, 18, 0.35], [1600, 2.41, 26, 0.22], [520, 3.1, 12, 0.5]]);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const bp1 = c.createBiquadFilter(), bp2 = c.createBiquadFilter(); bp1.type = bp2.type = "bandpass";
  const base = mat[0] * rr(0.85, 1.2); bp1.frequency.value = base; bp2.frequency.value = base * mat[1]; bp1.Q.value = mat[2]; bp2.Q.value = mat[2] * 1.3;
  const g = c.createGain(); g.gain.setValueAtTime(gain * 0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + mat[3]);
  n.connect(bp1); n.connect(bp2); bp1.connect(g); bp2.connect(g);
  const th = c.createOscillator(); th.frequency.setValueAtTime(rr(70, 100), t); th.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  const tg = c.createGain(); tg.gain.setValueAtTime(gain * 0.6, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  th.connect(tg);
  const m = c.createGain(); g.connect(m); tg.connect(m);
  auOut(m, pos, AU.bus.clank, 3, 1.4);
  n.start(t, Math.random() * 2, 0.5); th.start(t); th.stop(t + 0.2);
  // a servo whine, sometimes
  if (Math.random() < 0.25) {
    const s = c.createOscillator(); s.type = "square"; s.frequency.setValueAtTime(rr(700, 1100), t + 0.05); s.frequency.linearRampToValueAtTime(rr(1300, 1900), t + 0.25);
    const sg = c.createGain(); sg.gain.setValueAtTime(0, t + 0.05); sg.gain.linearRampToValueAtTime(gain * 0.05, t + 0.1); sg.gain.linearRampToValueAtTime(0, t + 0.28);
    const sf = c.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 2500;
    s.connect(sf); sf.connect(sg); auOut(sg, pos, AU.bus.clank, 3, 1.4); s.start(t + 0.05); s.stop(t + 0.3);
  }
}
// an android's step: a clean servo glide and a small, exact click, no thud (it weighs what it should)
function auServo(pos, gain) {
  const c = AU.ctx, t = c.currentTime;
  const o = c.createOscillator(); o.type = "triangle"; const f0 = rr(620, 880);
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.16); o.frequency.linearRampToValueAtTime(f0 * 1.45, t + 0.22);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * 0.07, t + 0.03); g.gain.linearRampToValueAtTime(0, t + 0.24);
  o.connect(g); auOut(g, pos, AU.bus.clank, 2.5, 1.5); o.start(t); o.stop(t + 0.26);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const hp = c.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.value = rr(3500, 5000); hp.Q.value = 4;
  const cg = c.createGain(); cg.gain.setValueAtTime(gain * 0.5, t + 0.24); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
  n.connect(hp); hp.connect(cg); auOut(cg, pos, AU.bus.clank, 2.5, 1.5); n.start(t + 0.24, Math.random() * 2, 0.05);
}
// weighted boots landing after a long, slow stride: two soft, heavy thuds, and a suit valve's breath now and then
function auBoots(pos, gain) {
  const c = AU.ctx, t = c.currentTime;
  [0, rr(0.05, 0.09)].forEach((dt, i) => {
    const o = c.createOscillator(); o.frequency.setValueAtTime(rr(62, 80), t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.18);
    const g = c.createGain(); g.gain.setValueAtTime(gain * (i ? 0.45 : 0.6), t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.22);
    o.connect(g); auOut(g, pos, AU.bus.clank, 3, 1.4); o.start(t + dt); o.stop(t + dt + 0.25);
  });
  const n = c.createBufferSource(); n.buffer = AU.brown;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
  const ng = c.createGain(); ng.gain.setValueAtTime(gain * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  n.connect(lp); lp.connect(ng); auOut(ng, pos, AU.bus.clank, 3, 1.4); n.start(t, Math.random() * 2, 0.15);
  if (Math.random() < 0.3) {
    const v = c.createBufferSource(); v.buffer = AU.white;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = rr(2500, 4000); bp.Q.value = 2;
    const vg = c.createGain(); vg.gain.setValueAtTime(0, t + 0.3); vg.gain.linearRampToValueAtTime(gain * 0.08, t + 0.45); vg.gain.linearRampToValueAtTime(0, t + 0.9);
    v.connect(bp); bp.connect(vg); auOut(vg, pos, AU.bus.clank, 3, 1.4); v.start(t + 0.3, Math.random() * 2, 0.7);
  }
}
// a glider's cape catching the thick air: a soft flutter that rises and falls with the hop
function auCape(pos, gain) {
  const c = AU.ctx, t = c.currentTime, dur = rr(0.8, 1.4);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(rr(350, 500), t); bp.frequency.linearRampToValueAtTime(rr(700, 1000), t + dur * 0.5); bp.frequency.linearRampToValueAtTime(rr(300, 450), t + dur); bp.Q.value = 1.4;
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * 0.25, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
  const fl = c.createOscillator(); fl.frequency.value = rr(11, 19); const fg = c.createGain(); fg.gain.value = gain * 0.12; fl.connect(fg); fg.connect(g.gain);
  n.connect(bp); bp.connect(g); auOut(g, pos, AU.bus.whoosh, 3, 1.3);
  n.start(t, Math.random() * 2, dur + 0.05); fl.start(t); fl.stop(t + dur + 0.05);
}
// somebody's pet drone passing close: a small, high, wavering buzz
function auBuzz(pos, gain) {
  const c = AU.ctx, t = c.currentTime, dur = rr(1.2, 2.2);
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = rr(290, 380);
  const vib = c.createOscillator(); vib.frequency.value = rr(5, 9); const vg = c.createGain(); vg.gain.value = rr(8, 20); vib.connect(vg); vg.connect(o.frequency);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 1.5;
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * 0.06, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(bp); bp.connect(g); auOut(g, pos, AU.bus.clank, 3, 1.3);
  o.start(t); o.stop(t + dur + 0.05); vib.start(t); vib.stop(t + dur + 0.05);
}
// a pod passing in its tube overhead: the source really moves along the tube
function auWhoosh(from, to, gain, dur) {
  const c = AU.ctx, t = c.currentTime;
  const n = c.createBufferSource(); n.buffer = AU.white; n.loop = true;
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = rr(1, 2);
  const lo = rr(250, 450), hi = rr(1000, 1800);
  bp.frequency.setValueAtTime(lo, t); bp.frequency.exponentialRampToValueAtTime(hi, t + dur * 0.5); bp.frequency.exponentialRampToValueAtTime(lo * 0.8, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // and a hum from the pod's motor, dropping in pitch as it passes
  const hm = c.createOscillator(); hm.type = "triangle"; hm.frequency.setValueAtTime(rr(160, 240), t); hm.frequency.linearRampToValueAtTime(rr(120, 150), t + dur);
  const hg = c.createGain(); hg.gain.setValueAtTime(0.0001, t); hg.gain.exponentialRampToValueAtTime(gain * 0.25, t + dur * 0.5); hg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(bp); bp.connect(g); hm.connect(hg);
  const m = c.createGain(); g.connect(m); hg.connect(m);
  const p = auOut(m, from, AU.bus.whoosh, 6, 1.0);
  if (p.positionX) { p.positionX.linearRampToValueAtTime(to[0], t + dur); p.positionY.linearRampToValueAtTime(to[1], t + dur); p.positionZ.linearRampToValueAtTime(to[2], t + dur); }
  n.start(t, Math.random() * 2); n.stop(t + dur + 0.1); hm.start(t); hm.stop(t + dur + 0.1);
}
// a flier's call: a glide, a trill or a soft chord swell, blooming in the reverb
function auFlier(pos, gain) {
  const c = AU.ctx, t = c.currentTime, scale = [0, 2, 4, 7, 9, 12, 14, 16], root = pick([392, 349.2, 440]);
  const kind = Math.random();
  const notes = kind < 0.5 ? [pick(scale)] : kind < 0.8 ? [pick(scale), pick(scale), pick(scale)] : [0, 4, 7].map((s) => s + pick([0, 2, 5]));
  const dur = rr(1.6, 3.8), g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + rr(0.3, 0.9)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  notes.forEach((s, i) => {
    const f = root * Math.pow(2, s / 12) * (Math.random() < 0.3 ? 0.5 : 1), st2 = kind >= 0.5 && kind < 0.8 ? t + i * 0.18 : t;
    const bend = Math.pow(2, rr(-4, 3) / 12);
    for (const [m, a] of [[1, 1], [2.01, 0.3], [3.03, 0.12]]) {
      const o = c.createOscillator(); o.frequency.setValueAtTime(f * m, st2); o.frequency.exponentialRampToValueAtTime(f * m * bend, t + dur);
      const og = c.createGain(); og.gain.value = a / notes.length; o.connect(og); og.connect(g); o.start(st2); o.stop(t + dur + 0.1);
    }
  });
  const p = auOut(g, pos, AU.bus.fliers, 20, 0.8);
  const send = c.createGain(); send.gain.value = 1.3; p.connect(send); send.connect(AU.verbIn);
}
// a temple bell: inharmonic partials, a long decay
function auBell(pos, gain) {
  const c = AU.ctx, t = c.currentTime + auDelay(pos), f = rr(140, 190), g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 7);
  for (const [m, a] of [[1, 1], [2.02, 0.6], [2.74, 0.45], [4.1, 0.3], [5.4, 0.2]]) { const o = c.createOscillator(); o.frequency.value = f * m; const og = c.createGain(); og.gain.value = a * 0.3; o.connect(og); og.connect(g); o.start(t); o.stop(t + 7.1); }
  const p = auOut(g, pos, AU.bus.env, 20, 0.7); const s = c.createGain(); s.gain.value = 0.8; p.connect(s); s.connect(AU.verbIn);
}
// wind chimes in the lantern strings
function auChimes(pos, gain) {
  const c = AU.ctx, t = c.currentTime, n = Math.floor(rr(2, 6));
  for (let i = 0; i < n; i++) {
    const tt = t + rr(0, 1.2), f = pick([1318, 1480, 1661, 1976, 2217, 2637]);
    const o = c.createOscillator(); o.frequency.value = f; const o2 = c.createOscillator(); o2.frequency.value = f * 2.76;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(gain * 0.25, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 1.8);
    o.connect(g); o2.connect(g); auOut(g, pos, AU.bus.env, 4, 1.2); o.start(tt); o2.start(tt); o.stop(tt + 1.9); o2.stop(tt + 1.9);
  }
}
// a small service robot chirping to itself
function auChirp(pos, gain) {
  const c = AU.ctx, t = c.currentTime, n = Math.floor(rr(2, 5));
  for (let i = 0; i < n; i++) {
    const tt = t + i * rr(0.07, 0.14), o = c.createOscillator(); o.type = pick(["square", "triangle"]);
    o.frequency.setValueAtTime(rr(900, 2200), tt); o.frequency.exponentialRampToValueAtTime(rr(700, 2600), tt + 0.06);
    const g = c.createGain(); g.gain.setValueAtTime(gain * 0.12, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3000;
    o.connect(f); f.connect(g); auOut(g, pos, AU.bus.env, 3, 1.4); o.start(tt); o.stop(tt + 0.08);
  }
}
// ice cracking in the cold: a sharp snap and a singing ring
function auIce(pos, gain) {
  const c = AU.ctx, t = c.currentTime + auDelay(pos);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  const o = c.createOscillator(); o.frequency.setValueAtTime(rr(2500, 4000), t); o.frequency.exponentialRampToValueAtTime(rr(600, 1000), t + 0.9);
  const og = c.createGain(); og.gain.setValueAtTime(gain * 0.15, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  n.connect(hp); hp.connect(g); o.connect(og);
  const m = c.createGain(); g.connect(m); og.connect(m);
  const p = auOut(m, pos, AU.bus.env, 15, 0.8); const s = c.createGain(); s.gain.value = 1; p.connect(s); s.connect(AU.verbIn);
  n.start(t, Math.random() * 2, 0.1); o.start(t); o.stop(t + 1);
}
// a firework or distant boom: a crack and a thump, arriving late across the cold air
function audioBang(pos, big) {
  if (!AU.ready || !AU.on) return;
  const c = AU.ctx, t = c.currentTime + auDelay(pos);
  const n = c.createBufferSource(); n.buffer = AU.white;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = big ? 600 : 2200;
  const g = c.createGain(); g.gain.setValueAtTime(big ? 0.8 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 4 : 1.2));
  const th = c.createOscillator(); th.frequency.setValueAtTime(big ? 45 : 70, t); th.frequency.exponentialRampToValueAtTime(28, t + 0.6);
  const tg = c.createGain(); tg.gain.setValueAtTime(big ? 1.0 : 0.6, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  n.connect(lp); lp.connect(g); th.connect(tg);
  const m = c.createGain(); g.connect(m); tg.connect(m);
  const p = auOut(m, pos, AU.bus.env, 60, 0.6); const s = c.createGain(); s.gain.value = 0.9; p.connect(s); s.connect(AU.verbIn);
  n.start(t, Math.random() * 1.5, big ? 4 : 1.3); th.start(t); th.stop(t + 0.9);
}
function audioChime() {
  if (!AU.ready) return;
  const c = AU.ctx, t = c.currentTime;
  [0, 4, 7, 12].forEach((s, i) => {
    const o = c.createOscillator(); o.frequency.value = 660 * Math.pow(2, s / 12);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 1.4);
    o.connect(g); g.connect(AU.bus.cue); g.connect(AU.verbIn); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1.5);
  });
}
function audioDepart() {
  if (!AU.ready) return;
  const l = AU.lpos;
  auWhoosh([l[0] - 30, l[1] - 5, l[2]], [l[0] + 30, l[1] + 20, l[2]], 0.4, 3.2);
}

// ---------- continuous sources placed in the world ----------
// each is a looping sound with its own panner; the scene tells us where the nearest one is and how loud it should be
function auLoop(kind) {
  const c = AU.ctx;
  const out = c.createGain(); out.gain.value = 0;
  const p = auPanner([0, 0, 0], kind === "water" ? 10 : kind === "industry" ? 30 : kind === "hive" ? 90 : kind === "beam" ? 60 : 15, 0.9);
  out.connect(p); p.connect(AU.bus.env);
  const n = c.createBufferSource(); n.buffer = kind === "rumble" || kind === "industry" || kind === "dorm" || kind === "hive" ? AU.brown : AU.white; n.loop = true;
  const f = c.createBiquadFilter();
  const mod = c.createGain(); mod.gain.value = 1;
  if (kind === "water") { f.type = "lowpass"; f.frequency.value = 800; }
  else if (kind === "river") { f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1.5; }
  else if (kind === "hiss") { f.type = "highpass"; f.frequency.value = 4500; }
  else if (kind === "rumble") { f.type = "lowpass"; f.frequency.value = 140; }
  else if (kind === "cable") {
    // the skaters' cable running over its pulleys: a hum with a roller's flutter
    f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 3;
    const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 96; const og = c.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(mod); o.start();
    const trem = c.createOscillator(); trem.frequency.value = 6.5; const tg = c.createGain(); tg.gain.value = 0.35; trem.connect(tg); tg.connect(mod.gain); trem.start();
  }
  else if (kind === "dorm") {
    // the dorms: ventilation, and thousands of people murmuring into their headsets behind the walls
    f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 1.2;
    for (const [fq, a] of [[50, 0.12], [100, 0.06], [150.5, 0.03]]) { const o = c.createOscillator(); o.frequency.value = fq; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(mod); o.start(); }
    const am = c.createOscillator(); am.frequency.value = 0.7; const ag = c.createGain(); ag.gain.value = 0.3; am.connect(ag); ag.connect(mod.gain); am.start();
  }
  else if (kind === "beam") {
    // the receiver taking the beam: a high-voltage buzz with a crackle in it
    f.type = "highpass"; f.frequency.value = 2500;
    for (const [fq, a] of [[100, 0.12], [200, 0.08], [300, 0.05]]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = fq; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(mod); o.start(); }
    const cr = c.createOscillator(); cr.type = "square"; cr.frequency.value = 7.3; const cg = c.createGain(); cg.gain.value = 0.25; cr.connect(cg); cg.connect(mod.gain); cr.start();
  }
  else if (kind === "hive") {
    // the Hive: a building-sized air handler, mains hum, and the slow beat of its fans
    f.type = "lowpass"; f.frequency.value = 220;
    for (const [fq, a] of [[50, 0.18], [100, 0.1], [150, 0.05], [37.5, 0.12]]) { const o = c.createOscillator(); o.frequency.value = fq; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(mod); o.start(); }
    const am = c.createOscillator(); am.frequency.value = 0.35; const ag = c.createGain(); ag.gain.value = 0.35; am.connect(ag); ag.connect(mod.gain); am.start();
  }
  else if (kind === "industry") { f.type = "lowpass"; f.frequency.value = 300; const o = c.createOscillator(); o.frequency.value = 55; const og = c.createGain(); og.gain.value = 0.2; o.connect(og); og.connect(mod); o.start(); const o2 = c.createOscillator(); o2.frequency.value = 110.5; const og2 = c.createGain(); og2.gain.value = 0.08; o2.connect(og2); og2.connect(mod); o2.start(); }
  else if (kind === "shimmer") {
    // a flock's soft shimmer: slowly beating high partials
    for (const [fq, a] of [[784, 0.3], [786.5, 0.3], [1175, 0.18], [1568, 0.1]]) { const o = c.createOscillator(); o.frequency.value = fq; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(mod); o.start(); }
    const trem = c.createOscillator(); trem.frequency.value = 0.4; const tg = c.createGain(); tg.gain.value = 0.4; trem.connect(tg); tg.connect(mod.gain); trem.start();
    mod.connect(out); const s = c.createGain(); s.gain.value = 0.8; p.connect(s); s.connect(AU.verbIn);
    return { out, p, n: null, kind };
  }
  n.connect(f); f.connect(mod); mod.connect(out); n.start(0, Math.random() * 2);
  return { out, p, n, f, mod, kind };
}
function auLoopSet(kind, pos, gain) {
  let s = AU.src[kind];
  if (!s) { if (!pos || !(gain > 0.001)) return; s = AU.src[kind] = auLoop(kind); }
  const now = AU.ctx.currentTime;
  if (pos) auSetPos(s.p, pos, 0.3);
  s.out.gain.setTargetAtTime(pos ? gain : 0, now, 0.6);
  // lapping water and gurgling rivers move in slow waves
  if ((kind === "water" || kind === "river") && now > (s.next || 0)) {
    s.next = now + rr(0.6, 1.8);
    s.mod.gain.setTargetAtTime(rr(0.3, 1.1), now, rr(0.2, 0.6));
    if (kind === "river") s.f.frequency.setTargetAtTime(rr(600, 1400), now, 0.2);
  }
}

// ---------- radios: four made-up stations, heard through small speakers in the world ----------
const STATIONS = [
  { name: "Kraken FM", bpm: 84, chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 61, 64, 67]], wave: "sine", beat: "jazz" },
  { name: "Haze Radio", bpm: 96, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], wave: "sawtooth", beat: "arp" },
  { name: "Temple Band", bpm: 50, chords: [[50, 57, 62], [50, 57, 64], [48, 55, 62], [50, 57, 62]], wave: "triangle", beat: "drone" },
  { name: "The Ferry Hour", bpm: 120, chords: [[60, 64, 67], [55, 59, 62], [60, 64, 67], [53, 57, 60]], wave: "square", beat: "waltz" },
];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function auRadio() {
  const c = AU.ctx;
  // a small, boxy speaker: band-limited and a little overdriven
  const inp = c.createGain(); inp.gain.value = 0.5;
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 320;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
  const ws = c.createWaveShaper(); const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); } ws.curve = curve;
  const out = c.createGain(); out.gain.value = 0;
  inp.connect(hp); hp.connect(lp); lp.connect(ws); ws.connect(out);
  const p = auPanner([0, 0, 0], 3, 1.5); out.connect(p); p.connect(AU.bus.radio);
  // a constant faint hiss
  const h = c.createBufferSource(); h.buffer = AU.white; h.loop = true; const hg = c.createGain(); hg.gain.value = 0.015; h.connect(hg); hg.connect(inp); h.start(0, Math.random() * 2);
  return { inp, out, p, st: 0, seg: "static", segEnd: 0, nextBeat: 0, beat: 0, bar: 0 };
}
function auRadioNote(r, midi, t, dur, wave, gain) {
  const c = AU.ctx, o = c.createOscillator(); o.type = wave; o.frequency.value = mtof(midi);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(r.inp); o.start(t); o.stop(t + dur + 0.05);
}
function auRadioStep(r, now) {
  const c = AU.ctx, S = STATIONS[r.st];
  if (now > r.segEnd) {
    // between segments, a moment of tuning static
    r.seg = r.seg === "static" ? (Math.random() < 0.72 ? "music" : "talk") : "static";
    r.segEnd = now + (r.seg === "static" ? rr(0.8, 1.8) : r.seg === "music" ? rr(25, 45) : rr(7, 14));
    if (r.seg === "static") {
      const n = c.createBufferSource(); n.buffer = AU.white; const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 3;
      bp.frequency.setValueAtTime(400, now); bp.frequency.exponentialRampToValueAtTime(3000, now + 0.8); bp.frequency.exponentialRampToValueAtTime(800, now + 1.6);
      const g = c.createGain(); g.gain.value = 0.3; n.connect(bp); bp.connect(g); g.connect(r.inp); n.start(now, Math.random() * 2, 1.8);
      const wh = c.createOscillator(); wh.frequency.setValueAtTime(rr(900, 2000), now); wh.frequency.exponentialRampToValueAtTime(rr(300, 3000), now + 1.2);
      const wg = c.createGain(); wg.gain.setValueAtTime(0.05, now); wg.gain.linearRampToValueAtTime(0, now + 1.4); wh.connect(wg); wg.connect(r.inp); wh.start(now); wh.stop(now + 1.5);
      if (Math.random() < 0.3) r.st = Math.floor(Math.random() * STATIONS.length);
    } else if (r.seg === "talk") {
      // the station's jingle, then the host talking
      [0, 4, 7].forEach((s, i) => auRadioNote(r, 72 + s, now + i * 0.16, 0.5, "triangle", 0.25));
    }
    r.nextBeat = now + 0.2;
  }
  if (r.seg === "static") return;
  if (r.seg === "talk") {
    if (now > r.nextBeat) {
      r.nextBeat = now + rr(0.9, 2.4);
      const voice = r.st === 2 ? 95 : pick([105, 120, 190]);
      const n = Math.floor(rr(4, 10));
      for (let i = 0; i < n; i++) {
        const t = now + i * rr(0.1, 0.17), dur = rr(0.07, 0.18), o = c.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(voice * (1.1 - i * 0.02) * rr(0.95, 1.08), t);
        const V = pick(VOWELS), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = "bandpass"; f1.frequency.value = V[0]; f2.frequency.value = V[1]; f1.Q.value = 6; f2.Q.value = 8;
        const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.25);
        o.connect(g); g.connect(f1); g.connect(f2); f1.connect(r.inp); f2.connect(r.inp); o.start(t); o.stop(t + dur + 0.2);
      }
    }
    return;
  }
  // music: schedule a beat at a time
  const spb = 60 / S.bpm;
  while (r.nextBeat < now + 0.25) {
    const t = r.nextBeat, b = r.beat, per = S.beat === "waltz" ? 3 : 4, ch = S.chords[r.bar % S.chords.length];
    if (S.beat === "jazz") {
      if (b % 2 === 0) auRadioNote(r, ch[0] - 12, t, spb * 0.9, "sine", 0.5);
      if (b % 2 === 1) ch.slice(1).forEach((m) => auRadioNote(r, m, t, spb * 0.7, "triangle", 0.12));
      if (Math.random() < 0.45) auRadioNote(r, pick(ch) + 12 + pick([0, 2, -1]), t + spb * pick([0, 0.5]), spb * 0.6, "sine", 0.18);
      const n = c.createBufferSource(); n.buffer = AU.white; const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 6000; const g = c.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); n.connect(hp); hp.connect(g); g.connect(r.inp); n.start(t, Math.random() * 2, 0.15);
    } else if (S.beat === "arp") {
      for (let k = 0; k < 2; k++) auRadioNote(r, ch[(b * 2 + k) % ch.length] + 12, t + k * spb / 2, spb * 0.45, "sawtooth", 0.08);
      if (b === 0) auRadioNote(r, ch[0] - 12, t, spb * 3.8, "sawtooth", 0.1);
    } else if (S.beat === "drone") {
      if (b === 0) ch.forEach((m) => auRadioNote(r, m - 12, t, spb * 3.9, "triangle", 0.12));
      if (Math.random() < 0.35) auRadioNote(r, pick(ch) + 12, t, 2.5, "sine", 0.2);
    } else {
      if (b === 0) auRadioNote(r, ch[0] - 12, t, spb * 0.9, "square", 0.12);
      else ch.forEach((m) => auRadioNote(r, m, t, spb * 0.6, "square", 0.05));
      if (Math.random() < 0.5) auRadioNote(r, pick(ch) + 12, t, spb * 0.8, "square", 0.06);
    }
    r.beat = (b + 1) % per; if (r.beat === 0) r.bar++;
    r.nextBeat += spb;
  }
}

// ---------- the mix follows the world, every frame ----------
// w: { mode, alt, people, tubes, flierDist, story, tod, snow, speed,
//      places: { sidewalks[], busy[], persons[], tubeLines[], flocks[], water, river, industry, spaceport, wheel,
//                market, pagoda, lamps[], radios[], cold } } (positions in the local frame)
const CHORDS = [
  [[220, 277.2, 329.6, 440], [196, 246.9, 329.6, 392], [174.6, 220, 261.6, 349.2], [196, 246.9, 293.7, 392]],
  [[196, 246.9, 293.7, 392], [174.6, 220, 261.6, 329.6], [164.8, 207.7, 246.9, 329.6], [174.6, 220, 277.2, 349.2]],
  [[174.6, 207.7, 261.6, 311.1], [155.6, 196, 233.1, 311.1], [164.8, 196, 246.9, 293.7], [146.8, 174.6, 220, 277.2]],
  [[164.8, 196, 246.9, 329.6], [146.8, 185, 220, 293.7], [155.6, 196, 233.1, 311.1], [146.8, 174.6, 220, 293.7]],
];
function audioStep(dt, w) {
  if (!AU.ready || !AU.on) return;
  const c = AU.ctx, now = c.currentTime, T = (p, v, k) => p.setTargetAtTime(v, now, k);
  const space = w.mode === "space" || w.alt > 60000;
  const ground = Math.exp(-Math.max(w.alt, 0) / 60);
  const P = w.places || {};
  T(AU.windG.gain, space ? 0 : 0.05 + 0.12 * (1 - ground) + 0.06 * w.snow + 0.04 * Math.min(w.speed / 60, 1), 1.5);
  T(AU.windF.frequency, 250 + 500 * (1 - ground) + 150 * Math.sin(now * 0.07) + 300 * Math.min(w.speed / 80, 1), 2.0);
  // the pad moves slowly through four chords for the time of day
  AU.chordT = (AU.chordT || 0) - dt;
  if (w.tod !== AU.chord || AU.chordT <= 0) { AU.chord = w.tod; AU.chordT = rr(14, 24); AU.chordStep = (AU.chordStep + 1) % 4; CHORDS[w.tod][AU.chordStep].forEach((f, i) => AU.pad[i].frequency.setTargetAtTime(f * 0.5, now, 3)); }
  T(AU.padG.gain, space ? 0.03 : 0.035 + 0.03 * (1 - ground), 2.0);
  T(AU.padF.frequency, 500 + 700 * (w.tod === 0 ? 1 : 0.5), 3.0);
  T(AU.muffle.frequency, typeof roomNow === "function" && roomNow() ? 420 : space ? 6000 : 12000 - 9000 * w.snow, 1.5);
  // our drone's rotors: louder and higher with speed, silent in space and on foot in a story place
  const flying = !space && (w.mode === "surface" || w.mode === "free") ? 1 : 0;
  T(AU.rotorG.gain, flying * (0.015 + 0.025 * Math.min(w.speed / 40, 1)), 0.5);
  AU.rotor.forEach((o, i) => T(o.frequency, (118 + i * 3.5) * (0.85 + 0.4 * Math.min(w.speed / 40, 1)), 0.4));
  T(AU.bus.own.gain, 1, 0.5);
  // the city
  const people = space ? 0 : Math.max(w.people * ground, w.story);
  T(AU.bus.babble.gain, 0.6 * people, 0.8);
  T(AU.bus.clank.gain, space ? 0 : 0.45 * w.people * ground, 0.8);
  T(AU.bus.whoosh.gain, space ? 0 : 0.7 * w.tubes * Math.exp(-Math.max(w.alt - 11, 0) / 50), 0.8);
  T(AU.bus.fliers.gain, space ? 0 : 0.6, 1.0);
  T(AU.bus.env.gain, space ? 0 : 0.8, 1.0);
  T(AU.bus.radio.gain, space ? 0 : 0.5, 1.0);
  const due = (k, rate) => { AU.t[k] = (AU.t[k] || rr(0, 1)) - dt * rate; if (AU.t[k] <= 0) { AU.t[k] = rr(0.5, 1.5); return true; } return false; };
  const near = (arr) => arr && arr.length ? pick(arr) : null;
  // people talking over their suit radios: from a walker you can see (not an android), else from a busy pavement.
  // Footfalls are placed and timed by the walkers themselves (audioFeet in main.js).
  if (people > 0.02 && due("phrase", 3.5 * people)) {
    const hs = (FEET.list || []).filter((q) => q.kind !== 1);
    const at = hs.length ? (() => { const q = pick(hs); return [q.x, 1.6, q.z]; })() : near(P.busy) || near(P.sidewalks);
    if (at) auPhrase(at, rr(0.4, 1));
  }
  auLoopSet("cable", P.cable, space ? 0 : 0.1);
  auLoopSet("dorm", P.dorm, space ? 0 : 0.22);
  if (P.dorm && !space && due("dormvoice", 0.25)) auPhrase([P.dorm[0] + rr(-8, 8), P.dorm[1] + rr(-6, 10), P.dorm[2] + rr(-8, 8)], rr(0.2, 0.4));
  if (w.tubes * ground > 0.05 && due("whoosh", 0.4 * w.tubes) && P.tubeLines && P.tubeLines.length) {
    const L = pick(P.tubeLines), s = Math.random() < 0.5 ? -1 : 1, len = rr(90, 160);
    auWhoosh([L[0] - L[3] * s * len, L[1], L[2] - L[4] * s * len], [L[0] + L[3] * s * len, L[1], L[2] + L[4] * s * len], rr(0.3, 0.6), rr(2.2, 3.6));
  }
  // fliers: a soft shimmer from the nearest flock, and calls from within it
  const fl = space ? 0 : Math.exp(-w.flierDist / 90);
  if (P.flocks && P.flocks.length) auLoopSet("shimmer", P.flocks[0], 0.05 * fl);
  if (fl > 0.03 && due("flier", 0.9 * fl + 0.08) && P.flocks && P.flocks.length) { const f = pick(P.flocks.slice(0, 2)); auFlier([f[0] + rr(-15, 15), f[1] + rr(-5, 5), f[2] + rr(-15, 15)], rr(0.2, 0.45)); }
  // the places around us
  auLoopSet("water", P.water, space ? 0 : 0.25);
  auLoopSet("river", P.river, space ? 0 : 0.18);
  auLoopSet("industry", P.industry, space ? 0 : 0.35);
  auLoopSet("hive", P.hive, space ? 0 : 0.3);
  auLoopSet("beam", P.fab, space ? 0 : 0.35);
  auLoopSet("rumble", P.spaceport, space ? 0 : 0.4);
  auLoopSet("hiss", P.lamps && P.lamps.length ? P.lamps[0] : null, space ? 0 : 0.08 + 0.1 * w.snow);
  if (P.pagoda && due("bell", 0.035)) auBell(P.pagoda, 0.35);
  if ((P.pagoda || P.market) && due("chimes", 0.12)) auChimes(P.market || P.pagoda, 0.5);
  if (P.market && due("vendor", 0.08)) auVendor(P.market);
  if (P.wheel && due("creak", 0.1)) { const t = c.currentTime, o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(rr(70, 110), t); o.frequency.linearRampToValueAtTime(rr(50, 140), t + 0.9); const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = rr(400, 900); bp.Q.value = 9; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(bp); bp.connect(g); auOut(g, P.wheel, AU.bus.env, 25, 0.8); o.start(t); o.stop(t + 1.1); }
  if (w.people * ground > 0.1 && due("chirp", 0.15) && P.sidewalks && P.sidewalks.length) auChirp(pick(P.sidewalks), 0.6);
  if (P.cold && (w.tod >= 2) && due("ice", 0.05)) auIce(P.cold, 0.5);
  // radios: each nearby set plays its own station
  const want = space ? [] : (P.radios || []).slice(0, 3);
  while (AU.radios.length < want.length) { const r = auRadio(); r.st = Math.floor(Math.random() * STATIONS.length); AU.radios.push(r); }
  AU.radios.forEach((r, i) => {
    const at = want[i];
    if (at) { if (at[3] !== undefined && r.fixed !== at[3]) { r.fixed = at[3]; r.st = at[3]; } auSetPos(r.p, at, 0.3); r.out.gain.setTargetAtTime(0.38, now, 0.5); auRadioStep(r, now); }
    else r.out.gain.setTargetAtTime(0, now, 0.5);
  });
}

// ---------- event sounds ----------
// a heat pipe bursting: a pressure thump, then a long hiss that fades
function audioSteam(pos) {
  if (!AU.ready || !AU.on) return;
  const c = AU.ctx, t = c.currentTime + auDelay(pos);
  const n = c.createBufferSource(); n.buffer = AU.white; n.loop = true;
  const hp = c.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.setValueAtTime(3500, t); hp.frequency.exponentialRampToValueAtTime(1800, t + 8); hp.Q.value = 0.6;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 9);
  const th = c.createOscillator(); th.frequency.setValueAtTime(60, t); th.frequency.exponentialRampToValueAtTime(30, t + 0.4);
  const tg = c.createGain(); tg.gain.setValueAtTime(0.7, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  n.connect(hp); hp.connect(g); th.connect(tg);
  const m = c.createGain(); g.connect(m); tg.connect(m);
  auOut(m, pos, AU.bus.env, 12, 0.9);
  n.start(t, Math.random() * 2); n.stop(t + 9.2); th.start(t); th.stop(t + 0.6);
}
// an emergency pod: a two-tone wail moving along a tube overhead
function audioSiren(from, to, dur) {
  if (!AU.ready || !AU.on) return;
  const c = AU.ctx, t = c.currentTime;
  const o = c.createOscillator(); o.type = "sawtooth";
  for (let k = 0; k < dur / 0.6; k++) o.frequency.setValueAtTime(k % 2 ? 620 : 830, t + k * 0.6);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.5); g.gain.setValueAtTime(0.3, t + dur - 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); lp.connect(g);
  const p = auOut(g, from, AU.bus.env, 10, 0.9);
  if (p.positionX) { p.positionX.linearRampToValueAtTime(to[0], t + dur); p.positionY.linearRampToValueAtTime(to[1], t + dur); p.positionZ.linearRampToValueAtTime(to[2], t + dur); }
  o.start(t); o.stop(t + dur + 0.1);
}
// the power failing: a heavy electrical clunk and a dying hum
function audioThunk(pos) {
  if (!AU.ready || !AU.on) return;
  const c = AU.ctx, t = c.currentTime + auDelay(pos);
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(30, t + 2.5);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 400;
  const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  o.connect(lp); lp.connect(g);
  const n = c.createBufferSource(); n.buffer = AU.brown; const ng = c.createGain(); ng.gain.setValueAtTime(0.9, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); n.connect(ng);
  const m = c.createGain(); g.connect(m); ng.connect(m);
  auOut(m, pos, AU.bus.env, 25, 0.8);
  o.start(t); o.stop(t + 2.7); n.start(t, 0, 0.35);
  for (let i = 0; i < 4; i++) setTimeout(() => { if (AU.ready) auPhrase([pos[0] + rr(-20, 20), 1.6, pos[2] + rr(-20, 20)], 0.8); }, 400 + i * 350);
}
// a flock startled into the air: a flurry of calls
function audioFlurry(pos) {
  if (!AU.ready || !AU.on) return;
  for (let i = 0; i < 6; i++) setTimeout(() => { if (AU.ready) auFlier([pos[0] + rr(-20, 20), pos[1] + rr(-8, 8), pos[2] + rr(-20, 20)], rr(0.3, 0.5)); }, i * rr(90, 220));
}
// a rush at the market: vendors calling, one after another
function audioRush(pos) {
  if (!AU.ready || !AU.on) return;
  for (let i = 0; i < 4; i++) setTimeout(() => { if (AU.ready) auVendor([pos[0] + rr(-25, 25), 3, pos[2] + rr(-25, 25)]); }, i * rr(900, 2200));
}

// sky lanterns going up: soft chimes and a murmur of appreciation
function audioLanterns(pos) {
  if (!AU.ready || !AU.on) return;
  auChimes([pos[0], pos[1] + 4, pos[2]], 0.6);
  for (let i = 0; i < 3; i++) setTimeout(() => { if (AU.ready) auPhrase([pos[0] + rr(-10, 10), 1.6, pos[2] + rr(-10, 10)], 0.6); }, 600 + i * 500);
}

// ---------- the big city: horns, public address, flying cars, and the brass pad ----------
const BRASS = [[43, 50, 55, 58, 62, 67], [41, 48, 53, 56, 60, 65], [39, 46, 51, 55, 58, 63], [38, 45, 50, 53, 57, 62]];
function auHorn() {
  const c = AU.ctx, l = AU.lpos, a = Math.random() * 6.283, d = rr(900, 2200);
  const pos = [l[0] + Math.cos(a) * d, 60, l[2] + Math.sin(a) * d], t = c.currentTime + auDelay(pos);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.6); g.gain.setValueAtTime(0.45, t + 2.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(180, t); lp.frequency.linearRampToValueAtTime(420, t + 1.2); lp.frequency.linearRampToValueAtTime(220, t + 4.5);
  for (const f of [48.99, 49.4, 73.4]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 4.6); }
  lp.connect(g);
  const p = auOut(g, pos, AU.bus.env, 300, 0.5); const s2 = c.createGain(); s2.gain.value = 1.4; p.connect(s2); s2.connect(AU.verbIn);
}
function auAnnounce() {
  const c = AU.ctx, l = AU.lpos, a = Math.random() * 6.283, d = rr(200, 600);
  const pos = [l[0] + Math.cos(a) * d, rr(40, 120), l[2] + Math.sin(a) * d], t = c.currentTime + auDelay(pos);
  // echoing off the towers: a feedback delay
  const inp = c.createGain(); inp.gain.value = 0.9;
  const dl = c.createDelay(2); dl.delayTime.value = rr(0.28, 0.42); const fb = c.createGain(); fb.gain.value = 0.42;
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200; bp.Q.value = 0.8;
  inp.connect(bp); bp.connect(dl); dl.connect(fb); fb.connect(dl);
  const out = c.createGain(); out.gain.value = 1; bp.connect(out); dl.connect(out);
  const p = auOut(out, pos, AU.bus.env, 120, 0.6); const sv = c.createGain(); sv.gain.value = 0.9; p.connect(sv); sv.connect(AU.verbIn);
  // a two-note chime, then the announcement
  [[659.3, 0], [523.3, 0.45]].forEach(([f, dt]) => { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.4, t + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 1.2); o.connect(g); g.connect(inp); o.start(t + dt); o.stop(t + dt + 1.3); });
  const voice = pick([110, 190]), n = Math.floor(rr(10, 18));
  for (let i = 0; i < n; i++) {
    const tt = t + 1.3 + i * rr(0.11, 0.17), dur = rr(0.08, 0.18), o = c.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(voice * (1.05 - i * 0.006) * rr(0.96, 1.05), tt);
    const V = pick(VOWELS), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = "bandpass"; f1.frequency.value = V[0]; f2.frequency.value = V[1]; f1.Q.value = 6; f2.Q.value = 8;
    const g = c.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.7, tt + 0.02); g.gain.setTargetAtTime(0, tt + dur * 0.6, dur * 0.25);
    o.connect(g); g.connect(f1); g.connect(f2); f1.connect(inp); f2.connect(inp); o.start(tt); o.stop(tt + dur + 0.2);
  }
}
function auSpinner() {
  const l = AU.lpos, a = Math.random() * 6.283, h = rr(40, 80), len = rr(250, 400);
  const from = [l[0] + Math.cos(a) * len, l[1] + h, l[2] + Math.sin(a) * len], to = [l[0] - Math.cos(a) * len, l[1] + h, l[2] - Math.sin(a) * len];
  const c = AU.ctx, t = c.currentTime, dur = rr(5, 8);
  auWhoosh(from, to, 0.5, dur);
  // the turbine: a low, gliding hum
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(rr(80, 110), t); o.frequency.linearRampToValueAtTime(rr(55, 70), t + dur);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 350;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); lp.connect(g);
  const p = auOut(g, from, AU.bus.env, 25, 0.9);
  if (p.positionX) { p.positionX.linearRampToValueAtTime(to[0], t + dur); p.positionY.linearRampToValueAtTime(to[1], t + dur); p.positionZ.linearRampToValueAtTime(to[2], t + dur); }
  o.start(t); o.stop(t + dur + 0.1);
}
function audioCity(dt, w) {
  if (!AU.ready || !AU.on || !AU.brass) return;
  const c = AU.ctx, now = c.currentTime, space = w.mode === "space" || w.alt > 60000;
  const city = space ? 0 : Math.min(1, w.tubes * 1.5 + 0.25) * Math.exp(-Math.max(w.alt, 0) / 3000);
  const night = w.tod >= 1 ? 1 : 0.5;
  AU.brassG.gain.setTargetAtTime(0.016 * city * night, now, 3);
  AU.brassT = (AU.brassT || 0) - dt;
  if (AU.brassT <= 0) { AU.brassT = rr(14, 24); AU.brassK = ((AU.brassK || 0) + 1 + (Math.random() < 0.3 ? 1 : 0)) % 4; BRASS[AU.brassK].forEach((m, i) => AU.brass[i].frequency.setTargetAtTime(440 * Math.pow(2, (m - 69) / 12), now, 2.5)); }
  const due = (k, rate) => { AU.t[k] = (AU.t[k] === undefined ? rr(0.3, 1) : AU.t[k]) - dt * rate; if (AU.t[k] <= 0) { AU.t[k] = rr(0.6, 1.4); return true; } return false; };
  if (city > 0.2 && due("horn", 0.012)) auHorn();
  if (city > 0.3 && due("pa", 0.014)) auAnnounce();
  if (city > 0.2 && w.alt < 250 && due("spinner", 0.03)) auSpinner();
  auRadioAct(dt, city, night);
}
// The radio layer, in the mood of Kraftwerk's Radio-Activity (no melody, no words, nothing sampled): a Geiger counter
// ticking at a slowly wandering rate, the masts' Morse as a faint sine on the air (same key as the lights,
// morse.js), a tuning sweep now and then, and a slow low call far off, like a whale's across an ocean.
function auRadioAct(dt, city, night) {
  const c = AU.ctx, now = c.currentTime;
  if (!AU.ra) {
    const bus = c.createGain(); bus.gain.value = 0; bus.connect(AU.muffle);
    const send = c.createGain(); send.gain.value = 0.5; bus.connect(send); send.connect(AU.verbIn);
    const mo = c.createOscillator(); mo.frequency.value = 690;
    const mg = c.createGain(); mg.gain.value = 0;
    mo.connect(mg); mg.connect(bus); mo.start();
    AU.ra = { bus, mg, geiger: 0, sweepT: rr(8, 20), callT: rr(20, 40), lastKey: 0 };
  }
  const R = AU.ra;
  R.bus.gain.setTargetAtTime(0.5 * (0.35 + 0.65 * city) * (0.6 + 0.4 * night), now, 2);
  // Morse, in step with the masts
  const k = typeof MORSE !== "undefined" ? MORSE.key : 0;
  if (k !== R.lastKey) { R.mg.gain.setTargetAtTime(k ? 0.028 : 0, now, 0.006); R.lastKey = k; }
  // Geiger clicks: a Poisson process whose rate drifts between about 0.4 and 6 a second
  const rate = 0.4 + 5.6 * Math.pow(0.5 + 0.5 * Math.sin(now * 0.037) * Math.sin(now * 0.011 + 1.3), 3);
  R.geiger += dt * rate;
  while (R.geiger > 0 && Math.random() < Math.min(1, R.geiger)) {
    R.geiger -= 1;
    const src = c.createBufferSource(); src.buffer = AU.white;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
    const g = c.createGain(), t0 = now + Math.random() * dt;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.09, t0 + 0.0008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.012);
    src.connect(hp); hp.connect(g); g.connect(R.bus);
    src.start(t0, Math.random() * 2, 0.02);
  }
  if (R.geiger < 0) R.geiger = 0;
  // a tuning sweep: band-passed noise gliding up, and the whistle of a carrier passing through
  R.sweepT -= dt;
  if (R.sweepT <= 0) {
    R.sweepT = rr(25, 55);
    const src = c.createBufferSource(); src.buffer = AU.white; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 6;
    bp.frequency.setValueAtTime(300, now); bp.frequency.exponentialRampToValueAtTime(2600, now + 3.5);
    const g = c.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.05, now + 0.8); g.gain.linearRampToValueAtTime(0, now + 3.6);
    const wh = c.createOscillator(); wh.frequency.setValueAtTime(1800, now + 1.2); wh.frequency.exponentialRampToValueAtTime(220, now + 2.4);
    const wg = c.createGain(); wg.gain.setValueAtTime(0, now + 1.2); wg.gain.linearRampToValueAtTime(0.012, now + 1.7); wg.gain.linearRampToValueAtTime(0, now + 2.4);
    src.connect(bp); bp.connect(g); g.connect(R.bus); wh.connect(wg); wg.connect(R.bus);
    src.start(now); src.stop(now + 3.8); wh.start(now + 1.2); wh.stop(now + 2.5);
  }
  // the far call: a slow glide in the low bass with a few harmonics (a phone speaker hears the harmonics)
  R.callT -= dt;
  if (R.callT <= 0) {
    R.callT = rr(40, 90);
    const f0 = rr(48, 62), T = rr(4, 7);
    const g = c.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.07, now + T * 0.35); g.gain.linearRampToValueAtTime(0, now + T);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    for (const [h, a] of [[1, 1], [2, 0.5], [3, 0.3], [5, 0.12]]) {
      const o = c.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(f0 * h, now); o.frequency.linearRampToValueAtTime(f0 * h * 0.72, now + T);
      const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(now); o.stop(now + T + 0.1);
    }
    lp.connect(g); g.connect(R.bus); g.connect(AU.verbIn);
  }
}

// Drift City's players on the stands of two rooms, in the room's own axes (x forward from the door, z to the right,
// y up from the floor): [x, y, z, facing (0 = toward the far end, pi/2 = to the right), hue, pose (propPerson: 0
// stand, 2 sit, 4 drums)]. Kinds 3 the Lantern Cellar, 4 the Warmhouse club. One list: venue.js (Drift's sound, by
// scripts/drift-sound.mjs and expedition.mjs) and titan-props.js (the players drawn in #titancity) both read it.
const ROOM_BAND = Object.freeze({
  3: [[12.4, 0.3, 0.15, 1.57, 0.62, 4], [12.75, 0.3, -1.05, 3.14, 0.08, 0], [11.65, 0.3, -0.2, 3.14, 0.35, 0]],
  4: [[24.6, 0.7, 1.75, 1.57, 0.7, 4], [23.75, 0.7, 1.15, 3.14, 0.15, 0], [24.05, 0.7, -2.8, 0.0, 0.9, 2]],
})

// ---------- music in the venues: played live, a different band in each room ----------
// When you stand in a venue's room (roomNow in tales.js), its music fades in and the street outside drops to a murmur
// through the walls (AU.outside). Nothing is recorded or sampled: every note is synthesised here with Web Audio and
// scheduled a quarter of a second ahead, from chord changes and simple rules for each player.
//   1 the Cold Tap: a jukebox in the corner, a slow soul-blues shuffle through a small speaker.
//   2 the Low Orbit: lounge for ship crews, electric piano and a soft bossa pulse from the ceiling speakers.
//   3 the Lantern Cellar: the late jam, live and loud: swing ride, brushes, walking bass, piano comping, a tenor
//     improvising in phrases.
//   4 the Warmhouse club: a piano trio playing a ballad before the set, in a big warm room.
// How it is built and how to change it: the drift-city skill, "Music in the venues".
const VENUE = { k: 0, out: null, g: null, verb: null, next: 0, beat: 0, bar: 0, lead: null, style: null,
  nb: 0, marks: [], gapFrom: -1, gapUntil: -1, bpmMul: 1, crowd: null, cNext: 0 };
// Tunes end. Each style plays `tune` bars, then stops for `gap` seconds: the room claps (`clap`, 0 for the jukebox,
// which only changes its record), the talk comes up, and the live bands count the next one in. The next tune is a
// little faster or slower. Owner, September 2026: the rooms were "eerily empty"; music that never breathes, no crowd
// and no applause were a large part of that.
const VENUE_SHAPE = { 1: { tune: 24, gap: 3, clap: 0 }, 2: { tune: 32, gap: 5, clap: 0.35 }, 3: { tune: 48, gap: 6, clap: 0.9 }, 4: { tune: 32, gap: 7, clap: 0.75 } };
// the players on the stand: ROOM_BAND, in room-band.js (an ES module that titan-props.js imports; the assemblers
// scripts/drift-sound.mjs and expedition.mjs put it in this scope)
function roomBand(R, out) {
  for (const m of ROOM_BAND[R.room] || []) {
    const c = Math.cos(R.yaw), s = Math.sin(R.yaw);
    out.push({ kind: 0, x: R.x + c * m[0] - s * m[2], y: R.y - 1.7 + m[1], z: R.z + s * m[0] + c * m[2], rot: Math.PI / 2 - (R.yaw + m[3]), scale: 1, hue: m[4], param: m[5] });
  }
}
// the crowd, from three two-second recordings (audio/crowd, ElevenLabs sound effects): grains of about a second from
// random points, at slightly different speeds, overlapping, panned about; level while the band plays and between tunes
const VENUE_CROWD = { 1: { set: ["bar-a", "bar-b"], lvl: 0.5, play: 0.9 }, 2: { set: ["bar-b", "club"], lvl: 0.38, play: 0.85 },
  3: { set: ["bar-a", "bar-b", "club"], lvl: 0.55, play: 0.8 }, 4: { set: ["club", "bar-b"], lvl: 0.5, play: 0.35 } };
const CROWD_BUF = {};
function crowdLoad() {
  if (CROWD_BUF.asked || typeof fetch !== "function") return;
  CROWD_BUF.asked = true;
  for (const n of ["bar-a", "bar-b", "club", "applause"]) {
    fetch(new URL("titan/audio/crowd/" + n + ".mp3", document.baseURI)).then((r) => r.arrayBuffer()).then((b) => AU.ctx.decodeAudioData(b)).then((d) => { CROWD_BUF[n] = d; }).catch(() => {});
  }
}
function crowdGrain(t, lvl) {
  const set = VENUE_CROWD[VENUE.k].set.map((n) => CROWD_BUF[n]).filter(Boolean);
  if (!set.length || !VENUE.crowd) return;
  const c = AU.ctx, buf = set[Math.floor(Math.random() * set.length)], d = Math.min(1.0, buf.duration * 0.5);
  const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = rr(0.9, 1.1);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + d * 0.35); g.gain.setValueAtTime(lvl, t + d * 0.65); g.gain.linearRampToValueAtTime(0, t + d);
  let last = g;
  if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = rr(-0.7, 0.7); g.connect(pn); last = pn; }
  src.connect(g); last.connect(VENUE.crowd);
  src.start(t, Math.random() * (buf.duration - d - 0.02)); src.stop(t + d + 0.05);
}
function crowdClap(t, lvl) {
  const buf = CROWD_BUF.applause;
  if (!buf || !VENUE.crowd || lvl <= 0) return;
  for (const [dt, rate, v] of [[0, 1, 1], [0.35, 0.93, 0.7]]) {
    const src = AU.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
    const g = AU.ctx.createGain(); g.gain.value = lvl * v; src.connect(g); g.connect(VENUE.crowd); src.start(t + dt);
  }
}
// the band's position for the lights and the people (main.js puts it in ev.wx.w): beats since the room began, while a
// tune plays; -1 to -2 through the break between tunes. Without sound, the same shape runs on the page's clock.
function venueBand(k, clock) {
  const Sh = VENUE_SHAPE[k], S = VENUE_STYLES[k];
  if (!Sh) return -1;
  if (typeof AU !== "undefined" && AU.ready && AU.on && VENUE.out && VENUE.k === k) {
    const now = AU.ctx.currentTime;
    if (now >= VENUE.gapFrom && now < VENUE.gapUntil) return -1 - (now - VENUE.gapFrom) / (VENUE.gapUntil - VENUE.gapFrom);
    let m = null;
    for (const x of VENUE.marks) if (x[0] <= now) m = x;
    return m ? (m[1] + (now - m[0]) / m[2]) % 512 : -1;
  }
  const tl = Sh.tune * S.beats * 60 / S.bpm, ph = clock % (tl + Sh.gap);
  return ph < tl ? (ph * S.bpm / 60) % 512 : -1 - (ph - tl) / Sh.gap;
}
const VENUE_STYLES = {
  1: { bpm: 70, swing: 0.67, beats: 4, key: 55, verb: 0.7, chords: [[0, "7"], [0, "7"], [0, "7"], [0, "7"], [5, "7"], [5, "7"], [0, "7"], [0, "7"], [7, "7"], [5, "7"], [0, "7"], [7, "7"]],
    parts: { bass: "two", keys: "organ", drums: "shuffle", lead: "guitar" }, lead: [52, 74], phrase: 0.55, radio: true },
  2: { bpm: 84, swing: 0.5, beats: 4, key: 50, verb: 1.3, chords: [[0, "maj7"], [0, "maj7"], [5, "maj7"], [5, "maj7"], [9, "m9"], [2, "m9"], [7, "9"], [7, "9"]],
    parts: { bass: "bossa", keys: "epiano", drums: "bossa", lead: "vibes" }, lead: [62, 84], phrase: 0.35 },
  3: { bpm: 132, swing: 0.66, beats: 4, key: 58, verb: 0.9, chords: [[2, "m7"], [7, "7"], [0, "maj7"], [0, "maj7"], [2, "m7"], [7, "7"], [0, "maj7"], [9, "7"], [2, "m7"], [7, "7"], [4, "m7"], [9, "7"], [2, "m7"], [7, "7"], [0, "maj7"], [0, "maj7"]],
    parts: { bass: "walk", keys: "comp", drums: "swing", lead: "sax" }, lead: [49, 75], phrase: 0.75 },
  4: { bpm: 64, swing: 0.6, beats: 4, key: 51, verb: 2.4, chords: [[0, "maj7"], [9, "m7"], [2, "m7"], [7, "7"], [4, "m7"], [9, "7"], [2, "m7"], [7, "7"]],
    parts: { bass: "two", keys: "ballad", drums: "brushes", lead: "piano" }, lead: [67, 86], phrase: 0.6 },
};
const VENUE_Q = { maj7: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10, 14], m9: [0, 3, 7, 10, 14], 7: [0, 4, 7, 10, 14], 9: [0, 4, 7, 10, 14] };
// the scale an improviser uses over each kind of chord
const VENUE_SCALE = { maj7: [0, 2, 4, 7, 9, 11], m7: [0, 2, 3, 5, 7, 9, 10], m9: [0, 2, 3, 5, 7, 9, 10], 7: [0, 2, 3, 4, 7, 9, 10], 9: [0, 2, 4, 5, 7, 9, 10] };
const vHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function venueIR(c, secs, bright) {
  const len = Math.floor(c.sampleRate * secs), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * bright; d[i] = lp * Math.pow(1 - i / len, 3); }
  }
  return ir;
}
// the room's sound: a gain to fade the whole band, its own reverb, and for the jukebox a small speaker's band
function venueBuild(k) {
  const c = AU.ctx, S = VENUE_STYLES[k];
  if (VENUE.out) { const o = VENUE.out; o.gain.setTargetAtTime(0, c.currentTime, 0.3); setTimeout(() => o.disconnect(), 2000); }
  const out = c.createGain(); out.gain.value = 0; out.connect(AU.master);
  const g = c.createGain(); g.gain.value = 1;
  let last = g;
  if (S.radio) {
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 170;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3600;
    const sh = c.createWaveShaper(), cv = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; cv[i] = Math.tanh(x * 1.8) * 0.8; }
    sh.curve = cv;
    g.connect(hp); hp.connect(sh); sh.connect(lp); last = lp;
  }
  last.connect(out);
  const crowd = c.createGain(); crowd.gain.value = 1; crowd.connect(out);
  crowdLoad();
  const verb = c.createConvolver(); verb.buffer = venueIR(c, S.verb, k === 4 ? 0.35 : 0.6);
  const send = c.createGain(); send.gain.value = k === 4 ? 0.5 : 0.3;
  last.connect(send); send.connect(verb); verb.connect(out);
  Object.assign(VENUE, { k, out, g, crowd, style: S, next: c.currentTime + 0.3, beat: 0, bar: 0, lead: null, marks: [], gapFrom: -1, gapUntil: -1, bpmMul: 1, cNext: c.currentTime });
}
// ---------- the players' instruments ----------
function vEnv(g, t, a, peak, tau, end) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tau);
  return end;
}
function vOsc(type, f, t, end, dest) { const o = AU.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(t); o.stop(end); return o; }
function vNoise(t, end, dest) { const s = AU.ctx.createBufferSource(); s.buffer = AU.white; s.loop = true; s.connect(dest); s.start(t, Math.random() * 2); s.stop(end); return s; }
function vFilt(type, f, q, dest) { const b = AU.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }
function vGain(dest) { const g = AU.ctx.createGain(); g.gain.value = 0; g.connect(dest); return g; }
// an upright bass: a round low pluck with a little thump at the front
function vBass(t, m, d, v) {
  const G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 0.4;
  vEnv(g, t, 0.008, 0.5 * v, Math.max(0.18, d * 0.55), end);
  const lp = vFilt("lowpass", 700, 0.8, g);
  vOsc("triangle", f, t, end, lp); vOsc("sine", f, t, end, g);
  const k = vGain(G); vEnv(k, t, 0.002, 0.12 * v, 0.02, t + 0.1); vNoise(t, t + 0.1, vFilt("lowpass", 900, 1, k));
}
// an electric piano: a sine struck by a sine (FM), the bell fading faster than the tone
function vEP(t, m, d, v) {
  const c = AU.ctx, G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 1.2;
  vEnv(g, t, 0.004, 0.13 * v, 0.9, end);
  const car = c.createOscillator(); car.frequency.value = f;
  const mod = c.createOscillator(); mod.frequency.value = f;
  const mg = c.createGain(); mg.gain.setValueAtTime(f * 2.2, t); mg.gain.setTargetAtTime(f * 0.25, t, 0.25);
  mod.connect(mg); mg.connect(car.frequency); car.connect(g);
  car.start(t); mod.start(t); car.stop(end); mod.stop(end);
}
// an acoustic piano: a few stretched partials, the higher ones dying first, and a hammer's knock
function vPiano(t, m, d, v) {
  const G = VENUE.g, f = vHz(m), end = t + Math.max(d, 1.2) + 1.5;
  [[1, 1, 1.6], [2.003, 0.45, 0.9], [3.009, 0.22, 0.55], [4.02, 0.12, 0.35]].forEach(([h, a, tau]) => {
    const g = vGain(G); vEnv(g, t, 0.003, 0.11 * v * a, tau * Math.min(1.6, 300 / f + 0.6), end); vOsc("sine", f * h, t, end, g);
  });
  const k = vGain(G); vEnv(k, t, 0.001, 0.03 * v, 0.015, t + 0.06); vNoise(t, t + 0.06, vFilt("bandpass", 2500, 1, k));
}
// an organ, for the jukebox record: drawbars, a slow swell
function vOrgan(t, m, d, v) {
  const G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 0.3;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * v, t + 0.05); g.gain.setValueAtTime(0.05 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.2);
  [1, 2, 3, 4].forEach((h, i) => { const hg = vGain(g); hg.gain.value = [1, 0.6, 0.35, 0.2][i]; vOsc("sine", f * h, t, end, hg); });
}
// a tenor saxophone: a sawtooth through a breathy formant, the vibrato growing into long notes
function vSax(t, m, d, v) {
  const c = AU.ctx, G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 0.12;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.035); g.gain.setValueAtTime(0.08 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.1);
  const lp = vFilt("lowpass", 1400 + 1800 * v, 0.7, g), bp = vFilt("peaking", 1100, 1.4, lp); bp.gain.value = 8;
  const o = vOsc("sawtooth", f, t, end, bp);
  if (d > 0.3) {
    const lfo = c.createOscillator(); lfo.frequency.value = 5.3;
    const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + d);
    lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(end);
  }
  o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.04);
  const bg = vGain(G); vEnv(bg, t, 0.02, 0.012 * v, 0.08, t + 0.3); vNoise(t, t + 0.3, vFilt("bandpass", 2400, 0.8, bg));
}
// a guitar on the record: a quick bright pluck
function vGuitar(t, m, d, v) {
  const G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 0.5;
  vEnv(g, t, 0.003, 0.09 * v, Math.max(0.15, d * 0.6), end);
  const lp = vFilt("lowpass", 2600, 2, g); lp.frequency.setValueAtTime(4200, t); lp.frequency.setTargetAtTime(1200, t, 0.15);
  vOsc("sawtooth", f, t, end, lp); vOsc("square", f * 1.003, t, end, vFilt("lowpass", 1500, 0.5, lp));
}
// vibraphone: a pure bar with a slow tremolo
function vVibes(t, m, d, v) {
  const c = AU.ctx, G = VENUE.g, g = vGain(G), f = vHz(m), end = t + d + 1.6;
  vEnv(g, t, 0.002, 0.07 * v, 1.1, end);
  const tr = c.createGain(); tr.gain.value = 0.7; tr.connect(g);
  const lfo = c.createOscillator(); lfo.frequency.value = 5.5; const lg = c.createGain(); lg.gain.value = 0.3; lfo.connect(lg); lg.connect(tr.gain); lfo.start(t); lfo.stop(end);
  vOsc("sine", f, t, end, tr); const h = vGain(tr); vEnv(h, t, 0.002, 0.25, 0.15, end); vOsc("sine", f * 4, t, end, h);
}
function vDrum(kind, t, v) {
  const G = VENUE.g, g = vGain(G);
  if (kind === "ride") { vEnv(g, t, 0.002, 0.05 * v, 0.35, t + 1.2); const bp = vFilt("bandpass", 7200, 1.2, g); vNoise(t, t + 1.2, bp); [3160, 4830, 5920].forEach((f) => { const q = vGain(bp); q.gain.value = 0.4; vOsc("square", f * rr(0.99, 1.01), t, t + 1.2, q); }); }
  else if (kind === "hat") { vEnv(g, t, 0.001, 0.05 * v, 0.03, t + 0.15); vNoise(t, t + 0.15, vFilt("highpass", 7500, 0.7, g)); }
  else if (kind === "brush") { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045 * v, t + 0.06); g.gain.setTargetAtTime(0, t + 0.07, 0.09); vNoise(t, t + 0.5, vFilt("bandpass", 3200, 0.6, g)); }
  else if (kind === "snare") { vEnv(g, t, 0.001, 0.12 * v, 0.07, t + 0.35); vNoise(t, t + 0.35, vFilt("bandpass", 2200, 0.8, g)); const b = vGain(G); vEnv(b, t, 0.001, 0.08 * v, 0.04, t + 0.2); vOsc("triangle", 190, t, t + 0.2, b); }
  else if (kind === "kick") { vEnv(g, t, 0.002, 0.35 * v, 0.12, t + 0.5); const o = vOsc("sine", 95, t, t + 0.5, g); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.2); }
  else if (kind === "rim") { vEnv(g, t, 0.001, 0.06 * v, 0.02, t + 0.1); vOsc("triangle", 1700, t, t + 0.1, g); vNoise(t, t + 0.05, vFilt("bandpass", 3000, 2, g)); }
}
// ---------- the players ----------
function vChordTones(ch, base) { return VENUE_Q[ch[1]].map((i) => base + ch[0] + i); }
function vNear(m, lo, hi) { while (m < lo) m += 12; while (m > hi) m -= 12; return m; }
// one beat of the band: t is its start, b its number in the bar, B the beat length in seconds
function venueBeat(t, b, B) {
  const S = VENUE.style, P = S.parts, ch = S.chords[VENUE.bar % S.chords.length], nx = S.chords[(VENUE.bar + 1) % S.chords.length];
  const off = t + B * S.swing, hum = () => rr(-0.008, 0.008);
  const root = vNear(S.key - 24 + ch[0], 33, 45), tones = vChordTones(ch, S.key - 12);
  // bass
  if (P.bass === "walk") {
    let m = root;
    if (b === 1) m = vNear(root + pick([VENUE_Q[ch[1]][1], 7, 9]), 33, 50);
    if (b === 2) m = vNear(root + 7, 33, 50);
    if (b === 3) { const nr = vNear(S.key - 24 + nx[0], 33, 45); m = nr + (Math.random() < 0.5 ? -1 : 1); }
    vBass(t + hum(), m, B * 0.9, b === 0 ? 1 : 0.8);
  } else if (P.bass === "two") { if (b === 0 || b === 2) vBass(t + hum(), b === 0 ? root : vNear(root + 7, 33, 50), B * 1.8, 0.9); }
  else if (P.bass === "bossa") { if (b === 0) vBass(t, root, B * 1.4, 0.8); if (b === 1) vBass(t + B * 0.5, vNear(root + 7, 33, 50), B * 0.4, 0.6); if (b === 2) vBass(t, vNear(root + 7, 33, 50), B * 1.4, 0.8); if (b === 3) vBass(t + B * 0.5, root, B * 0.4, 0.6); }
  // drums
  if (P.drums === "swing") {
    vDrum("ride", t + hum(), b % 2 ? 0.8 : 1);
    if (b % 2) { vDrum("hat", t, 0.7); if (Math.random() < 0.5) vDrum("ride", off, 0.55); }
    if (Math.random() < 0.18) vDrum("snare", off, rr(0.2, 0.45));
    if (b === 0 && Math.random() < 0.3) vDrum("kick", t, 0.3);
  } else if (P.drums === "brushes") { vDrum("brush", t, b % 2 ? 0.9 : 0.6); if (b % 2) vDrum("hat", t, 0.35); }
  else if (P.drums === "shuffle") { vDrum("hat", t, 0.6); vDrum("hat", off, 0.4); if (b % 2) vDrum("snare", t, 0.5); else vDrum("kick", t, 0.6); }
  else if (P.drums === "bossa") { vDrum("hat", t, 0.35); vDrum("hat", t + B * 0.5, 0.25); if ([0, 3].includes(b) || (b === 1 && VENUE.bar % 2)) vDrum("rim", t + (b === 1 ? B * 0.5 : 0), 0.5); if (b === 0 || b === 2) vDrum("kick", t, 0.35); }
  // chords
  const voicing = [tones[1], tones[3], tones[4]].map((m) => vNear(m, 55, 70)).sort((a, c) => a - c);
  if (P.keys === "comp") {
    // Charleston and anticipations: a stab on 1, on the "and" of 2, sometimes on 4's "and" to the next chord
    if ((b === 0 && Math.random() < 0.6) || (b === 1 && Math.random() < 0.55) || (b === 3 && Math.random() < 0.25)) {
      const at = b === 0 ? t : off, dd = B * rr(0.3, 0.6);
      voicing.forEach((m) => vPiano(at + hum(), m, dd, rr(0.45, 0.7)));
    }
  } else if (P.keys === "epiano") { if (b === 0 || (b === 2 && Math.random() < 0.5)) voicing.forEach((m, i) => vEP(t + i * 0.012, m, B * 1.8, 0.8)); }
  else if (P.keys === "organ") { if (b === 0) voicing.forEach((m) => vOrgan(t, m, B * 3.8, 0.8)); }
  else if (P.keys === "ballad") { if (b === 0) [...voicing, vNear(root + 12, 40, 52)].forEach((m, i) => vPiano(t + i * 0.03, m, B * 3.5, 0.55)); if (b === 2 && Math.random() < 0.5) voicing.forEach((m) => vPiano(t, m, B * 1.5, 0.35)); }
  // the lead: phrases with rests between, chord tones on the strong beats, steps between them
  venueLead(t, b, B, ch, off);
}
function venueLead(t, b, B, ch, off) {
  const S = VENUE.style, L = VENUE.lead || (VENUE.lead = { m: Math.round((S.lead[0] + S.lead[1]) / 2), rest: 2, left: 0 });
  if (b === 0) {
    if (L.left <= 0 && L.rest <= 0) { L.left = Math.floor(rr(4, 12)); if (Math.random() > S.phrase) { L.rest = Math.floor(rr(2, 6)); L.left = 0; } }
    else if (L.left <= 0) L.rest--;
  }
  if (L.left <= 0) return;
  const play = (at, dur, strong) => {
    const sc = VENUE_SCALE[ch[1]], ct = VENUE_Q[ch[1]].slice(0, 4);
    const set = (strong ? ct : sc).map((i) => S.key + ch[0] + i);
    // move to the nearest note of the set in a chosen direction, a step or a leap
    const dir = L.m > S.lead[1] - 4 ? -1 : L.m < S.lead[0] + 4 ? 1 : Math.random() < 0.5 ? -1 : 1;
    let best = L.m, bd = 99;
    for (let o = -2; o <= 2; o++) for (const p of set) { const m = p + o * 12, dd = (m - L.m) * dir; if (dd > 0 && dd < bd && m >= S.lead[0] && m <= S.lead[1]) { bd = dd; best = m; } }
    L.m = best;
    const inst = { sax: vSax, guitar: vGuitar, vibes: vVibes, piano: vPiano }[S.parts.lead];
    inst(at + rr(-0.01, 0.015), L.m, dur, strong ? rr(0.75, 1) : rr(0.5, 0.8));
  };
  const r = Math.random();
  if (S.parts.lead === "sax" && r < 0.55) { play(t, B * S.swing * 0.95, true); play(off, B * (1 - S.swing) * 0.9, false); }
  else if (r < 0.8) play(t, B * rr(0.8, 1.9), b % 2 === 0);
  L.left -= 1 / S.beats;
}
// each frame: fade the band in or out with the room, and keep a quarter of a second of notes scheduled
function venueStep() {
  if (!AU.ready || !AU.on || !AU.outside) return;
  const c = AU.ctx, now = c.currentTime, R = typeof roomNow === "function" ? roomNow() : null, k = R ? R.room : 0;
  AU.outside.gain.setTargetAtTime(k ? 0.22 : 1, now, 0.6);
  if (k && k !== VENUE.k) venueBuild(k);
  if (!VENUE.out) return;
  VENUE.out.gain.setTargetAtTime(k ? (k === 1 ? 0.45 : 0.55) : 0, now, k ? 0.8 : 0.4);
  if (!k) { if (VENUE.out.gain.value < 0.01) { VENUE.out.disconnect(); VENUE.out = null; VENUE.k = 0; } return; }
  const S = VENUE.style, Sh = VENUE_SHAPE[k], C = VENUE_CROWD[k];
  let B = 60 / (S.bpm * VENUE.bpmMul);
  if (VENUE.next < now) VENUE.next = now + 0.05;
  while (VENUE.next < now + 0.25) {
    if (VENUE.beat === 0 && VENUE.bar >= Sh.tune) {
      // the end of a tune: the break, the applause, a new tempo, and for the live bands the drummer's count-in
      VENUE.gapFrom = VENUE.next; VENUE.gapUntil = VENUE.next + Sh.gap;
      crowdClap(VENUE.next + 0.15, Sh.clap);
      VENUE.bar = 0; VENUE.lead = null; VENUE.bpmMul = rr(0.92, 1.08); B = 60 / (S.bpm * VENUE.bpmMul);
      if (k >= 3) for (let i = 0; i < 4; i++) vDrum("rim", VENUE.gapUntil - (4 - i) * B, i < 2 ? 0.35 : 0.5);
      VENUE.next = VENUE.gapUntil;
      continue;
    }
    VENUE.marks.push([VENUE.next, VENUE.nb++, B]); if (VENUE.marks.length > 12) VENUE.marks.shift();
    venueBeat(VENUE.next, VENUE.beat, B);
    VENUE.next += B;
    VENUE.beat = (VENUE.beat + 1) % S.beats;
    if (VENUE.beat === 0) VENUE.bar++;
  }
  // the crowd: louder between tunes, and quiet in the club while the trio plays
  const inGap = now >= VENUE.gapFrom && now < VENUE.gapUntil + 1.5;
  if (VENUE.cNext < now) VENUE.cNext = now + 0.02;
  while (VENUE.cNext < now + 0.3) { crowdGrain(VENUE.cNext, C.lvl * (inGap ? 1.3 : C.play)); VENUE.cNext += rr(0.25, 0.4); }
}

const PLACES_BAKED = [{"id":"hall_floor","name":"Assembly Hall, the floor","blurb":"Under the great glass dome, where the city's assembly meets: tier on tier of seats around the rostrum. Light falls through the ribs in long amber bars.","x":720,"y":2.8,"z":-725,"yaw":2.8416,"pitch":0.28},{"id":"hall_steps","name":"Assembly Hall, the steps","blurb":"The broad stone steps below the arcade, a place to wait, to argue, to be seen.","x":644,"y":4.4,"z":-728,"yaw":0,"pitch":0.2},{"id":"civic_axis","name":"The Assembly Hall avenue, old town","blurb":"The long reflecting pools up the avenue, between two walls of stone, to the dome of the Assembly Hall.","x":728,"y":3.2,"z":-175,"yaw":-1.5708,"pitch":0.1},{"id":"conway_corner","name":"Conway Corner, financial district","blurb":"A crossing high over the financial district among towers whose windows run Conway's Game of Life: gliders crawl across the flat faces, colonies bloom and die, and each board starts again when it goes still.","x":-260,"y":70,"z":-338,"yaw":1.94,"pitch":-0.1},{"id":"hive","name":"Facing the Hive, Lumen roofs","blurb":"Across the gap, the pod block fills the sky: patched walls, a million little windows, and the boards telling everyone inside to sleep more.","x":741,"y":124.01,"z":741,"yaw":1.5964,"pitch":0.08},{"id":"fab","name":"Hive battlements, over the pod fab","blurb":"Below, the fab that makes the Hive's capsule homes, fed by a beam from the power station in orbit: a white line through the clouds, day and night.","x":983,"y":252,"z":1098,"yaw":0.2783,"pitch":-0.42},{"id":"warmhouse","name":"The Warmhouse, the square","blurb":"Inside the bubble the air is warm and thin, and smells of Earth: grass, bread, beer. Lights are strung round the square; the club's dome glows in the middle.","x":-1621.82,"y":209.2,"z":537.29,"yaw":0.85,"pitch":0.2},{"id":"warmhouse_below","name":"Under the Warmhouse","blurb":"A bubble of warm air, 340 m across, hangs over the west edge of the city ahead on four cables. It floats because it is lighter than the cold, dense air around it.","x":-2270,"y":16.7,"z":687,"yaw":-0.2526,"pitch":0.42},{"id":"pagoda_3","name":"Pagoda, Chinatown","blurb":"Tiers of curved roofs on Orchid Street; incense and methane frost on the eaves.","x":-880.4,"y":1.7,"z":429,"yaw":3.1416,"pitch":0.18},{"id":"street_0","name":"Ferry Row, financial district","blurb":"A street corner in the financial district: tube traffic humming past, windows stacked up into the haze.","x":-39,"y":1.7,"z":-100.4,"yaw":-1.5708,"pitch":0.18},{"id":"giant_0","name":"Below a megatower, financial district","blurb":"Over the park at its foot, a tower that vanishes into the haze above Halo Row.","x":5.01,"y":26,"z":-5.01,"yaw":-0.7854,"pitch":0.38},{"id":"street_1","name":"Ferry Street, neon quarter","blurb":"A street corner in the neon quarter: tube traffic humming past, windows stacked up into the haze.","x":-143,"y":1.7,"z":81.6,"yaw":-1.5708,"pitch":0.18},{"id":"roof_0","name":"Rooftop above the financial district","blurb":"A rooftop high over Ferry Lane, the financial district spread out below.","x":-117,"y":138.28,"z":-65,"yaw":6.8068,"pitch":-0.12},{"id":"pyramid","name":"Corporate pyramid, financial district","blurb":"A stepped pyramid of glass and stone on Ferry Lane; security drones idle at its apex.","x":-143,"y":1.7,"z":-81.6,"yaw":1.5708,"pitch":0.18},{"id":"roof_1","name":"Rooftop above the neon quarter","blurb":"A rooftop high over Dune Passage, the neon quarter spread out below.","x":-169,"y":67.5,"z":91,"yaw":5.8905,"pitch":-0.12},{"id":"market_1","name":"Night market, neon quarter","blurb":"Stalls under strings of light on Orchid Walk: noodles, cold-weather gear, spare parts, rumours.","x":-221,"y":1.7,"z":48.4,"yaw":1.5708,"pitch":0.18},{"id":"roof_oddity","name":"A rooftop garden","blurb":"Someone keeps a garden up here, with a view across the neon quarter.","x":-299,"y":38.9,"z":13,"yaw":3.1416,"pitch":-0.12},{"id":"tower_0","name":"Signal tower, financial district","blurb":"A lattice tower on Halo Wynd, blinking out to the ships.","x":-377,"y":1.7,"z":-263.6,"yaw":1.5708,"pitch":0.18},{"id":"street_6","name":"Haze Row, dorms","blurb":"A street corner in the dorms: tube traffic humming past, windows stacked up into the haze.","x":429,"y":1.7,"z":341.6,"yaw":-1.5708,"pitch":0.18},{"id":"roof_6","name":"Rooftop above the dorms","blurb":"A rooftop high over Haze Row, the dorms spread out below.","x":429,"y":67.88,"z":325,"yaw":3.8092,"pitch":-0.12},{"id":"street_3","name":"Glass Walk, Chinatown","blurb":"A street corner in the Chinatown: tube traffic humming past, windows stacked up into the haze.","x":-282.4,"y":1.7,"z":429,"yaw":3.1416,"pitch":0.18},{"id":"roof_3","name":"Rooftop above Chinatown","blurb":"A rooftop high over Glass Walk, Chinatown spread out below.","x":-299,"y":36.77,"z":429,"yaw":5.38,"pitch":-0.12},{"id":"market_3","name":"Night market, Chinatown","blurb":"Stalls under strings of light on Huygens Passage: noodles, cold-weather gear, spare parts, rumours.","x":-523.6,"y":1.7,"z":-117,"yaw":0,"pitch":0.18},{"id":"street_7","name":"Saturnlight Lane, crystal quarter","blurb":"A street corner in the crystal quarter: tube traffic humming past, windows stacked up into the haze.","x":-464.4,"y":1.7,"z":-221,"yaw":3.1416,"pitch":0.18},{"id":"roof_7","name":"Rooftop above the crystal quarter","blurb":"A rooftop high over Methane Row, the crystal quarter spread out below.","x":-403,"y":68.87,"z":-351,"yaw":6.9938,"pitch":-0.12},{"id":"street_2","name":"Cryo Street, old town","blurb":"A street corner in the old town: tube traffic humming past, windows stacked up into the haze.","x":100.4,"y":1.7,"z":-637,"yaw":0,"pitch":0.18},{"id":"roof_2","name":"Rooftop above the old town","blurb":"A rooftop high over Kraken Lane, the old town spread out below.","x":247,"y":67.71,"z":-793,"yaw":8.124,"pitch":-0.12},{"id":"works_4","name":"The works, industrial belt","blurb":"Pipes, stacks and pressure domes on Huygens Parade: the city's heat and air are made here.","x":871,"y":1.7,"z":-1244.4,"yaw":-1.5708,"pitch":0.18},{"id":"street_4","name":"Cryo Row, industrial belt","blurb":"A street corner in the industrial belt: tube traffic humming past, windows stacked up into the haze.","x":897,"y":1.7,"z":-1277.6,"yaw":1.5708,"pitch":0.18},{"id":"spaceport_apron","name":"Spaceport apron","blurb":"Landing pads and fuel lines off Orchid Wynd, under the long light of Saturn.","x":2353,"y":1.7,"z":-2421.6,"yaw":1.5708,"pitch":0.18},{"id":"street_5","name":"Dune Wynd, spaceport","blurb":"A street corner in the spaceport: tube traffic humming past, windows stacked up into the haze.","x":2509,"y":1.7,"z":-2265.6,"yaw":1.5708,"pitch":0.18},{"id":"sign","name":"Below the hillside letters","blurb":"The letters DRIFT CITY stand on the hill above, each taller than a house.","x":52,"y":8.71,"z":-2479,"yaw":-1.5708,"pitch":0.0798},{"id":"stones","name":"The stone circle","blurb":"Standing stones on a rise, older than the city, nobody agrees whose.","x":1157,"y":54.48,"z":-3228.16,"yaw":1.5708,"pitch":0.12},{"id":"treehouse","name":"The treehouse","blurb":"A cabin in the crown of a great tree, reached by a swaying ladder.","x":1443,"y":12,"z":-3982.16,"yaw":1.5708,"pitch":0.12},{"id":"cabin","name":"The mountain cabin","blurb":"A cabin high on the slopes, smoke from its heat vent.","x":4242.16,"y":86.24,"z":1469,"yaw":3.1416,"pitch":0.12},{"id":"dish","name":"The radio dish","blurb":"A dish in the hills, listening for Earth.","x":6435,"y":89.19,"z":-1824.16,"yaw":1.5708,"pitch":0.12},{"id":"lander","name":"The lander","blurb":"An old probe, its parachute collapsed beside it on the pebbles.","x":-5213,"y":70.84,"z":-6712.16,"yaw":1.5708,"pitch":0.12},{"id":"riverbank","name":"A river bank","blurb":"A methane river slides past, silent and dark, between low banks.","x":-3177.04,"y":21.02,"z":-7068.87,"yaw":5.8608,"pitch":0.05},{"id":"lakeshore","name":"The lake shore","blurb":"The edge of a methane lake; tiny waves, and the city's glow far off across it.","x":2471.14,"y":1.7,"z":6549.31,"yaw":2.7808,"pitch":0.05},{"id":"glade","name":"A forest glade","blurb":"A clearing in the dark forest; the fronds glow faintly after dark.","x":7000,"y":31.84,"z":0,"yaw":1.5708,"pitch":0.05},{"id":"summit","name":"A summit","blurb":"A bare summit of ice rock above the haze layer, the city a smudge of light below.","x":-4283.64,"y":504.32,"z":-5724.77,"yaw":5.6408,"pitch":0.05},{"id":"dunes","name":"Among the dunes","blurb":"Dark dunes of organic sand, rippled by the wind.","x":-6137.73,"y":20.43,"z":3365.76,"yaw":4.2108,"pitch":0.05},{"id":"corner_-8_-5","name":"Cassini Parade, financial district","blurb":"A corner on Cassini Parade: steam from a vent, the tubes' glass humming with traffic.","x":-211.6,"y":1.7,"z":-117,"yaw":0,"pitch":0.18},{"id":"corner_0_-10","name":"Amber Walk, financial district","blurb":"A corner on Amber Walk: steam from a vent, the tubes' glass humming with traffic.","x":13,"y":1.7,"z":-230.4,"yaw":-1.5708,"pitch":0.18},{"id":"corner_-9_5","name":"Saturnlight Wynd, financial district","blurb":"A corner on Saturnlight Wynd: steam from a vent, the tubes' glass humming with traffic.","x":-237.6,"y":1.7,"z":143,"yaw":0,"pitch":0.18},{"id":"corner_-21_-12","name":"Tholin Street, crystal quarter","blurb":"A corner on Tholin Street: steam from a vent, the tubes' glass humming with traffic.","x":-516.4,"y":1.7,"z":-299,"yaw":3.1416,"pitch":0.18},{"id":"corner_21_12","name":"Dune Walk, dorms","blurb":"A corner on Dune Walk: steam from a vent, the tubes' glass humming with traffic.","x":542.4,"y":1.7,"z":325,"yaw":0,"pitch":0.18},{"id":"corner_14_-28","name":"Lantern Parade, old town","blurb":"A corner on Lantern Parade: steam from a vent, the tubes' glass humming with traffic.","x":360.4,"y":1.7,"z":-715,"yaw":0,"pitch":0.18},{"id":"corner_17_26","name":"Tholin Street, dorms","blurb":"A corner on Tholin Street: steam from a vent, the tubes' glass humming with traffic.","x":471.6,"y":1.7,"z":689,"yaw":3.1416,"pitch":0.18},{"id":"corner_-14_28","name":"Dune Arcade, dorms","blurb":"A corner on Dune Arcade: steam from a vent, the tubes' glass humming with traffic.","x":-334.4,"y":1.7,"z":741,"yaw":3.1416,"pitch":0.18},{"id":"cold_tap","name":"The Cold Tap, Ferry Street","blurb":"A dive bar behind an airlock: nine stools, a heater that ticks, bottles lit from below, and a price list older than the dome.","x":-143,"y":1.7,"z":81.6,"yaw":-1.5708,"pitch":0.02,"room":1},{"id":"low_orbit_bar","name":"The Low Orbit, by the spaceport","blurb":"A long bar for ship crews, with a window on the pads and a cracked star painted on the ceiling.","x":2509,"y":1.7,"z":-2265.6,"yaw":1.5708,"pitch":0.02,"room":2},{"id":"lantern_cellar","name":"The Lantern Cellar, Chinatown","blurb":"Forty steps down: a brick vault full of paper lanterns and smoke, and a late jam that never stops.","x":-282.4,"y":1.7,"z":429,"yaw":3.1416,"pitch":0.02,"room":3},{"id":"warmhouse_club","name":"The Warmhouse club","blurb":"The jazz club under the dome in the middle of the Warmhouse: tables in rings, lamps on every table, the stand at the far side.","x":-1621.82,"y":209.2,"z":537.29,"yaw":0.85,"pitch":0.02,"room":4}];
// ---------- Tales: 50 room-scale places in and around Drift city, and an Ink story that moves between them ----------
// Places are picked from the generated city itself (so each is really there), in a fixed order, so a story can refer
// to them by id. Each has a camera at eye height (or on a roof), a heading and a pitch.
const DISTRICTS = ["financial district", "neon quarter", "old town", "Chinatown", "industrial belt", "spaceport", "dorms", "crystal quarter"];
const STREET_A = ["Amber", "Tholin", "Methane", "Lantern", "Kraken", "Haze", "Cassini", "Huygens", "Saturnlight", "Ethane", "Dune", "Glass", "Cryo", "Orchid", "Ferry", "Halo"];
const STREET_B = ["Street", "Lane", "Row", "Walk", "Arcade", "Passage", "Parade", "Wynd"];
function streetName(k) { return STREET_A[Math.floor(hsh(k, 3, 901) * STREET_A.length)] + " " + STREET_B[Math.floor(hsh(k, 5, 902) * STREET_B.length)]; }

// ---------- rooms: the venues' interiors ----------
// A room place stands where its door is (on the street it belongs to), but when you arrive the shader draws the room
// round you instead of the city (roomRender in scene.wgsl; kind in EVN[210], origin and heading in EVN[212..215]).
// Room axes: x forward along the place's heading, z to the right, y up from the floor; the camera starts at x = 0.
// x0..x1 and hw (half width) are the walls, for walking and for placing the story's things; scene.wgsl must match.
const ROOMS = [
  { id: "cold_tap", kind: 1, wgsl: "coldtap", map: "rmColdTap", base: "street_1", x0: -1.3, x1: 8.8, hw: 3.0, name: "The Cold Tap, Ferry Street", blurb: "A dive bar behind an airlock: nine stools, a heater that ticks, bottles lit from below, and a price list older than the dome." },
  { id: "low_orbit_bar", kind: 2, wgsl: "loworbit", map: "rmLowOrbit", base: "street_5", x0: -1.3, x1: 19.6, hw: 4.3, name: "The Low Orbit, by the spaceport", blurb: "A long bar for ship crews, with a window on the pads and a cracked star painted on the ceiling." },
  { id: "lantern_cellar", kind: 3, wgsl: "cellar", map: "rmCellar", base: "street_3", x0: -1.3, x1: 13.2, hw: 4.8, name: "The Lantern Cellar, Chinatown", blurb: "Forty steps down: a brick vault full of paper lanterns and smoke, and a late jam that never stops." },
  { id: "warmhouse_club", kind: 4, wgsl: "club", map: "rmClub", base: "warmhouse", x0: -2.8, x1: 26.5, hw: 14.5, round: [12, 15.2], name: "The Warmhouse club", blurb: "The jazz club under the dome in the middle of the Warmhouse: tables in rings, lamps on every table, the stand at the far side." },
];
// the room you are in now (a room place, arrived or nearly), or null
function roomNow() { const V = NAV.visit; return NAV.mode === "visit" && V && V.to && V.to.room && V.t >= V.T * 0.92 ? V.to : null; }
function roomOf(p) { return p && p.room ? ROOMS.find((r) => r.kind === p.room) : null; }
// keep a point (local x, z) inside a room, margin m from the walls
function roomClamp(R, x, z, m) {
  x = clampv(x, R.x0 + m, R.x1 - m); z = clampv(z, -R.hw + m, R.hw - m);
  if (R.round) { const dx = x - R.round[0], d = Math.hypot(dx, z), rr = R.round[1] - m; if (d > rr) { x = R.round[0] + dx * rr / d; z = z * rr / d; } }
  return [x, z];
}

// camera on the far sidewalk across the street from a block, looking at it; side 0..3 = west, east, north, south
function facing(cx, cz, side, eye) {
  const mx = (cx + 0.5) * C, mz = (cz + 0.5) * C;
  const off = [[-1, 0], [1, 0], [0, -1], [0, 1]][side];
  const d = C * 0.5 + 2.8 + 0.8;
  const x = mx + off[0] * d, z = mz + off[1] * d;
  const y = Math.max(terrSurfAt(x, z), 0) + (eye || 1.7);
  return { x, y, z, yaw: Math.atan2(mz - z, mx - x), pitch: 0.18 };
}
function roofView(cx, cz, yaw) {
  const o = cellAt(cx, cz);
  const mx = (cx + 0.5) * C, mz = (cz + 0.5) * C;
  return { x: mx, y: Math.max(o.top, o.h, 6) + 1.7, z: mz, yaw, pitch: -0.12 };
}

let PLACES = null;
function buildPlaces() {
  const P = [];
  const add = (id, name, blurb, cam) => { if (P.length < 50 && !P.find((p) => p.id === id)) P.push({ id, name, blurb, ...cam }); };
  // the Assembly Hall: under the dome, and on its steps
  const hx = 3.5 * BIG, hz = -3.5 * BIG;
  add("hall_floor", "Assembly Hall, the floor", "Under the great glass dome, where the city's assembly meets: tier on tier of seats around the rostrum. Light falls through the ribs in long amber bars.", { x: hx - 8, y: 2.8, z: hz + 3, yaw: Math.PI - 0.3, pitch: 0.28 });
  add("hall_steps", "Assembly Hall, the steps", "The broad stone steps below the arcade, a place to wait, to argue, to be seen.", { x: hx - 84, y: 1.7 + 2.7, z: hz, yaw: 0, pitch: 0.2 });
  add("civic_axis", "The Assembly Hall avenue, old town", "The long reflecting pools up the avenue, between two walls of stone, to the dome of the Assembly Hall.", { x: 728, y: 3.2, z: -175, yaw: -Math.PI / 2, pitch: 0.1 });
  // Conway Corner (owner, September 2026: "somewhere we see Life game optimally from"): a street corner 70 m up with
  // Life towers of both kinds in view, the stepped towers' flat faces first (the owner found them "more naturally
  // Conway-esque") and the round towers' screens. Found by a search over corners, headings and heights, scored by
  // board size over distance with a clear line of sight: the drift-city skill, "Conway Corner".
  add("conway_corner", "Conway Corner, financial district", "A crossing high over the financial district among towers whose windows run Conway's Game of Life: gliders crawl across the flat faces, colonies bloom and die, and each board starts again when it goes still.",
    { x: -260, y: 70, z: -338, yaw: 1.94, pitch: -0.1 });
  // scan the city in rings outward from the centre, collecting one of each kind per district
  const seen = new Set();
  const want = (key) => { if (seen.has(key)) return false; seen.add(key); return true; };
  // the Hive, from a Lumen roof across the way: the view that says which side of town you are on
  {
    const cam = roofView(28, 28, 0);
    cam.yaw = Math.atan2(HIVE_C[1] - cam.z, HIVE_C[0] - cam.x); cam.pitch = 0.08;
    add("hive", "Facing the Hive, Lumen roofs", "Across the gap, the pod block fills the sky: patched walls, a million little windows, and the boards telling everyone inside to sleep more.", cam);
  }
  // the pod fab beside the Hive, and the power beam coming down to it, from the battlements of the Hive's
  // north-east tower (240 m up)
  {
    const x = HIVE_C[0] + 255, z = HIVE_C[1] - 150;
    add("fab", "Hive battlements, over the pod fab", "Below, the fab that makes the Hive's capsule homes, fed by a beam from the power station in orbit: a white line through the clouds, day and night.",
      { x, y: 252, z, yaw: Math.atan2(FAB_C[1] - z, FAB_C[0] - x), pitch: -0.42 });
  }
  // the Warmhouse: inside, on its square; and from the ground to the east, the whole bubble over the city's edge
  {
    const c = BUB_C, a = 0.35, r = 30, x = c[0] + Math.cos(a) * r, z = c[2] + Math.sin(a) * r;
    add("warmhouse", "The Warmhouse, the square", "Inside the bubble the air is warm and thin, and smells of Earth: grass, bread, beer. Lights are strung round the square; the club's dome glows in the middle.",
      { x, y: c[1] - 95 + 2.5 + 1.7, z, yaw: a + 0.5, pitch: 0.2 });
    const gx = c[0] - 620, gz = c[2] + 160;
    add("warmhouse_below", "Under the Warmhouse", "A bubble of warm air, 340 m across, hangs over the west edge of the city ahead on four cables. It floats because it is lighter than the cold, dense air around it.",
      { x: gx, y: Math.max(terrSurfAt(gx, gz), 0) + 1.7, z: gz, yaw: Math.atan2(c[2] - gz, c[0] - gx), pitch: 0.42 });
  }
  // Chinatown's pagoda: placed (PAGODA_CELL in world.js), so its view is too
  {
    const cx = wrapS(PAGODA_CELL[0]), cz = wrapS(PAGODA_CELL[1]);
    seen.add("pagoda3");
    add("pagoda_3", "Pagoda, Chinatown", "Tiers of curved roofs on " + streetName(cx * 131 + cz * 7) + "; incense and methane frost on the eaves.", facing(cx, cz, Math.floor(hsh(cx, cz, 903) * 4)));
  }
  const kinds = [];
  for (let r = 2; r < 240 && P.length < 34; r += 1) {
    for (let k = 0; k < 8 * r; k++) {
      const a = (k / (8 * r)) * Math.PI * 2;
      const cx = Math.round(Math.cos(a) * r), cz = Math.round(Math.sin(a) * r);
      const o = cellAt(cx, cz);
      if (o.wild) continue;
      const zn = o.zone, dn = DISTRICTS[zn], st = streetName(cx * 131 + cz * 7);
      const side = Math.floor(hsh(cx, cz, 903) * 4);
      if ((o.fl & 16) && want("market" + zn)) add("market_" + zn, "Night market, " + dn, "Stalls under strings of light on " + st + ": noodles, cold-weather gear, spare parts, rumours.", facing(cx, cz, side));
      else if ((o.fl & 8) && want("wheel")) add("wheel", "The Ferris wheel, " + dn, "The old wheel turns slowly over " + st + ", its cars lit like lanterns.", facing(cx, cz, side, 1.7));
      else if (o.typ === 11 && (o.fl & 3) === 1 && want("pagoda" + zn)) add("pagoda_" + zn, "Pagoda, " + dn, "Tiers of curved roofs on " + st + "; incense and methane frost on the eaves.", facing(cx, cz, side));
      else if (o.typ === 11 && (o.fl & 3) === 2 && want("tower" + zn)) add("tower_" + zn, "Signal tower, " + dn, "A lattice tower on " + st + ", blinking out to the ships.", facing(cx, cz, side));
      else if (o.typ === 13 && want("pyramid")) add("pyramid", "Corporate pyramid, " + dn, "A stepped pyramid of glass and stone on " + st + "; security drones idle at its apex.", facing(cx, cz, side));
      else if (o.typ === 9 && want("works" + zn)) { add("works_" + zn, "The works, " + dn, "Pipes, stacks and pressure domes on " + st + ": the city's heat and air are made here.", facing(cx, cz, side)); }
      else if (o.typ === 10 && want("apron")) add("spaceport_apron", "Spaceport apron", "Landing pads and fuel lines off " + st + ", under the long light of Saturn.", facing(cx, cz, side));
      else if (o.typ === 6 && giantHas(Math.floor(cx / 8), Math.floor(cz / 8)) && !hallAt(Math.floor(cx / 8), Math.floor(cz / 8)) && !hiveHas(Math.floor(cx / 8), Math.floor(cz / 8)) && !fabHas(Math.floor(cx / 8), Math.floor(cz / 8)) && want("giant" + zn)) {
        // the tower stands in a park: look from above the trees, 140 m out, on the side of the cell that found it
        const bx = (Math.floor(cx / 8) + 0.5) * BIG, bz = (Math.floor(cz / 8) + 0.5) * BIG;
        const a0 = Math.atan2((cz + 0.5) * C - bz, (cx + 0.5) * C - bx);
        const x = bx + Math.cos(a0) * 140, z = bz + Math.sin(a0) * 140;
        add("giant_" + zn, "Below a megatower, " + dn, "Over the park at its foot, a tower that vanishes into the haze above " + st + ".",
          { x, y: Math.max(terrSurfAt(x, z), 0) + 26, z, yaw: Math.atan2(bz - z, bx - x), pitch: 0.38 });
      }
      else if ((o.typ === 1 || o.typ === 2) && o.h > 20 && want("street" + zn)) add("street_" + zn, st + ", " + dn, "A street corner in the " + dn + ": tube traffic humming past, windows stacked up into the haze.", facing(cx, cz, side));
      else if ((o.typ === 1 || o.typ === 2) && o.h > (zn === 3 ? 20 : 60) && want("roof" + zn)) add("roof_" + zn, "Rooftop above " + (zn === 3 ? "" : "the ") + dn, "A rooftop high over " + st + ", " + (zn === 3 ? "" : "the ") + dn + " spread out below.", roofView(cx, cz, a + Math.PI));
      else if (o.egg >= 21 && o.egg <= 23 && want("roofegg")) add("roof_oddity", "A rooftop garden", "Someone keeps a garden up here, with a view across the " + dn + ".", roofView(cx, cz, a));
    }
  }
  // the hillside letters, and the wild places near the city
  if (SIGN) {
    const sx = (SIGN.cx0 + 5) * C, sz = (SIGN.cz + 0.5) * C + SIGN.face * 160;
    const sy = Math.max(terrSurfAt(sx, sz), 0) + 1.7;
    add("sign", "Below the hillside letters", "The letters DRIFT CITY stand on the hill above, each taller than a house.", { x: sx, y: sy, z: sz, yaw: Math.atan2(-SIGN.face, 0), pitch: Math.atan2(SIGN.base + 6 - sy, 160) });
  }
  const wildNames = { 1: ["lighthouse", "The lighthouse", "A lighthouse on the shore, its beam sweeping the methane sea."], 3: ["stones", "The stone circle", "Standing stones on a rise, older than the city, nobody agrees whose."],
    5: ["lander", "The lander", "An old probe, its parachute collapsed beside it on the pebbles."], 7: ["treehouse", "The treehouse", "A cabin in the crown of a great tree, reached by a swaying ladder."],
    15: ["dish", "The radio dish", "A dish in the hills, listening for Earth."], 17: ["cabin", "The mountain cabin", "A cabin high on the slopes, smoke from its heat vent."], 18: ["wreck", "The shipwreck", "A hull stranded in the shallows, its ribs rimed with frost."] };
  const addWild = (cx, cz, wn) => {
    const cam = facing(cx, cz, Math.floor(hsh(cx, cz, 904) * 4));
    cam.x += (cam.x - (cx + 0.5) * C) * 1.6; cam.z += (cam.z - (cz + 0.5) * C) * 1.6;
    cam.y = Math.max(terrSurfAt(cam.x, cam.z), 0) + 1.7;
    cam.yaw = Math.atan2((cz + 0.5) * C - cam.z, (cx + 0.5) * C - cam.x); cam.pitch = 0.12;
    add(wn[0], wn[1], wn[2], cam);
  };
  // the story's stones and treehouse are placed (world.js), so their views are too
  for (const [egg, at] of [[3, STONES_AT], [7, TREEHOUSE_AT]]) { want("egg" + egg); addWild(wrapS(Math.floor(at[0] / C)), wrapS(Math.floor(at[1] / C)), wildNames[egg]); }
  for (let r = 150; r < 360 && P.length < 50; r += 2) {
    for (let k = 0; k < 8 * r && P.length < 50; k += 3) {
      const a = (k / (8 * r)) * Math.PI * 2;
      const cx = Math.round(Math.cos(a) * r), cz = Math.round(Math.sin(a) * r);
      const o = cellAt(cx, cz);
      if (o.typ !== 14 || !wildNames[o.egg]) continue;
      if (!want("egg" + o.egg)) continue;
      addWild(cx, cz, wildNames[o.egg]);
    }
  }
  // fill with the land itself: a river bank, a lake shore, a forest glade, a summit, a dune crest
  const land = [["riverbank", "A river bank", "A methane river slides past, silent and dark, between low banks.", (t, w) => t[1] > t[0] + 1 && t[1] > 1.5 && Math.abs(t[1] - 1.4) > 0.01],
    ["lakeshore", "The lake shore", "The edge of a methane lake; tiny waves, and the city's glow far off across it.", (t, w) => t[1] === 0 && t[0] < -3],
    ["glade", "A forest glade", "A clearing in the dark forest; the fronds glow faintly after dark.", (t, w) => w.fo > 0.8 && w.mid > 0.8 && t[1] < t[0]],
    ["summit", "A summit", "A bare summit of ice rock above the haze layer, the city a smudge of light below.", (t, w) => t[0] > 420],
    ["dunes", "Among the dunes", "Dark dunes of organic sand, rippled by the wind.", (t, w) => w.des > 0.8 && w.mid > 0.8]];
  for (const [id, name, blurb, test] of land) {
    let done = false;
    for (let r = 7000; r < 9800 && !done; r += 150) for (let a = 0; a < 6.28 && !done; a += 0.11) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, t = terrainAt(x, z), w = biomeW(t[2], t[3]);
      if (!test(t, w)) continue;
      const y = Math.max(terrSurfAt(x, z), t[1]) + 1.7;
      add(id, name, blurb, { x, y, z, yaw: a + Math.PI * 0.5, pitch: 0.05 });
      done = true;
    }
  }
  // streets and roofs until there are fifty
  for (let r = 3; r < 200 && P.length < 50; r += 7) {
    for (let k = 0; k < 6 && P.length < 50; k++) {
      const a = k * 1.047 + r * 0.37;
      const cx = Math.round(Math.cos(a) * r), cz = Math.round(Math.sin(a) * r);
      const o = cellAt(cx, cz);
      if (o.wild || (o.typ !== 1 && o.typ !== 2)) continue;
      const st = streetName(cx * 131 + cz * 7);
      add("corner_" + cx + "_" + cz, st + ", " + DISTRICTS[o.zone], "A corner on " + st + ": steam from a vent, the tubes' glass humming with traffic.", facing(cx, cz, Math.floor(hsh(cx, cz, 905) * 4)));
    }
  }
  // the venues' rooms, beyond the fifty
  for (const R of ROOMS) {
    const bp = P.find((p) => p.id === R.base);
    if (bp) P.push({ id: R.id, name: R.name, blurb: R.blurb, x: bp.x, y: bp.y, z: bp.z, yaw: bp.yaw, pitch: 0.02, room: R.kind });
  }
  PLACES = P;
  return P;
}
function placeById(id) { if (!PLACES) buildPlaces(); return PLACES.find((p) => p.id === id); }

// ---------- the story panel ----------
// scripts/titan-media.mjs compiles the static Ink blocks ahead of time. The
// browser reads only the allowlisted story data and a local Ink runtime.
// The story keeps its place when the panel is closed, and across reloads (browser storage). The panel floats over the
// world: drag its header to move it, its corner to resize it, minimise it to a slim bar.
// Stories link to each other the FINK way, by tags in the story, never by a list in the page: "# FINK: <file>" leaves
// this story for that one; with "# LINKREL: peer" the story you leave keeps its place, to come back to. Each file keeps
// its own save. The front door, story/episodes.fink.js, lists the episodes (Menu > Story > Episodes). The same files
// play in the FINK player, which reads the same tags. Why: the drift-city skill, "Stories".
const TALE_DIR = new URL("titan/story/", document.baseURI).href;
const TALE_FIRST = "lamplighter.fink.js", TALE_DOOR = "episodes.fink.js";
const TALE_FILES = new Set([TALE_FIRST, TALE_DOOR, "peraspera.fink.js"]);
const INK_URL = new URL("titan/ink/ink.js", document.baseURI).href;
const TALE_GEOM_KEY = "drift.taleGeom.v2"; // v2: a taller default on phones (v1 showed one choice at 400 x 800)
const TALE = { file: TALE_FIRST, title: "", link: null, textClues: taleFetch("drift.textClues") === true, story: null, on: false, scene: null, place: null, paras: [], hot: [], dwell: 0, dwellOn: null, loading: false, min: false,
  base: null, wvars: {}, wsent: {} }; // world mode (foafos # WORLD:): the story's address, the variables read and sent
if (typeof PLACES_BAKED !== "undefined") PLACES = PLACES_BAKED;
// a story file named in a tag or the address: a bare file name in story/, nothing else
function taleFileOk(f) { return TALE_FILES.has(f); }
{
  let want = null;
  try { want = new URLSearchParams(location.search).get("tale"); } catch (e) {}
  if (want && !want.endsWith(".fink.js")) want += ".fink.js";
  want = taleFileOk(want) ? want : taleFetch("drift.taleFile");
  if (taleFileOk(want)) TALE.file = want;
}
// the save for a story file: the front door keeps none (it is a menu); the first story keeps its old key
function taleKey(f = TALE.file) { return f === TALE_DOOR ? null : f === TALE_FIRST ? "drift.tale.v1" : "drift.tale:" + f; }
// follow a "# FINK:" link: put this story away (it keeps its place) and open that one where it was left
function taleLink(file) {
  if (worldOn()) return;
  const f = String(file || "").replace(/^\.\//, "");
  if (!taleFileOk(f)) return;
  taleSave();
  taleSpeechStop();
  taleCancelLoad();
  TALE.observed = false;
  TALE.live = false;
  TALE.link = null;
  TALE.environment = null;
  TALE.voiceScene = null;
  if (typeof MORSE !== "undefined") MORSE.override = null;
  TALE.file = f;
  if (f !== TALE_DOOR) taleStore("drift.taleFile", f);
  TALE.story = null; TALE.title = ""; TALE.scene = null; TALE.place = null; TALE.hot = []; TALE.paras = []; TALE.props = [];
  taleOpen();
}

// saves go to localStorage and to taleMem; a page with no storage of its own (a sandboxed frame: the foafos stage app,
// host.js) reads them back from taleMem, and host.js hands taleMem to the shell as its snapshot
function taleMem() { return taleMem.m || (taleMem.m = {}); }
function taleStore(k, v) {
  if (v === null) delete taleMem()[k]; else taleMem()[k] = JSON.stringify(v);
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
}
function taleFetch(k) {
  if (!k) return null;
  try { const s = localStorage.getItem(k); if (s !== null) return JSON.parse(s); } catch (e) {}
  try { return JSON.parse(taleMem()[k] || "null"); } catch (e) { return null; }
}
// A trip outside the story must not rewrite the saved scene with another
// region's daylight, weather or Morse signal when the world is disposed.
function taleSave() {
  if (!TALE.story || !taleKey() || !TALE.on) return;
  TALE.environment = {
    time: ["day", "dusk", "night", "snow"][todIdx],
    weather: WX.forced ?? null,
    morse: typeof MORSE !== "undefined" ? MORSE.override ?? null : null,
  };
  taleStore(taleKey(), {
    state: TALE.story.state.toJson(), paras: TALE.paras, scene: TALE.scene,
    place: TALE.place, hot: TALE.hot, props: TALE.props,
    live: TALE.live, environment: TALE.environment,
  });
}
function taleRestoreEnvironment() {
  const env = TALE.environment;
  if (!env) return;
  if (["day", "dusk", "night", "snow"].includes(env.time)) taleWantTime(env.time);
  WX.forced = Number.isFinite(env.weather) ? clampv(env.weather, 0, 1) : null;
  if (typeof MORSE !== "undefined") MORSE.override = typeof env.morse === "string" ? env.morse : null;
}
function taleForget() { if (taleKey()) taleStore(taleKey(), null); }

async function loadTaleInk() {
  if (!taleFileOk(TALE.file)) throw new Error("Unknown episode");
  const [res, { Story }] = await Promise.all([
    fetch(TALE_DIR + TALE.file.replace(".fink.js", ".json")),
    import(/* @vite-ignore */ INK_URL),
  ]);
  if (!res.ok) throw new Error("The story file could not be fetched (" + res.status + ")");
  return new Story(await res.text());
}
// Closing the panel, changing episodes or switching worlds invalidates
// in-flight Ink reads before they can move the new camera or start speech.
function taleCancelLoad() {
  TALE.loading = false;
  TALE.request = null;
}
function taleToggle() { if (TALE.on) taleClose(); else taleOpen(); }
function taleOpen() {
  // As a world beside a foafos story, the story is the runner's: this page never plays one of its own. The opening
  // flight (introEnd), the Story button and the t key all come here.
  if (worldOn()) return;
  if (NAV.gate || INTRO.on) depart();
  if (typeof GUIDE !== "undefined" && GUIDE.on) {
    guidePause(false);
    GUIDE.menuPaused = false;
  }
  tourHold();
  TALE.on = true;
  const el = document.getElementById("tale");
  el.hidden = false;
  taleApplyGeom();
  requestAnimationFrame(() => { if (TALE.on) el.classList?.add("open"); });
  if (TALE.story) {
    // back where we were: the same text and choices, the view back at the scene, the clues still to find
    if (TALE.link) taleSay(TALE.offer, [{ text: "Go on" }], () => taleLink(TALE.link.file));
    else taleSay(TALE.paras, TALE.story.currentChoices);
    if (TALE.place) taleGo(TALE.place);
    taleRestoreEnvironment();
    return;
  }
  taleSay(["Loading the story\u2026"], []);
  if (TALE.loading) return;
  TALE.loading = true;
  const request = TALE.request = {};
  loadTaleInk().then((story) => {
    if (TALE.disposed || TALE.request !== request || !TALE.on) return;
    taleCancelLoad();
    try {
      TALE.story = story;
      // the story's name: a "# title:" tag at the top of the file (a global tag, read through the story API)
      for (const t of TALE.story.globalTags || []) if (/^title\s*:/i.test(t)) TALE.title = t.slice(t.indexOf(":") + 1).trim();
      const tt = document.querySelector(".taleTitle");
      if (tt && TALE.title) tt.textContent = TALE.title;
      const saved = taleFetch(taleKey());
      if (saved && saved.state) {
        try {
          TALE.story.state.LoadJson(saved.state);
          // left at an end (a replacing link has nothing after it): start this one again
          if (!TALE.story.canContinue && !TALE.story.currentChoices.length) throw new Error("ended");
          TALE.paras = saved.paras || []; TALE.scene = saved.scene; TALE.hot = saved.hot || [];
          TALE.live = !!saved.live;
          if (saved.place) taleGo(saved.place);
          // Arriving at a new address clears its previous props. Restore
          // people and physical clues only after the camera has been set.
          TALE.props = saved.props || [];
          TALE.environment = saved.environment;
          taleRestoreEnvironment();
          taleSay(TALE.paras, TALE.story.currentChoices);
          showHint("Story resumed.", 4000);
          return;
        } catch (e) { TALE.story.ResetState(); }
      }
      taleAdvance();
      showHint("Drag to look around. Clues glint.", 7000);
    } catch (e) { taleSay(["The story could not be opened: " + e.message], []); }
  }, (e) => {
    if (TALE.request !== request) return;
    taleCancelLoad();
    if (!TALE.disposed && TALE.on) taleSay([e.message], []);
  });
}
function taleClose() {
  taleSave();
  taleCancelLoad();
  taleSpeechStop();
  TALE.on = false;
  const el = document.getElementById("tale");
  el.classList?.remove("open");
  setTimeout(() => { if (!TALE.on) el.hidden = true; }, 250);
  if (NAV.mode === "visit") flyOn();
  const g = document.getElementById("glint");
  if (g) g.hidden = true;
}
function taleRestart() {
  if (worldOn()) return;
  taleSpeechStop();
  if (!TALE.story) { taleForget(); taleOpen(); return; }
  TALE.environment = null; TALE.live = false; TALE.link = null; TALE.props = [];
  if (typeof MORSE !== "undefined") MORSE.override = null;
  TALE.story.ResetState(); TALE.scene = null; TALE.place = null; TALE.hot = []; TALE.paras = [];
  if (!TALE.on) taleOpen();
  taleAdvance();
}
function taleAdvance() {
  const s = TALE.story;
  taleSetVar("in_world", !TALE.textClues); // after every reset too: text routes to clues only without the city, or on request
  const paras = [];
  let cut = -1;
  TALE.link = null;
  while (s.canContinue) {
    const t = s.Continue();
    taleTags(s.currentTags, t);
    if (TALE.restartPending) {
      TALE.restartPending = false;
      taleRestart();
      return;
    }
    if (t.trim()) paras.push(t.trim());
    if (TALE.link && cut < 0) cut = paras.length;
  }
  if (TALE.link) {
    // a "# FINK:" link: show the lines up to the link and a way through; what came after it (a peer link diverts back
    // to a knot with choices) is what this story shows when you come back
    const L = TALE.link;
    TALE.paras = paras.slice(cut);
    taleSave();
    TALE.offer = paras.slice(0, cut);
    taleSay(TALE.offer, [{ text: "Go on" }], () => taleLink(L.file));
    return;
  }
  TALE.paras = paras;
  // at an end, inside foafos (host.js): the way back to the story that opened the city
  const back = !s.currentChoices.length && hostOn();
  taleSay(paras, back ? [{ text: "Back to the story" }] : s.currentChoices, back ? () => hostComplete() : undefined);
  taleSave();
}
function taleSay(paras, choices, onPick) {
  const tx = document.getElementById("taleText"), ch = document.getElementById("taleChoices");
  tx.innerHTML = "";
  for (const p of paras) { const e = document.createElement("p"); e.textContent = p; tx.appendChild(e); }
  ch.innerHTML = "";
  choices.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = c.text;
    b.addEventListener("click", (e) => { e.stopPropagation(); if (onPick) onPick(i); else taleChoose(i); });
    ch.appendChild(b);
  });
  tx.scrollTop = 0;
  requestAnimationFrame(feelArm);
  const n = document.getElementById("taleCount");
  if (n) n.textContent = choices.length ? choices.length + (choices.length === 1 ? " choice" : " choices") : "";
}
// where a speaker's voice comes from: your own ("you") from inside your helmet; each other speaker from one person
// in the scene, the same one for as long as the scene lasts (the nearest one not already speaking for someone else).
// Looked up when the line is spoken, so a scene's people are in place by then.
function taleVoiceAt(who) {
  if (who === "you") return null;
  if (TALE.voiceScene !== TALE.scene) { TALE.voiceScene = TALE.scene; TALE.voiceOf = {}; }
  const ps = (TALE.props || []).filter((p) => p.kind === 0 && Math.hypot(p.x - st.x, p.z - st.z) < 40);
  const taken = new Set(Object.values(TALE.voiceOf));
  let q = TALE.voiceOf[who] !== undefined ? ps[TALE.voiceOf[who]] : null;
  if (!q) {
    let best = -1, bd = 1e9;
    ps.forEach((p, i) => { const d = Math.hypot(p.x - st.x, p.z - st.z); if (!taken.has(i) && d < bd) { bd = d; best = i; } });
    if (best < 0) return null;
    TALE.voiceOf[who] = best; q = ps[best];
  }
  return [q.x, q.y + 1.55, q.z];
}
// recorded lines (# speech): one element, a queue; a new choice cuts off what is still waiting
function taleSpeech(file, info) {
  if (typeof AU !== "undefined" && !AU.on) return;
  if (typeof Audio === "undefined") return;
  let url;
  try {
    url = new URL(file, TALE_DIR + TALE.file).href;
    if (!url.startsWith(new URL("titan/audio/", document.baseURI).href)) return;
  } catch { return; }
  const sdk = hostOn() ? hostState().sdk : null;
  const S = TALE.speech || (TALE.speech = { el: sdk && sdk.speak ? shellAudio(sdk) : new Audio(), q: [] });
  S.el.volume = hostGain();
  S.q.push({ url, info });
  if (!S.wired) { S.wired = true; S.el.addEventListener("ended", () => taleSpeechNext()); S.el.addEventListener("error", () => taleSpeechNext()); }
  if (!S.busy) taleSpeechNext();
}
function taleSpeechNext() {
  const S = TALE.speech;
  if (!S) return;
  if (!S.q.length) { S.busy = false; if (typeof headDone === "function") headDone(); return; }
  S.busy = true;
  const it = S.current = S.q.shift();
  S.el.src = it.url;
  if (typeof headSay === "function") headSay(S.el.src, S.el, it.info); // the speaker's face on the comms feed (heads.js)
  const p = S.el.play();
  if (p && p.catch) p.catch(() => {
    if (S.current === it && S.busy && !document.hidden && !hostPaused()) taleSpeechNext();
  });
}
function taleSpeechStop() {
  const S = TALE.speech;
  if (S) { S.q = []; S.current = null; S.busy = false; S.el.pause(); }
  if (typeof AU !== "undefined") {
    AU.voiceGeneration = (AU.voiceGeneration || 0) + 1;
    AU.vEnd = 0;
  }
  if (typeof headHide === "function") headHide();
}
function taleChoose(i) {
  taleSpeechStop();
  TALE.story.ChooseChoiceIndex(i);
  taleAdvance();
}
// tags from the story drive the world
function taleTags(tags, line) {
  // "# mood: <name>" belongs to the line's recorded speech (heads.js), wherever it sits among the line's tags
  const moodTag = tags.find((t) => t.split(":")[0].trim() === "mood");
  const mood = moodTag ? moodTag.slice(moodTag.indexOf(":") + 1).trim() : "";
  for (const tag of tags) {
    const k = tag.split(":")[0].trim(), v = tag.slice(tag.indexOf(":") + 1).trim();
    if (k === "scene") { TALE.scene = v; TALE.hot = []; TALE.live = false; TALE.props = (TALE.props || []).filter((p) => !p.clue); }
    else if (k === "prop") taleAddProp(v);
    else if (k === "live") TALE.live = true;
    // "# voice: <who>": the line is spoken, over the speaker's radio, from the nearest person in the scene
    else if (k === "voice") {
      audioVoice(v, (line || "").split(/\s+/).length, () => taleVoiceAt(v));
      // over the radio, no face: in foafos the line still goes to the shell's activity stream
      if (typeof hostOn === "function" && hostOn() && line) hostPost(v.charAt(0).toUpperCase() + v.slice(1), line, false);
    }
    else if (k === "place") taleGo(v);
    else if (k === "time") { const idx = { day: 0, dusk: 1, dawn: 1, night: 2, snow: 3 }[v]; if (idx !== undefined && idx !== todIdx) { todFrom = currentTod(); todIdx = idx; todT = 0; todAuto = 0; NAV.sunOverride = null; syncLabels(); } }
    else if (k === "weather") { WX.forced = v === "snow" ? 0.75 : v === "clear" ? 0 : null; }
    else if (k === "hotspot") {
      const f = v.split("@").map((x) => x.trim());
      if (f.length >= 4 && !(TALE.story ? TALE.story.variablesState[f[0]] : TALE.wvars[f[0]])) {
        TALE.hot.push({ v: f[0], label: f[1], bearing: +f[2] * DEG, elev: +f[3] * DEG });
        // the clue itself lies on the ground where you would look for it
        const dist = clampv(1.7 / Math.tan(Math.max(-(+f[3]) * DEG, 0.05)), 1.4, 14);
        taleAddProp("item @ " + f[2] + " @ " + dist.toFixed(2) + " @ 0 @ " + (hsh(f[0].length * 31 + f[0].charCodeAt(0), 7, 930)).toFixed(3) + " @ 0", f[0]);
        // a room's walls may have moved the thing nearer: point the glint at where it lies
        const pl = placeById(TALE.place), it = TALE.props && TALE.props[TALE.props.length - 1];
        if (roomOf(pl) && it && it.clue === f[0]) {
          const h = TALE.hot[TALE.hot.length - 1], dx = it.x - pl.x, dz = it.z - pl.z;
          h.bearing = Math.atan2(dz, dx) - pl.yaw; h.elev = Math.atan2(it.y + 0.05 - pl.y, Math.hypot(dx, dz));
        }
      }
    } else if (k === "fly") { taleClose(); goTo(v); }
    // "# FINK: <file>" (with "# LINKREL: peer" or none): leave for another story once this passage has been shown
    else if (k === "FINK") { TALE.link = { file: v, rel: TALE.linkRel || "" }; TALE.linkRel = ""; }
    else if (k === "LINKREL") { if (TALE.link) TALE.link.rel = v; else TALE.linkRel = v; }
    // "# speech: <mp3>": a recorded line, relative to the story file, played once, after any line before it
    else if (k === "speech") taleSpeech(v, { text: line || "", mood });
    // "# morse: <text>": the masts and the radio key the story's message; empty goes back to the usual ones
    else if (k === "morse") { if (typeof MORSE !== "undefined") MORSE.override = v ? v.toUpperCase() : null; }
    else if (k === "restart" && TALE.story) TALE.restartPending = true;
  }
}
// ---------- props: people and objects placed in a scene by the story ----------
// "# prop: kind @ bearing @ distance @ facing @ hue @ parameter": bearing in degrees from the place's view (positive to
// the right), distance in metres, facing in degrees (0 = toward you), hue 0..1, a kind-specific parameter.
const PROP_KINDS = { person: 0, stall: 1, ladder: 2, radio: 3, lamp: 4, ferry: 5, crates: 6, nest: 7, item: 8 };
const PROP_DATA = new Float32Array(4 + 256);
function taleAddProp(v, clue) {
  const f = v.split("@").map((x) => x.trim());
  const kind = PROP_KINDS[f[0]];
  const p = placeById(TALE.place);
  if (kind === undefined || !p) return;
  if (!TALE.props) TALE.props = [];
  const bearing = (+f[1] || 0) * DEG, dist = +f[2] || 5, facing = (+f[3] || 0) * DEG;
  const a = p.yaw + bearing;
  let x = p.x + Math.cos(a) * dist, z = p.z + Math.sin(a) * dist;
  // in a room, everything stands inside its walls
  const R = roomOf(p);
  if (R) {
    const [lx, lz] = roomClamp(R, Math.cos(bearing) * dist, Math.sin(bearing) * dist, kind === 8 ? 0.6 : 0.9);
    x = p.x + Math.cos(p.yaw) * lx - Math.sin(p.yaw) * lz; z = p.z + Math.sin(p.yaw) * lx + Math.cos(p.yaw) * lz;
  }
  let y = p.y - 1.7;
  if (kind === 5) { const tv = terrainAt(x, z); if (tv[1] > -50) y = tv[1] - 0.3; }
  const toCam = Math.atan2(p.z - z, p.x - x);
  TALE.props.push({ kind, x, y, z, rot: Math.PI / 2 - (toCam + facing), scale: 1, hue: +f[4] || 0, param: +f[5] || 0, clue });
}
function taleFillProps() {
  const ps = TALE.story && TALE.on ? (TALE.props || []) : [];
  const n = Math.min(32, ps.length);
  PROP_DATA[0] = n;
  for (let i = 0; i < n; i++) { const p = ps[i]; PROP_DATA.set([p.x, p.y, p.z, p.kind, p.rot, p.scale, p.hue, p.param], 4 + i * 8); }
  return PROP_DATA;
}

// ---------- the live bridge: the story runs alongside the world and shares state with it ----------
// World to story (every half-second): here = the place you are standing at, if any; hour = day, dusk, night or snow;
// snowing = true or false. Story to world: setting want_time or want_weather changes the world. A scene tagged
// "# live" is re-read when "here" changes, so the story can react to wherever you go by yourself.
let taleSyncT = 0;
function taleSetVar(name, v) {
  const vs = TALE.story.variablesState;
  try { if (vs.GetVariableWithName ? vs.GetVariableWithName(name) !== null : vs[name] !== undefined) { if (vs[name] !== v) vs[name] = v; return true; } } catch (e) {}
  return false;
}
function taleWantTime(v) { const idx = { day: 0, dusk: 1, night: 2, snow: 3 }[v]; if (idx !== undefined && idx !== todIdx) { todFrom = currentTod(); todIdx = idx; todT = 0; todAuto = 0; NAV.sunOverride = null; syncLabels(); } }
function taleWantWeather(v) { WX.forced = v === "snow" ? 0.75 : v === "clear" ? 0 : null; }
function taleSync(dt) {
  const world = worldOn();
  if ((!TALE.story || !TALE.on) && !world) return;
  taleSyncT += dt;
  if (taleSyncT < 0.5) return;
  taleSyncT = 0;
  if (!world && !TALE.observed) {
    TALE.observed = true;
    const s = TALE.story;
    try {
      s.ObserveVariable("want_time", (n, v) => taleWantTime(v));
      s.ObserveVariable("want_weather", (n, v) => taleWantWeather(v));
    } catch (e) { /* the story does not declare them */ }
  }
  let here = "";
  if (NAV.site.id === "home" && (NAV.mode === "surface" || NAV.mode === "visit")) {
    let best = 60;
    if (!PLACES) buildPlaces();
    for (const p of PLACES) { const d = Math.hypot(p.x - st.x, p.z - st.z) + Math.abs(p.y - st.y) * 0.5; if (d < best) { best = d; here = p.id; } }
  }
  const was = TALE.here;
  TALE.here = here;
  const hour = ["day", "dusk", "night", "snow"][todIdx], snowing = WX.rain > 0.3;
  if (world) {
    worldSet("here", here); worldSet("hour", hour); worldSet("snowing", snowing);
    if (was !== here && TALE.live && TALE.scene) worldReenter(TALE.scene);
    return;
  }
  taleSetVar("here", here);
  taleSetVar("hour", hour);
  taleSetVar("snowing", snowing);
  if (was !== here && TALE.live && TALE.scene && TALE.on) { TALE.story.ChoosePathString(TALE.scene); taleAdvance(); }
}

// something noticed while looking around: tell the story, and re-enter the scene so its text and choices refresh
function taleFound(h) {
  const world = worldOn();
  if (world) { TALE.wvars[h.v] = true; worldSet(h.v, true); } else TALE.story.variablesState[h.v] = true;
  TALE.hot = TALE.hot.filter((x) => x !== h);
  TALE.props = (TALE.props || []).filter((p) => p.clue !== h.v);
  audioChime();
  showHint("You notice " + h.label + ".", 5000);
  if (!TALE.scene) return;
  if (world) worldReenter(TALE.scene); else { TALE.story.ChoosePathString(TALE.scene); taleAdvance(); }
}

// ---------- the world beside a story in foafos (`# WORLD: drift`) ----------
// The story runs in the foafos story runner, and this page is its world (host.js sets it up when the shell opens the
// page with world=1). After each step the runner sends the lines whose tags it does not handle itself; they drive the
// city as the tags do in the panel's story (taleTags). Where you are, the hour and the snow go back to the story
// (setVariable; the registry row allows those three), and want_time and want_weather come in (onVariableChanged).
// There is no story panel and no Story menu. A clue found here sets its VAR in the story and asks the story to
// re-enter the scene (worldReenter: the world holds story:steer, and the story allows only the scene its last
// # scene: tag named); a # live scene does the same when you move. in_world stays false, so the story still offers
// its clues as choices too. The model is in the story-game-sync skill.
function worldOn() { return hostOn() && hostState().world === true; }
function worldStart() { INTRO.started = true; NAV.gate = false; audioSetOn(true); hop(HOME_DEST); }
function worldBeat(lines, meta) {
  const replay = !!(meta && meta.replay);
  if (meta && meta.base) TALE.base = meta.base;
  TALE.worldBeats = (TALE.worldBeats || 0) + 1;
  for (const l of Array.isArray(lines) ? lines : []) {
    let tags = (l && Array.isArray(l.tags) ? l.tags : []).map(String);
    // a replay rebuilds the world after a restore: the places and props again, not the voices
    if (replay) tags = tags.filter((t) => !/^\s*(voice|speech)\s*(:|$)/i.test(t));
    taleTags(tags, String((l && l.text) || ""));
  }
}
function worldVar(name, v) {
  TALE.wvars[name] = v;
  if (name === "want_time") taleWantTime(v);
  else if (name === "want_weather") taleWantWeather(v);
}
// A line played by the foafos shell (SDK speak), dressed as the part of an <audio> element that the queue and the
// talking head use: src, play(), pause(), paused, currentTime, and the ended and error events. The shell sends the
// play time about 20 times a second; between two reports the time runs on from the last one.
function shellAudio(sdk) {
  let n = 0;
  const L = { ended: [], error: [] };
  const A = {
    src: "", volume: 1, paused: true, _t: 0, _at: 0, _id: 0, _ok: null, _no: null,
    get currentTime() { return A.paused ? A._t : A._t + (performance.now() - A._at) / 1000; },
    set currentTime(v) {},
    addEventListener(k, f) { (L[k] || (L[k] = [])).push(f); },
    play() {
      A._id = ++n; A._t = 0; A.paused = true;
      const p = new Promise((ok, no) => { A._ok = ok; A._no = no; });
      sdk.speak(A.src, A._id);
      return p;
    },
    pause() { if (!A.paused || A._ok) sdk.stopSpeech(); A.paused = true; A._ok = A._no = null; },
  };
  sdk.onSpeech((st) => {
    if (!st || st.id !== A._id) return;
    if (typeof st.t === "number") { A._t = st.t; A._at = performance.now(); }
    if (st.error) {
      A.paused = true;
      const no = A._no; A._ok = A._no = null;
      if (no) no(new Error(st.error)); else L.error.forEach((f) => f());
      return;
    }
    if (st.ended) { A.paused = true; A._ok = A._no = null; if (!st.cut) L.ended.forEach((f) => f()); return; }
    if (st.playing) { A.paused = false; if (A._ok) { A._ok(); A._ok = A._no = null; } }
  });
  return A;
}
function worldReenter(scene) { const sdk = hostState().sdk; if (sdk && sdk.reenterScene) sdk.reenterScene(scene); }
// only a change goes to the story
function worldSet(name, v) {
  if (TALE.wsent[name] === v) return;
  TALE.wsent[name] = v;
  const sdk = hostState().sdk;
  if (sdk) sdk.setVariable(name, v);
}

// ---------- the panel's place and size: move by the header, resize by the corner, minimise to a bar ----------
function taleDefaultGeom() {
  const W = innerWidth, H = innerHeight, narrow = W < 640;
  if (narrow) { const hh = Math.round(Math.max(H * 0.5, Math.min(300, H - 120))); return { x: 8, y: H - hh - 44, w: W - 16, h: hh, min: false }; }
  return { x: W - 356, y: 64, w: 340, h: Math.round(Math.min(H * 0.46, 420)), min: false };
}
function taleGeom() { return TALE.geom || (TALE.geom = taleFetch(TALE_GEOM_KEY) || taleDefaultGeom()); }
function taleApplyGeom() {
  const el = document.getElementById("tale"), g = taleGeom();
  const W = innerWidth, H = innerHeight;
  g.w = clampv(g.w, 220, W - 8); g.h = clampv(g.h, 120, H - 16);
  g.x = clampv(g.x, 4 - g.w + 80, W - 80); g.y = clampv(g.y, 4, H - 44);
  if (!el.style) return;
  el.style.left = g.x + "px"; el.style.top = g.y + "px"; el.style.width = g.w + "px"; el.style.height = g.min ? "auto" : g.h + "px";
  el.classList?.toggle("min", !!g.min);
  const mb = document.getElementById("taleMin");
  if (mb) { mb.textContent = g.min ? "\u25a2" : "\u2013"; mb.setAttribute("aria-label", g.min ? "Expand the story" : "Minimise the story"); }
}
function taleResetGeom() { TALE.geom = taleDefaultGeom(); taleStore(TALE_GEOM_KEY, TALE.geom); if (TALE.on) taleApplyGeom(); }
function taleMinToggle() { const g = taleGeom(); g.min = !g.min; taleStore(TALE_GEOM_KEY, g); taleApplyGeom(); }
function taleWirePanel() {
  const el = document.getElementById("tale"), head = document.getElementById("taleHead"), grip = document.getElementById("taleGrip");
  if (!head || !grip || !head.addEventListener) return;
  let drag = null;
  const start = (mode) => (e) => {
    if (e.target && e.target.closest && e.target.closest("button")) return;
    e.preventDefault(); e.stopPropagation();
    const g = taleGeom();
    drag = { mode, x0: e.clientX, y0: e.clientY, g0: { ...g }, id: e.pointerId };
    (mode === "move" ? head : grip).setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const g = taleGeom(), dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (drag.mode === "move") { g.x = drag.g0.x + dx; g.y = drag.g0.y + dy; }
    else { g.w = drag.g0.w + dx; g.h = drag.g0.h + dy; }
    taleApplyGeom();
  };
  const end = () => { if (drag) { drag = null; taleStore(TALE_GEOM_KEY, taleGeom()); } };
  head.addEventListener("pointerdown", start("move"));
  grip.addEventListener("pointerdown", start("size"));
  for (const t of [head, grip]) { t.addEventListener("pointermove", move); t.addEventListener("pointerup", end); t.addEventListener("pointercancel", end); }
  head.addEventListener("dblclick", (e) => { if (!(e.target && e.target.closest && e.target.closest("button"))) taleMinToggle(); });
  addEventListener("resize", () => { if (TALE.on) taleApplyGeom(); });
}

// ---------- the camera during a story: glide between places, then look around ----------
function taleGo(id, remember = TALE.on || worldOn()) {
  const p = placeById(id);
  if (!p) return;
  // a new place clears the last place's props; staying put keeps them through the conversation
  if (remember) {
    if (TALE.place !== id) TALE.props = [];
    TALE.place = id;
  }
  if (NAV.site.id !== "home" || NAV.mode === "space" || NAV.mode === "trip" || NAV.mode === "free") {
    tourHold(); NAV.trip = null; NAV.space = null; NAV.free = null; NAV.spaceMix = 0; NAV.cam = null;
    if (NAV.site.id !== "home") {
      arriveRegion(HOME_DEST, true);
      st.x = 0; st.y = 250; st.z = 0;
    }
  }
  const from = { x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch };
  if (NAV.mode === "visit" && NAV.visit?.to.id === id) return;
  const d = Math.hypot(p.x - from.x, p.z - from.z);
  NAV.visit = { from, to: p, t: 0, T: clampv(1.5 + d / 450, 1.5, 7), ly: 0, lp: 0 };
  NAV.mode = "visit";
}
function visitStep(dt, inp) {
  let V = NAV.visit;
  // a stick (or W, S) pushed during the flight there takes over at once: the view stops where it is and is yours
  // (not during a guided tour: there the sticks only turn the view, and the tour flies on)
  const touring = typeof GUIDE !== "undefined" && GUIDE.on && !GUIDE.paused;
  if (!touring && !V.mapView && V.t < V.T && V.t > 0.3 && (inp.move || Math.abs(PAD.lx) > 0.3 || Math.abs(PAD.ly) > 0.3 || Math.abs(PAD.rx) > 0.3)) {
    const here = { ...V.to, id: (V.to.id || "") + "~", x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch, room: 0 };
    V = NAV.visit = { from: here, to: here, t: 1, T: 1, ly: 0, lp: 0 };
  }
  // the map view (map.js): once up there, the sticks and a drag pan and zoom instead of looking about
  if (V.mapView && V.t >= V.T) { mapViewInput(V, inp, dt); inp = { ...inp, dx: 0, dy: 0, move: 0 }; }
  V.t = Math.min(V.t + dt, V.T);
  const e = sstep(0, 1, V.t / V.T);
  const a = V.from, b = V.to;
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const arc = Math.min(240, d * 0.3) * Math.sin(Math.PI * e);
  st.x = a.x + (b.x - a.x) * e; st.z = a.z + (b.z - a.z) * e;
  st.y = a.y + (b.y - a.y) * e + arc;
  let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const there = V.t >= V.T;
  // looking about: once there, or at any time on a tour (a brush turns the view and the tour flies on)
  if (there || touring) { V.ly += inp.dx * 1.6 * dt; V.lp = clampv(V.lp - inp.dy * 1.1 * dt, -1.0, 1.0); }
  st.yaw = a.yaw + dy * e + V.ly + (there && !V.mapView ? 0.015 * Math.sin(clock * 0.37) : 0);
  st.pitch = clampv(a.pitch + (b.pitch - a.pitch) * e + V.lp + (there && !V.mapView ? 0.01 * Math.sin(clock * 0.29) : 0), V.mapView ? -1.52 : -1.3, 1.3);
  // a flight to something picked (V.look): turn to watch it on the way, then settle into the composed view
  if (V.look && !there) {
    const lx = V.look[0] - st.x, ly = V.look[1] - st.y, lz = V.look[2] - st.z;
    const lyaw = Math.atan2(lz, lx), lp = Math.atan2(ly, Math.hypot(lx, lz));
    const w0 = sstep(0, 0.18, V.t / V.T), w1 = sstep(0.72, 1, V.t / V.T);
    const ang = (from, to, w) => { let d = to - from; d = Math.atan2(Math.sin(d), Math.cos(d)); return from + d * w; };
    const watch = ang(a.yaw, lyaw, w0);
    st.yaw = ang(watch, b.yaw, w1) + V.ly;
    st.pitch = clampv((a.pitch + (lp - a.pitch) * w0) * (1 - w1) + b.pitch * w1 + V.lp, -1.3, 1.3);
  }
  // walking or flying into the scene (visitMove); the offset is kept until the next visit
  if (there && V.walk) { if (inp.move || inp.dx || inp.dy) V.walk = null; else visitWalkStep(V, dt); }
  if (there && V.off) { st.x += V.off[0]; st.y += V.off[1]; st.z += V.off[2]; }
  if (there && inp.move && !(touring && GUIDE.phase === "fly")) visitMove(V, inp.move, dt);
  st.roll = 0; st.vx = 0; st.vy = 0; st.vz = 0;
}
// At eye level you walk (Titan's slow lope, the ground followed); higher up you fly along the view. Buildings
// stop you: a step is checked against the flight code's height map rising in front of you (compared with where you
// stand, since a street place can stand inside its coarse boxes). A blocked step slides along the wall instead of
// stopping dead. There is no limit on how far you go. In a room you walk its floor, inside its walls.
function visitMove(V, move, dt) {
  const b = V.to;
  if (!V.off) V.off = [0, 0, 0];
  V.walk = null;
  const R = roomOf(b);
  const eye = b.y + V.off[1] - Math.max(terrSurfAt(b.x + V.off[0], b.z + V.off[2]), 0), walk = R || eye < 6;
  const cp = Math.cos(st.pitch), speed = walk ? 2.6 : 10;
  const dir = walk ? [Math.cos(st.yaw), 0, Math.sin(st.yaw)] : [Math.cos(st.yaw) * cp, Math.sin(st.pitch), Math.sin(st.yaw) * cp];
  const step = move * speed * dt;
  if (R) {
    // room axes: forward along the place's heading, right across it
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const ox = V.off[0] + dir[0] * step, oz = V.off[2] + dir[2] * step;
    const [lx, lz] = roomClamp(R, ox * c + oz * s, -ox * s + oz * c, 0.45);
    V.off = [lx * c - lz * s, 0, lx * s + lz * c];
  } else {
    const x0 = b.x + V.off[0], y0 = b.y + V.off[1], z0 = b.z + V.off[2];
    const h0 = heightAt(x0, z0, y0);
    const tryTo = (nx, nz) => {
      let ny = walk ? Math.max(terrSurfAt(nx, nz), 0) + 1.7 : y0 + dir[1] * step;
      if (!walk) ny = Math.max(ny, Math.max(terrSurfAt(nx, nz), 0) + 2);
      const h1 = heightAt(nx, nz, ny);
      if (h1 > ny - 0.3 && h1 > h0 + 0.5) return null;
      return [nx, ny, nz];
    };
    // straight on, or along the wall: whichever part of the step is free
    const got = tryTo(x0 + dir[0] * step, z0 + dir[2] * step) || tryTo(x0 + dir[0] * step, z0) || tryTo(x0, z0 + dir[2] * step);
    if (!got) return;
    V.off = [got[0] - b.x, got[1] - b.y, got[2] - b.z];
  }
  // a gentle lope: the eye rises and falls over each long, slow stride
  V.walked = (V.walked || 0) + Math.abs(step);
  const bob = walk ? 0.06 * Math.abs(Math.sin(V.walked * 1.1)) : 0;
  st.x = b.x + V.off[0]; st.y = b.y + V.off[1] + bob; st.z = b.z + V.off[2];
}
// "Walk there" (a long press in a scene): a planned move to a point, made to be easy to follow. The view turns to
// the goal first, so you see where you are going; the walk eases in and out at Titan's lope; if buildings stand in
// the way the view rises over them in a crane move, looking down at the goal, and comes down on the far side; at the
// end you face on in the direction you came, the goal in front of you. In a room it is a straight walk.
function visitWalkTo(V, gx, gz) {
  const b = V.to, R = roomOf(b);
  if (!V.off) V.off = [0, 0, 0];
  const from = V.off.slice();
  let to, lift = 0;
  if (R) {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), ox = gx - b.x, oz = gz - b.z;
    const [lx, lz] = roomClamp(R, ox * c + oz * s, -ox * s + oz * c, 0.6);
    to = [lx * c - lz * s, 0, lx * s + lz * c];
  } else {
    // Walk the line at eye level, 1.5 m at a time, and find the walls on it. A wall is a rise in the height map from
    // one step to the next (a street place stands inside the flight code's coarse boxes, so neither an absolute
    // height nor the height at the start tells a wall from the street).
    const x0 = b.x + from[0], z0 = b.z + from[2], dx = gx - x0, dz = gz - z0, L = Math.hypot(dx, dz) || 1;
    const eye = (x, z) => Math.max(terrSurfAt(x, z), 0) + 1.7;
    let hp = heightAt(x0, z0, eye(x0, z0)), wall = -1, top = 0, lastOut = 0;
    for (let t = 1.5; t <= L; t += 1.5) {
      const x = x0 + dx * t / L, z = z0 + dz * t / L, y = eye(x, z), h = heightAt(x, z, y);
      if (h > y - 0.3 && h > hp + 0.5) { if (wall < 0) wall = t; top = Math.max(top, h - y); }
      else if (h < hp - 3) lastOut = t;
      if (h <= y - 0.3) lastOut = t;
      hp = h;
    }
    // the goal is the building in front of you (the wall is near the goal): stop 2.5 m short of its face; the goal
    // is beyond buildings: rise over them and come down at the last clear point before the goal
    let stop = L - 2.5;
    if (wall >= 0 && L - wall < 12) stop = wall - 2.5;
    else if (wall >= 0) { lift = top + 4; stop = Math.max(lastOut > wall ? lastOut : wall - 2.5, 0); }
    stop = Math.max(0, stop);
    const tx = x0 + dx * stop / L, tz = z0 + dz * stop / L;
    to = [tx - b.x, eye(tx, tz) - b.y, tz - b.z];
  }
  const D = Math.hypot(to[0] - from[0], to[2] - from[2]);
  if (D < 0.5) return false;
  const yawTo = Math.atan2(to[2] - from[2], to[0] - from[0]);
  const ly0 = V.ly, lp0 = V.lp;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  V.walk = { from, to, lift, t: 0, T: clampv(1.4 + D / (lift ? 9 : 3.2), 2.5, 16), ly0, lyTo: ly0 + wrap(yawTo - (b.yaw + ly0)), lp0 };
  return true;
}
function visitWalkStep(V, dt) {
  const W = V.walk;
  W.t = Math.min(W.t + dt, W.T);
  const k = W.t / W.T;
  // turn first (the first 18%, at most 1.2 s), then go; the move eases in and out
  const tk = Math.min(0.18, 1.2 / W.T), turn = sstep(0, tk, k), go = sstep(tk * 0.66, 1, k);
  const arc = W.lift * Math.sin(Math.PI * go);
  V.off = [W.from[0] + (W.to[0] - W.from[0]) * go, W.from[1] + (W.to[1] - W.from[1]) * go + arc, W.from[2] + (W.to[2] - W.from[2]) * go];
  V.ly = W.ly0 + (W.lyTo - W.ly0) * turn;
  // look a little down at the goal while lifted, level again on landing
  const down = W.lift ? -Math.atan2(W.lift, Math.max(6, Math.hypot(W.to[0] - W.from[0], W.to[2] - W.from[2]) * 0.5)) * Math.sin(Math.PI * go) : 0;
  V.lp = W.lp0 * (1 - turn) + (0.02 - V.to.pitch) * turn + down;
  V.walked = (V.walked || 0) + dt * 2.6 * (1 - Math.min(1, W.lift));
  if (W.t >= W.T) V.walk = null;
}
// hotspots: a faint glint when you look their way; holding one near the centre of view (or tapping it) finds it
function taleHotspots(dt, cam, fov) {
  const g = document.getElementById("glint");
  if (!g) return;
  if (NAV.mode !== "visit" || (!TALE.on && !worldOn()) || !TALE.hot.length || NAV.visit.t < NAV.visit.T) { g.hidden = true; TALE.dwell = 0; return; }
  const p = NAV.visit.to, W = innerWidth, H = innerHeight;
  let best = null, bestA = 9;
  for (const h of TALE.hot) {
    const yaw = p.yaw + h.bearing, cp = Math.cos(h.elev);
    const dv = [Math.cos(yaw) * cp, Math.sin(h.elev), Math.sin(yaw) * cp];
    const a = Math.acos(clampv(dot3(dv, cam.f), -1, 1));
    if (a < bestA) { bestA = a; best = { h, dv }; }
  }
  if (!best || bestA > 0.6) { g.hidden = true; TALE.dwell = 0; return; }
  const z = dot3(best.dv, cam.f);
  const ux = dot3(best.dv, cam.r) / z / fov, uy = dot3(best.dv, cam.up) / z / fov;
  g.style.left = (W / 2 + ux * H / 2) + "px";
  g.style.top = (H / 2 - uy * H / 2) + "px";
  g.style.opacity = String(clampv((0.6 - bestA) / 0.35, 0, 1) * 0.9);
  g.hidden = false;
  g.onclick = (e) => { e.stopPropagation(); taleFound(best.h); };
  if (bestA < 0.12) { if (TALE.dwellOn !== best.h) { TALE.dwellOn = best.h; TALE.dwell = 0; } TALE.dwell += dt; if (TALE.dwell > 0.8) { TALE.dwell = 0; taleFound(best.h); } }
  else TALE.dwell = 0;
}

// ---------- talking heads: the cast on a helmet comms feed while their recorded lines play ----------
// When a story plays a recorded line (# speech, tales.js) whose file is named for a cast member (mags-3.mp3), a small
// framed feed opens in the corner with that person's face: a rigged Gaussian-splat head (LAM, from magpie/splatweb,
// synthetic faces only), its mouth moved by the loudness of the clip. On Titan everyone wears a helmet, so a face
// reaching you on the visor's comms feed, flickering, is part of the world. Nothing loads until someone speaks.
// A compute pass poses the splats on the city's WebGPU device. Both the
// story and its audio remain available if avatar rendering fails.
const HEAD_LIB = new URL("magpie/splatweb/lib/", document.baseURI).href;
const HEAD_ART = new URL("magpie/splatweb/third_party/", document.baseURI).href;
// synthetic faces only (the lam-face-pipeline skill): cast by age, sex and character from a contact sheet
const HEAD_CAST = {
  mags: { face: "tpdne-40", name: "Mags", where: "the Cold Tap", base: "wry" },
  dex: { face: "tpdne-21", name: "Dex", where: "the Low Orbit", base: "sly" },
  oskar: { face: "tpdne-28", name: "Oskar", where: "the Lantern Cellar", base: "neutral" },
  nuala: { face: "tpdne-24", name: "Nuala Fenn", where: "", base: "worried" },
  pell: { face: "tpdne-20", name: "Clerk Pell", where: "gate three", base: "stern" },
  ruth: { face: "tpdne-35", name: "Ruth", where: "the Warmhouse", base: "warm" },
  elder: { face: "tpdne-04", name: "Elder Harriet", where: "", base: "wry" },
  org: { face: null, name: "The Org", where: "" },
};
// expressions beyond the mouth, as ARKit shapes: each is a target the face eases toward. A character has a resting
// expression (`base` above); a line may set its own with "# mood: <name>" in the story, and otherwise the words of the
// line are read for a cue (laughs, sighs, quietly, snorts...); failing that, the resting one
const HEAD_MOODS = {
  neutral: {},
  warm: { mouthSmileLeft: 0.3, mouthSmileRight: 0.3, cheekSquintLeft: 0.2, cheekSquintRight: 0.2, eyeSquintLeft: 0.12, eyeSquintRight: 0.12 },
  wry: { mouthSmileLeft: 0.3, mouthSmileRight: 0.06, browOuterUpLeft: 0.28, eyeSquintRight: 0.15, mouthDimpleLeft: 0.2 },
  amused: { mouthSmileLeft: 0.55, mouthSmileRight: 0.55, cheekSquintLeft: 0.4, cheekSquintRight: 0.4, eyeSquintLeft: 0.35, eyeSquintRight: 0.35, browInnerUp: 0.1 },
  stern: { browDownLeft: 0.45, browDownRight: 0.45, mouthPressLeft: 0.3, mouthPressRight: 0.3, eyeSquintLeft: 0.15, eyeSquintRight: 0.15 },
  sad: { browInnerUp: 0.55, mouthFrownLeft: 0.35, mouthFrownRight: 0.35, eyeLookDownLeft: 0.2, eyeLookDownRight: 0.2, eyeSquintLeft: 0.1, eyeSquintRight: 0.1 },
  surprised: { browInnerUp: 0.5, browOuterUpLeft: 0.5, browOuterUpRight: 0.5, eyeWideLeft: 0.45, eyeWideRight: 0.45 },
  sly: { eyeSquintLeft: 0.3, eyeSquintRight: 0.3, mouthSmileLeft: 0.25, mouthLeft: 0.12, browDownRight: 0.2 },
  worried: { browInnerUp: 0.45, mouthStretchLeft: 0.12, mouthStretchRight: 0.12, mouthPressLeft: 0.1, mouthPressRight: 0.1 },
  scornful: { noseSneerLeft: 0.3, noseSneerRight: 0.15, browDownLeft: 0.3, mouthRight: 0.12, mouthSmileRight: 0.15 },
};
function headMoodOf(text, tag, base) {
  if (tag && HEAD_MOODS[tag]) return tag;
  const t = (text || "").toLowerCase();
  if (/\b(laughs?|laughing|grins?|chuckles?|smiles?)\b/.test(t)) return "amused";
  if (/\b(snorts?|scoffs?|sneers?)\b/.test(t)) return "scornful";
  if (/\b(sighs?|quietly|softly|tired|crying|a long breath)\b/.test(t)) return "sad";
  if (/\b(thank you|thanks|means it)\b/.test(t)) return "warm";
  if (/\b(snaps?|frowns?|glares?|rubbish)\b/.test(t)) return "stern";
  if (/\b(leans|whispers?|winks?|coy)\b/.test(t)) return "sly";
  return base || "neutral";
}
const HEADS = { lib: null, libP: null, avatars: {}, env: {}, el: null, cv: null, r: null, who: null, audio: null, raf: 0, hideAt: 0, fail: false, paused: false, device: null, rP: null };
function headSpeaker(url) {
  const m = /\/([a-z]+)-[^/]*\.mp3(?:$|\?)/.exec(url || "");
  return m && HEAD_CAST[m[1]] ? m[1] : null;
}
function headLib() {
  if (!HEADS.libP) {
    HEADS.libP = Promise.all([
      import(/* @vite-ignore */ HEAD_LIB + "lam-splats.js"),
      import(/* @vite-ignore */ HEAD_LIB + "lam-visemes.js"),
      import(/* @vite-ignore */ HEAD_LIB + "gpu-splat-compute.js"),
      import(/* @vite-ignore */ HEAD_LIB + "gpu-skinned-avatar.js"),
    ]).then(([ls, lv, gpuScene, gpuAvatar]) => {
      HEADS.lib = {
        loadLamAvatar: ls.loadLamAvatar,
        sampleTalkBurst: lv.sampleTalkBurst,
        gpu: { ...gpuScene, ...gpuAvatar },
      };
      return HEADS.lib;
    });
  }
  return HEADS.libP;
}
// every ARKit channel a head is driven with: the visemes and blinks (MORPH_NAMES), the moods (HEAD_MOODS) and what
// speech adds in headFrame (brow flashes, the eyes' small jumps). The GPU pose bakes only the channels it is given.
const HEAD_SPEECH_SHAPES = ["jawOpen", "browInnerUp", "browOuterUpLeft", "browOuterUpRight", "eyeLookOutLeft", "eyeLookOutRight",
  "eyeLookInLeft", "eyeLookInRight", "eyeLookUpLeft", "eyeLookUpRight", "eyeLookDownLeft", "eyeLookDownRight", "eyeBlinkLeft", "eyeBlinkRight"];
function headMorphNames(base) { return [...new Set([...base, ...HEAD_SPEECH_SHAPES, ...Object.values(HEAD_MOODS).flatMap((m) => Object.keys(m))])]; }
async function headRenderer(L) {
  const device = HEADS.device;
  if (!device || HEADS.disposed) throw new Error("City WebGPU device unavailable");
  const scene = new L.gpu.GpuSplatScene(device, HEADS.cv, { background: [0.02, 0.03, 0.04] });
  return { kind: "webgpu", device, scene, rigs: new Map() };
}

function headFreeRig(rig) {
  rig.gpu.destroy();
  rig.obj.outBuf.destroy();
  rig.obj.orderBuf.destroy();
}

// Exit the city without ending Lucid Goose's shared device or leaving a voice playing.
function disposeTitanMedia() {
  if (HEADS.disposed) return;
  HEADS.disposed = TALE.disposed = true;
  taleSave();
  guideStop(false);
  taleSpeechStop();
  if (HEADS.raf) cancelAnimationFrame(HEADS.raf);
  const R = HEADS.r;
  if (R) {
    for (const rig of R.rigs.values()) headFreeRig(rig);
    R.scene.quadBuf.destroy();
    R.scene.uniformBuf.destroy();
    R.scene.ctx.unconfigure();
    R.rigs.clear();
    HEADS.r = null;
  }
  HEADS.avatars = {};
  HEADS.device = null;
  if (AU.ctx && AU.ctx.state !== "closed") AU.ctx.close().catch(() => {});
}
// one face on the feed, posed and drawn: its GPU rig is made once per face, its splats ordered once back to front
// from the feed's fixed camera (presortOrder: a scene sorts objects, not the splats inside one); the last three faces
// are kept, the rest freed
function headDraw(a, head, morph, s) {
  const R = HEADS.r, h = a.heightM, eye = [0, h * 0.5, -h * 1.3], look = [0, h * 0.46, 0];
  HEADS.frames = (HEADS.frames || 0) + 1;
  const G = HEADS.lib.gpu;
  let rig = R.rigs.get(a);
  if (!rig) {
    const obj = R.scene.addObject(a.count, [0, 0, 0]);
    R.device.queue.writeBuffer(obj.orderBuf, 0, G.presortOrder(a, eye, { yaw: a.yaw }));
    rig = { obj, gpu: G.createGpuSkinnedAvatar(R.device, a, obj.outBuf, { morphNames: headMorphNames(G.MORPH_NAMES) }) };
    R.rigs.set(a, rig);
    for (const [k, old] of [...R.rigs].slice(0, -3)) { headFreeRig(old); R.rigs.delete(k); }
  }
  R.scene.objects = [rig.obj];
  rig.gpu.update(s, { at: [0, 0, 0], yaw: a.yaw, bones: { head }, morph });
  R.scene.setCamera(eye, look, 0.7);
  R.scene.render((enc) => rig.gpu.encode(enc));
}
function headAvatar(who) {
  const c = HEAD_CAST[who];
  if (!c || !c.face) return Promise.resolve(null);
  if (!HEADS.avatars[who]) {
    HEADS.avatars[who] = headLib().then((L) => L.loadLamAvatar(HEAD_ART + "lam-synth-faces-tpdne/" + c.face + "/", { yaw: Math.PI, packed: true, meshBase: HEAD_ART + "lam-sample/" }));
  }
  return HEADS.avatars[who];
}
// the clip's loudness, 60 times a second, from a second fetch of the same file (the browser's cache serves it): the
// line itself keeps playing through its own <audio> element, untouched
function headEnvelope(url) {
  if (HEADS.env[url]) return HEADS.env[url];
  HEADS.env[url] = fetch(url).then((r) => r.arrayBuffer()).then((b) => {
    if (HEADS.disposed) return null;
    const c = AU.ctx || new OfflineAudioContext(1, 1, 32000);
    return c.decodeAudioData(b);
  }).then((d) => {
    if (!d) return null;
    const x = d.getChannelData(0), hop = Math.floor(d.sampleRate / 60), n = Math.floor(x.length / hop), e = new Float32Array(n);
    let mx = 1e-6;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < hop; j++) { const v = x[i * hop + j]; s += v * v; } e[i] = Math.sqrt(s / hop); if (e[i] > mx) mx = e[i]; }
    for (let i = 0; i < n; i++) e[i] = Math.min(1, e[i] / (mx * 0.7));
    return e;
  }).catch(() => null);
  return HEADS.env[url];
}
function headPanel() {
  if (HEADS.el || typeof document === "undefined" || !document.createElement || !document.body || !document.body.appendChild) return HEADS.el;
  const el = document.createElement("div");
  el.className = "headFeed"; el.hidden = true; el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<canvas></canvas><div class="headScan"></div><div class="headOrg"></div><div class="headName"></div><div class="headCredit">synthetic face · LAM, Apache-2.0</div>';
  document.body.appendChild(el);
  HEADS.el = el; HEADS.cv = el.querySelector("canvas");
  return el;
}
// where the feed sits: inside the story's text as an inset on the right, the words wrapping round it, while the story
// panel is open (taleSay rebuilds the text on every step, so this is checked every frame); in the corner otherwise
function headPlace() {
  const el = HEADS.el, tx = typeof document !== "undefined" && document.getElementById ? document.getElementById("taleText") : null;
  if (!el) return;
  const inTale = !!(tx && tx.offsetParent !== null && tx.clientHeight > 60);
  if (inTale && el.parentNode !== tx) { tx.insertBefore(el, tx.firstChild); el.classList.add("inTale"); }
  else if (!inTale && el.parentNode !== document.body) { document.body.appendChild(el); el.classList.remove("inTale"); }
  else if (inTale && tx.firstChild !== el) tx.insertBefore(el, tx.firstChild);
}
// a line starts: open the feed for its speaker (or close it for anyone else)
function headSay(url, audioEl, info) {
  const who = headSpeaker(url);
  if (!who || HEADS.fail || HEADS.disposed) { headHide(); return; }
  const el = headPanel();
  if (!el) return;
  const c = HEAD_CAST[who];
  el.querySelector(".headName").textContent = c.name + (c.where ? " · " + c.where : "");
  el.classList.toggle("org", !c.face);
  el.hidden = false; el.classList.remove("closing");
  // Inside foafos the face is not drawn over the view: it renders off screen, and the shell's activity stream shows
  // the line with the face, live (hostHeadFrame), then as a still (spec §5.10).
  const host = typeof hostOn === "function" && hostOn();
  el.classList.toggle("hostOff", host);
  if (host) hostPost(c.name + (c.where ? " · " + c.where : ""), (info && info.text) || "", !!c.face);
  HEADS.who = who; HEADS.audio = audioEl; HEADS.url = url; HEADS.hideAt = 0;
  const text = info && info.text || "";
  HEADS.mood = headMoodOf(text, info && info.mood, c.base);
  HEADS.ask = /\?["'”’]?\s*$/.test(text.trim()) || /\?"/.test(text);
  HEADS.exclaim = /!/.test(text);
  HEADS.envNow = null; headEnvelope(url).then((e) => { if (HEADS.url === url) HEADS.envNow = e; });
  if (c.face) {
    headAvatar(who).then((a) => { if (HEADS.who === who) HEADS.av = a; }).catch((e) => { HEADS.fail = true; console.warn("talking head unavailable:", e && e.message); headHide(); });
    HEADS.av = null;
  }
  if (!HEADS.raf && typeof requestAnimationFrame === "function") HEADS.raf = requestAnimationFrame(headFrame);
}
// the line ended: hold the face a moment, then close
function headDone() { if (HEADS.who) HEADS.hideAt = performance.now() + 900; }
function headHide() {
  if (HEADS.who && typeof hostOn === "function" && hostOn()) hostEndLive();
  HEADS.who = null; HEADS.av = null;
  if (HEADS.el && !HEADS.el.hidden) { HEADS.el.classList.add("closing"); setTimeout(() => { if (!HEADS.who && HEADS.el) HEADS.el.hidden = true; }, 350); }
}
function headFrame(now) {
  HEADS.raf = 0;
  if (!HEADS.who || HEADS.disposed) return;
  // paused by the page's host (the foafos shell): no posing and no drawing, the face stays as it is
  if (HEADS.paused) { HEADS.raf = requestAnimationFrame(headFrame); return; }
  if (HEADS.hideAt && now > HEADS.hideAt) { headHide(); return; }
  HEADS.raf = requestAnimationFrame(headFrame);
  headPlace();
  const A = HEADS.audio, t = A ? A.currentTime : 0, playing = A && !A.paused;
  const E = HEADS.envNow, lvl = E && playing ? E[Math.min(E.length - 1, Math.floor(t * 60))] : 0;
  if (HEADS.el) HEADS.el.style.setProperty("--lvl", lvl.toFixed(2));
  const a = HEADS.av, L = HEADS.lib;
  if (!a || !L || !HEADS.cv) return;
  if (!HEADS.r) {
    if (!HEADS.rP) HEADS.rP = headRenderer(L).then((r) => { HEADS.r = r; }).catch((e) => { HEADS.fail = true; console.warn("talking head unavailable:", e && e.message); headHide(); });
    return;
  }
  // The inset takes a fraction of the viewport. Cap it independently so it
  // never queues poses faster than the city device can present them.
  if (HEADS.pending || (HEADS.last && now - HEADS.last < 1000 / 36)) return;
  HEADS.last = now;
  const s = now / 1000;
  const talk = playing ? L.sampleTalkBurst(t, { seed: HEADS.who.length * 17, durationSec: (A.duration || 4) + 1 }) : {};
  // the library's visemes are built to be unmissable in a demo (about 1.4 times full strength); at that size a LAM
  // mouth gapes and shows its empty inside (there are no teeth or tongue in these heads), so: half strength, and the
  // jaw never more than 0.35 open (owner, on a phone: "very toothy or just wrong")
  const morph = {};
  for (const k in talk) morph[k] = talk[k] * 0.5 * Math.min(1, lvl * 1.4);
  morph.jawOpen = Math.min(0.35, Math.max(morph.jawOpen || 0, lvl * 0.3));
  // the expression: the line's mood eased in, plus what speech does to a face: the brows flash and the head dips on
  // stressed syllables (onsets in the loudness), the brows rise toward the end of a question, the eyes wander in
  // small jumps, and a blink closes most phrases
  const X = HEADS.x || (HEADS.x = { cur: {}, flash: 0, prev: 0, lastOn: 0, gx: 0, gy: 0, nextLook: 0, blinkAt: -9, loud: 0 });
  const dt = Math.min(0.1, (now - (X.t || now)) / 1000); X.t = now;
  const target = HEAD_MOODS[HEADS.mood] || {};
  const ease = 1 - Math.exp(-dt / 0.35);
  for (const k of new Set([...Object.keys(X.cur), ...Object.keys(target)])) X.cur[k] = (X.cur[k] || 0) + ((target[k] || 0) - (X.cur[k] || 0)) * ease;
  if (lvl - X.prev > 0.22 && s - X.lastOn > 0.35) { X.flash = HEADS.exclaim ? 1.4 : 1; X.lastOn = s; }
  X.flash *= Math.exp(-dt / 0.25);
  if (X.loud > 0.3 && lvl < 0.05) X.blinkAt = s;
  X.loud = lvl > 0.05 ? Math.max(X.loud * 0.98, lvl) : X.loud * 0.9;
  X.prev = lvl;
  if (s > X.nextLook) { X.gx = (Math.random() - 0.5) * 0.4; X.gy = (Math.random() - 0.5) * 0.25; X.nextLook = s + 0.8 + Math.random() * 2.2; }
  const endQ = HEADS.ask && A && A.duration ? Math.max(0, Math.min(1, (t / A.duration - 0.6) / 0.3)) : 0;
  const add = (k, v) => { morph[k] = Math.min(1, (morph[k] || 0) + v); };
  // these heads answer weakly to the brow, eye and cheek shapes: the moods are written at their true size and applied
  // at 2.5 times (the mouth shapes are the exception: they gape, see above)
  for (const k in X.cur) if (X.cur[k] > 0.005) add(k, X.cur[k] * 2.5);
  add("browInnerUp", 0.25 * X.flash + 0.35 * endQ); add("browOuterUpLeft", 0.2 * X.flash + 0.3 * endQ); add("browOuterUpRight", 0.2 * X.flash + 0.3 * endQ);
  if (X.gx > 0) { add("eyeLookOutLeft", X.gx); add("eyeLookInRight", X.gx); } else { add("eyeLookInLeft", -X.gx); add("eyeLookOutRight", -X.gx); }
  if (X.gy > 0) { add("eyeLookUpLeft", X.gy); add("eyeLookUpRight", X.gy); } else { add("eyeLookDownLeft", -X.gy); add("eyeLookDownRight", -X.gy); }
  const bp = (s % 3.7) / 3.7, pb = s - X.blinkAt;
  const blink = Math.max(bp < 0.05 ? Math.sin(bp / 0.05 * Math.PI) : 0, pb >= 0 && pb < 0.18 ? Math.sin(pb / 0.18 * Math.PI) : 0);
  add("eyeBlinkLeft", blink); add("eyeBlinkRight", blink);
  const yaw = Math.sin(s / 2.9) * 0.1 + lvl * 0.04 * Math.sin(s * 5.0) + X.gx * 0.15, pitch = Math.sin(s / 3.7) * 0.04 - lvl * 0.03 - 0.06 * X.flash + 0.05 * endQ;
  const qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], qp = [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)];
  const head = [qy[3] * qp[0], qy[1] * qp[3], -qy[1] * qp[0], qy[3] * qp[3]];
  try {
    headDraw(a, head, morph, s);
    HEADS.pending = true;
    const ready = () => { HEADS.pending = false; };
    HEADS.r.device.queue.onSubmittedWorkDone().then(ready, ready);
  } catch (err) {
    HEADS.fail = true;
    console.warn("talking head unavailable:", err.message);
    headHide();
    return;
  }
  if (typeof hostOn === "function" && hostOn()) hostHeadFrame(HEADS.cv, now);
}

// ---------- choices you can feel ----------
// Slide a thumb over the story's choices while watching the city: each choice has its own rhythm of haptic ticks
// and a quiet tone of its own, crossing from one choice to the next gives a short buzz, and lifting the thumb on a
// choice takes it. A plain tap still works as before. Android plays vibration patterns; iOS Safari has no vibration
// API, so there each tick is the system tick of a switch control (iOS 18 and later; older iPhones get only sound).
const FEEL = { on: taleFetch("drift.feel") !== false, slide: null, timer: 0, idx: -1, beat: 0, sw: null, swLabel: null, skipClick: false };
// four textures: [gap between groups (ms), ticks in a group, gap inside a group (ms), vibration per tick (ms)],
// and the tone that goes with each (Hz, wave)
const FEEL_TEX = [[240, 1, 0, 14], [320, 2, 70, 8], [85, 1, 0, 5], [380, 3, 45, 16]];
const FEEL_TONE = [[196, "sine"], [294, "triangle"], [1800, "noise"], [392, "square"]];

function feelSwitch() {
  if (FEEL.swLabel) return FEEL.swLabel;
  const l = document.createElement("label"), i = document.createElement("input");
  i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1;
  l.setAttribute("aria-hidden", "true");
  l.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0.01;overflow:hidden;pointer-events:none";
  l.appendChild(i); (document.getElementById("tale") || document.body).appendChild(l);
  FEEL.sw = i; FEEL.swLabel = l;
  return l;
}
// one tick: a vibration where there is one, else the switch's system tick
function feelTick(ms) {
  if (navigator.vibrate) { navigator.vibrate(ms); return; }
  feelSwitch().click();
}
function feelBuzz() {
  if (navigator.vibrate) navigator.vibrate(38);
  else feelTick();
  if (!AU.ready) return;
  const c = AU.ctx, t = c.currentTime;
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 92;
  const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 600;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(f); f.connect(g); g.connect(AU.bus.cue); o.start(t); o.stop(t + 0.08);
}
// the tone for one tick of choice k: short and quiet, under the city's sound
function feelTone(k) {
  if (!AU.ready) return;
  const c = AU.ctx, t = c.currentTime, [hz, wave] = FEEL_TONE[k % 4];
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(wave === "noise" ? 0.05 : 0.07, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (wave === "noise" ? 0.025 : 0.09));
  let src;
  if (wave === "noise") {
    src = c.createBufferSource(); src.buffer = AU.white || null;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 3;
    src.connect(f); f.connect(g);
    if (!src.buffer) return;
  } else {
    src = c.createOscillator(); src.type = wave; src.frequency.value = hz;
    src.connect(g);
  }
  g.connect(AU.bus.cue); src.start(t); src.stop(t + 0.1);
}
// iOS plays the switch's tick only in answer to the touch itself, so a timed rhythm never reaches the hand there.
// Instead each choice is a surface with ridges: a tick every so many pixels the thumb moves across it (smooth,
// fine, coarse, paired), played from the move event.
const FEEL_RIDGE = [0, 9, 22, 30];
function feelRidges(k, x, y) {
  const s = FEEL.slide;
  if (!s || k < 0 || navigator.vibrate) return;
  const gap = FEEL_RIDGE[k % 4];
  s.run = (s.run || 0) + Math.hypot(x - (s.lx ?? x), y - (s.ly ?? y));
  s.lx = x; s.ly = y;
  if (gap && s.run >= gap) { s.run = 0; feelTick(); feelTone(k); if (k % 4 === 3) setTimeout(() => feelTone(k), 40); }
}
// the texture under the thumb: a group of ticks, a gap, again, until the thumb moves on (where vibration exists)
function feelRun(k) {
  clearTimeout(FEEL.timer);
  FEEL.idx = k;
  if (k < 0) return;
  if (!navigator.vibrate) { feelTone(k); return; }
  const [gap, n, inner, ms] = FEEL_TEX[k % 4];
  let i = 0;
  const step = () => {
    if (FEEL.idx !== k) return;
    feelTick(ms); feelTone(k);
    i++;
    FEEL.timer = setTimeout(step, i % n === 0 ? gap : inner);
  };
  step();
}
function feelStop() { clearTimeout(FEEL.timer); FEEL.idx = -1; if (navigator.vibrate) navigator.vibrate(0); }
function feelButtonAt(x, y) {
  const e = document.elementFromPoint(x, y);
  const b = e && e.closest ? e.closest("#taleChoices button") : null;
  return b ? [...document.querySelectorAll("#taleChoices button")].indexOf(b) : -1;
}
function feelMark(k) {
  document.querySelectorAll("#taleChoices button").forEach((b, i) => b.classList.toggle("feel", i === k));
}
// touch-action none lets a thumb slide over the choices without the list panning; a list longer than its box
// scrolls instead while the thumb rests near its top or bottom edge (feelEdge)
function feelArm() {
  const ch = document.getElementById("taleChoices");
  if (ch) ch.classList.toggle("feelOn", FEEL.on);
}
function feelEdge() {
  const s = FEEL.slide, ch = document.getElementById("taleChoices");
  if (!s || !ch) return;
  const r = ch.getBoundingClientRect(), m = 22;
  const v = s.cy < r.top + m ? -1 : s.cy > r.bottom - m ? 1 : 0;
  if (v && ch.scrollHeight > ch.clientHeight + 2) {
    const before = ch.scrollTop;
    ch.scrollTop += v * 5;
    if (ch.scrollTop !== before) {
      const k = feelButtonAt(s.cx, s.cy);
      if (k !== FEEL.idx) { if (k >= 0 && FEEL.idx >= 0) feelBuzz(); feelMark(k); feelRun(k); }
    }
  }
  requestAnimationFrame(feelEdge);
}
function feelInit() {
  const ch = document.getElementById("taleChoices");
  if (!ch) return;
  ch.addEventListener("pointerdown", (e) => {
    if (!FEEL.on || e.pointerType !== "touch") return;
    const k = feelButtonAt(e.clientX, e.clientY);
    FEEL.slide = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, t: performance.now(), moved: false };
    if (!navigator.vibrate && k >= 0) feelTick();
    requestAnimationFrame(feelEdge);
    try { ch.setPointerCapture(e.pointerId); } catch (err) {}
    feelMark(k); feelRun(k);
  });
  ch.addEventListener("pointermove", (e) => {
    const s = FEEL.slide;
    if (!s || e.pointerId !== s.id) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12) s.moved = true;
    s.cx = e.clientX; s.cy = e.clientY;
    const k = feelButtonAt(e.clientX, e.clientY);
    if (k !== FEEL.idx) { if (k >= 0 && FEEL.idx >= 0) feelBuzz(); feelMark(k); feelRun(k); }
    else feelRidges(k, e.clientX, e.clientY);
  });
  const end = (e, take) => {
    const s = FEEL.slide;
    if (!s || e.pointerId !== s.id) return;
    FEEL.slide = null;
    const k = FEEL.idx;
    feelStop(); feelMark(-1);
    // a slide (or a long rest) takes the choice under the thumb; a quick tap is left to the button's own click
    if (take && k >= 0 && (s.moved || performance.now() - s.t > 450)) { FEEL.skipClick = true; setTimeout(() => { FEEL.skipClick = false; }, 400); taleChoose(k); }
  };
  ch.addEventListener("pointerup", (e) => end(e, true));
  ch.addEventListener("pointercancel", (e) => end(e, false));
  // the click after a slide must not choose a second time
  ch.addEventListener("click", (e) => { if (FEEL.skipClick) { e.stopPropagation(); e.preventDefault(); FEEL.skipClick = false; } }, true);
}

// ---------- the city map ----------
// Menu > City map: the districts, water, forest and highland seen from above (north up), the landmarks, and where
// you are and which way you face. Under it, the same in words (for a screen reader): your district, and each
// landmark's distance and compass direction. Tapping a landmark goes there.
const MAPCAM = { x: 0, z: 0, fx: 0, fz: -1, space: false };
// the view: centred between the city and the wild landmarks to its north, 6.8 km across
const MAP = { el: null, cv: null, base: null, cx: 650, cz: -1000, R: 3400, N: 220, timer: 0, centres: null };
const MAP_ZONE_COL = ["#c9a46a", "#e0569a", "#b98a5e", "#d0523c", "#7d7468", "#9aa3ad", "#6f5f86", "#5fa8a0"];
// landmarks: [name, x, z, place id to go to]
function mapMarks() {
  return [
    ["The Hive", HIVE_C[0], HIVE_C[1], "hive"],
    ["Pod fab and power beam", FAB_C[0], FAB_C[1], "fab"],
    ["The Warmhouse bubble", BUB_C[0], BUB_C[2], "warmhouse"],
    ["Assembly Hall", 3.5 * BIG, -3.5 * BIG, "hall_steps"],
    ["The ringed spire", (SPIRE_BLOCK[0] + 0.5) * BIG, (SPIRE_BLOCK[1] + 0.5) * BIG, "giant_0"],
    ["Lumen pyramid", (PYRAMID_CELL[0] + 0.5) * C, (PYRAMID_CELL[1] + 0.5) * C, "pyramid"],
    ["Pagoda of the Flame", (PAGODA_CELL[0] + 0.5) * C, (PAGODA_CELL[1] + 0.5) * C, "pagoda_3"],
    ["Spaceport", CITY_ARM[0] * 0.9, CITY_ARM[1] * 0.9, "spaceport_apron"],
    ["The stones", STONES_AT[0], STONES_AT[1], "stones"],
    ["The treehouse", TREEHOUSE_AT[0], TREEHOUSE_AT[1], "treehouse"],
  ];
}
// the ground, once: one sample per pixel, north (-z) up
function mapBase() {
  if (MAP.base) return MAP.base;
  const N = MAP.N, R = MAP.R, cv = document.createElement("canvas");
  cv.width = N; cv.height = N;
  const g = cv.getContext("2d"), img = g.createImageData(N, N), sum = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = MAP.cx - R + (i + 0.5) * 2 * R / N, z = MAP.cz - R + (j + 0.5) * 2 * R / N;
    const t = terrainAt(x, z);
    let col;
    if (t[1] > t[0] + 0.3) col = t[1] > 0.5 ? [34, 58, 84] : [52, 80, 104];
    else if (cityDist(x, z) < cityR(x, z)) {
      const zn = zoneAt(Math.floor(x / C), Math.floor(z / C));
      col = MAP_ZONE_COL[zn].match(/\w\w/g).map((h) => parseInt(h, 16));
      (sum[zn] = sum[zn] || [0, 0, 0])[0] += x; sum[zn][1] += z; sum[zn][2]++;
    } else {
      const h = Math.min(1, Math.max(0, t[0] / 400)), f = forestF(x, z) * 0.45;
      col = [(96 + 80 * h) * (1 - f) + 50 * f, (74 + 70 * h) * (1 - f) + 64 * f, (52 + 60 * h) * (1 - f) + 40 * f];
    }
    const k = (j * N + i) * 4;
    img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  MAP.centres = sum.map((s, zn) => (s ? [ZONE_NAMES[zn], s[0] / s[2], s[1] / s[2]] : null)).filter(Boolean);
  MAP.base = cv;
  return cv;
}
function mapCompass(dx, dz) {
  const b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(b / 45) % 8];
}
function mapDist(d) { return d < 950 ? Math.round(d / 50) * 50 + " m" : (d / 1000).toFixed(1) + " km"; }
function mapDraw() {
  if (!MAP.el || MAP.el.hidden) return;
  const cv = MAP.cv, g = cv.getContext("2d"), W = cv.width, R = MAP.R;
  const px = (x) => (x - MAP.cx + R) / (2 * R) * W, pz = (z) => (z - MAP.cz + R) / (2 * R) * W;
  // labels: try above, below, right, left of the point, and skip one that would overlap a label already placed
  const placed = [];
  const label = (s, x, y, col) => {
    const w = g.measureText(s).width + 4, h = W / 30;
    for (const [ox, oy] of [[0, -h * 0.9], [0, h * 1.5], [w / 2 + h * 0.5, h * 0.35], [-w / 2 - h * 0.5, h * 0.35]]) {
      const r = [x + ox - w / 2, y + oy - h, w, h];
      if (r[0] < 0 || r[0] + w > W || r[1] < 0 || r[1] + h > W) continue;
      if (placed.some((q) => r[0] < q[0] + q[2] && q[0] < r[0] + w && r[1] < q[1] + q[3] && q[1] < r[1] + h)) continue;
      placed.push(r);
      g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(r[0], r[1] + h * 0.1, w, h);
      g.fillStyle = col; g.fillText(s, x + ox, y + oy - h * 0.18);
      return;
    }
  };
  g.imageSmoothingEnabled = false;
  g.drawImage(mapBase(), 0, 0, W, W);
  g.font = Math.round(W / 34) + "px system-ui, sans-serif";
  g.textAlign = "center";
  for (const [, x, z] of mapMarks()) {
    g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 2;
    g.beginPath(); g.arc(px(x), pz(z), W / 90, 0, 6.283); g.fill(); g.stroke();
  }
  // landmarks first (they matter more), then district names where there is room
  for (const [name, x, z] of mapMarks()) label(name, px(x), pz(z), "#ffe7b8");
  const marked = new Set(mapMarks().map((m) => m[0]));
  for (const [name, x, z] of MAP.centres) if (!marked.has(name)) label(name, px(x), pz(z) + W / 30, "rgba(255,255,255,0.8)");
  // you: an arrow the way you face
  if (!MAPCAM.space) {
    const x = px(MAPCAM.x), z = pz(MAPCAM.z), a = Math.atan2(MAPCAM.fz, MAPCAM.fx), s = W / 40;
    g.save(); g.translate(x, z); g.rotate(a);
    g.fillStyle = "#3cf"; g.strokeStyle = "#000"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.7, s * 0.6); g.lineTo(-s * 0.35, 0); g.lineTo(-s * 0.7, -s * 0.6); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  // the same in words
  const here = MAPCAM.space ? "You are in space." : "You are in " + placeName() + ".";
  const lines = mapMarks().map(([name, x, z]) => {
    const dx = x - MAPCAM.x, dz = z - MAPCAM.z;
    return [Math.hypot(dx, dz), name + ": " + mapDist(Math.hypot(dx, dz)) + " " + mapCompass(dx, dz)];
  }).sort((a, b) => a[0] - b[0]);
  const list = MAP.el.querySelector(".mapWords");
  const txt = here + "|" + lines.map((l) => l[1]).join("|");
  if (list.dataset.t !== txt) {
    list.dataset.t = txt;
    list.innerHTML = "";
    const p = document.createElement("p"); p.textContent = here; list.appendChild(p);
    const ul = document.createElement("ul");
    for (const [, s] of lines) { const li = document.createElement("li"); li.textContent = s; ul.appendChild(li); }
    list.appendChild(ul);
  }
}
function mapOpen() {
  if (!MAP.el) {
    const el = document.createElement("div");
    el.className = "mapPanel"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "City map");
    el.innerHTML = '<div class="mapHead"><span>City map</span><button type="button" class="mapClose" aria-label="Close the map">×</button></div><canvas aria-hidden="true"></canvas><div class="mapWords"></div>';
    document.body.appendChild(el);
    MAP.el = el; MAP.cv = el.querySelector("canvas");
    el.querySelector(".mapClose").addEventListener("click", mapClose);
    MAP.cv.addEventListener("click", (e) => {
      const r = MAP.cv.getBoundingClientRect(), R = MAP.R;
      const x = MAP.cx + (e.clientX - r.left) / r.width * 2 * R - R, z = MAP.cz + (e.clientY - r.top) / r.height * 2 * R - R;
      let best = null, bd = R * 0.05;
      for (const m of mapMarks()) { const d = Math.hypot(m[1] - x, m[2] - z); if (d < bd) { bd = d; best = m; } }
      if (best && placeById(best[3])) { mapClose(); hopPlace(best[3]); }
    });
  }
  const side = Math.min(innerWidth * 0.92, innerHeight * 0.62, 640);
  MAP.cv.width = MAP.cv.height = Math.round(side * Math.min(devicePixelRatio || 1, 2));
  MAP.cv.style.width = MAP.cv.style.height = Math.round(side) + "px";
  MAP.el.hidden = false;
  mapDraw();
  clearInterval(MAP.timer);
  MAP.timer = setInterval(mapDraw, 300);
  MAP.el.querySelector(".mapClose").focus();
}
function mapClose() { if (MAP.el) MAP.el.hidden = true; clearInterval(MAP.timer); }

// ---------- the map view and the map overlay (owner, September 2026) ----------
// "the map looks like a one off artifact not data driven. It should be possible to fly up and see the city from
// mappers eye view and toggle map on/off, or see map overlaid on the 3D". Two settings in the Map menu:
// - map view (MAPV): the camera flies up to 900 m and looks straight down, north up; the sticks, a drag or the arrow
//   keys pan, the right stick (up and down), W and S or the wheel zoom (250 to 2600 m); the haze thins. Turning it
//   off flies back to where you were.
// - map overlay (MAPO): the districts' colours on the ground and the roofs, the street lines, and labels for the
//   places (PLACES) and districts (their centres, from mapBase), drawn on the 3D view by the shader (ev.sel2.w, bit
//   1) and as labels here. The colours are the flat map's (MAP_ZONE_COL).
const MAPV = { on: false, saved: null, back: false, k: 0, wheel: 0, prevO: false };
const MAPO = { on: false, els: [] };
function mapViewSet(on) {
  if (on === MAPV.on) return;
  const pose = { x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch };
  if (on) {
    if (NAV.mode !== "surface" && NAV.mode !== "visit") { showHint("The map view opens from the city, not from here.", 4000); return; }
    MAPV.saved = { visit: NAV.mode === "visit" ? NAV.visit : null, pose };
    tourHold();
    const to = { id: "mapview", name: "Map view", x: st.x, y: Math.max(900, st.y + 300), z: st.z, yaw: -Math.PI / 2, pitch: -1.52 };
    NAV.visit = { from: pose, to, t: 0, T: 2.5, ly: 0, lp: 0, mapView: true };
    NAV.mode = "visit";
    MAPV.on = true;
    MAPV.prevO = MAPO.on; MAPO.on = true;           // the map view starts with the overlay; its row turns it off
  } else {
    MAPV.on = false;
    MAPO.on = !!MAPV.prevO;
    const S = MAPV.saved || { pose };
    if (S.visit) NAV.visit = { ...S.visit, from: pose, t: 0, T: 2.5, ly: 0, lp: 0 };
    else { NAV.visit = { from: pose, to: { ...S.pose, id: "mapback" }, t: 0, T: 2.5, ly: 0, lp: 0 }; MAPV.back = true; }
    NAV.mode = "visit";
  }
  mapLabelsSet();
}
// in visitStep, once the map view is reached: pan and zoom instead of looking about
function mapViewInput(V, inp, dt) {
  const s = V.to.y * 0.9 * dt;
  const y = clampv(V.to.y * (1 - (inp.move + MAPV.wheel) * 0.9 * dt), 250, 2600);
  MAPV.wheel = (MAPV.wheel || 0) * Math.exp(-dt * 6);
  V.to = { ...V.to, x: V.to.x + inp.dx * s, z: V.to.z + inp.dy * s, y };
  V.from = V.to;
  if (inp.dx || inp.dy || inp.move) lastInput = clock;
}
function mapViewStep(dt) {
  MAPV.k += ((MAPV.on ? 1 : 0) - MAPV.k) * Math.min(1, dt * 1.5);
  const V = NAV.visit;
  if (MAPV.back && (!V || V.t >= V.T)) { MAPV.back = false; if (NAV.mode === "visit") flyOn(); }
  if (MAPV.on && (NAV.mode !== "visit" || !V || !V.mapView)) { MAPV.on = false; MAPO.on = !!MAPV.prevO; mapLabelsSet(); }
}
function mapOverlaySet(on) { MAPO.on = on; mapLabelsSet(); }
function mapLabelsSet() {
  for (const e of MAPO.els) e.el.remove();
  MAPO.els = [];
  if (!MAPO.on || !document.body || !document.createElement) return;
  mapBase();
  const add = (name, x, y, z, cls, go) => {
    const el = document.createElement(go ? "button" : "span");
    el.className = "mapLabel " + cls; el.textContent = name; el.hidden = true;
    if (go) { el.type = "button"; el.setAttribute("aria-label", "Go to " + name); el.addEventListener("click", (e) => { e.stopPropagation(); if (MAPV.on) { MAPV.on = false; MAPV.saved = null; } taleGo(go); mapLabelsSet(); }); }
    document.body.appendChild(el);
    MAPO.els.push({ el, x, y, z, cls });
  };
  for (const [name, x, z] of MAP.centres || []) add(name, x, 0, z, "mapDistrict", null);
  const named = new Set();
  for (const p of PLACES || []) { const n = p.name.split(",")[0]; if (p.room || named.has(n)) continue; named.add(n); add(n, p.x, Math.max(0, (p.y || 0) - 1.5), p.z, "mapPlace", p.id); }
}
function mapLabelsFrame() {
  if (!MAPO.els.length) return;
  const c = CAMNOW, H = innerHeight, W = innerWidth, far = MAPV.on ? 6000 : 1600;
  let shown = 0;
  const L = MAPO.els.map((e) => { const v = [e.x - c.p[0], e.y - c.p[1], e.z - c.p[2]]; return { e, v, zf: dot3(v, c.f), d: Math.hypot(v[0], v[2]) }; })
    .sort((a, b) => (a.e.cls === b.e.cls ? a.d - b.d : a.e.cls === "mapDistrict" ? -1 : 1));
  for (const { e, v, zf, d } of L) {
    if (zf <= 1 || d > far || shown >= 26) { e.el.hidden = true; continue; }
    const x = (dot3(v, c.r) / zf / 0.72 * H + W) / 2, y = (H - dot3(v, c.up) / zf / 0.72 * H) / 2;
    if (x < 0 || x > W || y < 0 || y > H) { e.el.hidden = true; continue; }
    e.el.hidden = false; shown++;
    e.el.style.left = x + "px"; e.el.style.top = y + "px";
  }
}
addEventListener("wheel", (e) => { if (MAPV.on) { MAPV.wheel = clampv((MAPV.wheel || 0) + e.deltaY * 0.004, -3, 3); e.preventDefault(); } }, { passive: false });

// ---------- long-press to go ----------
// Hold a finger (or the mouse) still on the view for half a second: the ray under it is followed into the city, the
// thing it meets is named (a skyboat, a landmark, a building, the land), and the camera flies there on a high arc
// while the city's clock runs fast, then settles into a composed view of it: lit from the side, seen low, set on a
// third of the frame, in focus. See the drift-city skill, "Long-press to go".
const PICK = { timer: 0, x: 0, y: 0, warp: 1, subject: null, ring: null, sel: null, mark: null };
const CAMNOW = { p: [0, 0, 0], f: [0, 0, -1], r: [1, 0, 0], up: [0, 1, 0] };

// the landmarks, with a centre, a radius for picking and framing, and a height
function pickLandmarks() {
  return [
    { name: "The Hive", x: HIVE_C[0], z: HIVE_C[1], r: 330, h: HIVE_H, blurb: "The cattle-class pod block, patched and hulking, where the dorms' sleepers live under their headsets." },
    { name: "The pod fab and its power beam", x: FAB_C[0], z: FAB_C[1], r: 110, h: FAB_H, blurb: "Where the Hive's capsules are made, fed by the white beam from the station in orbit." },
    { name: "The Assembly Hall", x: 3.5 * BIG, z: -3.5 * BIG, r: 95, h: 96, blurb: "The stone drum and glass dome where the city argues and votes." },
    { name: "The ringed spire", x: (SPIRE_BLOCK[0] + 0.5) * BIG, z: (SPIRE_BLOCK[1] + 0.5) * BIG, r: 80, h: 260, blurb: "The tallest thing in Lumen, with its ring." },
    { name: "The Lumen pyramid", x: (PYRAMID_CELL[0] + 0.5) * C, z: (PYRAMID_CELL[1] + 0.5) * C, r: 40, h: 83, blurb: "Glass and stone, stepped; Castellane's office is near the top." },
    { name: "The pagoda of the Flame", x: (PAGODA_CELL[0] + 0.5) * C, z: (PAGODA_CELL[1] + 0.5) * C, r: 26, h: 47, blurb: "One of the few places in the city where fire may burn." },
    { name: "The stones", x: STONES_AT[0], z: STONES_AT[1], r: 40, h: 12, blurb: "A ring of warm stones north of the city, where the fliers gather." },
    { name: "The treehouse", x: TREEHOUSE_AT[0], z: TREEHOUSE_AT[1], r: 40, h: 30, blurb: "Deep in the forest, lit." },
  ];
}
const SHIP_NAMES = ["cargo zeppelin", "skyboat", "balloon glider", "ad dirigible", "hover barge"];
// every airship is a Hindenburg (the first settlers' joke: with no oxygen in the air, nothing here burns); the newest
// is the 1632nd. One number per ship slot; gliders and barges are not airships and keep plain names.
const HINDENBURG_NO = [1632, 1417, 1598, 1203, 1611, 988, 1520, 1630];

// the ray under a point of the screen, from the camera as it was last drawn
function pickRay(px, py) {
  const W = innerWidth, H = innerHeight, ux = (2 * px - W) / H, uy = (H - 2 * py) / H, c = CAMNOW;
  return norm3([c.f[0] + (ux * c.r[0] + uy * c.up[0]) * 0.72, c.f[1] + (ux * c.r[1] + uy * c.up[1]) * 0.72, c.f[2] + (ux * c.r[2] + uy * c.up[2]) * 0.72]);
}
function pickAt(px, py) {
  const o = CAMNOW.p, d = pickRay(px, py);
  // a skyboat in the way?
  let best = null, bt = 1e9;
  for (let i = 0; i < 8; i++) {
    const s = EVN[147 + i * 4];
    if (!(s > 0)) continue;
    const c = [EVN[144 + i * 4], EVN[145 + i * 4], EVN[146 + i * 4]], oc = [o[0] - c[0], o[1] - c[1], o[2] - c[2]];
    const b = dot3(oc, d), h = b * b - (dot3(oc, oc) - s * s * 1.1);
    if (h > 0 && -b - Math.sqrt(h) > 0 && -b - Math.sqrt(h) < bt) {
      bt = -b - Math.sqrt(h);
      const kind = Math.round(EVN[179 + i * 4]);
      const airship = kind === 0 || kind === 1 || kind === 3;
      best = { name: airship ? "The Hindenburg " + HINDENBURG_NO[i] + ", a " + (SHIP_NAMES[kind] || "skyboat") : "A " + (SHIP_NAMES[kind] || "skyboat"), x: c[0], z: c[2], y0: c[1] - s * 0.3, r: s, h: s * 0.6, ship: i,
        blurb: airship ? "The first settlers named every airship Hindenburg, as a joke: with no oxygen in the air, nothing here can burn." : "Riding the thick air over the city." };
    }
  }
  // the Warmhouse bubble: a sphere in the air, so test it like a skyboat
  {
    const c = bubbleAt(wclock), oc = [o[0] - c[0], o[1] - c[1], o[2] - c[2]];
    const b = dot3(oc, d), h = b * b - (dot3(oc, oc) - BUB_R * BUB_R);
    const tb = h > 0 ? (-b - Math.sqrt(h) > 0 ? -b - Math.sqrt(h) : -b + Math.sqrt(h)) : -1;
    if (tb > 0 && tb < bt) {
      bt = tb;
      best = { name: "The Warmhouse", x: c[0], z: c[2], y0: c[1] - BUB_R, r: BUB_R, h: BUB_R * 2, blurb: "A bubble of warm Earth air, 340 m across, that floats because it is lighter than Titan's air. Inside: houses, trees, bars and a jazz club." };
    }
  }
  // the city and the land: march the ray against their heights
  let hit = null;
  for (let t = 2; t < 4500;) {
    const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
    if (t > bt) break;
    const hg = heightAt(p[0], p[2], p[1]);
    if (p[1] < hg) { hit = p; hit.t = t; break; }
    t += Math.max(0.8, Math.min(40, (p[1] - hg) * 0.5, t * 0.02));
  }
  if (best && (!hit || bt < hit.t)) return best;
  if (!hit) return null;
  // a landmark near where it struck?
  for (const L of pickLandmarks()) {
    const dd = Math.hypot(hit[0] - L.x, hit[2] - L.z);
    if (dd < L.r) return { ...L, y0: Math.max(terrSurfAt(L.x, L.z), 0) };
  }
  const cx = Math.floor(hit[0] / C), cz = Math.floor(hit[2] / C), cell = cellAt(cx, cz);
  const street = streetName(cx * 131 + cz * 7);
  const B = pickBuilding(cx, cz);
  if (B) return B;
  const place = cell.wild ? placeNameAt(hit[0], hit[2]) : street + ", " + ZONE_NAMES[cell.zone];
  return { name: place, x: hit[0], z: hit[2], y0: Math.max(terrSurfAt(hit[0], hit[2]), 0), r: 25, h: 8, blurb: "" };
}
function placeNameAt(x, z) {
  const t = terrainAt(x, z);
  if (t[1] > t[0]) return t[1] > 0.5 ? "Ligeia marsh" : "the shore of Kraken Mare";
  const w = biomeW(t[2], t[3]);
  return w.mnt > 0.5 ? "the Xanadu ice highlands" : forestF(x, z) > 0.5 ? "the forest" : "the open land";
}
// is the straight line from a to b clear of the city (short of the last `stop` metres)?
function pickClear(a, b, stop) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (let t = 6; t < L - stop; t += Math.max(4, t * 0.04)) {
    const k = t / L, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
    if (heightAt(x, z, y) > y - 2) return false;
  }
  return true;
}
// a composed view of a subject: a distance that fits it, low and lit from the side, a clear line, on a third
function pickCompose(S, sun) {
  const aspect = innerWidth / innerHeight, hf = 0.72, vf = hf * aspect;
  const size = Math.max(S.r * 2, S.h);
  const D = clampv(size / (0.62 * Math.min(1, aspect * 1.4)) * 0.7, 30, 1600);
  const aim = [S.x, S.y0 + S.h * 0.45, S.z];
  const cur = Math.atan2(CAMNOW.p[2] - S.z, CAMNOW.p[0] - S.x);
  const sunA = Math.atan2(sun[2], sun[0]);
  let best = null, bs = -1e9;
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2;
    const el = S.h > S.r * 1.5 ? 0.2 : 0.32;
    const pos = [S.x + Math.cos(a) * D * Math.cos(el), 0, S.z + Math.sin(a) * D * Math.cos(el)];
    pos[1] = Math.max(aim[1] + D * Math.sin(el), heightAt(pos[0], pos[2]) + 8, 6);
    // the view looks from pos toward the subject; the light should cross it at about 55 degrees
    const viewA = Math.atan2(S.z - pos[2], S.x - pos[0]);
    const side = Math.abs(Math.atan2(Math.sin(sunA - viewA), Math.cos(sunA - viewA)));
    let score = 1 - Math.abs(side - 0.96) / 1.6 + 0.35 * Math.cos(a - cur);
    if (!pickClear(pos, aim, S.r * 0.8)) score -= 3;
    if (score > bs) { bs = score; best = { pos, a }; }
  }
  const p = best.pos, dx = aim[0] - p[0], dz = aim[2] - p[2], dy = aim[1] - p[1];
  // the subject on a third of the frame (the side away from the light), and a little more sky above it
  const third = Math.atan(vf / 3);
  const yaw = Math.atan2(dz, dx) + third * (Math.sin(sunA - Math.atan2(dz, dx)) > 0 ? -1 : 1);
  const pitch = Math.atan2(dy, Math.hypot(dx, dz)) + 0.04;
  return { id: "pick", name: S.name, blurb: S.blurb || "", x: p[0], y: p[1], z: p[2], yaw, pitch, dist: Math.hypot(dx, dy, dz) };
}
// the ring and label where the finger is
function pickRing(px, py, text) {
  let r = PICK.ring;
  if (!document.body || !document.body.appendChild || !document.createElement("div").querySelector) return;
  if (!r) {
    r = document.createElement("div"); r.className = "pickRing"; r.setAttribute("role", "status");
    r.innerHTML = '<span class="pr"></span><span class="pl"></span>';
    document.body.appendChild(r); PICK.ring = r;
  }
  r.style.left = px + "px"; r.style.top = py + "px";
  r.querySelector(".pl").textContent = text;
  r.classList.remove("go"); void r.offsetWidth; r.classList.add("go");
}
// A long press names the thing under the finger and offers the flight; it never starts one by itself (a finger
// resting on the screen used to send the view off). `now` skips the offer (tests, the map); now = "walk" walks.
function pickGo(px, py, now) {
  if (NAV.mode === "space" || NAV.mode === "trip" || NAV.spaceMix > 0.05) return;
  // standing in a scene: a room offers only a walk across its floor; outside, a near thing offers a walk as well
  const V = NAV.mode === "visit" && NAV.visit && NAV.visit.t >= NAV.visit.T ? NAV.visit : null;
  const R = V && roomOf(V.to);
  if (R) {
    const o = CAMNOW.p, d = pickRay(px, py), fy = V.to.y - 1.7;
    if (d[1] > -0.02) { pickRing(px, py, "Press on the floor to walk there"); return; }
    const t = (fy - o[1]) / d[1];
    const S = { name: "Walk across the room", x: o[0] + d[0] * t, z: o[2] + d[2] * t, y0: fy, walkOnly: true };
    if (now) { visitWalkTo(V, S.x, S.z); return; }
    pickOffer(S, px, py); return;
  }
  let S = pickAt(px, py);
  // a person under the finger, if nothing nearer stands in front
  const who = pickPerson(px, py, S ? Math.hypot(S.x - CAMNOW.p[0], S.z - CAMNOW.p[2]) : 1e9);
  if (who) S = who;
  if (S && V && Math.hypot(S.x - st.x, S.z - st.z) < 450 && S.ship === undefined && S.name !== "The Warmhouse") S.walk = true;
  if (!S) { pickRing(px, py, "Nothing there"); if (hostOn()) hostSelect(null); return; }
  if (S.y0 === undefined) S.y0 = 0;
  // in foafos the shell shows the pick with its actions (spec §5.11); the page marks it in the view
  if (hostOn() && !now) { pickRing(px, py, S.name); hostSelect(S); return; }
  // the city paused: a tap selects (the highlight, and rings on the things next to it)
  if (CITYP.on && !now) { pickRing(px, py, S.name); pickMarkSet(S); return; }
  // the simpler (WebGL) city has no visits: name it, but stay
  if (!GPUREF.device) { pickRing(px, py, S.name); return; }
  if (now) { if (S.walk && now === "walk") visitWalkTo(V, S.x, S.z); else pickLaunch(S); return; }
  pickOffer(S, px, py);
}

// ---------- the selection: a pick as a thing other apps can use (foafos, spec §5.11) ----------
// Owner, September 2026: "an object picker so clicking in the world gives us a building, person or entity to feed
// into other lookups/actions or visually highlight … something for fly to vs walk to". A pick becomes an entity with
// an id that says what it is (a building by its cell, a person by their slot, a landmark or skyboat by name), where
// it is on Titan (titanPoint, IAU_2015:60600), and the actions that make sense for it. A ring follows it in the view
// (pickMarkFrame) until it is cleared.
const PERSON_KINDS = ["A rider in an exoskeleton", "An android", "A loper in weighted boots", "A cape glider", "A skater on a cable"];
function pickPerson(px, py, before) {
  const o = CAMNOW.p, d = pickRay(px, py);
  if (d[1] > -0.01 || !REG.city) return null;
  const t = (1.3 - o[1]) / d[1];                       // where the ray is at body height
  if (!(t > 0) || t > 260 || t > before + 6) return null;
  const x = o[0] + d[0] * t, z = o[2] + d[2] * t;
  let best = null, bd = 2.5;
  for (const w of walkersNear(x, z, 14, wclock)) { const dd = Math.hypot(w.x - x, w.z - z); if (dd < bd) { bd = dd; best = w; } }
  if (!best) return null;
  return { name: PERSON_KINDS[best.kind] || "Someone", x: best.x, z: best.z, y0: 0, r: 4, h: 2.2, person: best,
    blurb: "One of the people on the street, on their way somewhere." };
}
// A person's home and workplace (owner, September 2026: "Should we work up persistent identities for each including
// apartment blocks, jobs etc.?"): real buildings of the city, chosen by the person's slot, so the same person has
// the same ones every visit. Homes are the housing clusters (type 3) and the dorm towers; workplaces the office
// towers, the organic towers and the old town's buildings, within ten cells. Names and jobs wait for the owner's
// lists; nothing is invented here (the drift-city skill, "Words on screen").
function personPlaces(w) {
  if (w._places !== undefined) return w._places;
  const homes = [], works = [];
  for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) {
    const cx = w.cx + dx, cz = w.cz + dz, c = cellAt(cx, cz);
    if (c.wild || !(c.h > 6)) continue;
    const dorm = ((c.fl >> 15) & 7) === 6;
    if (c.typ === 3 || (dorm && c.typ === 1)) homes.push([cx, cz]);
    else if (c.typ === 1 || c.typ === 2 || c.typ === 8) works.push([cx, cz]);
  }
  const one = (L, k) => (L.length ? pickBuilding(...L[Math.floor(hsh(w.id | 0, k, 311) * L.length)]) : null);
  return (w._places = { home: one(homes, 1), work: one(works, 2) });
}
function pickEntity(S) {
  const cx = Math.floor(S.x / C), cz = Math.floor(S.z / C);
  const kind = S.person ? "person" : S.ship !== undefined ? "vehicle" : S.walkOnly ? "room"
    : pickLandmarks().some((l) => l.name === S.name) || S.name === "The Warmhouse" ? "place"
    : S.building ? "building" : "place";
  const id = S.person ? "person:" + S.person.id : S.ship !== undefined ? "ship:" + S.ship
    : kind === "building" ? "building:" + wrapS(cx) + "," + wrapS(cz) : "place:" + S.name;
  const dist = Math.hypot(S.x - st.x, S.z - st.z);
  const actions = [];
  if (!S.walkOnly) actions.push({ id: "pick:fly", label: "Fly there" });
  if (S.walk || S.walkOnly) actions.push({ id: "pick:walk", label: S.walkOnly ? "Walk across" : "Walk there" });
  actions.push({ id: "pick:map", label: "On the map" });
  const far = dist < 1000 ? Math.round(dist) + " m away" : (dist / 1000).toFixed(1) + " km away";
  const facts = [];
  if (S.person) {
    const P = personPlaces(S.person);
    if (P.home) { actions.push({ id: "pick:home", label: "Their home" }); facts.push({ label: "Home", value: P.home.name }); }
    if (P.work) { actions.push({ id: "pick:work", label: "Their work" }); facts.push({ label: "Work", value: P.work.name }); }
  }
  return { id, kind, name: S.name, detail: far, facts,
    where: titanPoint(S.x, (S.y0 || 0) + (S.h || 0) * 0.5, S.z), actions };
}
// the ring in the view, on the picked thing, every frame (a person moves: their slot is followed)
function pickMarkFrame() {
  const S = PICK.sel, m = PICK.mark;
  if (!S || !m) return;
  if (S.person) { const w = walkerAt(S.person.cx, S.person.cz, S.person.ln, S.person.ki, wclock, S.person.dens); if (w) { S.x = w.x; S.z = w.z; } }
  // the GPU city draws a building or a person itself (scene.wgsl `selIs`, `selHalo`): no ring
  if (GPUREF.device && (S.person || S.building)) { m.hidden = true; return; }
  const c = CAMNOW, v = [S.x - c.p[0], (S.y0 || 0) + (S.h || 0) * 0.5 - c.p[1], S.z - c.p[2]];
  const zf = dot3(v, c.f);
  if (zf <= 0.5) { m.hidden = true; return; }
  const H = innerHeight, W = innerWidth, ux = dot3(v, c.r) / zf / 0.72, uy = dot3(v, c.up) / zf / 0.72;
  m.hidden = false;
  m.style.left = (ux * H + W) / 2 + "px";
  m.style.top = (H - uy * H) / 2 + "px";
  const px = Math.max(26, Math.min(160, (S.r || 10) / zf / 0.72 * H));
  m.style.width = m.style.height = px + "px";
}
function pickMarkSet(S) {
  PICK.sel = S;
  pickNearSet();
  if (!PICK.mark && document.body && document.body.appendChild) {
    const m = document.createElement("div"); m.className = "pickMark"; m.setAttribute("aria-hidden", "true"); m.hidden = true;
    document.body.appendChild(m); PICK.mark = m;
  }
  if (PICK.mark && !S) PICK.mark.hidden = true;
}
function pickLaunch(S, quiet) {
  pickOfferClose();
  const tod = currentTod(), V = pickCompose(S, tod.sun);
  const from = { x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch };
  const far = Math.hypot(V.x - from.x, V.z - from.z);
  tourHold(); NAV.trip = null; NAV.free = null; NAV.cam = null; NAV.spaceMix = 0;
  NAV.visit = { from, to: V, t: 0, T: clampv(3 + far / 180, 4, 14), ly: 0, lp: 0, look: [S.x, S.y0 + S.h * 0.45, S.z], subject: V };
  NAV.mode = "visit";
  PICK.subject = V;
  if (!quiet) showHint(S.name + (S.blurb ? ". " + S.blurb : ""), 7000);
  if (typeof syncGoLabel === "function") syncGoLabel();
}
// the offer: a small card by the finger with the name, "Fly there" and a close button
function pickOffer(S, px, py) {
  if (!document.body || !document.body.appendChild || !document.createElement("div").querySelector) return;
  let c = PICK.card;
  if (!c) {
    c = document.createElement("div"); c.className = "pickCard"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Picked");
    c.innerHTML = '<span class="pn"></span><span class="pb"><button type="button" class="pwk">Walk there</button><button type="button" class="pgo">Fly there</button><button type="button" class="px" aria-label="Close">\u00d7</button></span>';
    document.body.appendChild(c); PICK.card = c;
    c.querySelector(".pgo").addEventListener("click", (e) => { e.stopPropagation(); if (PICK.offer) pickLaunch(PICK.offer); });
    c.querySelector(".pwk").addEventListener("click", (e) => {
      e.stopPropagation();
      const S = PICK.offer, V = NAV.visit;
      pickOfferClose();
      if (S && V && NAV.mode === "visit" && !visitWalkTo(V, S.x, S.z)) showHint("You are there.", 1500);
    });
    c.querySelector(".px").addEventListener("click", (e) => { e.stopPropagation(); pickOfferClose(); });
  }
  PICK.offer = S;
  c.querySelector(".pn").textContent = S.name;
  c.querySelector(".pwk").hidden = !(S.walk || S.walkOnly);
  c.querySelector(".pgo").hidden = !!S.walkOnly;
  c.hidden = false;
  const w = Math.min(300, innerWidth - 32);
  c.style.left = clampv(px - w / 2, 16, innerWidth - 16 - w) + "px";
  c.style.top = clampv(py - 120, 16, innerHeight - 140) + "px";
  c.style.width = w + "px";
  c.querySelector(".pgo").focus({ preventScroll: true });
}
function pickOfferClose() { PICK.offer = null; if (PICK.card) PICK.card.hidden = true; }
// while flying there: the city's clock runs up to eight times as fast, easing in and out
function pickWarp() {
  const V = NAV.visit;
  if (NAV.mode !== "visit" || !V || !V.look || V.t >= V.T) { PICK.warp += (1 - PICK.warp) * 0.1; return PICK.warp; }
  const e = V.t / V.T;
  PICK.warp = 1 + 7 * Math.sin(Math.PI * Math.min(1, e * 1.15));
  return PICK.warp;
}
function pickInit(canvas) {
  const cancel = () => { clearTimeout(PICK.timer); PICK.timer = 0; };
  canvas.addEventListener("pointerdown", (e) => {
    cancel();
    pickOfferClose();
    PICK.x = e.clientX; PICK.y = e.clientY;
    PICK.timer = setTimeout(() => {
      PICK.timer = 0;
      if (touches.size > 1) return;
      pointer.down = false;
      // a long press interrupts a guided tour (a brief touch or a drag only turns the view)
      if (typeof GUIDE !== "undefined" && GUIDE.on) guidePause();
      if (navigator.vibrate) navigator.vibrate(12);
      pickGo(PICK.x, PICK.y, false);
    }, 650);
  });
  canvas.addEventListener("pointermove", (e) => { if (PICK.timer && Math.hypot(e.clientX - PICK.x, e.clientY - PICK.y) > 10) cancel(); });
  canvas.addEventListener("pointerup", cancel);
  canvas.addEventListener("pointercancel", cancel);
}

// ---------- the city's own pause, and the selection as the shader draws it ----------
// Owner, September 2026: an in-game pause at the top of the main menu, "different to foafos pause which stops
// music/audio and everything": the world stops (wclock, main.js), and while it is stopped the picker shows more.
// The selected building or person is drawn by the shader (scene.wgsl, `selIs`, `selGlow`, `selHalo`): "strong, thick glowing edge +
// shimmer and jelly", and a person or exo "throbs bigger". Its neighbours get rings to tap (pickNearFrame), and the
// street grid glows green.
function cityPause(on) {
  CITYP.on = on; CITYP.t0 = clock;
  if (on) showHint("The city is paused. Tap a building or a person to select it; the rings mark what is next to it.", 5000);
  pickNearSet();
}
// the selection for the GPU: EVN[216..223] (ev.sel, ev.sel2 in scene.wgsl)
//   sel: cell x, cell z, kind (0 none, 1 building, 2 person), person key; sel2: building top, real time, paused,
//   flags (1: the map overlay)
function pickSelGPU() {
  const S = PICK.sel;
  let k = 0, cx = 0, cz = 0, key = 0, top = 0;
  // cells as the view has them (not wrapped): the shader hashes people by the same unwrapped cell
  if (S && S.person) { k = 2; cx = S.person.cx; cz = S.person.cz; key = S.person.key; }
  else if (S && S.building) { k = 1; cx = S.building[0]; cz = S.building[1]; top = S.h || 0; }
  // sel2.w: flags for the shader, 1 the map overlay (map.js)
  EVN.set([cx, cz, k, key, top, clock, CITYP.on ? 1 : 0, MAPO.on ? 1 : 0], 216);
  // the neighbours' boxes (ev.nb, scene.wgsl nbHalo): centre x, centre z, half width, top; the first eight rings
  EVN.fill(0, 224, 256);
  const L = PICK.near || [];
  for (let i = 0; i < Math.min(8, L.length); i++) {
    const T = L[i].T;
    if (T.person) { const w = walkerAt(T.person.cx, T.person.cz, T.person.ln, T.person.ki, wclock, T.person.dens) || T.person; EVN.set([w.x, w.z, 0.95, 2.6], 224 + i * 4); }
    else if (T.building) EVN.set([(T.building[0] + 0.5) * C, (T.building[1] + 0.5) * C, 9.7, (T.h || 0) + 3], 224 + i * 4);
  }
  return k;
}
// the things next to the selection, while the city is paused: the buildings in the eight cells round it and the
// people within 12 m, each with a ring to tap; a tap makes it the selection, and then its neighbours get rings
function pickNearSet() {
  const L = PICK.near || (PICK.near = []);
  for (const e of L) e.el.remove();
  L.length = 0;
  const S = PICK.sel;
  if (!CITYP.on || !S || !document.body || !document.createElement) return;
  const cand = [];
  const cx0 = Math.floor(S.x / C), cz0 = Math.floor(S.z / C);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const T = pickBuilding(cx0 + dx, cz0 + dz);
    if (!T) continue;
    if (S.building && S.building[0] === T.building[0] && S.building[1] === T.building[1]) continue;
    cand.push(T);
  }
  for (const w of walkersNear(S.x, S.z, 12, wclock)) {
    if (S.person && S.person.id === w.id) continue;
    cand.push({ name: PERSON_KINDS[w.kind] || "Someone", x: w.x, z: w.z, y0: 0, r: 4, h: 2.2, person: w, blurb: "One of the people on the street, on their way somewhere." });
  }
  for (const T of cand.slice(0, 14)) {
    const el = document.createElement("button");
    el.className = "pickNear"; el.type = "button"; el.hidden = true;
    el.setAttribute("aria-label", "Select: " + T.name);
    el.addEventListener("click", (ev) => { ev.stopPropagation(); pickSelect(T); });
    document.body.appendChild(el);
    L.push({ T, el });
  }
}
// make T the selection, as a tap on it would
// the building standing in cell (cx, cz), as a pick, or null (the ruins of the old town count: they stand tall)
function pickBuilding(cx, cz) {
  const cell = cellAt(cx, cz);
  if (cell.wild || !(cell.h > 6) || ![1, 2, 3, 4, 8, 13].includes(cell.typ)) return null;
  const what = cell.typ === 4 ? "A ruin" : cell.h > 90 ? "A tower" : cell.h > 40 ? "A block" : "A building";
  return { name: what + " on " + streetName(cx * 131 + cz * 7) + ", " + ZONE_NAMES[cell.zone], x: (cx + 0.5) * C + cell.offx, z: (cz + 0.5) * C + cell.offz,
    y0: 0, r: Math.max(cell.wx, cell.wz) * 1.2, h: cell.top || cell.h, blurb: "", building: [cx, cz] };
}
function pickSelect(T) {
  const S = { ...T };
  if (hostOn()) hostSelect(S); else pickMarkSet(S);
}
function pickNearFrame() {
  const L = PICK.near;
  if (!L || !L.length) return;
  const c = CAMNOW, H = innerHeight, W = innerWidth;
  for (const { T, el } of L) {
    const v = [T.x - c.p[0], (T.y0 || 0) + (T.person ? 1.1 : Math.min(T.h || 0, 60) * 0.5) - c.p[1], T.z - c.p[2]];
    const zf = dot3(v, c.f);
    if (zf <= 0.5) { el.hidden = true; continue; }
    const ux = dot3(v, c.r) / zf / 0.72, uy = dot3(v, c.up) / zf / 0.72;
    const x = (ux * H + W) / 2, y = (H - uy * H) / 2;
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) { el.hidden = true; continue; }
    el.hidden = false;
    el.style.left = x + "px"; el.style.top = y + "px";
    const px = Math.max(30, Math.min(110, (T.r || 10) / zf / 0.72 * H * 0.7));
    el.style.width = el.style.height = px + "px";
  }
}

// ---------- a light camera assist in free flight ----------
// While you fly over the city (NAV.mode "surface") a quiet cinematographer looks ahead for something worth framing (a
// landmark, a megatower, a Life tower), and turns the VIEW a little so it sits on a third of the frame, with its
// upper part in shot, the horizon settling level and the lens on it. It never steers the drone and never locks on:
// at most 0.15 rad of yaw and 0.12 of pitch, eased over seconds, and a third of that while you are steering. Menu >
// View > "Camera assist" switches it off. Why and how it was tuned: the drift-city skill, "Camera assist".
const ASSIST = { on: taleFetch("drift.assist") !== false, subj: null, score: 0, t: 0, ay: 0, ap: 0, level: 0, cands: null, focus: 0 };
// things worth framing, found once: the placed landmarks, the megatowers, the tallest Life tower
function assistCandidates() {
  if (ASSIST.cands) return ASSIST.cands;
  const c = pickLandmarks().map((L) => ({ name: L.name, x: L.x, z: L.z, y0: 0, h: L.h, r: L.r }));
  for (let bz = -12; bz <= 12; bz++) for (let bx = -12; bx <= 12; bx++) {
    if (!giantHas(bx, bz)) continue;
    const x = (bx + 0.5) * BIG, z = (bz + 0.5) * BIG;
    if (c.some((o) => Math.hypot(o.x - x, o.z - z) < 60)) continue;
    c.push({ name: "megatower", x, z, y0: 0, h: giantH(bx, bz), r: 40 });
  }
  if (typeof guideLifeTower === "function") { const L = guideLifeTower(); if (L) c.push({ ...L }); }
  for (const o of c) o.y0 = Math.max(terrSurfAt(o.x, o.z), 0);
  return (ASSIST.cands = c);
}
// the best subject ahead: big in the view, near the heading, in clear sight
function assistPick() {
  const hx = Math.cos(st.yaw), hz = Math.sin(st.yaw);
  let best = null, bs = 0;
  for (const o of assistCandidates()) {
    const dx = o.x - st.x, dz = o.z - st.z, d = Math.hypot(dx, dz);
    if (d < 70 || d > 1600) continue;
    const ahead = (dx * hx + dz * hz) / d;
    if (ahead < 0.8) continue;
    const size = Math.max(o.h, o.r * 2) / d;
    let s = size * (ahead - 0.8) * 5;
    if (o === ASSIST.subj) s *= 1.6;
    if (s > bs) { bs = s; best = o; }
  }
  if (best && typeof pickClear === "function") {
    const aim = [best.x, best.y0 + best.h * 0.55, best.z];
    if (!pickClear([st.x, st.y, st.z], aim, Math.max(best.r, 20))) { best = null; bs = 0; }
  }
  ASSIST.subj = bs > 0.02 ? best : null; ASSIST.score = bs;
}
// each frame: ease the view offsets toward the composition, or back to zero
function assistStep(dt, steering) {
  const flying = ASSIST.on && NAV.mode === "surface" && NAV.spaceMix < 0.01;
  ASSIST.t -= dt;
  if (flying && ASSIST.t <= 0) { ASSIST.t = 0.5; assistPick(); }
  let ty = 0, tp = 0, lv = 0, fd = 0;
  const S = flying ? ASSIST.subj : null;
  if (S) {
    const w = steering ? 0.35 : 1;
    const dx = S.x - st.x, dz = S.z - st.z, d = Math.hypot(dx, dz);
    let rel = Math.atan2(dz, dx) - st.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    // on the third of the frame on the side it is already on
    const third = Math.atan(0.72 * (innerWidth / innerHeight) / 3);
    ty = clampv((rel - Math.sign(rel || 1) * third) * 0.35, -0.15, 0.15) * w;
    const aimY = S.y0 + S.h * 0.55;
    tp = clampv((Math.atan2(aimY - st.y, d) - st.pitch) * 0.3, -0.12, 0.12) * w;
    lv = 0.6 * w;
    if (Math.abs(rel - ty) < 0.3) fd = Math.hypot(d, aimY - st.y);
  }
  const k = Math.min(1, dt * (flying ? 0.7 : 3));
  ASSIST.ay += (ty - ASSIST.ay) * k; ASSIST.ap += (tp - ASSIST.ap) * k; ASSIST.level += (lv - ASSIST.level) * Math.min(1, dt);
  ASSIST.focus = fd;
}

// ---------- the ship's computer: guided flights with narration ----------
// Menu > Guided flight (seven stops) or Full tour (fifteen, into four of the bars). The computer flies you over the
// city and says what you are looking at: recorded lines (audio/computer/NN.mp3; how they were made and how to add
// one: audio/computer/README.md) with the same words as a caption, so it works with the sound off.
// A drag, a tap, the sticks or the look keys turn the view without stopping the tour. A long press or opening the menu
// pauses it: you can look, walk, fly anywhere, and "Carry on" (at the top of the menu) flies you back into the tour
// where you left it. The tour's controls and "Explore from here" live at the top of the menu, not on the screen. Narration runs independently of rendering.
const GUIDE_LINES = [
  "Guided flight. I will take you over the city and tell you what you are looking at. Touch the screen to stop and look around; the tour waits for you.",
  "Below us is Lumen, the financial core. The tower with the ring is the tallest building in the city, about two hundred and sixty metres. Most of the city's money is managed here.",
  "The old town. The building with the glass dome is the Assembly Hall, where the city meets and votes. The long pools in front of it line the civic avenue.",
  "The Hive. Capsule homes, two hundred and forty metres tall, on the edge of the dorms. Most people in there seldom go out. They live, work and play under headsets. The boards on its walls sell tokes, the Hive's game credits.",
  "The pod fab, where the Hive's capsules are made. It runs on power beamed down from a station in orbit. The white line through the clouds is that beam. It runs day and night.",
  "Chinatown. Low buildings, tight streets, market stalls, and a lot of steam. The pagoda's lamps burn real flames, fed from an oxygen store that nobody has ever quite licensed.",
  "The Warmhouse. A bubble of warm Earth air, three hundred and forty metres across, held down by four cables. It floats because warm air is lighter than Titan's cold, dense air. Inside, people can take their helmets off.",
  "The spaceport, at the end of the harbour arm on Kraken Mare. Ships leave from here for Earth, and the Org pays the fare for anyone who goes. Few ships come the other way.",
  "About the airships. Every one of them is called Hindenburg. The first settlers thought that was funny: there is no oxygen in the air here, so nothing burns. The newest is number sixteen thirty-two.",
  "That is the end of the tour. You have control. To fly or walk to anything, press and hold on it.",
  "The full tour: the city from the air, and four of its bars from the inside. About eight minutes. Touch the screen to stop and look around; the tour waits for you.",
  "The signal tower. Its red lights, and the lights on the tallest masts, blink Morse code together. Tonight they send the Asters' words: ad astra per aspera.",
  "A round tower running Conway's Game of Life in its windows. Each window is a cell, coloured by how many neighbours it has, and a new generation comes four times a second. Watch the top of the tower: a glider gun there fires gliders down it.",
  "Ferry Street, in the neon quarter, at street level. Most of the city's bars are within a few streets of here.",
  "The Cold Tap: nine stools, a heater, a jukebox, and a price list older than the dome. One of the few places left where people talk face to face.",
  "The Low Orbit, by the spaceport. Ship crews drink here between shifts, and the Asters sit along the window to watch the launches.",
  "The Lantern Cellar, forty steps under Chinatown. The late jam here does not stop; players come and go, and the tune goes on.",
  "The jazz club at the centre of the Warmhouse. The air in here is Earth air, so people take their helmets off and hear the band with their own ears.",
  "One board in five on the Hive shows the Asters' poster, in katakana. The Asters will not say what it means.",
  "Standing stones on a rise outside the city. They are older than the city, and nobody agrees who put them there.",
];
// seconds, measured with ffprobe: the caption's time when the sound is off or blocked
const GUIDE_DUR = [10.0, 13.3, 10.2, 17.2, 13.6, 14.1, 19.2, 11.8, 13.7, 8.1, 12.2, 13.8, 17.3, 7.2, 11.6, 9.8, 10.4, 9.4, 7.6, 7.4];
const GUIDE_AUDIO = new URL("titan/audio/computer/", document.baseURI).href;
// the signal tower: the lattice tower in front of its place's view
function guideSignalTower() {
  const p = placeById("tower_0");
  if (!p) return null;
  const d = C * 0.5 + 3.6;
  return { name: "The signal tower", x: p.x + Math.cos(p.yaw) * d, z: p.z + Math.sin(p.yaw) * d, y0: 0, r: 30, h: 70 };
}
// a Life tower: the tallest organic round tower near the centre that runs the board (scene.wgsl, material 15:
// hsh(cseed, 5, 781) < 0.5 with cseed from the wrapped cell)
function guideLifeTower() {
  let best = null;
  for (let cz = -30; cz <= 30; cz++) for (let cx = -30; cx <= 30; cx++) {
    const o = cellAt(cx, cz);
    if (o.wild || o.typ !== 8 || hsh(wrapS(cx) * 7919 + wrapS(cz) * 104729, 5, 781) >= 0.5) continue;
    if (!best || o.h > best.h) best = { name: "A Life tower", x: (cx + 0.5) * C, z: (cz + 0.5) * C, y0: 0, r: 14, h: o.h };
  }
  return best;
}
// each stop: a landmark to frame (pickLandmarks name, or a function), or a place to go to (`go`, the rooms among
// them); the place to hop to without the GPU city; its lines; `stay`, seconds to linger after the words
const GUIDE_TOURS = {
  short: { intro: 0, end: 9, stops: [
    { mark: "The ringed spire", place: "giant_0", lines: [1] },
    { mark: "The Assembly Hall", place: "hall_steps", lines: [2] },
    { mark: "The Hive", place: "hive", lines: [3] },
    { mark: "The pod fab and its power beam", place: "fab", lines: [4] },
    { mark: "The pagoda of the Flame", place: "pagoda_3", lines: [5] },
    { mark: () => ({ name: "The Warmhouse", x: bubbleAt(clock)[0], z: bubbleAt(clock)[2], y0: bubbleAt(clock)[1] - BUB_R, r: BUB_R, h: BUB_R * 2 }), place: "warmhouse_below", lines: [6] },
    { mark: () => ({ name: "The spaceport", x: CITY_ARM[0] * 0.9, z: CITY_ARM[1] * 0.9, y0: 0, r: 180, h: 60 }), place: "spaceport_apron", lines: [7, 8] },
  ] },
  full: { intro: 10, end: 9, stops: [
    { mark: "The ringed spire", place: "giant_0", lines: [1] },
    { go: "tower_0", place: "tower_0", lines: [11] },
    { mark: guideLifeTower, place: "roof_0", lines: [12], stay: 5 },
    { mark: "The Assembly Hall", place: "hall_steps", lines: [2] },
    { go: "street_1", place: "street_1", lines: [13] },
    { go: "cold_tap", place: "cold_tap", lines: [14], stay: 5 },
    { mark: "The pagoda of the Flame", place: "pagoda_3", lines: [5] },
    { go: "lantern_cellar", place: "lantern_cellar", lines: [16], stay: 7 },
    { mark: "The Hive", place: "hive", lines: [3, 18] },
    { mark: "The pod fab and its power beam", place: "fab", lines: [4] },
    { go: "low_orbit_bar", place: "low_orbit_bar", lines: [15], stay: 5 },
    { mark: () => ({ name: "The spaceport", x: CITY_ARM[0] * 0.9, z: CITY_ARM[1] * 0.9, y0: 0, r: 180, h: 60 }), place: "spaceport_apron", lines: [7, 8] },
    { mark: "The stones", place: "stones", lines: [19] },
    { mark: () => ({ name: "The Warmhouse", x: bubbleAt(clock)[0], z: bubbleAt(clock)[2], y0: bubbleAt(clock)[1] - BUB_R, r: BUB_R, h: BUB_R * 2 }), place: "warmhouse_below", lines: [6] },
    { go: "warmhouse_club", place: "warmhouse_club", lines: [17], stay: 7 },
  ] },
};
const GUIDE = { on: false, paused: false, tour: null, stop: -1, phase: "", queue: [], until: 0, timer: 0, audio: null, cap: null };

function guideCaption(text) {
  if (!document.body || !document.body.appendChild || !document.createElement("div").querySelector) return;
  let c = GUIDE.cap;
  if (!c) {
    c = document.createElement("div"); c.className = "guideCap"; c.setAttribute("role", "status"); c.setAttribute("aria-live", "polite");
    c.innerHTML = '<span class="guideText"></span>';
    document.body.appendChild(c); GUIDE.cap = c;
  }
  c.hidden = !text;
  c.querySelector(".guideText").textContent = text || "";
}
// the stop the tour is at, for the menu
function guideWhere() {
  if (!GUIDE.on || !GUIDE.tour) return "";
  const n = GUIDE.tour.stops.length, i = Math.max(0, Math.min(GUIDE.stop, n - 1));
  return GUIDE.stop < 0 ? "starting" : (i + 1) + " of " + n;
}
// say one line: the recording if sound is on, the caption always; resolves the time it takes
function guideSay(n) {
  guideCaption(GUIDE_LINES[n]);
  const T = GUIDE_DUR[n] + 0.6;
  if (typeof AU !== "undefined" && AU.on && typeof Audio !== "undefined") {
    const a = GUIDE.audio || (GUIDE.audio = new Audio());
    a.src = GUIDE_AUDIO + String(n).padStart(2, "0") + ".mp3";
    a.volume = 0.9 * hostGain();
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  }
  return T;
}
function guideTick() {
  if (!GUIDE.on || GUIDE.paused) return;
  const now = performance.now() / 1000;
  if (GUIDE.phase === "talk") {
    if (now < GUIDE.until) return;
    if (GUIDE.queue.length) { GUIDE.until = now + guideSay(GUIDE.queue.shift()); return; }
    const s = GUIDE.tour.stops[GUIDE.stop];
    GUIDE.phase = "dwell"; GUIDE.until = now + (s && s.stay ? s.stay : 1.5); return;
  }
  if (GUIDE.phase === "dwell" || GUIDE.phase === "intro") {
    if (now < GUIDE.until) return;
    guideNext(); return;
  }
  if (GUIDE.phase === "fly") {
    // start talking as the view comes in to land, so the words meet the picture (in a room: once inside)
    const V = NAV.visit, s = GUIDE.tour.stops[GUIDE.stop];
    const k = V && V.T ? V.t / V.T : 1;
    if (k < (s && s.go && placeById(s.go) && placeById(s.go).room ? 0.97 : 0.62) && now < GUIDE.until) return;
    GUIDE.phase = "talk"; GUIDE.until = now; return;
  }
  if (GUIDE.phase === "end" && now >= GUIDE.until) guideStop(false);
}
// fly to a place the way a story does (a room shows once you arrive)
function guideGo(id) {
  const p = placeById(id);
  if (!p) return false;
  const from = { x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch };
  const d = Math.hypot(p.x - from.x, p.z - from.z);
  tourHold(); NAV.trip = null; NAV.free = null; NAV.cam = null; NAV.spaceMix = 0;
  NAV.visit = { from, to: p, t: 0, T: clampv(2 + d / 380, 2.5, 12), ly: 0, lp: 0 };
  NAV.mode = "visit";
  return true;
}
function guideNext() {
  const tour = GUIDE.tour;
  GUIDE.stop++;
  if (GUIDE.stop >= tour.stops.length) {
    GUIDE.phase = "end"; GUIDE.until = performance.now() / 1000 + guideSay(tour.end);
    if (!roomNow()) flyOn();
    return;
  }
  const s = tour.stops[GUIDE.stop];
  GUIDE.queue = s.lines.slice();
  guideCaption("");
  const now = performance.now() / 1000;
  if (s.go && guideGo(s.go)) { GUIDE.phase = "fly"; GUIDE.until = now + 16; return; }
  const L = !s.mark ? null : typeof s.mark === "function" ? s.mark() : pickLandmarks().find((m) => m.name === s.mark);
  if (L) {
    pickLaunch({ ...L, y0: L.y0 !== undefined ? L.y0 : Math.max(terrSurfAt(L.x, L.z), 0) }, true);
    GUIDE.phase = "fly"; GUIDE.until = now + 16;
  } else {
    hopPlace(s.place, true);
    GUIDE.phase = "talk"; GUIDE.until = now + 1.2;
  }
}
function guidePrepare() {
  if (TALE.on) taleClose();
  if (typeof mapClose === "function") mapClose();
  tourHold();
  if (NAV.site.id !== "home" || !["surface", "visit"].includes(NAV.mode)) hop(HOME_DEST);
}
function guideStart(which) {
  if (GUIDE.on) guideStop(false);
  guidePrepare();
  GUIDE.tour = GUIDE_TOURS[which] || GUIDE_TOURS.short;
  GUIDE.on = true; GUIDE.paused = false; GUIDE.stop = -1; GUIDE.queue = [];
  GUIDE.phase = "intro"; GUIDE.until = performance.now() / 1000 + guideSay(GUIDE.tour.intro) - 2.5;
  clearInterval(GUIDE.timer);
  GUIDE.timer = setInterval(guideTick, 200);
}
// A long press or the menu interrupts: stop talking, leave the view where it is, and wait. (Brief touches, drags,
// the sticks and the look keys only turn the view; the tour carries on.) byMenu: closing the menu carries on.
function guidePause(byMenu) {
  if (!GUIDE.on || GUIDE.paused) return;
  GUIDE.paused = true; GUIDE.menuPaused = !!byMenu;
  GUIDE.pausedIn = GUIDE.phase;
  if (GUIDE.audio) GUIDE.audio.pause();
  guideCaption("");
  if (!byMenu) showHint("Tour paused. Carry on from the menu.", 3500);
}
// back into the tour: the stop you were at, from the start of its words (or the next one if they were done)
function guideResume() {
  if (!GUIDE.on || !GUIDE.paused) return;
  guidePrepare();
  GUIDE.paused = false; GUIDE.menuPaused = false;
  const ph = GUIDE.pausedIn;
  if (ph === "fly" || ph === "talk") GUIDE.stop--;
  if (ph === "end") { guideStop(false); return; }
  if (ph === "intro") { GUIDE.stop = -1; }
  guideNext();
}
// taken: the reader ended it (the button, the menu): stop at once, leave the view where it is
function guideStop(taken) {
  if (!GUIDE.on) return;
  GUIDE.on = false; GUIDE.paused = false; GUIDE.menuPaused = false; clearInterval(GUIDE.timer);
  if (GUIDE.audio) GUIDE.audio.pause();
  guideCaption("");
  if (taken) { if (NAV.mode === "visit" && !roomNow()) flyOn(); showHint("You have control.", 2500); }
}
// A hidden tab (another tab in front, the phone locked, the app in the background) draws nothing already: the
// browser stops the frame loop. The sound does not stop by itself, so suspend it, and hold a running tour (quietly,
// as the menu does); both come back when the tab is seen again. Only what this handler stopped is restarted.
const HIDDEN = { audio: false, tour: false };
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("visibilitychange", () => {
    const au = typeof AU !== "undefined" ? AU : null;
    if (document.hidden) {
      if (au && au.ctx && au.ctx.state === "running") { au.ctx.suspend(); HIDDEN.audio = true; }
      if (GUIDE.on && !GUIDE.paused) { guidePause(true); HIDDEN.tour = true; }
      const s = TALE.speech;
      if (s && s.busy && !s.el.paused) { HIDDEN.speech = s.current; s.el.pause(); }
    } else {
      if (HIDDEN.audio && au && au.ctx && au.on) au.ctx.resume();
      if (HIDDEN.tour && GUIDE.on && GUIDE.paused) guideResume();
      const s = TALE.speech;
      if (HIDDEN.speech && HIDDEN.speech === s?.current && s.busy && !hostPaused()) {
        const current = s.current;
        s.el.play().catch(() => { if (s.current === current) taleSpeechNext(); });
      }
      HIDDEN.speech = null;
      HIDDEN.audio = false; HIDDEN.tour = false;
    }
  });
}

// ---------- Conway's Life in the windows of the towers ----------
// Two boards, stepped here a few times a second and sent to the GPU packed 16 cells to a float (floats hold whole
// numbers exactly up to 2^24) after the event block:
// - LIFE, 64 columns (they wrap) by 40 rows from the top down (the top and the bottom are dead edges): the stepped
//   towers' flat faces and the rounded modern towers (`lifeCol` in scene.wgsl). Reseeded every couple of minutes, or
//   when the board dies or stops changing.
// - LIFER, 32 columns by 80 rows: the organic round towers (`lifeColR`). 32 columns go once round the tower, so the
//   board wraps as a cylinder does, with no seam. It always runs one glider gun at the top, turned on its side, and its
//   gliders go down and round the tower. The bottom two rows are a sink (cleared each step), so the gliders leave
//   there and nothing builds up to reach the gun. Two guns on one board destroy each other's streams (simulated).
const LIFE_W = 64, LIFE_H = 40, LIFER_W = 32, LIFER_H = 80;
const LIFE = { a: new Uint8Array(LIFE_W * LIFE_H), b: new Uint8Array(LIFE_W * LIFE_H), gpu: new Float32Array(856), t: 0, gen: 0, seedAt: -1e9, hist: [], pat: "" };
const LIFER = { a: new Uint8Array(LIFER_W * LIFER_H), b: new Uint8Array(LIFER_W * LIFER_H), gen: 0, seedAt: -1e9, pat: "" };
// patterns as rows of text, "#" alive; [name, rows, weight]
const LIFE_PATTERNS = [
  ["Gosper glider gun", [
    "........................#...........",
    "......................#.#...........",
    "............##......##............##",
    "...........#...#....##............##",
    "##........#.....#...##..............",
    "##........#...#.##....#.#...........",
    "..........#.....#.......#...........",
    "...........#...#....................",
    "............##......................"], 10],
  // Michael Simkin's gun (2015): one glider every 120 generations, from two blocks, a pair of eaters and a small
  // reaction between them
  ["Simkin glider gun", [
    "##.....##........................",
    "##.....##........................",
    ".................................",
    "....##...........................",
    "....##...........................",
    ".................................",
    ".................................",
    ".................................",
    ".................................",
    "......................##.##......",
    ".....................#.....#.....",
    ".....................#......#..##",
    ".....................###...#...##",
    "..........................#......",
    ".................................",
    ".................................",
    ".................................",
    "....................##...........",
    "....................#............",
    ".....................###.........",
    ".......................#........."], 5],
  ["pulsar", [
    "..###...###..",
    ".............",
    "#....#.#....#",
    "#....#.#....#",
    "#....#.#....#",
    "..###...###..",
    ".............",
    "..###...###..",
    "#....#.#....#",
    "#....#.#....#",
    "#....#.#....#",
    ".............",
    "..###...###.."], 1],
  ["pentadecathlon", [
    "..#....#..",
    "##.####.##",
    "..#....#.."], 1],
  ["acorn", [
    ".#.....",
    "...#...",
    "##..###"], 1],
  ["R-pentomino", [
    ".##",
    "##.",
    ".#."], 1],
  ["lightweight spaceship", [
    "#..#.",
    "....#",
    "#...#",
    ".####"], 1],
  ["glider", [
    ".#.",
    "..#",
    "###"], 1],
];
function lifeStamp(rows, x0, y0, flip) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "#") {
    const x = ((flip ? row.length - 1 - i : i) + x0 + LIFE_W * 4) % LIFE_W, y = y0 + j;
    if (y >= 0 && y < LIFE_H) LIFE.a[y * LIFE_W + x] = 1;
  } });
}
function lifeSeed() {
  LIFE.a.fill(0); LIFE.gen = 0; LIFE.hist = [];
  const pick = () => { let w = 0; for (const p of LIFE_PATTERNS) w += p[2]; let r = Math.random() * w; for (const p of LIFE_PATTERNS) { r -= p[2]; if (r < 0) return p; } return LIFE_PATTERNS[0]; };
  const main = pick();
  LIFE.pat = main[0];
  if (main[0].endsWith("glider gun")) {
    // the gun at the top, firing down the tower; a pulsar lower down for the gliders to hit, sometimes
    lifeStamp(main[1], Math.floor(Math.random() * LIFE_W), 1, Math.random() < 0.5);
    if (Math.random() < 0.5) lifeStamp(LIFE_PATTERNS[2][1], Math.floor(Math.random() * LIFE_W), 24);
  } else if (main[0] === "glider" || main[0] === "lightweight spaceship") {
    // a fleet
    for (let k = 0; k < 8; k++) lifeStamp(main[1], Math.floor(k * LIFE_W / 8 + Math.random() * 4), 1 + Math.floor(Math.random() * 12), Math.random() < 0.5);
  } else {
    // a few of the still-life makers and oscillators round the tower
    for (let k = 0; k < 3; k++) { const p = k === 0 ? main : pick(); if (p[0].endsWith("glider gun")) continue; lifeStamp(p[1], Math.floor(k * LIFE_W / 3 + Math.random() * 8), 1 + Math.floor(Math.random() * 8)); }
  }
  // most towers are short and show only the top rows, from one side: put small things all round the top
  for (let k = 0; k < 6; k++) {
    const small = [LIFE_PATTERNS[3], LIFE_PATTERNS[7], LIFE_PATTERNS[5], ["blinker", ["###"]]][Math.floor(Math.random() * 4)];
    lifeStamp(small[1], Math.floor(k * LIFE_W / 6 + Math.random() * 5), Math.floor(Math.random() * 5), Math.random() < 0.5);
  }
  // random soup in patches over the board: what Life looks like to most people, growth, collapse, blinkers and
  // blocks left behind, and a glider now and then. Without it most of a face in view was empty (owner, September
  // 2026: "not obviously life"). Below a gun's rows only, and fewer, so the gun's gliders have something to hit
  const gun = main[0].endsWith("glider gun");
  for (let k = 0; k < (gun ? 4 : 7); k++) {
    const x0 = Math.floor(k * LIFE_W / (gun ? 4 : 7) + Math.random() * 4), y0 = (gun ? 16 : 2) + Math.floor(Math.random() * (LIFE_H - (gun ? 24 : 12)));
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (Math.random() < 0.38) LIFE.a[(y0 + j) * LIFE_W + (x0 + i) % LIFE_W] = 1;
  }
  LIFE.seedAt = LIFE.t;
}
// the round towers' board: one gun, turned on its side (rows become columns), in one of the two turns of it that fire
// down the board (simulated: the others fire up into the dead top edge and wreck themselves)
function lifeSeedR() {
  const B = LIFER; B.a.fill(0); B.gen = 0;
  const simkin = Math.random() < 0.3, rows = LIFE_PATTERNS[simkin ? 1 : 0][1], mirror = Math.random() < 0.5;
  // every round tower shows this board unturned, so column c faces the same way on all of them; the gun is centred
  // on column 26, the side that faces Conway Corner (its camera looks along yaw 1.94; tales.js)
  const x0 = 26 - Math.floor(rows.length / 2) + LIFER_W;
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "#") {
    const x = mirror ? rows.length - 1 - j : j, y = simkin ? row.length - 1 - i : i;
    B.a[(y + 1) * LIFER_W + (x + x0) % LIFER_W] = 1;
  } });
  B.pat = simkin ? "Simkin glider gun" : "Gosper glider gun";
  B.seedAt = LIFE.t;
}
function lifeStepR() {
  const W = LIFER_W, H = LIFER_H, a = LIFER.a, b = LIFER.b;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y >= H - 2) { b[y * W + x] = 0; continue; }
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy;
      if (yy < 0) continue;
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * W + (x + dx + W) % W];
    }
    b[y * W + x] = n === 3 || (n === 2 && a[y * W + x]) ? 1 : 0;
  }
  LIFER.a = b; LIFER.b = a; LIFER.gen++;
}
function lifeStep() {
  const a = LIFE.a, b = LIFE.b;
  let pop = 0;
  for (let y = 0; y < LIFE_H; y++) for (let x = 0; x < LIFE_W; x++) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= LIFE_H) continue;
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * LIFE_W + (x + dx + LIFE_W) % LIFE_W];
    }
    const v = n === 3 || (n === 2 && a[y * LIFE_W + x]) ? 1 : 0;
    b[y * LIFE_W + x] = v; pop += v;
  }
  LIFE.a = b; LIFE.b = a; LIFE.gen++;
  // a cheap signature to notice a board that has stopped changing (still lifes and period-2 blinkers)
  let h = 0; for (let i = 0; i < b.length; i++) if (b[i]) h = (h * 31 + i) | 0;
  LIFE.hist.push(h); if (LIFE.hist.length > 6) LIFE.hist.shift();
  const stale = LIFE.hist.length === 6 && (LIFE.hist[5] === LIFE.hist[3] && LIFE.hist[4] === LIFE.hist[2]);
  return { pop, stale };
}
// For the GPU, each cell's colour class, not its bare state: the shader then reads one value per pixel, where
// counting eight neighbours there cost a fifth of the scene's time once Life covered the stepped towers (Dawn,
// September 2026: 99.7 to 119.9 ms). Class: 0 dead, 1 dead with three neighbours (born next), 2 alive with one or
// none (dies of loneliness), 3 two, 4 three, 5 four or more (dies of crowding). Six 4-bit classes to a float
// (floats hold whole numbers exactly up to 2^24): the flat board from float 0, the round board from float 428.
const LIFE_RBASE = 428;
function lifeClassPack(a, W, H, g, base) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= H) continue;
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * W + (x + dx + W) % W];
    }
    const i = y * W + x;
    const k = a[i] ? (n <= 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : 5) : (n === 3 ? 1 : 0);
    if (k) g[base + Math.floor(i / 6)] += k * Math.pow(16, i % 6);
  }
}
function lifePack() {
  const g = LIFE.gpu; g.fill(0);
  lifeClassPack(LIFE.a, LIFE_W, LIFE_H, g, 0);
  lifeClassPack(LIFER.a, LIFER_W, LIFER_H, g, LIFE_RBASE);
  return g;
}
// advance the board by real time; returns the packed board for the GPU
function lifeUpdate(dt) {
  LIFE.t += dt;
  if (LIFE.seedAt < -1e8) lifeSeed();
  if (LIFER.seedAt < -1e8) lifeSeedR();
  LIFE.acc = (LIFE.acc || 0) + dt;
  if (LIFE.acc < 0.25) return null;
  LIFE.acc = 0;
  const r = lifeStep();
  lifeStepR();
  // a gun fires for ever; a new one (the other kind, or the other way round) every four minutes
  if (LIFE.t - LIFER.seedAt > 240) lifeSeedR();
  // the gun runs longer; everything else gets a couple of minutes, less if it dies or settles
  const limit = LIFE.pat.endsWith("glider gun") ? 240 : 120;
  if (r.pop < 4 || (r.stale && LIFE.gen > 40) || LIFE.t - LIFE.seedAt > limit) lifeSeed();
  return lifePack();
}

// ---------- Morse: one key for the whole city ----------
// The red lights on some masts and the faint tone on the radio layer key the same Morse, in step: the Asters'
// messages, in English and in the Asters' own words, round and round (a story can put its own message in MORSE.override).
// A dot is one unit (0.14 s, about 9 words a minute), a dash three; one unit between marks, three between letters,
// seven between words, and a pause between messages. EVN[209] carries the key to the shader (after computeEvents).
const MORSE_CODE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
  M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...",
  8: "---..", 9: "----.",
};
const MORSE = { unit: 0.14, messages: ["AD ASTRA PER ASPERA", "O TAWA MUN", "KON SELI"], override: null, plan: null, key: 0, text: "" };
// a message as on/off runs, in units: [[on, length], ...], ending in the pause before the next
function morsePlan(text) {
  const runs = [];
  for (const w of text.toUpperCase().split(/\s+/)) {
    for (const ch of w) {
      const code = MORSE_CODE[ch];
      if (!code) continue;
      for (const m of code) runs.push([1, m === "." ? 1 : 3], [0, 1]);
      runs[runs.length - 1][1] = 3;
    }
    if (runs.length) runs[runs.length - 1][1] = 7;
  }
  if (runs.length) runs[runs.length - 1][1] = 24;
  return runs;
}
// the key at world time t (seconds): 1 while a mark sounds
function morseKey(t) {
  const list = MORSE.override ? [MORSE.override] : MORSE.messages, src = MORSE.override || MORSE.messages.join("|");
  if (!MORSE.plan || MORSE.plan.src !== src) {
    MORSE.plan = list.map((m) => { const r = morsePlan(m); return { text: m, runs: r, len: r.reduce((a, x) => a + x[1], 0) }; });
    MORSE.plan.src = src;
    MORSE.plan.total = MORSE.plan.reduce((a, p) => a + p.len, 0);
  }
  let u = (t / MORSE.unit) % MORSE.plan.total;
  for (const p of MORSE.plan) {
    if (u >= p.len) { u -= p.len; continue; }
    MORSE.text = p.text;
    for (const [on, n] of p.runs) { if (u < n) return (MORSE.key = on); u -= n; }
  }
  return (MORSE.key = 0);
}

// ---------- in foafos: the city as a stage app ----------
// In a frame with the minigame SDK, this page is the foafos stage app "drift" (inklet/finkapp/foafos-apps.js), opened
// by a story's `# MINIGAME: drift [tale=<story>]` (the tale arrives as ?tale=, which tales.js already reads), or by
// `# WORLD: drift` as the world beside a story that the foafos runner plays (world=1; see the end of this file). It
// answers the shell: pause stops the frames (main.js and fallback.js check hostPaused), the Web Audio graph, a running
// tour, a recorded line and the comms feed (heads.js); resume restarts only what pause stopped; the master volume sets the level of all three
// sound paths (hostGain); the snapshot is the story saves, which a sandboxed frame cannot keep in localStorage
// (taleMem in tales.js); and at a story's end the panel offers "Back to the story" (hostComplete). The model is in
// the story-game-sync skill; the drift-city skill, "Drift City as a foafos app", has the lessons.
// State lives on a hoisted function, so the earlier modules can ask before this one has run.
function hostState() { return hostState.s || (hostState.s = { on: false, paused: false, level: 1, sdk: null, held: {} }); }
function hostOn() { return hostState().on; }
function hostPaused() { return hostState().paused; }
function hostGain() { return hostState().level; }
function hostComplete() { const H = hostState(); if (H.sdk) H.sdk.complete({ success: true }); }
function hostSetLevel(level) {
  const H = hostState();
  H.level = Math.max(0, Math.min(1, Number(level)));
  if (!(H.level >= 0)) H.level = 1;
  if (AU.ready && AU.on && AU.ctx) AU.master.gain.setTargetAtTime(0.5 * H.level, AU.ctx.currentTime, 0.1);
  if (GUIDE.audio) GUIDE.audio.volume = 0.9 * H.level;
  if (TALE.speech) TALE.speech.el.volume = H.level;
}
function hostPause() {
  const H = hostState();
  if (H.paused) return;
  H.paused = true;
  H.held = {};
  if (AU.ctx && AU.ctx.state === "running") { AU.ctx.suspend(); H.held.audio = true; }
  if (GUIDE.on && !GUIDE.paused) { guidePause(true); H.held.tour = true; }
  const sp = TALE.speech && TALE.speech.el;
  if (sp && !sp.paused) { sp.pause(); H.held.speech = true; }
  HEADS.paused = true;   // the comms feed poses 20,000 splats on the CPU 30 times a second
}
function hostResume() {
  const H = hostState();
  if (!H.paused) return;
  H.paused = false;
  if (H.held.audio && AU.ctx && AU.on) AU.ctx.resume();
  if (H.held.tour && GUIDE.on && GUIDE.paused) guideResume();
  if (H.held.speech && TALE.speech) TALE.speech.el.play().catch(() => {});
  HEADS.paused = false;
  H.held = {};
}
if (typeof window !== "undefined" && window.parent !== window && typeof MinigameSDK === "function") {
  const H = hostState();
  H.on = true;
  const sdk = (H.sdk = new MinigameSDK());
  sdk.onPause(hostPause);
  sdk.onResume(hostResume);
  sdk.onAudio((a) => hostSetLevel(a && a.level !== undefined ? a.level : 1));
  // Controls from the foafos input service: its two sticks (on-screen, or a gamepad's) write the same PAD values the
  // city's own sticks write, so the city hides its own. A gamepad's directions do not also come as keys (the shell
  // skips them); the keyboard's still do.
  sdk.onControls((c) => { if (c && c.provider === "host" && c.scheme === "sticks") { H.sticks = true; padShow(false); } });
  sdk.onSticks((s) => {
    PAD.lx = s.l[0]; PAD.ly = s.l[1]; PAD.rx = s.r[0]; PAD.ry = s.r[1];
    lastInput = clock; lastUiTouch = clock;
  });
  sdk.onSnapshot(() => { taleSave(); return { v: 1, saves: { ...taleMem() } }; });
  sdk.onRestore((state) => { if (state && state.v === 1 && state.saves) Object.assign(taleMem(), state.saves); });
  // As the WORLD beside a story (`# WORLD: drift`; the shell adds world=1): the story runs in the foafos runner and
  // its tags arrive after every step (tales.js, "the world beside a story in foafos").
  // The city's menu is the shell's (spec §5.9): inside foafos there is no ☰ of the city's own over the view. The
  // same rows go to the shell as actions, and the shell's one window menu draws them (hostMenuPublish below).
  const burger = document.getElementById("bMenu");
  if (burger) burger.hidden = true;
  // Nothing of the city's own over its view in foafos: the readout goes to the shell (hostStatus), the talking
  // heads to its activity stream (headSay in heads.js), a pick to its selection (pick.js).
  const ui = document.getElementById("ui");
  if (ui) ui.hidden = true;
  sdk.onAction((id) => (String(id).startsWith("pick:") ? hostPickAction(id) : hostMenuRun(id)));
  sdk.onDeselect(() => pickMarkSet(null));
  setInterval(hostMenuPublish, 1000);
  if (/[?&]world=1(&|$)/.test(location.search)) {
    H.world = true;
    const bTale = document.getElementById("bTale");   // the story is the runner's: no Story button here
    if (bTale) bTale.hidden = true;
    sdk.onStoryBeat((lines, meta) => worldBeat(lines, meta));
    sdk.onVariableChanged((name, value) => worldVar(name, value));
  }
}

// ---------- the city's menu, as the shell's actions (spec §5.9) ----------
// The owner, September 2026: "The settings we had in a hamburger menu should be formalised via foafos menuing". The
// rows of menuRoot (titan.js) are walked into data: a row with `sub` becomes a group, a row with `check` a setting
// that stays in the menu, any other row a command. Each id is the path of labels to the row, so when the menu
// changes (the tour's rows come and go) an old id finds nothing rather than the wrong row. Sent again when it
// changes, checked once a second; the shell keeps the last list.
const HOST_MENU = { acts: new Map(), sent: "" };
function hostMenuTree() {
  const acts = new Map();
  const walk = (rows, path, depth) => (rows || []).map((r) => {
    const id = path + "/" + r.label;
    const out = { id, label: r.label };
    if (r.detail !== undefined && r.detail !== "") out.detail = String(r.detail);
    if (typeof r.check === "boolean") out.checked = r.check;
    if (r.closes) out.closes = true;
    if (r.sub && depth < 4) {
      const page = r.sub();
      out.items = walk(typeof page.items === "function" ? page.items() : page.items, id, depth + 1);
    } else if (r.act) acts.set(id, r.act);
    return out;
  });
  const items = walk(menuRoot().items(), "menu", 0);
  return { items, acts };
}
function hostMenuPublish() {
  const H = hostState();
  if (!H.on || !H.sdk || !H.sdk.setActions) return;
  let tree;
  try { tree = hostMenuTree(); } catch (e) { return; }   // before the city has its places
  HOST_MENU.acts = tree.acts;
  const json = JSON.stringify(tree.items);
  if (json === HOST_MENU.sent) return;
  HOST_MENU.sent = json;
  H.sdk.setActions(tree.items);
}
function hostMenuRun(id) {
  const act = HOST_MENU.acts.get(id);
  if (act) { try { act(); } catch (e) { /* a row whose state moved on */ } }
  HOST_MENU.sent = "";
  setTimeout(hostMenuPublish, 60);        // checks and labels follow at once
}

// ---------- the readout and the activity stream, in the shell (spec §5.10) ----------
// The readout the page draws along the bottom of its view goes to the shell instead: its parts, and where the
// camera is on Titan (IAU_2015:60600, titanWhere in titan.js) to about 100 m. Sent only when it changes.
const HOST_STATUS = { sent: "" };
function hostStatus(parts) {
  const H = hostState();
  if (!H.sdk || !H.sdk.setStatus) return;
  const w = titanWhere();
  const at = Math.abs(w.lat).toFixed(3) + "°" + (w.lat >= 0 ? "N" : "S") + " " + Math.abs(w.lon).toFixed(3) + "°" + (w.lon >= 0 ? "E" : "W");
  const items = [];
  if (parts[0]) items.push({ id: "mode", value: parts[0] });
  if (parts[1]) items.push({ id: "where", value: parts[1] });
  if (parts[2]) items.push({ id: "far", value: parts[2] });
  items.push({ id: "at", label: "Titan", value: at });
  if (audioBlocked()) items.push({ id: "sound", label: "Sound", value: "off: tap the city" });
  const json = JSON.stringify(items);
  if (json === HOST_STATUS.sent) return;
  HOST_STATUS.sent = json;
  H.sdk.setStatus(items);
}
// Who speaks, for the shell's activity stream: the cast member's name and the line, and, for a face, its frames.
function hostPost(who, text, live) {
  const H = hostState();
  if (H.on && H.sdk && H.sdk.post) H.sdk.post({ who, text, verb: "says", live: !!live });
  H.liveAt = 0;
}
// A frame of the talking head, copied from its canvas right after it is drawn (a WebGL canvas keeps no picture after
// the frame) and transferred, not copied again, to the shell: about 15 a second.
function hostHeadFrame(cv, now) {
  const H = hostState();
  if (!H.sdk || !H.sdk.postFrame || !cv || !cv.width || typeof createImageBitmap !== "function") return;
  if (H.liveAt && now - H.liveAt < 66) return;
  H.liveAt = now;
  createImageBitmap(cv, { resizeWidth: 96, resizeHeight: Math.round(96 * cv.height / cv.width), resizeQuality: "medium" })
    .then((b) => H.sdk.postFrame(b)).catch(() => {});
}
function hostEndLive() { const H = hostState(); if (H.sdk && H.sdk.endLive) H.sdk.endLive(); }

// ---------- the selection, in the shell (spec §5.11) ----------
function hostSelect(S) {
  const H = hostState();
  if (!H.sdk || !H.sdk.select) return;
  pickMarkSet(S || null);
  H.sdk.select(S ? pickEntity(S) : null);
}
function hostPickAction(id) {
  const S = PICK.sel;
  if (!S) return;
  if (id === "pick:fly") pickLaunch(S, true);
  else if (id === "pick:walk") {
    const V = NAV.mode === "visit" && NAV.visit ? NAV.visit : null;
    if (V && !visitWalkTo(V, S.x, S.z)) showHint("You are there.", 1500);
  } else if (id === "pick:map") mapOpen();
  else if ((id === "pick:home" || id === "pick:work") && S.person) {
    // the person's home or workplace (pick.js personPlaces) becomes the selection, and the view flies there
    const B = personPlaces(S.person)[id === "pick:home" ? "home" : "work"];
    if (B) { hostSelect({ ...B }); pickLaunch(B, true); }
  }
}

// Shared by Lucid Goose's in-page API and WebMCP. Preserve Drift's seven
// tool names and destination listing while exposing city addresses as well.
const WORLD_API = 'drift-1'
function worldWhere() {
  const [lead, where, far] = statusParts(true)
  const visit = NAV.mode === 'visit' ? NAV.visit : null
  const space = NAV.mode === 'space' ? NAV.space : null
  const trip = NAV.mode === 'trip' ? NAV.trip : null
  const destination = space
    ? DESTS.find((d) => d.space === space.kind && (d.space !== 3 || d.moon === space.moon))
    : trip?.dest || visit?.to || NAV.site
  return {
    app: 'drift',
    api_version: WORLD_API,
    id: destination?.id ?? null,
    place: visit?.to.name || where || NAV.siteName,
    doing: lead || 'Here',
    altitude: far || null,
    site: NAV.site.id,
    mode: NAV.mode,
    arriving: !!trip || !!(visit && visit.t < visit.T),
    venue: roomNow()?.id ?? null,
    time: ['day', 'dusk', 'night', 'snow'][todIdx],
    world: 'Titan',
    // where the camera is and looks, in IAU_2015:60600 (titanWhere in titan.js)
    at: titanWhere(),
    // Drift's local metres (x east, y up, z south) from the landing site's anchor; null away from the surface
    local: NAV.cam ? null : { x: Math.round((st.x + REG.ox) * 100) / 100, y: Math.round(st.y * 100) / 100, z: Math.round((st.z + REG.oz) * 100) / 100, anchor: NAV.site.id },
    ...(TITAN_CLOCK.instant && TITAN_CLOCK.look === ['day', 'dusk', 'night', 'snow'][todIdx]
      ? { clock: { ...TITAN_CLOCK } }
      : {}),
  }
}
// The titan-utc clock (the engine's titan-time.js computes the Sun; this keeps what it set). Cleared by a lighting name.
const TITAN_CLOCK = { instant: null, look: null, sun_iau: null }
// IAU body-fixed axes are [our X, our Z, our Y] (titan.js, "coordinates on Titan").
const fromIau = (v) => [v[0], v[2], v[1]]
// Drift city's own frame at its anchor (58 N 42 E): the city's addresses are local metres from it.
const HOME_FRAME = frameAt(llDir(HOME_DEST.lat, HOME_DEST.lon))
function homeDir(x, z) {
  const R0 = TITAN_RM, U = HOME_FRAME.U, E = HOME_FRAME.E, N = HOME_FRAME.N
  return norm3([0, 1, 2].map((i) => U[i] * R0 + E[i] * x - N[i] * z))
}
function homeLocal(dir) {
  const u = dot3(dir, HOME_FRAME.U)
  if (u <= 0.5) return null
  return [(dot3(dir, HOME_FRAME.E) * TITAN_RM) / u, (-dot3(dir, HOME_FRAME.N) * TITAN_RM) / u]
}
function geoOf(dir) {
  const g = geoOfDir(dir)
  return { lat: r6(g.lat), lon: r6(g.lon) }
}
function arcKm(a, b) {
  return (Math.acos(clampv(dot3(a, b), -1, 1)) * TITAN_RM) / 1000
}
// what is at a point (lat, lon east) or at the view's ground point: the region, the nearest named features,
// destinations and city addresses
function worldFeaturesAt(args) {
  let dir
  if (args.lat != null) dir = llDir(args.lat, -args.lon)
  else {
    const w = titanWhere()
    dir = llDir(w.lat, w.lonW)
  }
  const near = (list, km) =>
    list
      .map((x) => ({ ...x, distance_km: Math.round(arcKm(dir, x.dir) * 100) / 100 }))
      .filter((x) => x.distance_km <= km)
      .sort((a, b) => a.distance_km - b.distance_km)
  const region = regionAt(dir)
  const features = near(FEATURES.map((f) => ({ name: f.name, kind: 'feature', radius_km: f.r, dir: f.dir, ...geoOf(f.dir) })), 3000)
    .slice(0, 5)
    .map(({ dir: _, ...f }) => ({ ...f, inside: f.distance_km <= f.radius_km }))
  const dests = near(DESTS.filter((d) => !d.space).map((d) => ({ id: d.id, name: d.name, kind: 'destination', dir: llDir(d.lat, d.lon), ...geoOf(llDir(d.lat, d.lon)) })), 20000)
    .slice(0, 3)
    .map(({ dir: _, ...d }) => d)
  const city = near(PLACES.map((p) => ({ id: p.id, name: p.name, kind: p.room ? 'venue' : 'city', dir: homeDir(p.x, p.z), ...geoOf(homeDir(p.x, p.z)) })), 5)
    .slice(0, 5)
    .map(({ dir: _, ...p }) => p)
  return { crs: TITAN_CRS, at: geoOf(dir), region: region.name, features, destinations: dests, addresses: city }
}
// go to a point on Titan (lat, lon east). In the city's area (within 9 km of its anchor) the camera is placed over
// the point at once; elsewhere a trip (or a hop, with instant) to a landing site there.
function worldGoPoint(args) {
  const lat = Number(args.lat), lon = Number(args.lon)
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 360)) throw new Error('Give lat (-90..90) and lon (degrees east).')
  const dir = llDir(lat, -lon)
  const local = homeLocal(dir)
  depart()
  if (local && Math.hypot(local[0], local[1]) < 9000) {
    if (NAV.site.id !== 'home' || NAV.mode !== 'surface') hop(HOME_DEST)
    st.x = local[0] - REG.ox
    st.z = local[1] - REG.oz
    st.y = Math.max(terrSurfAt(st.x, st.z), 0) + (Number(args.alt_m) > 0 ? Number(args.alt_m) : 120)
    st.vx = st.vy = st.vz = 0
    return { ...worldWhere(), found: { kind: 'point', lat, lon, in_city: true, instant: true } }
  }
  const g = geoOfDir(dir)
  const region = regionAt(dir)
  const dest = { id: 'point', name: region.name + ' (' + lat.toFixed(2) + ', ' + lon.toFixed(2) + ')', lat: g.lat, lon: g.lonW, type: region.type, note: 'A landing site at ' + lat.toFixed(3) + ' N, ' + lon.toFixed(3) + ' E (' + region.name + ').' }
  if (args.instant) hop(dest)
  else startTrip(dest)
  return { ...worldWhere(), found: { kind: 'point', lat, lon, region: region.name } }
}
// set the light from a titan-utc instant: the Sun's direction in IAU body-fixed axes (titan-time.js in the engine)
function worldSetSun(args) {
  const v = args.sun_iau
  if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) throw new Error('sun_iau is a unit vector [x, y, z].')
  const look = args.look
  if (!['day', 'dusk', 'night'].includes(look)) throw new Error('look is day, dusk or night.')
  taleWantTime(look)
  const sunT = norm3(fromIau(v))
  const loc = toLocal(NAV.siteF, sunT)
  NAV.sunT = sunT
  NAV.sunOverride = loc[1] > -0.05 ? norm3(loc) : null
  Object.assign(TITAN_CLOCK, { instant: args.instant ?? null, look, sun_iau: v.slice() })
  return worldWhere()
}
function worldFind(query, scope) {
  const q = String(query || '')
    .trim()
    .toLowerCase()
  scope ??= q ? 'all' : 'destinations'
  if (!['destinations', 'city', 'all'].includes(scope)) throw new Error('Unknown place scope.')
  const matches = (p) => !q || p.id.includes(q) || p.name.toLowerCase().includes(q)
  const places = []
  if (scope !== 'city') {
    for (const d of DESTS)
      if (matches(d)) places.push({ id: d.id, name: d.name, kind: d.space ? 'space' : 'surface' })
  }
  if (scope !== 'destinations') {
    for (const p of PLACES)
      if (matches(p)) places.push({ id: p.id, name: p.name, kind: p.room ? 'venue' : 'city' })
  }
  return places
}
function worldGo(args) {
  const q = String(args.place ?? '')
    .trim()
    .toLowerCase()
  if (!q) throw new Error('Give a place name or id, or lat and lon.')
  const results = worldFind(q, 'all')
  const found = results.find((x) => x.id === q || x.name.toLowerCase() === q) || results[0]
  if (!found) throw new Error('Unknown place. Use find_places.')
  // Reject bad requests before interrupting the opening, guide or story.
  depart()
  if (args.instant) jump(found.id)
  else if (found.kind === 'city' || found.kind === 'venue') visitAddress(found.id)
  else goTo(found.id)
  return { ...worldWhere(), found }
}
const WORLD_TOOLS = [
  {
    name: 'get_view',
    readOnly: true,
    description: 'Current camera, destination id, arrival state, venue and time.',
    inputSchema: { type: 'object', properties: {} },
    run: () => worldWhere(),
  },
  {
    name: 'describe_view',
    readOnly: true,
    description: 'Describe the view in one sentence.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      const w = worldWhere()
      const when = w.time === 'snow' ? 'in the snow' : w.time === 'day' ? 'by day' : 'at ' + w.time
      const target = w.mode === 'trip' ? NAV.trip.dest : w.mode === 'space' ? destById(w.id) : null
      const place = target?.name || w.place
      const motion = w.arriving ? 'Flying to ' : 'At '
      const detail = target?.space ? '' : ' on Titan, ' + when
      return { ...w, text: motion + place + detail + '.' }
    },
  },
  {
    name: 'find_places',
    readOnly: true,
    description:
      'List destinations. Search by name or id across city venues, Titan and space. Use scope all for every address.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        scope: { type: 'string', enum: ['destinations', 'city', 'all'] },
      },
    },
    run: (a) => ({ places: worldFind(a.query, a.scope) }),
  },
  {
    name: 'go_to',
    description:
      'Travel to any place returned by find_places, or to a point on Titan (lat, lon east; IAU_2015:60600). Set instant for a direct jump.',
    inputSchema: {
      type: 'object',
      properties: {
        place: { type: 'string' },
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lon: { type: 'number', minimum: -360, maximum: 360 },
        alt_m: { type: 'number', minimum: 1, maximum: 5000 },
        instant: { type: 'boolean' },
      },
    },
    run: (a) => (a.place == null && a.lat != null ? worldGoPoint(a) : worldGo(a)),
  },
  {
    name: 'features_at',
    readOnly: true,
    description:
      'What is at a point on Titan (lat, lon east; IAU_2015:60600) or under the view: the region, the nearest named features, landing sites and city addresses with distances in km.',
    inputSchema: {
      type: 'object',
      properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 } },
    },
    run: (a) => worldFeaturesAt(a),
  },
  {
    name: 'set_time',
    description:
      'Choose day, dusk, night or snow lighting; or (from the titan-utc time system) the Sun direction sun_iau in Titan body-fixed axes with its look.',
    inputSchema: {
      type: 'object',
      properties: {
        time: { type: 'string', enum: ['day', 'dusk', 'night', 'snow'] },
        sun_iau: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
        look: { type: 'string', enum: ['day', 'dusk', 'night'] },
        instant: { type: 'string' },
      },
    },
    run: (a) => {
      if (a.sun_iau) return worldSetSun(a)
      if (!['day', 'dusk', 'night', 'snow'].includes(a.time))
        throw new Error('Use day, dusk, night or snow.')
      TITAN_CLOCK.instant = TITAN_CLOCK.look = TITAN_CLOCK.sun_iau = null
      taleWantTime(a.time)
      return worldWhere()
    },
  },
  {
    name: 'start_tour',
    description:
      'Start the Grand tour of Titan and Saturn, or a short or full narrated tour of Drift City.',
    inputSchema: {
      type: 'object',
      properties: { route: { type: 'string', enum: ['grand', 'short', 'full'] } },
    },
    run: ({ route = 'grand' }) => {
      if (!['grand', 'short', 'full'].includes(route)) throw new Error('Unknown tour.')
      depart()
      if (route === 'grand') goTo('tour')
      else guideStart(route)
      return worldWhere()
    },
  },
  {
    name: 'stop_tour',
    description: 'End the narrated flight or pause the Grand tour.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      if (GUIDE.on) guideStop(false)
      tourHold()
      return worldWhere()
    },
  },
]
function worldToolCall(name, args) {
  const t = WORLD_TOOLS.find((x) => x.name === name)
  if (!t) throw new Error('Unknown Titan tool.')
  return t.run(args && typeof args === 'object' ? args : {})
}

const canvas = document.getElementById("c");
const ui = document.getElementById("ui");
const hint = document.getElementById("hint");
const statusEl = document.getElementById("status");
const vTime = document.getElementById("vTime");
const vRoute = document.getElementById("vRoute");
const statsEl = document.getElementById("stats");
let statsOn = false;
const touchUI = matchMedia("(pointer: coarse)").matches;

function fail(msg, detail) {
  const box = document.getElementById("err");
  box.style.display = "flex";
  document.getElementById("errMsg").textContent = msg;
  if (detail) { const pre = document.createElement("pre"); pre.textContent = detail; document.getElementById("errMsg").appendChild(pre); }
  ui.style.display = "none"; hint.style.display = "none";
}

const presets = [
  { name: "Amber day", sun: [0.62, 0.3, 0.42], sunCol: [2.7, 1.75, 0.88], skyTop: [0.22, 0.11, 0.045], skyHor: [0.82, 0.47, 0.18], fog: [0.5, 0.29, 0.11], den: 0.0019, win: 0.35, stars: 0.0 },
  { name: "Saturnshine", sun: [0.55, 0.08, -0.6], sunCol: [1.05, 0.58, 0.27], skyTop: [0.1, 0.05, 0.05], skyHor: [0.42, 0.22, 0.13], fog: [0.28, 0.16, 0.1], den: 0.003, win: 0.95, stars: 0.25 },
  { name: "Moonglow night", sun: [-0.3, 0.55, 0.45], sunCol: [0.2, 0.42, 0.45], skyTop: [0.008, 0.02, 0.035], skyHor: [0.05, 0.065, 0.08], fog: [0.045, 0.06, 0.07], den: 0.0034, win: 1.35, stars: 0.8 },
  { name: "Methane snow", sun: [-0.5, 0.35, 0.6], sunCol: [1.5, 1.15, 0.72], skyTop: [0.46, 0.33, 0.2], skyHor: [0.68, 0.53, 0.37], fog: [0.58, 0.45, 0.3], den: 0.0042, win: 0.4, stars: 0.0 },
];
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function lerp(a, b, t) { return a + (b - a) * t; }
function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
let todIdx = 0, todFrom = presets[0], todT = 1, todAuto = 0;
function nextTod() { NAV.sunOverride = null; NAV.sunFrozen = false; todFrom = currentTod(); todIdx = (todIdx + 1) % presets.length; todT = 0; todAuto = 0; syncLabels(); }
function currentTod() {
  const b = presets[todIdx], a = todFrom, t = sstep(0, 1, todT);
  let sunL = NAV.sunOverride && todIdx !== 2 ? NAV.sunOverride : norm3(lerp3(a.sun, b.sun, t));
  // at night the light comes from glowing Rhea, wherever it stands in this place's sky
  if (todIdx === 2 && EX.sky) { const m = EX.sky.moonA.dir; if (m[1] > 0.1) sunL = norm3(lerp3(sunL, m, t)); }
  return { name: b.name, sun: sunL, sunCol: lerp3(a.sunCol, b.sunCol, t), skyTop: lerp3(a.skyTop, b.skyTop, t), skyHor: lerp3(a.skyHor, b.skyHor, t), fog: lerp3(a.fog, b.fog, t), den: lerp(a.den, b.den, t), win: lerp(a.win, b.win, t), stars: lerp(a.stars, b.stars, t) };
}

const st = { x: -250, y: 60, z: -120, vx: 18.6, vy: 0, vz: 11.8, yaw: 0.564, yawVel: 0, pitch: -0.1, roll: 0, pv: 0, rv: 0, aF: 0, aL: 0, vyS: 0, altBias: 0, speedMul: 1, mode: "high", modeT: 32, forced: null, axisYaw: 0, planKey: "", turnDir: 0, realign: true, dbgObst: 0 };
const wind = { x: 0, z: 0, cx: 0, cz: 0, gust: 1 };
st.y = Math.max(st.y, heightAt(st.x, st.z, 1e9) + 15);
const keys = new Set();
let lastInput = -100;
const pointer = { down: false, x: 0, y: 0, sx: 0, sy: 0, hoverX: 0, hoverY: 0, hoverT: -100, type: "mouse" };
let clock = 0;
// the world's clock: people, traffic, water, Life, weather and the shader's time. "Pause the city" (CITYP, the
// menu's first row) stops it; `clock` goes on for the view, the menus and the sound
let wclock = 0;
const CITYP = { on: false, t0: 0 };
// View › Sharper: the governor keeps the render scale at 66% or more (owner, September 2026: "looking a bit pixelated
// or frosty"), for a lower frame rate on a slow GPU
const QUALITY = { sharp: false };
try { QUALITY.sharp = localStorage.getItem("drift.sharp") === "1"; } catch (e) {}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function giantAheadOnLine(fx, fz) {
  const bx0 = Math.floor(st.x / BIG), bz0 = Math.floor(st.z / BIG);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const bx = bx0 + i, bz = bz0 + j;
    if (!giantHas(bx, bz)) continue;
    const gx = (bx + 0.5) * BIG - st.x, gz = (bz + 0.5) * BIG - st.z;
    const ahead = gx * fx + gz * fz, lat = -gx * fz + gz * fx;
    if (ahead > -5 && ahead < 170 && Math.abs(lat) < 45) return true;
  }
  return false;
}
function perlin1(x, k) {
  const i = Math.floor(x), f = x - i;
  const w = f * f * f * (f * (f * 6 - 15) + 10);
  const a = (hsh(i, 0, k) * 2 - 1) * f, b = (hsh(i + 1, 0, k) * 2 - 1) * (f - 1);
  return (a + (b - a) * w) * 2;
}
function fbm1(x, k) { return perlin1(x, k) * 0.6 + perlin1(x * 2.13 + 17.1, k + 1) * 0.28 + perlin1(x * 4.7 + 3.3, k + 2) * 0.12; }
function clampv(v, a, b) { return v < a ? a : v > b ? b : v; }

function wrapPJ(v) { return v - LW * Math.round(v / LW); }
function fmtAlt(km) { return km < 10 ? (km * 1000).toFixed(0) + " m" : km < 10000 ? Math.round(km).toLocaleString("en-GB") + " km" : (km / 1000).toFixed(km < 1e5 ? 1 : 0).replace(/\.0$/, "") + " thousand km"; }
// The readout's parts: [lead (bold, may be empty), what or where, how high or far (may be absent)]. Drawn along the
// bottom of the view (statusHTML), or, inside foafos, sent to the shell instead (hostStatus in host.js).
function statusParts(autoOn) {
  if (NAV.mode === "trip") { const a = len3(NAV.cam.P) - TR; return [NAV.tour ? "Grand tour" : "Autopilot", "To " + NAV.trip.dest.name, fmtAlt(a)]; }
  if (NAV.mode === "free") { const a = len3(NAV.free.P) - TR; return ["Flying by hand", regionAt(norm3(NAV.free.P)).name, fmtAlt(a)]; }
  if (NAV.mode === "space") { const k = NAV.space.kind; return [clock - lastInput > 4.5 ? "Drifting" : "Steering by hand", spaceName(), k === 1 ? fmtAlt(NAV.spaceAlt) + " up" : k === 3 ? fmtAlt(len3(sub3(NAV.cam.P, MOONS[NAV.space.moon].pos)) - MOONS[NAV.space.moon].r) + " up" : k === 4 ? fmtAlt(NAV.space.h) + " above the ring plane" : k === 5 ? fmtAlt(NAV.space.alt) + " above the clouds" : fmtAlt(len3(sub3(NAV.cam.P, SAT_POS))) + " from Saturn"]; }
  const lead = CITYP.on ? "City paused" : NAV.tour ? (autoOn ? "Grand tour" : "Tour paused") : autoOn ? "Autopilot" : "Steering by hand";
  // in the city, a place name you could give someone, not the drone's state
  if (!NAV.tour) return [CITYP.on ? "City paused" : autoOn ? "" : "By hand", placeLabel()];
  return [lead, placeLabel()];
}
function statusHTML(autoOn) {
  const [lead, what, far] = statusParts(autoOn);
  return (lead ? "<b>" + lead + "</b>" : "") + "<span>" + what + "</span>" + (far ? "<span>" + far + "</span>" : "");
}
// ---------- flocks of manta-like fliers (boids): cohesion, alignment, separation, a wandering goal near the camera ----------
const FLOCK_N = 96;
let FLOCKS_ON = true;
const FLOCK_DATA = new Float32Array(4 + 16 + FLOCK_N * 8);
const flock = [];
let flockT = 0;
function flockGoal(g) {
  const a = flockT * 0.045 + g * 1.57;
  return [st.x + Math.cos(a) * 170 + Math.cos(a * 2.3) * 60, 0, st.z + Math.sin(a) * 170 + Math.sin(a * 1.7) * 60];
}
function spawnBoid(b, g) {
  const goal = flockGoal(g);
  b.p = [goal[0] + (hsh(flock.length, g, 90) - 0.5) * 80 + (Math.random() - 0.5) * 60, 0, goal[2] + (Math.random() - 0.5) * 80];
  b.p[1] = flockFloor(b.p[0], b.p[2]) + 20 + Math.random() * 60;
  b.v = [Math.random() - 0.5, 0, Math.random() - 0.5];
}
function flockFloor(x, z) { return Math.max(heightAt(x, z), 0) + 22; }
function stepFlock(dt) {
  dt = Math.min(dt, 0.1);
  flockT += dt;
  if (!flock.length) for (let i = 0; i < FLOCK_N; i++) { const b = { g: Math.floor(i / (FLOCK_N / 4)), s: 2.5 + 4 * Math.pow(hsh(i, 3, 91), 2), ph: Math.random() * 6.28 }; flock.push(b); spawnBoid(b, b.g); }
  for (const b of flock) {
    let cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, sx = 0, sy = 0, sz = 0, nn = 0;
    for (const o of flock) {
      if (o === b || o.g !== b.g) continue;
      const dx = o.p[0] - b.p[0], dy = o.p[1] - b.p[1], dz = o.p[2] - b.p[2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 3600) continue;
      nn++; cx += dx; cy += dy; cz += dz; ax += o.v[0]; ay += o.v[1]; az += o.v[2];
      const sep = (b.s + o.s) * 1.6;
      if (d2 < sep * sep) { const k = 1 / (d2 + 1); sx -= dx * k; sy -= dy * k; sz -= dz * k; }
    }
    if (b.perch) {
      const pc = b.perch;
      if (clock > pc.until) { delete b.perch; b.scare = clock + 3; }
      else {
        const k = Math.min(1, dt * 0.6);
        b.p[0] += (pc.x - b.p[0]) * k; b.p[1] += (pc.y - b.p[1]) * k; b.p[2] += (pc.z - b.p[2]) * k;
        b.v = [(pc.x - b.p[0]) * 0.5 + 0.01, (pc.y - b.p[1]) * 0.5, (pc.z - b.p[2]) * 0.5 + 0.01];
        b.ph += dt * 0.7;
        continue;
      }
    }
    // they shy away from the drone, and scatter fast when startled
    const cdx = b.p[0] - st.x, cdy = b.p[1] - st.y, cdz = b.p[2] - st.z, cd = Math.hypot(cdx, cdy, cdz);
    const scared = (cd < 45 && !b.perch) || (b.scare || 0) > clock;
    const goal = flockGoal(b.g);
    const fy = flockFloor(b.p[0], b.p[2]);
    const gy = fy + 45 + 30 * Math.sin(flockT * 0.11 + b.g);
    let fx = (goal[0] - b.p[0]) * 0.004, fyy = (gy - b.p[1]) * 0.03, fz = (goal[2] - b.p[2]) * 0.004;
    if (nn) { fx += cx / nn * 0.012 + (ax / nn - b.v[0]) * 0.05; fyy += cy / nn * 0.012 + (ay / nn - b.v[1]) * 0.05; fz += cz / nn * 0.012 + (az / nn - b.v[2]) * 0.05; }
    fx += sx * 6; fyy += sy * 6; fz += sz * 6;
    if (cd < 45) { const k = (45 - cd) / 45 / Math.max(cd, 1) * 4; fx += cdx * k; fyy += cdy * k + 0.6; fz += cdz * k; }
    if ((b.scare || 0) > clock) fyy += 1.2;
    if (b.p[1] < fy) fyy += (fy - b.p[1]) * 0.2;
    b.v[0] += fx * dt * 8; b.v[1] += fyy * dt * 8; b.v[2] += fz * dt * 8;
    const sp = Math.hypot(b.v[0], b.v[1], b.v[2]), want = clampv(sp, 5, scared ? 24 : 13);
    if (sp > 1e-3) { b.v = b.v.map((v) => v / sp * want); b.v[1] = clampv(b.v[1], -3, scared ? 9 : 3); }
    b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt;
    // the slower the wingbeat the more gliding; stragglers far from the camera rejoin near it
    b.ph += dt * (1.1 + 0.08 * want) * (3.2 / b.s + 0.5);
    if (Math.hypot(b.p[0] - st.x, b.p[2] - st.z) > 650) spawnBoid(b, b.g);
  }
  FLOCK_DATA[0] = FLOCK_N;
  // one bounding sphere per flock (creatures are stored flock by flock)
  for (let g = 0; g < 4; g++) {
    const m = flock.filter((b) => b.g === g);
    const c = [0, 0, 0];
    for (const b of m) { c[0] += b.p[0] / m.length; c[1] += b.p[1] / m.length; c[2] += b.p[2] / m.length; }
    let r = 0;
    for (const b of m) r = Math.max(r, Math.hypot(b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]) + b.s * 1.3);
    FLOCK_DATA.set([c[0], c[1], c[2], r], 4 + g * 4);
  }
  flock.forEach((b, i) => {
    const sp = Math.hypot(b.v[0], b.v[1], b.v[2]) || 1;
    FLOCK_DATA.set([b.p[0], b.p[1], b.p[2], b.s, b.v[0] / sp, b.v[1] / sp, b.v[2] / sp, b.ph], 20 + i * 8);
  });
}
// what the sound engine hears about the world, refreshed twice a second: how busy it is, and where the sources are
const AUW = { mode: "surface", alt: 0, people: 0, tubes: 0, flierDist: 1e9, story: 0, tod: 0, snow: 0, speed: 0, places: {} };
let auT = 0;
// depth of field: what the lens is focused on. The story's scene when a person or clue of it is near the middle of
// the view, else 0, which tells the composite pass to focus on whatever is at the centre.
const FOCUS = { d: 0, s: 0, on: true };
try { FOCUS.on = localStorage.getItem("drift.focus") !== "0"; } catch (e) {}
function focusTarget(pos, f) {
  if (!TALE.on || !TALE.props || !TALE.props.length) return 0;
  let best = 0.8, bd = 0;
  for (const p of TALE.props) {
    const v = [p.x - pos[0], p.y + 1 - pos[1], p.z - pos[2]], l = Math.hypot(v[0], v[1], v[2]);
    if (l < 0.5 || l > 80) continue;
    const c = (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / l;
    if (c > best) { best = c; bd = l; }
  }
  return bd;
}
function audioWorld(dt) {
  AUW.speed = NAV.mode === "surface" ? Math.hypot(st.vx, st.vz) * (st.speedMul || 1) : NAV.mode === "free" ? 60 : 0;
  auT -= dt;
  if (auT > 0) return AUW;
  auT = 0.5;
  AUW.mode = NAV.mode;
  if (NAV.cam && (NAV.mode === "space" || NAV.mode === "trip" || NAV.mode === "free") && NAV.spaceMix > 0.5) AUW.alt = (len3(NAV.cam.P) - TR) * 1000;
  else AUW.alt = st.y - Math.max(terrSurfAt(st.x, st.z), 0);
  const P = { sidewalks: [], busy: [], persons: [], tubeLines: [], flocks: [], lamps: [], radios: [] };
  let city = 0, busy = 0;
  const cx0 = Math.floor(st.x / C), cz0 = Math.floor(st.z / C);
  const nearest = (key, pos) => { const d = Math.hypot(pos[0] - st.x, pos[2] - st.z); if (!P[key] || d < P[key + "D"]) { P[key] = pos; P[key + "D"] = d; } };
  if (AUW.alt < 600 && NAV.spaceMix < 0.5) {
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
      const cx = cx0 + i, cz = cz0 + j, o = cellAt(cx, cz);
      if (o.wild) continue;
      const mx = (cx + 0.5) * C, mz = (cz + 0.5) * C;
      const near = Math.abs(i) <= 2 && Math.abs(j) <= 2;
      if (o.typ <= 3 || (o.typ >= 8 && o.typ <= 11) || o.typ === 13) {
        if (near) {
          city++;
          const side = hsh(cx, cz, 951) < 0.5 ? -1 : 1, sp = [mx + side * 10.3, 0.8, mz + (hsh(cx, cz, 952) - 0.5) * 18];
          P.sidewalks.push(sp);
          if (o.fl & 1024) { busy++; P.busy.push([sp[0], 1.6, sp[2]]); }
          if (hsh(cx, cz, 950) < 0.1 && P.radios.length < 2) P.radios.push([mx, 5 + hsh(cx, cz, 953) * 12, mz]);
          // the skaters' cables (the same test as pedPulley in the scene shader): the nearest point on each ring
          for (let ln = 0; ln < 2; ln++) if (hsh(cx * 11 + ln, cz * 5, 183) < 0.22) {
            const R = ln ? 10.45 : 9.95, lx = st.x - mx, lz = st.z - mz;
            const q = Math.abs(lx) >= Math.abs(lz) ? [Math.sign(lx) * R, clampv(lz, -R, R)] : [clampv(lx, -R, R), Math.sign(lz) * R];
            nearest("cable", [mx + q[0], 4.4, mz + q[1]]);
          }
        }
        if (o.zone === 6 && o.typ === 1) nearest("dorm", [mx, 14, mz]);
        if (o.fl & 8) nearest("wheel", [mx, 30, mz]);
        if (o.fl & 16) nearest("market", [mx, 3, mz]);
        if (o.typ === 11 && (o.fl & 3) === 1) nearest("pagoda", [mx, 16, mz]);
      }
      if (o.typ === 9) nearest("industry", [mx, 8, mz]);
      if (o.typ === 10) nearest("spaceport", [mx, 5, mz]);
    }
    // the Hive: the nearest point of its walls (620 x 420 m, 240 m high), when within earshot
    {
      const hx = clampv(st.x, HIVE_C[0] - 310, HIVE_C[0] + 310), hz = clampv(st.z, HIVE_C[1] - 210, HIVE_C[1] + 210);
      if (Math.hypot(hx - st.x, hz - st.z) < 900) P.hive = [hx, clampv(st.y, 5, 230), hz];
    }
    // the pod fab's receiver: a high-voltage hum from the top of its tower
    if (Math.hypot(FAB_C[0] - st.x, FAB_C[1] - st.z) < 800) P.fab = [FAB_C[0], 104, FAB_C[1]];
    // the tubes overhead: the nearest street line in each direction, if it borders the city
    if (city > 3) {
      const kx = Math.round(st.x / C), kz = Math.round(st.z / C);
      P.tubeLines.push([kx * C, 11, st.z, 0, 1], [st.x, 11, kz * C, 1, 0]);
    }
    // the nearest liquid: a methane shore, or a river running above the datum
    outer: for (const r of [12, 35, 80, 160]) for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, x = st.x + Math.cos(a) * r, z = st.z + Math.sin(a) * r, t = terrainAt(x, z);
      if (t[1] > t[0] + 0.3) { if (t[1] > 0.5) P.river = [x, t[1], z]; else P.water = [x, t[1], z]; break outer; }
    }
    if (cellAt(cx0, cz0).wild && todIdx >= 2) P.cold = [st.x + 70 * Math.cos(clock * 0.1), st.y - 5, st.z + 70 * Math.sin(clock * 0.1)];
  }
  AUW.people = Math.min(1, city / 25 * 0.5 + busy / 25 * 0.9 + (city ? DIR.rush * 0.5 : 0));
  AUW.tubes = Math.min(1, city / 18);
  // flocks, nearest first
  if (FLOCKS_ON && flock.length) {
    for (let g = 0; g < 4; g++) P.flocks.push([FLOCK_DATA[4 + g * 4], FLOCK_DATA[5 + g * 4], FLOCK_DATA[6 + g * 4]]);
    P.flocks.sort((a, b) => Math.hypot(a[0] - st.x, a[1] - st.y, a[2] - st.z) - Math.hypot(b[0] - st.x, b[1] - st.y, b[2] - st.z));
    let fd = 1e9;
    for (const b of flock) { const d = Math.hypot(b.p[0] - st.x, b.p[1] - st.y, b.p[2] - st.z); if (d < fd) fd = d; }
    AUW.flierDist = fd;
  } else AUW.flierDist = 1e9;
  // the story's scene: people talking, lit lamps, and the radios on the stall, in the pagoda and on the ferry
  let n = 0;
  if (TALE.on) for (const p of TALE.props || []) {
    if (p.kind === 0 && Math.hypot(p.x - st.x, p.z - st.z) < 30) { n++; P.persons.push([p.x, p.y + 1.55, p.z]); }
    if (p.kind === 4 && p.param > 0.5) P.lamps.push([p.x, p.y + 3.6, p.z]);
    if (p.kind === 1) { P.lamps.push([p.x, p.y + 1.3, p.z]); P.radios.unshift([p.x, p.y + 1.2, p.z, 0]); }
    if (p.kind === 3) P.radios.unshift([p.x, p.y + 1.2, p.z, 2]);
    if (p.kind === 5) P.radios.unshift([p.x, p.y + 2, p.z, 3]);
  }
  AUW.story = Math.min(1, n * 0.35);
  AUW.tod = todIdx;
  AUW.snow = todIdx === 3 || (WX.forced > 0) || DIR.squall > 0 ? Math.min(1, WX.rain * 1.3) : 0;
  if (DIR.radio) P.radios.unshift(DIR.radio);
  AUW.places = P;
  return AUW;
}
// The walkers near a point, placed exactly as pedQ in scene.wgsl places them (same hashes, same noise, same ring
// maths), so their sounds come from the figures you see. Each: world x, z, kind, gait phase, key.
const GAIT_S = [0.3, 0.13, 0.28], GAIT_SF = [0.56, 0.6, 0.4];
// one walker (cell cx, cz; lane ln; slot ki) at time t, or null if that slot is empty
// the slots on a ring, counted in 32-bit floats as the shader counts them (why: the drift-city skill, walkers)
function ringSlots(R) { const f = Math.fround; return Math.floor(f(f(8 * f(R)) / f(4.4))); }
function walkerAt(cx, cz, ln, ki, t, dens) {
  const R = ln ? 10.45 : 9.95, dir = ln ? -1 : 1, per = 8 * R, n = ringSlots(R), spacing = per / n, key = ki * 2 + ln;
  if (hsh(cx * 31 + key, cz, 95) >= dens) return null;
  const pulley = hsh(cx * 11 + ln, cz * 5, 183) < 0.22;
  const pace = (0.5 + 1.1 * hsh(cx * 5 + ln, cz * 3, 180)) * (pulley ? 2.6 : 1);
  const A = t * pace + 3 * pace * (vnoise(t * 0.07, cx * 13 + cz * 7 + ln, 181) - 0.5);
  const h = hsh(key, cx * 7 + cz, 98), kind = pulley ? 4 : h < 0.28 ? 0 : h < 0.46 ? 1 : h < 0.82 ? 2 : 3;
  const sw = 0.3 + 0.4 * hsh(key, cx + cz * 7, 182);
  const sway = kind === 4 ? 0 : Math.min(0.8, 0.45 * pace / sw) * Math.sin(t * sw + key);
  const s = (((ki + 0.5) * spacing + sway + dir * A) % per + per) % per;
  // back from the ring coordinate to the block: bottom edge, right, top, left (the inverse of pedQ's sP)
  const lp = s < 2 * R ? [s - R, -R] : s < 4 * R ? [R, s - 3 * R] : s < 6 * R ? [5 * R - s, R] : [-R, 7 * R - s];
  const f = kind === 1 ? 3.1 : kind === 2 ? 2.2 : kind === 3 ? 1.3 : kind === 4 ? 2.4 : 4.2 * (0.6 + 0.5 * pace);
  const ph = kind <= 2 ? (A + dir * sway) / (2 * GAIT_S[kind] / GAIT_SF[kind]) * 2 * Math.PI + key : t * f + key;
  return { x: (cx + 0.5) * C + lp[0], z: (cz + 0.5) * C + lp[1], kind, ph, key, cx, cz, ln, ki, dens,
    id: cx * 7919 + cz * 104729 + key * 3 + ln, drone: kind === 2 && hsh(key, key * 3 + 2, 99) < 0.3 };
}
function walkersNear(x0, z0, rad, t) {
  const out = [];
  for (let cz = Math.floor((z0 - rad) / C); cz <= Math.floor((z0 + rad) / C); cz++) for (let cx = Math.floor((x0 - rad) / C); cx <= Math.floor((x0 + rad) / C); cx++) {
    const o = cellAt(cx, cz);
    if (o.wild) continue;
    const ty = o.typ;
    if (!(ty <= 3 || ty === 8 || ty === 9 || ty === 10 || ty === 11 || ty === 13)) continue;
    const dens = 0.16 + 0.45 * ((o.fl >> 10) & 1) + (o.fl & 16 ? 0.3 : 0);
    for (let ln = 0; ln < 2; ln++) {
      const n = ringSlots(ln ? 10.45 : 9.95);
      for (let ki = 0; ki < n; ki++) {
        const w = walkerAt(cx, cz, ln, ki, t, dens);
        if (w && Math.hypot(w.x - x0, w.z - z0) <= rad) out.push(w);
      }
    }
  }
  return out;
}
// footfalls, each from the foot that lands, when it lands: a walking kind's foot comes down at every half cycle of
// its gait; a cape glider lands once per hop; a skater pushes off at every half cycle
const FEET = { last: new Map(), list: [], t: 0, count: 0, falls: [], fi: 0 };
function audioFeet(dt) {
  if (NAV.spaceMix > 0.5 || AUW.alt > 120) { FEET.list = []; return; }
  const l = AU.ready ? AU.lpos : [st.x, st.y, st.z], play = AU.ready && AU.on;
  FEET.t -= dt;
  if (FEET.t <= 0) { FEET.t = 0.25; FEET.list = walkersNear(l[0], l[2], 30, wclock).sort((a, b) => Math.hypot(a.x - l[0], a.z - l[2]) - Math.hypot(b.x - l[0], b.z - l[2])).slice(0, 16); }
  const seen = new Map();
  let made = 0;
  for (const w0 of FEET.list) {
    // re-place each walker now: they move between the lists' updates
    const w = walkerAt(w0.cx, w0.cz, w0.ln, w0.ki, wclock, w0.dens) || w0;
    const step = w.kind === 3 ? Math.floor(w.ph / (4 * Math.PI)) : Math.floor(w.ph / Math.PI);
    const prev = FEET.last.get(w.id);
    seen.set(w.id, step);
    if (prev === undefined || step === prev || made >= 4) continue;
    made++; FEET.count++;
    // for the physics: a foot came down here (a cape glider's landing, an exoskeleton's heavy tread flick more)
    FEET.falls[FEET.fi++ % 8] = { x: w.x, z: w.z, t: clock, s: w.kind === 0 ? 1.4 : w.kind === 3 ? 1.2 : w.kind === 1 ? 0.6 : 1 };
    if (!play) continue;
    const at = [w.x, 0.05, w.z], g = 0.35 + 0.25 * hsh(w.id, step, 7);
    if (w.kind === 0) auClank(at, g);
    else if (w.kind === 1) auServo([w.x, 0.6, w.z], g);
    else if (w.kind === 2) auBoots(at, g);
    else if (w.kind === 3) auCape([w.x, 1.2, w.z], g);
    else if (step % 2 === 0) auClank(at, g * 0.4);
    if (w.drone && step % 6 === 0) auBuzz([w.x, 2.1, w.z], 0.6);
  }
  FEET.last = seen;
}
// The skyboats' routes, fixed in the world so they become part of the city's geography: a cargo zeppelin shuttling
// between the spaceport and the pod fab, the emigration ad dirigible circling the core, three skyboats (old town,
// Chinatown, over the dorms), two balloon gliders wandering over the core, a hover barge working along the strip.
function skyboats(t) {
  const put = (i, x, y, z, hx, hz, s, kind) => { const l = Math.hypot(hx, hz) || 1; EVN.set([x, y, z, s], 144 + i * 4); EVN.set([hx / l, 0, hz / l, kind], 176 + i * 4); };
  // back and forth on a line, turning at the ends (a smooth ping-pong), facing the way it goes
  const line = (i, a, b, y, per, s, kind, ph) => {
    const u = 0.5 - 0.5 * Math.cos((t / per + ph) * 2 * Math.PI), v = Math.sin((t / per + ph) * 2 * Math.PI);
    const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, sg = v >= 0 ? 1 : -1;
    put(i, x, y, z, (b[0] - a[0]) * sg, (b[1] - a[1]) * sg, s, kind);
  };
  const circ = (i, cx, cz, r, y, per, s, kind, ph) => {
    const a = (t / per + ph) * 2 * Math.PI, d = per > 0 ? 1 : -1;
    put(i, cx + Math.cos(a) * r, y + 6 * Math.sin(t * 0.07 + i), cz + Math.sin(a) * r, -Math.sin(a) * d, Math.cos(a) * d, s, kind);
  };
  line(0, [CITY_ARM[0] * 0.85, CITY_ARM[1] * 0.85], [FAB_C[0], FAB_C[1]], 280, 900, 90, 0, 0.1);
  circ(1, 0, 0, 720, 330, 520, 60, 3, 0.3);
  circ(2, 3.5 * BIG, -3.5 * BIG, 380, 175, 260, 28, 1, 0);
  circ(3, (PAGODA_CELL[0] + 0.5) * C, (PAGODA_CELL[1] + 0.5) * C, 330, 150, -300, 26, 1, 0.5);
  circ(4, HIVE_C[0], HIVE_C[1] - 150, 520, 300, 420, 30, 1, 0.2);
  circ(5, -120 + 90 * Math.sin(t * 0.01), 80, 240, 110, 190, 6, 2, 0);
  circ(6, 260, -140 + 70 * Math.cos(t * 0.013), 200, 95, -170, 6, 2, 0.6);
  line(7, [-1150, 40], [1150, 40], 34, 480, 18, 4, 0);
}
// props in the world: the story's scene, the events director's, and your own drone when the view follows it
let FOLLOW = false;
// loose things with Titan physics (phys.wgsl): on unless switched off in the menu
let PHYS_ON = true;
// the GPU objects the headless tests read back (set once the WebGPU path has started)
const GPUREF = { phys: null, device: null };
try { PHYS_ON = localStorage.getItem("drift.phys") !== "0"; } catch (e) {}
try { FOLLOW = localStorage.getItem("drift.follow") === "1"; } catch (e) {}
function worldProps() {
  const list = [];
  if (TALE.story && TALE.on) for (const p of TALE.props || []) list.push(p);
  for (const p of DIR.props) list.push(p);
  { const R = roomNow(); if (R) roomBand(R, list); } // the band on the stand (venue.js)
  if (FOLLOW && NAV.spaceMix < 0.01) list.push({ kind: 9, x: st.x, y: st.y - 0.45 + 0.04 * Math.sin(clock * 2.3), z: st.z, rot: Math.PI / 2 - st.yaw, scale: 1, hue: 0, param: 0 });
  const n = Math.min(32, list.length);
  PROP_DATA[0] = n;
  for (let i = 0; i < n; i++) { const p = list[i]; PROP_DATA.set([p.x, p.y, p.z, p.kind, p.rot, p.scale, p.hue, p.param], 4 + i * 8); }
  return PROP_DATA;
}
// ---------- the events director: something happens near you now and then, at an uneven rhythm ----------
const DIR = { next: 18, kind: null, t0: 0, len: 0, pos: null, squall: 0, rush: 0, fog: 0, props: [], radio: null, lanterns: null };
function dirAhead(dmin, dmax) {
  const cv = cameraVectors(), d = dmin + Math.random() * (dmax - dmin), s = (Math.random() - 0.5) * 0.9;
  const fx = cv.f[0], fz = cv.f[2], l = Math.hypot(fx, fz) || 1;
  const x = st.x + (fx / l) * d - (fz / l) * s * d, z = st.z + (fz / l) * d + (fx / l) * s * d;
  return [x, Math.max(terrSurfAt(x, z), 0), z];
}
function directorStep(dt) {
  DIR.squall = Math.max(0, DIR.squall - dt / 25);
  DIR.fog = Math.max(0, DIR.fog - dt / 35);
  // sky lanterns drift up and away
  if (DIR.lanterns) {
    const a = wclock - DIR.lanterns.t0;
    DIR.props = DIR.lanterns.list.map((l) => ({ kind: 8, x: l.x + Math.sin(a * 0.3 + l.ph) * 2 + a * 0.6, y: l.y + a * l.v, z: l.z + Math.cos(a * 0.25 + l.ph) * 2, rot: a * 0.4, scale: 1.8, hue: l.hue, param: 0 }));
    if (a > 45) { DIR.lanterns = null; DIR.props = []; }
  }
  DIR.rush = Math.max(0, DIR.rush - dt / 20);
  // a power cut in progress: failing with a flicker, dark, then flickering back
  if (DIR.kind === "blackout") {
    const a = wclock - DIR.t0, L = DIR.len;
    const v = a < 2.5 ? (Math.random() < 0.45 ? 0.9 : 0.15) : a < L ? 0.9 : a < L + 2.5 ? (Math.random() < 0.5 ? 0.9 : 0.1) : 0;
    EVN.set([DIR.pos[0], DIR.pos[2], 120, v], 136);
    if (a > L + 2.5) { DIR.kind = null; EVN[139] = 0; }
  } else if (DIR.kind && wclock - DIR.t0 > DIR.len) {
    if (DIR.kind === "busker") { DIR.props = []; DIR.radio = null; }
    DIR.kind = null;
  }
  const ok = !INTRO.on && (NAV.mode === "surface" || NAV.mode === "visit") && REG.city && AUW.alt < 300;
  if (!ok) return;
  DIR.next -= dt;
  if (DIR.next > 0 || DIR.kind) return;
  DIR.next = 20 + Math.random() * 55;
  const night = todIdx >= 1;
  const opts = [["steam", 3], ["siren", 2], ["rush", 1.6], ["startle", 2], ["squall", 1.1], ["blackout", night ? 2.2 : 0.3], ["busker", 2], ["lanterns", night ? 1.6 : 0.4], ["fog", 1.2], ["perch", 1.5]];
  let r = Math.random() * opts.reduce((a, o) => a + o[1], 0), kind = opts[0][0];
  for (const o of opts) { r -= o[1]; if (r <= 0) { kind = o[0]; break; } }
  DIR.kind = kind; DIR.t0 = wclock;
  if (kind === "steam") { DIR.pos = dirAhead(25, 70); DIR.len = 30; EVN.set([DIR.pos[0], DIR.pos[1], DIR.pos[2], wclock], 140); audioSteam(DIR.pos); }
  else if (kind === "siren") {
    DIR.len = 9;
    const kx = Math.round(st.x / C) * C, s = Math.random() < 0.5 ? -1 : 1;
    audioSiren([kx, 11, st.z - s * 180], [kx, 11, st.z + s * 180], 9);
  } else if (kind === "rush") { DIR.len = 20; DIR.rush = 1; audioRush(dirAhead(15, 40)); }
  else if (kind === "startle") {
    DIR.len = 6;
    let best = null, bd = 1e9;
    for (let g = 0; g < 4; g++) { const d = Math.hypot(FLOCK_DATA[4 + g * 4] - st.x, FLOCK_DATA[6 + g * 4] - st.z); if (d < bd) { bd = d; best = g; } }
    if (best !== null) { for (const b of flock) if (b.g === best) { b.scare = wclock + 6; b.v = [b.v[0] + (Math.random() - 0.5) * 10, 6 + Math.random() * 5, b.v[2] + (Math.random() - 0.5) * 10]; } audioFlurry([FLOCK_DATA[4 + best * 4], FLOCK_DATA[5 + best * 4], FLOCK_DATA[6 + best * 4]]); }
  } else if (kind === "squall") { DIR.len = 25; DIR.squall = 1; }
  else if (kind === "fog") { DIR.len = 35; DIR.fog = 1; }
  else if (kind === "busker") {
    // a busker with a lamp, and a small crowd gathered round, all turned to face the music
    DIR.len = 50;
    const b = dirAhead(10, 22), face = (x, z) => Math.PI / 2 - Math.atan2(b[2] - z, b[0] - x);
    DIR.props = [{ kind: 0, x: b[0], y: b[1], z: b[2], rot: Math.PI / 2 - Math.atan2(st.z - b[2], st.x - b[0]), scale: 1, hue: Math.random(), param: 0.9 },
      { kind: 4, x: b[0] + 1.2, y: b[1], z: b[2] + 0.5, rot: 0, scale: 0.8, hue: 0, param: 1 }];
    const n = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 1.6 + Math.PI * 0.2 + Math.atan2(st.z - b[2], st.x - b[0]), rr2 = 3 + Math.random() * 1.5, x = b[0] + Math.cos(a) * rr2, z = b[2] + Math.sin(a) * rr2; DIR.props.push({ kind: 0, x, y: b[1], z, rot: face(x, z), scale: 0.95 + Math.random() * 0.1, hue: Math.random(), param: Math.random() }); }
    DIR.radio = [b[0], b[1] + 1.4, b[2], 3];
  } else if (kind === "lanterns") {
    // somebody releases sky lanterns: a dozen small lights drifting up into the snow
    DIR.len = 45;
    const b = dirAhead(20, 45);
    DIR.lanterns = { t0: wclock, list: Array.from({ length: 12 }, () => ({ x: b[0] + (Math.random() - 0.5) * 12, y: b[1] + 1 + Math.random() * 2, z: b[2] + (Math.random() - 0.5) * 12, v: 1.2 + Math.random() * 1.2, ph: Math.random() * 6, hue: 0.05 + Math.random() * 0.06 })) };
    audioLanterns(b);
  } else if (kind === "perch") {
    // a flier comes down to settle near you for a while
    DIR.len = 22;
    let best = null, bd = 1e9;
    for (const b of flock) { const d = Math.hypot(b.p[0] - st.x, b.p[2] - st.z); if (d < bd) { bd = d; best = b; } }
    if (best) { const p = dirAhead(7, 12); best.perch = { x: p[0], y: Math.max(p[1] + 3.5, st.y - 1), z: p[2], until: wclock + 18 }; }
  }
  else { DIR.pos = dirAhead(90, 220); DIR.len = 12 + Math.random() * 13; audioThunk(DIR.pos); }
}
// The page is a game surface: no pinch or double-tap zoom, no rubber-band scrolling, no text selection or long-press
// menu (iOS Safari ignores user-scalable=no, so its gesture events are stopped here too). Only the panels that
// scroll (menu, story text, map) let a finger pan them.
for (const ev of ["gesturestart", "gesturechange", "gestureend", "dblclick", "contextmenu", "selectstart", "dragstart"]) {
  addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
}
addEventListener("touchmove", (e) => {
  const t = e.target, scroller = t && t.closest ? t.closest(".goPanel, .taleText, .mapPanel, .taleChoices:not(.feelOn)") : null;
  if ((e.touches && e.touches.length > 1) || !scroller) { if (e.cancelable) e.preventDefault(); }
}, { passive: false });
let wheelAcc = 0;
const touches = new Map();
let pinchD = 0;
// Pinch to move (owner, September 2026: "supporting pinch (bigger and smaller) as a way of moving the user /
// viewpoint in the world, perhaps snappy quick moves also set some inertia"). Fingers apart moves you towards what
// you look at, together moves you back: walking in a scene, flying by hand, the drone's own flight, and the map
// view (where it zooms). Space keeps its own pinch (wheelAcc). While the fingers move, the view follows them; a
// quick pinch leaves its speed behind, which dies away over about half a second. PINCH.s is the signal for this
// frame, in natural-log units of finger spread per second (doubling the spread in 0.3 s is about 2.3).
const PINCH = { acc: 0, rate: 0, lastT: 0, held: false, s: 0 };
function pinchMove(dl, now) {
  const dts = Math.max(8, now - PINCH.lastT) / 1000;
  PINCH.acc += dl;
  PINCH.rate = PINCH.rate * 0.5 + 0.5 * clampv(dl / dts, -8, 8);
  PINCH.lastT = now; PINCH.held = true;
}
function pinchRelease(now) {
  if (!PINCH.held) return;
  PINCH.held = false;
  // a slow pinch, or fingers that had stopped before they lifted, leaves nothing behind
  if (Math.abs(PINCH.rate) < 2.0 || now - PINCH.lastT > 120) PINCH.rate = 0;
}
function pinchStep(dt) {
  let s = 0;
  if (PINCH.acc) { s = PINCH.acc / Math.max(dt, 1 / 120); PINCH.acc = 0; }
  else if (!PINCH.held && PINCH.rate) { s = PINCH.rate; PINCH.rate *= Math.exp(-dt * 2.2); if (Math.abs(PINCH.rate) < 0.08) PINCH.rate = 0; }
  PINCH.s = clampv(s, -8, 8);
  if (PINCH.s) {
    lastInput = clock;
    if (MAPV.on) MAPV.wheel = clampv((MAPV.wheel || 0) - PINCH.s * dt * 1.5, -3, 3);
  }
}
let climbBtn = 0;
// the on-screen gamepad: the right thumb alone flies the city (up to speed up, centre to cruise, down to stop and
// hover; left and right to turn); the left stick climbs and descends and slides sideways. Axes -1..1, up and right +.
const PAD = { lx: 0, ly: 0, rx: 0, ry: 0, on: false };
function padShow(on) {
  PAD.on = on;
  const p = document.getElementById("pad");
  if (p) p.hidden = !on;
  try { localStorage.setItem("drift.pad", on ? "1" : "0"); } catch (e) {}
}
function padWire() {
  for (const [id, axis] of [["stickL", "L"], ["stickR", "R"]]) {
    const s = document.getElementById(id);
    if (!s || !s.addEventListener) continue;
    const knob = s.querySelector ? s.querySelector(".knob") : null;
    let pid = null;
    const set = (e) => {
      const r = s.getBoundingClientRect(), R = r.width * 0.42;
      let x = (e.clientX - (r.left + r.width / 2)) / R, y = (e.clientY - (r.top + r.height / 2)) / R;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      if (knob) knob.style.transform = "translate(" + (x * R) + "px," + (y * R) + "px)";
      const dz = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.12) / 0.88;
      if (axis === "L") { PAD.lx = dz(x); PAD.ly = -dz(y); } else { PAD.rx = dz(x); PAD.ry = -dz(y); }
      lastInput = clock; lastUiTouch = clock;
    };
    const end = () => { pid = null; s.classList.remove("active"); if (knob) knob.style.transform = ""; if (axis === "L") { PAD.lx = 0; PAD.ly = 0; } else { PAD.rx = 0; PAD.ry = 0; } };
    s.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); pid = e.pointerId; s.setPointerCapture && s.setPointerCapture(pid); s.classList.add("active"); set(e); });
    s.addEventListener("pointermove", (e) => { if (e.pointerId === pid) set(e); });
    s.addEventListener("pointerup", end); s.addEventListener("pointercancel", end); s.addEventListener("lostpointercapture", end);
  }
  let saved = null;
  try { saved = localStorage.getItem("drift.pad"); } catch (e) {}
  padShow(saved === "1");
  // the sticks fade back when not touched for a few seconds
  const pd = document.getElementById("pad");
  if (pd && pd.classList) setInterval(() => pd.classList.toggle("idle", clock - lastUiTouch > 3 && !PAD.lx && !PAD.ly && !PAD.rx && !PAD.ry), 500);
  // the sticks mean different things in a story place or picked view: say so on them
  const padLabels = { visit: [["Look", "Left stick: look around"], ["Walk \u00b7 turn", "Right stick: up to walk or fly forwards into the scene, down to back away, left and right to turn"]],
    fly: [["Climb \u00b7 slide", "Left stick: up and down to climb and descend, left and right to slide sideways"], ["Go \u00b7 turn", "Right stick: up to speed up, down to stop, left and right to turn"]] };
  let padMode = "";
  setInterval(() => {
    const m = NAV.mode === "visit" ? "visit" : "fly";
    if (m === padMode) return;
    padMode = m;
    ["stickL", "stickR"].forEach((id, i) => { const el = document.getElementById(id); if (!el || !el.querySelector) return; const sl = el.querySelector(".sl"); if (sl) sl.textContent = padLabels[m][i][0]; el.setAttribute("aria-label", padLabels[m][i][1]); });
  }, 400);
}
function climbInput() {
  let c = climbBtn + PAD.ly;
  if (keys.has("e") || keys.has(" ")) c += 1;
  if (keys.has("q") || keys.has("shift")) c -= 1;
  return clampv(c, -1, 1);
}
function spaceInput(dt) {
  const inp = { dx: PAD.rx + PAD.lx * 0.6, dy: -PAD.ry * 0.8, zoom: 0, climb: climbInput() };
  // in a story place or a picked view: the left stick looks, the right stick walks or flies you into the scene
  // (up and down: forwards and back along the view; left and right: turn); W and S do the same
  inp.move = 0;
  if (NAV.mode === "visit") {
    inp.dx = PAD.lx + PAD.rx * 0.8; inp.dy = -PAD.ly * 0.8; inp.climb = 0; inp.move = PAD.ry;
    if (keys.has("w")) inp.move += 1;
    if (keys.has("s")) inp.move -= 1;
    inp.move = clampv(inp.move, -1, 1);
    if (!MAPV.on) inp.move = clampv(inp.move + PINCH.s * 1.2, -4, 4);   // pinch: walk or glide along the view
    if (inp.move) lastInput = clock;
  }
  if (NAV.mode === "free") inp.climb = clampv(inp.climb - PINCH.s * 0.8, -4, 4);   // pinch: down towards the city, or up
  if (inp.climb !== 0) lastInput = clock;
  if (NAV.mode !== "space" && NAV.mode !== "free" && NAV.mode !== "visit") { wheelAcc = 0; return inp; }
  const md = Math.min(innerWidth, innerHeight);
  if (pointer.down && touches.size < 2) { inp.dx = clampv((pointer.x - pointer.sx) / (md * 0.3), -1, 1); inp.dy = clampv((pointer.y - pointer.sy) / (md * 0.3), -1, 1); }
  if (keys.has("arrowleft") || keys.has("a")) inp.dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) inp.dx += 1;
  if (keys.has("arrowup")) inp.dy -= 1;
  if (keys.has("arrowdown")) inp.dy += 1;
  if (NAV.mode === "space") {
    if (keys.has("w")) inp.zoom -= 1;
    if (keys.has("s")) inp.zoom += 1;
    inp.zoom -= inp.climb;
  }
  inp.zoom += wheelAcc;
  wheelAcc *= Math.exp(-dt * 6);
  if (inp.dx || inp.dy || inp.zoom > 0.05 || inp.zoom < -0.05) lastInput = clock;
  return inp;
}
addEventListener("wheel", (e) => { if (NAV.mode === "space") { wheelAcc = clampv(wheelAcc + e.deltaY * 0.004, -3, 3); e.preventDefault(); } }, { passive: false });
// The world repeats every LW metres, so shifting the camera and everything tied to it by LW changes nothing
// on screen; it keeps coordinates small for the GPU's 32-bit floats on long flights.
let worldShift = null;
function recentre() {
  const dx = Math.abs(st.x) > LW * 0.75 ? -Math.sign(st.x) * LW : 0, dz = Math.abs(st.z) > LW * 0.75 ? -Math.sign(st.z) * LW : 0;
  if (!dx && !dz) return;
  st.x += dx; st.z += dz;
  REG.ox -= dx; REG.oz -= dz; REG.cx += dx; REG.cz += dz;
  for (const b of flock) { b.p[0] += dx; b.p[2] += dz; }
  koiAnchor[0] += dx; koiAnchor[1] += dz;
  if (st.tour) { st.tour.x += dx; st.tour.z += dz; }
  EX.fw = null; EX.launch = null; EX.sc = null; EX.pads = []; EX.lhs = [];
  worldShift = [dx, dz];
}
function update(dt) {
  let kx = 0, ky = 0;
  if (keys.has("a") || keys.has("arrowleft")) kx -= 1;
  if (keys.has("d") || keys.has("arrowright")) kx += 1;
  ky += climbBtn + PAD.ly;
  kx += PAD.rx;
  // right stick: up flies faster (to three times), down slows to a stop; let go and it eases back to cruising
  if (PAD.ry !== 0 || st.padSpeed) {
    const want = PAD.ry >= 0 ? 1 + 2 * PAD.ry : 1 + PAD.ry;
    st.speedMul += (want - st.speedMul) * Math.min(1, dt * (PAD.ry !== 0 ? 4 : 0.8));
    st.padSpeed = PAD.ry !== 0 || Math.abs(st.speedMul - 1) > 0.02;
  }
  if (keys.has("e") || keys.has(" ")) ky += 1;
  if (keys.has("q") || keys.has("shift")) ky -= 1;
  if (keys.has("w") || keys.has("arrowup")) st.speedMul = Math.min(3, st.speedMul + dt * 0.8);
  if (keys.has("s") || keys.has("arrowdown")) st.speedMul = Math.max(0.25, st.speedMul - dt * 0.8);
  const minDim = Math.min(innerWidth, innerHeight);
  let sx = 0, sy = 0;
  if (pointer.down) {
    sx = clampv((pointer.x - pointer.sx) / (minDim * 0.3), -1, 1);
    sy = clampv((pointer.y - pointer.sy) / (minDim * 0.3), -1, 1);
  } else if (pointer.type === "mouse" && clock - pointer.hoverT < 2.5) {
    const hx0 = (pointer.hoverX / innerWidth) * 2 - 1, hy0 = (pointer.hoverY / innerHeight) * 2 - 1;
    const dz = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.2) / 0.8;
    const fade = 1 - sstep(1.5, 2.5, clock - pointer.hoverT);
    sx = dz(hx0) * 0.4 * fade; sy = dz(hy0) * 0.4 * fade;
  }
  const ux = clampv(kx + sx, -1, 1);
  const uy = clampv(ky - sy, -1, 1);
  if (kx !== 0 || ky !== 0 || pointer.down || PAD.ly !== 0 || PAD.rx !== 0 || PAD.ry !== 0) lastInput = clock;
  // the city paused: no autopilot, so the view stays on what is being picked (steering by hand still works)
  const auto = CITYP.on ? 0 : sstep(1.5, 4.5, clock - lastInput);
  if (auto < 0.3) st.realign = true;

  st.modeT -= dt;
  if (st.forced === null && st.modeT <= 0) {
    st.mode = st.mode === "high" ? "low" : "high";
    st.modeT = st.mode === "high" ? 30 + 15 * Math.random() : 26 + 12 * Math.random();
    st.realign = true;
  }
  if (st.forced) st.mode = st.forced;
  const hereCell = cellAt(Math.floor(st.x / C), Math.floor(st.z / C));
  const wildHere = hereCell.wild || cityDist(st.x, st.z) > cityR(st.x, st.z) - 150;
  if (wildHere || (st.tour && st.tour.out && st.forced === null)) st.mode = "high";
  let low = st.mode === "low";
  // tours: every few minutes head for a new destination, alternating between the city and the land around it
  if (!st.tour || clock > st.tour.until || Math.hypot(wrapPJ(st.tour.x - st.x), wrapPJ(st.tour.z - st.z)) < 350) {
    const out = !st.tour ? false : !st.tour.out;
    const a = Math.random() * 6.283;
    const r = out ? cityR(Math.cos(a) * 6000, Math.sin(a) * 6000) + 900 + Math.random() * 2600 : Math.random() * 3500;
    st.tour = { x: Math.cos(a) * r, z: Math.sin(a) * r, out, until: clock + (out ? 480 : 240) };
  }

  // Perlin wind: slow direction drift, gusts, and fine turbulence
  const wAng = 0.8 + 2.2 * fbm1(clock * 0.006, 91);
  const gust = 1 + 0.9 * Math.max(0, fbm1(clock * 0.11, 92)) + 0.25 * fbm1(clock * 0.45, 93);
  const wsp = Math.max(0.5, (3.5 + 2.5 * fbm1(clock * 0.017, 90)) * gust);
  wind.x = Math.cos(wAng) * wsp; wind.z = Math.sin(wAng) * wsp; wind.gust = gust;
  wind.cx += wind.x * dt * 3; wind.cz += wind.z * dt * 3;

  let hx = Math.cos(st.yaw), hz = Math.sin(st.yaw);
  let yawCmd = 0, tSpeed = 22, targetY = 52, aLatX = 0, aLatZ = 0, turning = 0;
  if (low) {
    if (st.realign && auto > 0.5) { st.axisYaw = Math.round(st.yaw / (Math.PI / 2)) * (Math.PI / 2); st.realign = false; st.turnDir = 0; st.planKey = ""; }
    const ax = Math.round(Math.cos(st.axisYaw)), az = Math.round(Math.sin(st.axisYaw));
    const rx = -az, rz = ax;
    const lineX = Math.round(st.x / C) * C, lineZ = Math.round(st.z / C) * C;
    const lat = ax !== 0 ? (st.z - lineZ) * rz : (st.x - lineX) * rx;
    const vLat = st.vx * rx + st.vz * rz;
    const along = st.x * ax + st.z * az;
    const dNext = (Math.floor(along / C) + 1) * C - along;
    const key = Math.round((st.x + ax * dNext) / C) + "," + Math.round((st.z + az * dNext) / C);
    if (dNext < 28 && key !== st.planKey && Math.abs(lat) < 2.5) {
      st.planKey = key;
      st.turnDir = (giantAheadOnLine(ax, az) || Math.random() < 0.3) ? (Math.random() < 0.5 ? 1 : -1) : 0;
    }
    tSpeed = 11;
    if (st.turnDir !== 0 && key === st.planKey) {
      tSpeed = Math.min(11, 1.6 + Math.max(0, dNext - 1) * 0.42);
      if (dNext < 1.2) { st.axisYaw += st.turnDir * Math.PI / 2; st.turnDir = 0; }
    }
    const desiredYaw = st.axisYaw - clampv(lat * 0.05, -0.25, 0.25);
    const dd = angDiff(desiredYaw, st.yaw);
    turning = Math.min(1, Math.abs(dd) / 0.9);
    yawCmd = clampv(dd * 1.5, -0.8, 0.8);
    tSpeed *= 1 - 0.8 * turning;
    const aL = clampv(-lat * 0.9 - vLat * 1.7, -3, 3) * auto;
    aLatX = rx * aL; aLatZ = rz * aL;
    targetY = 8.5;
    if (giantAheadOnLine(ax, az) && dNext > 6 && st.forced === null) {
      const bx = Math.floor(st.x / BIG), bz = Math.floor(st.z / BIG);
      if (Math.hypot((bx + 0.5) * BIG - st.x, (bz + 0.5) * BIG - st.z) < 75) { st.mode = "high"; st.modeT = 25; low = false; }
    }
  }
  if (!low) {
    yawCmd = 0.08 * Math.sin(clock * 0.037) + 0.05 * Math.sin(clock * 0.011 + 2);
    let tourYaw = st.tour ? clampv(angDiff(Math.atan2(wrapPJ(st.tour.z - st.z), wrapPJ(st.tour.x - st.x)), st.yaw) * 0.3, -0.18, 0.18) : 0;
    const bx0 = Math.floor(st.x / BIG), bz0 = Math.floor(st.z / BIG);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const bx = bx0 + i, bz = bz0 + j;
      if (!giantHas(bx, bz)) continue;
      const gx = (bx + 0.5) * BIG - st.x, gz = (bz + 0.5) * BIG - st.z;
      const dist = Math.hypot(gx, gz);
      if (dist > 260 || st.y > giantH(bx, bz) + 10) continue;
      const ahead = gx * hx + gz * hz, lat = -gx * hz + gz * hx;
      if (ahead > -30 && Math.abs(lat) < 110) { yawCmd += -(lat >= 0 ? 1 : -1) * (1 - dist / 260) * 0.6; tourYaw *= 0.2; }
    }
    const probe = (ang) => {
      const c = Math.cos(st.yaw + ang), sn = Math.sin(st.yaw + ang);
      let m = 0;
      for (let d = 20; d <= 110; d += 9) m = Math.max(m, heightAt(st.x + c * d, st.z + sn * d, st.y));
      return m;
    };
    const cruise = 52 + 22 * Math.sin(clock * 0.05) + st.altBias;
    const obC = probe(0);
    if (obC + 10 > cruise && obC + 10 > st.y) {
      const blocked = Math.min(1, (obC + 10 - Math.max(cruise, st.y)) / 30);
      yawCmd += (probe(-0.4) < probe(0.4) ? -1 : 1) * 0.45 * blocked;
      tourYaw *= 1 - blocked;
    }
    yawCmd += tourYaw;
    tSpeed = 22;
    targetY = 52 + 22 * Math.sin(clock * 0.05);
    if (st.tour && st.tour.out) tSpeed = 28;
    // keep off the walls of nearby buildings that rise above the drone, and climb over them when close
    const cxh = Math.floor(st.x / C), czh = Math.floor(st.z / C);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = cellAt(cxh + i, czh + j);
      if (c.wild || c.top < st.y - 3 || c.typ === 0 || c.typ === 5 || c.typ === 6) continue;
      const box = c.typ === 1 || c.typ === 2;
      const bx = (cxh + i + 0.5) * C + (box ? c.offx : 0), bz = (czh + j + 0.5) * C + (box ? c.offz : 0);
      const ex = box ? c.wx + 0.6 : 9.8, ez = box ? c.wz + 0.6 : 9.8;
      const dx = st.x - bx, dz = st.z - bz, qx = Math.abs(dx) - ex, qz = Math.abs(dz) - ez;
      const inside = qx < 0 && qz < 0;
      const out = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
      const dist = inside ? Math.max(qx, qz) : out;
      if (dist > 7) continue;
      let nx, nz;
      if (inside) { nx = qx > qz ? Math.sign(dx) : 0; nz = qx > qz ? 0 : Math.sign(dz); }
      else { nx = Math.max(qx, 0) * Math.sign(dx) / (out || 1); nz = Math.max(qz, 0) * Math.sign(dz) / (out || 1); }
      const k = (7 - dist) * 1.4;
      aLatX += nx * k; aLatZ += nz * k;
      if (dist < 3.5) targetY = Math.max(targetY, c.top + 8);
    }
    if (wildHere) {
      // over the wild land: faster, following the ground at 60 to 120 m
      let g = 0;
      for (let d = 0; d <= 240; d += 40) g = Math.max(g, terrSurfAt(st.x + hx * d, st.z + hz * d));
      targetY = Math.max(0, g) + 90 + 30 * Math.sin(clock * 0.04);
      tSpeed = 30;
    }
  }
  yawCmd = clampv(yawCmd * auto + ux * 0.8, -1, 1);
  tSpeed *= st.speedMul;
  // the city paused: hover, and go forward only as far as the reader pushes (the view stays on what is picked)
  if (CITYP.on) tSpeed *= Math.max(0, uy);

  const spd = Math.hypot(st.vx, st.vz);
  const look = low ? 36 : Math.max(60, spd * 6);
  const sdx = low ? Math.cos(st.axisYaw) : hx, sdz = low ? Math.sin(st.axisYaw) : hz;
  const lats = low ? [-1, 0, 1] : [-5, 0, 5];
  let obst = 0;
  for (let d = 0; d <= look; d += 4) for (const l of lats) obst = Math.max(obst, heightAt(st.x + sdx * d - sdz * l, st.z + sdz * d + sdx * l, st.y));
  if (spd > 1) for (let d = 2; d <= 12; d += 2) obst = Math.max(obst, heightAt(st.x + st.vx / spd * d, st.z + st.vz / spd * d, st.y));
  st.dbgObst = obst;
  const floorAlt = Math.max(3, obst + (low ? 3.5 : 10));
  if (auto > 0.5) st.altBias *= 1 - 0.12 * dt;
  st.altBias = clampv(st.altBias + uy * 22 * dt - PINCH.s * 30 * dt, -80, 260);   // pinch: fingers apart dives
  targetY = Math.max(targetY + st.altBias, floorAlt);
  if (floorAlt - st.y > 15) tSpeed *= clampv(1 - (floorAlt - st.y) / 100, 0.3, 1);

  // yaw with angular inertia
  const yawAccMax = low ? 1.4 : 0.6;
  st.yawVel += clampv((yawCmd - st.yawVel) * 2.2, -yawAccMax, yawAccMax) * dt;
  st.yaw += (st.yawVel + fbm1(clock * 0.35, 97) * 0.03 * gust * (low ? 0.3 : 1)) * dt;
  hx = Math.cos(st.yaw); hz = Math.sin(st.yaw);

  // horizontal motion with mass: limited thrust, wind drag and gust turbulence
  let ax_ = (hx * tSpeed - st.vx) * 0.9, az_ = (hz * tSpeed - st.vz) * 0.9;
  const am = Math.hypot(ax_, az_);
  if (am > 4.5) { ax_ *= 4.5 / am; az_ *= 4.5 / am; }
  const turb = (low ? 0.35 : 1) * gust;
  ax_ += aLatX + (wind.x - st.vx) * 0.05 + fbm1(clock * 0.5, 94) * 0.9 * turb;
  az_ += aLatZ + (wind.z - st.vz) * 0.05 + fbm1(clock * 0.5, 104) * 0.9 * turb;
  st.vx += ax_ * dt; st.vz += az_ * dt;

  const vyDes = clampv((targetY - st.y) * 0.7, -7, 14);
  const urgent = floorAlt - st.y > 4;
  const ay = clampv((vyDes - st.vy) * 1.8, -4, urgent ? 12 : 6) + fbm1(clock * 0.6, 98) * 0.7 * turb;
  st.vy += ay * dt;
  st.x += st.vx * dt; st.y += st.vy * dt; st.z += st.vz * dt;
  // right stick left/right slides sideways
  if (PAD.lx) { st.x += -Math.sin(st.yaw) * PAD.lx * 14 * dt; st.z += Math.cos(st.yaw) * PAD.lx * 14 * dt; }
  const here = heightAt(st.x, st.z, st.y) + 2;
  if (st.y < here) { st.y += clock < (st.soft || 0) ? Math.min(here - st.y, 5 * dt) : (here - st.y) * Math.min(1, dt * 8); st.vy = Math.max(st.vy, 0); }

  // camera attitude: nose dips when accelerating, banks into turns, small gust wobble
  const spd2 = Math.max(4, Math.hypot(st.vx, st.vz));
  const lp = Math.min(1, dt * 2.5);
  st.aF += (ax_ * hx + az_ * hz - st.aF) * lp;
  st.aL += (ax_ * -hz + az_ * hx - st.aL) * lp;
  st.vyS += (st.vy - st.vyS) * lp;
  const pitchT = Math.atan2(st.vyS, spd2) * 0.45 - st.aF / 9.81 * 0.25 + (low ? 0.03 : -0.13) + uy * 0.12 + fbm1(clock * 0.8, 96) * 0.008 * gust;
  // the assist lets the horizon settle when you are cruising (a bank while turning, level again after)
  const rollT = (clampv(st.aL / 9.81 * 1.1, -0.35, 0.35) + fbm1(clock * 0.7, 99) * 0.012 * gust) * (1 - 0.6 * ASSIST.level);
  // critically damped springs: the view eases in and out instead of snapping
  const wp = 2.0, wr = 2.4;
  st.pv += (wp * wp * (pitchT - st.pitch) - 2 * wp * st.pv) * dt; st.pitch += st.pv * dt;
  st.rv += (wr * wr * (rollT - st.roll) - 2 * wr * st.rv) * dt; st.roll += st.rv * dt;

  todT = Math.min(1, todT + dt / 5);
  todAuto += dt;
  if (todAuto > 110) nextTod();
}

function cameraVectors() {
  // the camera assist (assist.js) turns the view, never the drone
  const yaw = st.yaw + ASSIST.ay, pitch = st.pitch + ASSIST.ap;
  const cp = Math.cos(pitch);
  const f = [Math.cos(yaw) * cp, Math.sin(pitch), Math.sin(yaw) * cp];
  const r = norm3([-f[2], 0, f[0]]);
  const up = norm3([r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]);
  const c = Math.cos(st.roll), s = Math.sin(st.roll);
  return { f, r: [r[0] * c - up[0] * s, r[1] * c - up[1] * s, r[2] * c - up[2] * s], up: [up[0] * c + r[0] * s, up[1] * c + r[1] * s, up[2] * c + r[2] * s] };
}

function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

const SN = 1024, STS = 0.8, AIR_Y = 96;
// Per-frame events for the shader: searchlight beams from the nearest air taxis, smoke plumes, the holographic koi.
const EVN = new Float32Array(256);
const CHASE_Y = 64;
const WX = { rain: 0, wet: 0 };
let boState = null;
const koiAnchor = [0, 0];
let koiInit = false;
function computeEvents(tod, dt) {
  EVN.fill(0);
  const night = Math.min(1, Math.max(0, (tod.win - 0.25) / 0.8));
  const cands = [];
  const L3 = C * 3;
  for (let ax = 0; ax < 2; ax++) {
    const across0 = ax === 0 ? st.x : st.z, along0 = ax === 0 ? st.z : st.x;
    const li0 = Math.round(across0 / L3);
    for (let dl = -5; dl <= 5; dl++) {
      const li = li0 + dl, lid = li * 2 + ax;
      if (hsh(lid, 0, 80) >= 0.55) continue;
      const dir = hsh(lid, 0, 81) < 0.5 ? 1 : -1;
      const ph = hsh(lid, 0, 82) * 300;
      const k0 = Math.floor((along0 * dir - wclock * 22 + ph) / 90);
      for (let k = k0 - 4; k <= k0 + 4; k++) {
        if (hsh(lid, k, 83) >= 0.6 || hsh(lid, k, 84) >= 0.5) continue;
        const al = ((k + 0.5) * 90 + wclock * 22 - ph) * dir;
        const x = ax === 0 ? li * L3 : al, z = ax === 0 ? al : li * L3;
        const hy = AIR_Y - 2 + 4 * ax, dc2 = (x - st.x) ** 2 + (hy - st.y) ** 2 + (z - st.z) ** 2;
        const y = hy + 6 * Math.exp(-dc2 / 400) + 0.25 * Math.sin(wclock * 0.9 + k) - 0.7;
        const d = Math.hypot(x - st.x, z - st.z, y - st.y);
        if (d < 450) cands.push([d, x, y, z, k + lid * 17]);
      }
    }
  }
  cands.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < Math.min(4, cands.length); i++) {
    const [d, x, y, z, sd] = cands[i];
    EVN.set([x, y, z, night * (1 - d / 450)], i * 4);
    const dv = norm3([Math.sin(wclock * 0.45 + sd) * 0.45, -1, Math.cos(wclock * 0.37 + sd * 1.3) * 0.45]);
    EVN.set([dv[0], dv[1], dv[2], 0.09], 16 + i * 4);
  }
  const cx0 = Math.floor(st.x / C), cz0 = Math.floor(st.z / C), sm = [];
  for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) {
    const c = cellAt(cx0 + i, cz0 + j);
    if (c.typ === 9 && c.v < 0.22) {
      for (const sx of [-4, 4]) { const x = (cx0 + i + 0.5) * C + sx, z = (cz0 + j + 0.5) * C; sm.push([Math.hypot(x - st.x, z - st.z) * 0.7, x, c.h, z]); }
      continue;
    }
    if (!(c.fl & 512)) continue;
    const side = Math.floor(hsh(wrapS(cx0 + i), wrapS(cz0 + j), 59) * 4);
    const bx = (cx0 + i + 0.5) * C + c.offx, bz = (cz0 + j + 0.5) * C + c.offz;
    const x = side === 0 ? bx + c.wx + 0.3 : side === 1 ? bx - c.wx - 0.3 : bx;
    const z = side === 2 ? bz + c.wz + 0.3 : side === 3 ? bz - c.wz - 0.3 : bz;
    sm.push([Math.hypot(x - st.x, z - st.z), x, Math.floor(c.h * 0.45 / 3.5) * 3.5 + 1.9, z]);
  }
  sm.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < Math.min(4, sm.length); i++) if (sm[i][0] < 500) EVN.set([sm[i][1], sm[i][2], sm[i][3], 1], 32 + i * 4);
  if (!koiInit) { koiAnchor[0] = st.x; koiAnchor[1] = st.z; koiInit = true; }
  koiAnchor[0] += (st.x - koiAnchor[0]) * Math.min(1, dt * 0.03);
  koiAnchor[1] += (st.z - koiAnchor[1]) * Math.min(1, dt * 0.03);
  const kv = Math.sin(wclock * 0.013 + 1.0);
  if (kv > 0.2) {
    const a = wclock * 0.035;
    EVN.set([koiAnchor[0] + Math.cos(a) * 150, 120 + 10 * Math.sin(wclock * 0.1), koiAnchor[1] + Math.sin(a) * 150, 80], 48);
    EVN.set([-Math.sin(a), 0.04, Math.cos(a), Math.min(1, (kv - 0.2) * 4)], 52);
  }
  // advertising blimp on a wide circle around the same slowly following anchor, kept clear of the camera
  const ba = wclock * 0.01 + 2.0;
  let bp = [koiAnchor[0] + Math.cos(ba) * 260, 165 + 8 * Math.sin(wclock * 0.05), koiAnchor[1] + Math.sin(ba) * 260];
  const bd = Math.hypot(bp[0] - st.x, bp[1] - st.y, bp[2] - st.z);
  if (bd < 90) { const k = 90 / Math.max(bd, 1); bp = [st.x + (bp[0] - st.x) * k, st.y + (bp[1] - st.y) * k, st.z + (bp[2] - st.z) * k]; }
  EVN.set([bp[0], bp[1], bp[2], 32], 56);
  EVN.set([-Math.sin(ba), 0, Math.cos(ba), 1], 60);
  // skyboats on fixed routes: one line of [x, y, z, half-length] at 144, one of [heading, kind] at 176
  skyboats(wclock);
  // district blackout every few minutes near the camera
  const bcy = 150, bk = Math.floor(wclock / bcy), bt = wclock - bk * bcy;
  if (bt >= 50 && bt <= 78 && hsh(bk, 3, 160) < 0.75) {
    if (!boState || boState.k !== bk) boState = { k: bk, x: st.x + (hsh(bk, 4, 161) - 0.5) * 300, z: st.z + (hsh(bk, 5, 162) - 0.5) * 300, r: 140 + 120 * hsh(bk, 6, 163) };
    let amt = 1;
    if (bt < 53) amt = hsh(bk, Math.floor(bt * 14), 164) < 0.55 ? 1 : 0;
    else if (bt > 74) amt = hsh(bk, Math.floor(bt * 10), 165) < 0.5 ? 1 : 0.3;
    EVN.set([boState.x, boState.z, boState.r, amt * 0.92], 64);
  } else boState = null;
  // a nearby aerial chase: the police spinner's searchlight holds the fugitive
  for (let ax = 0; ax < 2; ax++) {
    const across0 = ax === 0 ? st.x : st.z, along0 = ax === 0 ? st.z : st.x;
    const li0 = Math.round(across0 / BIG);
    for (let dl = -2; dl <= 2; dl++) {
      const li = li0 + dl, lid = li * 2 + ax;
      if (hsh(lid, 5, 101) >= 0.5) continue;
      const dir = hsh(lid, 5, 102) < 0.5 ? 1 : -1, ph = hsh(lid, 5, 103) * 2600;
      const k0 = Math.floor((along0 * dir - wclock * 40 + ph) / 2600);
      for (let k = k0 - 1; k <= k0 + 1; k++) {
        if (hsh(lid, k, 104) >= 0.8) continue;
        const cen = ((k + 0.5) * 2600 + wclock * 40 - ph) * dir;
        const pos = (lc) => {
          const wa = cen + lc * dir, lat = 1.8 * Math.sin(wa * 0.03 + lid), y = CHASE_Y + 5 * ax + 1.2 * Math.sin(wa * 0.017 + lid * 2);
          return ax === 0 ? [li * BIG + lat, y, wa] : [wa, y, li * BIG + lat];
        };
        const pol = pos(-8), fug = pos(8);
        if (Math.hypot(pol[0] - st.x, pol[2] - st.z) < 700) {
          const dv = norm3([fug[0] - pol[0], fug[1] - pol[1] - 1.5, fug[2] - pol[2]]);
          EVN.set([pol[0], pol[1] - 0.6, pol[2], Math.max(night, 0.3)], 0);
          EVN.set([dv[0], dv[1], dv[2], 0.035], 16);
          return;
        }
      }
    }
  }
}
// Sky and world events that give the place character: aurora nights, rainbows after showers, shooting stars,
// fireworks over the neon districts, launches from spaceport pads, balloons over the wild land, a lighthouse beam.
const EX = { rain0: 0, rainbow: 0, neon: 0.3, neonT: 0.3, neonScan: 0, meteor: null, meteorNext: 6, fw: null, fwNext: 25, launch: null, launchNext: 30, sc: null, pads: [], lhs: [] };
function hueRGB(h) { return [0, 2, 1].map((k) => Math.min(1, Math.max(0, Math.abs(((h * 6 + k * 2) % 6) - 3) - 1))); }
function dirFrom(a, e) { return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; }
function computeExtras(tod, dt) {
  const night = Math.min(1, Math.max(0, (tod.win - 0.25) / 0.8));
  const day = sstep(0.02, 0.2, tod.sun[1]) * (1 - night);
  for (const o of [75, 83, 87, 91, 107, 111, 115, 119]) EVN[o] = -1;
  EVN.fill(0, 68, 75);
  // aurora on about two nights in five
  const ak = Math.floor(wclock / 330), at = wclock - ak * 330;
  EVN[68] = night * (hsh(ak, 1, 170) < 0.4 ? 1 : 0) * sstep(0, 20, at) * (1 - sstep(300, 330, at));
  // a rainbow for about a minute after a daytime shower
  if (EX.rain0 > 0.3 && WX.rain <= 0.3) EX.rainbow = 1;
  EX.rain0 = WX.rain;
  EX.rainbow = Math.max(0, EX.rainbow - dt / 70);
  EVN[69] = EX.rainbow * day;
  // neon smog follows the share of neon and Chinatown blocks around the camera
  const cx0 = Math.floor(st.x / C), cz0 = Math.floor(st.z / C);
  if ((EX.neonScan -= dt) <= 0) {
    EX.neonScan = 1;
    let n = 0;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const c = cellAt(cx0 + i * 3, cz0 + j * 3); const z = (c.fl >> 15) & 7; if (!c.wild && (z === 1 || z === 3)) n++; }
    EX.neonT = n / 81;
  }
  EX.neon += (EX.neonT - EX.neon) * Math.min(1, dt * 0.5);
  EVN[70] = 0.2 + 1.1 * EX.neon;
  EVN[71] = WX.frost || 0.3;
  if (!EX.skyFor || EX.skyFor !== NAV.site) { EX.sky = skyGeometry(); EX.skyFor = NAV.site; }
  const g = EX.sky;
  EVN.set([g.sat[0], g.sat[1], g.sat[2], g.satR], 120); EVN.set([g.ringN[0], g.ringN[1], g.ringN[2], g.satD], 124);
  EVN.set([g.moonA.dir[0], g.moonA.dir[1], g.moonA.dir[2], g.moonA.r], 128); EVN.set([g.moonB.dir[0], g.moonB.dir[1], g.moonB.dir[2], g.moonB.r], 132);
  // shooting stars
  if (night > 0.5) {
    if (!EX.meteor && wclock > EX.meteorNext) {
      const a = Math.random() * 6.283, e = 0.35 + Math.random() * 0.45, s = Math.random() < 0.5 ? -1 : 1;
      EX.meteor = { A: dirFrom(a, e), B: dirFrom(a + s * (0.2 + Math.random() * 0.3), e - 0.08 - Math.random() * 0.15), t0: wclock, dur: 0.7 + Math.random() * 0.9 };
    }
    if (EX.meteor) {
      const m = EX.meteor, age = wclock - m.t0;
      if (age > m.dur) { EX.meteor = null; EX.meteorNext = wclock + 5 + Math.random() * 18; }
      else { EVN.set([...m.A, age], 72); EVN.set([...m.B, m.dur], 76); }
    }
  }
  // fireworks: a show of about half a minute over a neon or Chinatown block ahead, every couple of minutes
  if (night > 0.6) {
    if (!EX.fw && wclock > EX.fwNext) {
      const hx = Math.cos(st.yaw), hz = Math.sin(st.yaw);
      for (let k = 0; k < 16 && !EX.fw; k++) {
        const d = 250 + Math.random() * 350, a = (Math.random() - 0.5) * 1.3;
        const x = st.x + (hx * Math.cos(a) - hz * Math.sin(a)) * d, z = st.z + (hz * Math.cos(a) + hx * Math.sin(a)) * d;
        const c = cellAt(Math.floor(x / C), Math.floor(z / C)), zn = (c.fl >> 15) & 7;
        if (!c.wild && (zn === 1 || zn === 3)) EX.fw = { x, z, t0: wclock, b: [], slot: 0, nextB: wclock };
      }
      EX.fwNext = wclock + (EX.fw ? 120 : 15);
    }
    if (EX.fw) {
      const f = EX.fw;
      if (wclock - f.t0 > 32) EX.fw = null;
      else {
        if (wclock > f.nextB) {
          f.slot = (f.slot + 1) % 3;
          f.b[f.slot] = { x: f.x + (Math.random() - 0.5) * 160, y: 170 + Math.random() * 90, z: f.z + (Math.random() - 0.5) * 160, t0: wclock, col: hueRGB(Math.random()), r: 35 + Math.random() * 35 };
          audioBang([f.b[f.slot].x, f.b[f.slot].y, f.b[f.slot].z], false);
          f.nextB = wclock + 0.8 + Math.random() * 0.8;
        }
        for (let i = 0; i < 3; i++) {
          const b = f.b[i];
          if (!b || wclock - b.t0 > 3.2) continue;
          EVN.set([b.x, b.y, b.z, wclock - b.t0], 80 + i * 4);
          EVN.set([b.col[0] * 1.2 + 0.2, b.col[1] * 1.2 + 0.2, b.col[2] * 1.2 + 0.2, b.r], 92 + i * 4);
        }
      }
    }
  }
  // scan the blocks within 1 km, a few hundred per frame, for launch pads and lighthouses
  if (!EX.sc || EX.sc.i >= 6561) {
    if (EX.sc) { EX.pads = EX.sc.pads; EX.lhs = EX.sc.lhs; }
    EX.sc = { cx: cx0, cz: cz0, i: 0, pads: [], lhs: [] };
  }
  for (let n = 0; n < 300 && EX.sc.i < 6561; n++, EX.sc.i++) {
    const cx = EX.sc.cx + (EX.sc.i % 81) - 40, cz = EX.sc.cz + Math.floor(EX.sc.i / 81) - 40;
    const w0 = wrapS(cx), z0 = wrapS(cz);
    const o = computeBase(w0, z0, true);
    if (o.typ === 10 && o.v >= 0.28 && o.v < 0.43) EX.sc.pads.push([(cx + 0.5) * C, (cz + 0.5) * C]);
    else if (o.wild && hsh(w0, z0, 400) <= 0.0025) {
      const f = baseAt(w0, z0);
      if (f.typ === 14 && f.egg === 1) EX.sc.lhs.push([(cx + 0.5) * C, f.h + 23.5, (cz + 0.5) * C]);
    }
  }
  // a rocket launch every few minutes from the nearest empty pad
  if (!EX.launch && wclock > EX.launchNext && EX.pads.length) {
    let best = null, bd = 1e18;
    for (const p of EX.pads) { const d = (p[0] - st.x) ** 2 + (p[1] - st.z) ** 2; if (d < bd) { bd = d; best = p; } }
    EX.launch = { x: best[0], z: best[1], t0: wclock };
    audioBang([best[0], 0, best[1]], true);
    EX.launchNext = wclock + 170 + Math.random() * 120;
  }
  if (EX.launch) {
    const age = wclock - EX.launch.t0;
    if (age > 95) EX.launch = null;
    else EVN.set([EX.launch.x, 0.5, EX.launch.z, age], 104);
  }
  // hot-air balloons drifting over the wild land by day
  if (day > 0.05) {
    const G = 1248, gx0 = Math.floor(st.x / G), gz0 = Math.floor(st.z / G), bl = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gi = gx0 + i, gj = gz0 + j, hi = wrapN(gi, 16), hj = wrapN(gj, 16);
      if (hsh(hi, hj, 175) > 0.55) continue;
      const ax = (gi + 0.5) * G + Math.sin(wclock / 210 + hi) * 300, az = (gj + 0.5) * G + Math.cos(wclock / 170 + hj) * 300;
      if (cityDist(ax, az) < cityR(ax, az) + 200) continue;
      const y = Math.max(0, terrSurfAt(ax, az)) + 150 + 40 * Math.sin(wclock / 60 + hi * 3);
      bl.push([Math.hypot(ax - st.x, az - st.z), ax, y, az, hsh(hi, hj, 176)]);
    }
    bl.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(3, bl.length); i++) if (bl[i][0] < 2500) EVN.set([bl[i][1], bl[i][2], bl[i][3], bl[i][4]], 108 + i * 4);
  }
  // the lighthouse beam sweeps at night
  if (night > 0.2 && EX.lhs.length) {
    let best = null, bd = 1e18;
    for (const p of EX.lhs) { const d = (p[0] - st.x) ** 2 + (p[2] - st.z) ** 2; if (d < bd) { bd = d; best = p; } }
    if (bd < 1500 * 1500) {
      const a = wclock * 0.8;
      EVN.set([best[0], best[1], best[2], 1.5 + 0.5 * night], 12);
      EVN.set([Math.cos(a), -0.015, Math.sin(a), 0.012], 28);
    }
  }
}

// Rain showers every few minutes; streets stay wet for a while afterwards and low districts flood.
function updateWeather(dt) {
  const cyc = 260, tau = (wclock + 150) % cyc, k = Math.floor((wclock + 150) / cyc);
  WX.rain = sstep(0, 12, tau) * (1 - sstep(85, 100, tau)) * (0.55 + 0.45 * hsh(k, 7, 150));
  if (todIdx === 3) WX.rain = Math.max(WX.rain, 0.85 * sstep(0, 1, todT));
  // weather set by a story or from the developer menu overrides the cycle
  if (WX.forced !== undefined && WX.forced !== null) WX.rain = WX.forced;
  // a passing snow squall
  if (DIR.squall > 0) WX.rain = Math.max(WX.rain, 0.9 * Math.min(1, DIR.squall * 3));
  WX.wet = Math.min(1, Math.max(0, WX.wet + dt * (WX.rain * 0.06 - (1 - WX.rain) * 0.012)));
  // snow cover: settles over a couple of minutes of steady snowfall, melts away over five or so after it stops
  WX.cover = Math.min(1, Math.max(0, (WX.cover || 0) + dt * (WX.rain > 0.15 ? 0.012 * WX.rain : -0.0035)));
  if (WX.coverForced !== undefined) WX.cover = WX.coverForced;
  // frost builds during snowfall and fades slowly
  WX.frost = Math.min(WX.forced !== undefined && WX.forced !== null ? 0.5 : 1, Math.max(0.2, (WX.frost || 0.3) + dt * (WX.rain * 0.05 - (1 - WX.rain) * 0.006)));
}
const smaps = [0, 1].map(() => ({ gen: 0, key: "", valid: null, done: false, lx: [1, 0, 0], ly: [0, 1, 0], lz: [0, 1, 0] }));
let smActive = -1, smPending = -1, smGen = 0;
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function shadowDir() {
  let d = norm3(presets[todIdx].sun);
  if (d[1] < 0.25) { const h = Math.hypot(d[0], d[2]); const k = Math.sqrt(1 - 0.0625) / h; d = [d[0] * k, 0.25, d[2] * k]; }
  return d;
}
function smSetup(S, L, key) {
  smGen = smGen % 15 + 1;
  S.key = key; S.gen = smGen; S.valid = null; S.done = false;
  S.lz = L; S.lx = norm3([L[2], 0, -L[0]]); S.ly = cross3(L, S.lx);
}
// Texels of map S to (re)compute this frame: new strips as the drone moves, plus a budgeted fill.
function smRects(S, budgetRows) {
  const cam = [st.x, st.y, st.z];
  const cu = Math.floor(dot3(cam, S.lx) / STS), cv = Math.floor(dot3(cam, S.ly) / STS);
  const W = { u0: cu - SN / 2, u1: cu + SN / 2, v0: cv - SN / 2, v1: cv + SN / 2 };
  const rects = [];
  let V = S.valid;
  if (V) {
    V = { u0: Math.max(V.u0, W.u0), u1: Math.min(V.u1, W.u1), v0: Math.max(V.v0, W.v0), v1: Math.min(V.v1, W.v1) };
    if (V.u0 >= V.u1 || V.v0 > V.v1) V = null;
  }
  if (!V) V = { u0: W.u0, u1: W.u1, v0: cv, v1: cv };
  const h = V.v1 - V.v0;
  if (h > 0) {
    if (V.u0 > W.u0) rects.push([W.u0, V.v0, V.u0 - W.u0, h]);
    if (V.u1 < W.u1) rects.push([V.u1, V.v0, W.u1 - V.u1, h]);
  }
  V.u0 = W.u0; V.u1 = W.u1;
  let rows = Math.max(0, Math.floor((budgetRows * SN - rects.reduce((a, r) => a + r[2] * r[3], 0)) / SN));
  let up = true;
  while (rows > 0 && (V.v0 > W.v0 || V.v1 < W.v1) && rects.length < 6) {
    if ((up || V.v0 <= W.v0) && V.v1 < W.v1) { const k = Math.min(rows, W.v1 - V.v1, 32); rects.push([W.u0, V.v1, SN, k]); V.v1 += k; rows -= k; }
    else if (V.v0 > W.v0) { const k = Math.min(rows, V.v0 - W.v0, 32); rects.push([W.u0, V.v0 - k, SN, k]); V.v0 -= k; rows -= k; }
    up = !up;
  }
  S.valid = V;
  S.done = V.v0 <= W.v0 && V.v1 >= W.v1;
  return rects;
}
// Is the camera inside (or within a margin of) any proxy box? Then rays must start at the camera.
const ZONE_NAMES = ["Financial core", "Neon strip", "Old town", "Chinatown", "Industrial works", "Spaceport", "Dorms", "Crystal gardens"];
function placeLabel() {
  const n = placeName();
  if (NAV.site.id !== "home" || st.mode !== "low") return n;
  const cx = Math.floor(st.x / C), cz = Math.floor(st.z / C), c = cellAt(cx, cz);
  return c.wild ? n : streetName(cx * 131 + cz * 7) + ", " + n;
}
function placeName() {
  if (NAV.site.id !== "home") return NAV.siteName;
  const c = cellAt(Math.floor(st.x / C), Math.floor(st.z / C));
  if (!c.wild) return ZONE_NAMES[(c.fl >> 15) & 7];
  const t = terrainAt(st.x, st.z);
  if (t[1] > t[0]) return t[1] > 0.5 ? "Ligeia marsh" : "Kraken Mare";
  const w = biomeW(t[2], t[3]);
  if (w.mnt > 0.5) return "Xanadu ice highlands";
  if (w.des * w.mid > 0.4) return oasisAt(st.x, st.z)[0] < 150 ? "Warm spring" : "Shangri-La dunes";
  if (w.bad * w.mid > 0.4) return "Tholin badlands";
  if (w.swp * w.mid > 0.4) return "Ligeia marsh";
  return "Glowwoods";
}
function camInsideProxy() {
  const cx0 = Math.floor(st.x / C), cz0 = Math.floor(st.z / C), m = 1.5, FOOTJ = 9.6;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const c = cellAt(cx0 + i, cz0 + j);
    const top = Math.max(c.top, c.treeTop);
    if (top <= 0 || st.y > top + 0.5 + m) continue;
    const cx = (cx0 + i + 0.5) * C, cz = (cz0 + j + 0.5) * C;
    const ext = (c.treeTop > 0 || (c.fl & 30720) || ((c.fl >> 15) & 7) === 3 || c.typ === 14) ? HALF : FOOTJ;
    if (Math.abs(st.x - cx) < ext + m && Math.abs(st.z - cz) < ext + m) return true;
  }
  const bx = Math.floor(st.x / BIG), bz = Math.floor(st.z / BIG);
  const gw = hiveHas(bx, bz) || fabHas(bx, bz) ? 104 : 84;
  const gh = fabHas(bx, bz) ? fabTopAt(st.x - (bx + 0.5) * BIG, st.z - (bz + 0.5) * BIG) : giantH(bx, bz);
  if (giantHas(bx, bz) && Math.abs(st.x - (bx + 0.5) * BIG) < gw && Math.abs(st.z - (bz + 0.5) * BIG) < gw && st.y < gh + 10) return true;
  return false;
}

async function init() {
  const { device, format, compact } = bridge;
  const hasTS = device.features.has("timestamp-query");
  const ctx = canvas.getContext("webgpu");

  GPUREF.device = device;
  HEADS.device = bridge.sharedDevice;
  ctx.configure({ device: bridge.sharedDevice, format, alphaMode: "opaque" });

  const src = (id) => shaders[id];
  const common = src("wgsl-common");
  const F16 = "rgba16float";
  const VX = GPUShaderStage.VERTEX, FR = GPUShaderStage.FRAGMENT, CO = GPUShaderStage.COMPUTE;
  const uf = { sampleType: "unfilterable-float" };
  const bgl = (entries) => device.createBindGroupLayout({ entries });
  const pxBGL = bgl([{ binding: 0, visibility: VX | FR, buffer: { type: "uniform" } }, { binding: 1, visibility: VX, texture: uf }]);
  const scBGL = bgl([{ binding: 0, visibility: FR, buffer: { type: "uniform" } }, { binding: 1, visibility: FR, texture: uf },
    { binding: 2, visibility: FR, buffer: { type: "uniform" } }, { binding: 3, visibility: FR, texture: { sampleType: "uint" } },
    { binding: 6, visibility: FR, texture: uf }, { binding: 7, visibility: FR, texture: uf }, { binding: 8, visibility: FR, texture: uf },
    { binding: 11, visibility: FR, buffer: { type: "uniform" } }, { binding: 12, visibility: FR, buffer: { type: "uniform" } }, { binding: 21, visibility: FR, buffer: { type: "uniform" } }, { binding: 22, visibility: FR, buffer: { type: "uniform" } },
    { binding: 13, visibility: FR, texture: uf }, { binding: 14, visibility: FR, texture: uf }, { binding: 15, visibility: FR, texture: uf }]);
  const shBGL = bgl([{ binding: 0, visibility: CO, buffer: { type: "uniform" } }, { binding: 1, visibility: CO, texture: uf },
    { binding: 2, visibility: CO, buffer: { type: "uniform" } }, { binding: 4, visibility: CO, storageTexture: { access: "write-only", format: "rg32uint" } },
    { binding: 5, visibility: CO, buffer: { type: "uniform", hasDynamicOffset: true } }, { binding: 7, visibility: CO, texture: uf }, { binding: 8, visibility: CO, texture: uf },
    { binding: 12, visibility: CO, buffer: { type: "uniform" } }]);
  const trBGL = bgl([{ binding: 0, visibility: CO, buffer: { type: "uniform" } }, { binding: 1, visibility: CO, texture: uf }, { binding: 13, visibility: CO, texture: uf },
    { binding: 9, visibility: CO, storageTexture: { access: "write-only", format: "rgba32float" } },
    { binding: 10, visibility: CO, storageTexture: { access: "write-only", format: "rgba32float" } }]);
  const sto = (b) => ({ binding: b, visibility: CO, storageTexture: { access: "write-only", format: "rgba32float" } });
  const tbBGL = bgl([{ binding: 0, visibility: CO, buffer: { type: "uniform" } }, sto(16), { binding: 20, visibility: CO, buffer: { type: "uniform" } }]);
  const bandLayout = { binding: 19, visibility: CO, buffer: { type: "uniform" } };
  const mbBGL = bgl([bandLayout, { binding: 13, visibility: CO, texture: uf }, { binding: 14, visibility: CO, texture: uf }, sto(18)]);
  const mdBGL = bgl([bandLayout, { binding: 17, visibility: CO, texture: uf }, sto(18)]);
  const pl = (b) => device.createPipelineLayout({ bindGroupLayouts: [b] });
  // ---------- shaders and pipelines, with a lighter scene for drivers that can't build the full one ----------
  // Some phone GPU drivers (seen on Android Vulkan: VK_ERROR_INITIALIZATION_FAILED) give up on the very large scene
  // shader. Then we retry with the optional effects stubbed out, and failing that offer the compact WebGPU path.
  const gpuInfo = bridge.adapter;
  const forceLite = !compact && bridge.lite;
  // replace a function's body with a stub, by matching its braces
  const stubFn = (code, name, body) => {
    const i = code.indexOf("\nfn " + name + "(");
    if (i < 0) return code;
    let j = code.indexOf("{", code.indexOf(")", i));
    let depth = 0, k = j;
    for (; k < code.length; k++) { if (code[k] === "{") depth++; else if (code[k] === "}") { depth--; if (depth === 0) break; } }
    return code.slice(0, j) + "{ " + body + " }" + code.slice(k + 1);
  };
  const liteScene = (code) => {
    for (const f of ["tubesFx", "flockFx", "propsFx", "holoFx"]) code = stubFn(code, f, "return colIn;");
    code = stubFn(code, "propSDF", "return vec2f(1e5, 0.0);");
    code = stubFn(code, "mantaSDF", "return 1e5;");
    code = stubFn(code, "eggSDF", "return 1e5;");
    code = stubFn(code, "adScreenUV", "return vec4f(1e5, 0.0, 0.0, 0.0);");
    // and the moving city and set pieces: sky events, the koi, walkers, traffic, the spaceport and the works
    code = stubFn(code, "skyExtras", "return colIn;");
    code = stubFn(code, "koiFx", "return vec3f(0.0);");
    code = stubFn(code, "pedQ", "return vec4f(1e5, 0.0, 0.0, 0.0);");
    code = stubFn(code, "laneQ", "var r: CarQ; r.d = 1e5; r.la = 0.0; r.lat = 0.0; r.seed = 0; r.ok = 0.0; r.kind = 0; r.yb = 0.0; return r;");
    code = stubFn(code, "spaceportSDF", "return vec2f(1e5, 0.0);");
    code = stubFn(code, "industrialSDF", "return vec2f(1e5, 0.0);");
    code = stubFn(code, "facadeFx", "");
    return code;
  };
  async function buildAll(lite) {
    const named = (name, pr) => pr.catch((e) => { const err = new Error((e && e.message) || String(e)); err.pipeline = name; throw err; });
    if (bridge.closed) throw Error("This visit ended");
    bridge.preparing("City");
    const sceneMod = device.createShaderModule({ label: lite ? "scene (lite)" : "scene", code: common + (lite ? liteScene(src("wgsl-scene")) : src("wgsl-scene")) + src("wgsl-rooms-off") + src("wgsl-compact") });
    const postMod = device.createShaderModule({ label: "post", code: common + src("wgsl-post") });
    const spaceMod = device.createShaderModule({ label: "space", code: common + src("wgsl-space") });
    for (const [name, mod] of [["scene", sceneMod], ["post", postMod], ["space", spaceMod]]) {
      const info = await mod.getCompilationInfo();
      const errs = info.messages.filter((x) => x.type === "error");
      if (errs.length) { const err = new Error(errs.map((x) => x.lineNum + ":" + x.linePos + " " + x.message).join("\n")); err.pipeline = name + " shader"; err.compile = true; throw err; }
    }
    const mk = (label, module, entryPoint, fmt, layout = "auto") => named(label, device.createRenderPipelineAsync({
      label, layout, vertex: { module, entryPoint: "vs" }, fragment: { module, entryPoint, targets: [{ format: fmt }] }, primitive: { topology: "triangle-list" },
    }));
    // the engine's depth convention (src/engine/depth.js, passed in by src/expedition.js): reversed Z in float depth
    const mkProxy = (vsName) => named("proxy " + vsName, device.createRenderPipelineAsync({
      label: "proxy " + vsName, layout: pl(pxBGL), vertex: { module: sceneMod, entryPoint: vsName, constants: { PX_REVERSED_Z: bridge.depth.reversed ? 1 : 0 } }, fragment: { module: sceneMod, entryPoint: "fsProxy", targets: [{ format: "r32float" }] },
      primitive: { topology: "triangle-list", cullMode: "none" }, depthStencil: { format: bridge.depth.format, depthWriteEnabled: true, depthCompare: bridge.depth.compare },
    }));
    const mkC = (label, layout, module, entryPoint, constants) => named(label, device.createComputePipelineAsync({ label, layout, compute: { module, entryPoint, constants } }));
    if (globalThis.__failFull && !lite) { const err = new Error("CreateGraphicsPipelines failed with VK_ERROR_INITIALIZATION_FAILED (simulated)"); err.pipeline = "scene"; throw err; }
    const [pScene, pTaa, pDown, pBH, pBV, pComp, pProxyC, pProxyG, pShadow, pTree] = await Promise.all([
      mk("scene", sceneMod, compact ? "compactCity" : "scene", F16, pl(scBGL)), mk("taa", postMod, "taa", F16), mk("bloom", postMod, "bloomDown", F16), mk("blur h", postMod, "blurH", F16), mk("blur v", postMod, "blurV", F16), mk("composite", postMod, "comp", format),
      compact ? null : mkProxy("vsCell"), compact ? null : mkProxy("vsGiant"),
      compact ? null : mkC("shadows", pl(shBGL), sceneMod, "shadowBuild", { NO_DYN: 1 }), compact ? null : mkC("trees", pl(trBGL), sceneMod, "treeBuild"),
    ]);
    const spBGL = bgl([{ binding: 0, visibility: VX | FR, buffer: { type: "uniform" } }, { binding: 1, visibility: FR, buffer: { type: "uniform" } }]);
    if (bridge.closed) throw Error("This visit ended");
    bridge.preparing("Orbit");
    const pSpace = await named("space", device.createRenderPipelineAsync({
      label: "space", layout: pl(spBGL), vertex: { module: spaceMod, entryPoint: "vs" },
      fragment: { module: spaceMod, entryPoint: "space", targets: [{ format: F16, blend: { color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" }, alpha: { srcFactor: "zero", dstFactor: "one", operation: "add" } } }] },
      primitive: { topology: "triangle-list" },
    }));
    if (bridge.closed) throw Error("This visit ended");
    bridge.preparing("Terrain");
    const [pTerr, pMipB, pMipD] = await Promise.all([
      mkC("terrain", pl(tbBGL), sceneMod, "terrBuild"), mkC("terrain mip base", pl(mbBGL), sceneMod, "mipBase"), mkC("terrain mip", pl(mdBGL), sceneMod, "mipDown"),
    ]);
    return { sceneMod, postMod, spaceMod, pScene, pTaa, pDown, pBH, pBV, pComp, pProxyC, pProxyG, pShadow, pTree, spBGL, pSpace, pTerr, pMipB, pMipD, lite };
  }
  let PL = null;
  const describe = (e) => "Pipeline: " + (e.pipeline || "unknown") + (gpuInfo ? "\nGPU: " + gpuInfo : "") + "\n" + ((e && e.message) || e);
  try { PL = await buildAll(forceLite); }
  catch (e1) {
    if (forceLite || e1.compile) { startFallback("This device's graphics driver could not build the city's shaders", describe(e1)); return; }
    console.warn("The full pipelines failed; trying the lighter ones. " + describe(e1));
    try { PL = await buildAll(true); }
    catch (e2) { startFallback("This device's graphics driver could not build the city's shaders", describe(e2) + "\n(The full version failed first: " + describe(e1) + ")"); return; }
  }
  if (bridge.closed) return;
  const { sceneMod, postMod, spaceMod, pScene, pTaa, pDown, pBH, pBV, pComp, pProxyC, pProxyG, pShadow, pTree, spBGL, pSpace, pTerr, pMipB, pMipD } = PL;
  if (PL.lite && !forceLite) setTimeout(() => showHint("Lighter graphics for this device.", 6000), 1500);
  // The venues' rooms are their own pipelines, one per place, built after the city is on screen: in the city's
  // pipeline they doubled its build time. ROOM_K picks the place, so each build compiles one room. Until a room's
  // pipeline is ready the city's pass draws a dark frame there. Why: the drift-city skill, "Rooms have their own pipelines".
  const ROOMP = { mod: null, ready: {}, pending: {}, failed: {}, ms: {}, queue: [] };
  const roomDispatch = () => "fn rmPlaceMap(q: vec3f) -> vec2f {\n  switch ROOM_K {\n" +
    ROOMS.map((r) => `    case ${r.kind}: { return ${r.map}(q); }\n`).join("") + "    default: { return vec2f(1e5, 0.0); }\n  }\n}\n";
  function roomModule() {
    if (ROOMP.mod) return ROOMP.mod;
    const sc = PL.lite ? liteScene(src("wgsl-scene")) : src("wgsl-scene");
    const places = [...new Set(ROOMS.map((r) => r.wgsl))].map((w) => src("wgsl-room-" + w)).join("\n");
    ROOMP.mod = device.createShaderModule({ label: "rooms", code: common + sc + src("wgsl-rooms") + places + roomDispatch() });
    ROOMP.mod.getCompilationInfo().then((info) => {
      const errs = info.messages.filter((x) => x.type === "error");
      if (errs.length) { ROOMP.error = errs.map((x) => x.lineNum + ":" + x.linePos + " " + x.message).join("\n"); console.error("rooms shader: " + ROOMP.error); }
    });
    return ROOMP.mod;
  }
  function roomPipe(kind) {
    if (ROOMP.ready[kind] || ROOMP.pending[kind] || ROOMP.failed[kind]) return ROOMP.ready[kind] || null;
    const t0 = performance.now();
    ROOMP.pending[kind] = device.createRenderPipelineAsync({
      label: "room " + kind, layout: pl(scBGL), vertex: { module: roomModule(), entryPoint: "vs" },
      fragment: { module: roomModule(), entryPoint: "roomScene", constants: { ROOM_K: kind }, targets: [{ format: F16 }] }, primitive: { topology: "triangle-list" },
    }).then((p) => { ROOMP.ready[kind] = p; ROOMP.ms[kind] = Math.round(performance.now() - t0); },
      (e) => { ROOMP.failed[kind] = (e && e.message) || String(e); console.error("room " + kind + " pipeline: " + ROOMP.failed[kind]); })
      .finally(() => { delete ROOMP.pending[kind]; roomWarm(); });
    return null;
  }
  // one build at a time, the room you are in (or going to) first, then the rest in ROOMS order
  function roomWarm() {
    if (bridge.closed || compact || Object.keys(ROOMP.pending).length) return;
    const V = NAV.visit, next = V && V.to && V.to.room;
    const k = [next, ...ROOMS.map((r) => r.kind)].find((x) => x && !ROOMP.ready[x] && !ROOMP.failed[x]);
    if (k) roomPipe(k);
  }
  // Titan physics (phys.wgsl): optional; without it the city runs as before
  let PHYS = null;
  try {
    if (bridge.closed) throw Error("This visit ended");
    bridge.preparing("Physics");
    const physMod = device.createShaderModule({ label: "phys", code: common + src("wgsl-phys") });
    const pinfo = await physMod.getCompilationInfo();
    if (pinfo.messages.some((x) => x.type === "error")) throw new Error(pinfo.messages.map((x) => x.lineNum + ": " + x.message).join("; "));
    const phBGL = bgl([{ binding: 0, visibility: CO, buffer: { type: "uniform" } }, { binding: 1, visibility: CO, texture: uf },
      { binding: 23, visibility: CO, buffer: { type: "storage" } }, { binding: 24, visibility: CO, buffer: { type: "uniform" } }]);
    const pdBGL = bgl([{ binding: 0, visibility: VX | FR, buffer: { type: "uniform" } }, { binding: 5, visibility: FR, texture: uf },
      { binding: 25, visibility: VX, buffer: { type: "read-only-storage" } }]);
    const [step, draw] = await Promise.all([
      device.createComputePipelineAsync({ label: "physics", layout: pl(phBGL), compute: { module: physMod, entryPoint: "physStep" } }),
      device.createRenderPipelineAsync({ label: "particles", layout: pl(pdBGL), vertex: { module: physMod, entryPoint: "physVs" },
        fragment: { module: physMod, entryPoint: "physFs", targets: [{ format, blend: { color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" }, alpha: { srcFactor: "zero", dstFactor: "one", operation: "add" } } }] },
        primitive: { topology: "triangle-list" } }),
    ]);
    PHYS = { step, draw, phBGL, pdBGL, n: compact ? 512 : 2048 };
    GPUREF.phys = PHYS;
  } catch (e) { console.warn("physics off:", e && e.message); }
  if (bridge.closed) return;
  bridge.gpu = { gpuInfo, lite: PL.lite, ROOMP, roomPipe };
  // start on the rooms once the city has drawn a few seconds; a venue you walk into sooner is built first
  setTimeout(roomWarm, 4000);

  const TU = GPUTextureUsage;
  const cellTex = device.createTexture({ size: [NC * 3, NC], format: "rgba32float", usage: TU.TEXTURE_BINDING | TU.COPY_DST });
  const treeA = device.createTexture({ size: compact ? [1, 1] : [384, 384], format: "rgba32float", usage: TU.STORAGE_BINDING | TU.TEXTURE_BINDING });
  const treeB = device.createTexture({ size: compact ? [1, 1] : [384, 384], format: "rgba32float", usage: TU.STORAGE_BINDING | TU.TEXTURE_BINDING });
  const shadowTex = [0, 1].map(() => device.createTexture({ size: compact ? [1, 1] : [SN, SN], format: "rg32uint", usage: TU.STORAGE_BINDING | TU.TEXTURE_BINDING }));
  const ubuf = device.createBuffer({ size: 272, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const spBuf = [0, 1].map(() => device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }));
  const rectBuf = device.createBuffer({ size: 256 * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const rectData = new Int32Array(64 * 12);
  const propBuf = device.createBuffer({ size: PROP_DATA.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const flockBuf = device.createBuffer({ size: FLOCK_DATA.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const evBuf = device.createBuffer({ size: 1024 + 3424, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  if (PHYS) {
    PHYS.buf = device.createBuffer({ size: PHYS.n * 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
    PHYS.ubuf = device.createBuffer({ size: 224, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    PHYS.u = new Float32Array(56);
    PHYS.bg = device.createBindGroup({ layout: PHYS.phBGL, entries: [{ binding: 0, resource: { buffer: ubuf } }, { binding: 1, resource: cellTex.createView() },
      { binding: 23, resource: { buffer: PHYS.buf } }, { binding: 24, resource: { buffer: PHYS.ubuf } }] });
  }
  // the whole world: terrain per block corner, distant blocks per block, and a max-height pyramid over both
  const NWJ = 768;
  const terrTex = device.createTexture({ size: [NWJ, NWJ], format: "rgba32float", usage: TU.STORAGE_BINDING | TU.TEXTURE_BINDING });
  const ffBTex = device.createTexture({ size: [NWJ, NWJ], format: "rgba32float", usage: TU.TEXTURE_BINDING | TU.COPY_DST });
  const ffMaxTex = device.createTexture({ size: [NWJ, NWJ], format: "rgba32float", mipLevelCount: 9, usage: TU.STORAGE_BINDING | TU.TEXTURE_BINDING });
  const geoBuf = device.createBuffer({ size: 832, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const terrBG = device.createBindGroup({ layout: tbBGL, entries: [{ binding: 0, resource: { buffer: ubuf } }, { binding: 16, resource: terrTex.createView() }, { binding: 20, resource: { buffer: geoBuf } }] });
  const mipPlan = bridge.createPyramidPlan();
  const mipTable = device.createBuffer({ size: mipPlan.rows.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const mipBinding = k => ({ binding: 19, resource: { buffer: mipTable, offset: k * mipPlan.stride * 4, size: 384 } });
  const mipBBG = device.createBindGroup({ layout: mbBGL, entries: [mipBinding(0), { binding: 13, resource: terrTex.createView() }, { binding: 14, resource: ffBTex.createView() },
    { binding: 18, resource: ffMaxTex.createView({ baseMipLevel: 0, mipLevelCount: 1 }) }] });
  const mipDBG = [];
  for (let k = 1; k < 9; k++) mipDBG.push(device.createBindGroup({ layout: mdBGL, entries: [mipBinding(k), { binding: 17, resource: ffMaxTex.createView({ baseMipLevel: k - 1, mipLevelCount: 1 }) },
    { binding: 18, resource: ffMaxTex.createView({ baseMipLevel: k, mipLevelCount: 1 }) }] }));
  function encodePyramid(enc, changed = 0) {
    if (changed) mipPlan.update(ffOrder, ffNext - changed, ffNext);
    else mipPlan.update();
    device.queue.writeBuffer(mipTable, 0, mipPlan.rows);
    const c = enc.beginComputePass();
    for (let k = 0; k < mipPlan.counts.length; k++) {
      if (k === 0) c.setPipeline(pMipB);
      if (k === 1) c.setPipeline(pMipD);
      c.setBindGroup(0, k ? mipDBG[k - 1] : mipBBG);
      c.dispatchWorkgroups(mipPlan.widths[k], mipPlan.counts[k]);
    }
    c.end();
  }
  const spaceBuf = device.createBuffer({ size: 640, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const spaceBG = device.createBindGroup({ layout: spBGL, entries: [{ binding: 0, resource: { buffer: ubuf } }, { binding: 1, resource: { buffer: spaceBuf } }] });
  const regU = new Float32Array(8);
  const geoData = new Float32Array(208);
  function writeRegion() {
    regU.set([REG.ox, REG.oz, 0, REG.city, REG.cx, REG.cz, 0, 0]); device.queue.writeBuffer(ubuf, 240, regU);
    geoData.set(GEO.E, 0); geoData.set(GEO.U, 4); geoData.set(GEO.N, 8); geoData[12] = GEO.feats.length;
    GEO.feats.forEach((f, i) => { geoData.set([f[0], f[1], f[2], f[3]], 16 + i * 4); geoData[112 + i * 4] = f[4]; });
    device.queue.writeBuffer(geoBuf, 0, geoData);
  }
  function buildTerrain() {
    writeRegion();
    const enc = device.createCommandEncoder();
    const c = enc.beginComputePass();
    c.setPipeline(pTerr); c.setBindGroup(0, terrBG); c.dispatchWorkgroups(NWJ / 8, NWJ / 8);
    c.end();
    encodePyramid(enc);
    device.queue.submit([enc.finish()]);
  }
  buildTerrain();
  // Distant blocks are generated a few rows per frame, nearest rows first, so the page starts at once
  // and the skyline fills in over the first seconds.
  const ffRow = new Float32Array(NWJ * 4);
  let camRow = ((Math.floor(st.z / C) % NWJ) + NWJ) % NWJ;
  let ffOrder = Array.from({ length: NWJ }, (_, r) => r).sort((a, b) => Math.abs(wrapN(a - camRow, NWJ)) - Math.abs(wrapN(b - camRow, NWJ)));
  let ffNext = 0, ffSinceMip = 0;
  let ffZero = null;
  function ffRestart(keep) {
    if (!keep) {
      if (!ffZero) ffZero = new Float32Array(NWJ * NWJ * 4);
      device.queue.writeTexture({ texture: ffBTex }, ffZero, { bytesPerRow: NWJ * 16, rowsPerImage: NWJ }, [NWJ, NWJ]);
    }
    camRow = ((Math.floor(st.z / C) % NWJ) + NWJ) % NWJ;
    ffOrder = Array.from({ length: NWJ }, (_, r) => r).sort((a, b) => Math.abs(wrapN(a - camRow, NWJ)) - Math.abs(wrapN(b - camRow, NWJ)));
    ffNext = 0; ffSinceMip = 0;
  }
  function ffStep(budgetMs) {
    if (ffNext >= NWJ) return false;
    const t0 = performance.now();
    while (ffNext < NWJ && performance.now() - t0 < budgetMs) {
      const r = ffOrder[ffNext++];
      ffRow.fill(0);
      for (let i = 0; i < NWJ; i++) { const f = farInfo(wrapS(i), wrapS(r)); if (f) ffRow.set(f, i * 4); }
      device.queue.writeTexture({ texture: ffBTex, origin: [0, r] }, ffRow, { bytesPerRow: NWJ * 16 }, [NWJ, 1]);
      ffSinceMip++;
    }
    const rebuild = ffSinceMip >= 24 || (ffNext >= NWJ && ffSinceMip > 0);
    if (!rebuild) return 0;
    const changed = ffSinceMip;
    ffSinceMip = 0;
    return changed;
  }
  const tbBuf = device.createBuffer({ size: GLYPH_TABLE.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(tbBuf, 0, GLYPH_TABLE);
  const spData = new Float32Array(12);
  const samp = device.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });
  const ures = { buffer: ubuf };
  const pxBG = device.createBindGroup({ layout: pxBGL, entries: [{ binding: 0, resource: ures }, { binding: 1, resource: cellTex.createView() }] });
  const shBG = [0, 1].map((i) => device.createBindGroup({ layout: shBGL, entries: [{ binding: 0, resource: ures }, { binding: 1, resource: cellTex.createView() },
    { binding: 2, resource: { buffer: spBuf[i] } }, { binding: 4, resource: shadowTex[i].createView() }, { binding: 5, resource: { buffer: rectBuf, size: 16 } },
    { binding: 7, resource: treeA.createView() }, { binding: 8, resource: treeB.createView() }, { binding: 12, resource: { buffer: tbBuf } }] }));
  const trBG = device.createBindGroup({ layout: trBGL, entries: [{ binding: 0, resource: { buffer: ubuf } }, { binding: 1, resource: cellTex.createView() }, { binding: 13, resource: terrTex.createView() }, { binding: 9, resource: treeA.createView() }, { binding: 10, resource: treeB.createView() }] });
  const bgOf = (p, ents) => device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: ents.map(([binding, resource]) => ({ binding, resource })) });

  // GPU timing (where the browser exposes timestamp queries)
  const passNames = ["trees", "shadow map", "proxies", "scene", "taa", "bloom down", "blur h", "blur v", "composite", "physics", "particles"];
  let qs = null, qResolve = null, qRead = null, qBusy = false;
  const gpuMs = new Float64Array(passNames.length);
  if (hasTS) {
    qs = device.createQuerySet({ type: "timestamp", count: passNames.length * 2 });
    qResolve = device.createBuffer({ size: passNames.length * 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
    qRead = device.createBuffer({ size: passNames.length * 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
  }

  let lastCx = null, lastCz = null, treesDirty = true;
  const colBuf = new Float32Array(NC * 12);
  worldResetHook = () => {
    ffRestart(); // Clear the old buildings before sampling the new region.
    buildTerrain();
    lastCx = null;
    treesDirty = true;
    smActive = -1; smPending = -1;
    EX.fw = null; EX.launch = null; EX.sc = null; EX.pads = []; EX.lhs = []; EX.skyFor = null;
    st.tour = null;
    flock.length = 0;
    histValid = false;
  };
  function syncCells() {
    const cx = Math.floor(st.x / C), cz = Math.floor(st.z / C);
    if (cx === lastCx && cz === lastCz) return;
    const first = lastCx === null;
    lastCx = cx; lastCz = cz;
    const ch = updateWindow(cx, cz);
    if (!ch.count) return;
    treesDirty = true;
    if (first || ch.count > NC * 6) {
      device.queue.writeTexture({ texture: cellTex }, cellData, { bytesPerRow: NC * 3 * 16, rowsPerImage: NC }, [NC * 3, NC]);
      return;
    }
    for (const sz of ch.rows) device.queue.writeTexture({ texture: cellTex, origin: [0, sz] }, cellData, { offset: sz * NC * 48, bytesPerRow: NC * 48 }, [NC * 3, 1]);
    for (const sx of ch.cols) {
      for (let r = 0; r < NC; r++) colBuf.set(cellData.subarray((r * NC + sx) * 12, (r * NC + sx) * 12 + 12), r * 12);
      device.queue.writeTexture({ texture: cellTex, origin: [sx * 3, 0] }, colBuf, { bytesPerRow: 48, rowsPerImage: NC }, [3, NC]);
    }
  }
  syncCells();

  const coarse = matchMedia("(pointer: coarse)").matches;
  const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.4 : 2);
  let scale = bridge.software ? 0.42 : coarse || compact ? 0.66 : 0.82, ceiling = 1.0;
  // the lowest render scale the frame-rate governor may choose: 36%, or 66% with View › Sharper (QUALITY)
  let T = null, histValid = false, cur = 0, carry = null, carryBG = null;
  function buildTargets() {
    // Keep the latest resolved frame: the anti-aliasing pass samples history by screen position,
    // so the new resolution can blend from it and the change stays invisible.
    let keep = null;
    if (T) {
      keep = T.hist[1 - cur];
      for (const k of ["scene", "bA", "bB", "px", "pxd"]) T[k].destroy();
      T.hist[cur].destroy();
      if (carry) carry.destroy();
    }
    const w = Math.max(64, Math.round(canvas.width * scale)), h = Math.max(64, Math.round(canvas.height * scale));
    const usage = TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING;
    const tex = (tw, th, f = F16) => device.createTexture({ size: [tw, th], format: f, usage });
    const bw = Math.max(1, Math.floor(w / 4)), bh = Math.max(1, Math.floor(h / 4));
    T = { w, h, scene: tex(Math.ceil(w / 2), h), h0: tex(w, h), h1: tex(w, h), bA: tex(bw, bh), bB: tex(bw, bh), px: tex(compact ? 1 : w, compact ? 1 : h, "r32float"),
      pxd: device.createTexture({ size: compact ? [1,1] : [w, h], format: bridge.depth.format, usage: TU.RENDER_ATTACHMENT }) };
    const hist = [T.h0, T.h1];
    T.hist = hist;
    T.sc = [0, 1].map((i) => device.createBindGroup({ layout: scBGL, entries: [{ binding: 0, resource: ures }, { binding: 1, resource: cellTex.createView() },
      { binding: 2, resource: { buffer: spBuf[i] } }, { binding: 3, resource: shadowTex[i].createView() }, { binding: 6, resource: T.px.createView() },
      { binding: 7, resource: treeA.createView() }, { binding: 8, resource: treeB.createView() },
      { binding: 11, resource: { buffer: evBuf } }, { binding: 12, resource: { buffer: tbBuf } }, { binding: 21, resource: { buffer: flockBuf } }, { binding: 22, resource: { buffer: propBuf } },
      { binding: 13, resource: terrTex.createView() }, { binding: 14, resource: ffBTex.createView() }, { binding: 15, resource: ffMaxTex.createView() }] }));
    T.taa = [0, 1].map((i) => bgOf(pTaa, [[0, ures], [2, T.scene.createView()], [3, hist[1 - i].createView()], [4, samp]]));
    T.down = [0, 1].map((i) => bgOf(pDown, [[4, samp], [5, hist[i].createView()]]));
    T.bh = bgOf(pBH, [[4, samp], [5, T.bA.createView()]]);
    T.bv = bgOf(pBV, [[4, samp], [5, T.bB.createView()]]);
    T.comp = [0, 1].map((i) => bgOf(pComp, [[0, ures], [4, samp], [5, hist[i].createView()], [6, T.bA.createView()]]));
    if (PHYS) T.pd = [0, 1].map((i) => device.createBindGroup({ layout: PHYS.pdBGL, entries: [{ binding: 0, resource: ures }, { binding: 5, resource: hist[i].createView() }, { binding: 25, resource: { buffer: PHYS.buf } }] }));
    carry = keep;
    carryBG = keep ? bgOf(pTaa, [[0, ures], [2, T.scene.createView()], [3, keep.createView()], [4, samp]]) : null;
    if (!keep) histValid = false;
  }
  function resizeCanvas() {
    const factor = Math.min(dpr, Math.sqrt((bridge.software ? 110000 : 3200000) / (innerWidth * innerHeight)));
    const w = bridge.surface?.width ?? Math.max(64, Math.round(innerWidth * factor));
    const h = bridge.surface?.height ?? Math.max(64, Math.round(innerHeight * factor));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; buildTargets(); }
  }
  resizeCanvas();
  if (!T) buildTargets();
  addEventListener("resize", resizeCanvas);

  const U = new Float32Array(68);
  let prev = null, frameNo = 0;
  const ran = new Uint8Array(passNames.length);
  let last = performance.now(), ema = 16.7, lastChange = 0, lastIncrease = -1e9, goodTime = 0, hudTick = 0, dtS = 1 / 60;
  const dtHist = new Float32Array(120);
  let dtIdx = 0, refreshMs = 16.7, gpuFresh = 0, displayMs = 16.67, missE = 0;
  function tsw(i, on) { return on ? { querySet: qs, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } : undefined; }
  function rpass(enc, pipeline, bg, target, ti, on) {
    const p = enc.beginRenderPass({ colorAttachments: [{ view: target, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }], timestampWrites: tsw(ti, on) });
    p.setPipeline(pipeline); p.setBindGroup(0, bg); p.draw(3); p.end();
  }
  function frame(now) {
    if (hostPaused()) { last = now; return; }
    resizeCanvas(); // paused by the foafos shell (host.js)
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    pinchStep(dt);
    ema = ema * 0.95 + dt * 1000 * 0.05;
    dtS = dtS * 0.75 + dt * 0.25;
    dtHist[dtIdx % 120] = dt * 1000; dtIdx++;
    if (dtIdx % 60 === 0) {
      const v = Array.from(dtHist).filter((x) => x > 0).sort((a, b) => a - b);
      if (v.length > 30) refreshMs = v[Math.floor(v.length * 0.2)];
    }
    // Resolution follows missed display frames, measured against the display's own interval
    // (33 ms under Low Power Mode, otherwise 16.7 ms). This works in every browser and does not
    // depend on per-pass GPU timers, which Apple GPUs report unreliably.
    if (dtIdx % 60 === 0) {
      let mn = 1e9;
      for (let i = 0; i < 120; i++) if (dtHist[i] > 0 && dtHist[i] < mn) mn = dtHist[i];
      let snapped = mn;
      for (const c of [8.33, 11.11, 16.67, 33.33, 50]) if (c <= mn * 1.08) snapped = c;
      displayMs = Math.max(snapped, 16.67);
    }
    missE = missE * 0.96 + (dt * 1000 > displayMs * 1.22 ? 0.04 : 0);
    if (now - lastChange > 2500) {
      const minScale = QUALITY.sharp ? 0.66 : bridge.headset ? 0.56 : 0.36;
      if (scale < minScale) { scale = minScale; buildTargets(); lastChange = now; }
      else if (missE > 0.15 && scale > minScale) {
        if (now - lastIncrease < 8000) ceiling = scale / 1.05;
        scale = Math.max(minScale, scale * 0.9); buildTargets(); lastChange = now; goodTime = 0; missE = 0.08;
      } else if (missE < 0.03 && scale < ceiling) {
        goodTime += dt;
        if (goodTime > 3) { scale = Math.min(ceiling, scale * 1.06); buildTargets(); lastChange = lastIncrease = now; goodTime = 0; }
      } else goodTime = 0;
    }
    // the world's clock runs in every mode: story scenes, trips, space and free flight included
    // a long-press flight runs the city's clock fast (pick.js)
    const freezeScene = CITYP.on || bridge.atlas?.frozen;
    { const warp = pickWarp(); clock += dtS * warp; if (!freezeScene) wclock += dtS * warp; }
    if (!INTRO.started && frameNo > 4) { INTRO.started = true; if (worldOn()) worldStart(); else if (!globalThis.__noIntro) gateShow(); }
    if (INTRO.on) introCaptions();
    const modeWas = NAV.mode;
    if (navStep(dtS, spaceInput(dt))) {
      update(dtS);
      recentre();
    }
    if (NAV.mode !== modeWas) histValid = false;
    if (worldShift && prev) { prev.pos[0] += worldShift[0]; prev.pos[2] += worldShift[1]; }
    worldShift = null;
    const inSpace = NAV.spaceMix >= 0.999;
    if (!inSpace && (Math.abs(st.x - REG.cx) > 1000 || Math.abs(st.z - REG.cz) > 1000)) {
      REG.cx = Math.round(st.x / C) * C; REG.cz = Math.round(st.z / C) * C;
      clearTerrainCache();
      buildTerrain();
      if (REG.city && Math.hypot(st.x + REG.ox, st.z + REG.oz) < 26000) ffRestart(true);
    }
    if (!inSpace) syncCells();
    const tod = currentTod();
    assistStep(dtS, clock - lastInput < 1.5);
    let cam = cameraVectors();
    if (inSpace) cam = { f: NAV.cam.F, r: NAV.cam.R, up: NAV.cam.Up };
    taleHotspots(dtS, cam, 0.72);
    taleSync(dtS);
    directorStep(dtS);
    // the listener is where the camera is: behind the drone when the view follows it
    const earAt = FOLLOW && NAV.spaceMix < 0.01 ? [st.x - Math.cos(st.yaw) * 3.5, st.y + 1.1, st.z - Math.sin(st.yaw) * 3.5] : [st.x, st.y, st.z];
    audioListener(earAt, cam.f, cam.up);
    audioStep(dtS, audioWorld(dtS));
    audioFeet(dtS);
    audioCity(dtS, AUW);
    venueStep();
    // shadow basis follows the target time of day; a change starts a new map generation
    // Shadow maps are double-buffered: a new sun direction is built in the background while the old map stays in use.
    const jobs = [];
    if (compact) {
      smActive = 0;
    } else {
    const L = shadowDir(), key = L.map((v) => v.toFixed(4)).join(",");
    const writeSP = (i) => {
      const S = smaps[i];
      spData.set(S.lx, 0); spData[3] = STS; spData.set(S.ly, 4); spData[7] = SN; spData.set(S.lz, 8); spData[11] = S.gen;
      device.queue.writeBuffer(spBuf[i], 0, spData);
    };
    if (smActive < 0) { smActive = 0; smSetup(smaps[0], L, key); writeSP(0); }
    else if (key !== smaps[smActive].key && (smPending < 0 || smaps[smPending].key !== key)) { smPending = 1 - smActive; smSetup(smaps[smPending], L, key); writeSP(smPending); }
    const ra = smRects(smaps[smActive], smaps[smActive].done ? 8 : 48);
    if (ra.length) jobs.push([smActive, ra]);
    if (smPending >= 0) {
      const rp = smRects(smaps[smPending], 32);
      if (rp.length) jobs.push([smPending, rp]);
      if (smaps[smPending].done) { smActive = smPending; smPending = -1; }
    }
    }
    const j = Math.floor(frameNo / 2) % 16 + 1;
    U[0] = T.w; U[1] = T.h; U[2] = wclock; U[3] = scale > 0.42 ? 1 : 0;
    if (inSpace) { U[4] = 0; U[5] = 0; U[6] = 0; }
    else if (FOLLOW && NAV.spaceMix < 0.01) {
      // follow the drone: a little behind and above it, looking just past it
      const fx = Math.cos(st.yaw), fz = Math.sin(st.yaw);
      U[4] = st.x - fx * 3.5; U[5] = st.y + 1.1; U[6] = st.z - fz * 3.5;
      const tgt = [st.x + fx * 6, st.y + 0.1 + Math.sin(st.pitch) * 6, st.z + fz * 6];
      const f = norm3([tgt[0] - U[4], tgt[1] - U[5], tgt[2] - U[6]]), r = norm3([-f[2], 0, f[0]]);
      cam = { f, r, up: cross3(r, f) };
    } else { U[4] = st.x; U[5] = st.y; U[6] = st.z; }
    U[7] = 0.72;
    U.set(cam.f, 8); U[11] = frameNo % 1024;
    MAPCAM.x = U[4]; MAPCAM.z = U[6]; MAPCAM.fx = cam.f[0]; MAPCAM.fz = cam.f[2]; MAPCAM.space = inSpace;
    U.set(cam.r, 12); U[15] = histValid && prev ? 1 : 0;
    U.set(cam.up, 16); U[19] = wind.x;
    U.set(tod.sun, 20); U[23] = wind.z;
    U.set(tod.sunCol, 24); U[27] = tod.win;
    U.set(tod.skyTop, 28); U[31] = tod.stars; U.set(tod.skyHor, 32); U[35] = camInsideProxy() ? 1 : 0;
    // Chinatown's streets are steamy: denser air at street level there
    const zc = cellAt(Math.floor(st.x / C), Math.floor(st.z / C));
    const steamy = !zc.wild && zc.zone === 3 ? Math.max(0, 1 - Math.max(st.y - 20, 0) / 60) : 0;
    MAPCAM.steam = (MAPCAM.steam || 0) + (steamy - (MAPCAM.steam || 0)) * Math.min(1, dt * 0.5);
    U.set(tod.fog, 36); U[39] = tod.den * (1 + 2.4 * DIR.fog) * (1 + 1.2 * MAPCAM.steam) * (1 - 0.85 * MAPV.k);
    U[40] = halton(j, 2) - 0.5; U[41] = halton(j, 3) - 0.5; U[42] = canvas.width; U[43] = canvas.height;
    const pv = prev || { pos: [U[4], U[5], U[6]], f: cam.f, r: cam.r, up: cam.up };
    U.set(pv.pos, 44); U.set(pv.f, 48); U.set(pv.r, 52); U.set(pv.up, 56);
    updateWeather(freezeScene ? 0 : dt);
    U[47] = wind.cx; U[51] = wind.cz; U[55] = inSpace || roomNow() ? 0 : WX.rain; U[59] = WX.wet;
    U.set([REG.ox, REG.oz, roomNow() ? 1 : 0, REG.city, REG.cx, REG.cz, 0, 0], 60); // reg.z: in a venue's room (post.wgsl)
    // the lens: on the story's scene when there is one in view, otherwise (0) on the centre of the view
    CAMNOW.p = [U[4], U[5], U[6]]; CAMNOW.f = cam.f; CAMNOW.r = cam.r; CAMNOW.up = cam.up;
    let ft = inSpace ? 0 : focusTarget([U[4], U[5], U[6]], cam.f);
    // arriving at something picked: the lens on it
    if (!ft && NAV.mode === "visit" && NAV.visit && NAV.visit.subject && NAV.visit.t > NAV.visit.T * 0.8) ft = NAV.visit.subject.dist;
    // in flight, the assist's subject when it is near the middle of the view (the lens stays deep)
    const assistFocus = !ft && NAV.mode === "surface" && ASSIST.focus > 0;
    if (assistFocus) ft = ASSIST.focus;
    FOCUS.d = ft > 0 ? (FOCUS.d > 0 ? FOCUS.d + (ft - FOCUS.d) * Math.min(1, dt * 3) : ft) : 0;
    // shallow focus is for story moments; in flight the lens goes deep, so you can judge where you are going
    const fs = !FOCUS.on || inSpace ? 0 : NAV.mode === "visit" || (FOCUS.d > 0 && !assistFocus) ? 1 : NAV.mode === "surface" ? 0.3 * clampv(1 - (AUW.speed || 0) / 25, 0, 1) : 0;
    FOCUS.s += (fs - FOCUS.s) * Math.min(1, dt * 2);
    U[66] = FOCUS.d; U[67] = FOCUS.s;
    device.queue.writeBuffer(ubuf, 0, U);
    if (!inSpace) device.queue.writeBuffer(propBuf, 0, worldProps());
    if (!inSpace) { stepFlock(freezeScene ? 0 : dtS); if (!FLOCKS_ON) FLOCK_DATA[0] = 0; device.queue.writeBuffer(flockBuf, 0, FLOCK_DATA); }
    if (NAV.spaceMix > 0.001 && NAV.cam) {
      if (!NAV.sunT) NAV.sunT = sunTitanFromLocal(tod.sun);
      // near Titan the light keeps the goggles' warm grade; out among the moons it is plain sunlight
      const far = sstep(3000, 20000, len3(NAV.cam.P) - TR);
      const sc = tod.sunCol.map((v, i) => (Math.min(v, 3) * 0.5 + 0.8) * (1 - far) + [2.0, 1.95, 1.85][i] * far);
      device.queue.writeBuffer(spaceBuf, 0, fillSpaceData(NAV.cam, NAV.sunT, sc, NAV.spaceMix, 0.72, clock));
    }
    computeEvents(tod, dt);
    computeExtras(tod, dt);
    EVN[208] = WX.cover || 0; // settled snow (after computeEvents clears the array)
    EVN[209] = morseKey(wclock); // the masts' Morse (morse.js)
    { const r = roomNow(); EVN[210] = r ? r.room : 0; if (r) EVN.set([r.x, r.y - 1.7, r.z, r.yaw], 212); // a venue's room (tales.js)
      EVN[211] = r ? (globalThis.__bandForce !== undefined ? globalThis.__bandForce : venueBand(r.room, clock)) : -1; } // __bandForce: a test hook // the band's beat for the room's lights and people (venue.js)
    pickSelGPU();
    device.queue.writeBuffer(evBuf, 0, EVN);
    { const lg = lifeUpdate(freezeScene ? 0 : dtS); if (lg) device.queue.writeBuffer(evBuf, 1024, lg); }
    const pyr = !inSpace && ffStep(frameNo < 2 ? 1 : 3);
    // Do not retain the placeholder frame while a room pipeline is loading.
    const rk = EVN[210], room = !inSpace && rk && roomPipe(rk);
    const capture = !bridge.xr && NAV.spaceMix <= 0.001 && (!rk || room);
    const atlas = bridge.atlas?.begin(capture ? U : null, rk, GEO.E);
    const held = atlas?.held;
    const measure = !held && hasTS && !qBusy && frameNo % 6 === 0;
    ran.fill(0);
    const encT0 = performance.now();
    const enc = device.createCommandEncoder();
    const drawn = bridge.countDraws ? bridge.countDraws(enc) : null; // the engine's draw counting (draw-count.js)
    if (pyr) encodePyramid(enc, pyr);
    if (!compact && treesDirty && !inSpace) {
      const c = enc.beginComputePass({ timestampWrites: tsw(0, measure) });
      c.setPipeline(pTree); c.setBindGroup(0, trBG); c.dispatchWorkgroups(48, 48); c.end();
      treesDirty = false; ran[0] = 1;
    }
    if (!compact && jobs.length && !inSpace) {
      let n = 0;
      for (const [, rs] of jobs) for (const r of rs) rectData.set(r, (n++) * 64);
      device.queue.writeBuffer(rectBuf, 0, rectData, 0, n * 64);
      const c = enc.beginComputePass({ timestampWrites: tsw(1, measure) });
      c.setPipeline(pShadow);
      n = 0;
      for (const [mi, rs] of jobs) for (const r of rs) {
        c.setBindGroup(0, shBG[mi], [(n++) * 256]);
        c.dispatchWorkgroups(Math.ceil(r[2] / 8), Math.ceil(r[3] / 8));
      }
      c.end(); ran[1] = 1;
    }
    if (!held && !compact && !inSpace) {
      const p = enc.beginRenderPass({
        colorAttachments: [{ view: T.px.createView(), loadOp: "clear", storeOp: "store", clearValue: { r: 1e9, g: 0, b: 0, a: 0 } }],
        depthStencilAttachment: { view: T.pxd.createView(), depthClearValue: bridge.depth.clear, depthLoadOp: "clear", depthStoreOp: "discard" },
        timestampWrites: tsw(2, measure),
      });
      p.setBindGroup(0, pxBG);
      // 18 vertices a box: the three faces towards the camera (boxVertex in scene.wgsl)
      p.setPipeline(pProxyC); p.draw(18, NC * NC);
      p.setPipeline(pProxyG); p.draw(18, 169);
      p.end(); ran[2] = 1;
    }
    const physOn = PHYS && !inSpace && PHYS_ON;
    if (physOn) {
      // the drone's downdraft: while flying, strongest low over the ground
      const flying = (NAV.mode === "surface" || NAV.mode === "free") && NAV.spaceMix < 0.01;
      const alt = st.y - Math.max(terrSurfAt(st.x, st.z), 0);
      const dr = PHYS.forceDraft || [st.x, st.y - 0.5, st.z, flying ? Math.max(0, 1 - alt / 14) : 0];
      PHYS.u.set([dr[0], dr[1], dr[2], dr[3],
        wind.x * 0.6, 0, wind.z * 0.6, wind.gust,
        U[4], U[6], 38, WX.cover || 0,
        freezeScene ? 0 : Math.min(dt, 1 / 30), 2, PHYS.n, WX.rain || 0]);
      // the drone's body (behind the view when it follows the drone; at the camera otherwise), and its velocity
      const bodyR = NAV.mode === "space" || NAV.mode === "free" ? 0 : 0.42;
      const bv = PHYS.lastBody ? [(st.x - PHYS.lastBody[0]) / Math.max(dt, 1e-3), (st.y - PHYS.lastBody[1]) / Math.max(dt, 1e-3), (st.z - PHYS.lastBody[2]) / Math.max(dt, 1e-3)] : [0, 0, 0];
      PHYS.lastBody = [st.x, st.y, st.z];
      PHYS.u.set([st.x, st.y - 0.45, st.z, bodyR, clampv(bv[0], -40, 40), clampv(bv[1], -40, 40), clampv(bv[2], -40, 40), 0], 16);
      // the walkers' last footfalls (audioFeet records them)
      for (let i = 0; i < 8; i++) { const F = FEET.falls[i]; PHYS.u.set(F ? [F.x, F.z, clock - F.t, F.s] : [0, 0, 99, 0], 24 + i * 4); }
      device.queue.writeBuffer(PHYS.ubuf, 0, PHYS.u);
      const c = enc.beginComputePass({ timestampWrites: tsw(9, measure) });
      c.setPipeline(PHYS.step); c.setBindGroup(0, PHYS.bg); c.dispatchWorkgroups(PHYS.n / 64); c.end(); ran[9] = 1;
    }
    if (!held && !inSpace) {
      rpass(enc, room || pScene, T.sc[smActive], T.scene.createView(), 3, measure);
    }
    if (NAV.spaceMix > 0.001) {
      const p = enc.beginRenderPass({ colorAttachments: [{ view: T.scene.createView(), loadOp: inSpace ? "clear" : "load", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      p.setPipeline(pSpace); p.setBindGroup(0, spaceBG); p.draw(3); p.end();
    }
    const out = bridge.surface?.texture ?? ctx.getCurrentTexture();
    if (!held) {
      rpass(enc, pTaa, carryBG || T.taa[cur], T.hist[cur].createView(), 4, measure);
      rpass(enc, pDown, T.down[cur], T.bA.createView(), 5, measure);
      rpass(enc, pBH, T.bh, T.bB.createView(), 6, measure);
      rpass(enc, pBV, T.bv, T.bA.createView(), 7, measure);
      rpass(enc, pComp, T.comp[cur], (atlas?.target ?? out).createView(), 8, measure);
      for (let i = 3; i < 9; i++) ran[i] = 1;
    }
    atlas?.resolve(enc, out, T.hist[cur], ubuf);
    // Particles have no surface depth. Overlay them only on a live colour view.
    if (physOn && !roomNow() && (!atlas || atlas.particles)) {
      const p = enc.beginRenderPass({ colorAttachments: [{ view: out.createView(), loadOp: "load", storeOp: "store" }], timestampWrites: tsw(10, measure) });
      p.setPipeline(PHYS.draw); p.setBindGroup(0, T.pd[cur]); p.draw(6, PHYS.n); p.end(); ran[10] = 1;
    }
    if (measure) {
      enc.resolveQuerySet(qs, 0, passNames.length * 2, qResolve, 0);
      enc.copyBufferToBuffer(qResolve, 0, qRead, 0, passNames.length * 16);
    }
    device.queue.submit([enc.finish()]);
    if (drawn) bridge.frameStats(drawn, performance.now() - encT0); // the engine's performance report (gpu-timing.js)
    if (frameNo === 0 && !NAV.gate && !INTRO.on && !location.searchParams.has("place")) showControlsHint();
    benchTick(dt, ema, hasTS ? gpuMs : null, scale, T.w, T.h);
    if (carry) { carry.destroy(); carry = null; carryBG = null; }
    if (measure) {
      const ranSnap = ran.slice();
      qBusy = true;
      qRead.mapAsync(GPUMapMode.READ).then(() => {
        const v = new BigUint64Array(qRead.getMappedRange());
        const raw = new Float64Array(passNames.length);
        for (let i = 0; i < passNames.length; i++) {
          const d = ranSnap[i] ? Number(v[i * 2 + 1] - v[i * 2]) / 1e6 : 0;
          raw[i] = d > 0 && d < 1000 ? d : 0;
          gpuMs[i] = gpuMs[i] * 0.5 + raw[i] * 0.5;
        }
        if (bridge.gpuStats) bridge.gpuStats(raw, ranSnap);
        gpuFresh++;
        qRead.unmap(); qBusy = false;
      }).catch(() => { qBusy = false; });
    }
    prev = { pos: [U[4], U[5], U[6]], f: cam.f, r: cam.r, up: cam.up };
    histValid = !held;
    if (!held) cur = 1 - cur;
    frameNo++;
    hudTick += dt;
    if (hudTick > 0.25) {
      hudTick = 0;
      const autoOn = clock - lastInput > 4.5;
      if (hostOn()) hostStatus(statusParts(autoOn)); else statusEl.innerHTML = statusHTML(autoOn);
      syncGoLabel();
      // the Story button says what it will do
      const vt = document.getElementById("vTale");
      if (vt) vt.textContent = TALE.on ? "Close" : (TALE.story || taleFetch(taleKey())) ? "Resume" : "Play";
      // climbing only where it means something; on touch screens the controls fade after a while untouched
      const cl = document.getElementById("climb");
      if (cl) cl.hidden = TALE.on || !(NAV.mode === "surface" || NAV.mode === "free" || (NAV.mode === "space" && NAV.space.kind === 1));
      if (touchUI && !uiHidden && clock - lastUiTouch > 12 && !(goPanel && goPanel.classList.contains("open")) && !PAD.lx && !PAD.ly && !PAD.rx && !PAD.ry) setUiHidden(true, true);
      if (statsOn) {
        const res = T.w + " × " + T.h + " (" + Math.round(scale * 100) + "%)";
        const hz = Math.round(1000 / displayMs);
        if (hasTS) {
          const work = gpuMs[0] + gpuMs[1] + gpuMs[2] + gpuMs[3] + gpuMs[4] + gpuMs[5] + gpuMs[6] + gpuMs[7];
          statsEl.textContent = "GPU work " + work.toFixed(1) + " ms: scene " + gpuMs[3].toFixed(1) + ", proxies " + gpuMs[2].toFixed(2) + ", shadow map " + gpuMs[1].toFixed(2) + ", trees " + gpuMs[0].toFixed(2) +
            ", anti-aliasing " + gpuMs[4].toFixed(2) + ", bloom " + (gpuMs[5] + gpuMs[6] + gpuMs[7]).toFixed(2) + ". Composite " + gpuMs[8].toFixed(1) + " ms, including the wait for the display. Frame " + ema.toFixed(1) + " ms, display about " + hz + " Hz" + (hz <= 31 ? " (capped, as Low Power Mode does on iPhone)" : "") + ", render " + res;
        } else {
          statsEl.textContent = "GPU timing is not exposed by this browser. Frame " + ema.toFixed(1) + " ms, render " + res;
        }
      }
    }
    pickMarkFrame();                         // the selection ring follows its thing
    pickNearFrame();                         // and the rings on its neighbours, while the city is paused
    mapViewStep(dtS); mapLabelsFrame();      // the map view and the map overlay's labels (map.js)
  }
  bridge.start(frame, ctx);

}

const routeNames = { auto: "Automatic", low: "Streets", high: "Rooftops" };
function syncLabels() {
  vTime.textContent = presets[todIdx].name;
  document.getElementById("bTime").setAttribute("aria-label", "Time of day: " + presets[todIdx].name + ". Activate for the next time of day.");
  const r = st.forced || "auto";
  vRoute.textContent = routeNames[r];
  document.getElementById("bRoute").setAttribute("aria-label", "Route: " + routeNames[r] + ". Activate to switch between automatic, streets and rooftops.");
}
let uiHidden = false, hintTimer = 0;
// ---------- ?bench: a speed test to run on a phone ----------
// Open the page with ?bench and it runs four fixed 10-second stages (a crowded market with walkers and loose things,
// a street corner, a rooftop view, then flying on), measures the frame time and, where the browser allows, the GPU
// time of each pass, and shows the numbers with a Copy button. Nothing is sent anywhere.
const BENCH = { on: typeof location !== "undefined" && /[?&]bench\b/.test(location.search || ""), stage: -1, t: 0, rows: [], acc: null };
const BENCH_STAGES = [["market_3", "Night market, walkers and loose things"], ["street_1", "Street corner"], ["roof_0", "Rooftop view"], ["fly", "Flying on over the city"]];
function benchTick(dt, frameMs, gpu, scale, w, h) {
  if (!BENCH.on || BENCH.stage >= BENCH_STAGES.length) return;
  BENCH.t -= dt;
  if (BENCH.stage >= 0 && BENCH.t < 7) {
    const a = BENCH.acc;
    a.n++; a.f += frameMs; a.worst = Math.max(a.worst, frameMs);
    if (gpu) { a.g += gpu[0] + gpu[1] + gpu[2] + gpu[3] + gpu[4] + gpu[5] + gpu[6] + gpu[7]; a.scene += gpu[3]; a.phys += gpu[9] || 0; a.gn++; }
    a.scale = scale; a.res = w + "x" + h;
  }
  if (BENCH.t > 0) return;
  if (BENCH.stage >= 0) {
    const a = BENCH.acc;
    BENCH.rows.push(BENCH_STAGES[BENCH.stage][1] + ": frame " + (a.f / Math.max(a.n, 1)).toFixed(1) + " ms (worst " + a.worst.toFixed(0) + "), render " + a.res + " (" + Math.round(a.scale * 100) + "%)" +
      (a.gn ? ", GPU " + (a.g / a.gn).toFixed(1) + " ms (scene " + (a.scene / a.gn).toFixed(1) + ", physics " + (a.phys / a.gn).toFixed(2) + ")" : ", GPU timing not exposed"));
  }
  BENCH.stage++;
  if (BENCH.stage >= BENCH_STAGES.length) { benchReport(); return; }
  BENCH.t = 10; BENCH.acc = { n: 0, f: 0, worst: 0, g: 0, scene: 0, phys: 0, gn: 0, scale: 1, res: "" };
  const id = BENCH_STAGES[BENCH.stage][0];
  if (id === "fly") flyOn(); else hopPlace(id);
  showHint("Speed test " + (BENCH.stage + 1) + " of " + BENCH_STAGES.length + ": " + BENCH_STAGES[BENCH.stage][1], 3000);
}
function benchReport() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const text = "Drift city speed test\n" + BENCH.rows.join("\n") + "\n" + (GPUREF.device ? "WebGPU, physics " + (PHYS_ON ? "on" : "off") : "WebGPU") + ". " + ua;
  console.log(text);
  if (!document.body || !document.body.appendChild || !document.createElement("div").querySelector) return;
  const c = document.createElement("div"); c.className = "benchCard"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Speed test result");
  c.innerHTML = '<pre></pre><span><button type="button" class="bcopy">Copy</button><button type="button" class="bclose">Close</button></span>';
  c.querySelector("pre").textContent = text;
  c.querySelector(".bcopy").addEventListener("click", () => { try { navigator.clipboard.writeText(text); showHint("Copied.", 1500); } catch (e) {} });
  c.querySelector(".bclose").addEventListener("click", () => c.remove());
  document.body.appendChild(c);
}
function showHint(text, ms) {
  // in foafos nothing of the page's own is drawn over the view: a hint is a line in the shell's activity stream,
  // and a "wait…" message (the text ends in an ellipsis) is not worth one
  if (hostOn()) {
    hint.classList.add("hidden");
    if (!/…$/.test(String(text))) hostPost("Drift City", String(text), false);
    return;
  }
  hint.textContent = text;
  hint.classList.remove("hidden");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.add("hidden"), ms);
}
let hideHintShown = false, lastUiTouch = 0;
function setUiHidden(hide, quiet) {
  uiHidden = hide;
  ui.classList.toggle("hidden", hide);
  document.body.classList.toggle("uiHidden", hide);
  if (hide && (!quiet || !hideHintShown)) { hideHintShown = true; showHint(touchUI ? "Tap the screen to show the controls." : "Click the scene or press H to show the controls.", 2500); }
}
// any touch, click or key brings the controls back and keeps them up a while
for (const ev of ["pointerdown", "keydown", "wheel"]) addEventListener(ev, () => { lastUiTouch = clock; }, { passive: true });
hint.addEventListener("click", () => hint.classList.add("hidden"));
function cycleMode() {
  st.forced = st.forced === null ? "low" : (st.forced === "low" ? "high" : null);
  if (st.forced === null) st.modeT = 20;
  st.realign = true;
  syncLabels();
}
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === "t" && e.shiftKey) { nextTod(); return; }
  if (k === "m") { cycleMode(); return; }
  if (k === "h") { setUiHidden(!uiHidden); return; }
  if (k === "g") { toggleGoPanel(); return; }
  if (k === "t") { taleToggle(); return; }
  if (k === "escape") { menuDismiss(); return; }
  keys.add(k);
  if (k.startsWith("arrow") || k === " ") e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
let downAt = 0;
canvas.addEventListener("pointerdown", (e) => {
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  pointer.down = true; pointer.type = e.pointerType; pointer.sx = pointer.x = e.clientX; pointer.sy = pointer.y = e.clientY;
  downAt = performance.now();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinchD > 0 && d > 0) {
        if (NAV.mode === "space") wheelAcc = clampv(wheelAcc - Math.log(d / pinchD) * 8, -3, 3);
        else pinchMove(Math.log(d / pinchD), e.timeStamp || performance.now());
      }
      pinchD = d;
      // two fingers do not steer: the one-finger drag starts again from here
      pointer.sx = pointer.x = e.clientX; pointer.sy = pointer.y = e.clientY;
    }
  }
  pointer.type = e.pointerType;
  if (pointer.down) { pointer.x = e.clientX; pointer.y = e.clientY; }
  else { pointer.hoverX = e.clientX; pointer.hoverY = e.clientY; pointer.hoverT = clock; }
});
const release = (e) => {
  if (e && e.pointerId !== undefined) touches.delete(e.pointerId);
  const tNow = (e && e.timeStamp) || performance.now();
  if (touches.size < 2) { pinchRelease(tNow); pinchD = 0; }
  if (touches.size > 0) { const [p] = [...touches.values()]; pointer.sx = pointer.x = p[0]; pointer.sy = pointer.y = p[1]; return; }
  // a pinch that just ended is not a tap
  if (tNow - PINCH.lastT < 300) { pointer.down = false; return; }
  // a short tap: in foafos it picks what is under it (the page draws no controls of its own to show or hide there);
  // on its own page it shows or hides the controls
  if (pointer.down && e && e.type === "pointerup" && performance.now() - downAt < 300 && Math.hypot(pointer.x - pointer.sx, pointer.y - pointer.sy) < 10) {
    if (hostOn() || CITYP.on) pickGo(pointer.x, pointer.y, false); else setUiHidden(!uiHidden);
  }
  pointer.down = false;
};
canvas.addEventListener("pointerup", release);
pickInit(canvas);
canvas.addEventListener("pointercancel", release);
canvas.addEventListener("pointerleave", () => { pointer.hoverT = -100; });
document.getElementById("bTime").addEventListener("click", nextTod);
document.getElementById("bGo").addEventListener("click", (e) => { e.stopPropagation(); toggleGoPanel(); });
document.getElementById("bTale").addEventListener("click", (e) => { e.stopPropagation(); taleToggle(); });
document.getElementById("bMenu").addEventListener("click", (e) => { e.stopPropagation(); toggleGoPanel(); });
document.getElementById("introSkipBtn").addEventListener("click", (e) => { e.stopPropagation(); introSkip(); });
document.getElementById("gateGo").addEventListener("click", (e) => { e.stopPropagation(); gateEnter(true); });
document.getElementById("gateQuiet").addEventListener("click", (e) => { e.stopPropagation(); gateEnter(false); });
// tapping the scene closes the travel drawer
canvas.addEventListener("pointerdown", () => menuDismiss());
document.getElementById("taleClose").addEventListener("click", (e) => { e.stopPropagation(); taleClose(); });
document.getElementById("taleMin").addEventListener("click", (e) => { e.stopPropagation(); taleMinToggle(); });
document.getElementById("taleRestart").addEventListener("click", (e) => { e.stopPropagation(); taleRestart(); });
taleWirePanel();
padWire();
for (const [id, v] of [["bUp", 1], ["bDn", -1]]) {
  const b = document.getElementById(id);
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); climbBtn = v; b.setPointerCapture(e.pointerId); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => { if (climbBtn === v) climbBtn = 0; });
}
document.getElementById("bRoute").addEventListener("click", cycleMode);
document.getElementById("bHide").addEventListener("click", () => setUiHidden(true));
statusEl.addEventListener("click", () => { statsOn = !statsOn; statsEl.hidden = !statsOn; statusEl.setAttribute("aria-pressed", statsOn ? "true" : "false"); });
syncLabels();
feelInit();
bridge.debug = { PINCH, MAPV, MAPO, mapViewSet, mapOverlaySet, CITYP, cityPause, pickSelect, pickSelGPU, cellAt, wclock: () => wclock, titanWhere, titanPoint, places: () => PLACES.map((p) => ({ id: p.id, name: p.name })), host: hostState, taleMem, AU, VENUE, CROWD_BUF, HEADS, headSay, headDone, WX, EVN, LIFE, LIFER, LIFE_PATTERNS, lifeStamp, lifeStep, lifeStepR, MORSE, ASSIST, DIR, taleAddProp, FOCUS, taleLink, guideStart, guideStop, guidePause, guideResume, guideLifeTower, guideSignalTower, pickLaunch, visitWalkTo, GUIDE, flyOn, pickOffer, FEEL, FEET, pickGo, pickAt, PICK, CAMNOW, PHYS: () => GPUREF.phys, device: () => GPUREF.device, mapOpen, walkersNear, now: () => clock, goTo, NAV, st, SPACE_DATA, startFree, flatCamTitan, REG, TALE, taleOpen, taleChoose, taleFound, taleAdvance, taleClose, hop, hopPlace, destById, toggleGoPanel, MENU, renderMenu, PAD, padShow, setFollow: (v) => { FOLLOW = v; }, setPhys: (v) => { PHYS_ON = v; }, INTRO, gateEnter, NAVG: () => NAV.gate };
function showControlsHint() { showHint(touchUI ? "Drag to steer the drone. Tap the screen to show or hide controls." : "Drag, or move the mouse off centre, to steer. W/S speed, A/D turn, E/Q height. T time of day, M route, H controls.", 9000); }
showHint("Landing on Titan\u2026", 600000);


// Lucid Goose host. Keep all mutable Drift state local to one world.
const controlsBar = document.createElement('div')
controlsBar.className = 'gooseBar'
controlsBar.innerHTML =
  '<span id="fps">WebGPU</span><button id="tier"></button><button id="vr">VR</button><button id="leave">Scenes</button>'
document.body.appendChild(controlsBar)
const elGoose = (id) => document.getElementById(id)
const qualityButton = elGoose('tier')
qualityButton.textContent = bridge.compact ? 'Compact' : bridge.lite ? 'Lite' : 'Full'
qualityButton.title = 'Switch graphics. Changing renderer restarts Drift City.'
const tierMenu = document.createElement('div')
tierMenu.className = 'tiers'
tierMenu.hidden = true
tierMenu.innerHTML =
  '<b>WebGPU detail</b><p>Changing detail restarts the flight. Your story is saved.</p>'
for (const [id, name] of [
  ['full', 'Full · all city effects'],
  ['lite', 'Lite · reduced effects'],
  ['compact', 'Compact · lighter city geometry'],
]) {
  const button = document.createElement('button')
  button.textContent = name
  button.addEventListener('click', () => {
    tierMenu.hidden = true
    qualityButton.setAttribute('aria-expanded', 'false')
    if (id !== bridge.api.renderer) bridge.quality(id)
  })
  tierMenu.append(button)
}
controlsBar.append(tierMenu)
qualityButton.setAttribute('aria-expanded', 'false')
qualityButton.onclick = () => {
  tierMenu.hidden = !tierMenu.hidden
  qualityButton.setAttribute('aria-expanded', String(!tierMenu.hidden))
  for (const b of tierMenu.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.textContent.startsWith(qualityButton.textContent)))
}
document.body.addEventListener('pointerdown', (e) => {
  if (!controlsBar.contains(e.target)) {
    tierMenu.hidden = true
    qualityButton.setAttribute('aria-expanded', 'false')
  }
})
elGoose('leave').onclick = bridge.scenes
elGoose('vr').hidden = !bridge.vr
elGoose('vr').onclick = bridge.vr
const depart = () => {
  if (NAV.gate) {
    NAV.gate = false
    elGoose('gate').hidden = true
    document.body.classList.remove('gateOn')
  }
  INTRO.started = true
  introSkip(false)
}
const jump = (id) => {
  const d = destById(id)
  if (!d && !placeById(id)) throw new RangeError('Unknown place on Titan')
  depart()
  if (d) hop(d)
  else hopPlace(id)
  return { ...worldWhere(), id }
}
bridge.api = {
  tools: WORLD_TOOLS.map(({ run, ...spec }) => spec),
  call(name, args) {
    return worldToolCall(name, args)
  },
  places: () => PLACES.map(({ id, name, blurb }) => ({ id, name, blurb })),
  jump,
  tour: TOUR.slice(),
  get renderer() {
    return bridge.compact ? 'compact' : bridge.gpu?.lite ? 'lite' : 'full'
  },
  get frames() {
    return bridge.frames
  },
  get status() {
    return bridge.error ? 'error' : bridge.draw ? 'running' : 'preparing'
  },
}
bridge.pause = hostPause
bridge.resume = hostResume
bridge.enterVR = () => {
  if (NAV.gate || INTRO.on) {
    depart()
    goTo('tour')
  }
}
bridge.steer = (sources) => {
  PAD.lx = PAD.ly = PAD.rx = PAD.ry = 0
  for (const source of sources) {
    const a = source.gamepad?.axes
    if (!a?.length) continue
    const axis = (v) => (Math.abs(v) > 0.14 ? v : 0)
    const x = axis(a[2] ?? a[0]),
      y = -axis(a[3] ?? a[1])
    if (source.handedness === 'left') {
      PAD.lx = x
      PAD.ly = y
    }
    if (source.handedness === 'right') {
      PAD.rx = x
      PAD.ry = y
    }
    if (x || y) lastInput = clock
  }
}
bridge.next = (back = false) => {
  const tour = NAV.tour
  if (tour) bridge.stop = tour.i + 1
  if (back) bridge.stop = (bridge.stop + TOUR.length - 2) % TOUR.length
  jump(TOUR[bridge.stop++ % TOUR.length])
}
bridge.teardown = () => {
  hostPause()
  disposeTitanMedia()
}
function startFallback(message, reason) {
  if (bridge.closed) return
  bridge.error = reason || message
  if (!bridge.compact) {
    bridge.retry()
    return
  }
  fail(message, reason)
}
elGoose('exploreCity').onclick = () => {
  audioSetOn(false)
  jump('home')
  showControlsHint()
}
const dest = location.searchParams.get('place')
if (dest && (destById(dest) || placeById(dest))) jump(dest)
else if (bridge.immersive) {
  jump('orbit')
  bridge.stop = 1
} else if (location.searchParams.has('tour')) {
  const route = location.searchParams.get('tour')
  bridge.api.call('start_tour', { route: route === 'short' || route === 'full' ? route : 'grand' })
} else {
  INTRO.started = true
  gateShow()
}
init().catch((e) => startFallback('WebGPU failed to start', String(e?.message || e)))

}