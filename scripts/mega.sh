#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
lib=firmware/Arduino/RoboPath
for d in "$lib"/examples/* studio/generated/* TeamCode; do
 test -d "$d" || continue
 echo "## ${d##*/}"
 arduino-cli compile --jobs 2 -b arduino:avr:mega --library "$lib" "$d"
done
