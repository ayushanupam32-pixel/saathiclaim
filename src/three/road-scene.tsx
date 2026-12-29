"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintNature, TREES, type Nature } from "./nature";
import { BEATS, between, carry, isWide, mix, ROAD } from "@/lib/motion";

/**
 * "The road": one drive from a rainy night to sunrise. Scrolling moves the camera down the road.
 * The car that caused the accident leaves, the rain stops, the street lights come on, and the sun rises.
 * Everything is drawn in code (see nature.ts): no downloaded models or photos, so it stays light on phones.
 */
const FOV = 42, TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const TRAVEL = 236, GAP = 17, LAMPS = 22; // metres driven, metres between lamps, lamps on each side
type RGB = [number, number, number];
const css = (n: string): RGB => { const h = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB; };
const blend = (a: RGB, b: RGB, k: number) => a.map((v, i) => mix(v, b[i], k)) as RGB;
const rand = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
/** The road bends gently. The same line is written in the ground shader. */
const bend = (z: number) => Math.sin(z * 0.021) * 5 + Math.sin(z * 0.0083) * 9;
const camZ = (p: number) => -TRAVEL * p;

/* ---------- shaders: they write screen colours directly ---------- */
const COMMON = `
uniform vec3 uFog, uCam, uWarm; uniform vec2 uSunDir; uniform float uDense, uDay; uniform sampler2D uN;
/** The air's colour: warmer when looking towards the sun */
vec3 air(vec3 w){ vec2 d = normalize(w.xz-uCam.xz+1e-4); return mix(uFog, uWarm, pow(max(dot(d, uSunDir), 0.), 14.)*uDay*.9); }
float haze(vec3 w){ float d = distance(w, uCam)*uDense; return 1.-exp(-d*d*mix(1., exp(-max(w.y,0.)*.05), uDay)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

const SKY_V = `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 1., 1.); }`;
const SKY_F = `
varying vec2 vUv; uniform vec3 uTop, uHill, uSun; uniform float uHor, uDawn, uAspect, uTime, uRain, uClear; uniform vec2 uVan; ${COMMON}
void main(){
  float y = (vUv.y-uHor)/(1.-uHor); vec2 q = vec2((vUv.x-uVan.x)*uAspect, vUv.y-uHor);
  vec3 c = mix(uFog, uTop, smoothstep(0., .85, y));
  float cloud = noise(vec2(q.x*2.2+uTime*.012, q.y*7.))*.6+noise(vec2(q.x*5.-uTime*.02, q.y*15.))*.4;
  c += (cloud-.5)*mix(.035,.055,uRain)*(1.-uDawn*.6);
  // Once the clouds part: a few stars and a thin moon
  vec2 cell = floor(q*46.), at = fract(q*46.)-.5; float pick = hash(cell);
  c += vec3(.85,.92,1.)*step(.955,pick)*(1.-smoothstep(.02,.11,length(at+vec2(hash(cell+3.)-.5,hash(cell+7.)-.5)*.6)))*(.45+.3*sin(uTime*1.4+pick*90.))*uClear*smoothstep(.12,.4,q.y);
  vec2 mq = q-vec2(.2,.4); float disc = 1.-smoothstep(.026,.028,length(mq)), bite = 1.-smoothstep(.024,.029,length(mq-vec2(-.013,.007)));
  c = mix(c, vec3(.98,.95,.86), disc*(1.-bite)*uClear*.92); c += vec3(.5,.55,.5)*exp(-length(mq)*17.)*.2*uClear;
  // Morning: thin high cloud lit from below, and a sun too bright to have an edge
  float s1 = 1./sqrt(1.+q.x*q.x*.6), toSun = pow(s1, 14.); vec2 sunAt = q-vec2(0., mix(-.2, .088, uDawn)); float r = length(sunAt)*mix(1.75,1.,smoothstep(.5,1.4,uAspect));
  vec3 low = mix(uFog, uWarm, toSun*.9*uDawn), day = mix(low, uTop, smoothstep(0., .62, y));
  vec2 cu = vec2(q.x*.9, 1.)/(max(q.y,0.)+.16); float ci = texture2D(uN, vec2(cu.x*.16+uTime*.0006, cu.y*.075)).r*.62+texture2D(uN, vec2(cu.x*.5, cu.y*.3+.3)).b*.38;
  float veil = smoothstep(.47,.78,ci)*smoothstep(.03,.2,q.y); day = mix(day, mix(vec3(.80,.80,.80), vec3(1.,.90,.77), exp(-r*1.7)), veil*.5);
  day += uSun*exp(-r*5.2)*.34+vec3(1.,.86,.6)*exp(-r*r*70.)*.5+vec3(1.,.96,.86)*exp(-r*r*620.)*1.2;
  c = mix(c, day, uDawn);
  // Hills: each row sits deeper in the haze, with mist in the valleys
  float x = q.x*.26+uCam.z*.00006;
  for (float i = 0.; i < 4.; i++) {
    float n = texture2D(uN, vec2(x*(.55+i*.33)+i*.37, .13+i*.21)).r, tr = texture2D(uN, vec2(x*(9.+i*4.), .7)).g;
    float top = mix(.118,.018,i/3.)*(.45+1.1*n)+tr*(.0015+.0035*step(2.5,i)), on = 1.-smoothstep(top-.0018, top+.0018, q.y);
    vec3 dark = mix(uHill, vec3(.27,.36,.36), uDawn), h = mix(low, dark, .2+i*.17); h = mix(low, h, mix(1., smoothstep(-.012, top+.01, q.y)*.75+.2, uDawn));
    c = mix(c, h, on);
  }
  c += uWarm*exp(-r*7.)*.16*uDawn;
  gl_FragColor = vec4(c+(hash(gl_FragCoord.xy)-.5)/160., 1.);
}`;

const GROUND_V = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const GROUND_F = `
varying vec3 vW; uniform vec3 uLand, uRoad, uLine, uAmber, uRed, uSun; uniform float uGold, uFront, uGlow, uWet, uDawn, uCar, uCarOn, uTime, uRain; ${COMMON}
/** Rings where raindrops hit the wet road */
float rings(vec2 p, float t){ vec2 c = floor(p); float h = hash(c), k = fract(t+h); vec2 o = vec2(hash(c+9.), hash(c+17.))*.5+.25; float r = length(fract(p)-o); return (1.-smoothstep(.0,.045,abs(r-k*.26)))*(1.-k)*(1.-k); }
const float GAP = ${GAP}.;
float bend(float z){ return sin(z*.021)*5.+sin(z*.0083)*9.; }
void main(){
  float u = vW.x-bend(vW.z), z = vW.z, fu = fwidth(u)+.004, fz = fwidth(z);
  float d = distance(vW, uCam);
  vec2 ru = vec2(u,z); vec4 big = texture2D(uN, ru*vec2(.045,.017)), mid4 = texture2D(uN, ru*.13), agg = texture2D(uN, ru*.83);
  float edge = 3.72+(mid4.b-.5)*.34, road = 1.-smoothstep(edge-fu-.02, edge+fu+.02, abs(u));
  float grain = noise(vec2(u*9., z*5.))*.6+noise(vec2(u*2.1, z*.7))*.4;
  // Fields: damp green in the hollows, dry gold on the rises
  vec4 f1 = texture2D(uN, vW.xz*.009), f2 = texture2D(uN, vW.xz*.07), f3 = texture2D(uN, vW.xz*.42);
  vec3 field = mix(vec3(.17,.225,.15), vec3(.47,.43,.24), smoothstep(.28,.72, f1.r*.5+f2.b*.5))*(.62+.76*f3.g*f3.r*1.5);
  field += vec3(.42,.30,.12)*uDay*(.3+.7*f2.r)*smoothstep(3.,40.,d)*.5;
  float verge = (1.-smoothstep(4.1,5.6, abs(u)+(f2.r-.5)*1.6)); field = mix(field, vec3(.46,.37,.27)*(.62+.7*f3.g), verge*.85);
  vec3 land = mix(uLand*(.62+.7*f2.r)*(.8+.4*f3.g), field, uDay);
  // Asphalt: stone chips, tyre wear, old patches and cracks
  float track = exp(-pow(abs(abs(u)-1.75)-.78, 2.)*9.), crack = (1.-smoothstep(.002, .008+fu*.25, abs(big.r-.5+(mid4.r-.5)*.1)))*smoothstep(.45,.6,mid4.b)*(1.-smoothstep(14.,46.,d));
  vec3 tar = mix(uRoad*(.8+.36*agg.g), vec3(.335,.32,.31)*(.5+agg.g*.95)*(.8+.4*big.r), uDay); tar *= 1.-track*.13; tar *= 1.-smoothstep(.61,.63,big.b)*.16; tar *= 1.-crack*.16;
  tar = mix(tar, vec3(.46,.38,.29), uDay*smoothstep(2.9,3.8,abs(u)+(mid4.r-.5)*.8)*.5);
  vec3 c = mix(land, tar, road);
  // Wet road: it mirrors the sky more the flatter you look at it, broken up by puddles.
  float flatness = pow(1.-clamp((uCam.y-vW.y)/d, 0., 1.), 5.), puddle = smoothstep(.42,.7, noise(vec2(u*.9, z*.22)));
  c = mix(c, uFog*1.12, road*uWet*flatness*(.35+.5*puddle)*(1.-uDay));
  if (d < 17.) c += uFog*(rings(vec2(u,z)*1.5, uTime*1.5)+rings(vec2(u+.37,z+.61)*2.3, uTime*1.9))*road*uRain*1.15*(1.-smoothstep(8.,17.,d));
  // Low sun skimming the road, broken up by the stone chips
  vec2 away = vW.xz-uCam.xz; float line = dot(normalize(away), uSunDir), skim = pow(flatness, .42);
  c = mix(c, uWarm*1.02, uDay*road*skim*(.16+.62*pow(max(line,0.), 90.))*(.45+.8*agg.g));
  // Painted lines, worn by traffic
  float worn = 1.-uDay*.5*smoothstep(.5,.8, agg.g*.55+mid4.r*.5);
  float dash = smoothstep(0.,.1+fz, .5-abs(fract(z/7.)-.5)*1.-.22);
  float mid = (1.-smoothstep(.075-fu*.3, .075+fu, abs(u)))*mix(dash, 1., uGold), side = 1.-smoothstep(.055-fu*.3, .055+fu, abs(abs(u)-3.38));
  c = mix(c, mix(uLine, uAmber*1.28, uGold)*(1.-uDay*.22*(1.-agg.g)), mid*mix(1.,worn,.6)*(.72+.28*uGold)*(1.-smoothstep(60.,130.,d)*.6));
  c = mix(c, mix(uLine, vec3(.86,.83,.77), uDay), side*mix(.42,.7,uDay)*worn);
  // Street lights: a pool under each lamp and its reflection on the wet road
  float n = floor(-z/GAP); vec3 lit = vec3(0.);
  for (float i = 0.; i < 2.; i++) {
    float lz = -(n+i)*GAP, on = smoothstep(0., 7., uFront+lz)*uGlow, dz = z-lz;
    for (float s = -1.; s < 2.; s += 2.) {
      float du = u-s*3.1;
      lit += uAmber*on*(exp(-du*du*.16-dz*dz*.045)*.62 + road*uWet*exp(-pow(u-s*2.7,2.)*3.2)*exp(-abs(dz-3.)*.2)*(.25+.75*grain)*.55);
    }
  }
  c += lit*(1.-uDawn);
  // Long morning shadows of the lamp posts
  if (uDay > 0.) { float sh = 0.; for (float i = -1.; i < 2.; i++) for (float s = -1.; s < 2.; s += 2.) { float lz = -(n+1.+i)*GAP; vec2 o = vW.xz-vec2(bend(lz)+s*5., lz); float along = -dot(o, uSunDir), across = abs(o.x*uSunDir.y-o.y*uSunDir.x); sh = max(sh, step(0.,along)*(1.-smoothstep(.05,.1+along*.012, across))*exp(-along*.07)); } c *= 1.-sh*.42*uDay; }
  // The car's tail lights on the road
  float back = z-uCar, red = 0.;
  if (back > 0.) for (float s = -1.; s < 2.; s += 2.) red += exp(-pow(u+1.7-s*.68, 2.)*(5./(1.+back*.12)))*exp(-back*.16)*(.35+.9*grain);
  c += uRed*1.35*red*uCarOn*road;
  // and its headlights, further ahead
  float fore = max(uCar-1.5-z, 0.); c += vec3(1.,.9,.7)*step(z, uCar-1.5)*exp(-(u+1.7)*(u+1.7)/(1.2+fore*.35))*exp(-fore*.045)*smoothstep(0.,5.,fore)*(.6+.5*grain)*.42*uCarOn;
  gl_FragColor = vec4(mix(c, air(vW), haze(vW)), 1.);
}`;

const RAIN_V = `
attribute vec4 aSeed; uniform float uTime, uRain, uRush, uPx; uniform vec3 uCam; varying float vA; varying vec2 vQ;
void main(){
  vec3 box = vec3(26., 13., 30.);
  vec3 q = vec3(aSeed.x*box.x, aSeed.y*box.y-uTime*(15.+aSeed.w*6.), aSeed.z*box.z);
  q = mod(q-uCam*vec3(1.,0.,1.), box)-vec3(box.x*.5, 0., box.z-1.5);
  vec3 w = vec3(uCam.x, 0., uCam.z)+vec3(q.x, q.y-1., q.z);
  float len = .34+aSeed.w*.42; w += vec3(-.09, 1., -uRush*1.6)*len*position.y;
  vec4 mv = viewMatrix*vec4(w,1.); mv.x += position.x*max(.011, -mv.z*uPx*1.15);
  gl_Position = projectionMatrix*mv; vQ = position.xy; vA = step(aSeed.w*.999, uRain)*smoothstep(1., 3., -mv.z)*(.5-.32*smoothstep(4.,28.,-mv.z));
}`;
const RAIN_F = `varying float vA; varying vec2 vQ; uniform vec3 uDrop; void main(){ gl_FragColor = vec4(uDrop, vA*(1.-abs(vQ.x)*1.4)*smoothstep(0.,.5,vQ.y)*(1.-smoothstep(.7,1.,vQ.y))); }`;

/** Glow and light cone of a street lamp, always turned to the camera. */
const GLOW_V = `
attribute vec3 aAt; uniform float uFront, uGlow; varying vec2 vQ; varying float vOn; ${COMMON}
void main(){ vec4 mv = viewMatrix*vec4(aAt,1.); mv.xy += position.xy*vec2(3.4,5.6); gl_Position = projectionMatrix*mv; vQ = position.xy; vOn = smoothstep(0.,7.,uFront+aAt.z)*uGlow*(1.-haze(aAt)*.72); }`;
const GLOW_F = `
varying vec2 vQ; varying float vOn; uniform vec3 uAmber;
void main(){
  vec2 q = vQ*vec2(3.4,5.6); float r = length(q);
  float cone = q.y < 0. ? smoothstep(.0,.35, 1.-abs(q.x)/(.16+-q.y*.34))*exp(q.y*.62)*.2 : 0.;
  float a = (exp(-r*r*46.)*1.5+exp(-r*2.7)*.42*smoothstep(1.7,.4,r)+cone)*vOn;
  gl_FragColor = vec4(mix(uAmber*1.25, vec3(1.,.93,.78), exp(-r*r*60.)), a);
}`;

/** Plain things beside the road: they sink into the haze with distance. */
const THING_V = `varying vec3 vW; varying vec2 vT; varying float vN; void main(){ vec4 w = vec4(position,1.); vN = normal.x;
#ifdef USE_INSTANCING
  w = instanceMatrix*w;
#endif
  w = modelMatrix*w; vW = w.xyz; vT = uv; gl_Position = projectionMatrix*viewMatrix*w; }`;
const THING_F = `varying vec3 vW; varying vec2 vT; varying float vN; uniform vec3 uTint; uniform float uLit; uniform sampler2D uMap; ${COMMON}
void main(){ vec3 c = uTint;
#ifdef MAPPED
  vec4 t = texture2D(uMap, vT); if (t.a < .5) discard; c = t.rgb*uLit;
#endif
#ifdef METAL
  c = mix(c, mix(vec3(.25,.28,.28), vec3(.86,.72,.52), pow(abs(vN),3.)*.75), uDay);
#endif
  gl_FragColor = vec4(mix(c, air(vW), haze(vW)), 1.); }`;
/** Trees: painted light and shade, coloured by the hour. Thin leaves glow when the sun is behind them. */
const TREE_V = `attribute vec2 aKind; varying vec3 vW; varying vec2 vT; varying float vK; uniform float uTime; void main(){ vec4 w = instanceMatrix*vec4(position,1.); w.x += sin(uTime*.9+w.z)*.05*position.y*position.y*length(instanceMatrix[1].xyz)*.25; vW = w.xyz; vK = aKind.y; float x = aKind.y > .5 ? 1.-uv.x : uv.x; vT = vec2((x*.985+.0075+aKind.x)/${TREES}., uv.y); gl_Position = projectionMatrix*viewMatrix*w; }`;
const TREE_F = `varying vec3 vW; varying vec2 vT; varying float vK; uniform vec3 uTint, uAmber; uniform float uGlow; uniform sampler2D uMap; ${COMMON}
void main(){ vec4 t = texture2D(uMap, vT); float a = clamp((t.a-.42)/max(fwidth(t.a),.0001)+.5, 0., 1.); if (a < .15) discard;
  float thin = 1.-smoothstep(.1,.95,t.g); vec2 d = normalize(vW.xz-uCam.xz); float sun = pow(max(dot(d,uSunDir),0.), 5.);
  vec3 night = uTint*(.55+.8*t.r)+uAmber*uGlow*.10*t.r*(1.-uDay);
  vec3 leaf = mix(vec3(.075,.115,.085), vec3(.36,.40,.20), t.r*t.r*1.15+vK*.06); leaf += vec3(.60,.46,.17)*(thin*.55+.16)*(.15+.75*sun)*(.25+t.r);
  vec3 c = mix(night, mix(leaf, vec3(.20,.15,.11)*(.5+1.5*t.r), step(.5,t.b)), uDay);
  gl_FragColor = vec4(mix(c, air(vW), haze(vW)), a); }`;
/** Shadows laid on the ground, stretched away from the low sun */
const SHADE_V = `attribute vec4 aFoot; attribute vec2 aKind; varying vec2 vT; varying vec3 vW; uniform vec2 uSunDir; void main(){ vec2 side = vec2(-uSunDir.y, uSunDir.x); vec2 g = aFoot.xy+side*position.x*aFoot.z-uSunDir*(uv.y*aFoot.w*2.6-.1); vW = vec3(g.x, .02, g.y); float x = aKind.y > .5 ? 1.-uv.x : uv.x; vT = vec2((x*.985+.0075+aKind.x)/${TREES}., uv.y); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const SHADE_F = `varying vec2 vT; varying vec3 vW; uniform sampler2D uMap; ${COMMON} void main(){ float a = texture2D(uMap, vT, 3.).a*(1.-haze(vW))*uDay*mix(.5,.2,vT.y); gl_FragColor = vec4(.07,.09,.09, a); }`;
/** Grass along the verge. The same clumps are reused as the reader moves on. */
const GRASS_V = `attribute vec4 aSeed; varying vec2 vT; varying vec3 vW; varying float vS, vL; uniform float uTime, uFront, uGlow, uFar; uniform vec3 uCam; float bend(float z){ return sin(z*.021)*5.+sin(z*.0083)*9.; }
void main(){ float back = mod(aSeed.y*uFar+uCam.z, uFar), z = uCam.z-2.5-back, off = 4.25+aSeed.x*aSeed.x*17., s = aSeed.w > .5 ? 1. : -1., h = (.26+aSeed.z*.5)*smoothstep(3.9,6.5,off+aSeed.z)*(1.-smoothstep(uFar*.7,uFar,back)); h = max(h, .001);
  vec3 b = vec3(bend(z)+s*off, -.03, z); float sway = sin(uTime*1.3+b.x*.6+b.z*.4)*.06*uv.y; vW = b+vec3(position.x*h*1.7+sway*h*2., uv.y*h, 0.); vT = uv; vS = fract(aSeed.z*7.3);
  float k = -z/17., dz = (fract(k+.5)-.5)*17.; vL = uGlow*smoothstep(0.,7.,uFront+z)*exp(-(off-3.)*(off-3.)*.14-dz*dz*.045); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const GRASS_F = `varying vec2 vT; varying vec3 vW; varying float vS, vL; uniform sampler2D uMap; uniform vec3 uLand, uAmber; ${COMMON}
void main(){ vec4 t = texture2D(uMap, vT); float a = clamp((t.a-.4)/max(fwidth(t.a),.0001)+.5, 0., 1.); if (a < .15) discard; vec2 d = normalize(vW.xz-uCam.xz); float sun = pow(max(dot(d,uSunDir),0.), 4.);
  vec3 day = mix(vec3(.10,.14,.07), mix(vec3(.40,.44,.20), vec3(.66,.55,.30), vS), t.r)+vec3(.62,.42,.14)*t.r*vT.y*(.2+.8*sun);
  vec3 c = mix(uLand*(.7+t.r)+vec3(.62,.52,.2)*vL*t.r*.8, day, uDay); gl_FragColor = vec4(mix(c, air(vW), haze(vW)), a); }`;
/** Mist lying on the fields, and the sun's glare over everything near it */
const MIST_V = `attribute vec2 aMist; varying vec2 vT; varying vec3 vW; uniform vec3 uCam; void main(){ vW = vec3(uCam.x+position.x*150., uv.y*aMist.y, uCam.z-aMist.x); vT = uv; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const MIST_F = `varying vec2 vT; varying vec3 vW; uniform float uTime; ${COMMON} void main(){ float n = texture2D(uN, vec2(vW.x*.006+uTime*.0012+vW.z*.013, vT.y*.12+vW.z*.031)).r; gl_FragColor = vec4(air(vW), smoothstep(.36,.75,n)*sin(vT.y*3.14)*(1.-vT.y)*uDay*.85); }`;
const GLARE_F = `varying vec2 vUv; uniform float uHor, uDawn, uAspect; uniform vec2 uVan; void main(){ vec2 q = vec2((vUv.x-uVan.x)*uAspect, vUv.y-uHor-.088); float r = length(q)*mix(1.75,1.,smoothstep(.5,1.4,uAspect)); gl_FragColor = vec4(1.,.83,.56, (exp(-r*6.5)*.42+exp(-r*r*90.)*.25)*uDawn*uDawn); }`;
const CAR_F = `varying vec3 vW; varying vec2 vT; uniform sampler2D uMap; ${COMMON} void main(){ vec4 t = texture2D(uMap, vT); if (t.a < .03) discard; float lamp = smoothstep(.45,.75, t.r-t.b); gl_FragColor = vec4(mix(t.rgb, uFog, haze(vW)*(1.-lamp*.8)), t.a); }`;
const RED_F = `varying vec2 vT; uniform vec3 uRed; uniform float uCarOn; void main(){ vec2 q = (vT-.5)*2.; float r = length(q); float a = (exp(-r*r*9.)*.62+exp(-r*3.2)*.3)*smoothstep(1.,.55,r); gl_FragColor = vec4(uRed*1.45, a*uCarOn); }`;

const BIRD_V = `attribute vec3 aBird; uniform float uTime, uDawn; uniform vec3 uCam; void main(){
  float flap = sin(uTime*(5.+aBird.z)+aBird.x*3.)*.5+.12; vec3 w = uCam+vec3(aBird.x-10.+uDawn*20.+sin(uTime*.12)*2.5, aBird.y+sin(uTime*.7+aBird.x)*.4, -58.-aBird.z*4.);
  w += vec3(position.x, abs(position.x)*flap+position.y, 0.)*.62; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`;
const BIRD_F = `uniform vec3 uBird; uniform float uDawn; void main(){ gl_FragColor = vec4(uBird, smoothstep(.45,.95,uDawn)*.75); }`;
const WALK_F = `varying vec2 vT; varying vec3 vW; uniform sampler2D uMap; uniform float uShow; ${COMMON} void main(){ vec4 t = texture2D(uMap, vT); if (t.a < .02) discard; vec3 c = t.rgb*mix(.45,.86,uDay); gl_FragColor = vec4(mix(c, air(vW), haze(vW)*.9), t.a*uShow); }`;
const WALK_SHADE_V = `varying vec2 vT; varying vec3 vW; uniform vec2 uSunDir; uniform vec3 uFeet; void main(){ vec2 g = uFeet.xz+vec2(-uSunDir.y,uSunDir.x)*position.x-uSunDir*(uv.y*5.2-.12); vW = vec3(g.x,.025,g.y); vT = uv; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const WALK_SHADE_F = `varying vec2 vT; varying vec3 vW; uniform sampler2D uMap; uniform float uShow; ${COMMON} void main(){ gl_FragColor = vec4(.07,.08,.09, texture2D(uMap, vT, 1.+vT.y*3.).a*uShow*uDay*mix(.62,.12,vT.y)); }`;

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; // left untagged: the shaders use its colours as they are
}
/** An Indian roadside milestone: a painted head on a white stone. */
const stoneFace = (n: number, amber: string, face: string) => canvas(192, 256, (g) => {
  g.beginPath(); g.roundRect(0, 0, 192, 300, 92); g.clip();
  g.fillStyle = "#faf9f6"; g.fillRect(0, 0, 192, 256); g.fillStyle = amber; g.fillRect(0, 0, 192, 96);
  g.fillStyle = "#1f2937"; g.font = `800 124px ${face}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(String(n), 96, 214);
});

function World({ progress, phone, art }: { progress: RefObject<number>; phone: boolean; art: Nature }) {
  const { size, gl } = useThree();
  const land = useRef<THREE.Mesh>(null), car = useRef<THREE.Group>(null), walk = useRef<THREE.Mesh>(null), morning = useRef<THREE.Group>(null);
  const now = useRef({ p: 0, x: 0, y: 0, rush: 0, born: -1, first: true });

  const kit = useMemo(() => {
    const night = css("--night"), deep = css("--deep"), teal = css("--primary"), amber = css("--mark"), paper = css("--bg"), dawn = css("--dawn"), ink = css("--ink"), red = css("--danger");
    const black: RGB = [0.02, 0.035, 0.05];
    /** What the world looks like at points of the scroll: sky top, haze at the horizon, land, road, silhouettes, haze strength. */
    const looks: { at: number; top: RGB; fog: RGB; land: RGB; road: RGB; hill: RGB; dense: number }[] = [
      { at: 0, top: night, fog: blend(deep, teal, 0.25), land: blend(night, black, 0.45), road: blend(night, deep, 0.25), hill: blend(night, black, 0.55), dense: 0.0165 },
      { at: 0.26, top: blend(night, deep, 0.7), fog: blend(deep, teal, 0.45), land: blend(deep, black, 0.55), road: blend(night, deep, 0.5), hill: blend(deep, black, 0.6), dense: 0.0165 },
      { at: 0.5, top: deep, fog: blend(teal, amber, 0.16), land: blend(deep, black, 0.45), road: blend(night, deep, 0.6), hill: blend(deep, black, 0.45), dense: 0.0125 },
      { at: 0.74, top: blend(deep, teal, 0.75), fog: blend(teal, amber, 0.2), land: blend(deep, black, 0.2), road: blend(deep, ink, 0.35), hill: deep, dense: 0.0105 },
      { at: 0.85, top: teal, fog: blend(teal, dawn, 0.42), land: blend(teal, ink, 0.3), road: blend(teal, ink, 0.45), hill: blend(teal, dawn, 0.1), dense: 0.012 },
      { at: 0.935, top: blend(paper, teal, 0.045), fog: blend(blend(dawn, teal, 0.17), amber, 0.05), land: blend(teal, dawn, 0.62), road: blend(ink, dawn, 0.5), hill: blend(teal, dawn, 0.3), dense: 0.0092 },
    ];
    const v = (c: RGB) => ({ value: new THREE.Vector3(...c) }), f = (x = 0) => ({ value: x });
    const u = {
      uTop: v(night), uFog: v(deep), uLand: v(night), uRoad: v(night), uHill: v(night), uTint: v(night), uCam: v([0, 0, 0]), uDense: f(0.016),
      uSun: v(blend(amber, dawn, 0.35)), uAmber: v(amber), uRed: v(red), uLine: v(blend(paper, deep, 0.25)), uDrop: v(blend(paper, teal, 0.3)),
      uHor: f(0.5), uVan: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: f(1), uDawn: f(), uTime: f(), uRain: f(1), uRush: f(), uPx: f(0.001), uGold: f(), uFront: f(-20), uGlow: f(), uWet: f(1), uCar: f(-9), uCarOn: f(1), uLit: f(0.4), uClear: f(), uShow: f(), uDay: f(), uFar: f(phone ? 34 : 42), uWarm: v([1, 0.885, 0.69]), uSunDir: { value: new THREE.Vector2(0, -1) }, uFeet: v([0, 0, 0]), uN: { value: art.noise }, uBird: v(blend(teal, ink, 0.45)),
    };
    // All materials share these uniforms, so one update each frame moves the whole world.
    const mat = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}, own: Record<string, { value: unknown }> = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...u, ...own }, ...more });
    const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

    const quad = new THREE.PlaneGeometry(2, 2);
    const ground = new THREE.PlaneGeometry(240, 190).rotateX(-Math.PI / 2).translate(0, 0, -91);
    const drops = phone ? 420 : 1300, rain = new THREE.InstancedBufferGeometry();
    rain.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); rain.setIndex([0, 1, 2, 0, 2, 3]);
    rain.setAttribute("aSeed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: drops * 4 }, (_, i) => rand(i + 7)), 4)); rain.instanceCount = drops;

    const spots = Array.from({ length: LAMPS * 2 }, (_, i) => { const z = -Math.floor(i / 2) * GAP, s = i % 2 ? 1 : -1; return { x: bend(z) + s * 5, z, s }; });
    const glow = new THREE.InstancedBufferGeometry();
    glow.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 0.45, 0, -1, 0.45, 0], 3)); glow.setIndex([0, 1, 2, 0, 2, 3]);
    glow.setAttribute("aAt", new THREE.InstancedBufferAttribute(Float32Array.from(spots.flatMap((s) => [s.x - s.s * 1.7, 5.32, s.z])), 3)); glow.instanceCount = spots.length;
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.05, 0.085, 5.4, 10).translate(0, 2.7, 0), new THREE.CylinderGeometry(0.035, 0.045, 1.75, 5).rotateZ(Math.PI / 2 - 0.07).translate(-0.86, 5.42, 0), new THREE.BoxGeometry(0.62, 0.09, 0.2).translate(-1.7, 5.42, 0)]);
    const m = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const thing = mat(THING_V, THING_F, { defines: { METAL: "" } });
    const poles = new THREE.InstancedMesh(pole, thing, spots.length); poles.frustumCulled = false;
    spots.forEach((s, i) => poles.setMatrixAt(i, m.makeRotationY(s.s > 0 ? 0 : Math.PI).setPosition(s.x, 0, s.z)));

    const count = phone ? 56 : 120, treeMap = art.trees, kinds = new Float32Array(count * 2), feet = new Float32Array(count * 4);
    const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), leafy: THREE.ShaderMaterialParameters = { alphaToCoverage: !phone, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // soft edges must not make the canvas itself see-through
    const trees = new THREE.InstancedMesh(card, mat(TREE_V, TREE_F, leafy, { uMap: { value: treeMap } }), count); trees.frustumCulled = false;
    // Far trees first is wasteful; near first lets the graphics card skip what they hide.
    for (let i = 0; i < count; i++) { const z = 4 - (i / count) * (TRAVEL + 130), s = i % 2 ? 1 : -1, h = 5.6 + rand(i + 60) * 4.6, x = bend(z) + s * (10.5 + rand(i + 30) * rand(i + 31) * 44), w = h * (0.95 + rand(i) * 0.3); trees.setMatrixAt(i, m.compose(new THREE.Vector3(x, -0.12, z), turn.setFromAxisAngle(up, 0), new THREE.Vector3(w, h, 1))); kinds.set([Math.floor(rand(i + 90) * TREES), rand(i + 120)], i * 2); feet.set([x, z, w, h], i * 4); }
    card.setAttribute("aKind", new THREE.InstancedBufferAttribute(kinds, 2));
    const shade = new THREE.InstancedBufferGeometry(); shade.index = card.index; shade.setAttribute("position", card.getAttribute("position")); shade.setAttribute("uv", card.getAttribute("uv")); shade.setAttribute("aKind", new THREE.InstancedBufferAttribute(kinds, 2)); shade.setAttribute("aFoot", new THREE.InstancedBufferAttribute(feet, 4)); shade.instanceCount = count;
    const blades = phone ? 950 : 2600, tuft = art.grass, grass = new THREE.InstancedBufferGeometry(); grass.index = card.index; grass.setAttribute("position", card.getAttribute("position")); grass.setAttribute("uv", card.getAttribute("uv")); grass.setAttribute("aSeed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: blades * 4 }, (_, i) => rand(i + 911)), 4)); grass.instanceCount = blades;
    const mist = new THREE.InstancedBufferGeometry(); mist.index = card.index; mist.setAttribute("position", card.getAttribute("position")); mist.setAttribute("uv", card.getAttribute("uv")); mist.setAttribute("aMist", new THREE.InstancedBufferAttribute(new Float32Array([95, 9, 66, 6.5, 44, 4.6, 29, 3]), 2)); mist.instanceCount = 4;

    const flock = phone ? 6 : 11, birds = new THREE.BufferGeometry(), wing: number[] = [], where: number[] = [];
    for (let i = 0; i < flock; i++) for (const s of [-1, 1]) { wing.push(0, 0, 0, s * 0.55, 0.06, 0, 0, -0.13, 0, s * 0.55, 0.06, 0, s * 1.1, -0.02, 0, 0, -0.13, 0); for (let n = 0; n < 6; n++) where.push((phone ? -6 : 6) + i * (phone ? 1.7 : 1.9) + rand(i) * 2, (phone ? 12 : 8.5) + rand(i + 20) * 3.4, rand(i + 40) * 3); }
    birds.setAttribute("position", new THREE.Float32BufferAttribute(wing, 3)); birds.setAttribute("aBird", new THREE.Float32BufferAttribute(where, 3));
    const walkMap = art.family, autoMap = art.auto;

    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";
    const stones = ROAD.stones.map((at, i) => { const z = camZ(at) - (phone ? 9 : 8), map = stoneFace(i + 1, getComputedStyle(document.documentElement).getPropertyValue("--mark").trim(), family); return { z, x: bend(z) + 3.98, map, mat: mat(THING_V, THING_F, { defines: { MAPPED: "" } }, { uMap: { value: map } }) }; });
    return {
      u, looks, birds, walkMap, autoMap, auto: new THREE.PlaneGeometry(2.15, 1.882).translate(0, 0.9, 0), tuft, shade, grass, mist, walk: new THREE.PlaneGeometry(2.4, 1.8).translate(0, 0.85, 0), quad, ground, rain, glow, poles, trees, treeMap, stones, stone: new THREE.PlaneGeometry(1.05, 1.4).translate(0, 0.7, 0), thing,
      m: {
        sky: mat(SKY_V, SKY_F, { depthWrite: false, depthTest: false }), ground: mat(GROUND_V, GROUND_F), rain: mat(RAIN_V, RAIN_F, { transparent: true, depthWrite: false }), glow: mat(GLOW_V, GLOW_F, light),
        car: mat(THING_V, CAR_F, { transparent: true }, { uMap: { value: autoMap } }), halo: mat(THING_V, RED_F, light),
        birds: mat(BIRD_V, BIRD_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), walk: mat(THING_V, WALK_F, { transparent: true, depthWrite: false }, { uMap: { value: walkMap } }),
        walkShade: mat(WALK_SHADE_V, WALK_SHADE_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide }, { uMap: { value: walkMap } }), shade: mat(SHADE_V, SHADE_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide }, { uMap: { value: treeMap } }),
        grass: mat(GRASS_V, GRASS_F, leafy, { uMap: { value: tuft } }), mist: mat(MIST_V, MIST_F, { transparent: true, depthWrite: false }), glare: mat(SKY_V, GLARE_F, { ...light, depthTest: false }),
      },
    };
  }, [phone, art]);
  useEffect(() => () => {
    [kit.quad, kit.ground, kit.rain, kit.glow, kit.poles.geometry, kit.trees.geometry, kit.auto, kit.stone, kit.birds, kit.walk, kit.shade, kit.grass, kit.mist].forEach((g) => g.dispose());
    [...Object.values(kit.m), kit.thing, kit.trees.material as THREE.Material, ...kit.stones.map((s) => s.mat)].forEach((x) => x.dispose()); kit.treeMap.dispose(); kit.walkMap.dispose(); kit.tuft.dispose(); kit.autoMap.dispose(); kit.u.uN.value.dispose(); kit.stones.forEach((s) => s.map.dispose()); kit.poles.dispose(); kit.trees.dispose();
  }, [kit]);
  const shared = useRef(kit.u);
  useEffect(() => { shared.current = kit.u; }, [kit]);

  useFrame(({ clock, pointer, camera }, step) => {
    const s = now.current, goal = progress.current ?? 0, dt = Math.min(step, 0.05), u = shared.current;
    const last = s.p; s.p = s.first ? goal : s.p + (goal - s.p) * Math.min(1, dt * 7); if (s.first) s.born = clock.elapsedTime; s.first = false;
    const p = s.p, time = clock.elapsedTime, wide = isWide(), aspect = size.width / size.height;
    s.rush += (Math.min(1, (Math.abs(p - last) / Math.max(dt, 0.001)) * 5) - s.rush) * Math.min(1, dt * 5);
    if (!phone) { s.x += (pointer.x - s.x) * Math.min(1, dt * 2.5); s.y += (pointer.y - s.y) * Math.min(1, dt * 2.5); }

    // Camera: level with the horizon, following the bend. The horizon is placed with a lens shift so text has room.
    const end = carry(between(p, ...BEATS.dawn)), van = mix(wide ? ROAD.wide.x : ROAD.tall.x, 0.5, end), hor = mix(wide ? ROAD.wide.y : ROAD.tall.y, wide ? 0.7 : 0.72, end);
    const z = camZ(p), x = bend(z) - 0.5 + s.x * 0.35, y = 1.5 + s.y * 0.12, cam = camera as THREE.PerspectiveCamera;
    cam.position.set(x, y, z); cam.rotation.set(0, 0, 0); cam.rotation.y = Math.atan2(x + 0.5 - bend(z - 26), 26) * 0.92 - s.x * 0.012;
    cam.fov = FOV + s.rush * 5; cam.setViewOffset(size.width, size.height, -(van - 0.5) * size.width, -(hor - 0.5) * size.height, size.width, size.height);

    let i = 1; while (i < kit.looks.length - 1 && p > kit.looks[i].at) i++;
    const a = kit.looks[i - 1], b = kit.looks[i], k = between(p, a.at, b.at), put = (n: "uTop" | "uFog" | "uLand" | "uRoad" | "uHill" | "uTint", c: RGB) => u[n].value.set(...c);
    put("uTop", blend(a.top, b.top, k)); put("uFog", blend(a.fog, b.fog, k)); put("uLand", blend(a.land, b.land, k)); put("uRoad", blend(a.road, b.road, k)); put("uHill", blend(a.hill, b.hill, k)); put("uTint", blend(a.hill, b.hill, k));
    u.uDense.value = mix(a.dense, b.dense, k); u.uCam.value.set(x, y, z);
    u.uHor.value = 1 - hor; u.uVan.value.set(van, 0); u.uAspect.value = aspect; u.uTime.value = time; u.uDawn.value = end; u.uPx.value = (2 * TAN) / gl.domElement.height;
    const rain = 1 - between(p, ...BEATS.dry); u.uRain.value = rain; u.uRush.value = s.rush; u.uWet.value = mix(0.45, 1, rain) * (1 - end * 0.5);
    u.uGold.value = carry(between(p, ...BEATS.gold)); u.uLit.value = mix(0.62, 1, between(p, 0.6, 0.9));
    // The lamps light up one after another, away from the reader.
    const on = between(p, ...BEATS.lamps); u.uFront.value = -z - 4 + on * 150; u.uGlow.value = Math.min(1, on * 12) * (1 - end * 0.85);
    // The car creeps while the page rests, then drives off as the reader scrolls.
    const gone = between(p, ...BEATS.car), ahead = (wide ? 9.5 : 11) + Math.min(2.2, (time - s.born) * 0.22) + gone * gone * 150, cz = z - ahead;
    car.current!.position.set(bend(cz) - 1.7, Math.sin(time * 9) * 0.004, cz); car.current!.rotation.y = Math.atan2(bend(cz) - bend(cz - 4), 4);
    car.current!.visible = gone < 1; u.uCar.value = cz; u.uCarOn.value = 1 - between(gone, 0.55, 1);
    land.current!.position.set(x, 0, z);
    const day = between(p, 0.835, 0.93); u.uDay.value = day * day * (3 - 2 * day); u.uSunDir.value.set(-Math.sin(cam.rotation.y), -Math.cos(cam.rotation.y)); morning.current!.visible = day > 0;
    u.uClear.value = between(p, 0.5, 0.66) * (1 - between(p, 0.8, 0.9));
    // The family walks on ahead of the reader, into the morning.
    const wz = camZ(1) - (wide ? 17 : 15) - Math.min(2.5, Math.max(0, p - 0.94) * 30); u.uShow.value = between(p, 0.8, 0.88);
    walk.current!.visible = p > 0.8; walk.current!.position.set(bend(wz) - 1.75, Math.abs(Math.sin(time * 2.6)) * 0.03, wz); u.uFeet.value.copy(walk.current!.position); walk.current!.rotation.z = Math.sin(time * 2.6) * 0.008;
    cam.updateProjectionMatrix();
    document.documentElement.dataset.sceneAt = p.toFixed(3);
  });
  return (
    <>
      <mesh geometry={kit.quad} material={kit.m.sky} frustumCulled={false} renderOrder={-10} />
      <mesh ref={land} geometry={kit.ground} material={kit.m.ground} frustumCulled={false} />
      <primitive object={kit.trees} /><primitive object={kit.poles} />
      {kit.stones.map((s, i) => <mesh key={i} geometry={kit.stone} material={s.mat} position={[s.x, 0, s.z]} />)}
      <group ref={car}>
        <mesh geometry={kit.auto} material={kit.m.car} renderOrder={1} />
        {[-0.69, 0.69].map((x) => <mesh key={x} material={kit.m.halo} position={[x, 0.9, 0.06]} scale={2.3} renderOrder={2}><planeGeometry /></mesh>)}
      </group>
      <mesh geometry={kit.grass} material={kit.m.grass} frustumCulled={false} />
      <group ref={morning}>
        <mesh geometry={kit.shade} material={kit.m.shade} frustumCulled={false} renderOrder={0.2} />
        <mesh geometry={kit.walk} material={kit.m.walkShade} frustumCulled={false} renderOrder={0.3} />
        <mesh geometry={kit.mist} material={kit.m.mist} frustumCulled={false} renderOrder={0.5} />
        <mesh geometry={kit.quad} material={kit.m.glare} frustumCulled={false} renderOrder={5} />
      </group>
      <mesh ref={walk} geometry={kit.walk} material={kit.m.walk} renderOrder={1} />
      <mesh geometry={kit.birds} material={kit.m.birds} frustumCulled={false} renderOrder={1} />
      <mesh geometry={kit.glow} material={kit.m.glow} frustumCulled={false} renderOrder={3} />
      <mesh geometry={kit.rain} material={kit.m.rain} frustumCulled={false} renderOrder={4} />
    </>
  );
}

/** Steps the picture quality down, and finally gives up, if frames take too long. */
function Watch({ onSlow }: { onSlow: () => void }) {
  const s = useRef({ n: 0, t: 0, skip: 30 });
  useFrame((_, dt) => {
    if (s.current.skip-- > 0 || dt > 0.25) return; // start-up, or the tab was in the background
    s.current.n++; s.current.t += dt;
    if (s.current.n === 90) { const fps = 90 / s.current.t; s.current = { n: 0, t: 0, skip: 0 }; document.documentElement.dataset.sceneFps = fps.toFixed(0); if (fps < 42) onSlow(); }
  });
  return null;
}

export default function RoadScene({ progress, phone, onReady, onLost }: { progress: RefObject<number>; phone: boolean; onReady: () => void; onLost: () => void }) {
  const [level, setLevel] = useState(0);
  const [visible, setVisible] = useState(true);
  const [art, setArt] = useState<Nature | null>(null);
  useEffect(() => { let on = true; void paintNature(phone).then((a) => { if (on) setArt(a); }); return () => { on = false; }; }, [phone]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let on = true;
    const update = () => setVisible(on && !document.hidden);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; update(); });
    io.observe(box.current!); document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  return (
    <div ref={box} className="absolute inset-0" aria-hidden data-scene={visible ? "running" : "paused"}>
      {art && <Canvas flat linear dpr={level ? 1 : [1, 1.5]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 1.5, 0], fov: FOV, near: 0.3, far: 260 }} gl={{ antialias: !phone, alpha: false, powerPreference: phone ? "default" : "high-performance" }}
        onCreated={({ gl }) => { gl.domElement.addEventListener("webglcontextlost", onLost, { once: true }); requestAnimationFrame(onReady); }}>
        <World progress={progress} phone={phone} art={art} />
        <Watch onSlow={() => { if (level) onLost(); else setLevel(1); }} />
      </Canvas>}
    </div>
  );
}
