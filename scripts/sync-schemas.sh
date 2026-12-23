#!/usr/bin/env bash
# Vendor JMRI's JSON schemas at a given release tag into ./schemas.
# Usage: scripts/sync-schemas.sh <path-to-JMRI-checkout> <tag>   e.g. ... ~/src/JMRI v5.19.2
set -euo pipefail

JMRI_DIR="${1:?path to a JMRI git checkout}"
TAG="${2:?JMRI release tag, e.g. v5.19.2}"
SRC="java/src/jmri/server/json"
DEST="$(cd "$(dirname "$0")/.." && pwd)/schemas"

git -C "$JMRI_DIR" cat-file -e "$TAG^{commit}"
COMMIT="$(git -C "$JMRI_DIR" rev-parse "$TAG^{commit}")"

rm -rf "$DEST"
mkdir -p "$DEST"

# Only message schemas (and the shared $defs files they $ref). Excludes the
# draft 2020-12 meta-schema copy and schema-map.json, which are JMRI-internal.
git -C "$JMRI_DIR" ls-tree -r --name-only "$TAG" -- "$SRC" \
  | grep -E '\.json$' \
  | grep -vE '(schema-map\.json|json-schema\.draft2020-12\.json)$' \
  | while read -r f; do
      rel="${f#$SRC/}"
      mkdir -p "$DEST/$(dirname "$rel")"
      git -C "$JMRI_DIR" show "$TAG:$f" > "$DEST/$rel"
    done

printf '{\n  "jmriTag": "%s",\n  "jmriCommit": "%s"\n}\n' "$TAG" "$COMMIT" > "$DEST/SOURCE.json"
echo "Vendored $(find "$DEST" -name '*.json' ! -name SOURCE.json | wc -l | tr -d ' ') schemas from JMRI $TAG ($COMMIT)"
