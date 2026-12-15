#!/bin/bash
# ABCD parliament for a staged sculpt round (lucid/automodel/parliament-rules.md).
#   PARL_MODEL=<model> parliament.sh <evalDir> <label> <outDir> <scope-file>
# <evalDir> holds view-01..07.jpg (and view-08.jpg) only (Agent A sees nothing else);
# <evalDir>-ref holds the same views plus reference-sheet.jpg, the sculpt
# scripts, the silhouette overlay and scores, and the earlier moderator
# reports (B, C, D). <scope-file>: what this stage is and is not (plain text).
# Agents are headless processes with only the Read tool.
E=$1; L=$2; O=$3; SCOPE=$(cat "$4"); R=${E}-ref; mkdir -p $O
SKILL=/home/user/glitchcan-minigam/lucid/skills/lucid-scene-authoring/SKILL.md
cp $SKILL $E/sdf-skill.md; cp $SKILL $R/sdf-skill.md; cp $E/view-0*.jpg $R/
VIEWS="Images view-01.jpg ... view-07.jpg (and view-08.jpg when present): one model, a full figure standing on the ground. 01-06: six fixed camera angles (front, front three-quarter, side, back three-quarter, back, high three-quarter); 07: a closer front view of the head and chest; 08: a closer true side profile of the upper body at eye level. Rendered in real time as a baked triangle mesh (from a dense signed-distance-field sculpt) with per-vertex colour and ambient occlusion, one key light with soft shadows, sky fill and a warm point light at the chest. Look at every image with the Read tool."
BRIEF="The stable brief: CRUMBLE, a 25 m tall walking giant made of toasted marshmallow, with a furnace of molten caramel glowing in his chest; burnt-sugar horns, glowing eyes and a jaw; an evocative, original game character, readable from far away in a city street. The reference sheet (reference-sheet.jpg, designed before the model) gives the target silhouette, proportions and detail scale: judge the model AGAINST THAT SHEET. The work is staged: 1 block-out (10-20 strokes), 2 secondary forms (100-300 strokes), 3 crust shell, furnace and face, 4 detail. Each stage is checked against the sheet's silhouettes (sil-overlay.png: grey both, blue sheet only, red model only; scores in sil.json, IoU per view and per height band). The sculpt scripts are the .mjs files. The character must be original and not imitate an existing game or film character."
SHOW="A showstopper is an issue that makes the model FAIL TO READ AS THE TARGET (the sheet and brief) at THIS STAGE, or look broken. $SCOPE Polish and taste go in the issue lists with P1-P3."
run() { local s=$(date -u +%FT%T.%3NZ); local t0=$(date +%s%3N)
  (cd $2 && claude -p "$3" --model "${PARL_MODEL:?set PARL_MODEL}" --allowedTools Read --strict-mcp-config --output-format text > $O/$L-$1.txt 2>$O/$L-$1.err)
  local t1=$(date +%s%3N); echo "{\"agent\":\"$1\",\"start\":\"$s\",\"end\":\"$(date -u +%FT%T.%3NZ)\",\"ms\":$((t1-t0))}" > $O/$L-$1.time.json; }
A="You are Agent A - Blanked Evaluator in a model review parliament. SDF SKILL: $E/sdf-skill.md. There is no geometry file: the model is a baked mesh. $VIEWS
You have NO context about what this model is supposed to be. Identify what it is (creature, character or object, and what it seems to be made of). Judge sculpting, silhouette, proportions, surface and drawing quality. Read only files in $E.
CRITICAL: Return ONLY a JSON object: {\"agent\":\"A\",\"primary_identification\":\"...\",\"confidence\":0-100,\"showstoppers\":[ANY issues that undermine identification or make the model look wrong or unnatural],\"geometry_observations\":[],\"surface_observations\":[],\"visual_evidence\":[],\"concerns\":[]}"
B="You are Agent B - Informed Evaluator in a model review parliament. SDF SKILL: $R/sdf-skill.md. $BRIEF $VIEWS (in $R) $SHOW
Score how well the model matches the reference sheet and the brief at this stage (silhouette, proportions, big and secondary forms, sculpt quality, and whatever the stage includes). Return ONLY a JSON object: {\"agent\":\"B\",\"goal\":\"CRUMBLE $L vs reference sheet\",\"score\":0-100,\"showstoppers\":[],\"strengths\":[],\"remaining_issues\":[],\"sculpt_recommendations\":[],\"surface_recommendations\":[]}"
C="You are Agent C - Skeptical Slop Detector in a model review parliament. SDF SKILL: $R/sdf-skill.md. $BRIEF $VIEWS (in $R) $SHOW
Be adversarial: find generic, lazy, unreadable or broken work (lumpy dough, forms that read as something else, a face that reads as a mask or a mascot, anatomy the sheet rejects, mesh artefacts, anything that looks like an existing character). Return ONLY a JSON object: {\"agent\":\"C\",\"goal\":\"CRUMBLE $L vs reference sheet\",\"showstoppers\":[],\"issues\":[{\"name\":\"\",\"severity\":\"P0-P3\",\"evidence\":\"view numbers and what is wrong\",\"fix\":\"specific fix\"}],\"expert_test\":\"what would a character artist say?\",\"verdict\":\"X/10 with explanation\"}"
T0=$(date +%s%3N)
run A $E "$A" & run B $R "$B" & run C $R "$C" & wait
T1=$(date +%s%3N)
D="You are Agent D - Parliament Moderator. SDF SKILL: $R/sdf-skill.md. $BRIEF $SHOW Earlier moderator reports are the *-moderator.json files in $R (read them). Judge against the reference sheet (read reference-sheet.jpg and look at view-01, view-03, view-05 and sil-overlay.png yourself) and the stable brief; in contradictions[] say when a request contradicts the sheet, the brief, the stage scope or an earlier ruling, and settle it against the sheet. Do not drop any showstopper.
Agent A report (blind): $(cat $O/$L-A.txt)
Agent B report: $(cat $O/$L-B.txt)
Agent C report (SURFACE PROMINENTLY): $(cat $O/$L-C.txt)
CRITICAL: Aggregate ALL showstoppers from A, B, C into all_showstoppers (each prefixed with its agent). If non-empty, verdict MUST be DO NOT COMMIT. Return ONLY a JSON object: {\"agent\":\"D\",\"model_version\":\"$L\",\"all_showstoppers\":[],\"contradictions\":[],\"consensus\":{\"a_identification\":\"\",\"a_confidence\":0,\"b_score\":0,\"c_verdict\":\"\"},\"stage_judgement\":\"does this stage pass against the sheet, and may the next stage start\",\"action_items\":{\"P0\":[],\"P1\":[],\"P2\":[]},\"verdict\":\"COMMIT / DO NOT COMMIT\",\"next_iteration_focus\":\"\"}"
run D $R "$D"
T2=$(date +%s%3N)
echo "{\"abc_parallel_wall_ms\":$((T1-T0)),\"total_ms\":$((T2-T0))}" > $O/$L-wall.json
echo done $L
