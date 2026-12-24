cd /tmp/claude-0/s/088318727467/scratchpad/ana-pub/lucidleangoose; O=../../real/dressed-final.out
timeout 1200 node scripts/ana-dressed-check.mjs app > $O 2>&1
echo "ok lines: $(grep -c '^ok' $O)"; grep -vE '^ok|agent-proxy|:443' $O | cut -c1-240 | head -8
if ! grep -q '^all passed' $O; then echo "NOT PUSHED: the check did not pass"; exit 1; fi
git fetch -q origin master; if ! git merge-base --is-ancestor origin/master HEAD; then echo "NOT PUSHED: master moved"; exit 1; fi
git push origin HEAD:refs/heads/master 2>&1 | tail -1; git fetch -q origin master; echo "master is $(git rev-parse --short origin/master), build is $(git rev-parse --short HEAD)"; date -u +%T
