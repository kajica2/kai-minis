import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {PLYLoader} from 'three/addons/loaders/PLYLoader.js'
import {portrait,turnHead,sculpture} from '../src/character.js'
import {VertexCloud} from '../src/stage.js'
import {characterGLB} from '../src/glb.js'
import {characterPLY} from '../src/points.js'
test('Head turn is reversible and leaves the hand, clothing and microphone fixed',()=>{
  const geo=portrait().geometry,pos=geo.attributes.position.array
  const base=pos.slice()
  turnHead(geo,base,.097,.26)
  let changed=0
  for(const [i,face] of sculpture().entries()){
    const range=a=>a.subarray(i*9,i*9+9)
    if(['Face','Hair','Sunglasses'].includes(face.part)){
      assert.notDeepEqual(range(base),range(pos))
      changed++
    }else if(face.part!=='Neck')assert.deepEqual(range(base),range(pos))
  }
  assert.ok(changed>200)
  turnHead(geo,base,0,0)
  assert.ok(base.every((value,i)=>value===pos[i]))
})
test('Nine independent GLB parts, clean head pivot, no stage or camera',async()=>{
  const bytes=characterGLB()
  const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+new DataView(bytes.buffer).getUint32(12,true))))
  assert.equal(json.meshes.length,9)
  assert.deepEqual(json.nodes[1].children.map(i=>json.nodes[i].name),['Face','Hair','Sunglasses'])
  assert.equal(json.cameras,undefined)
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
  let triangles=0
  scene.traverse(node=>{
    if(!node.isMesh)return
    triangles+=node.geometry.index.count/3
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite))
  })
  assert.equal(triangles,sculpture().length)
  assert.equal(scene.getObjectByName('Hand').parent.name,'Kai')
  assert.equal(scene.getObjectByName('Sunglasses').parent.name,'Head')
})
test('All model vertices and colored surface samples round-trip as PLY',()=>{
  const cloud=new VertexCloud(portrait()),geo=new PLYLoader().parse(characterPLY().buffer)
  const {position,color}=geo.attributes
  assert.equal(position.count,cloud.points.length+cloud.samples.length/7)
  assert.equal(position.count,color.count)
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(color.array.every(n=>n>=0&&n<=1))
  assert.ok(position.count>100000)
  geo.computeBoundingBox()
  assert.ok(geo.boundingBox.max.y<.30&&geo.boundingBox.min.y>-.30)
})
import {PerspectiveCamera} from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {Topology} from '../src/stage.js'
import {Arcade} from '../src/arcade.js'
import {skyline} from '../src/skyline.js'

test('Dense mesh, unique indexed edges and sufficient surface sampling',()=>{
  const cloud=new VertexCloud(portrait())
  assert.equal(cloud.points.length,14493)
  assert.equal(cloud.faces.length,27088)
  assert.equal(cloud.sampleCount+cloud.points.length,349216)
  assert.equal(cloud.buffer,undefined)
  const keys=new Set()
  for(const [a,b] of cloud.edges){
    const key=Math.min(a,b)+','+Math.max(a,b)
    assert.ok(!keys.has(key));keys.add(key)
    assert.ok(Math.hypot(...cloud.points[a].map((v,i)=>v-cloud.points[b][i]))<=.301)
  }
})
test('Arcade changes pose while preserving the fixed city and its transparent separation',t=>{
  globalThis.document={createElement:()=>createCanvas(1,1)}
  t.after(()=>{delete globalThis.document})
  const w=640,h=360,wall=createCanvas(w,h),layer=createCanvas(w,h)
  const frame=c=>c.getContext('2d').getImageData(0,0,w,h).data
  const model=portrait(),view=new Arcade(new Topology(layer,model)),camera=new PerspectiveCamera(37,w/h,.15,80)
  skyline(wall)
  const city=frame(wall)
  camera.position.set(8,0,9);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  view.render(camera)
  const initial=frame(layer)
  const count=initial.filter((v,i)=>i%4===3&&v===255).length
  assert.ok(count>12000&&count<w*h*.55)
  model.rotation.y=.85;model.updateMatrixWorld();view.render(camera)
  assert.ok(frame(layer).some((value,i)=>value!==initial[i]))
  assert.deepEqual(city,frame(wall))
  assert.ok(view.hits.every(n=>n<=view.model.faces.length))
  assert.ok(view.model.depth.every(Number.isFinite))
})
