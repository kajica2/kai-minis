// webgl.js
// WebGL2 pipeline for the Liquid Glass effect.
// Single full-screen fragment shader that consumes the camera frame
// and applies five club-style effects; uniform-driven, no recompile
// on slider changes. FBO ping-pong is set up but the simple pipeline
// only needs one pass — the FBO is wired for future multi-pass work.

const VS = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Fragment shader: 5 filter modes, dispatched by uMode (int).
// Each mode owns the 5 sliders (u0..u4) and processes the frame
// through its own pipeline. Switching filters is a uniform change,
// no recompile, no jank.
const FS = /* glsl */ `#version 300 es
precision highp float;

in  vec2 vUv;
out vec4 outColor;

uniform sampler2D uTex;
uniform vec2  uRes;
uniform float uTime;
uniform float uMaster;     // 0..2 global multiplier
uniform int   uMode;       // 0..4 filter index
uniform float u0;          // slider 1 (0..1)
uniform float u1;          // slider 2
uniform float u2;          // slider 3
uniform float u3;          // slider 4
uniform float u4;          // slider 5
uniform int   uEffects;    // bitfield: posterize=1, solarize=2, invert=4, threshold=8, channelmix=16
uniform int   uBlend;      // 0..5 blend mode index
uniform float uRotDeg;     // 0, 90, 180, 270 — baked into the UVs
uniform float uMirror;     // -1 or 1 — flips uv.x
uniform vec2  uGyro;       // gyroscope tilt offset (-1..1 each axis)
uniform sampler2D uOverlay; // 2D-canvas overlay texture (text drawn from JS)
uniform int   uOverlayOn;   // bitfield: 0x1=gps 0x2=security 0x4=film; 0 = none
uniform float uPostLevels;   // posterize: 2..16 (number of luminance bands)
uniform float uPostSoft;     // posterize: 0..1 (blend with original)
uniform float uSolarMid;     // solarize: 0..1 (midpoint)
uniform float uSolarSoft;    // solarize: 0..1 (transition softness)
uniform float uInvertAmt;    // invert: 0..1 (amount)
uniform float uThresh;       // threshold: 0..1 (cutoff)
uniform float uThreshSoft;   // threshold: 0..1 (dither softness)
uniform float uChannelMode;  // channel-mix: 0..7 (which channels to rotate)

// ---------- shared helpers ----------
float hash11(float p){ p=fract(p*0.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash21(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
vec2 hash22(vec2 p){
  p=vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)));
  return -1.0+2.0*fract(sin(p)*43758.5453);
}
float vnoise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*(3.0-2.0*f);
  float a=hash21(i), b=hash21(i+vec2(1,0)),
        c=hash21(i+vec2(0,1)), d=hash21(i+vec2(1,1));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float fbm(vec2 p){
  float v=0.0, a=0.5;
  for(int i=0;i<4;i++){ v+=a*vnoise(p); p*=2.02; a*=0.5; }
  return v;
}
vec2 voronoi(vec2 p){
  vec2 ip=floor(p), fp=fract(p);
  float f1=8.0, f2=8.0;
  for(int j=-1;j<=1;j++)
  for(int i=-1;i<=1;i++){
    vec2 g=vec2(float(i),float(j));
    vec2 o=0.5+0.5*sin(hash22(ip+g)*6.2831+uTime*0.6);
    vec2 r=g+o-fp;
    float d=dot(r,r);
    if(d<f1){f2=f1;f1=d;} else if(d<f2){f2=d;}
  }
  return vec2(sqrt(f1),sqrt(f2));
}
float grainNoise(vec2 uv, float strength){
  if(strength<=0.0) return 0.0;
  float t=floor(uTime*60.0);
  return (hash21(uv*uRes*0.7+t)-0.5)*strength;
}
float vignette(vec2 uv, float v){
  return mix(1.0, smoothstep(0.95, 0.30, length(uv-0.5)), v);
}

// ============================================================
// MODE 0 — LIQUID GLASS (the original 5 effects)
// ============================================================
vec3 filterLiquidGlass(vec2 uv){
  float kLiquid  = u0*uMaster;
  float kPearl   = u1*uMaster;
  float kGrain   = u2*uMaster;
  float kRgb     = u3*uMaster;
  float kGlitch  = u4*uMaster;

  // 1) liquid warp + chromatic aberration
  vec2 uL = uv;
  if (kLiquid > 0.0) {
    float t = uTime*0.35;
    vec2 q = vec2(fbm(uv*3.0+t), fbm(uv*3.0+vec2(5.2,1.3)-t));
    vec2 r = vec2(fbm(uv*6.0+4.0*q+vec2(1.7,9.2)+t),
                  fbm(uv*6.0+4.0*q+vec2(8.3,2.8)-t));
    uL = uv + (r-0.5)*0.18*kLiquid;
  }
  float ca = 0.004*kLiquid;
  vec3 c = vec3(
    texture(uTex, uL + vec2(ca, 0.0)).r,
    texture(uTex, uL).g,
    texture(uTex, uL - vec2(ca, 0.0)).b
  );

  // 2) pearling
  if (kPearl > 0.0) {
    float scale = mix(8.0, 22.0, 1.0 - kPearl*0.5);
    vec2 v = voronoi(uL*scale);
    float edge = smoothstep(0.0, 0.5, v.y - v.x);
    vec2 dir = (vec2(0.5) - fract(uL*scale) - 0.5);
    vec2 uP = uL - dir * edge * 0.12 * kPearl;
    c = mix(c, texture(uTex, uP).rgb + vec3(0.55,0.7,0.9)*edge*0.6*kPearl, 1.0);
  }

  // 3) RGB split
  if (kRgb > 0.0) {
    float ang = uTime*0.6;
    vec2 dir = vec2(cos(ang), sin(ang)) * 0.012*kRgb;
    c = vec3(texture(uTex, uL+dir).r, c.g, texture(uTex, uL-dir).b);
  }

  // 4) glitch slice
  if (kGlitch > 0.0) {
    float slices = mix(8.0, 40.0, kGlitch);
    float sy = floor(uv.y * slices);
    float t = floor(uTime*12.0);
    float r = hash11(sy*0.713 + t);
    float gate = step(0.55, r);
    float shift = (r-0.5)*0.18*kGlitch*gate;
    c = mix(c, texture(uTex, vec2(uv.x+shift, uv.y)).rgb, kGlitch*0.85);
  }

  // 5) grain
  c += grainNoise(uv, kGrain);

  c = clamp(c, 0.0, 1.0);
  c *= vignette(uv, 0.35);
  return c;
}

// ============================================================
// MODE 1 — VAPOR / HAZE
// u0=bloom  u1=hueShift  u2=blur  u3=dust  u4=scanlines
// ============================================================
vec3 quantizeRGB(vec3 c, float bits){
  return floor(c * (exp2(bits)-1.0) + 0.5) / (exp2(bits)-1.0);
}
vec3 hueShift(vec3 c, float a){
  // a in -1..1 -> rotate hue by a*180deg
  const mat3 toYIQ = mat3(0.299, 0.587, 0.114,
                          0.596,-0.274,-0.322,
                          0.211,-0.523, 0.312);
  const mat3 toRGB = mat3(1.0, 0.956, 0.621,
                          1.0,-0.272,-0.647,
                          1.0,-1.106, 1.703);
  vec3 yiq = toYIQ * c;
  float cs = cos(a*3.14159), sn = sin(a*3.14159);
  yiq.yz = mat2(cs,-sn,sn,cs) * yiq.yz;
  return clamp(toRGB * yiq, 0.0, 1.0);
}
vec3 sampleBlur9(sampler2D tex, vec2 uv, vec2 px, float k){
  if (k<=0.0) return texture(tex, uv).rgb;
  vec3 acc = vec3(0.0);
  float w = 0.0;
  // 3x3 kernel with weights
  for (int j=-1;j<=1;j++)
  for (int i=-1;i<=1;i++){
    float d = float(i*i + j*j);
    float wt = exp(-d*0.5);
    acc += wt * texture(tex, uv + vec2(float(i), float(j))*px*k*2.0).rgb;
    w += wt;
  }
  return acc/w;
}
vec3 filterVapor(vec2 uv){
  float kBloom = u0*uMaster;
  float kHue   = u1*uMaster;
  float kBlur  = u2*uMaster;
  float kDust  = u3*uMaster;
  float kScan  = u4*uMaster;

  vec2 px = 1.0 / uRes;
  vec3 c = sampleBlur9(uTex, uv, px, kBlur);

  // soft bloom: add the blurred, lifted image on top
  vec3 lift = sampleBlur9(uTex, uv, px, 0.02 + kBloom*0.05);
  c += max(lift - 0.55, 0.0) * kBloom * 0.9;

  // hue shift
  if (kHue > 0.0) c = hueShift(c, kHue*0.9);

  // dust (procedural particles)
  if (kDust > 0.0) {
    vec2 g = floor(uv * 80.0);
    float h = hash21(g + floor(uTime*1.5));
    if (h > 0.985) {
      vec2 d = fract(uv*80.0) - 0.5;
      float r = length(d);
      float bright = smoothstep(0.3, 0.0, r) * kDust;
      c += vec3(1.0, 0.95, 0.85) * bright;
    }
  }

  // scanlines
  if (kScan > 0.0) {
    float s = sin(uv.y * uRes.y * 1.2);
    c *= mix(1.0, 0.65 + 0.35*s, kScan);
  }

  c = clamp(c, 0.0, 1.0);
  c *= vignette(uv, 0.5);
  return c;
}

// ============================================================
// MODE 2 — CRT / VHS
// u0=curve  u1=scan  u2=bleed  u3=jitter  u4=mask
// ============================================================
vec2 crtCurve(vec2 uv, float k){
  if (k<=0.0) return uv;
  vec2 d = uv - 0.5;
  float r2 = dot(d,d);
  d *= 1.0 + r2*k*0.9;
  return d + 0.5;
}
vec3 filterCRT(vec2 uv){
  float kCurve  = u0*uMaster;
  float kScan   = u1*uMaster;
  float kBleed  = u2*uMaster;
  float kJitter = u3*uMaster;
  float kMask   = u4*uMaster;

  // vertical jitter — shift whole row (rolling horizontal sync glitch)
  float row = floor(uv.y * 200.0);
  float jh = (hash11(row*0.713 + floor(uTime*20.0)) - 0.5) * 0.012 * kJitter;
  vec2 uvc = crtCurve(uv + vec2(jh, 0.0), kCurve);

  // RGB bleed — sample 3 channels with horizontal offsets
  vec2 dir = vec2(0.006, 0.0) * kBleed;
  float r = texture(uTex, uvc + dir).r;
  float g = texture(uTex, uvc).g;
  float b = texture(uTex, uvc - dir).b;
  vec3 c = vec3(r, g, b);

  // SCANLINES — slow downward roll (the classic CRT refresh look)
  // Phase scrolls with time so the lines visibly move top → bottom
  if (kScan > 0.0) {
    float s = sin((uvc.y - uTime * 0.18) * uRes.y * 0.9);
    c *= mix(1.0, 0.55 + 0.45*s*s, kScan);
  }

  // RGB mask (vertical stripes) — subtly roll sideways for life
  if (kMask > 0.0) {
    float m = sin((uvc.x - uTime * 0.04) * uRes.x * 0.6);
    c *= mix(1.0, 0.7 + 0.3*m, kMask*0.7);
  }

  // Rolling sync-glitch bar — a bright/dark horizontal sweep that
  // crosses the screen roughly every 3.5 seconds. Classic CRT
  // refresh tear.
  float barY = fract(uTime * 0.28);
  float barDist = abs(uvc.y - barY);
  float bar = smoothstep(0.04, 0.0, barDist);
  c += vec3(bar * 0.18, bar * 0.22, bar * 0.28) * kJitter;

  // Subtle full-frame flicker (60Hz hum)
  float flicker = 0.95 + 0.05 * sin(uTime * 60.0);
  c *= flicker;

  c = clamp(c, 0.0, 1.0);
  c *= vignette(uv, 0.45);
  return c;
}

// ============================================================
// MODE 3 — NEON GLOW
// u0=bloom  u1=edge  u2=halftone  u3=shift  u4=vignette
// ============================================================
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 filterNeon(vec2 uv){
  float kBloom    = u0*uMaster;
  float kEdge     = u1*uMaster;
  float kHalftone = u2*uMaster;
  float kShift    = u3*uMaster;
  float kVig      = u4*uMaster;

  vec2 px = 1.0 / uRes;
  vec3 c = texture(uTex, uv).rgb;

  // bloom — sample 4 neighbours, lift bright pixels
  vec3 sum = vec3(0.0);
  for (int j=-2;j<=2;j++)
  for (int i=-2;i<=2;i++){
    vec3 s = texture(uTex, uv + vec2(float(i), float(j))*px*3.0).rgb;
    sum += max(s - 0.5, 0.0);
  }
  c += sum * 0.04 * kBloom;

  // sobel edge -> neon outline
  if (kEdge > 0.0) {
    float tl = lum(texture(uTex, uv + vec2(-1,-1)*px).rgb);
    float t_ = lum(texture(uTex, uv + vec2( 0,-1)*px).rgb);
    float tr = lum(texture(uTex, uv + vec2( 1,-1)*px).rgb);
    float l  = lum(texture(uTex, uv + vec2(-1, 0)*px).rgb);
    float r  = lum(texture(uTex, uv + vec2( 1, 0)*px).rgb);
    float bl = lum(texture(uTex, uv + vec2(-1, 1)*px).rgb);
    float b_ = lum(texture(uTex, uv + vec2( 0, 1)*px).rgb);
    float br = lum(texture(uTex, uv + vec2( 1, 1)*px).rgb);
    float gx = -tl - 2.0*l - bl + tr + 2.0*r + br;
    float gy = -tl - 2.0*t_ - tr + bl + 2.0*b_ + br;
    float e = length(vec2(gx, gy));
    vec3 neon = mix(vec3(1.0, 0.3, 0.85), vec3(0.45, 0.95, 1.0),
                    0.5 + 0.5*sin(uv.x*4.0 + uTime*0.7));
    c += neon * smoothstep(0.18, 0.6, e) * kEdge;
  }

  // halftone dots
  if (kHalftone > 0.0) {
    vec2 g = uv * uRes * 0.06;
    vec2 cell = fract(g) - 0.5;
    float dot_ = 1.0 - smoothstep(0.0, 0.18 + (1.0-lum(c))*0.35, length(cell));
    c = mix(c, c*0.6 + vec3(0.95,0.85,1.0)*dot_*0.4, kHalftone);
  }

  // dual-tone shift
  if (kShift > 0.0) {
    vec3 cool = vec3(0.25, 0.5, 1.0);
    vec3 hot  = vec3(1.0, 0.25, 0.7);
    float m = 0.5 + 0.5*sin(uv.y*4.0 + uTime*0.4);
    c = mix(c, c * mix(cool, hot, m)*1.3, kShift*0.7);
  }

  c = clamp(c, 0.0, 1.0);
  c *= vignette(uv, kVig);
  return c;
}

// ============================================================
// MODE 4 — PIXEL / 8-BIT
// u0=pxSize  u1=colorDepth  u2=dither  u3=palette  u4=mosaic
// ============================================================
vec3 paletteColor(int p, float t){
  if (p == 1) {
    // Game Boy: 4 greens
    if (t < 0.33) return vec3(0.61, 0.73, 0.06);
    if (t < 0.66) return vec3(0.54, 0.66, 0.04);
    if (t < 0.85) return vec3(0.18, 0.30, 0.04);
    return vec3(0.06, 0.12, 0.02);
  }
  if (p == 2) {
    // C64-ish: 16 hues
    return 0.5 + 0.5*cos(6.2831*(vec3(0.0, 0.33, 0.66) + t*0.85));
  }
  if (p == 3) {
    // Pink CRT
    return mix(vec3(1.0, 0.7, 0.9), vec3(0.95, 0.3, 0.7), t);
  }
  // default: passthrough-ish, snap to nearest 8 levels
  return floor(vec3(t)*8.0 + 0.5) / 8.0;
}
vec3 filterPixel(vec2 uv){
  float kPx      = u0*uMaster;
  float kDepth   = u1*uMaster;  // bits/channel (1..8)
  float kDither  = u2*uMaster;
  float kPalette = u3*uMaster;  // 0..3
  float kMosaic  = u4*uMaster;

  // pixel block size: 1..32
  float px = max(1.0, floor(mix(1.0, 32.0, kPx)));
  vec2 cell = floor(uv * uRes / px) * px / uRes;
  vec3 c = texture(uTex, cell + (px*0.5)/uRes).rgb;

  // mosaic: randomise some cells
  if (kMosaic > 0.0) {
    vec2 g = floor(uv * uRes / px);
    if (hash21(g + 17.0) < kMosaic*0.5) {
      c = vec3(hash21(g+1.0), hash21(g+2.0), hash21(g+3.0));
    }
  }

  // color depth quantize
  float bits = mix(8.0, 2.0, 1.0 - kDepth); // slider 0..1 -> 8..2 bits
  c = quantizeRGB(c, bits);

  // dither (Bayer 4x4)
  if (kDither > 0.0) {
    float bayer[16] = float[16](
       0.0,  8.0,  2.0, 10.0,
      12.0,  4.0, 14.0,  6.0,
       3.0, 11.0,  1.0,  9.0,
      15.0,  7.0, 13.0,  5.0
    );
    ivec2 p = ivec2(mod(gl_FragCoord.xy, 4.0));
    float threshold = bayer[p.y*4 + p.x] / 16.0 - 0.5;
    c += threshold * kDither * 0.15;
  }

  // palette map
  int p = int(floor(kPalette * 3.999));
  if (p > 0) {
    float t = lum(c);
    vec3 mapped = paletteColor(p, t);
    c = mix(c, mapped, kPalette);
  }

  c = clamp(c, 0.0, 1.0);
  c *= vignette(uv, 0.25);
  return c;
}

// ---------- post-processing: effects + blends ----------
// Sample the source frame fresh (some blends need the original) and
// then layer the active effects on top, finally applying the blend
// between the filtered result and the source.

vec3 applyEffects(vec3 c){
  if ((uEffects & 1)  != 0) {
    // Posterize: snap each channel to N luminance bands, then blend
    // with the original by uPostSoft for partial-posterize looks.
    float n = max(2.0, uPostLevels);
    vec3 snapped = floor(c * n) / n;
    c = mix(c, snapped, clamp(uPostSoft, 0.0, 1.0));
  }
  if ((uEffects & 2)  != 0) {
    // Solarize: mix with the inverted value, transition around uSolarMid
    // with smoothness uSolarSoft. Soft>0.3 gives a "bleach bypass" feel.
    float t = smoothstep(uSolarMid - uSolarSoft*0.5,
                         uSolarMid + uSolarSoft*0.5,
                         dot(c, vec3(0.299, 0.587, 0.114)));
    c = mix(c, 1.0 - c, t);
  }
  if ((uEffects & 4)  != 0) {
    // Invert: uInvertAmt = 0 leaves it alone, 1 = full invert.
    c = mix(c, 1.0 - c, clamp(uInvertAmt, 0.0, 1.0));
  }
  if ((uEffects & 8)  != 0) {
    // Threshold: hard cutoff at uThresh with optional dither
    float d = (hash21(gl_FragCoord.xy + uTime) - 0.5) * uThreshSoft * 0.15;
    c = vec3(smoothstep(uThresh - 0.02, uThresh + 0.02, c + d));
  }
  if ((uEffects & 16) != 0) {
    // Channel mix: 7 modes selected by uChannelMode (0..6, fractional).
    // -1 = noop (passthrough). 0=R 1=G 2=B 3=GBR 4=BRG 5=BGR 6=lum.
    float m = uChannelMode;
    if (m < -0.5)      c = c;  // noop
    else if (m < 0.5)  c = vec3(c.r, c.r, c.r);
    else if (m < 1.5)  c = vec3(c.g, c.g, c.g);
    else if (m < 2.5)  c = vec3(c.b, c.b, c.b);
    else if (m < 3.5)  c = c.gbr;
    else if (m < 4.5)  c = c.brg;
    else if (m < 5.5)  c = c.bgr;
    else               c = vec3(dot(c, vec3(0.299, 0.587, 0.114)));
  }
  return c;
}

vec3 blendWithSrc(vec3 fx, vec3 src){
  if (uBlend == 0) return fx;                          // normal
  if (uBlend == 1) return fx * src;                    // multiply
  if (uBlend == 2) return min(fx + src, 1.0);          // additive (clamped)
  if (uBlend == 3) return max(fx - src, 0.0);          // subtract (clamped)
  if (uBlend == 4) {                                  // hard light
    vec3 r = step(0.5, src);
    return mix(2.0*fx*src, 1.0 - 2.0*(1.0-fx)*(1.0-src), r);
  }
  if (uBlend == 5) return abs(fx - src);               // difference
  return fx;
}

// ---------- rotate + mirror in UV space ----------
// Bakes the rotate / mirror the user selected into the sampled UVs,
// so the actual canvas pixels (and the recorded stream) match what
// the user sees on screen.
vec2 applyOrient(vec2 uv){
  // 1) mirror (flip horizontal)
  uv.x = (uMirror < 0.0) ? (1.0 - uv.x) : uv.x;
  // 2) rotate around the centre
  float r = radians(uRotDeg);
  float cs = cos(r), sn = sin(r);
  vec2 d = uv - 0.5;
  d = mat2(cs, -sn, sn, cs) * d;
  return d + 0.5;
}

void main() {
  // Gyroscope parallax: shift the entire UV space by a small amount
  // proportional to phone tilt. Subtle — max 1.5% of frame.
  vec2 uv = applyOrient(vUv);
  uv += uGyro * 0.015;
  vec3 c;
  if (uMode == 0)      c = filterLiquidGlass(uv);
  else if (uMode == 1) c = filterVapor(uv);
  else if (uMode == 2) c = filterCRT(uv);
  else if (uMode == 3) c = filterNeon(uv);
  else                 c = filterPixel(uv);

  // Blend with the raw source frame, then apply the effect stack.
  // The source sample here is the camera frame (no shader effects).
  // If uBlend == 0 (normal), this is a no-op.
  vec3 src = texture(uTex, uv).rgb;
  c = blendWithSrc(c, src);
  c = applyEffects(c);

  // Composite info-style overlays on top (GPS, security cam, film frame).
  // The 2D-canvas overlay texture is drawn on the CPU in JS, and
  // composited here in linear blend mode. Transparent pixels in the
  // overlay pass through; opaque pixels overwrite.
  if (uOverlayOn != 0) {
    vec4 ov = texture(uOverlay, vUv);
    if (ov.a > 0.001) {
      c = mix(c, ov.rgb, ov.a);
    }
  }

  // Final color grade: subtle vignette + saturation boost so the
  // camera output feels more cinematic without crushing detail.
  // Vignette: darken edges based on distance from center
  float vd = length(vUv - vec2(0.5)) * 1.4;
  float vig = 1.0 - smoothstep(0.55, 1.05, vd) * 0.32;
  c *= vig;
  // Saturation boost (1.0 = neutral, 1.12 = ~12% more saturated)
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(lum), c, 1.12);
  // Tiny contrast lift
  c = (c - 0.5) * 1.06 + 0.5;

  outColor = vec4(c, 1.0);
}
`;

function compileShader(gl, type, src, label) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) || "unknown";
    gl.deleteShader(sh);
    const ver = type === gl.VERTEX_SHADER ? "vertex" : "fragment";
    throw new Error(`[${label}] ${ver} shader compile failed:\n${log}\n--- source ---\n${src}`);
  }
  return sh;
}

function linkProgram(gl, vsSrc, fsSrc, label) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, label);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, label);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || "unknown";
    gl.deleteProgram(prog);
    throw new Error(`[${label}] program link failed:\n${log}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

function makeFullscreenQuad(gl) {
  // Two triangles covering NDC -1..1
  const data = new Float32Array([
    -1, -1,   1, -1,   -1,  1,
    -1,  1,   1, -1,    1,  1,
  ]);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
}

function makeTexture(gl) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

/**
 * LiquidGlassWebGL — owns a WebGL2 context, the shader program,
 * the camera texture, the fullscreen quad, and uniform locations.
 */
export class LiquidGlassWebGL {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ width:number, height:number }} size
   */
  constructor(canvas, size) {
    this.canvas = canvas;
    this.size = { ...size };

    /** @type {WebGL2RenderingContext} */
    let gl = canvas.getContext("webgl2", {
      premultipliedAlpha: true,
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true, // for captureStream reliability
    });
    this.isWebGL2 = !!gl;
    if (!gl) {
      // Fallback: try WebGL1 with a transpiled #version 100 shader.
      // For this app, the effects rely on `#version 300 es` features
      // (texture() not texture2D, in/out qualifiers), so a clean fallback
      // would require a different shader. We surface a clear error
      // and let the UI handle it.
      throw new Error("WebGL2 is required for this app. Please use a recent Chrome, Firefox, or Safari.");
    }
    this.gl = gl;
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;
    this.frameCount = 0;
    this.fps = 0;

    this.program = linkProgram(gl, VS, FS, "LiquidGlass");
    this.quad = makeFullscreenQuad(gl);
    this.tex = makeTexture(gl);
    this.overlayTex = null; // created lazily via createOverlayTexture()

    this._locateUniforms();
    this._resize(size.width, size.height);
  }

  _locateUniforms() {
    const gl = this.gl;
    this.uniforms = {
      uTex:    gl.getUniformLocation(this.program, "uTex"),
      uRes:    gl.getUniformLocation(this.program, "uRes"),
      uTime:   gl.getUniformLocation(this.program, "uTime"),
      uMaster: gl.getUniformLocation(this.program, "uMaster"),
      uMode:   gl.getUniformLocation(this.program, "uMode"),
      u0:      gl.getUniformLocation(this.program, "u0"),
      u1:      gl.getUniformLocation(this.program, "u1"),
      u2:      gl.getUniformLocation(this.program, "u2"),
      u3:      gl.getUniformLocation(this.program, "u3"),
      u4:      gl.getUniformLocation(this.program, "u4"),
      uEffects:gl.getUniformLocation(this.program, "uEffects"),
      uBlend:  gl.getUniformLocation(this.program, "uBlend"),
      uRotDeg: gl.getUniformLocation(this.program, "uRotDeg"),
      uMirror: gl.getUniformLocation(this.program, "uMirror"),
      uGyro:   gl.getUniformLocation(this.program, "uGyro"),
      uOverlay: gl.getUniformLocation(this.program, "uOverlay"),
      uOverlayOn: gl.getUniformLocation(this.program, "uOverlayOn"),
      uPostLevels: gl.getUniformLocation(this.program, "uPostLevels"),
      uPostSoft:   gl.getUniformLocation(this.program, "uPostSoft"),
      uSolarMid:   gl.getUniformLocation(this.program, "uSolarMid"),
      uSolarSoft:  gl.getUniformLocation(this.program, "uSolarSoft"),
      uInvertAmt:  gl.getUniformLocation(this.program, "uInvertAmt"),
      uThresh:     gl.getUniformLocation(this.program, "uThresh"),
      uThreshSoft: gl.getUniformLocation(this.program, "uThreshSoft"),
      uChannelMode:gl.getUniformLocation(this.program, "uChannelMode"),
    };
  }

  /** @param {{width:number, height:number}} size */
  _resize(size) {
    this.canvas.width = size.width;
    this.canvas.height = size.height;
    this.size = { ...size };
    this.gl.viewport(0, 0, size.width, size.height);
  }

  /**
   * @param {{width:number, height:number}} size
   */
  resize(size) {
    this._resize(size);
  }

  /**
   * Upload a video frame into the camera texture.
   * @param {HTMLVideoElement} video
   */
  uploadFrame(video) {
    const gl = this.gl;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    // Flip Y on upload so the natural orientation matches the canvas
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    } catch (e) {
      // texImage2D can throw on first frames; we'll retry next animation frame
      return;
    }
  }

  /**
   * Render a single frame.
   * @param {{ master:number, mode:number, u0:number, u1:number, u2:number, u3:number, u4:number }} state
   */
  render(state) {
    const gl = this.gl;
    const now = performance.now();
    const t = (now - this.startTime) / 1000;
    this.frameCount++;
    if (now - this.lastFrameTime >= 500) {
      this.fps = (this.frameCount * 1000) / (now - this.lastFrameTime);
      this.frameCount = 0;
      this.lastFrameTime = now;
    }

    gl.viewport(0, 0, this.size.width, this.size.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.quad);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(this.uniforms.uTex, 0);
    gl.uniform2f(this.uniforms.uRes, this.size.width, this.size.height);
    gl.uniform1f(this.uniforms.uTime, t);
    gl.uniform1f(this.uniforms.uMaster, (state.master ?? 1));
    gl.uniform1i(this.uniforms.uMode, (state.mode ?? 0) | 0);
    gl.uniform1f(this.uniforms.u0, state.u0 ?? 0);
    gl.uniform1f(this.uniforms.u1, state.u1 ?? 0);
    gl.uniform1f(this.uniforms.u2, state.u2 ?? 0);
    gl.uniform1f(this.uniforms.u3, state.u3 ?? 0);
    gl.uniform1f(this.uniforms.u4, state.u4 ?? 0);
    gl.uniform1i(this.uniforms.uEffects, state.effects ?? 0);
    gl.uniform1f(this.uniforms.uPostLevels, state.postLevels ?? 4.0);
    gl.uniform1f(this.uniforms.uPostSoft,   state.postSoft ?? 1.0);
    gl.uniform1f(this.uniforms.uSolarMid,   state.solarMid ?? 0.5);
    gl.uniform1f(this.uniforms.uSolarSoft,  state.solarSoft ?? 0.05);
    gl.uniform1f(this.uniforms.uInvertAmt,  state.invertAmt ?? 1.0);
    gl.uniform1f(this.uniforms.uThresh,     state.thresh ?? 0.5);
    gl.uniform1f(this.uniforms.uThreshSoft, state.threshSoft ?? 0.0);
    gl.uniform1f(this.uniforms.uChannelMode,state.channelMode ?? 3.0);
    gl.uniform1i(this.uniforms.uBlend, state.blend ?? 0);
    gl.uniform1f(this.uniforms.uRotDeg, state.rotDeg ?? 0);
    gl.uniform1f(this.uniforms.uMirror, state.mirrorSign ?? 1);
    // Gyroscope parallax (uGyro is xy: gamma/beta tilt, normalized -1..1)
    const gx = (state.gyro && state.gyro[0]) || 0;
    const gy = (state.gyro && state.gyro[1]) || 0;
    gl.uniform2f(this.uniforms.uGyro, gx, gy);
    // Overlay bitfield (0 = none, otherwise the bitmask of active overlays)
    gl.uniform1i(this.uniforms.uOverlayOn, state.overlay ?? 0);
    if (this.overlayTex) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.overlayTex);
      gl.uniform1i(this.uniforms.uOverlay, 1);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  /**
   * Create the overlay texture (2D canvas) and bind it to TEXTURE1.
   * Returns the GL texture id so the caller can resize on aspect changes.
   */
  createOverlayTexture(canvas) {
    const gl = this.gl;
    if (this.overlayTex) {
      gl.deleteTexture(this.overlayTex);
      this.overlayTex = null;
    }
    if (!canvas) return null;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    } catch (_) {
      gl.deleteTexture(tex);
      return null;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.overlayTex = tex;
    return tex;
  }

  /** Upload (or replace) the overlay texture contents from a 2D canvas. */
  updateOverlayTexture(canvas) {
    const gl = this.gl;
    if (!this.overlayTex || !canvas) return;
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    } catch (_) { /* try next frame */ }
  }

  /** Returns measured FPS over the last sample window. */
  getFps() { return this.fps; }

  /** Free GL resources. */
  dispose() {
    const gl = this.gl;
    if (this.tex) gl.deleteTexture(this.tex);
    if (this.program) gl.deleteProgram(this.program);
    if (this.quad) gl.deleteVertexArray(this.quad);
  }
}
