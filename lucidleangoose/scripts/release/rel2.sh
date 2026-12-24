# rel2.sh <commit> <message file>: build the app from a commit in the full worktree, check it, commit app/ on top. No push.
D=/tmp/claude-0/s/088318727467/scratchpad; HELD='ana-layers|ana-flesh|ana-head-sdf|ana-quiet'
stop() { echo "STOP: $1"; exit 1; }
cd $D/ana-pub/lucidleangoose || stop folder
git checkout -q -- . ; git clean -fdq app dist public; rm -rf dist; git checkout -q --detach $1 || stop checkout; [ -z "$(git status --porcelain)" ] || { git status --short | head; stop "not clean"; }
(cd .. && git archive $1 drift-city/src inklet/finkapp/apps packages/finkgame | tar -x); nice -n 3 node --test --test-concurrency=3 tests/*.test.js > $D/rel-tests.log 2>&1; grep -E '^# (tests|pass|fail)' $D/rel-tests.log; grep -q '^# fail 0' $D/rel-tests.log || { grep '^not ok' $D/rel-tests.log | head; stop tests; }
unset SHIPPED; nice -n 5 npx vite build --emptyOutDir > $D/rel-build.log 2>&1 || { tail -5 $D/rel-build.log; stop build; }; grep built $D/rel-build.log
nice -n 5 node scripts/offline.mjs app/Lucid-Goose.html 2>&1 | tail -1
cp -r dist/. app/; [ -z "$(find app public dist | grep -E "$HELD|ana-suit\.bin")" ] || stop "held or suit file in the build"
git add -A app; git commit -qF $2; git show --stat HEAD | tail -1; git log -m --name-only --format= origin/master..HEAD | grep -E "$HELD" && stop "held file in the history"
timeout 200 node scripts/start-built.mjs app; echo "start-built exit $?"; git rev-parse --short HEAD; date -u +%T
