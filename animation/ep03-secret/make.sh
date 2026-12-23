cd "$(dirname "$0")";export NODE_PATH=$(npm root -g);python3 timeline.py|grep total;python3 audio.py >/dev/null;python3 build.py ep.html tl.js props.js story.js;n=16;rm -f seg*.mp4
seq 0 $((n-1))|xargs -P4 -I{} node cap.js ep.html {} $n
ls seg*.mp4|sed "s/.*/file '&'/">l.txt;ffmpeg -v error -y -f concat -safe 0 -i l.txt -i mix.wav -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest "$1";ffprobe -v error -show_entries format=duration,size -of csv "$1"
