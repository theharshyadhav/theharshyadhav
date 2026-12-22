// Reusable pieces: shaders, planets, ghosts, letters
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import glyphs from './glyphs.js';

export const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export const time = { value: 0 };
const C = c => new THREE.Color(c);
const V = `varying vec3 vP,vN,vW;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const SUN = new THREE.Vector3(-.55, .5, .67).normalize();

export function planet(R, { a, b, c, glow = c, bands = 0, scale = 2.2, seed = 0, sun = SUN, sea = 0, rim = 1 }) {
  const g = new THREE.Group();
  const m = new THREE.ShaderMaterial({
    uniforms: { a: { value: C(a) }, b: { value: C(b) }, c: { value: C(c) }, g: { value: C(glow) }, L: { value: sun }, R: { value: R }, k: { value: new THREE.Vector4(bands, scale, seed, sea) }, rim: { value: rim } },
    vertexShader: V,
    fragmentShader: `uniform vec3 a,b,c,g,L;uniform vec4 k;uniform float R,rim;varying vec3 vP,vN,vW;${NOISE}
    float H(vec3 q){return fbm(k.x>0.?vec3(q.x*.8+fbm(q*2.)*.6,q.y*k.x+fbm(q*1.6)*1.3,q.z*.8):q*k.y);}
    void main(){vec3 q=vP/R+k.z;float h=H(q);vec3 N=normalize(vN);
    if(k.x==0.){float e=.012;vec3 d=vec3(H(q+vec3(e,0,0)),H(q+vec3(0,e,0)),H(q+vec3(0,0,e)))-h;N=normalize(N-d*9.*step(k.w,h));}
    vec3 col=mix(a,b,smoothstep(.3,.52,h));col=mix(col,c,smoothstep(.52,.72,h));if(k.w>0.&&h<k.w)col=a;
    float l=smoothstep(-.12,1.,dot(N,L));vec3 E=normalize(cameraPosition-vW);float f=pow(1.-max(dot(normalize(vN),E),0.),3.);
    float sp=k.w>0.&&h<k.w?pow(max(dot(reflect(-L,N),E),0.),60.)*.22:0.;
    gl_FragColor=vec4(col*(l*1.35+.035)+g*f*(.25+l)*rim+sp,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), m); g.add(s);
  const at = new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 64, 48), new THREE.ShaderMaterial({
    uniforms: { g: { value: C(glow) }, L: { value: sun }, r: { value: rim } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: V,
    fragmentShader: `uniform vec3 g,L;uniform float r;varying vec3 vP,vN,vW;void main(){vec3 E=normalize(cameraPosition-vW);float d=max(dot(normalize(vN),-E),0.);float i=smoothstep(0.,.62,d);gl_FragColor=vec4(g*i*i*i*r*(.25+.9*smoothstep(-.5,.8,dot(normalize(vN),L))),1.);}` }));
  g.add(at); g.surface = s; return g;
}

export function ring(R0, R1, c1, c2, tilt = 1.25) {
  const m = new THREE.Mesh(new THREE.RingGeometry(R0, R1, 160, 1), new THREE.ShaderMaterial({
    uniforms: { a: { value: C(c1) }, b: { value: C(c2) }, r: { value: new THREE.Vector2(R0, R1) } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 a,b;uniform vec2 r;varying vec2 p;${NOISE}void main(){float t=(length(p)-r.x)/(r.y-r.x);float n=n3(vec3(t*34.,1.,1.))*.6+n3(vec3(t*90.,4.,1.))*.4;float e=smoothstep(0.,.06,t)*smoothstep(1.,.9,t);gl_FragColor=vec4(mix(a,b,n),e*(.18+n*.75));}` }));
  m.rotation.x = -tilt; return m;
}

export function ghost(s = 1) {
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(t < .5 ? Math.sin(t * Math.PI) * .5 : .5 + (t - .5) * .34, .62 - t * 1.35)); }
  const u = { t: time, k: { value: Math.random() * 9 } };
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true,
    vertexShader: `uniform float t,k;varying vec3 vN,vW;varying float y;void main(){vec3 p=position;float a=atan(p.z,p.x),d=smoothstep(.2,-.75,p.y);p.xz*=1.+d*.16*sin(a*7.+t*3.+k);p.y+=d*.09*sin(a*7.+1.+t*3.+k);p.x+=d*d*.16*sin(t*2.+k);y=p.y;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vW;varying float y;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float f=1.-abs(dot(N,normalize(cameraPosition-vW)));vec3 c=mix(vec3(.5,.62,.9),vec3(.95,.98,1.),dot(N,normalize(vec3(-.4,.6,.7)))*.5+.5);gl_FragColor=vec4(c*.72+vec3(.35,.5,1.)*pow(f,2.)*.7,smoothstep(-.85,-.3,y)*.93);}` }));
  const g = new THREE.Group(); g.add(m); const ink = new THREE.MeshBasicMaterial({ color: '#0c0820' });
  for (const [x, y, r, sy] of [[-.16, .2, .07, 1.3], [.16, .2, .07, 1.3], [0, -.02, .075, 1.5]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), ink); e.position.set(x, y, Math.sqrt(Math.max(.02, .235 - x * x)) - .03); e.scale.y = sy; g.add(e); }
  g.scale.setScalar(s); return g;
}

const L = new SVGLoader(), cache = {};
export function letter(ch, size, depth, mat) {   // centred horizontally, standing on y=0
  const key = ch + depth / size;
  if (!cache[key]) {
    const shapes = L.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyphs[ch][0]}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: depth / size * 100, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1, bevelSegments: 3, curveSegments: 10 });
    g.translate(-glyphs[ch][1] / 2, 0, -depth / size * 50); g.scale(.01, .01, .01); cache[key] = g;
  }
  const m = new THREE.Mesh(cache[key], mat); m.scale.setScalar(size); m.adv = glyphs[ch][1] / 100 * size; return m;
}

export function label(text, { size = 44, color = '#fff', bg = null, w = 256, h = 96 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, h / 2); x.fill(); }
  x.fillStyle = color; x.font = `800 ${size}px Archivo, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function glowSprite(color, size, op = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s;
}
export const llv = (lat, lon, r) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)).multiplyScalar(r); };
