import {characterGLB} from './src/glb.js'
import {characterPLY} from './src/points.js'
const glb=characterGLB(),ply=characterPLY()
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const get = p=>read(p,'utf8')
const embed = (p,type)=>'data:'+type+';base64,'+read(p).toString('base64')
const js = await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:['es2020'],minify:true,legalComments:'inline',define:{CHARACTER_GLB:JSON.stringify(Buffer.from(glb).toString('base64')),ARTWORK:JSON.stringify(embed('src/kai.png','image/png'))}})
let css=get('src/style.css').replace(/@file\(([^)]+)\)/g,(_,path)=>'url('+embed('node_modules/@fontsource/'+path,'font/woff2')+')')
const notices=['three','@fontsource/space-grotesk','@fontsource/ibm-plex-mono','@fontsource/silkscreen','@fontsource/press-start-2p'].map(x=>get('node_modules/'+x+'/LICENSE')).join('\n\n')
const page=get('src/index.html').replace('/* CSS */',()=>css).replace('/* APP */',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('/* NOTICES */',()=>notices)
mkdirSync('dist',{recursive:true})
write('dist/index.html',page)
write('dist/Kai-Character.glb',glb)
write('dist/Kai-Vertices.ply',ply)

import {zipSync} from 'three/addons/libs/fflate.module.js'
const files={'Kai-Vertices.ply':ply,'Kai-Character.glb':glb,'Forma.html':read('dist/index.html'),'README.md':read('README.md')}
for(const name of ['build.mjs','loop.mjs','package.json','package-lock.json','README.md','src/index.html',
  'src/style.css','src/nurbs.js','src/renderer.js','src/details.js','src/main.js',
  'src/arcade.js','src/skyline.js','src/refine.js','src/character.js','src/points.js','src/glb.js','src/stage.js','src/kai.png','test/character.test.js','test/surfaces.test.js']) files['source/'+name]=read(name)
write('dist/forma.zip',zipSync(files,{level:6,mtime:new Date(2026,11,12)}))
