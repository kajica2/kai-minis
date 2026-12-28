import {Vector3,BufferGeometry,BufferAttribute,Mesh,Euler,Quaternion} from 'three'
const {cos,sin,PI,random}=Math,T=PI*2
function seeded(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function backdrop(canvas){
  const w=canvas.width,h=canvas.height,m=Math.min(h,w),x=w/2,y=h*.46
  const c=canvas.getContext('2d')
  c.fillStyle='#08090d';c.fillRect(0,0,w,h)
  function glow(X,Y,W,H,start,stop){
    c.save();c.translate(X,Y);c.scale(W,H)
    const gr=c.createRadialGradient(0,0,0,0,0,1)
    gr.addColorStop(0,start);gr.addColorStop(1,stop)
    c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore()
  }
  glow(x,y,m*.93,m*.85,'#212e46','#0b122000')
  glow(x+m*.31,y-m*.28,m*.45,m*.51,'#20386566','#0c142600')
  glow(x-m*.30,y+m*.18,m*.42,m*.47,'#4a292835','#13080e00')
  glow(x,y+m*.32,m*.62,m*.16,'#2534545a','#11121800')
  glow(x,y+m*.345,m*.4,m*.068,'#010205eb','#07080c00')
  const rng=seeded(81)
  for(let i=0;i<680;i++){
    const X=x+(rng()-.5)*w*.93,Y=y+(rng()-.5)*h*.85
    const point=rng(),r=(.22+point*point*.87)*(m/850)
    c.fillStyle='rgba('+(rng()<.18?'255,169,129':'205,224,255')+','+(.035+rng()**3*.48)+')'
    c.beginPath();c.arc(X,Y,r,0,T);c.fill()
  }
  const pixels=c.getImageData(0,0,w,h),d=pixels.data
  for(let i=0;i<d.length;i+=4){
    const s=(rng()-.5)*5.5
    d[i]+=s;d[i+1]+=s;d[i+2]+=s
  }
  c.putImageData(pixels,0,0)
}
// Low-poly pieces of the same print drift just outside the primary silhouette.
export function fragments(material){
  const rng=seeded(754),parts=[],pos=[],uv=[],pig=[],indices=[]
  const faces=[[0,1,3],[1,2,3],[2,0,3],[2,1,0]]
  const seeds=[
    [-3.86,1.24,.3,.23,0],[-3.4,1.49,0,.07,2],[-3.02,.98,-.4,.19,1],[-3.42,-.13,0,.14,3],
    [-3.82,-1.01,.4,.1,2],[-3.16,-1.54,.8,.21,0],[-2.87,-1.93,.7,.08,1],[-2.3,-1.79,.1,.06,2],
    [2.24,1.93,.55,.09,1],[3.55,1.39,.25,.28,0],[3.21,.68,.48,.14,2],[3.83,-.5,0,.12,1],
    [3.06,-.68,.1,.24,0],[2.84,-1.58,.5,.13,3],[3.52,-1.35,.6,.05,2],[2.27,-1.99,.05,.08,1]
  ]
  for(let i=0;i<56;i++){
    const h=T*rng(),r=2.65+rng()*1.82
    const [x,y,z,size,p]=seeds[i]||[r*cos(h),r*.64*sin(h),rng()-.55,.012+rng()**2*.066,[0,2,3,0,1][i%5]]
    const verts=[[-.92,-.52,0],[.81,-.28,0],[-.22+rng(),.93,-.14],[0,-.22,.61]]
    const part={base:new Vector3(x,y,z),phase:rng()*T,points:[],size}
    const U=.08+.68*rng(),V=.07+.65*rng()
    for(let j=0;j<4;j++)for(const f of faces[j]){
      let [a,b,c]=verts[f]
      part.points.push(new Vector3(a*size,b*size,c*size))
      uv.push(U+a*.07,V+b*.076)
      indices.push(indices.length)
      pos.push(0,0,0);pig.push(j===0&&p===0?2:j===2&&p!==1?0:p)
    }
    parts.push(part)
  }
  const geo=new BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  geo.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
  geo.setAttribute('pigment',new BufferAttribute(new Float32Array(pig),1))
  const mesh=new Mesh(geo,material)
  mesh.userData.form=-1;mesh.frustumCulled=false
  const q=new Quaternion(),e=new Euler(),v=new Vector3()
  function animate(t,camera,pointer){
    const P=geo.attributes.position
    let i=0
    for(const p of parts){
      let a=p.phase+t*.15
      q.setFromEuler(e.set(.29*sin(a*1.13)+.12,a*.74,a))
      const x=p.base.x+.14*cos(a)+pointer.x*p.base.z*.19
      const y=p.base.y+.18*sin(a*.83)+pointer.y*p.base.z*.16
      const z=p.base.z+sin(a*.72)*.41
      for(let j=0;j<p.points.length;j++){
        v.copy(p.points[j]).applyQuaternion(q)
        v.x+=x;v.y+=y;v.z+=z
        v.applyQuaternion(camera.quaternion)
        P.setXYZ(i++,v.x,v.y,v.z)
      }
    }
    P.needsUpdate=true;geo.computeVertexNormals()
  }
  return {mesh,animate}
}
export function drawIcons(buttons){
  const brand=document.querySelector('.mark')
  for(let i=0;i<10;i++){
    const t=i/9
    brand.innerHTML+='<ellipse cx="'+(16+20*t)+'" cy="'+(31-13*t)+'" rx="10" ry="16" transform="rotate('+(34-63*t)+' '+(16+20*t)+' '+(31-13*t)+')"/>'
  }
  const fn=[
    (u,v)=>[(13+5.6*cos(v))*cos(u),(13+5.6*cos(v))*sin(u),6*sin(v)],
    (u,v)=>[16*cos(v)*cos(u),16*cos(v)*sin(u),16*sin(v)],
    (u,v)=>[30*(u/T-.5),24*(v/T-.5),5*sin(u-.3)+2*cos(v)],
    (u,v)=>{let r=9+5*cos(3*u)+3*cos(v);return [r*cos(2*u),r*sin(2*u),6*sin(3*u)+3*sin(v)]},
    (u,v)=>{let r=3+v/T*(12+4*cos(6*u));return [r*cos(u+.55*v/T),r*sin(u+.55*v/T),v-3+v*.8*sin(6*u)]}
  ]
  for(const [id,button] of buttons.entries()){
    const flat=id===2||id===4,sph=id===1
    let svg='<svg aria-hidden="true" viewBox="0 0 44 44">'
    const alpha=[.64,.23,.67,1.16,.85][id],beta=[-.49,-.38,-.1,-.25,-.32][id]
    const path=(u,v)=>{
      const [x,y,z]=fn[id](u*T,sph?v*PI-PI*.5:v*T)
      const b=y*sin(alpha)-z*cos(alpha)
      return (22+x*cos(beta)-b*sin(beta)).toFixed(1)+' '+(22+x*sin(beta)+b*cos(beta)).toFixed(1)
    }
    for(let d=0;d<2;d++){
      const n=(d?[8,8,8,5,6]:[22,12,10,31,23])[id]
      for(let i=0;i<n+((d&&(sph||flat))||id===2?1:0);i++){
        let p=''
        const steps=d?100:28
        for(let j=0;j<=steps;j++)p+=(j?'L':'M')+(d?path(j/steps,i/n):path(i/n,j/steps))
        svg+='<path opacity="'+(d?.89:.72)+'" d="'+p+'"/>'
      }
    }
    button.innerHTML=svg+'</svg>'
  }
}
