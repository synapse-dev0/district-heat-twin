#!/usr/bin/env bash
set -eu
ESB=node_modules/.bin/esbuild
if [ ! -x "$ESB" ];then ESB=node_modules/@esbuild/linux-x64/bin/esbuild;fi
"$ESB" render/export.js --platform=node --bundle --outfile=render/export.cjs
node render/export.cjs "$1"
if [ -z "${BLENDER:-}" ];then
  if [ -x /snap/blender/current/blender ];then BLENDER=/snap/blender/current/blender;else BLENDER=$(command -v blender);fi
fi
"$BLENDER" -b --factory-startup -noaudio -t "${THREADS:-8}" --python-exit-code 2 -P render/bake.py -- "$@"
