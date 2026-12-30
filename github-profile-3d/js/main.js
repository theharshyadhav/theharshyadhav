import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { planet, ring, letter, glowSprite, time, NOISE } from './kit.js';
import * as W from './worlds.js';
const V3 = THREE.Vector3, { sin, cos, min, max, abs, exp, PI } = Math, $ = s => document.querySelector(s), q = new URLSearchParams(location.search), CAP = q.has('cap');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* renderer */
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: CAP }); document.body.prepend(R.domElement); const cvs = R.domElement;
R.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 900);
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .26;
const key = new THREE.DirectionalLight('#fff0dc', 2.3), back = new THREE.DirectionalLight('#7a8cff', 1.7); scene.add(key, key.target, back, back.target);
const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .55, .95); comp.addPass(bloom); comp.addPass(new OutputPass());

/* loading */
const mgr = new THREE.LoadingManager(); mgr.onProgress = (_, a, b) => $('#load i').style.width = a / b * 100 + '%'; mgr.onLoad = () => $('#load').remove();
const gl = new GLTFLoader(mgr), glb = n => new Promise(r => gl.load(`models/${n}.glb`, r, undefined, () => {})), tl = new THREE.TextureLoader(mgr), jl = new THREE.FileLoader(mgr).setResponseType('json');
const astro = glb('astro'), land = new Promise(r => jl.load('media/land.json', r));

/* sky: noise baked once, tinted per world */
const skyRT = new THREE.WebGLRenderTarget(1536, 768, { type: THREE.UnsignedByteType }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE}void main(){float a=u.x*6.28318,b=(u.y-.5)*3.14159;vec3 d=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));float w=fbm(d*2.+4.);gl_FragColor=vec4(fbm(d*2.4+w*2.2),fbm(d*3.1+w*1.4+20.),fbm(d*7.+w),1.);}` }));
{ const s = new THREE.Scene(); s.add(quad); R.setRenderTarget(skyRT); R.render(s, new THREE.Camera()); R.setRenderTarget(null); }
const skyU = { m: { value: skyRT.texture }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;uniform vec3 a,b,c;varying vec2 u;void main(){vec3 n=texture2D(m,u).rgb;float p=smoothstep(.42,.72,n.r),k=smoothstep(.45,.75,n.g);gl_FragColor=vec4(a+b*p*(.4+n.b)+c*k*p*(.3+n.b),1.);}' })); sky.renderOrder = -9; scene.add(sky);

/* worlds */
const LET = 'GRAVITY', ids = ['home', 'scrodex', 'hollowhavana', 'graditor', 'braillevision', 'executiveos', 'apexops', 'janmitra', 'wins', 'contact'], names = ['Start', 'ScrodeX', 'Hollow Havana', 'Graditor', 'BrailleVision', 'ExecutiveOS', 'ApexOps', 'JanMitra', 'Heavy lifting', 'Contact'];
const pal = [['#0a0620', '#3a1550', '#7a2a3a'], ['#0a0516', '#3a1420', '#5a2a10'], ['#0b0518', '#2c1050', '#5a200c'], ['#0c0520', '#3a1058', '#4a1440'], ['#040822', '#0c2468', '#28307a'], ['#0b0614', '#33182a', '#5a3014'], ['#020c14', '#063a40', '#0c3a5a'], ['#030918', '#08305a', '#0a4a4a'], ['#090620', '#241a5a', '#4a1c50'], ['#080616', '#2a1444', '#5a2a1c']].map(p => p.map(c => new THREE.Color(c)));
const S = ids.map((id, i) => { const g = new THREE.Group(); g.position.set(sin(i * 1.7) * 46, sin(i * 1.13) * 20, -i * 95); scene.add(g); return { id, g, yaw: 0, pitch: 0, vy: 0, vp: 0 }; });
[W.scrodex(), W.havana(), W.graditor(glb('robot')), W.braille(), W.exec(), W.apex(glb('tdrs')), W.jan(land), W.wins(astro)].forEach((w, i) => { const s = S[i + 1]; s.w = w; s.g.add(w.spin); w.spin.position.y = w.base || 0; s.yaw = w.rot0 || w.yaw || 0; s.pitch = w.tilt || 0; });

/* hidden letters, on the far side of each world */
const gold = new THREE.MeshStandardMaterial({ color: '#ffc24a', metalness: .85, roughness: .25, emissive: '#ff9a1a', emissiveIntensity: .55 }); let found = [];
try { found = JSON.parse(localStorage.getItem('letters') || '[]'); } catch {}
for (let i = 1; i < 8; i++) { const s = S[i], h = new THREE.Group(), l = letter(LET[i - 1], .85, .2, gold); l.position.y = -.3; h.add(l, glowSprite('#ffc24a', 1.7, .35)); const a = PI - .35 + (i % 3) * .3 - (s.w.rot0 || 0); h.position.set(sin(a) * (s.w.back + .55), (s.w.up || 0) + [0, .5, .3, .35, -.4, .5, -.5, .4][i], cos(a) * (s.w.back + .55)); s.w.spin.add(h); s.l = h; h.visible = !found.includes(i); const hit = new THREE.Mesh(new THREE.SphereGeometry(.62), new THREE.MeshBasicMaterial({ visible: false })); h.add(hit); s.lh = hit; }
const slots = $('#slots'), drawSlots = () => { slots.innerHTML = [...LET].map((c, i) => `<i class="${found.includes(i + 1) ? 'on' : ''}">${found.includes(i + 1) ? c : ''}</i>`).join(''); slots.setAttribute('aria-label', `Hidden letters found: ${found.length} of 7`); }; drawSlots();
let mt, hinted = 0; const say = t => { const m = $('#msg'); m.textContent = t; m.classList.add('on'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('on'), 5200); };
let zero = false; const setZero = v => { zero = v; S[8].w.zero = v; };

/* opening scene */
const H = S[0], stage = new THREE.Group(); H.g.add(stage);
const vid = Object.assign(document.createElement('video'), { src: 'media/harsh.mp4', muted: true, loop: true, playsInline: true, preload: 'auto' }); vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
const vt = new THREE.VideoTexture(vid); vt.colorSpace = THREE.NoColorSpace; vt.generateMipmaps = false; vt.minFilter = THREE.LinearFilter;
const personMat = (map, packed) => new THREE.ShaderMaterial({ transparent: true, uniforms: { m: { value: map }, rim: { value: new THREE.Color('#ff9a5a') }, px: { value: new THREE.Vector2(.012, .006) }, fade: { value: packed ? 0 : 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D m;uniform vec3 rim;uniform vec2 px;uniform float fade;varying vec2 u;float A(vec2 p){${packed ? 'return texture2D(m,vec2(.5+clamp(p.x,.004,.996)*.5,p.y)).r' : 'return texture2D(m,p).a'};}
  void main(){float a=smoothstep(.12,.88,A(u));if(a<.01)discard;vec3 c=texture2D(m,${packed ? 'vec2(clamp(u.x,.004,.996)*.5,u.y)' : 'u'}).rgb;c=pow(c,vec3(2.2));
  float e=(1.-smoothstep(.2,1.,min(A(u+vec2(px.x,0.)),A(u+vec2(0.,px.y)))))+.3*(1.-smoothstep(.2,1.,A(u-vec2(px.x,0.))));c=c*vec3(.86,.82,.9)+rim*e*.32;if(fade>.5)a*=smoothstep(0.,.3,u.y);gl_FragColor=vec4(c,a);}` });
const HH = 4.2, me = new THREE.Mesh(new THREE.PlaneGeometry(HH * 360 / 696, HH), personMat(vt, true)); me.position.set(0, HH / 2 - .13, 0); me.renderOrder = 3; stage.add(me);
const moonG = new THREE.SphereGeometry(26, 200, 200, 0, PI * 2, 0, .75), mp = moonG.attributes.position, nz = (x, z) => sin(x * 1.7 + sin(z * 1.3)) * .5 + sin(z * 2.1 + x * .6) * .5, cr = [[-3.4, 1.6, 1.1], [3.3, .9, .8], [5.6, -2.4, 1.5], [-6.4, -2, 1.8], [1.8, 3.1, .5], [-1.6, 3.6, .7], [8.5, 1.5, 1.2], [-9, 2, 1.3]];
for (let i = 0; i < mp.count; i++) { const x = mp.getX(i), z = mp.getZ(i); let d = nz(x, z) * .035; for (const [a, b, r] of cr) { const k = Math.hypot(x - a, z - b) / r; if (k < 1.5) d += k < 1 ? (k * k - 1) * .22 * r + .07 : .07 * (1.5 - k) * 2; } mp.setY(i, mp.getY(i) + d * min(1, Math.hypot(x, z) / 1.3)); } moonG.computeVertexNormals();
const moon = new THREE.Mesh(moonG, new THREE.MeshStandardMaterial({ color: '#5d5488', roughness: .95, envMapIntensity: .5 })); moon.position.y = -26; stage.add(moon);
const sh = glowSprite('#05030f', 1); sh.material.blending = THREE.NormalBlending; const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1), new THREE.MeshBasicMaterial({ map: sh.material.map, color: '#05030f', transparent: true, opacity: .95, depthWrite: false })); shadow.rotation.x = -PI / 2; shadow.position.set(0, .05, .1); stage.add(shadow);
const big = planet(17, { a: '#5a1f4a', b: '#d9603f', c: '#ffc98a', bands: 5.5, glow: '#ff9a5a', seed: 9, sun: new V3(.35, .75, .55).normalize() }); big.position.set(0, 7.5, -44); big.rotation.z = -.28; const br = ring(21, 32, '#ffd9b0', '#c65a7a', 1.32); br.rotation.y = .08; big.add(br); stage.add(big);
const nm = new THREE.MeshStandardMaterial({ color: '#ffe6c4', metalness: .15, roughness: .5, emissive: '#ff5a2a', emissiveIntensity: .1 }), words = ['HARSH', 'YADAV'].map(w => { const g = new THREE.Group(); g.ls = [...w].map(c => { const l = letter(c, 1, .32, nm); g.add(l); return l; }); stage.add(g); return g; });
const orb = new THREE.Group(), op = planet(.21, { a: '#1b4fa0', b: '#2f8a5a', c: '#e8f4ff', glow: '#8fd0ff', seed: 2, scale: 2.4, sea: .47 }); orb.add(op, glowSprite('#5ab0ff', 1.3, .55)); const obits = [0, 1, 2].map(i => { const t = new THREE.Mesh(new THREE.TorusGeometry(.33 + i * .055, .0045, 6, 90), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fdcff').multiplyScalar(1.8), transparent: true, opacity: .8 })); t.rotation.set(1.2 + i * .5, i, 0); orb.add(t); return t; }); orb.position.set(0, 2.32, .42); orb.traverse(o => o.renderOrder = 5); stage.add(orb);
const floaters = []; const addF = (g, s, x, y, z, k) => { const b = new THREE.Box3().setFromObject(g), d = b.getSize(new V3()), c = b.getCenter(new V3()), h = new THREE.Group(), i = new THREE.Group(); g.position.sub(c); i.add(g); i.scale.setScalar(s / max(d.x, d.y, d.z)); h.add(i); h.position.set(x, y, z); h.o = h.position.clone(); h.k = k; stage.add(h); floaters.push(h); };
astro.then(g => addF(g.scene.clone(), 1.7, 4.9, 4.7, -3.2, .5)); glb('voyager').then(g => addF(g.scene, 3.6, -8.2, 7.4, -9, .3)); glb('hubble').then(g => addF(g.scene, 3, 9.6, 7.8, -11, .2));

/* closing scene */
const E = S[9], stand = new THREE.Mesh(new THREE.PlaneGeometry(4.6 * 1122 / 1402, 4.6), personMat(tl.load('media/portrait.webp', t => { t.colorSpace = THREE.NoColorSpace; }), false)); stand.position.set(-.35, -.1, 0); E.g.add(stand);
const wp = planet(.62, { a: '#5a1f4a', b: '#d9603f', c: '#ffc98a', bands: 5.5, glow: '#ff9a5a', seed: 9 }); wp.position.set(1.45, -.25, 1); wp.add(ring(.8, 1.2, '#ffd9b0', '#c65a7a', 1.2), glowSprite('#ff9a5a', 3.2, .35)); E.g.add(wp);
const eb = planet(9, { a: '#1a1040', b: '#4a2470', c: '#8a4a90', glow: '#b06aff', bands: 4, seed: 4 }); eb.position.set(-7, -5, -22); E.g.add(eb);

/* stars along the whole route */
{ const n = 5200, p = new Float32Array(n * 3), c = new Float32Array(n * 3), cs = ['#fff', '#bcd4ff', '#ffe0c0'].map(x => new THREE.Color(x)); for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, r = 26 + Math.pow(Math.random(), .6) * 230; p.set([cos(a) * r, sin(a) * r, 90 - Math.random() * 1250], i * 3); cs[i % 3].toArray(c, i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(Float32Array.from({ length: n }, () => .5 + Math.pow(Math.random(), 5) * 2.6), 1));
  var starU = { t: time, z: { value: 1 } }; const st = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: starU, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float s;uniform float t,z;varying vec3 c;void main(){c=color*(.65+.35*sin(t*(1.+s)+position.x*9.));vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=z*s*clamp(150./-v.z,1.2,4.);}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.08,d));}' })); st.frustumCulled = false; scene.add(st); }

/* layout */
let vw, vh, tall; const camZ = i => i == 0 ? (tall ? 14 : 9.8) : i == 9 ? (tall ? 12.5 : 9) : i == 8 ? (tall ? 20 : 14.5) : i == 3 ? (tall ? 16 : 11.8) : i == 1 ? (tall ? 21.5 : 12) : (tall ? 17 : 12);
function size() { vw = innerWidth; vh = innerHeight; tall = vw / vh < 1.05; const d = CAP ? 1 : min(devicePixelRatio, tall ? 1.6 : 1.75); R.setPixelRatio(d); R.setSize(vw, vh, false); comp.setPixelRatio(d); comp.setSize(vw, vh); bloom.setSize(vw * d / 2, vh * d / 2); starU.z.value = d * max(1, vh / 800); cam.aspect = vw / vh;
  const half = .3443 * (camZ(0) + (tall ? .4 : .95)) * vw / vh, adv = max(...words.map(g => g.ls.reduce((a, l) => a + l.adv, 0))); words.forEach((g, i) => { const s = min(1.7, tall ? (half * 2 - .35) / adv : (half - 1.4) / adv); let x = 0; g.ls.forEach(l => { l.scale.set(s, tall ? s : s * 1.5, s); x += l.adv * s; }); let p = tall ? -x / 2 : i ? 1.02 : -1.02 - x; g.ls.forEach((l, j) => { const w = l.adv * s; l.o = new V3(p + w / 2, tall ? 5.55 - i * s * .92 : 1.55, tall ? -.6 : -1.1); l.r = 0; l.j = j + i * 5; l.position.copy(l.o); p += w; }); }); }
addEventListener('resize', size); size();

/* moving between worlds */
const secs = [...document.querySelectorAll('section')], nav = $('#nav'); nav.innerHTML = ids.map((d, i) => `<a href="#${d}"><span>${names[i]}</span></a>`).join('');
const prog = () => { const y = scrollY; for (let i = 0; i < secs.length - 1; i++) { const a = secs[i].offsetTop, b = secs[i + 1].offsetTop; if (y < b) return i + (y - a) / (b - a); } return secs.length - 1; };
let f = prog(), cur = -1; const go = (i, smooth = true) => scrollTo({ top: secs[i].offsetTop, behavior: smooth && !calm ? 'smooth' : 'instant' });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = ids.indexOf(a.hash.slice(1)); if (i < 0) return; if (abs(i - prog()) > 1.6) { const k = i > prog() ? i - .55 : i + .55, j = Math.floor(k); scrollTo({ top: secs[j].offsetTop + (k - j) * (secs[j + 1].offsetTop - secs[j].offsetTop), behavior: 'instant' }); f = k; requestAnimationFrame(() => go(i)); } else go(i); history.replaceState(null, '', a.hash); });
const fromHash = () => { const i = ids.indexOf(location.hash.slice(1)); if (i > 0) { go(i, false); f = i; } }; addEventListener('hashchange', fromHash); addEventListener('load', fromHash); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) go(max(0, min(9, Math.round(prog()) + d))); });

/* pointer: drag spins, click acts */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9); let drag = null, over = false; const set = e => ptr.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2);
const cast = (list, rec = true) => { ray.setFromCamera(ptr, cam); return ray.intersectObjects(list, rec)[0]; };
cvs.addEventListener('pointerdown', e => { set(e); over = true; drag = { x: e.clientX, y: e.clientY, d: 0 }; cvs.classList.add('grab'); });
addEventListener('pointermove', e => { set(e); over = e.target == cvs; const s = S[cur]; if (!drag || !s) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.d += abs(dx) + abs(dy); drag.x = e.clientX; drag.y = e.clientY; s.vy = dx * .0065; s.yaw += s.vy; if (e.pointerType == 'mouse') { s.vp = dy * .004; s.pitch += s.vp; } });
const up = () => { cvs.classList.remove('grab'); const d = drag; drag = null; return d; }; addEventListener('pointercancel', up);
addEventListener('pointerup', e => { const d = up(); if (!d || d.d > 8 || e.target != cvs) return; set(e); act(); });
function act() { const s = S[cur]; if (!s) return; if (s.l?.visible) { const a = cast([s.lh]), b = cast(s.w.targets); if (a && (!b || a.distance < b.distance + .3)) return take(cur); } if (s.w) { const h = cast(s.w.targets); if (h) s.w.hit(h); } else if (cur == 0) { const h = cast([me, ...words]); if (h && h.object != me) h.object.r = 1; } }
function take(i) { found = [...new Set([...found, i])]; S[i].l.taken = 1; try { localStorage.setItem('letters', JSON.stringify(found)); } catch {} drawSlots(); if (found.length < 7) say(`You found a letter. ${7 - found.length} to go.`); else { say('You spelled GRAVITY, so I switched it off.'); setTimeout(() => { setZero(true); go(0); }, 1600); } }
slots.onclick = () => found.length == 7 ? (setZero(!zero), say(zero ? 'Gravity is off.' : 'Gravity is back on.')) : say('Seven gold letters are hidden behind the worlds. Drag a world around to find one, then click it.');

/* the real game, embedded */
let playing = false; const box = $('#game'); $('#play').onclick = () => { const f = document.createElement('iframe'); f.title = 'Hollow Havana game'; f.allow = 'camera; autoplay; fullscreen; gamepad'; f.src = 'https://hollowhavana.vercel.app/'; f.onload = () => f.focus(); box.append(f); box.hidden = false; playing = true; document.documentElement.style.overflow = 'hidden'; $('#quit').focus(); };
$('#quit').onclick = () => { box.querySelector('iframe')?.remove(); box.hidden = true; playing = false; document.documentElement.style.overflow = ''; $('#play').focus(); };

/* voice */
const voice = new Audio(); voice.preload = 'none'; voice.src = 'media/voice.mp3'; const hear = $('#hear'); hear.onclick = () => { vid.currentTime = 6; vid.play().catch(() => {}); voice.currentTime = 0; voice.play().catch(() => {}); };
const play = () => { if (!CAP && cur == 0 && !document.hidden) vid.play().catch(() => {}); }; addEventListener('pointerdown', play, { passive: true }); document.addEventListener('visibilitychange', play);

R.compile(scene, cam);
/* frame */
const ease = u => { u = max(0, min(1, (u - .3) / .55)); return u * u * u * (u * (u * 6 - 15) + 10); }, a = new V3(), b = new V3(), pos = new V3(), look = new V3(), tmp = new V3(), local = new V3(), eu = new THREE.Euler(); let t = 0, ho = 0, lastF = f;
const camAt = (i, o) => o.copy(S[i].g.position).add(tmp.set(0, i == 0 ? 1.95 : i == 9 ? .1 : i == 8 ? .9 : .25, camZ(i))), lookAt = (i, o) => o.copy(S[i].g.position).add(tmp.set(0, i == 0 ? (tall ? 2 : 1.5) : 0, 0));
function frame(dt) {
  t += dt; time.value = t; const target = prog(); f = max(0, min(9, f + (target - f) * (calm ? 1 : 1 - exp(-dt * 7)))); const i = min(8, Math.floor(f)), u = ease(f - i), n = min(9, max(0, Math.round(i + u)));
  if (n != cur) { cur = n; nav.querySelectorAll('a').forEach((x, j) => x.classList.toggle('on', j == n)); if (!CAP) n == 0 ? play() : vid.pause(); if (n == 1 && !found.length && !hinted) { hinted = 1; say('Seven gold letters are hidden behind the worlds. Drag a world around to find one, then click it.'); } }
  camAt(i, a); camAt(i + 1, b); pos.lerpVectors(a, b, u); const arc = sin(u * PI); pos.x += arc * 30 * (i % 2 ? -1 : 1); pos.y += arc * 8; lookAt(i, a); lookAt(i + 1, b); look.lerpVectors(a, b, u * u * (3 - 2 * u));
  const sp = calm ? 0 : min(1, abs(f - lastF) / max(dt, .001) * .9) * arc; lastF = f;
  if (over && !drag && !CAP) { pos.x += ptr.x * .35; pos.y += ptr.y * .2; }
  if (n == 0) { H.yaw = max(-.5, min(.5, H.yaw * exp(-dt * (drag ? 0 : .8)))); pos.x += sin(-H.yaw) * 10 * (1 - u); pos.z -= (1 - cos(H.yaw)) * 10; }
  cam.position.copy(pos); cam.lookAt(look); cam.fov += ((38 + sp * 34) - cam.fov) * min(1, dt * 6); const w0 = i == 0 ? u : 1, sx = tall ? 0 : w0 * .2, sy = tall ? w0 * .2 : 0; if (q.has('bare')) cam.clearViewOffset(); else cam.setViewOffset(vw, vh, -sx * vw, sy * vh, vw, vh); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  sky.position.copy(cam.position); [skyU.a, skyU.b, skyU.c].forEach((c, k) => c.value.copy(pal[i][k]).lerp(pal[i + 1][k], u));
  const c = S[n].g.position; key.position.set(-6, 6, 8).add(c); key.target.position.copy(c); back.position.set(6, 3, -7).add(c); back.target.position.copy(c); if (n == 0) { key.position.set(7, 6, 5).add(c); back.color.set('#ff8a5a'); } else back.color.set('#7a8cff');
  $('#shade').style.opacity = min(1, w0 * (1 - arc)); secs.forEach((s, k) => { const o = k == n ? 1 - min(1, arc * 2.4) : 0; const el = s.firstElementChild; el.style.opacity = o; el.style.visibility = o < .02 ? 'hidden' : ''; });
  S.forEach((s, k) => { s.g.visible = (k == i && u < .995) || (k == i + 1 && u > .004); if (!s.g.visible || !s.w) return; const w = s.w; if (!drag || k != n) { s.yaw += s.vy + (calm || w.sway || k == 8 || k == 3 ? 0 : dt * .09); s.vy *= exp(-dt * 2.6); s.pitch += s.vp; s.vp *= exp(-dt * 4); s.pitch += ((w.tilt || 0) - s.pitch) * dt * .5; if (w.sway) s.yaw += sin(t * .35) * dt * .1; } s.pitch = max(-.9, min(.9, s.pitch)); w.spin.rotation.set(s.pitch, s.yaw, 0); w.spin.updateMatrixWorld();
    let p = null; if (k == 4 && n == 4 && over && !drag) { const h = cast([w.targets[0]]); if (h) p = w.spin.worldToLocal(local.copy(h.point)); }
    w.update(t, k == n || arc > .05 ? dt : dt, p, cam.position, k == n && arc < .6);
    if (s.l) { const l = s.l; if (l.taken && l.visible) { l.taken += dt * 2; l.scale.setScalar(max(.001, 1 + sin(min(l.taken - 1, 1) * PI) * .8 - (l.taken - 1))); l.rotation.y += dt * 14; if (l.taken > 2) l.visible = false; } else { l.rotation.y = -s.yaw + sin(t * 1.2) * .5; l.children[0].position.y = -.3 + sin(t * 1.7 + k) * .07; } } });
  if (over && !drag && s_hot()) cvs.classList.add('hot'); else cvs.classList.remove('hot');
  if (i == 0) { const vtm = vid.currentTime, want = vid.readyState > 1 && vtm > 3.15 && vtm < 7.5 ? 1 : 0; ho += (want - ho) * (1 - exp(-dt * 6)); orb.scale.setScalar(max(.001, ho)); orb.visible = ho > .02; op.rotation.y = t * .8; obits.forEach((o, k) => o.rotation.z = t * (.8 + k * .5)); big.surface.rotation.y = t * .02; floaters.forEach(o => { o.position.set(o.o.x + sin(t * .21 + o.k * 9) * .5, o.o.y + sin(t * .33 + o.k * 5) * .3, o.o.z); o.rotation.set(t * .11 * o.k + .3, t * .3 * o.k + o.k * 4, sin(t * .2) * .2); });
    const z = zero ? 1 : 0; me.fl = (me.fl || 0) + (z - (me.fl || 0)) * min(1, dt * .7); me.position.y = HH / 2 - .13 + me.fl * (.9 + sin(t * .8) * .22); me.rotation.z = me.fl * sin(t * .5) * .1; orb.position.y = me.position.y + .35; shadow.material.opacity = .95 - me.fl * .6;
    words.forEach(g => g.ls.forEach(l => { l.r *= exp(-dt * 1.4); const k = me.fl, j = l.j; l.position.set(l.o.x + k * sin(t * .3 + j * 2) * .5, l.o.y + sin(t * 1.1 + j * .55) * .045 + k * (sin(t * .4 + j * 1.7) * .9 + .5), l.o.z); l.rotation.set(k * sin(t * .35 + j) * .8, sin(t * .6 + j * .5) * .1 + (1 - Math.pow(1 - l.r, 3)) * PI * 2 * (l.r > .01 ? 1 : 0) + k * sin(t * .25 + j * 2) * .9, k * sin(t * .3 + j * 3) * .6); })); }
  if (i >= 8) { wp.surface.rotation.y = t * .25; wp.position.y = -.25 + sin(t * .8) * .08; eb.surface.rotation.y = t * .02; stand.position.y = -.1 + sin(t * .5) * .02; }
  comp.render(dt);
}
let hotT = 0, hotV = false; function s_hot() { if (t - hotT > .12) { hotT = t; const s = S[cur]; hotV = !!(s?.w && (cast(s.w.targets) || s.l?.visible && cast([s.lh]))); } return hotV; }
if (CAP) { window.api = { cam, frame, go: i => { go(i, false); f = i; }, vid, S, setZero, ready: () => !$('#load') && vid.readyState > 1, act: (x, y) => { ptr.set(x, y); act(); }, set ho(v) { ho = v; } }; }
else { let last = performance.now(), slow = 0, n0 = 0; R.setAnimationLoop(n => { const ms = Math.max(0, n - last); last = n; if (playing) return; frame(min(.05, ms / 1000));
  if (++n0 > 40 && ms < 200) { slow += ((ms > 27) - slow) * .02; if (slow > .6 && R.getPixelRatio() > .75) { const d = max(.75, R.getPixelRatio() * .8); R.setPixelRatio(d); comp.setPixelRatio(d); starU.z.value = d * max(1, vh / 800); slow = 0; n0 = 0; } } }); }
