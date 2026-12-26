# Escribe version.txt (huella de cada archivo). Sube el número solo si algo cambió. Ejecutar antes de cada subida: la app se actualiza con esto.
import hashlib,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
F=sorted([f for f in os.listdir('.') if f.endswith('.js') or f=='index.html']+[os.path.join(d,f) for c in('a','lib','v','f') for d,_,g in os.walk(c) for f in g])
n=''.join(f"{hashlib.sha256(open(f,'rb').read()).hexdigest()} {f}\n" for f in F)
try:v,x=open('version.txt').read().split('\n',1);v=int(v[2:])
except FileNotFoundError:v,x=2,''
if x!=n:v+=1;open('version.txt','w').write(f'v {v}\n{n}')
print('versión',v,len(F),'archivos')
