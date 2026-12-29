// The nine stops after the opening. Each returns {spin, update(t,dt), hit(ray hit), letterAt}
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { planet, ring, ghost, label, glowSprite, llv, time, SUN, NOISE } from './kit.js';
const { sin, cos, PI, random, max, min, abs, exp } = Math, V3 = THREE.Vector3;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .1, ...o });
const fit = (o, s) => { const b = new THREE.Box3().setFromObject(o), z = b.getSize(new V3()), c = b.getCenter(new V3()), g = new THREE.Group(), k = s / max(z.x, z.y, z.z); o.position.sub(c); g.add(o); g.scale.setScalar(k); const w = new THREE.Group(); w.add(g); return w; };

function parts() {   // 3D-designed products that orbit the ScrodeX globe
  const ex = (pts, depth, hole) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (hole) s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 28 }); g.center(); return g; };
  const ink = new THREE.LineBasicMaterial({ color: '#fff4d8', transparent: true, opacity: .75 }), make = (color, geos) => { const g = new THREE.Group(), m = std(color, { roughness: .38, metalness: .25 }); for (const [geo, x = 0, y = 0, z = 0, ry = 0] of geos) { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; h.add(new THREE.Mesh(geo, m), new THREE.LineSegments(new THREE.EdgesGeometry(geo, 32), ink)); g.add(h); } return g; };
  const side = [[-.5, -.4], [.5, -.4], [.5, -.18], [.41, -.18], [.41, -.3], [.2, -.3], [-.12, .5], [-.23, .46], [.06, -.3], [-.5, -.3]], stand = make('#ffc24a', [[ex(side, .3), 0, 0, -.23, 0], [ex(side, .3), 0, 0, .23, 0]]);   // the gap is the cable slot
  const bore = new THREE.Path(); bore.absarc(0, 0, .17, 0, 2 * PI, true); const teeth = []; for (let i = 0; i < 12; i++) for (const [a, r] of [[-.13, .4], [-.08, .54], [.08, .54], [.13, .4]]) { const t = i / 12 * 2 * PI + a; teeth.push([cos(t) * r, sin(t) * r]); } const gear = make('#8fd0ff', [[ex(teeth, .2, bore)]]);
  const box = make('#ff8a6a', [[new THREE.BoxGeometry(1, .08, .7), 0, -.22], [new THREE.BoxGeometry(1, .4, .06), 0, 0, -.32], [new THREE.BoxGeometry(1, .4, .06), 0, 0, .32], [new THREE.BoxGeometry(.06, .4, .58), -.47], [new THREE.BoxGeometry(.06, .4, .58), .47], [new THREE.CylinderGeometry(.06, .06, .3, 20), -.36, -.06, -.2], [new THREE.CylinderGeometry(.06, .06, .3, 20), .36, -.06, -.2], [new THREE.CylinderGeometry(.06, .06, .3, 20), -.36, -.06, .2], [new THREE.CylinderGeometry(.06, .06, .3, 20), .36, -.06, .2]]);
  return [stand, gear, box].map((o, i) => { const g = new THREE.Group(); g.add(o); const pad = new THREE.Mesh(new THREE.SphereGeometry(.62), new THREE.MeshBasicMaterial({ visible: false })); g.add(pad); g.o = o; g.a = i / 3 * 2 * PI; g.k = 0; return g; });
}

export function scrodex() {   // a globe of code tiles, with real products around it
  const spin = new THREE.Group(), N = 330, R = 2.3, cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = '#241238'; x.fillRect(0, 0, 256, 160); const pal = ['#ffd27a', '#ff9a5a', '#9fd8ff', '#ffffff', '#c9a4ff'];
  for (let r = 0; r < 7; r++) { let px = 18 + [0, 18, 36, 36, 18, 36, 0][r]; for (let i = 0; i < 3 && px < 210; i++) { const w = 22 + (r * 37 + i * 53) % 62; x.fillStyle = pal[(r * 2 + i) % 5]; x.beginPath(); x.roundRect(px, 16 + r * 19, min(w, 236 - px), 9, 4); x.fill(); px += w + 9; } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#fff', emissiveIntensity: .55, roughness: .4 }), side = std('#5a2a4a', { emissive: '#ff7a2a', emissiveIntensity: .25 });
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.36, .225, .03), [side, side, side, side, face, side], N), dirs = [], o = new THREE.Object3D(), push = new Float32Array(N);
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996, s = Math.sqrt(1 - y * y); dirs.push(new V3(cos(a) * s, y, sin(a) * s)); }
  spin.add(im); const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.85, 12), new THREE.ShaderMaterial({ uniforms: { t: time }, vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float t;varying vec3 p;${NOISE}void main(){float n=fbm(p*3.+t*.3);gl_FragColor=vec4(mix(vec3(1.,.28,.05),vec3(1.,.85,.5),n)*(1.1+n*1.6),1.);}` }));
  spin.add(core, glowSprite('#ff8a3d', 6, .75));
  const M = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(M * 3), pd = Array.from({ length: M }, () => [new V3().randomDirection(), random()]); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  spin.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffe0a8', size: .045, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  const prods = parts(), belt = new THREE.Group(); belt.rotation.set(.3, 0, -.2); belt.add(...prods); spin.add(belt); const ringLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 140 }, (_, i) => new V3(cos(i / 70 * PI) * 3.15, 0, sin(i / 70 * PI) * 3.15))), new THREE.LineBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .35 })); belt.add(ringLine);
  let waves = [], next = 2; const wave = d => waves.push({ d, t: 0 });
  return { spin, targets: [im, ...prods], update(t, dt) {
    for (const [i, g] of prods.entries()) { g.a += dt * .22; g.k *= exp(-dt * .55); const e = min(1, g.k * 1.6), r = 3.15 + e * .55; g.position.set(cos(g.a) * r, sin(t + i * 2) * .07, sin(g.a) * r); g.scale.setScalar(.82 + e * .75); g.o.rotation.set(.35 + sin(t * .5 + i) * .2, g.o.rotation.y + dt * (.5 + e * 3), i == 1 ? .3 : 0); }
    if (t > next) { wave(dirs[(random() * N) | 0]); next = t + 4.5; }
    waves = waves.filter(w => (w.t += dt) < 3.4);
    for (let i = 0; i < N; i++) { let q = 0; for (const w of waves) { const a = Math.acos(max(-1, min(1, dirs[i].dot(w.d)))), z = a - w.t * 1.25; q += exp(-z * z * 22) * exp(-w.t * .5) * .95; } push[i] = q; o.position.copy(dirs[i]).multiplyScalar(R + q); o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2); o.scale.setScalar(1 + q * .5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true; im.boundingSphere = new THREE.Sphere(new V3(), 3.4);
    for (let i = 0; i < M; i++) { const k = (pd[i][1] + t * .09) % 1, r = 5.4 * (1 - k * k) + .8; pd[i][0].toArray(pp, i * 3); pp[i * 3] *= r; pp[i * 3 + 1] *= r; pp[i * 3 + 2] *= r; } pg.attributes.position.needsUpdate = true;
  }, hit(h) { let g = h.object; while (g && !prods.includes(g)) g = g.parent; if (g) { g.k = 1; wave(g.position.clone().applyEuler(belt.rotation).normalize()); } else wave(h.instanceId != null ? dirs[h.instanceId] : dirs[0]); }, back: 3 };
}

export function havana() {
  const spin = new THREE.Group(), pump = new THREE.Group(), geo = new THREE.SphereGeometry(1.75, 160, 96), p = geo.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z) / 1.75, k = 1.1 - .13 * Math.pow(abs(cos(a * 6 + PI / 2)), 5) * r; p.setXYZ(i, v.x * k, v.y * .84 - exp(-r * r * 14) * .3 * Math.sign(v.y), v.z * k); } geo.computeVertexNormals();
  const mk = (bg, fg, blur) => { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 2048, 1024); x.fillStyle = fg; if (blur) { x.shadowColor = '#7a2a00'; x.shadowBlur = 26; }
    const poly = q => { x.beginPath(); q.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](512 + a * 300, 505 + b * 300)); x.closePath(); x.fill(); };
    poly([[-.72, -.2], [-.44, -.6], [-.16, -.16]]); poly([[.72, -.2], [.44, -.6], [.16, -.16]]); poly([[-.11, .12], [0, -.08], [.11, .12]]);
    poly([[-.92, .2], [-.6, .34], [-.52, .22], [-.36, .4], [0, .44], [.14, .3], [.28, .41], [.6, .34], [.68, .22], [.92, .2], [.66, .62], [.38, .76], [.28, .6], [.1, .8], [-.24, .78], [-.34, .62], [-.5, .7], [-.74, .54]]);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const skin = new THREE.MeshStandardMaterial({ map: mk('#e2540a', '#ffb52e', 1), emissiveMap: mk('#000', '#ffb52e'), emissive: '#fff', emissiveIntensity: 1.3, roughness: .62 });
  const body = new THREE.Mesh(geo, skin); pump.add(body);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, 1.1, 0), new V3(.03, 1.55, 0), new V3(.22, 1.9, .05), new V3(.5, 2, .08)]), 24, .15, 7), std('#4c6b2f', { roughness: .9 })); pump.add(stem);
  const glow = new THREE.PointLight('#ff9a2e', 4, 7); glow.position.set(0, 0, 2.6); pump.add(glow); spin.add(pump);
  const gs = Array.from({ length: 7 }, (_, i) => { const g = ghost(.62 + (i % 3) * .16); g.o = [2.65 + (i % 3) * .3, i / 7 * 2 * PI, .45 + (i % 2) * .12, (i % 4 - 1.5) * .6]; g.v = 0; spin.add(g); return g; });
  const n = 90, bg = new THREE.BufferGeometry(), bp = new Float32Array(n * 3), bs = Array.from({ length: n }, () => [random() * 2 * PI, random(), 1 + random() * 3]); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  spin.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: '#ff9a3d', size: .06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  let laugh = 0;
  return { spin, targets: [pump, ...gs], update(t, dt) {
    laugh = max(0, laugh - dt * .7); pump.scale.set(1 + laugh * .05 * sin(t * 26), 1 + laugh * .1 * abs(sin(t * 13)), 1); skin.emissiveIntensity = 1.15 + .25 * sin(t * 9) * sin(t * 5.3) + laugh * 2;
    for (const g of gs) { const [r, a, w, y] = g.o; g.v *= exp(-dt * 1.1); g.a = (g.a ?? a) + dt * (w + g.v * 2.4); const R = r + g.v * 1.2; g.position.set(cos(g.a) * R, y + sin(t * 1.3 + a) * .3 + g.v, sin(g.a) * R); g.rotation.set(0, cos(g.a - spin.rotation.y) - spin.rotation.y, sin(t + a) * .15); }
    for (let i = 0; i < n; i++) { const [a, k, r] = bs[i], q = (k + t * .12) % 1; bp[i * 3] = cos(a + q * 2) * r; bp[i * 3 + 1] = -2 + q * 4.6; bp[i * 3 + 2] = sin(a + q * 2) * r; } bg.attributes.position.needsUpdate = true;
  }, hit(h) { let g = h.object; while (g && !gs.includes(g)) g = g.parent; if (g) g.v = 2.2; else { laugh = 1; gs.forEach(g => g.v = 1.5); } }, back: 2.35, up: .1 };
}

export function graditor(m) {   // a floating office run by robots
  const spin = new THREE.Group(), deck = new THREE.Group(); spin.add(deck); deck.position.y = -1.15;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.55, .3, 72), std('#4a2a78', { metalness: .5, roughness: .35 })); deck.add(base);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.78, .05, 72), std('#7a3fa6', { roughness: .6 })); top.position.y = .17; deck.add(top);
  for (const [r, c] of [[2.86, '#ff9fd6'], [1.05, '#ffd27a']]) { const e = new THREE.Mesh(new THREE.TorusGeometry(r, .025, 8, 120), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.7) })); e.rotation.x = PI / 2; e.position.y = .2; deck.add(e); }
  const holo = planet(.5, { a: '#ff7ac0', b: '#a94ad6', c: '#ffd9ec', bands: 7, glow: '#ff9fd6' }); holo.position.y = 1.75; deck.add(holo); const rr = ring(.65, .95, '#ffd0de', '#a98bff', 1.2); holo.add(rr);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .2, 1.3, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9fd6', transparent: true, opacity: .16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = .85; deck.add(beam);
  const under = glowSprite('#c05aff', 5, .5); under.position.y = -.9; deck.add(under);
  const bots = []; let party = 0;
  m.then(g => { ['#ffb84a', '#5ac8ff', '#ff6a8a', '#7be08a', '#c9a4ff'].forEach((c, i) => {
    const b = clone(g.scene), a = i / 5 * 2 * PI + PI / 2, mix = new THREE.AnimationMixer(b), act = n => mix.clipAction(g.animations.find(x => x.name == n)); b.scale.setScalar(.31); b.position.set(cos(a) * 1.95, .19, sin(a) * 1.95); b.rotation.y = i ? PI / 2 - a + (i % 2 ? .5 : -.5) : 0;
    b.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material.name == 'Main') { o.material = o.material.clone(); o.material.color.set(c); } } });
    const idle = act(['Wave', 'Idle', 'Yes', 'Idle', 'ThumbsUp'][i]), dance = act('Dance'); idle.time = i * .4; idle.play(); mix.update(i * .37); bots.push({ b, mix, idle, dance, cur: idle }); deck.add(b); }); });
  return { spin, targets: [deck], update(t, dt) { party -= dt; for (const x of bots) { const w = party > 0 ? x.dance : x.idle; if (w != x.cur) { w.reset().play(); x.cur.crossFadeTo(w, .3); x.cur = w; } x.mix.update(dt); } holo.rotation.y = t * .5; deck.position.y = -1.15 + sin(t * .9) * .09; }, hit() { party = party > 0 ? 0 : 9; }, back: 1.4, up: .35, tilt: .24 };
}

const BR = { m: '134', a: '1', k: '13', i: '24', n: '1345', g: '1245', d: '145', e: '15', s: '234', r: '1235', l: '123' };
export function braille() {
  const spin = new THREE.Group(), R = 2.15, pl = planet(R, { a: '#24409a', b: '#3f63c9', c: '#7f9bee', glow: '#8fb4ff', seed: 3, scale: 1.4 }); spin.add(pl);
  const T = 'making ideas real  ', dots = []; for (let r = -3; r <= 3; r++) { const lat = r * 21, reps = abs(r) > 2 ? 1 : abs(r) > 1 ? 2 : 2, n = T.length * reps, st = 360 / n; for (let i = 0; i < n; i++) { const c = BR[T[(i + r * 5 + 95) % T.length]]; if (!c) continue; for (const q of c) dots.push(llv(lat + (1 - (q - 1) % 3) * 4.1, i * st + (q > 3 ? 1 : 0) * 4.1 / cos(lat * PI / 180), R)); } }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.052, 14, 10), new THREE.MeshStandardMaterial({ roughness: .3 }), dots.length), o = new THREE.Object3D(), col = new THREE.Color(), A = new THREE.Color('#b9ccff'), B = new THREE.Color('#ffe88a').multiplyScalar(3.4), lit = new Float32Array(dots.length);
  dots.forEach((d, i) => im.setColorAt(i, A)); spin.add(im); let wave = -1; const f = new V3(), q = new THREE.Quaternion();
  const spot = glowSprite('#ffe9a0', 2.2, .5); spin.add(spot);
  return { spin, targets: [pl.surface, im], update(t, dt, ptr) {
    if (ptr) f.lerp(ptr, 1 - exp(-dt * 10)); else f.lerp(llv(sin(t * .7) * 28, -spin.rotation.y * 180 / PI + sin(t * .45) * 45, R), 1 - exp(-dt * 4));
    spot.position.copy(f).multiplyScalar(1.03); if (wave >= 0) { wave += dt * 1.6; if (wave > 4) wave = -1; }
    dots.forEach((d, i) => { const k = d.distanceTo(f), w = wave < 0 ? 0 : exp(-Math.pow(d.distanceTo(f) - wave * 1.2, 2) * 9), g = max(exp(-k * k * 3.2), w); lit[i] += (g - lit[i]) * min(1, dt * (g > lit[i] ? 14 : 2.2)); o.position.copy(d).multiplyScalar(1 + lit[i] * .035); o.scale.setScalar(1 + lit[i] * .55); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.copy(A).lerp(B, lit[i])); });
    im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
  }, hit() { wave = 0; }, back: 2.35 };
}

export function exec() {
  const spin = new THREE.Group(), pl = planet(1.6, { a: '#8a3f22', b: '#e09a4a', c: '#ffe3a8', bands: 6.5, glow: '#ffc27a', seed: 5 }); spin.add(pl); pl.rotation.z = .2;
  const ro = ['CEO', 'CTO', 'CFO', 'COO', 'CMO', 'CHRO', 'CSO', 'CPO'], cs = ['#fff1c9', '#6fc4ff', '#7be8a8', '#ff9a6a', '#ff86b0', '#b99bff', '#ffd84a', '#8fb0ff'], ms = ro.map((n, i) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(.3, 40, 28), std(cs[i], { roughness: .35 })); g.add(s, glowSprite(cs[i], 1.1, .22)); const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(n, { size: 56, color: '#170b28', w: 220, h: 90 }), depthWrite: false, transparent: true })); l.scale.set(.52, .213, 1); l.center.set(.5, .5); g.l = l; g.add(l); spin.add(g); g.k = 0; return g; });
  const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new V3(cos(i / 64 * PI) * 3.05, 0, sin(i / 64 * PI) * 3.05))), new THREE.LineBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .4 })); const orb = new THREE.Group(); orb.rotation.x = .28; orb.rotation.z = -.14; orb.add(ln, ...ms); spin.add(orb);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 6 * 4), 3)), new THREE.LineBasicMaterial({ color: new THREE.Color('#ffe0a0').multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending })); orb.add(lines);
  let meet = 0, A = 0; const tmp = new V3();
  return { spin, targets: ms, update(t, dt, _, cam) { meet = max(0, meet - dt); const f = min(1, meet, (5 - meet) * 1.5); A += dt * (.28 + f * 1.5); pl.surface.rotation.y = t * .12; const lp = lines.geometry.attributes.position; let q = 0;
    ms.forEach((g, i) => { const a = A + i / 8 * 2 * PI, r = 3.05 - .75 * max(0, f); g.position.set(cos(a) * r, sin(t * 1.4 + i) * .06 + max(0, f) * 1.9, sin(a) * r); g.k *= exp(-dt * 3); g.scale.setScalar(1 + g.k * .5); if (cam) { g.worldToLocal(tmp.copy(cam)); g.l.position.copy(tmp.normalize().multiplyScalar(.36)); } });
    ms.forEach((g, i) => { for (const j of [3, 4]) { const h = ms[(i + j) % 8].position; lp.setXYZ(q++, g.position.x, g.position.y, g.position.z); lp.setXYZ(q++, h.x, h.y, h.z); } }); lp.needsUpdate = true; lines.material.opacity = max(0, f) * .5;
  }, hit(h) { let g = h.object; while (g && !ms.includes(g)) g = g.parent; if (g) g.k = 1; if (meet <= 0) meet = 5; }, back: 1.95 };
}

export function apex(m) {
  const spin = new THREE.Group(), R = 2, pl = planet(R, { a: '#06323a', b: '#17645f', c: '#7fd0b4', glow: '#6fe3d6', seed: 21, scale: 1.9, sea: .43 }); spin.add(pl);
  const sat = new THREE.Group(); spin.add(sat); m.then(g => { const s = fit(g.scene, 2.1); s.rotation.set(.5, .6, .2); sat.add(s); });
  const al = [], add = p => { if (al.length > 7) return; const g = new THREE.Group(), n = p.clone().normalize(); g.position.copy(n).multiplyScalar(R * 1.012); g.quaternion.setFromUnitVectors(new V3(0, 0, 1), n); const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3a3a').multiplyScalar(2.2), transparent: true, side: THREE.DoubleSide }); g.add(new THREE.Mesh(new THREE.CircleGeometry(.07, 24), mat)); g.r = [0, .5].map(o => { const r = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40), mat.clone()); r.o = o; g.add(r); return r; }); g.mat = mat; g.t = 0; spin.add(g); al.push(g); };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8ffff0').multiplyScalar(2.6), transparent: true, blending: THREE.AdditiveBlending })); beam.visible = false; spin.add(beam); let next = 1, fire = null; const up = new V3(0, 1, 0), d = new V3(), OK = new THREE.Color('#5affa0').multiplyScalar(1.8);
  return { spin, targets: [pl.surface], update(t, dt) { const a = t * .32; sat.position.set(cos(a) * 3.1, 1.25 + sin(a * 1.3) * .5, sin(a) * 3.1); sat.rotation.y = -a; pl.surface.rotation.y = 0;
    if (t > next) { add(new V3(random() - .5, random() - .4, 1).applyAxisAngle(up, -spin.rotation.y + (random() - .5))); next = t + 5; }
    if (!fire) fire = al.find(g => g.t > 1.3 && !g.ok) || null; beam.visible = false;
    if (fire) { fire.f = (fire.f || 0) + dt; d.subVectors(fire.position, sat.position); const L = d.length(); if (fire.f < .8) { beam.visible = true; beam.position.copy(sat.position).addScaledVector(d, .5); beam.scale.set(1 + sin(t * 60) * .3, L, 1); beam.quaternion.setFromUnitVectors(up, d.normalize()); } else { fire.ok = 1; fire.t = 0; fire.mat.color.copy(OK); fire.r.forEach(r => r.material.color.copy(OK)); fire = null; } }
    for (let i = al.length; i--;) { const g = al[i]; g.t += dt; g.r.forEach(r => { const k = (g.t * .8 + r.o) % 1; r.scale.setScalar(.05 + k * .42); r.material.opacity = 1 - k; }); if (g.ok) { g.mat.opacity = max(0, 1 - g.t / 1.6); if (g.t > 1.6) { spin.remove(g); al.splice(i, 1); } } }
  }, hit(h) { add(spin.worldToLocal(h.point.clone())); }, back: 2.2 };
}

export function jan(land) {
  const spin = new THREE.Group(), R = 2.05, ball = planet(R * .985, { a: '#061a3a', b: '#0a2a55', c: '#0f3a66', glow: '#3fa0e0', scale: 1.2 }); spin.add(ball);
  const home = llv(22.5, 79, R), rot0 = -79 * PI / 180;
  land.then(a => { const n = a.length / 2, im = new THREE.InstancedMesh(new THREE.CircleGeometry(.024, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.position.copy(llv(a[i * 2], a[i * 2 + 1], R)); const near = exp(-Math.pow(o.position.distanceTo(home), 2) * 6); o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2); o.scale.setScalar(1 + near * .3); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set('#58d0b0').lerp(new THREE.Color('#ffb04a').multiplyScalar(1.7), near)); } spin.add(im); });
  const n0 = home.clone().normalize(), e1 = new V3().crossVectors(new V3(0, 1, 0), n0).normalize(), e2 = new V3().crossVectors(n0, e1), st = Array.from({ length: 15 }, (_, i) => { const a = i / 15 * 2 * PI, p = n0.clone().multiplyScalar(2.05).addScaledVector(e1, cos(a) * 2.35).addScaledVector(e2, sin(a) * 2.35); const g = new THREE.Mesh(new THREE.OctahedronGeometry(.12), std('#ffb35c', { emissive: '#ff8a2a', emissiveIntensity: .8 })); g.position.copy(p); spin.add(g); const mid = home.clone().add(p).multiplyScalar(.5).addScaledVector(n0, .9), cu = new THREE.QuadraticBezierCurve3(home, mid, p); spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cu.getPoints(36)), new THREE.LineBasicMaterial({ color: '#ffb35c', transparent: true, opacity: .22 }))); return { g, cu, k: 0 }; });
  const pin = glowSprite('#ffd9a0', .8, 1); pin.position.copy(home).multiplyScalar(1.02); spin.add(pin);
  const pk = Array.from({ length: 24 }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0cf').multiplyScalar(2) })); s.visible = false; s.t = 9; spin.add(s); return s; }); let next = 0;
  const send = (i, d = 0) => { const s = pk.find(s => s.t > 1); if (s) { s.t = -d; s.i = i; } }, OK = new THREE.Color('#2aff9a'), BA = new THREE.Color('#ff8a2a');
  return { spin, rot0, sway: 1, targets: [ball.surface, ...st.map(s => s.g)], update(t, dt) { if (t > next) { send((random() * 15) | 0); next = t + .7; } for (const s of pk) if (s.t <= 1) { s.t += dt * .75; s.visible = s.t > 0 && s.t < 1; if (s.visible) s.position.copy(st[s.i].cu.getPoint(s.t)); if (s.t > 1) st[s.i].k = 1; } st.forEach((s, i) => { s.k *= exp(-dt * 1.6); s.g.rotation.y = t + i; s.g.scale.setScalar(1 + s.k * .9); s.g.material.emissive.copy(BA).lerp(OK, min(1, s.k * 1.6)); s.g.material.emissiveIntensity = .8 + s.k * 1.6; }); pin.scale.setScalar(.75 + sin(t * 4) * .12); }, hit() { for (let i = 0; i < 15; i++) send(i, i * .05); }, back: 2.3 };
}

export function wins(astro) {   // barbell with planets for end plates
  const spin = new THREE.Group(), bar = new THREE.Group(); spin.add(bar); const steel = std('#dfe4f5', { metalness: .95, roughness: .22 });
  const cyl = (r, l, m, x = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 48), m); c.rotation.z = PI / 2; c.position.x = x; return c; }; bar.add(cyl(.06, 7, steel)); for (const s of [-1, 1]) bar.add(cyl(.13, .12, steel, s * 1.35), cyl(.1, 2, steel, s * 2.4));
  const ps = []; [['#d92b3a', 1.12, .2], ['#2a5fd9', 1.12, .17], ['#f2b41c', 1.02, .15]].forEach(([c, r, w], i) => { for (const s of [-1, 1]) { const g = new THREE.Group(), m = std(c, { roughness: .45 }), a = new THREE.Mesh(new THREE.LatheGeometry([[.12, -w / 2], [r * .4, -w / 2], [r * .44, -w * .3], [r * .8, -w * .3], [r * .85, -w / 2], [r * .97, -w / 2], [r, -w * .35], [r, w * .35], [r * .97, w / 2], [r * .85, w / 2], [r * .8, w * .3], [r * .44, w * .3], [r * .4, w / 2], [.12, w / 2]].map(p => new THREE.Vector2(...p)), 72), m); a.rotation.z = PI / 2; g.add(a, cyl(r * .3, w * 1.1, steel)); g.x = s * (1.52 + i * .215); g.d = i * .22; g.s = s; bar.add(g); ps.push(g); } });
  const e = planet(.78, { a: '#1b4fa0', b: '#2f8a5a', c: '#e8f4ff', glow: '#7fc0ff', seed: 2, scale: 2.4, sea: .47 }), f = planet(.78, { a: '#8a3a1f', b: '#d97a3f', c: '#ffd9a0', glow: '#ffb27a', bands: 6 }); [[e, -1], [f, 1]].forEach(([g, s]) => { g.x = s * 2.95; g.s = s; g.d = .75; bar.add(g); ps.push(g); });
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, .35, 96), std('#2a2050', { roughness: .8 })); fl.position.y = -1.62; spin.add(fl); const rim = new THREE.Mesh(new THREE.TorusGeometry(4.62, .03, 8, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a') })); rim.rotation.x = PI / 2; rim.position.y = -1.45; spin.add(rim);
  const man = new THREE.Group(); spin.add(man); astro.then(g => { const s = fit(g.scene, 1.9); man.add(s); });
  const n = 80, dg = new THREE.BufferGeometry(), dp = new Float32Array(n * 3).fill(99), dv = Array.from({ length: n }, () => [0, 0, 0]); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dm = new THREE.PointsMaterial({ color: '#cfc4ff', size: .1, transparent: true, opacity: 0, depthWrite: false }); spin.add(new THREE.Points(dg, dm));
  let y = 0, v = 0, on = 0, w = 0; const W = { zero: 0 };
  return Object.assign(W, { spin, base: -.42, targets: [bar], update(t, dt, _, __, near) { on = near ? on + dt : 0; ps.forEach(p => { const k = min(1, max(0, (on - .3 - p.d) / .55)), q = 1 - Math.pow(1 - k, 3); p.position.x = p.x + p.s * (1 - q) * 9; p.rotation.x = (1 - q) * 5; });
    if (W.zero) { y += (1.1 + sin(t * .6) * .35 - y) * dt; w += dt * .25; } else { v -= 9 * dt; y += v * dt; if (y < 0) { if (v < -2.2) { dm.opacity = .8; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; dp[i * 3] = s * (1.7 + random()); dp[i * 3 + 1] = -1.4; dp[i * 3 + 2] = (random() - .5) * .8; dv[i] = [(random() - .5) * 2.6, random() * 1.8, (random() - .5) * 3]; } } y = 0; v = v < -1 ? -v * .3 : 0; } w *= exp(-dt * 3); }
    bar.position.y = -.33 + y; bar.rotation.z = sin(t * 2.2) * .03 * min(1, y) + (W.zero ? sin(w) * .3 : 0); bar.rotation.y = W.zero ? w : 0; dm.opacity *= exp(-dt * 1.6); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) dp[i * 3 + j] += dv[i][j] * dt; } dg.attributes.position.needsUpdate = true;
    e.surface.rotation.x = f.surface.rotation.x = t * .3; man.position.set(-2.5 + sin(t * .3) * .3, 2.1 + sin(t * .5) * .2, -1.9); man.rotation.set(sin(t * .2) * .4, t * .18, .4 + sin(t * .27) * .3); },
    hit() { v = min(v + 5.6, 6.6); }, back: 2.2, up: 1.4, yaw: -.5, tilt: .16 });
}
