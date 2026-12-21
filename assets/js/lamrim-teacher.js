import * as THREE from 'three';

// Fitted horizontal sections of the robes. Each row gives front scanline and
// fabric limits, half-span, front and back depths and offset in metres, then
// the back scanline and its fabric limits in the two source views.
const standing = [
  [256,358,414,.071,.068,.074,0,284,344,395],
  [270,313,451,.163,.099,.098,0,297,308,435],
  [293,288,477,.218,.128,.124,0,320,279,458],
  [317,273,496,.25,.148,.141,0,347,268,466],
  [367,260,503,.267,.164,.157,0,395,255,475],
  [401,252,516,.286,.161,.163,.009,436,248,489],
  [440,255,513,.285,.18,.175,.025,472,257,484],
  [472,258,514,.282,.197,.19,.034,502,264,477],
  [510,259,512,.276,.181,.183,.022,541,264,477],
  [553,261,508,.269,.175,.177,.014,586,265,472],
  [607,259,514,.27,.181,.179,.01,635,263,472],
  [680,266,519,.274,.189,.185,.005,699,256,476],
  [722,266,510,.267,.192,.19,.002,735,246,475],
  [770,283,507,.252,.193,.184,0,778,266,476],
  [836,255,494,.253,.198,.195,0,832,261,481],
  [885,265,480,.255,.2,.198,0,881,269,469],
  [912,290,464,.254,.202,.198,0,893,286,450]
];
const sitting = [
  [275,1129,1185,.072,.067,.082,0,350,1107,1168],
  [298,1063,1238,.159,.105,.116,0,376,1050,1213],
  [323,1037,1262,.21,.134,.144,0,400,1021,1247],
  [360,1022,1286,.238,.151,.154,0,428,1008,1256],
  [414,1001,1300,.257,.166,.167,0,468,997,1262],
  [450,992,1312,.272,.177,.175,.015,506,983,1271],
  [495,980,1314,.284,.19,.192,.03,545,971,1282],
  [523,987,1315,.278,.203,.2,.043,573,968,1281],
  [538,977,1334,.293,.219,.191,.058,588,965,1276],
  [556,948,1364,.337,.225,.21,.067,600,940,1314],
  [584,932,1391,.38,.254,.222,.07,619,916,1350],
  [616,916,1398,.409,.287,.238,.079,644,905,1361],
  [666,890,1410,.43,.319,.257,.08,680,905,1354],
  [690,890,1412,.428,.321,.258,.08,695,925,1339],
  [706,941,1360,.428,.325,.25,.075,707,983,1280],
  [725,1079,1231,.32,.24,.216,.065,714,1054,1151]
];
const {sin, cos, abs, pow, PI} = Math;
const bell = x => Math.exp(-x*x);
const smooth = THREE.MathUtils.smoothstep;

// Sample the weave once at construction time. The relief follows the lit
// ridges and dark valleys of the cloth, including across the crossed sash.
function fabricHeight(map) {
  if (!map) return () => 0;
  const canvas = document.createElement('canvas');
  canvas.width = 612;
  canvas.height = 452;
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(map.image,0,0,612,452);
  const pixels = ctx.getImageData(0,0,612,452).data;
  return (u,v) => (pixels[4*(Math.floor(v/2)*612 + Math.floor(u/2))]-75)*.000115;
}

function drape(seated, low, height) {
  const rows = seated ? sitting : standing;
  const pos = [], uv = [], colors = [], reverse = [], indices = [];
  const n = low ? 40 : 64, steps = low ? 72 : 116;
  for (let back = 0; back <= 1; back++) {
    let k = 1;
    for (let j=0; j<=steps; j++) {
      const t = THREE.MathUtils.lerp(rows[0][0],rows.at(-1)[0],j/steps);
      while (k<rows.length-1 && t>rows[k][0]) k++;
      const a = rows[k-1], b = rows[k], f = (t-a[0])/(b[0]-a[0]);
      const [,left,right,r,front,rear,offset,bt,bl,br] = a.map((v,i)=>v+(b[i]-v)*f);
      for (let i=0; i<=n; i++) {
        const angle = PI*(i/n-.5), p = sin(angle), c = Math.max(0,cos(angle));
        const edge = smooth(c,0,.54), side = back ? -1 : 1;
        const cut = p*(1-.083*(1-c));
        const fx = left+(right-left)*(.5+.5*cut*side);
        const bx = bl+(br-bl)*(.5-.5*cut*side);
        const collar = (seated ? 312 : 283)-abs(fx-(seated ? 1150 : 383))*.64;

        const fu = seated ? 624+fx-850 : fx-230;
        const bu = seated ? 624+bx-860 : 312+bx-219;
        const fv = Math.max(t,collar)-(seated ? 254 : 240);
        const bv = seated ? 490+bt-326 : bt-262;
        reverse.push((back ? fu : bu)/1224,1-(back ? fv : bv)/904,.5*(1-edge));
        const u = back ? bu : fu, v = back ? bv : fv;
        const hand = seated ? 550 : 471;
        const lower = smooth(t,hand+28,hand+245);
        const x = abs(p*r);
        const shoulder = smooth(j,0,steps*.14);
        const fold = sin(15*angle+.011*t)+.45*sin(25*angle-.018*t);
        const pleat = (.002+lower*.006)*fold*edge*shoulder;
        const relief = edge * height(u,v) * shoulder * (1-.65*bell((t-hand)/27)*bell(x/.133));
        let z = (back ? rear : front)*pow(c,.79);
        if (!back) {
          // Elbows turn inward toward the cupped palms. Two ridges over
          // the crossed legs support the fabric below the hands.
          const arm = .2-.084*bell((t-hand)/43);
          z += .069*bell((x-arm)/.072)*bell((t-hand+37)/91)*edge;
          z += .063*bell((t-hand)/29)*bell(x/.123)*edge;
          if (seated) z += .097*bell((x-.26)/.122)*bell((t-621)/57)*edge;
        }
        const neckline = back ? 0 : Math.max(0,collar-t)*edge;
        const y = seated ? -.024+(725-t-neckline)*.00163 : (950-t-neckline)*.0021;
        const hem = seated ? 0 : .007*lower*fold*edge;
        const depth = pleat + relief;
        pos.push(side*p*(r+depth),y+hem,offset+side*(z+c*depth));
        uv.push(u/1224,1-v/904);
        const shade = (.68+.32*edge)*(seated ? .56+.44*smooth(y,0,.065) : 1);
        colors.push(shade,shade,shade);
        if (j<steps && i<n) {
          const l = pos.length/3-1;
          indices.push(l,l+n+1,l+1,l+1,l+n+1,l+n+2);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('reverseUV',new THREE.Float32BufferAttribute(reverse,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// A continuous volume of honey-coloured light, tapering into the collar.
// Its outer glow is local, so the rest of the hall keeps its own exposure.
function lantern(parent,y,dot) {
  const section = [[.077,-.231],[.076,-.184],[.056,-.134],[.061,-.106],[.08,-.065],
    [.094,-.026],[.098,.018],[.092,.056],[.08,.083],[.06,.104],[.034,.12],[0,.126]];
  const curve = new THREE.SplineCurve(section.map(p=>new THREE.Vector2(...p)));
  const light = new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 n, eye;
      varying float h;
      void main() {
        vec4 pt = modelViewMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        eye = -pt.xyz;
        h = position.y;
        gl_Position = projectionMatrix * pt;
      }`,
    fragmentShader:`
      varying vec3 n, eye;
      varying float h;
      void main() {
        float facing = max(0.,dot(normalize(n),normalize(eye)));
        float glow = smoothstep(-.18,.005,h) * facing;
        vec3 honey = mix(vec3(1.32,.61,.155),vec3(1.72,1.23,.53),glow);
        gl_FragColor = vec4(honey,mix(.08,.99,smoothstep(.08,.84,facing)));
      }`
  });
  const form = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(34),40),light);
  form.position.set(0,y,.012);
  parent.add(form);
  const haze = new THREE.Sprite(new THREE.SpriteMaterial({
    map:dot,color:0xffc063,opacity:.43,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,fog:false
  }));
  haze.scale.set(.65,.74,1);
  haze.position.copy(form.position);
  parent.add(haze);
  const inner = haze.clone();
  inner.position.y += .009;
  inner.scale.set(.34,.44,1);
  parent.add(inner);
}

export function dressTeachers(guide,teacher,map,dot,low) {
  const height = fabricHeight(map);
  const wool = new THREE.MeshStandardMaterial({
    color:map ? 0xffffff : 0x751925, map, roughness:.96, vertexColors:true
  });
  // Retain some of the soft light baked into the cloth in shaded rooms.
  wool.onBeforeCompile = shader => {
    if (map) {
      shader.vertexShader = 'attribute vec3 reverseUV; varying vec3 vOther;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvOther = reverseUV;');
      shader.fragmentShader = 'varying vec3 vOther;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb,texture2D(map,vOther.xy).rgb,vOther.z);');
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = vec3(.012,.002,.002) + .77*diffuseColor.rgb + .225*outgoingLight;\n#include <opaque_fragment>');
  };
  for (const parent of [guide,teacher]) {
    const seated = parent === teacher;
    const garment = new THREE.Mesh(drape(seated,low,height),wool);
    garment.name = 'Wool robes';
    garment.castShadow = garment.receiveShadow = true;
    parent.add(garment);
    lantern(parent,seated ? .858 : 1.60,dot);
  }
  // Contact shade under the pooled fabric and shoes.
  for (const parent of [guide,teacher]) {
    const seated = parent === teacher;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 coords;
        void main(){
          coords = 2.*uv - 1.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 coords;
        void main(){
          float d = length(coords);
          gl_FragColor = vec4(.04,.009,.004,.84*(1.-smoothstep(.63,1.,d)));
        }`
    }));
    shadow.rotation.x = -PI/2;
    shadow.scale.set(seated ? 1.01 : .64,seated ? .82 : .52,1);
    shadow.position.set(0,seated ? .014 : .012,seated ? .066 : .032);
    parent.add(shadow);
  }
  const leather = new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.68});
  const outline = [[0,-.045],[.87,-.045],[1,-.04],[1,-.032],[.99,-.028],[1,-.023],
    [.98,-.014],[.91,0],[.82,.012],[.66,.025],[.47,.054],[0,.062]];
  const shoe = new THREE.LatheGeometry(outline.map(p=>new THREE.Vector2(...p)),24);
  const shoeColors = [];
  for (let i=0; i<shoe.attributes.position.count; i++) {
    const k = i%outline.length;
    const tint = k<4 ? 0x351910 : k===4 ? 0xc18d55 : 0x76422c;
    shoeColors.push(...new THREE.Color(tint).toArray());
    const z = shoe.attributes.position.getZ(i);
    if (k>6) shoe.attributes.position.setZ(i,z-(k-6)*.063);
  }
  shoe.setAttribute('color',new THREE.Float32BufferAttribute(shoeColors,3));
  shoe.computeVertexNormals();
  const feet = [-1,1].map(sign=>{
    const foot = new THREE.Mesh(shoe,leather);
    foot.scale.set(.064,1,.149);
    foot.position.set(sign*.083,.046,.054);
    foot.rotation.y = sign*.075;
    foot.castShadow = true;
    guide.add(foot);
    return foot;
  });
  let stride = 0, amount = 0, x = 1.2, z = 13.1;
  return dt => {
    const d = Math.hypot(guide.position.x-x,guide.position.z-z);
    x = guide.position.x;
    z = guide.position.z;
    stride += Math.min(.12,d)*6;
    amount += (Math.min(1,d/Math.max(dt,.001))-amount)*Math.min(1,dt*9);
    feet.forEach((foot,i)=>{
      const phase = stride + PI*i;
      foot.position.z = .054+.113*amount*sin(phase);
      foot.position.y = .046+.034*amount*Math.max(0,cos(phase));
    });
  };
}
