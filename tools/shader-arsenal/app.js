import {DEMO_PRESETS} from './presets.js';
const $=id=>document.getElementById(id), canvas=$('screen'), gl=canvas.getContext('webgl2',{antialias:false, preserveDrawingBuffer:true});
const status=s=>$('status').textContent=s,err=e=>{$('compile').textContent=e;$('compile').hidden=!e;};
let program=null,locationMap=new Map(),paused=false,raf=0,time=0,last=performance.now(),audio=null,micPending=false,mouse=[.5,.5],bands=[0,0,0,0],lost=false;
const vertex=`#version 300 es
in vec2 a_pos;out vec2 v_uv;void main(){v_uv=a_pos*.5+.5;gl_Position=vec4(a_pos,0.,1.);}`;
const header=`#version 300 es
precision highp float;
uniform float u_time;uniform vec2 u_resolution;uniform vec2 u_mouse;
uniform float u_bass;uniform float u_mid;uniform float u_treble;uniform float u_level;
in vec2 v_uv;out vec4 outColor;
`;
let buffer;
function shader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const info=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(info);}return s;}
function selectPreset(i){if(!gl||lost)return;const p=DEMO_PRESETS[i];$('subtitle').textContent=p.name+' · '+p.subtitle;let vs,fs,next;try{vs=shader(gl.VERTEX_SHADER,vertex);fs=shader(gl.FRAGMENT_SHADER,header+p.code.replace(/^#version[^\n]*\n/m,'').replace(/^precision[^\n]*\n/m,''));next=gl.createProgram();gl.attachShader(next,vs);gl.attachShader(next,fs);gl.linkProgram(next);if(!gl.getProgramParameter(next,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(next));if(program)gl.deleteProgram(program);program=next;locationMap.clear();err('');status('Ready · '+(i+1)+' / '+DEMO_PRESETS.length);draw();}catch(e){if(next)gl.deleteProgram(next);err(e.message);status('Preset could not compile');}finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}}
function setup(){buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);selectPreset(Number($('presets').value));}
function levels(){if(!audio)return [0,0,0,0];const {ctx,analyser,data}=audio;analyser.getByteFrequencyData(data);const hz=ctx.sampleRate/analyser.fftSize;let sum=[0,0,0],n=[0,0,0],total=0;for(let j=0;j<data.length;j++){const f=j*hz,idx=f<250?0:f<2000?1:2;sum[idx]+=data[j];n[idx]++;total+=data[j];}return [...sum.map((s,i)=>n[i]?s/(n[i]*255):0),total/(data.length*255)];}
function draw(){if(!gl||!program||lost)return;const rect=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.5),w=Math.max(1,Math.floor(rect.width*ratio)),h=Math.max(1,Math.floor(rect.height*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const pos=gl.getAttribLocation(program,'a_pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
function u(key,v){if(!locationMap.has(key))locationMap.set(key,gl.getUniformLocation(program,key));const l=locationMap.get(key);if(l===null)return;if(Array.isArray(v))gl.uniform2fv(l,v);else gl.uniform1f(l,v);}
u('u_time',time);u('u_resolution',[w,h]);u('u_mouse',mouse);u('u_bass',bands[0]);u('u_mid',bands[1]);u('u_treble',bands[2]);u('u_level',bands[3]);u('u_speed',Number($('speed').value));u('u_zoom',Number($('zoom').value));u('u_contrast',Number($('contrast').value));gl.drawArrays(gl.TRIANGLES,0,3);}
function tick(now){if(!paused&&!lost){time+=Math.min(.1,(now-last)/1000);bands=levels();for(const [i,k] of ['bass','mid','treble'].entries())$(k).value=bands[i];draw();}last=now;raf=requestAnimationFrame(tick);}
for(const [i,p] of DEMO_PRESETS.entries())$('presets').add(new Option(String(i+1).padStart(2,'0')+' · '+p.name,i));
$('presets').onchange=()=>selectPreset(Number($('presets').value));
for(const k of ['speed','zoom','contrast'])$(k).oninput=()=>{$(k+'Out').value=Number($(k).value).toFixed(2);if(paused)draw();};
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();mouse=[(e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height];if(paused)draw();});
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';$('pause').setAttribute('aria-pressed',String(paused));};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('stage').requestFullscreen)await $('stage').requestFullscreen();else status('Fullscreen is unavailable on this browser.');}catch(e){status(e.message);}};
async function stopMic(){if(audio){audio.stream.getTracks().forEach(t=>t.stop());await audio.ctx.close().catch(()=>{});audio=null;}$('mic').textContent='Enable mic';$('mic').setAttribute('aria-pressed','false');}
$('mic').onclick=async()=>{if(micPending)return;if(audio){await stopMic();status('Microphone off');return;}if(!navigator.mediaDevices?.getUserMedia){status('Microphone requires HTTPS and browser permission.');return;}let stream,ctx;micPending=true;$('mic').disabled=true;try{stream=await navigator.mediaDevices.getUserMedia({audio:true});const A=window.AudioContext||window.webkitAudioContext;ctx=new A();await ctx.resume();const analyser=ctx.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.75;ctx.createMediaStreamSource(stream).connect(analyser);audio={stream,ctx,analyser,data:new Uint8Array(analyser.frequencyBinCount)};$('mic').textContent='Stop mic';$('mic').setAttribute('aria-pressed','true');status('Microphone active · local only');}catch(e){stream?.getTracks().forEach(t=>t.stop());if(ctx)await ctx.close().catch(()=>{});status('Microphone not available: '+e.message);}finally{micPending=false;$('mic').disabled=false;}};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;status('Graphics context lost; waiting for restoration.');});canvas.addEventListener('webglcontextrestored',()=>{lost=false;program=null;setup();});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);stopMic();});
if(gl){setup();raf=requestAnimationFrame(tick);}else{status('WebGL2 unavailable. Try a modern browser with hardware acceleration.');$('mic').disabled=true;$('pause').disabled=true;}
