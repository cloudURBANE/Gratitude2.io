#!/bin/bash
# encode.sh frames_dir mix.wav: two passes to a size, H.264 that every phone plays, the index at the front
set -e; cd "$(dirname "$0")/../.."; out=static/film; mkdir -p $out; rate=${RATE:-2150}; log=$(mktemp -d); v="-framerate 24 -i $1/%04d.png"; x="-c:v libx264 -preset veryslow -profile:v high -level 3.1 -pix_fmt yuv420p -b:v ${rate}k -maxrate 5000k -bufsize 7000k -g 48 -bf 3 -x264-params aq-mode=3:aq-strength=0.9:psy-rd=0.9,0.05:deblock=0,0 -vf format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
scale="-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"; x=${x/-vf format=yuv420p/$scale}
nice ffmpeg -v error -y $v $x -pass 1 -passlogfile $log/p -an -f null /dev/null
nice ffmpeg -v error -y $v -i "$2" $x -pass 2 -passlogfile $log/p -c:a aac -b:a 160k -ac 2 -ar 48000 -shortest -movflags +faststart -map_metadata -1 $out/intro.mp4
nice ffmpeg -v error -y -i "$1/${POSTER:-0024}.png" -vf scale=960:-2 -q:v 5 $out/poster.jpg; rm -r $log; ls -l $out
