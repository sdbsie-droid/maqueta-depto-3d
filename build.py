import subprocess,sys
subprocess.run(['npx','esbuild','main.js','--bundle','--minify','--format=iife','--loader:.jpg=dataurl','--outfile=bundle.js'],check=True,shell=True)
t=open('template.html',encoding='utf-8').read()
b=open('bundle.js',encoding='utf-8').read().replace('</script>','<\\/script>')
open('maqueta-depto.html','w',encoding='utf-8').write(t.replace('/*BUNDLE*/',b))
print('ok')
