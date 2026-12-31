// Malerische Oberfläche: alles in der 3D-Welt wird mit demselben Gouache-Shader gerendert.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

export const U = { // gemeinsame Uniforms (Licht & Luft)
  uSun: { value: new THREE.Vector3(.45, .8, .5).normalize() },
  uSunCol: { value: new THREE.Color(1.0, .97, .90) },
  uShade: { value: new THREE.Color(.62, .59, .78) },   // Schattenton: Schal-Violett statt Schwarz
  uSheen: { value: new THREE.Color(.36, .39, .48) },
  uFogCol: { value: new THREE.Color(.8, .85, .95) },
  uFog: { value: new THREE.Vector2(60, 140) },
  uT: { value: 0 },
  uLu: { value: new THREE.Vector4(0, 0, 0, 0) }, // Lucys Position: Laub davor wird ausgespart
  tBrush: { value: null }
};

export function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// kachelbare Borstenstruktur
export function makeBrushTex() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rnd(11);
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 420; i++) {
    const x = r() * n, y = r() * n, L = 30 + r() * 80, w = 5 + r() * 16, v = r() < .5 ? 70 : 190, a = (r() - .5) * .5;
    for (let ox = -1; ox < 2; ox++) for (let oy = -1; oy < 2; oy++) {
      g.save(); g.translate(x + ox * n, y + oy * n); g.rotate(a); g.globalAlpha = .13;
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(-L / 2 + ((k * 37 + i) % 13), (k / 6 - .5) * w, L - ((k * 23 + i) % 17), w / 7); }
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const VS = `
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
varying vec3 vNW; varying vec3 vRest; varying vec3 vWP; varying vec2 vUv2;
uniform float uSway; uniform float uT; uniform vec2 uRep,uOff;
void main(){
  #include <color_vertex>
  vUv2 = uv*uRep+uOff; vRest = position;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #ifdef SWAY
    vec4 wp0 = modelMatrix * vec4(transformed,1.);
    #ifdef USE_INSTANCING
      wp0 = modelMatrix * instanceMatrix * vec4(transformed,1.);
    #endif
    float sw = uSway * max(0., transformed.y);
    transformed.x += sin(uT*1.6 + wp0.x*.7 + wp0.z*.5)*sw; transformed.z += cos(uT*1.3 + wp0.z*.8)*sw*.6;
  #endif
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  #if defined(USE_INSTANCING) || defined(USE_SHADOWMAP)
    vWP = (modelMatrix*vec4(transformed,1.)).xyz;
    #ifdef USE_INSTANCING
      vWP = (modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #endif
  #else
    vWP = (modelMatrix*vec4(transformed,1.)).xyz;
  #endif
  vNW = inverseTransformDirection(transformedNormal, viewMatrix);
}`;
const FS = `
#include <common>
#include <packing>
#include <color_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uCol, uSun, uSunCol, uShade, uSheen, uFogCol; uniform vec2 uFog; uniform float uBr, uFur, uAlpha, uGlow, uGloss, uT; uniform sampler2D tBrush; uniform sampler2D map; uniform vec3 uFlash; uniform float uSk,uSkH; uniform vec4 uLu;
varying vec3 vNW; varying vec3 vRest; varying vec3 vWP; varying vec2 vUv2;
void main(){
  #ifdef CLEARV
    if(uLu.w>.5){ vec3 cl=uLu.xyz-cameraPosition; float L=length(cl); vec3 cd=cl/L; vec3 q=vWP-cameraPosition; float tl=dot(q,cd); float ds=length(q-cd*tl); float nb=texture2D(tBrush,gl_FragCoord.xy*.0045).r-.5; if(tl<L-.5 && ds<(1.0+tl*.12+nb*1.6)) discard; if(length(q)<3.6+nb*2.) discard; }
  #endif
  vec3 N = normalize(vNW);
  #ifdef FLIP
    if(!gl_FrontFacing) N=-N;
  #endif
  vec3 alb = uCol; float al = uAlpha;
  #ifdef USE_COLOR
    alb *= vColor;
  #endif
  #ifdef MAPPED
    vec4 tx = texture2D(map, vUv2);
    #ifdef CUT
      if(tx.a<.5) discard;
    #endif
    alb *= tx.rgb; al*=tx.a;
  #endif
  vec3 an = abs(N);
  vec2 bu = an.y>.6 ? vRest.xz : (an.x>an.z ? vRest.zy : vRest.xy);
  float br = texture2D(tBrush, bu*uBr).r-.5;
  float br2 = texture2D(tBrush, bu*uBr*.37+.31).r-.5;
  float sh = 1.;
  #ifdef USE_SHADOWMAP
    sh = getShadowMask();
  #endif
  float nl = dot(N,uSun);
  float l = nl + br*.55 + br2*.35;
  float lit = smoothstep(-.12,.20,l)*mix(.0,1.,sh);
  float hi  = smoothstep(.52,.80,l)*sh;
  float up = N.y*.5+.5;
  vec3 shade = mix(uShade*.86, uShade*1.12, up);
  vec3 col = alb*mix(shade, uSunCol, lit);
  col += alb*hi*.13*uSunCol;
  col *= 1.+br*.10+br2*.08;
  vec3 V = normalize(cameraPosition-vWP);
  float fr = 1.-max(dot(N,V),0.);
  #ifdef FUR
    float dk = 1.-smoothstep(.1,.5,dot(alb,vec3(.33)));
    float rim = smoothstep(.45,.95,fr+br*.3)*(.35+.65*up);
    col += uSheen*dk*(rim*.36 + hi*.17 + lit*.03)*uFur;
    col = mix(col, alb*uSunCol*1.02, (1.-dk)*.25);
  #endif
  #ifdef GLOSS
    vec3 Hh=normalize(V+uSun); float sp=pow(max(dot(N,Hh),0.),40.); col += uGloss*smoothstep(.25,.5,sp)*vec3(.95,.97,1.);
    vec3 H2=normalize(V+vec3(-.3,.9,.1)); float sp2=pow(max(dot(N,H2),0.),14.); col += uGloss*.35*smoothstep(.3,.7,sp2+br*.3)*vec3(.7,.78,.95);
  #endif
  col = mix(col, alb, uGlow);
  #ifdef SKETCH
    float hatch = smoothstep(.10,.32, abs(fract((vRest.x+vRest.y*.9+vRest.z)*7.+br*.35)-.5));
    vec3 pap = vec3(.955,.935,.89); float dk0=1.-dot(alb,vec3(.33));
    vec3 sk = mix(pap, vec3(.52,.49,.55), (1.-hatch)*(.10+.5*(1.-lit)+.45*smoothstep(.35,.9,dk0)));
    sk = mix(sk, vec3(.25,.23,.29), smoothstep(.55,.86,fr+br*.35)*.85); sk*=mix(.90,1.,lit);
    float h0 = uSk*uSkH; float msk = smoothstep(h0-.10,h0+.10, vWP.y+br*.9+br2*.5); if(uSk>=1.) msk=0.; if(uSk<=0.) msk=1.;
    col = mix(col, sk, msk);
  #endif
  col = mix(col, uFlash, max(uFlash.r,max(uFlash.g,uFlash.b))*.6);
  float d = length(cameraPosition-vWP);
  col = mix(col, uFogCol, smoothstep(uFog.x,uFog.y,d)*(1.-uGlow));
  gl_FragColor = vec4(col, al);
}`;

export function paint(o = {}) {
  const defs = {}; if (o.fur) defs.FUR = 1; if (o.gloss) defs.GLOSS = 1; if (o.map) defs.MAPPED = 1; if (o.cut) defs.CUT = 1; if (o.sway) defs.SWAY = 1; if (o.flip) defs.FLIP = 1; if (o.sketch) defs.SKETCH = 1; if (o.clearv) defs.CLEARV = 1;
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, THREE.UniformsUtils.clone(THREE.UniformsLib.lights), {
      uCol: { value: new THREE.Color(o.color === undefined ? 0xffffff : o.color) }, uBr: { value: o.br || .5 }, uFur: { value: o.fur || 0 }, uAlpha: { value: o.alpha === undefined ? 1 : o.alpha },
      uGlow: { value: o.glow || 0 }, uGloss: { value: o.gloss || 0 }, uSway: { value: o.sway || 0 }, map: { value: o.map || null }, uRep: { value: o.map ? o.map.repeat : new THREE.Vector2(1, 1) }, uOff: { value: o.map ? o.map.offset : new THREE.Vector2() }, uFlash: { value: new THREE.Color(0, 0, 0) }, uSk: { value: 0 }, uSkH: { value: o.sketch || 3 }
    }), vertexShader: VS, fragmentShader: FS, lights: true, vertexColors: !!o.vc, defines: defs,
    side: o.side === undefined ? THREE.FrontSide : o.side, transparent: !!o.transparent
  });
  for (const k in U) m.uniforms[k] = U[k];
  if (o.depthWrite === false) m.depthWrite = false;
  return m;
}
