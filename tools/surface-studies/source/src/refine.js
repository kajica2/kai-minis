// A shared midpoint gets a small curvature correction on soft folds only.
// Treat sharp corners, open boundaries, trim and hard-surface parts as creases.
import {Vector3} from 'three'
const avg=(a,b)=>a.map((v,i)=>(v+b[i])*.5)
const delta=(a,b)=>new Vector3().subVectors(new Vector3(...a),new Vector3(...b))
const normal=([a,b,c])=>delta(b,a).cross(delta(c,a)).normalize().toArray()
const soft=new Set(['Face','Hair','Jacket','Sleeve','Neck','Hand'])
const key=p=>p.map(x=>Math.round(x*1e7)).join(',')
function edgeID(a,b,part){
  const i=key(a),j=key(b)
  return part+'|'+(i<j?i+'|'+j:j+'|'+i)
}
export function refine(faces){
  const edges=new Map(),result=[]
  for(const face of faces){
    const v=face.points
    for(let k=0;k<3;k++){
      const a=v[k],b=v[(k+1)%3],id=edgeID(a,b,face.part)
      if(!edges.has(id))edges.set(id,{p:avg(a,b),sides:[]})
      edges.get(id).sides.push([face,v[(k+2)%3]])
    }
  }
  for(const {p,sides} of edges.values()){
    if(sides.length!==2||!soft.has(sides[0][0].part))continue
    const [[f,a],[g,b]]=sides
    const n=new Vector3(...f.normal),m=new Vector3(...g.normal),dot=n.dot(m)
    if(Math.abs(dot)<.62||Math.abs(dot)>.99999)continue
    n.addScaledVector(m,Math.sign(dot)).normalize()
    const bend=.145*delta(p,avg(a,b)).dot(n)
    const change=n.multiplyScalar(Math.max(-.028,Math.min(.028,bend))).toArray()
    for(let j=0;j<3;j++)p[j]+=change[j]
  }
  // Longest-edge bisection keeps both sides of a shared edge in step, even
  // between triangles of very different widths. Texture coordinates stay local.
  function cut(face,v,t){
    let k=-1,largest=.30*.30
    for(let i=0;i<3;i++){
      const a=v[i],b=v[(i+1)%3]
      const len=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
      if(len>largest){largest=len;k=i}
    }
    if(k<0){
      result.push({...face,points:v,tex:t,normal:normal(v)})
      return
    }
    const j=(k+1)%3,l=(k+2)%3,p=avg(v[k],v[j]),uv=avg(t[k],t[j])
    cut(face,[v[k],p,v[l]],[t[k],uv,t[l]])
    cut(face,[p,v[j],v[l]],[uv,t[j],t[l]])
  }
  for(const f of faces){
    const v=f.points,t=f.tex
    const half=v.map((a,i)=>edges.get(edgeID(a,v[(i+1)%3],f.part)).p)
    const tex=t.map((a,i)=>avg(a,t[(i+1)%3]))
    for(let i=0;i<3;i++){
      const j=(i+2)%3
      cut(f,[v[i],half[i],half[j]],[t[i],tex[i],tex[j]])
    }
    cut(f,half,tex)
  }
  return result
}
