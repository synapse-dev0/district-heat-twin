#!/usr/bin/env bash
set -eu
bash render/bake.sh city 1920 14
bash render/bake.sh district 1776 12
bash render/bake.sh block 1728 13
for scene in room living cut;do bash render/bake.sh "$scene" 1536 14;done
