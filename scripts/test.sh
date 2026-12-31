#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for f in tests/*.cpp; do
 g++ -std=c++11 -Wall -Wextra -Werror -fsanitize=undefined -Ifirmware/Arduino/RoboPath/src "$f" -o "$tmp/check"
 "$tmp/check"
 echo "PASS $f"
done
python3 tools/replay.py
