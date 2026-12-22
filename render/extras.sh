#!/usr/bin/env bash
set -eu
for view in station exchange; do bash render/bake.sh "$view" 1632 12;done
for view in source entrance banks houses garden east north west yard;do bash render/bake.sh "$view" 1536 9;done
