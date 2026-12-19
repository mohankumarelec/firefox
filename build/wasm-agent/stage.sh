#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <gecko.js/dist> <output-directory>" >&2
  exit 2
fi

source_dir=$1
output_dir=$2
shell_dir=$(cd "$(dirname "$0")" && pwd)
for file in gecko.js gecko.wasm.zst; do
  if [[ ! -s "$source_dir/$file" ]]; then
    echo "Missing release artifact: $source_dir/$file" >&2
    exit 1
  fi
done

mkdir -p "$output_dir"
cp "$source_dir/gecko.js" "$source_dir/gecko.wasm.zst" "$output_dir/"
cp "$shell_dir/index.html" "$shell_dir/agent.js" "$output_dir/"
