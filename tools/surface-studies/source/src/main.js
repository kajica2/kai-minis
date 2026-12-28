import {Arcade} from './arcade.js'
import {skyline} from './skyline.js'
import {portrait,turnHead} from './character.js'
import {studioWall,Topology} from './stage.js'
import {Scene,PerspectiveCamera,Mesh,Vector2,Vector3,Raycaster,MathUtils} from 'three'
import {forms,Patch} from './nurbs.js'
import {Studio,atlas} from './renderer.js'
import {fragments,backdrop,drawIcons} from './details.js'
const $=id=>document.getElementById(id)
const {PI,sin,cos,min,max,exp}=Math
const clamp=MathUtils.clamp
const canvas=$('surface'),air=$('air'),panel=$('panel')
const studio=new Studio(canvas),camera=new PerspectiveCamera(37,1,.15,80),scene=new Scene()
const ray=new Raycaster(),mouse=new Vector2(),parallax=new Vector2(),zero=new Vector2()
const brush={p:new Vector3(),normal:new Vector3(0,0,1),strength:0}
const image=new Image()
const pieces=fragments(studio.material)
const character=portrait(studio.material)
const points=$('topology'),wire=new Topology(points,character)
const base=character.geometry.attributes.position.array.slice()
const arcade=new Arcade(wire)
let mode=3
const views=Array.from($('views').children)
views.forEach((btn,i)=>btn.onclick=()=>{view((i+3)%4);openPanel(false)})
function view(id){
  const changed=mode!==id
  mode=character.userData.mode=id
  canvas.style.opacity=id===3?'0':'1'
  document.body.classList.toggle('arcade',id===3)
  if(changed)stageArt()
  document.querySelector('.kicker').textContent=(id===2?wire.points.length+wire.sampleCount:wire.points.length).toLocaleString('en-US')+(id===2?' points':' vertices')
  views.forEach((btn,i)=>btn.setAttribute('aria-pressed',(i+3)%4===id))
  dirty=true
}
for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
  dot.setAttribute('cx',4.7+7.3*i);dot.setAttribute('cy',4.7+7.3*j);dot.setAttribute('r',1.45)
  dot.setAttribute('fill','currentColor');dot.setAttribute('stroke','none');views[3].firstChild.append(dot)
}
$('model').onchange=()=>{select(Number($('model').value));openPanel(false)}
const isSinger=()=>current===5
const stageArt=()=>{if(!isSinger()||!ready)backdrop(air);else if(mode===3)skyline(air);else studioWall(air,image)}

const shapes=new Map()
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches
let current=5,patch,object,paused=quiet,automatic=!quiet,grid=false,immersive=false,ready=false
let t=0,clock=0,last=0,tap=0,away=0,zoom=1,targetZoom=1,enter=1
let drag=null,inside=false,dirty=true,yaw=0,pitch=0,turn=0,tilt=0
let speed,force,motion
const buttons=forms.map((form,i)=>{
  const b=document.createElement('button')
  b.type='button';b.className='tip';b.setAttribute('aria-label',form)
  b.dataset.tip=form+' · '+(i+1)
  b.onclick=()=>{openPanel(false);select(i)}
  $('picker').append(b)
  return b
})
drawIcons(buttons)
function setPrint(){
  if(ready)studio.setPrint(atlas(image,current,grid&&!isSinger()))
  dirty=true
}
function select(id){
  if(!ready)return
  current=id
  if(object)scene.remove(object)
  const isKai=isSinger()
  if(isKai){
    object=character;view(3)
    scene.remove(pieces.mesh)
    patch=null
  }else{
    document.body.classList.remove('arcade')
    canvas.style.opacity='1'
    if(!shapes.has(id))shapes.set(id,new Patch(id))
    patch=shapes.get(id)
    object=new Mesh(patch.geo,studio.material)
    object.userData.form=id
    brush.strength=0
    patch.update(t,motion,0,brush,true)
    scene.add(pieces.mesh)
  }
  $('picker').hidden=isKai;$('views').hidden=!isKai
  $('mesh').hidden=$('shards').hidden=isKai
  $('getModel').hidden=!isKai
  $('model').value=id
  $('response').textContent=isKai?'Pointer strength':'Deformation'
  $('act').textContent=isKai?'Head movement':'Surface motion'
  if(!isKai)document.querySelector('.kicker').textContent='NURBS primitive'
  document.querySelector('.hints span').lastChild.textContent=isKai?'Move to turn':'Move to deform'
  wire.clear();stageArt()
  scene.add(object)
  setPrint()
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
  $('name').textContent=isKai?'Kai':forms[id]
  canvas.setAttribute('aria-label',(isKai?'Kai. Move to turn the singer':forms[id]+'. Move to deform')+', drag to orbit or scroll to zoom. Arrow keys rotate. Space pauses motion.')
  turn=tilt=0;yaw=pitch=0;zoom=targetZoom=1
  away=0
  if(isKai){turn=yaw=.835;tilt=pitch=.012;clock=0}
  else if(!automatic){turn=yaw=.14;tilt=pitch=.08}
  enter=paused||quiet?1:.78
}
function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  camera.aspect=w/h
  studio.resize(w,h)
  air.width=points.width=canvas.width;air.height=points.height=canvas.height;stageArt()
  dirty=true
}
function openPanel(open){
  panel.hidden=!open
  $('adjust').setAttribute('aria-expanded',open)
}
function syncControls(){
  $('auto').setAttribute('aria-checked',automatic)
  $('pause').setAttribute('aria-label',paused?'Play motion':'Pause motion')
  $('pause').dataset.tip=paused?'Play · Space':'Pause · Space'
  $('pause').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="'+(paused?'M7 4v16l13-8z':'M6.5 5h3.75v14H6.5zm7.25 0h3.75v14h-3.75z')+'"/></svg>'
  $('mesh').setAttribute('aria-checked',grid)
  $('shards').setAttribute('aria-checked',pieces.mesh.visible)
  dirty=true
}
function sliders(){
  for(const el of panel.querySelectorAll('input')){
    el.previousElementSibling.value=el.value+'%'
    el.style.setProperty('--n',el.value+'%')
  }
  speed=+$('speed').value/45
  motion=+$('motion').value/50
  force=+$('force').value/65
  dirty=true
}
function auto(){
  automatic=!automatic
  turn=yaw;tilt=pitch
  if(automatic){
    if(!speed){$('speed').value=45;sliders()}
    paused=false;away=0
  }
  syncControls()
}
function reset(){
  for(const el of panel.querySelectorAll('input'))el.value=el.defaultValue
  grid=false;automatic=!quiet;paused=quiet;pieces.mesh.visible=true
  t=clock=0;away=0;tap=0;turn=tilt=yaw=pitch=0;zoom=targetZoom=1
  inside=false;parallax.set(0,0)
  sliders();syncControls();select(current)
}
$('auto').onclick=auto
$('pause').onclick=()=>{paused=!paused;turn=yaw;tilt=pitch;syncControls()}
$('adjust').onclick=()=>openPanel(panel.hidden)
$('close').onclick=()=>{openPanel(false);$('adjust').focus()}
$('mesh').onclick=()=>{grid=!grid;syncControls();setPrint()}
$('shards').onclick=()=>{pieces.mesh.visible=!pieces.mesh.visible;syncControls()}
$('reset').onclick=reset
panel.oninput=event=>{
  sliders()
  if(event.target===$('speed')){
    automatic=speed>0
    if(automatic)paused=false
    syncControls()
  }
}
document.addEventListener('pointerdown',event=>{
  if(!panel.hidden&&!panel.contains(event.target)&&!$('adjust').contains(event.target))openPanel(false)
})
let hideTimer
function reveal(){
  if(!immersive)return
  $('exit').classList.remove('fade')
  clearTimeout(hideTimer)
  hideTimer=setTimeout(()=>$('exit').classList.add('fade'),1700)
}
function showFull(flag){
  immersive=flag
  $('chrome').hidden=flag;$('exit').hidden=!flag
  openPanel(false);reveal();fit()
}
async function full(){
  if(immersive){
    if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
    showFull(false)
  }else{
    showFull(true)
    try{await document.documentElement.requestFullscreen()}catch{/* Use a clean in-window view. */}
  }
}
document.addEventListener('fullscreenchange',()=>showFull(!!document.fullscreenElement))
$('full').onclick=$('exit').onclick=full
window.addEventListener('pointermove',reveal)
function locate(event){
  mouse.set(2*event.clientX/canvas.clientWidth-1,1-2*event.clientY/canvas.clientHeight)
  inside=true;dirty=true
}
canvas.onpointermove=e=>{
  if(!e.isPrimary)return
  locate(e)
  if(drag){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    const scale=4.3/min(canvas.clientHeight,canvas.clientWidth)
    if(Math.hypot(dx,dy)>3)drag.moved=true
    if(drag.moved){
      turn=drag.yaw-dx*scale;tilt=clamp(drag.pitch+dy*scale,-1.42,1.42)
      away=2.2
    }
  }
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  locate(e)
  drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
  tap=1
  turn=yaw;tilt=pitch
}
function release(e){
  if(!e.isPrimary)return
  if(drag?.moved)away=2
  drag=null
  if(e.pointerType!=='mouse')inside=false
  dirty=true
}
canvas.onpointerup=release
canvas.onpointercancel=release
canvas.onpointerleave=()=>{inside=false;dirty=true}
canvas.onwheel=e=>{
  e.preventDefault()
  targetZoom=clamp(targetZoom*exp(-e.deltaY*(e.deltaMode?.035:.001)),.68,1.68)
  dirty=true
}
canvas.ondblclick=()=>{turn=isSinger()?.835:0;tilt=0;targetZoom=1;away=0;dirty=true}
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select'))return
  const key=e.key.toLowerCase()
  if(key==='escape'){if(immersive)full();else openPanel(false)}
  if(key==='f')full()
  if(key==='a')auto()
  if(key==='r')reset()
  if(key===' '&&!e.target.matches('button')){e.preventDefault();$('pause').click()}
  if(key>='1'&&key<='5'&&key.length===1)(isSinger()?views:buttons)[Number(key)-1]?.click()
  if(key==='k')select(5)
  if(key.startsWith('arrow')){
    e.preventDefault()
    away=2.4;dirty=true
    turn=turn+(key==='arrowright'?.22:key==='arrowleft'?-.22:0)
    tilt=clamp(tilt+(key==='arrowup'?.18:key==='arrowdown'?-.18:0),-1.42,1.42)
  }
}
function pose(dt){
  const narrow=camera.aspect<1&&canvas.clientWidth<=740
  const compact=canvas.clientHeight<=570&&camera.aspect>=1
  const damping=1-exp(-dt*9)
  away=max(0,away-dt)
  if(automatic&&!drag&&!paused&&away<=0){
    clock+=dt*speed
    const goal=isSinger()?.812+.30*sin(clock*.33)+.064*sin(clock*.72):.43*sin(clock*.31+.36)+.135*sin(clock*.69)
    turn=goal+Math.round((turn-goal)/(2*PI))*2*PI
    tilt=isSinger()?.03+.060*sin(clock*.39):.19*sin(clock*.39+.83)+.09
  }
  const smooth=drag?1-exp(-dt*21):automatic&&!away&&!paused?1-exp(-dt*2.4):damping
  yaw+=(turn-yaw)*smooth;pitch+=(tilt-pitch)*smooth
  parallax.lerp(inside&&!drag?.moved?mouse:zero,1-exp(-dt*3.6))
  zoom+=(targetZoom-zoom)*damping
  enter+=(1-enter)*damping
  let dist=[10.92,9.55,10.85,10.50,11.05,12.52][current]
  dist*=max(compact?1.16:1,(isSinger()?.993:current===1?.88:.968)/camera.aspect)
  dist*=1+(isSinger()?.014:.034)*sin(.52*clock)
  if(!compact&&!immersive&&!narrow)dist*=1+.16*clamp(780/canvas.clientHeight-1,0,.8)
  dist/=zoom
  camera.position.set(dist*cos(pitch)*sin(yaw),dist*sin(pitch),dist*cos(pitch)*cos(yaw))
  camera.lookAt(0,0,0)
  camera.updateProjectionMatrix()
  // Subtle vertical lens shift reserves the control rail. Keep room on
  // shorter tablet and laptop screens when the near edge turns forward.
  const rail=clamp(740/canvas.clientHeight-1,0,.85)
  camera.projectionMatrix.elements[9]=-2*(immersive?0:narrow?.057:compact?.024:.044+rail*.026)
  if(isSinger()){
    camera.projectionMatrix.elements[8]=-(narrow?.214:.169/Math.max(.92,camera.aspect*.72))*sin(yaw)*(.83+.17*sin(2*yaw))
    camera.projectionMatrix.elements[9]=-2*(immersive?.005:narrow?.069:compact?.019:.048+rail*.026)
  }
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  if(isSinger()){
    const x=force*parallax.x,y=force*parallax.y
    object.rotation.set(-.098*y,.21*x,.022*x,'YXZ')
    object.updateMatrixWorld()
    // Rigid skull motion with a soft transition over the neck. All coincident
    // triangle corners move together. Only the character has a moving rig.
    const nod=.024*motion*sin(t*1.38)-.102*y,swivel=.047*sin(t*.71)*motion+.135*x
    turnHead(object.geometry,base,nod,swivel)
    return
  }
  const a=parallax.x*.24,b=parallax.y*.21
  const theta=[.30+.12*sin(t*.26),-.08,.01,.07,.25][current]
  object.rotation.set([-.13,-.07,.05,-.18,-.28][current]-b,[.45,-.04,.02,.06,-.02][current]+a,theta-(1-enter)*.87,'YXZ')
  object.scale.setScalar(enter)
  object.updateMatrixWorld()
}
function draw(dt){
  if(!ready)return
  if(!paused)t+=dt
  pose(dt)
  if(isSinger()){
    if(mode===3){arcade.render(camera);return}
    studio.draw(scene,camera)
    if(mode)wire.paint(camera,mode);else wire.clear()
    return
  }
  if((inside||tap>.30)&&!drag?.moved&&force>0){
    ray.setFromCamera(mouse,camera)
    const hit=ray.intersectObject(object,false)[0]
    if(hit){
      brush.p.copy(object.worldToLocal(hit.point))
      brush.normal.copy(camera.position)
      object.worldToLocal(brush.normal).sub(brush.p).normalize()
      brush.strength=force*(1.06+tap*.75)
    }else brush.strength=0
  }else if(tap<.12||drag?.moved)brush.strength=0
  tap*=exp(-dt*5)
  patch.update(t,motion,dt,brush)
  if(pieces.mesh.visible)pieces.animate(t,camera,parallax)
  studio.draw(scene,camera)
}
let settle=0
function frame(now){
  const dt=min(.072,max(.001,(now-last)/1000))
  last=now
  if(dirty)settle=1.35
  if(!paused||settle>0||drag){
    draw(dt);settle-=dt;dirty=false
  }
  requestAnimationFrame(frame)
}
$('capture').onclick=()=>{
  if(!ready)return
  const output=document.createElement('canvas')
  output.width=air.width;output.height=air.height
  const c=output.getContext('2d')
  c.drawImage(air,0,0)
  if(isSinger()&&mode===3)arcade.render(camera)
  else{studio.draw(scene,camera);c.drawImage(canvas,0,0)}
  c.drawImage(points,0,0)
  output.toBlob(blob=>{
    if(!blob)return
    const url=URL.createObjectURL(blob),link=document.createElement('a')
    link.download='Forma-'+(isSinger()?'Kai':forms[current])+'.png';link.href=url;link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  },'image/png')
}
$('getModel').onclick=()=>{
  const raw=atob(CHARACTER_GLB)
  const bytes=Uint8Array.from(raw,x=>x.charCodeAt(0))
  const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
  const a=document.createElement('a')
  a.href=url;a.download='Kai-Character.glb';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
if(location.protocol==='file:')$('offline').hidden=true
else {
  // Keep a normal link available even if the browser cannot preload a blob.
  const link=$('offline')
  let pending=false
  function prepare(){
    if(pending)return
    pending=true
    fetch(link.href).then(async response=>{
      if(!response.ok)throw Error('Missing archive')
      const blob=await response.blob()
      if(await blob.slice(0,2).text()!=='PK')throw Error('Invalid archive')
      link.href=URL.createObjectURL(blob)
    }).catch(()=>{pending=false})
  }
  $('adjust').addEventListener('click',prepare)
}
window.addEventListener('resize',fit)
window.addEventListener('blur',()=>{inside=false;drag=null;dirty=true})
document.addEventListener('visibilitychange',()=>{last=performance.now();dirty=true})
sliders();syncControls();fit()
image.onload=()=>{
  ready=true
  scene.add(pieces.mesh)
  select(5);enter=1
  draw(.017);last=performance.now();requestAnimationFrame(frame)
}
image.onerror=()=>{$('status').textContent='Unable to load the artwork. Reload the page to try again.'}
image.src=ARTWORK
