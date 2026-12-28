// Optional video render. Run npm run loop with FFmpeg and libx264 on PATH.
import {createCanvas} from '@napi-rs/canvas'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {PerspectiveCamera} from 'three'
import {portrait,turnHead} from './src/character.js'
import {Topology} from './src/stage.js'
import {Arcade,gridSize} from './src/arcade.js'
import {skyline} from './src/skyline.js'
globalThis.document={createElement:()=>createCanvas(1,1)}
const {sin,cos,PI}=Math
const [w,h]=gridSize({width:1920,height:1080})
const air=createCanvas(w,h),layer=createCanvas(w,h),film=createCanvas(w,h)
const c=film.getContext('2d'),model=portrait(),base=model.geometry.attributes.position.array.slice()
const camera=new PerspectiveCamera(37,w/h,.15,80),view=new Arcade(new Topology(layer,model))
skyline(air)
mkdirSync('dist',{recursive:true})
const fps=30,frames=fps*10
const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
  '-video_size',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-an',
  '-vf','scale=1920:1080:flags=neighbor:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264',
  '-threads','4','-preset','medium','-crf','15','-movflags','+faststart','dist/Kai-Arcade.mp4'],
  {stdio:['pipe','inherit','inherit']})
const finished=once(encoder,'close')
// Sample a closed path without repeating the first frame at the loop boundary.
for(let i=0;i<frames;i++){
  const t=2*PI*i/frames,yaw=.825+.369*sin(t)+.029*sin(2*t),pitch=.023+.062*sin(t*2)
  const d=11.25+.29*sin(t)
  camera.position.set(d*cos(pitch)*sin(yaw),d*sin(pitch),d*cos(pitch)*cos(yaw))
  camera.lookAt(0,0,0);camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[8]=-.129*sin(yaw)*(.83+.17*sin(2*yaw))
  camera.projectionMatrix.elements[9]=.018
  camera.updateMatrixWorld()
  model.rotation.set(.012*sin(t*2),.028*sin(t*2),.015*sin(t),'YXZ')
  model.updateMatrixWorld()
  turnHead(model.geometry,base,.026*sin(4*t),.069*sin(2*t))
  view.render(camera)
  c.drawImage(air,0,0);c.drawImage(layer,0,0)
  if(!encoder.stdin.write(c.getImageData(0,0,w,h).data))await once(encoder.stdin,'drain')
}
encoder.stdin.end()
const [code]=await finished
if(code!==0)throw Error('FFmpeg exited with '+code)
console.log('Rendered '+frames+' frames')
