// What three windows look out on, built as real 3D scenes instead of flat pictures:
// a family at a garden table, a house with a car, and children playing in a meadow.
// Each scene is drawn only through its own window, and keeps its own daylight.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

const VERT = `
attribute vec3 tint;
attribute vec3 aged;
varying vec3 vTint, vAged, vWorld, vNormal;
varying vec2 vUv;
void main(){
  vec4 w = modelMatrix*vec4(position,1.);
  vWorld = w.xyz; vNormal = mat3(modelMatrix)*normal;
  vTint = tint; vAged = aged; vUv = uv;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
// The window is a portal: a point is kept only if the line from the eye to it passes
// through the opening. Depth is written as if the scene lay just behind the wall, so the
// rooms that really stand out there can't cut into it.
const FRAG = `
uniform mat4 projectionMatrix;
uniform vec3 pO, pU, pV, pN, sun, sunCol, skyCol, groundCol, hazeCol;
uniform vec2 pH;
uniform float pD, age, change, fade, unlit, lamp, blob, mapped, haze;
uniform sampler2D map;
varying vec3 vTint, vAged, vWorld, vNormal;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 d = vWorld-cameraPosition;
  float along = dot(d,pN);
  float t = dot(pO-cameraPosition,pN)/along;
  if (along <= 0. || t <= 0. || t >= 1.) discard;
  vec3 h = cameraPosition+d*t-pO;
  if (abs(dot(h,pU)) > pH.x || abs(dot(h,pV)) > pH.y) discard;
  if (fade > 0. && hash(floor(gl_FragCoord.xy)) < fade) discard;
  float len = length(d);
  float t2 = min(1., t+pD/along);
  vec4 q = projectionMatrix*viewMatrix*vec4(cameraPosition+d*(t2+.3*(1.-t2)/len),1.);
  gl_FragDepth = q.z/q.w*.5+.5;
  if (blob > 0.) {
    float r = length(vUv-.5)*2.;
    gl_FragColor = vec4(vec3(.02,.025,.03), blob*(1.-.45*age)*(1.-smoothstep(.15,1.,r)));
    return;
  }
  vec3 base = mix(vTint,vAged,change);
  if (mapped > .5) base *= texture2D(map,vUv).rgb;
  vec3 c = base;
  if (unlit < .5) {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    c = base*(sunCol*max(dot(n,sun),0.) + mix(groundCol,skyCol,.5+.5*n.y));
  }
  c = mix(c,hazeCol,haze*(1.-exp(-len*(1.-t)*.016)));
  float value = dot(c,vec3(.2126,.7152,.0722));
  vec3 evening = mix(c,vec3(value),.39)*vec3(.6,.72,.88);
  c = mix(c*vec3(1.08,1.03,.95),evening,age);
  c = mix(c,base*(1.+1.6*age),lamp);
  gl_FragColor = vec4(c,1.);
}`;

// A small kit for building one merged, coloured mesh out of simple shapes.
const SPHERE = new THREE.SphereGeometry(1, 16, 12), BOX = new THREE.BoxGeometry(1, 1, 1);
const BLOB = new THREE.IcosahedronGeometry(1, 1), QUAD = new THREE.PlaneGeometry(1, 1), DOT = new THREE.SphereGeometry(1, 7, 5);
function kit() {
  const parts = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  function put(geo, color, matrix, agedColor) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3);
    c1.set(color); c2.set(agedColor == null ? color : agedColor);
    for (let i = 0; i < n; i++) { a[i * 3] = c1.r; a[i * 3 + 1] = c1.g; a[i * 3 + 2] = c1.b; b[i * 3] = c2.r; b[i * 3 + 1] = c2.g; b[i * 3 + 2] = c2.b; }
    g.setAttribute('tint', new THREE.BufferAttribute(a, 3));
    g.setAttribute('aged', new THREE.BufferAttribute(b, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    Object.keys(g.attributes).forEach(function (k) { if (!/^(position|normal|uv|tint|aged)$/.test(k)) g.deleteAttribute(k); });
    parts.push(g);
    return g;
  }
  function at(pos, scale, rot) {
    if (typeof scale === 'number') scale = [scale, scale, scale];
    q.setFromEuler(e.set.apply(e, rot || [0, 0, 0]));
    return m.compose(V.apply(null, pos), q, V.apply(null, scale || [1, 1, 1]));
  }
  const api = {
    put: put,
    take: function (geo, matrix) { const g = geo.clone(); g.applyMatrix4(matrix); parts.push(g); return g; },
    dot: function (color, pos, scale, agedColor) { return put(DOT, color, at(pos, scale), agedColor); },
    ball: function (color, pos, scale, rot, agedColor) { return put(SPHERE, color, at(pos, scale, rot), agedColor); },
    blob: function (color, pos, scale, rot, agedColor) { return put(BLOB, color, at(pos, scale, rot), agedColor); },
    box: function (color, pos, size, rot, agedColor) { return put(BOX, color, at(pos, size, rot), agedColor); },
    // a round bar from a to b, r0 thick at a and r1 at b
    bar: function (color, a, b, r0, r1, agedColor, sides) {
      const A = V.apply(null, a), B = V.apply(null, b), d = B.clone().sub(A), len = d.length();
      const g = new THREE.CylinderGeometry(r1 == null ? r0 : r1, r0, len, sides || 10);
      q.setFromUnitVectors(UP, d.normalize());
      return put(g, color, m.compose(A.add(B).multiplyScalar(.5), q, V(1, 1, 1)), agedColor);
    },
    lathe: function (color, profile, pos, agedColor, n) {
      return put(new THREE.LatheGeometry(profile.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), n || 16), color, at(pos), agedColor);
    },
    geo: function (color, g, pos, scale, rot, agedColor) { return put(g, color, at(pos, scale, rot), agedColor); },
    build: function (material, parent) {
      const mesh = new THREE.Mesh(mergeGeometries(parts, false), material || undefined);
      parts.forEach(function (g) { g.dispose(); });
      mesh.frustumCulled = false;
      if (parent) parent.add(mesh);
      return mesh;
    }
  };
  return api;
}

export function windowViews({ outside, scene, joyWin, hallWin, joy, garden, meadow, low, seeded, hallSun }) {
  const rnd = seeded(4127);
  const R = function (a, b) { return a + (b - a) * rnd(); };
  const pick = function (list) { return list[Math.floor(rnd() * list.length) % list.length]; };

  // One set of shared values per scene: the window it is seen through, its light and its age.
  function setting(group, centre, half, depth, light) {
    group.updateMatrixWorld(true);
    const qw = group.getWorldQuaternion(new THREE.Quaternion());
    const shared = {
      pO: { value: group.localToWorld(V.apply(null, centre)) },
      pU: { value: V(0, 0, 1).applyQuaternion(qw) }, pV: { value: V(0, 1, 0) }, pN: { value: V(1, 0, 0).applyQuaternion(qw) },
      pH: { value: new THREE.Vector2(half[0], half[1]) }, pD: { value: depth },
      sun: { value: V.apply(null, light.sun).normalize().applyQuaternion(qw) },
      sunCol: { value: new THREE.Color().setRGB.apply(new THREE.Color(), light.sunCol) },
      skyCol: { value: new THREE.Color().setRGB.apply(new THREE.Color(), light.sky) },
      groundCol: { value: new THREE.Color().setRGB.apply(new THREE.Color(), light.ground) },
      hazeCol: { value: new THREE.Color().setRGB.apply(new THREE.Color(), light.haze) },
      age: { value: 0 }, change: { value: 0 }
    };
    function material(opts) {
      opts = opts || {};
      const uniforms = Object.assign({}, shared, {
        fade: { value: 0 }, unlit: { value: opts.unlit ? 1 : 0 }, lamp: { value: opts.lamp ? 1 : 0 }, blob: { value: opts.blob || 0 },
        mapped: { value: opts.map ? 1 : 0 }, map: { value: opts.map || null }, haze: { value: opts.haze == null ? 1 : opts.haze }
      });
      return new THREE.ShaderMaterial({
        uniforms: uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
        transparent: !!opts.blob, depthWrite: !opts.blob
      });
    }
    return { shared: shared, material: material, lit: material(), glow: material({ unlit: true, lamp: true, haze: 0 }), shadow: material({ blob: .5 }) };
  }

  // Far hills and sky: a picture on a wide curved wall, far enough that it needn't move.
  function backdrop(group, set, map, o) {
    const n = 40, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const a = -o.arc + 2 * o.arc * i / n, x = Math.cos(a) * o.r, z = Math.sin(a) * o.r;
      [o.y0, o.y1].forEach(function (y) {
        pos.push(x, y, z);
        // "fold" runs the picture forwards and back along the wall, so a narrow one can go all the way round
        const f = o.fold ? Math.abs(((i / o.fold) % 2 + 2) % 2 - 1) : i / n;
        uv.push(o.u0 + (o.u1 - o.u0) * (o.fold ? 1 - f : f), o.v0 + (y - o.base) / o.h * (o.v1 - o.v0));
      });
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const k = kit();
    k.put(g, o.tint || 0xffffff);
    return k.build(set.material({ unlit: true, map: map, haze: 0 }), group);
  }

  // Ground: a fine grid near the window and a plain apron beyond, mottled a little.
  function ground(k, y, size, colors, far) {
    const cells = 64, c = new THREE.Color(), c2 = new THREE.Color();
    const g = new THREE.PlaneGeometry(size, size, cells, cells).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    g.translate(size / 2 - .2, y, 0);
    const gg = k.put(g, colors[0]);
    const tint = gg.attributes.tint, aged = gg.attributes.aged;
    for (let i = 0; i < tint.count; i += 3) {                // one shade per small triangle pair reads as trodden ground
      const j = Math.floor(i / 6);
      const s = Math.sin(j * 12.9898) * 43758.5453, f = s - Math.floor(s);
      c.set(colors[0]).lerp(c2.set(colors[1]), f * f);
      for (let v = 0; v < 3; v++) { tint.setXYZ(i + v, c.r, c.g, c.b); aged.setXYZ(i + v, c.r, c.g, c.b); }
    }
    const apron = new THREE.RingGeometry(size * .45, far, 48, 1, -Math.PI / 2, Math.PI);
    apron.rotateX(-Math.PI / 2);
    apron.translate(0, y - .02, 0);
    k.put(apron, colors[2] || colors[0]);
  }
  function shadowOn(sh, x, z, sx, sz, y) {
    sh.geo(0, QUAD, [x, y + .012, z], [sx, sz, 1], [-Math.PI / 2, 0, 0]);
  }
  // Foliage: a few dark masses with many small loose leaves over them, each leaf catching
  // the light its own way. "leaf" is the leaf size; "per" how many leaves to a mass.
  function foliage(k, centre, spread, n, colors, size, agedColors, leaf, per) {
    leaf = leaf || .13; per = per || (low ? 26 : 44);
    const pos = [], nor = [], tint = [], aged = [], c = new THREE.Color(), c2 = new THREE.Color();
    const u = V(), v = V(), w = V(), o = V();
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()), s = R(size[0], size[1]);
      const ci = Math.floor(rnd() * colors.length) % colors.length;
      const p = [centre[0] + Math.cos(a) * r * spread[0], centre[1] + R(-1, 1) * spread[1], centre[2] + Math.sin(a) * r * spread[2]];
      c.set(colors[ci]).multiplyScalar(.45);
      c2.set(agedColors ? agedColors[ci % agedColors.length] : colors[ci]).multiplyScalar(.45);
      k.blob(c.getHex(), p, [s * .72, s * .55, s * .72], [rnd(), rnd() * 6, rnd()], c2.getHex());
      for (let j = 0; j < per; j++) {
        w.set(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
        o.set(p[0] + w.x * s * R(.7, 1.05), p[1] + w.y * s * R(.55, .85), p[2] + w.z * s * R(.7, 1.05));
        u.set(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
        v.crossVectors(u, w.set(R(-1, 1), R(-.2, 1), R(-1, 1)).normalize()).normalize();
        w.crossVectors(u, v);
        const lw = leaf * R(.7, 1.3), lh = lw * R(.5, .8), cj = Math.floor(rnd() * colors.length) % colors.length, br = R(.8, 1.2);
        c.set(colors[cj]).multiplyScalar(br);
        c2.set(agedColors ? agedColors[cj % agedColors.length] : colors[cj]).multiplyScalar(br);
        corner.forEach(function (q) {
          pos.push(o.x + u.x * q[0] * lw + v.x * q[1] * lh, o.y + u.y * q[0] * lw + v.y * q[1] * lh, o.z + u.z * q[0] * lw + v.z * q[1] * lh);
          nor.push(w.x, w.y, w.z); tint.push(c.r, c.g, c.b); aged.push(c2.r, c2.g, c2.b);
        });
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
    g.setAttribute('aged', new THREE.Float32BufferAttribute(aged, 3));
    k.take(g, new THREE.Matrix4());
  }
  // Blades of grass standing in the ground, as thin upright slips.
  function blades(k, n, place, colors, h) {
    const pos = [], nor = [], tint = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const p = place(), a = rnd() * 3.14, hh = R(h[0], h[1]), wd = hh * .1, dx = Math.cos(a) * wd, dz = Math.sin(a) * wd, lx = R(-.3, .3) * hh, lz = R(-.3, .3) * hh;
      c.set(pick(colors)).multiplyScalar(R(.85, 1.15));
      pos.push(p[0] - dx, p[1], p[2] - dz, p[0] + dx, p[1], p[2] + dz, p[0] + lx, p[1] + hh, p[2] + lz);
      for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); tint.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
    g.setAttribute('aged', new THREE.Float32BufferAttribute(tint.slice(), 3));
    k.take(g, new THREE.Matrix4());
  }

  // ----- People -----
  const SKIN = [0xc08a62, 0xb67c56, 0xc89670];
  // Someone seated, facing +z, with the forearms resting on a table in front.
  function sitter(o) {
    const k = kit(), sh = .47, lean = o.lean || .12;
    k.ball(o.trouser, [0, sh + .06, 0], [.19, .11, .17]);
    [-1, 1].forEach(function (s) {
      k.bar(o.trouser, [s * .1, sh + .06, .02], [s * .13, sh + .05, .42], .085, .07);
      k.bar(o.trouser, [s * .13, sh + .05, .42], [s * .13, .08, .45], .066, .05);
      k.ball(0x2a2320, [s * .13, .045, .5], [.055, .045, .12]);
      const sx = s * .215, e = [s * (.27 + (o.open || 0)), sh + .3, .2 + lean * .4], hd = o.hands ? o.hands[s < 0 ? 0 : 1] : [s * .12, sh + .34, .47];
      k.ball(o.coat, [sx, sh + .55, .05 + lean * .5], [.075, .075, .075]);
      k.bar(o.coat, [sx, sh + .55, .05 + lean * .5], e, .068, .058);
      k.bar(o.coat, e, hd, .056, .042);
      k.ball(o.skin, hd, [.04, .034, .05]);
    });
    k.ball(o.coat, [0, sh + .33, .02 + lean * .25], [.2, .3, .145], [lean, 0, 0]);
    k.ball(o.coat, [0, sh + .55, .04 + lean * .5], [.235, .09, .13]);
    if (o.scarf) k.geo(o.scarf, new THREE.TorusGeometry(.1, .045, 8, 16), [0, sh + .62, .06 + lean * .55], [1, 1, 1.25], [Math.PI / 2 - .3, 0, 0]);
    const hy = sh + .82, hz = .07 + lean * .7;
    k.bar(o.skin, [0, sh + .58, hz - .02], [0, hy - .06, hz], .048, .044);
    k.ball(o.skin, [0, hy, hz + .012], [.097, .118, .106]);
    k.ball(o.hair, [0, hy + .028, hz - .02], [.107, .112, .113]);
    if (o.long) { k.ball(o.hair, [0, hy - .07, hz - .085], [.085, .13, .06]); k.ball(o.hair, [0, hy + .03, hz - .115], [.05, .05, .05]); }
    return k;
  }
  // A child in pieces, so the arms and legs can swing. Faces +z; about 1.2 m tall at scale 1.
  function child(group, set, o) {
    const root = new THREE.Group();
    const body = kit();
    body.ball(o.top, [0, .77, 0], [.135, .2, .1]);
    body.ball(o.top, [0, .9, 0], [.16, .07, .09]);
    if (o.skirt) body.geo(o.skirt, new THREE.CylinderGeometry(.11, .21, .3, 12), [0, .52, 0]);
    else body.ball(o.bottom, [0, .6, 0], [.13, .09, .1]);
    body.bar(o.skin, [0, .93, 0], [0, 1, .005], .036, .034);
    body.ball(o.skin, [0, 1.09, .012], [.092, .105, .098]);
    body.ball(o.hair, [0, 1.115, -.014], [.1, .1, .103]);
    if (o.tail) { body.ball(o.hair, [0, 1.06, -.12], [.035, .075, .035], [.5, 0, 0]); }
    const torso = body.build(set.lit, root);
    const limbs = [];
    [-1, 1].forEach(function (s) {
      const ak = kit();
      ak.bar(o.top, [0, 0, 0], [0, -.17, 0], .042, .036);
      ak.bar(o.skin, [0, -.17, 0], [0, -.33, .03], .033, .028);
      ak.ball(o.skin, [0, -.36, .035], [.03, .034, .03]);
      const arm = ak.build(set.lit, root); arm.position.set(s * .165, .9, 0);
      const tk = kit();
      tk.bar(o.bottom, [0, 0, 0], [0, -.27, 0], .06, .048);
      const thigh = tk.build(set.lit, root); thigh.position.set(s * .07, .58, 0);
      const sk = kit();
      sk.bar(o.skirt ? o.skin : o.bottom, [0, 0, 0], [0, -.26, 0], .046, .036);
      sk.ball(0x3a2c26, [0, -.285, .035], [.04, .032, .075]);
      const shin = sk.build(set.lit, thigh); shin.position.set(0, -.27, 0);
      limbs.push({ s: s, arm: arm, thigh: thigh, shin: shin });
    });
    const shade = kit(); shade.geo(0, QUAD, [0, .012, 0], [.75, .75, 1], [-Math.PI / 2, 0, 0]);
    const blot = shade.build(set.shadow, group); blot.renderOrder = 2;
    root.scale.setScalar(o.size || 1);
    group.add(root);
    return { root: root, torso: torso, limbs: limbs, blot: blot, size: o.size || 1 };
  }
  function run(c, x, z, heading, phase, y) {
    c.root.position.set(x, y + Math.abs(Math.sin(phase)) * .06 * c.size, z);
    c.root.rotation.set(.16, heading, 0, 'YXZ');
    c.limbs.forEach(function (l) {
      const p = phase + (l.s > 0 ? Math.PI : 0);
      l.thigh.rotation.x = -Math.sin(p) * .85 - .1;
      l.shin.rotation.x = .25 + .95 * Math.max(0, Math.sin(p - 1.9));
      l.arm.rotation.x = Math.sin(p) * .9;
      l.arm.rotation.z = l.s * .12;
    });
    c.blot.position.set(x, y, z);
  }

  // =========================================================================
  // 1. The garden table: family and friends at tea, late in the day.
  // =========================================================================
  const WARM = { sun: [.3, .6, -.74], sunCol: [1.36, 1.1, .74], sky: [.6, .59, .62], ground: [.42, .33, .24], haze: [.86, .64, .44] };
  function hallGroup(z) {
    const g = new THREE.Group();
    g.position.set(hallWin.x, 0, z);
    g.rotation.y = Math.PI;                               // local +x runs out from the wall, +z to the right
    outside.add(g);
    return g;
  }
  const hallCentre = [0, (hallWin.y0 + hallWin.y1) / 2, 0], hallHalf = [hallWin.w / 2 + .06, (hallWin.y1 - hallWin.y0) / 2 + .06];
  const GY = -.22;                                        // the hall stands a step above its garden

  const family = (function () {
    const group = hallGroup(hallWin.z[0]), set = setting(group, hallCentre, hallHalf, .03, WARM);
    if (garden) backdrop(group, set, garden, { r: 46, arc: 1.35, y0: -6, y1: 60, base: -14.7, h: 36, u0: 0, u1: 1, v0: 0, v1: 1, tint: 0xfff2e2 });
    const k = kit(), sh = kit(), lamps = kit();
    ground(k, GY, 16, [0x6c783a, 0x78803e, 0x727b3a], 47);
    blades(k, low ? 2500 : 6000, function () { const x = .3 + Math.pow(rnd(), 1.5) * 9; return [x, GY, R(-1, 1) * (1.5 + x * .8)]; }, [0x7a8a3e, 0x8c9a44, 0x66783a, 0xa3a64e], [.07, .2]);
    // the table, worn grey-brown, with benches behind and a chair at each end
    const wood = 0x7b6650, woodDark = 0x5d4a39, T = [3.7, 0.1], top = GY + .76;
    k.box(wood, [T[0], top - .035, T[1]], [.98, .07, 2.0]);
    for (let i = 0; i < 4; i++) k.box(woodDark, [T[0] - .37 + i * .245, top + .001, T[1]], [.012, .004, 2.0]);
    k.box(woodDark, [T[0], top - .14, T[1]], [.84, .12, 1.84]);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { k.box(woodDark, [T[0] + p[0] * .4, GY + .33, T[1] + p[1] * .9], [.1, .66, .1]); });
    shadowOn(sh, T[0] + .5, T[1] - .2, 2.6, 3.3, GY);
    function chair(x, z, ry) {
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, GY, z), c = kit();
      c.box(wood, [0, .45, 0], [.46, .05, .44]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { c.box(woodDark, [p[0] * .2, p[1] < 0 ? .52 : .225, p[1] * .19], [.045, p[1] < 0 ? 1.04 : .45, .045]); });
      [.62, .78, .94].forEach(function (y) { c.box(wood, [0, y, -.19], [.4, .07, .025]); });
      const g = c.build().geometry; k.take(g, m); g.dispose();
      shadowOn(sh, x + .25, z, 1.1, 1.0, GY);
    }
    // seats: [x, z, facing], facing is the turn about y that points the sitter at the table
    const seats = [[T[0] - .12, T[1] - 1.5, 0], [T[0] + .92, T[1] - .7, -Math.PI / 2], [T[0] + .95, T[1] + .05, -Math.PI / 2], [T[0] + .92, T[1] + .82, -Math.PI / 2], [T[0] - .12, T[1] + 1.52, Math.PI]];
    seats.forEach(function (s) { chair(s[0], s[1], s[2]); });
    // on the table: a brass teapot, bowls, a plate of dumplings and a few flowers in a vase
    const brass = 0xc9963c, china = 0xe9e4d8, blue = 0x3d5f9a;
    k.lathe(brass, [[0, 0], [.07, 0], [.11, .05], [.125, .12], [.1, .2], [.05, .235], [.055, .25], [.02, .29], [0, .3]], [T[0] - .05, top, T[1] - .28]);
    k.bar(brass, [T[0] - .05, top + .1, T[1] - .19], [T[0] - .03, top + .21, T[1] - .05], .022, .012);
    k.geo(brass, new THREE.TorusGeometry(.07, .012, 6, 14, Math.PI), [T[0] - .06, top + .13, T[1] - .39], 1, [0, Math.PI / 2, -Math.PI / 2]);
    [[-.2, -.72], [.22, .55], [-.24, .72], [.2, -.62], [.26, .05]].forEach(function (p) {
      k.lathe(china, [[0, 0], [.035, 0], [.045, .012], [.075, .07], [.078, .085], [.066, .075], [.036, .02], [0, .018]], [T[0] + p[0], top, T[1] + p[1]], null, 12);
      k.geo(blue, new THREE.TorusGeometry(.072, .006, 4, 14), [T[0] + p[0], top + .068, T[1] + p[1]], 1, [Math.PI / 2, 0, 0]);
    });
    k.lathe(china, [[0, 0], [.1, 0], [.2, .022], [.205, .032], [.1, .014], [0, .012]], [T[0] - .1, top, T[1] + .12]);
    for (let i = 0; i < 9; i++) k.ball(0xeee0c4, [T[0] - .1 + Math.cos(i * 2.4) * .075 * (i % 3 ? 1 : .2), top + .045 + (i % 3 ? 0 : .04), T[1] + .12 + Math.sin(i * 2.4) * .075 * (i % 3 ? 1 : .2)], [.045, .034, .04], [0, i, 0]);
    k.lathe(0x7fa094, [[0, 0], [.04, 0], [.062, .06], [.05, .12], [.028, .15], [.036, .17], [0, .17]], [T[0] + .08, top, T[1] + .5], null, 12);
    for (let i = 0; i < 7; i++) {
      const a = i * .9, tip = [T[0] + .08 + Math.cos(a) * .09, top + .3 + (i % 3) * .05, T[1] + .5 + Math.sin(a) * .09];
      k.bar(0x4e7a3a, [T[0] + .08, top + .16, T[1] + .5], tip, .005, .004, null, 5);
      k.ball([0xe77fae, 0xf2a6c6, 0xf4f0e8][i % 3], tip, [.04, .014, .04], [.5 * Math.cos(a), 0, .5 * Math.sin(a)]);
      k.ball(0xe7c14a, [tip[0], tip[1] + .008, tip[2]], .012);
    }
    // the old tree on the left, its branch reaching over the table, and bulbs strung from it
    const bark = 0x4a3a2c, leaves = [0x53702c, 0x6b8a34, 0x86a03c, 0xa7ad45, 0x45602a];
    k.bar(bark, [2.9, GY, -2.7], [3.1, 1.6, -2.5], .2, .15);
    k.bar(bark, [3.1, 1.6, -2.5], [3.5, 3.1, -2.0], .15, .11);
    k.bar(bark, [3.5, 3.1, -2.0], [4.6, 4.0, -.4], .1, .05);
    k.bar(bark, [3.3, 2.4, -2.3], [2.6, 3.9, -3.4], .09, .04);
    k.bar(bark, [3.5, 3.1, -2.0], [3.2, 4.4, -1.2], .07, .03);
    shadowOn(sh, 3.4, -2.6, 1.6, 1.6, GY);
    foliage(k, [3.6, 4.5, -1.6], [2.6, .8, 2.6], low ? 36 : 60, leaves, [.42, .8], null, .12);
    foliage(k, [4.6, 4.2, .4], [1.6, .4, 1.5], low ? 12 : 20, leaves, [.3, .55], null, .11);
    const wire = [], post = [7.4, 3.3, 3.4], from = [3.6, 3.75, -1.3];
    k.bar(woodDark, [post[0], GY, post[2]], [post[0], post[1] + .1, post[2]], .05, .04);
    for (let i = 0; i <= 14; i++) { const u = i / 14, sag = Math.sin(u * Math.PI) * .75; wire.push([from[0] + (post[0] - from[0]) * u, from[1] + (post[1] - from[1]) * u - sag, from[2] + (post[2] - from[2]) * u]); }
    for (let i = 0; i < 14; i++) k.bar(0x2a2622, wire[i], wire[i + 1], .009, .009, null, 4);
    for (let i = 1; i < 14; i += 2) { lamps.ball(0xffd9a0, [wire[i][0], wire[i][1] - .07, wire[i][2]], [.05, .065, .05]); k.bar(0x2a2622, wire[i], [wire[i][0], wire[i][1] - .03, wire[i][2]], .012, .012, null, 5); }
    // the garden behind: a low stone wall, flowers above it, and the corner of a stone house
    for (let i = 0; i < 26; i++) {
      const z = -8 + i * .62;
      k.box([0x8c877c, 0x7c776d, 0x97917f][i % 3], [8.9 + (i % 2) * .05, GY + .28 + (i % 3) * .03, z], [.42, .56 + (i % 3) * .06, .6], [0, R(-.06, .06), 0]);
    }
    shadowOn(sh, 9.0, 0, 1.4, 17, GY);
    foliage(k, [10.1, GY + .95, 0], [1.0, .45, 8], low ? 44 : 80, [0x566f2e, 0x688434, 0x47622a, 0x7d8f38], [.4, .75], null, .12);
    for (let i = 0; i < (low ? 60 : 110); i++) k.dot(pick([0xe77fae, 0xf2a6c6, 0xf6efe2, 0xe9c452, 0xd25a7a]), [R(9.3, 10.4), GY + R(.9, 1.9), R(-8, 8)], R(.05, .09), 0xb9a487);
    const stone = 0xa39d8e;
    k.box(stone, [11.5, GY + 1.9, 7.6], [4.4, 3.8, 5]);
    k.box(0x4f2b22, [11.5, GY + 3.95, 7.6], [4.7, .34, 5.3]);
    k.box(0x3b2a20, [9.28, GY + 1.9, 6.6], [.06, 1.3, 1.2]);
    lamps.box(0xf2b86a, [9.26, GY + 1.9, 6.6], [.04, 1.05, .95]);
    [-1, 0, 1].forEach(function (i) { k.box(0x5a3324, [9.24, GY + 1.9, 6.6 + i * .32], [.05, 1.1, .035]); });
    k.build(set.lit, group);
    sh.build(set.shadow, group).renderOrder = 2;
    lamps.build(set.glow, group);
    // the five at the table, each their own mesh so they can stir, and thin away with the years
    const who = [
      { coat: 0x27324a, trouser: 0x2c2f38, hair: 0x15110f, lean: .2 },
      { coat: 0x8a3a30, trouser: 0x5a2a26, hair: 0x1a1412, long: true, scarf: 0xb9825a, lean: .16, hands: [[-.05, .98, .22], [.12, .81, .47]] },
      { coat: 0x48553a, trouser: 0x33352e, hair: 0x15110f, lean: .1 },
      { coat: 0xc08a2e, trouser: 0x6b4a22, hair: 0x15110f, long: true, lean: .14, hands: [[-.2, .86, .5], [.22, .92, .42]], open: .05 },
      { coat: 0x24324e, trouser: 0x262a33, hair: 0x1b1614, lean: .2 }
    ];
    const people = who.map(function (o, i) {
      o.skin = SKIN[i % 3];
      const m = sitter(o).build(set.material(), group);
      m.position.set(seats[i][0], GY, seats[i][1]);
      m.userData.turn = seats[i][2];
      return m;
    });
    return { group: group, set: set, people: people };
  })();

  // =========================================================================
  // 2. The house and the car, on a cobbled yard among autumn poplars.
  // =========================================================================
  const home = (function () {
    const group = hallGroup(hallWin.z[1]), set = setting(group, hallCentre, hallHalf, .03, WARM);
    if (garden) backdrop(group, set, garden, { r: 46, arc: 1.35, y0: -6, y1: 60, base: -14.7, h: 36, u0: 1, u1: 0, v0: 0, v1: 1, tint: 0xf4f0ea });
    const k = kit(), sh = kit(), lamps = kit();
    ground(k, GY, 18, [0x8c8474, 0x9a917f, 0x8a8272], 47);
    // --- the house: whitewashed stone, dark window surrounds, a maroon band under the eaves
    const HX = 13.4, HZ = -.4, W = 9.6, D = 7, H = 6.3, front = HX - D / 2;
    const white = 0xe6dfd0, whiteAged = 0xb7b0a2, maroon = 0x5c211d, timber = 0x4a2e20, gold = 0xc9973e;
    k.box(white, [HX, GY + H / 2, HZ], [D, H, W], null, whiteAged);
    k.box(0x8d887c, [HX, GY + .3, HZ], [D + .16, .6, W + .16]);
    k.box(maroon, [HX, GY + H - .38, HZ], [D + .06, .76, W + .06]);
    for (let i = 0; i < 24; i++) k.box(0xe9e2d4, [front - .04, GY + H - .38, HZ - W / 2 + .3 + i * .392], [.03, .12, .12]);
    k.box(timber, [HX, GY + H + .07, HZ], [D + .7, .14, W + .7]);
    for (let i = 0; i < 30; i++) k.box(0x6a3a26, [front - .28, GY + H - .03, HZ - W / 2 - .2 + i * .345], [.2, .09, .09]);
    k.box(0xd8d0c0, [HX, GY + H + .22, HZ], [D + .3, .16, W + .3]);
    k.lathe(gold, [[0, 0], [.26, 0], [.3, .1], [.22, .28], [.3, .42], [.14, .62], [.05, .9], [0, 1.0]], [HX - 1.6, GY + H + .3, HZ + 2.6], null, 12);
    // the eave between the floors, on brackets
    k.box(timber, [front - .42, GY + 3.02, HZ - .9], [1.0, .12, 5.2]);
    k.box(maroon, [front - .42, GY + 3.14, HZ - .9], [1.06, .1, 5.3]);
    for (let i = 0; i < 16; i++) k.box(0x6a3a26, [front - .82, GY + 2.92, HZ - 3.4 + i * .333], [.18, .08, .08]);
    function windowAt(z, y, w, h, bright) {
      k.box(0x1a1614, [front - .03, y, z], [.08, h + .5, w + .46]);
      k.box(0x7a2a20, [front - .06, y, z], [.08, h + .12, w + .12]);
      (bright ? lamps : k).box(bright ? 0xe9a95a : 0x2b3138, [front - .09, y, z], [.04, h, w], null, bright ? null : 0x23262a);
      for (let i = 1; i < 3; i++) k.box(0x5a2a1e, [front - .11, y, z - w / 2 + i * w / 3], [.04, h, .05]);
      k.box(0x5a2a1e, [front - .11, y + h * .12, z], [.04, .05, w]);
      k.box(gold, [front - .1, y + h / 2 + .13, z], [.1, .09, w + .3]);
      for (let i = 0; i < 8; i++) k.box(0x3f5f8c, [front - .14, y + h / 2 + .22, z - w / 2 - .1 + i * (w + .2) / 7], [.08, .07, .07]);
    }
    windowAt(HZ - 2.6, GY + 4.35, 1.5, 1.3, false);
    windowAt(HZ - .5, GY + 4.35, 1.7, 1.3, true);
    windowAt(HZ + 2.6, GY + 4.35, 1.4, 1.25, false);
    windowAt(HZ - 2.9, GY + 1.75, 1.4, 1.25, true);
    windowAt(HZ + 2.4, GY + 1.75, 1.4, 1.2, false);
    // the door, its awning and the steps
    k.box(0x1a1614, [front - .03, GY + 1.55, HZ - .5], [.08, 2.5, 1.7]);
    k.box(0x5a3020, [front - .07, GY + 1.45, HZ - .5], [.06, 2.2, 1.2]);
    k.box(gold, [front - .11, GY + 1.5, HZ - .12], [.04, .16, .05]);
    k.box(0xe6dccb, [front - .5, GY + 2.72, HZ - .5], [.9, .05, 2.0], [0, 0, -.12]);
    for (let i = 0; i < 10; i++) k.box([0xc24a3a, 0xe6dccb, 0x3d5f9a, 0xe0b84a][i % 4], [front - .93, GY + 2.62, HZ - 1.4 + i * .2], [.03, .2, .2]);
    [0, 1, 2].forEach(function (i) { k.box(0x9a9488, [front - .35 - i * .32, GY + .45 - i * .15, HZ - .5], [.36, .16, 2.4 + i * .3]); });
    shadowOn(sh, front - .8, HZ, 2.6, W + 1.5, GY);
    // flowers at the upper window and by the steps; creeper up the right-hand wall, red and gold
    k.box(0x6a4a34, [front - .2, GY + 3.6, HZ - .5], [.3, .2, 1.6]);
    for (let i = 0; i < 26; i++) k.dot(pick([0xd94f6c, 0xe77fae, 0xf1c9d6, 0x5f8a3a, 0x6f9a40]), [front - R(.1, .36), GY + R(3.72, 3.95), HZ - .5 + R(-.8, .8)], R(.07, .12), 0x8a7a5c);
    for (let i = 0; i < 7; i++) {
      const z = HZ + 1.2 + i * .55, top = i > 4 ? 5.3 : R(2.2, 4.2);
      foliage(k, [front - .1, GY + .4 + top / 2, z], [.06, top / 2, .3], Math.round(top * 3), [0xa63a26, 0xc9792c, 0xd9a637, 0x6d7d32, 0x8a3324], [.22, .36], [0x6d5a40, 0x5d5238, 0x7a5a3a], .1, low ? 16 : 26);
    }
    [[-1.9, 0xd94f6c], [.9, 0xe9a23a]].forEach(function (p) {
      k.lathe(0xa0623c, [[0, 0], [.14, 0], [.2, .26], [.17, .3], [0, .3]], [front - .7, GY + .58, HZ + p[0]], null, 10);
      foliage(k, [front - .7, GY + 1.02, HZ + p[0]], [.16, .1, .16], 4, [p[1], 0x5f8a3a, 0x6f9a40], [.16, .24], [0x8a7a5c], .07, 22);
    });
    // a stone planter of hydrangeas near the window, on the left
    for (let i = 0; i < 9; i++) k.box([0x8c877c, 0x7c776d][i % 2], [3.2 + (i % 3) * .5, GY + .2, -3.4 - Math.floor(i / 3) * .5], [.48, .4, .48], [0, R(-.1, .1), 0]);
    foliage(k, [3.7, GY + .85, -3.9], [.7, .28, .7], 14, [0x4e7434, 0x5f8a3a, 0xd9709c, 0xe58fb4, 0xc85a8c], [.26, .4], [0x6a6a44, 0x8a7a5c], .09, 30);
    shadowOn(sh, 3.9, -3.9, 2.4, 2.4, GY);
    // poplars either side, gone to gold
    [[9.5, -8.2, 9.5], [13, -9.6, 11], [7.6, 6.6, 8.6], [10.5, 8.2, 11.5], [15, 7.6, 12]].forEach(function (p) {
      k.bar(0x6b5a48, [p[0], GY, p[1]], [p[0], GY + p[2] * .5, p[1]], .16, .08);
      for (let i = 0; i < 6; i++) {
        const u = (i + .5) / 6, w = (.3 + 1.0 * Math.sin(Math.min(1, u * 1.2) * Math.PI)) * p[2] / 10;
        foliage(k, [p[0], GY + p[2] * (.24 + .76 * u), p[1]], [w * .5, p[2] * .07, w * .5], 3, [0xe0a92e, 0xd89a26, 0xeec044, 0xc98524, 0xb5a03a], [w * .9, w * 1.2], [0x8a6a3a, 0x7a6240, 0x6a5a44], .2, low ? 30 : 50);
      }
      shadowOn(sh, p[0] + .6, p[1], 3.4, 3.4, GY);
    });
    // fallen leaves across the cobbles
    for (let i = 0; i < (low ? 70 : 130); i++) k.geo(pick([0xd89a26, 0xc9792c, 0xb5652a]), QUAD, [R(1.2, 8.5), GY + .012, R(-6, 6)], [R(.07, .13), R(.07, .13), 1], [-Math.PI / 2, 0, rnd() * 6]);

    // --- the car: a dark red family car, parked three-quarters on to the window
    const car = kit(), paint = 0x4c101b, dust = 0x5a4a40, glass = 0x161b20, trim = 0x1c1d1f, chrome = 0xb9bcc0;
    const side = function (pts) { return new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); })); };
    const body = new THREE.ExtrudeGeometry(side([[2.26, .34], [2.36, .5], [2.37, .76], [2.24, .93], [1.9, 1.0], [1.25, 1.08], [-1.9, 1.1], [-2.3, 1.02], [-2.38, .62], [-2.3, .34]]), { depth: 1.72, bevelEnabled: true, bevelThickness: .1, bevelSize: .07, bevelSegments: 4, curveSegments: 4 });
    body.translate(0, 0, -.86);
    car.put(body, paint, null, dust);
    const cabin = new THREE.ExtrudeGeometry(side([[1.32, 1.06], [.56, 1.66], [-1.5, 1.7], [-2.14, 1.42], [-2.28, 1.08]]), { depth: 1.5, bevelEnabled: true, bevelThickness: .07, bevelSize: .05, bevelSegments: 3 });
    cabin.translate(0, 0, -.75);
    car.put(cabin, glass, null, 0x2a2826);
    car.box(paint, [-.48, 1.745, 0], [2.1, .06, 1.52], null, dust);
    [-1, 1].forEach(function (s) { car.box(chrome, [-.5, 1.8, s * .62], [1.7, .035, .04]); });
    [-1, 1].forEach(function (s) {
      car.bar(paint, [1.32, 1.08, s * .8], [.56, 1.72, s * .76], .045, .045, dust, 6);
      car.bar(paint, [-1.52, 1.74, s * .76], [-2.16, 1.44, s * .78], .05, .05, dust, 6);
      car.bar(paint, [-2.16, 1.44, s * .78], [-2.29, 1.1, s * .8], .05, .05, dust, 6);
      car.box(trim, [-.25, 1.4, s * .825], [.09, .64, .03]);
      car.box(paint, [-1.25, 1.4, s * .825], [.12, .64, .03], null, dust);
      car.box(trim, [.62, 1.08, s * .95], [.16, .1, .12]);
      car.box(chrome, [-.3, 1.1, s * .935], [3.0, .025, .02]);
      [1.5, -1.45].forEach(function (x) {
        car.geo(trim, new THREE.CylinderGeometry(.5, .5, .1, 22), [x, .42, s * .88], 1, [Math.PI / 2, 0, 0]);
        car.geo(0x121212, new THREE.CylinderGeometry(.4, .4, .26, 24), [x, .4, s * .86], 1, [Math.PI / 2, 0, 0]);
        car.geo(chrome, new THREE.CylinderGeometry(.26, .26, .27, 16), [x, .4, s * .865], 1, [Math.PI / 2, 0, 0], 0x7c7870);
        car.geo(trim, new THREE.CylinderGeometry(.07, .07, .28, 8), [x, .4, s * .865], 1, [Math.PI / 2, 0, 0]);
      });
      car.box(0xe8eef2, [2.3, .76, s * .62], [.14, .1, .42], [0, s * -.22, 0], 0x9a9a94);
      car.box(0x9a1d1d, [-2.34, .9, s * .68], [.1, .12, .38], null, 0x5a2a26);
    });
    car.box(trim, [2.36, .56, 0], [.1, .26, 1.2]);
    car.box(chrome, [2.4, .67, 0], [.04, .03, 1.1]);
    car.box(trim, [2.34, .34, 0], [.16, .12, 1.7]);
    car.box(trim, [-2.33, .36, 0], [.16, .14, 1.7]);
    car.box(0xe6e6e0, [-2.4, .62, 0], [.03, .13, .46]);
    for (let i = 0; i < 46; i++) {                          // leaves settle on it as the years pass
      const onRoof = i % 2 === 0, x = onRoof ? R(-1.4, .4) : R(1.3, 1.9);
      car.geo(paint, QUAD, [x, onRoof ? 1.78 : 1.155 - (x - 1.25) * .125, R(-.68, .68)], [R(.07, .12), R(.07, .12), 1], [-Math.PI / 2, 0, rnd() * 6], pick([0xb5652a, 0xc9792c, 0x8a5a2a]));
    }
    const carMesh = car.build(set.lit, group);
    carMesh.position.set(7.4, GY, 1.2);
    carMesh.rotation.y = Math.PI - .95;
    shadowOn(sh, 7.5, 1.2, 4.6, 5.2, GY);
    k.build(set.lit, group);
    sh.build(set.shadow, group).renderOrder = 2;
    lamps.build(set.glow, group);
    return { group: group, set: set };
  })();

  // =========================================================================
  // 3. The meadow: children running in the sun, seen from the window of joyful effort.
  // =========================================================================
  const play = (function () {
    const group = new THREE.Group();
    joyWin.updateMatrixWorld(true);
    joyWin.matrixWorld.decompose(group.position, group.quaternion, group.scale);
    group.userData.noCull = true;
    scene.add(group);
    const set = setting(group, [.11, (joy.y0 + joy.y1) / 2, 0], [joy.w / 2 + .06, (joy.y1 - joy.y0) / 2 + .06], .03,
      { sun: [.25, .8, -.55], sunCol: [1.25, 1.16, .98], sky: [.58, .66, .8], ground: [.3, .36, .2], haze: [.72, .82, .95] });
    if (meadow) backdrop(group, set, meadow, { r: 90, arc: 1.75, y0: -3, y1: 120, base: -2.3, h: 36, u0: .46, u1: 1, v0: .56, v1: 1, fold: 10, tint: 0xfff6ea });
    const Y = -.3, k = kit(), sh = kit();
    ground(k, Y, 30, [0x6f9a3c, 0x7da845, 0x74a03e], 92);
    for (let i = 0; i < (low ? 260 : 520); i++) {            // buttercups and daisies, thicker near the window
      const x = 1 + Math.pow(rnd(), 1.6) * 30, z = R(-1, 1) * (3 + x * .7);
      k.dot(pick([0xf2d23a, 0xf2d23a, 0xf6f2e6, 0xe9b834]), [x, Y + R(.04, .1), z], [.05, .03, .05]);
    }
    blades(k, low ? 5000 : 12000, function () { const x = .4 + Math.pow(rnd(), 1.7) * 22; return [x, Y, R(-1, 1) * (2 + x * .75)]; }, [0x6f9a3c, 0x86b048, 0x5f8c34, 0x9cc054], [.08, .26]);
    // the willow on the left, its hair hanging nearly to the grass
    const WX = 8.5, WZ = -7.5, bark = 0x5a4a38;
    k.bar(bark, [WX, Y, WZ], [WX + .2, Y + 2.2, WZ + .1], .38, .28);
    k.bar(bark, [WX + .2, Y + 2.2, WZ + .1], [WX - .6, Y + 4.6, WZ - .9], .24, .12);
    k.bar(bark, [WX + .2, Y + 2.2, WZ + .1], [WX + 1.2, Y + 4.8, WZ + .9], .22, .1);
    foliage(k, [WX + .2, Y + 5.3, WZ], [3.0, .8, 3.0], low ? 22 : 34, [0x7fa63a, 0x93b545, 0x6d9632, 0xa9c552], [.7, 1.1], null, .2);
    for (let i = 0; i < (low ? 30 : 54); i++) {            // hanging strands, each a thin fall of leaves
      const a = rnd() * 6.283, r = R(1.6, 3.6), len = R(1.6, 3.4);
      foliage(k, [WX + .2 + Math.cos(a) * r, Y + 5.0 - len * .5 - (r - 1.6) * .25, WZ + Math.sin(a) * r], [.05, len * .45, .05], 5, [0x86ad3c, 0x9cbd4a, 0x74a036, 0xb2cc58], [.13, .2], null, .13, low ? 9 : 14);
    }
    shadowOn(sh, WX + 1.5, WZ + 1.2, 10, 9, Y);
    // a low village across the meadow, white walls under dark roofs, and a few trees
    for (let i = 0; i < 9; i++) {
      const z = -30 + i * 8 + R(-2, 2), x = R(44, 60), w = R(4, 8), h = R(3, 5.5);
      k.box(0xcfc8b8, [x, Y + h / 2, z], [R(4, 6), h, w]);
      k.box(0x5c211d, [x - .1, Y + h - .25, z], [R(4.2, 6.2), .5, w + .1]);
      k.box(0x3a2a22, [x, Y + h + .1, z], [6.6, .2, w + .6]);
      for (let j = 0; j < 3; j++) k.box(0x2a2422, [x - 3.05, Y + h * .55, z - w / 3 + j * w / 3], [.1, h * .22, .6]);
      if (i % 2) { k.bar(0x5a4a38, [x - 6, Y, z + 4], [x - 6, Y + 3, z + 4], .25, .15); foliage(k, [x - 6, Y + 5, z + 4], [1.6, 1.6, 1.6], 6, [0x5a8a36, 0x6d9c3e, 0x7fae48], [1.2, 1.8], null, .45, 30); }
    }
    for (let i = 0; i < 14; i++) k.box(0x8c877c, [40, Y + .4, -32 + i * 5], [.6, .8, 4.8]);
    set.lit.uniforms.haze.value = .45;
    k.build(set.lit, group);
    sh.build(set.shadow, group).renderOrder = 2;
    // the children: three chasing round, two running to and fro, and one with a kite
    const looks = [
      { top: 0xb8322c, bottom: 0x2e3a55, hair: 0x18120f, tail: true, size: 1.02 },
      { top: 0xe8dcc0, bottom: 0x7a6238, hair: 0x18120f, size: .94 },
      { top: 0x2f7d7a, bottom: 0x2c3440, hair: 0x1c1512, size: 1.08 },
      { top: 0xd99a2a, skirt: 0x6a2f3a, bottom: 0x6a2f3a, hair: 0x18120f, tail: true, size: .98 },
      { top: 0x9a3a2a, bottom: 0x3a4a5c, hair: 0x1c1512, size: .88 }
    ];
    const kids = looks.slice(0, low ? 4 : 5).map(function (o, i) { o.skin = SKIN[i % 3]; return child(group, set, o); });
    const flyer = child(group, set, { top: 0x3f62a8, bottom: 0x4a3a2e, hair: 0x18120f, skin: SKIN[1], size: 1 });
    flyer.root.position.set(13.5, Y, 4.6); flyer.root.rotation.y = -1.9; flyer.blot.position.set(13.5, Y, 4.6);
    flyer.limbs.forEach(function (l) { l.arm.rotation.set(-2.4 + l.s * .25, 0, l.s * .2); l.thigh.rotation.x = l.s * .12; });
    const kk = kit(), tail = [];
    kk.put(new THREE.BufferGeometry().setFromPoints([V(0, .62, 0), V(.42, 0, 0), V(0, -.75, 0), V(0, .62, 0), V(0, -.75, 0), V(-.42, 0, 0)]), 0xc4302a);
    kk.box(0xe8b83a, [0, -.06, .004], [.84, .03, .01]); kk.box(0xe8b83a, [0, -.06, .004], [.03, 1.36, .01]);
    const kite = kk.build(set.material({ haze: .3 }), group);
    for (let i = 0; i < 7; i++) { const tk = kit(); tk.box(i % 2 ? 0xe8b83a : 0xc4302a, [0, 0, 0], [.1, .22, .01]); tail.push(tk.build(kite.material, group)); }
    const line = (function () { const lk = kit(); lk.bar(0xf4efe2, [0, 0, 0], [0, 1, 0], .012, .012, null, 4); return lk.build(kite.material, group); })();
    const hand = V(13.3, Y + 1.35, 4.35), tip = V(), dir = V();
    return { group: group, set: set, kids: kids, kite: kite, tail: tail, line: line, hand: hand, tip: tip, dir: dir, Y: Y };
  })();

  // ----- movement -----
  function hall(t, a0, c0, a1, c1) {
    family.set.shared.age.value = a0; family.set.shared.change.value = c0;
    home.set.shared.age.value = a1; home.set.shared.change.value = c1;
    family.people.forEach(function (m, i) {
      // talk and laughter: a slow lean and turn, with a quick shake now and then
      const laugh = Math.pow(Math.max(0, Math.sin(t * .5 + i * 1.9)), 6);
      m.rotation.set(.035 * Math.sin(t * .9 + i * 2.1) + laugh * .05 * Math.sin(t * 11 + i), m.userData.turn + .07 * Math.sin(t * .43 + i * 1.3), .03 * Math.sin(t * .7 + i), 'YXZ');
      m.material.uniforms.fade.value = c0;
      m.visible = c0 < .995;
    });
  }
  function meadowPlay(t, on) {
    play.group.visible = on;
    if (!on) return;
    play.kids.forEach(function (c, i) {
      let x, z, vx, vz;
      if (i < 3) {                                         // round and round, a few strides apart
        const a = t * .82 + i * .95 + .5 * Math.sin(t * .31 + i);
        x = 9.2 + Math.cos(a) * 3.4; z = .4 + Math.sin(a) * 4.6; vx = -Math.sin(a) * 3.4; vz = Math.cos(a) * 4.6;
      } else {                                             // to and fro across the grass
        const a = t * (.5 + i * .07) + i * 2.4;
        x = 6.2 + (i - 3) * 8.5 + Math.sin(a * 1.7) * 1.2; z = -1 + Math.sin(a) * (5.5 + i); vx = Math.cos(a * 1.7) * 2; vz = Math.cos(a) * (5.5 + i);
      }
      run(c, x, z, Math.atan2(vx, vz), t * 9.5 + i * 1.7, play.Y);
    });
    const k = play.kite;
    k.position.set(17 + Math.sin(t * .37) * 1.4, play.Y + 8.2 + Math.sin(t * .83) * .7, 1.2 + Math.sin(t * .52) * 1.8);
    k.rotation.set(.35 + .1 * Math.sin(t * 1.3), -1.2, -.25 + .2 * Math.sin(t * .74), 'YXZ');
    k.updateMatrix();
    play.tail.forEach(function (m, i) {
      play.tip.set(.06 * Math.sin(t * 4.2 - i * .9) * (i + 1) * .5, -.95 - i * .3, -.12 * (i + 1) + .05 * Math.sin(t * 3 - i)).applyMatrix4(k.matrix);
      m.position.copy(play.tip); m.rotation.set(k.rotation.x + .3 * Math.sin(t * 4.2 - i * .9), k.rotation.y, k.rotation.z, 'YXZ');
    });
    play.tip.set(0, -.2, 0).applyMatrix4(k.matrix);
    play.dir.copy(play.tip).sub(play.hand);
    play.line.position.copy(play.hand);
    play.line.scale.set(1, play.dir.length(), 1);
    play.line.quaternion.setFromUnitVectors(UP, play.dir.normalize());
  }
  return { hall: hall, meadow: meadowPlay };
}
