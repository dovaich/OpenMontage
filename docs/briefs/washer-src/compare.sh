#!/bin/bash
# before/after reel: old «الريموت النووي» (left) vs new «الغسالة النووية» (right). parts are encoded in parallel
O=../../remote/renders/final_vertical.mp4; N=../renders/final_vertical.mp4; i=0
for p in "0.2 0.2 2.9" "12.9 11.0 3.6" "45.9 15.4 2.1" "26.6 27.6 2.6" "51.3 58.7 2.8"; do set -- $p
ffmpeg -y -loglevel error -threads 2 -ss $1 -t $3 -i $O -ss $2 -t $3 -i $N -loop 1 -t $3 -i cmp$i.png -filter_complex "[0:v]scale=528:-2,crop=528:938,fps=30,setsar=1[a];[1:v]scale=528:-2,crop=528:938,fps=30,setsar=1[b];color=0x17102a:s=1080x1920:r=30:d=$3[c];[c][a]overlay=8:483[d];[d][b]overlay=544:483[e];[e][2:v]overlay=0:0,format=yuv420p[v]" -map "[v]" -map 1:a -t $3 -c:v libx264 -preset fast -crf 18 -c:a aac -ar 48000 cmp_$i.mp4 &
i=$((i+1)); done; wait
for k in 0 1 2 3 4; do echo "file cmp_$k.mp4"; done > cmp.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i cmp.txt -c copy -movflags +faststart ../renders/before_after.mp4
