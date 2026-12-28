import json,subprocess as sp
E=json.load(open('edit.json')); inp=[];f=[];n=0
stills={'end':'end.png','g_work':'../steam/g_work.png'}
for i,(k,a,b) in enumerate(E):
  p=stills.get(k) or (f'{k}.png' if k.startswith('card') else None)
  if p: inp+=['-loop','1','-framerate','30','-t',f'{b-a:.3f}','-i',p]; x=f'[{i}:v]'
  else: inp+=['-i',f'{k}.mp4']; x=f'[{i}:v]trim={a}:{b},setpts=PTS-STARTPTS,'
  fx=''
  if k.startswith('card') or k=='end': fx=',fade=t=in:st=0:d=0.25:color=0xe9dcc4'
  if k=='end': fx+=f',fade=t=out:st={b-a-0.7}:d=0.7'
  f.append(x+f'scale=1920:1080,fps=30,format=yuv420p,setsar=1{fx}[v{i}]'); n+=1
sp.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(f)+';'+''.join(f'[v{i}]' for i in range(n))+f'concat=n={n}:v=1[v]','-map','[v]','-c:v','libx264','-preset','slow','-b:v','5150k','-minrate','5150k','-maxrate','5150k','-bufsize','10M','-x264-params','nal-hrd=cbr:force-cfr=1','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','silent.mp4'],check=True)
t=0;T={}
for k,a,b in E: T[k]=round(t,2); t+=b-a
T['total']=round(t,2); json.dump(T,open('times.json','w')); print(T)
