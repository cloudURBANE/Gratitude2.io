#!/bin/bash
# Makes the intro film. Nothing here is needed to run the game: the finished film is static/film/.
#   ./film.sh setup            Python packages into $FILM_WORK/py (Blender 5.3 as a module, numba, scipy, ...)
#   ./film.sh render [720p|preview]   every frame, two at a time; stop and start it as you like, finished frames are kept
#   ./film.sh cut              compositing, sound, encoding, poster -> static/film/
# Timing and storyboard: shots.py. Sets and animation: scenes.py. Models: cast, ninja, dragon, env. Smoke, fire, grade: comp, edit. Sound: sound.py. Title letters come from client/letters.js.
set -e; cd "$(dirname "$0")"; here=$PWD; export FILM_WORK=${FILM_WORK:-/tmp/film} PYTHONDONTWRITEBYTECODE=1 THREADS=${THREADS:-1}; export OMP_NUM_THREADS=$THREADS OPENBLAS_NUM_THREADS=$THREADS NUMBA_NUM_THREADS=$THREADS; mkdir -p "$FILM_WORK"; PY=${PY:-$FILM_WORK/py/bin/python}; raw=$FILM_WORK/raw; W=${W:-960} H=${H:-540} SPP=${SPP:-4}
[ "$2" = preview ] && { W=480 H=270 SPP=6 STEP=9 raw=$FILM_WORK/preview; }; [ "$2" = 720p ] && { W=1280 H=720 SPP=20; raw=$FILM_WORK/raw720; }
shots="chalk moon title rise swarm glare blade drop roar burst erupt"
worker() { for step in ${STEP:-8 2 1}; do for s in $shots; do mkdir "$raw/.$s.$step.$run" 2>/dev/null || continue; for try in 1 2 3; do timeout ${LIMIT:-5400} nice -n 15 "$PY" scenes.py $s 0 999 $step $W $H $SPP "$raw" >> "$raw/$s.log" 2>&1 && break; echo "$s failed, try $try"; done; done; done; }
case "$1" in
setup) python3 -m venv "$FILM_WORK/py"; "$FILM_WORK/py/bin/pip" -q install bpy==5.3.1 numba scipy scikit-image pillow OpenEXR ;;
render) node logo.mjs > logo.json; mkdir -p "$raw"; run=$$; worker & a=$!; worker & wait $a $!; rmdir "$raw"/.*.$run; ls "$raw"/*/*.exr | wc -l ;;
cut) png=$FILM_WORK/png; mkdir -p "$png" ../../static/film; for s in moon,chalk,rise,glare,drop,blade,burst,swarm erupt,roar,title; do nice -n 15 "$PY" edit.py "$raw" "$png" $s & done; wait; nice "$PY" sound.py "$FILM_WORK/mix.wav"; "$here/encode.sh" "$png" "$FILM_WORK/mix.wav" ;;
*) sed -n 2,6p film.sh ;;
esac
