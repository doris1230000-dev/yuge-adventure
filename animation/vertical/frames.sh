# usage: frames.sh "t t t" "t t t" "t t t" cols
export NODE_PATH=$(npm root -g); python3 build.py ep.html tl.js props.js story.js
rm -rf o oa ob oc; i=0; for n in a b c; do i=$((i+1)); (timeout 110 node shot.js ep.html o$n ${!i} >log$n 2>&1)& done; wait; grep -hi error log? | sort | uniq -c
mkdir o; i=0; for f in oa/* ob/* oc/*; do cp $f o/$(printf %03d $i).jpg; i=$((i+1)); done; ffmpeg -v error -y -i o/%03d.jpg -vf "scale=600:-1,tile=${4}" -frames:v 1 sheet.png
