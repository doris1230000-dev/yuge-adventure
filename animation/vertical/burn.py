# burn.py <film dir> <output.mp4> [t t t = preview frames only]
import json,sys,subprocess
d,o,*ts=sys.argv[1:];P=json.load(open(d+'/cap/plan.json'));Y=1442
c=['ffmpeg','-v','error','-y','-i',d+'/out.mp4'];f='';p='0:v'
for i,q in enumerate(P):
    c+=['-i',f'{d}/cap/{i:02d}.png'];f+=f"[{p}][{i+1}:v]overlay=0:{Y}:enable='gte(t,{q['t0']})*lt(t,{q['t1']})'[v{i}];";p=f'v{i}'
if ts:f+=f"[{p}]select='"+'+'.join(f'between(t,{float(t)-.02},{float(t)+.0216})' for t in ts)+f"',scale=330:-1,tile={len(ts)}x1[o]";c+=['-filter_complex',f,'-map','[o]','-frames:v','1',o]
else:c+=['-filter_complex',f[:-1],'-map',f'[{p}]','-map','0:a','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',o]
subprocess.run(c,check=True)
