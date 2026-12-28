import { test } from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Patch,forms} from '../src/nurbs.js'
const pointer=()=>({p:new Vector3(),normal:new Vector3(0,0,1),strength:0})
for (let [id,form] of forms.entries()) {
 test(form+' agrees with the Three.js NURBS evaluator',()=>{
   const patch=new Patch(id)
   const {a,b,U,V,geo,surface}=patch
   const p=new Vector3(),q=new Vector3()
   const brush=pointer()
   for (let t of [0,1.22,13.42]){
     patch.update(t,1,.02,brush)
     for(let i of [0,1,5,Math.floor(U*.31),Math.floor(U*.63),U-1,U]){
       for(let j of [0,1,3,Math.floor(V*.56),V-1,V]){
         // Three.getPoint normalizes across the full knot vector, which includes
         // three extra spans on each side of a periodic spline.
         const active=(axis,t)=> (t-axis.knots[0])/(axis.knots.at(-1)-axis.knots[0])
         surface.getPoint(active(a,i/U),active(b,j/V),p)
         q.fromBufferAttribute(geo.attributes.position,i*(V+1)+j)
         assert.ok(q.distanceTo(p)<.00001,'cached basis diverges from NURBSSurface')
       }
     }
     for (const key of ['normal','position','uv'])assert.ok(geo.attributes[key].array.every(Number.isFinite))
     for(let n=0;n<=V&&a.loop;n++){
       p.fromBufferAttribute(geo.attributes.position,n)
       q.fromBufferAttribute(geo.attributes.position,U*(V+1)+n)
       assert.ok(p.distanceTo(q)<1e-5)
     }
     for(let n=0;n<=U&&b.loop;n++){
       p.fromBufferAttribute(geo.attributes.position,n*(V+1))
       q.fromBufferAttribute(geo.attributes.position,n*(V+1)+V)
       assert.ok(p.distanceTo(q)<1e-5)
     }
   }
 })
 test(form+' responds to a pointer and relaxes after release',()=>{
   const patch=new Patch(id),brush=pointer()
   const point=patch.points[Math.floor(patch.points.length*.44)]
   patch.update(2,1,.02,brush)
   const origin=point.clone()
   brush.p.copy(origin);brush.strength=.92
   for(let n=0;n<10;n++)patch.update(2,1,.022,brush)
   assert.ok(point.z-origin.z>.6)
   brush.strength=0
   for(let n=0;n<40;n++)patch.update(2,1,.052,brush)
   assert.ok(new Vector3().copy(point).distanceTo(origin)<.0005)
 })
}
