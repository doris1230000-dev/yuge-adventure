import base64,glob,os,json,sys
src={os.path.basename(f).rsplit('.',1)[0]:'data:image/'+f.rsplit('.',1)[1]+';base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in glob.glob('rig/*.png')+glob.glob('bg/*')}
extra=''.join(open(f).read()+'\n' for f in sys.argv[2:])
open(sys.argv[1],'w').write('<!DOCTYPE html><meta charset=utf-8><style>body{margin:0}</style><canvas id=c width=1920 height=1080></canvas><script>const SRC='+json.dumps(src)+',RIG='+open('rig/rig.json').read()+';\n'+open('engine.js').read()+open('bg.js').read()+extra+'\nwindow.ready=loadAll().then(()=>{initRun()});</script>')
