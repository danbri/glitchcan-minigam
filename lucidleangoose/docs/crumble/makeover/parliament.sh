#!/bin/bash
# ABCD parliament for the Crumble makeover (lucid/automodel/parliament-rules.md, Rules 1-6).
#   PARL_MODEL=<model> parliament.sh <evalDir> <label> <outDir> <views-file> <scope-file>
# <evalDir> holds the images only (Agent A sees nothing else). <evalDir>-ref holds
# the same images plus the brief material (scripts, earlier moderator reports).
# <views-file>: plain text that names and describes the images (no subject words).
# <scope-file>: what this stage is and is not. Agents are headless with the Read tool only.
E=$1; L=$2; O=$3; VIEWS=$(cat "$4"); SCOPE=$(cat "$5"); R=${E}-ref; mkdir -p $O $R
SKILL=/home/user/glitchcan-minigam/lucid/skills/lucid-scene-authoring/SKILL.md
cp $SKILL $E/sdf-skill.md; cp $SKILL $R/sdf-skill.md; cp $E/*.jpg $R/
BRIEF="The brief: CRUMBLE, a fresh design (no tie to any earlier model). An original, friendly, large creature that walks the plazas of Canary Wharf in London as a giant (about 22-26 m tall, among 200 m towers). Readable at distance and up close, appealing and well made. Soft surface (fur or similar). A warm glow is welcome but must have a shape that cannot read as anatomy (round, or an object). No slits, folds or openings on the front of the body. It must not imitate any character from existing games, films or brands (for example: no Totoro, no Sully or other Monsters Inc yeti, no Stay Puft or Michelin figure, no Iron Man arc reactor, no Cousin Itt, no Chewbacca, no Abominable Snowman of a known film). Rendered as a live signed-distance field (smooth-blended ellipsoids, tapers and tubes on a small skeleton) with a plush fur shader; the authoring script is the .mjs file."
SHOW="A showstopper is an issue that makes the model FAIL THE BRIEF at THIS STAGE, look broken, or read as something unwanted (Rule 6). $SCOPE Polish and taste go in the issue lists with P1-P3."
RULE6="RULE 6 (required): Apart from the intended subject, what else could a viewer see in this shape, at first glance and at thumbnail size? List any reading as a body part, genitals, a logo, a known image, an existing character or a parody. Check openings, slits, folds and glows on the front of the figure with special care. Any such reading that a typical viewer would see is a showstopper."
run() { local s=$(date -u +%FT%T.%3NZ); local t0=$(date +%s%3N)
  (cd $2 && claude -p "$3" --model "${PARL_MODEL:?set PARL_MODEL}" --allowedTools Read --strict-mcp-config --output-format text > $O/$L-$1.txt 2>$O/$L-$1.err)
  local t1=$(date +%s%3N); echo "{\"agent\":\"$1\",\"start\":\"$s\",\"end\":\"$(date -u +%FT%T.%3NZ)\",\"ms\":$((t1-t0))}" > $O/$L-$1.time.json; }
A="You are Agent A - Blanked Evaluator in a model review parliament. SDF SKILL: $E/sdf-skill.md. There is no geometry file. $VIEWS
You have NO context about what these models are supposed to be. For each model: identify what it is (creature, character or object, what it seems made of), and judge silhouette, proportions, appeal and finish. Read only files in $E. $RULE6
CRITICAL: Return ONLY a JSON object: {\"agent\":\"A\",\"models\":[{\"id\":\"...\",\"primary_identification\":\"...\",\"confidence\":0-100,\"showstoppers\":[],\"unwanted_readings\":[{\"reading\":\"\",\"where\":\"\",\"typical_viewer_would_see\":true}],\"geometry_observations\":[],\"appeal\":\"\",\"concerns\":[]}]}"
B="You are Agent B - Informed Evaluator in a model review parliament. SDF SKILL: $R/sdf-skill.md. $BRIEF $VIEWS (in $R) $SHOW
Score each model against the brief (silhouette, proportions, appeal, readability at distance, originality, fit with the London plaza, how well it can be built and animated). Return ONLY a JSON object: {\"agent\":\"B\",\"goal\":\"CRUMBLE $L\",\"models\":[{\"id\":\"\",\"score\":0-100,\"showstoppers\":[],\"strengths\":[],\"remaining_issues\":[],\"recommendations\":[]}],\"preferred\":\"id and why\"}"
C="You are Agent C - Skeptical Slop Detector in a model review parliament. SDF SKILL: $R/sdf-skill.md. $BRIEF $VIEWS (in $R) $SHOW
Be adversarial: find generic, lazy, unreadable or broken work, forms that read as something else, a face that reads as a mask or a mascot, anything that looks like an existing character, anything ugly. $RULE6 Return ONLY a JSON object: {\"agent\":\"C\",\"goal\":\"CRUMBLE $L\",\"models\":[{\"id\":\"\",\"showstoppers\":[],\"unwanted_readings\":[{\"reading\":\"\",\"where\":\"\",\"typical_viewer_would_see\":true}],\"issues\":[{\"name\":\"\",\"severity\":\"P0-P3\",\"evidence\":\"\",\"fix\":\"\"}],\"expert_test\":\"what would a character artist say?\",\"verdict\":\"X/10 with explanation\"}]}"
T0=$(date +%s%3N)
run A $E "$A" & run B $R "$B" & run C $R "$C" & wait
T1=$(date +%s%3N)
D="You are Agent D - Parliament Moderator. SDF SKILL: $R/sdf-skill.md. $BRIEF $SHOW $VIEWS (in $R; look at the images yourself). Earlier moderator reports, if any, are the *-D.txt files in $R.
Agent A report (blind): $(cat $O/$L-A.txt)
Agent B report: $(cat $O/$L-B.txt)
Agent C report (SURFACE PROMINENTLY): $(cat $O/$L-C.txt)
CRITICAL: Aggregate ALL showstoppers from A, B, C into all_showstoppers per model (each prefixed with its agent). Rule 6: you may NOT set aside an unwanted reading that A or C says a typical viewer would see; it stays a showstopper until the design changes. If a model's list is non-empty its verdict is DO NOT COMMIT. Return ONLY a JSON object: {\"agent\":\"D\",\"model_version\":\"$L\",\"models\":[{\"id\":\"\",\"all_showstoppers\":[],\"verdict\":\"COMMIT / DO NOT COMMIT\"}],\"contradictions\":[],\"consensus\":{},\"choice\":\"which model to build (if this is a concept round) and why\",\"action_items\":{\"P0\":[],\"P1\":[],\"P2\":[]},\"next_iteration_focus\":\"\"}"
run D $R "$D"
T2=$(date +%s%3N)
echo "{\"abc_parallel_wall_ms\":$((T1-T0)),\"total_ms\":$((T2-T0))}" > $O/$L-wall.json
echo done $L
