#!/usr/bin/env bash
# Waits for an EAS build (and its TestFlight submission, if given) to end, then
# writes the result to the log and the run summary. Fails unless all succeeded.
# Usage, from app/: eas-report.sh <build-id> [submission-id]
# The repo is public, so only print chosen fields: the full JSON has artifact links.
set -euo pipefail

BUILD_ID=${1:-}
SUBMISSION_ID=${2:-}
POLL_SECONDS=${POLL_SECONDS:-60}
DEADLINE=$((SECONDS + ${MAX_WAIT_MINUTES:-180} * 60))
UUID='^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'

for id in "$BUILD_ID" ${SUBMISSION_ID:+"$SUBMISSION_ID"}; do
  [[ $id =~ $UUID ]] || { echo "::error::Not a valid EAS id: '$id'"; exit 1; }
done

report() { # level, text
  echo "::$1::$2"
  echo "- $2" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

# Sets RESULT to the final JSON. Allows a few failed lookups in a row (network blips).
wait_for() { # eas view command, id, name
  local failures=0 status
  while true; do
    if RESULT=$(eas "$1" "$2" --json) && status=$(jq -er .status <<< "$RESULT"); then
      failures=0
      echo "$(date -u +%H:%M:%S) $3: $status"
      case $status in FINISHED | ERRORED | CANCELED) return ;; esac
    else
      failures=$((failures + 1))
      if [ "$failures" -ge 5 ]; then report error "$3: could not read its status from EAS."; exit 1; fi
    fi
    if [ "$SECONDS" -ge "$DEADLINE" ]; then
      report error "$3: still not finished when this run stopped waiting. It may finish later."; exit 1
    fi
    sleep "$POLL_SECONDS"
  done
}

reason() { jq -r '.error.message // "no reason given" | gsub("[\r\n]+"; " ")' <<< "$RESULT"; }

wait_for build:view "$BUILD_ID" "Build"
name=$(jq -r '"\(.platform) \(.appVersion // "?") (build \(.appBuildVersion // "?"))"' <<< "$RESULT")
case $(jq -r .status <<< "$RESULT") in
  FINISHED) report notice "$name: build finished." ;;
  CANCELED) report error "$name: build was canceled."; exit 1 ;;
  *) report error "$name: build failed: $(reason)"; exit 1 ;;
esac

[ -n "$SUBMISSION_ID" ] || exit 0
wait_for submit:view "$SUBMISSION_ID" "TestFlight submission"
case $(jq -r .status <<< "$RESULT") in
  FINISHED) report notice "$name: uploaded to App Store Connect. Apple processes it before it shows in TestFlight." ;;
  CANCELED) report error "$name: TestFlight submission was canceled."; exit 1 ;;
  *) report error "$name: TestFlight submission failed: $(reason)"; exit 1 ;;
esac
