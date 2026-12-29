#!/bin/bash
# Bakes one place of Zenith City roughly and takes pictures of it in the real game, in about a minute:
#   AREA=x0,z0,x1,z1,y0,y1 ONLY=lobby tools/zenith/look.sh OUT.png "x,y,z,yaw,pitch" ...      (up to eight views; SIGNS=1 draws the sign sheet again first)
# This overwrites maps/zenith and shared/zenith-solid.js with the one place. Never commit those: the full bake is node tools/zenith.mjs
cd "$(dirname "$0")/../.." || exit 1
export WORK=${WORK:-$PWD/.zen} MAP=zenith; mkdir -p "$WORK"
[ -n "$SIGNS" ] && { python3 tools/zenith/tex.py signs || exit 1; }
node tools/zenith.mjs draft > "$WORK/log" 2>&1 || { tail -20 "$WORK/log"; exit 1; }
grep -E "kept|baking| s_" "$WORK/log"
QUICK=zenith node tools/build.mjs && node tools/tour.mjs "$@"
