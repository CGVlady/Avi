#!/bin/bash
# 1080p middle step (~4.5 Mbit/s) from the 1440p films, sound copied
cd /home/user/avi/videos
for n in 01 02 03 04 05 06 07 08 09; do
  s=p$n-hd.mp4; o=/tmp/claude-0/-home-user-avi/8889002c-28cc-580a-bece-dde0e4dc6512/scratchpad/mid/p$n-mid.mp4
  w=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $s); W=${w%,*}; H=${w#*,}
  if [ $W -ge $H ]; then vf="scale=1920:-2:flags=lanczos"; else vf="scale=-2:1920:flags=lanczos"; fi
  ffmpeg -v error -y -i $s -vf "$vf" -c:v libx264 -preset medium -profile:v high -pix_fmt yuv420p -crf 22 -maxrate 5000k -bufsize 10000k -movflags +faststart -c:a copy $o && echo "done p$n $(stat -c%s $o)"
done
echo ALL-DONE
