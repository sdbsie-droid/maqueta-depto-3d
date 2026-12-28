import subprocess,sys
subprocess.run(['npx','esbuild','main.js','--bundle','--minify','--format=iife','--loader:.jpg=dataurl','--outfile=bundle.js'],check=True,shell=True)
t=open('template.html',encoding='utf-8').read()
b=open('bundle.js',encoding='utf-8').read().replace('</script>','<\\/script>')
html=t.replace('/*BUNDLE*/',b)
for n in ('maqueta-depto.html','index.html'): open(n,'w',encoding='utf-8').write(html)   # index.html para GitHub Pages
print('ok')
