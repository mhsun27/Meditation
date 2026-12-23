import { sanctuary } from './lamrim-sanctuary.js?v=2';
// Close-range geometry, fabrics and light for the first three rooms.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const {PI,sin,cos,pow,exp}=Math;
const tau=PI*2;
const V=(...xyz)=>new THREE.Vector3(...xyz);
const smooth=(x,l,h)=>THREE.MathUtils.smoothstep(x,l,h);

// Soft luminous windows and amber lamp reflections, in linear light. This small
// HDR map is local to the metals, fabrics and glass that need specular detail.
function workshopLight() {
  const w=256,h=128, data=new Uint16Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w,y=j/h;
    let cool=0,amber=0;
    for(const u of [.02,.25,.52,.75,.965]){
      cool+=12*exp(-pow((x-u)/.012,4)-pow((y-.59)/.115,6));
      amber+=27*exp(-pow((x-u-.1)/.018,2)-pow((y-.5)/.026,2));
    }
    const a=.032+.2*y+2*exp(-pow((y-.89)/.06,2));
    [a+.7*cool+amber,a*.77+.82*cool+.46*amber,a*.62+cool+.14*amber,1]
      .forEach((v,k)=>data[4*(j*w+i)+k]=THREE.DataUtils.toHalfFloat(v));
  }
  const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  tex.mapping=THREE.EquirectangularReflectionMapping;tex.needsUpdate=true;
  return tex;
}
function clothSurface(nx,ny,at) {
  const g=new THREE.PlaneGeometry(1,1,nx,ny);
  const p=g.attributes.position, uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...at(uv.getX(i),uv.getY(i)));
  g.computeVertexNormals();return g;
}

export function interiors({scene,mesh,shade,glow,art,T,M,softDot,seeded,low,pointLight,canvasTexture}) {
  const [, ,brocade,wood,carving,saffron,runner,garden,damask]=art;
  const rng=seeded(1321), envMap=workshopLight();
  const lit=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.63,...options});
  const metal=(color,roughness=.35)=>lit(color,{envMap,envMapIntensity:.245,metalness:.79,roughness,bumpMap:wood,bumpScale:.00095});
  const bronze=metal(0x9c6434,.4),gold=metal(0xe5ab58,.37), brass=metal(0xad7131),iron=metal(0x362722,.52);
  const arc=(parent,p,r,mat)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),Math.max(12,p.length*2),r,6),mat,0,0,0,parent);
  const sphere=new THREE.SphereGeometry(1,18,14);
  function oval(group,mat,x,y,z,a,b,c){
    const m=mesh(sphere,mat,x,y,z,group);m.scale.set(a,b,c);return m;
  }
  function box(group,mat,x,y,z,w,h,d,round=0){
    const g=round?new RoundedBoxGeometry(w,h,d,2,round):new THREE.BoxGeometry(w,h,d);
    return shade(mesh(g,mat,x,y,z,group),false);
  }
  function turn(group,mat,x,y,z,profile,n=36){
    const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n);
    return shade(mesh(geo,mat,x,y,z,group),false);
  }
  function rim(parent,mat,x,y,z,r,t){
    const ring=mesh(new THREE.TorusGeometry(r,t,8,48),mat,x,y,z,parent);
    ring.rotation.x=PI/2;return ring;
  }
  function group(x,y,z,ry=0,parent=scene){
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g;
  }
  function strip(texture,factor=1){
    if(!texture)return null;
    const map=texture.clone();map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;
    map.repeat.x=factor;map.needsUpdate=true;return map;
  }
  function carvingMat(n){
    const tex=strip(carving,n);
    return lit(0xffe7bd,{map:tex,bumpMap:tex,bumpScale:.012,metalness:.29,roughness:.56,envMap,envMapIntensity:.38});
  }
  const carved=carvingMat(1),longCarved=carvingMat(4);
  function panel(g,m,x,y,z,w,h,angle=0){
    const plane=shade(mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,g),false);
    plane.rotation.z=angle;return plane;
  }
  const timber=strip(wood||T.dark.map),oak=lit(0x875246,{map:timber,bumpMap:timber,bumpScale:.003,roughness:.48,envMap,envMapIntensity:.38});
  const oxblood=lit(0x8b3224,{map:timber,bumpMap:timber,bumpScale:.004});
  const lightWood=lit(0xf2bb99,{map:timber,bumpMap:timber,bumpScale:.004});
  const planks=strip(wood||T.floor.map,.284);planks.repeat.y=.43;
  const elm=lit(0xb69a8a,{map:planks,bumpMap:planks,bumpScale:.003,roughness:.51,envMap,envMapIntensity:.16});
  const contact=new THREE.MeshBasicMaterial({color:0x1a0a06,transparent:true,opacity:.89,depthWrite:false,map:softDot});
  function shadow(g,x,y,z,w,d){
    const plane=mesh(new THREE.PlaneGeometry(w,d),contact,x,y,z,g);
    plane.rotation.x=-PI/2;return plane;
  }
  const ember=new THREE.MeshBasicMaterial({color:new THREE.Color(4.7,1.64,.32)});
  function candle(g,x,y,z,scale=1) {
    const base=group(x,y,z,0,g);base.scale.setScalar(scale);
    turn(base,brass,0,0,0,[[0,0],[.068,0],[.068,.011],[.049,.015],[.04,.027],[.023,.039],[.023,.052],[.037,.064],[.036,.078],[.024,.083],[.022,.102],[.046,.113],[.071,.136],[.08,.173],[.078,.182],[.068,.183],[0,.174]],24);
    rim(base,gold,0,.18,0,.078,.0045);
    oval(base,ember,0,.181,0,.060,.002,.060);
    turn(base,ember,0,.186,0,[[0,0],[.011,.007],[.014,.022],[.01,.04],[.005,.065],[0,.084]],12);
    return base;
  }

  function portrait(head,resting=false) {
    const skin=lit(0xffffff,{vertexColors:true,roughness:.74});
    const base=new THREE.Color(resting?0xa07b63:0xa46a48);
    const warm=new THREE.Color(resting?0x99614e:0xab5137);
    const shadowTone=new THREE.Color(0x4c241a);
    const geo=new THREE.SphereGeometry(1,96,76),p=geo.attributes.position;
    const colors=[];
    // Sculpt the positive-Z hemisphere. Follow the same surface for facial details.
    function sample(x,y,z) {
      const f=smooth(z,.24,.5);
      const bell=(a,b,w,h)=>exp(-pow((Math.abs(x)-a)/w,2)-pow((y-b)/h,2));
      const brow=bell(.35,.19,.28,.106),orbit=bell(.36,.068,.25,.112);
      const cheek=bell(.465,-.129,.243,.182),nostril=bell(.083,-.224,.052,.032);
      const nose=.147*bell(0,-.054,.132,.284)+.152*bell(0,-.174,.123,.096)+.064*bell(.116,-.204,.069,.062);
      const depth=nose+.077*cheek-.079*orbit+.057*brow+.124*bell(0,-.435,.38,.202)
        +.264*bell(0,-.732,.35,.19)+.066*bell(.075,-.417,.174,.049)+.051*bell(0,-.51,.225,.048);
      const tone=base.clone().lerp(warm,.35*cheek*f).lerp(shadowTone,f*(.28*orbit+.73*nostril+.15*bell(0,-.59,.31,.093)));
      if(y>.32)tone.lerp(new THREE.Color(0x5e4941),.39*smooth(y,.35,.68)*(1-smooth(z,.48,.81)));
      return {pt:[x*.093*(.73+.27*smooth(y,-.93,-.1)),y*.128,.104*(z+depth*f)],tone};
    }
    for(let i=0;i<p.count;i++){
      const {pt,tone}=sample(p.getX(i),p.getY(i),p.getZ(i));
      p.setXYZ(i,...pt);colors.push(tone.r,tone.g,tone.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();shade(mesh(geo,skin,0,0,0,head));
    const lash=lit(0x35201b), lips=lit(0x73362e),ear=lit(resting?0x90624e:0x975339);
    function line(x0,x1,height,radius,m) {
      const path=[];
      for(let i=0;i<=16;i++){
        const u=i/16,x=x0+(x1-x0)*u,y=height(u);
        const pt=sample(x,y,Math.sqrt(1-x*x-y*y)).pt;
        pt[2]+=.0004;path.push(pt);
      }
      arc(head,path,radius,m);
    }
    for(const s of [-1,1]){
      line(.145*s,.558*s,u=>.054-.027*sin(u*PI)+.022*u,.00152,lash);
      line(.134*s,.633*s,u=>.173+.051*sin(u*PI)-.007*u,.0025,lash);
      if(!resting){
        oval(head,ear,s*.089,-.01,.004,.013,.028,.017);
        oval(head,ear,s*.09,-.028,.01,.009,.017,.011);
      }
    }
    line(-.226,.226,u=>-.452+.026*cos(tau*u)+.01*cos(2*tau*u),.00185,lips);
  }
  function reliquary(coffin,bugs){
    const velvet=lit(0x522425,{normalMap:T.wool.normalMap});
    const linen=lit(0xffecc5,{map:T.shroud.map,roughness:.94,side:THREE.DoubleSide});
    const fabric=lit(0xfff0cb,{map:brocade,roughness:.78});
    const jewelColors=[0x18abaf,0xec5a28,0xe1be66,0x269769,0xc63d5f,0x4989d9,0x98dfe9];
    // Stepped lacquer rail, inset panels, raised metal edging and corner bosses.
    box(coffin,oak,0,.096,0,1.09,.164,2.37,.03);
    box(coffin,brass,0,.173,0,1.055,.018,2.335,.008);
    box(coffin,oak,0,.222,0,.994,.09,2.31,.018);
    box(coffin,velvet,0,.273,0,.90,.062,2.18,.02);
    for(const sign of [-1,1]){
      const a=group(0,0,sign*1.085,sign===1?0:PI,coffin);
      const b=group(.454*sign,0,0,sign*PI/2,coffin);
      for(const [edge,w] of [[a,.95],[b,2.21]]){
        box(edge,oak,0,.45,0,w,.41,.065,.01);
        panel(edge,w<1?carved:longCarved,0,.445,.035,w-.09,.234);
        for(const y of [.293,.59,.653]) box(edge,gold,0,y,0,w+.017,.014,.084,.005);
        for(const y of [.317,.567]) box(edge,lightWood,0,y,.036,w,.018,.018,.006);
        box(edge,oak,0,.63,0,w+.026,.043,.103,.009);
        box(edge,brass,0,.661,0,w+.028,.012,.097,.004);
      }
      for(const s of [-1,1]){
        const x=s*.451,z=sign*1.083;
        box(coffin,brass,x,.459,z,.078,.421,.091,.012);
        for(const y of [.261,.614,.66]) box(coffin,gold,x,y,z,.114,.032,.113,.007);
        for(const y of [.346,.446,.546])oval(coffin,gold,x,y,z+.049*sign,.014,.014,.01);
      }
    }
    // A separate, slightly tinted sheet with angle-dependent glass reflections.
    const glass=new THREE.MeshPhysicalMaterial({color:0xabc4cc,roughness:.22,envMap,envMapIntensity:.125,
      transparent:true,opacity:.032,clearcoat:.04,clearcoatRoughness:.18,depthWrite:false});
    const lid=mesh(new THREE.PlaneGeometry(.86,2.155),glass,0,.651,0,coffin);lid.rotation.x=-PI/2;
    box(coffin,fabric,0,.337,-.735,.47,.083,.421,.04);
    // The sheet is lofted through shoulders, waist, knees and feet. Diagonal
    // gathered creases and a folded overlap follow the same changing cross-section.
    const curve=new THREE.CatmullRomCurve3([
      [-.656,.094,.13],[-.584,.207,.203],[-.461,.232,.241],[-.27,.226,.214],
      [-.047,.192,.195],[.156,.194,.19],[.34,.176,.17],[.457,.161,.184],
      [.644,.129,.14],[.827,.111,.163],[.91,.092,.165],[.964,.055,.055]
    ].map(a=>V(...a)));
    function shape(u,v){
      const {x:z,y:w,z:h}=curve.getPoint(v),a=(u-.5)*PI, c=cos(a),s=sin(a);
      const phase=16*v+2.8*s+2*sin(7*v);
      const folds=.006*sin(phase*2.4)+.003*sin(phase*5.7+cos(v*26))+ .005*sin(46*u+6*v);
      const overlap=.014*exp(-pow((s-.45*sin(6*v))/.095,2));
      return [(w+folds)*s,.31+(h+folds+overlap)*pow(Math.max(0,c),.64),z+.007*sin(19*u+7*v)];
    }
    shade(mesh(clothSurface(72,146,shape),linen,0,0,0,coffin));
    // Folded linen frames a face with sculpted cheeks, brow, eyelids and lips.
    const head=group(0,.472,-.74,0,coffin);
    head.rotation.x=-1.31;
    portrait(head,true);
    // Gathered folds return under the jaw with two narrow rolled hems.
    for(let k=0;k<3;k++){
      const roll=clothSurface(112,24,(u,v)=>{
        const a=u*tau,b=v*tau;
        const r=.092+.013*k+(.013+.002*k)*cos(b)+.003*sin(9*a+1.7*k)+.002*cos(22*a+2*b);
        return [r*cos(a)*(.93+.08*sin(a)),1.28*r*sin(a)+.004,
          .035-.015*k+.019*sin(b)+.007*sin(6*a+1.1*k)+.003*cos(19*a)];
      });
      shade(mesh(roll,linen,0,0,0,head));
    }
    oval(head,linen,0,.012,-.023,.123,.166,.063);
    const inset=new THREE.OctahedronGeometry(.031,0);
    jewelColors.forEach((color,i)=>{
      const x=.31+.019*sin(i*13), z=-.76+i*.234;
      const gem=lit(color,{envMap,roughness:.08,metalness:.46,flatShading:true,emissive:color,emissiveIntensity:.083});
      rim(coffin,gold,x,.326,z,.033,.006);
      mesh(inset,gem,x,.336,z,coffin).rotation.set(.07,.62*i,.35);
      shadow(coffin,x,.306,z,.16,.14);
      const bug=group(-x,.321,z,0,coffin);
      oval(bug,iron,0,0,0,.017,.013,.027);
      oval(bug,bronze,0,.001,.023,.013,.011,.013);
      for(const sign of [-1,1])for(const n of [-1,0,1]){
        arc(bug,[[0,0,n*.011],[sign*.021,.002,n*.017],[sign*.03,-.014,n*.023]],.0017,iron);
      }
      bug.userData.base=z;bugs.push(bug);
    });
  }
  function vestment(robe) {
    robe.rotation.y=-.78;
    const weave=strip(damask,2.7);
    if(weave)weave.repeat.y=2.8;
    const silk=new THREE.MeshPhysicalMaterial({map:weave,color:weave?0xf2d6c2:0x75101d,sheen:.31,sheenColor:new THREE.Color(0xb65744),
      roughness:.86,side:THREE.DoubleSide,normalMap:T.wool.normalMap,normalScale:new THREE.Vector2(.23,.23),envMap,envMapIntensity:.38});
    const wrap=silk.clone();wrap.color.set(weave?0xffe5c7:0x901d20);
    const border=lit(0xf1c57b,{map:strip(brocade,3),side:THREE.DoubleSide,roughness:.61});
    const band=border.clone(); band.map=strip(brocade,2);
    const fill=lit(0x50141c,{side:THREE.DoubleSide});
    turn(robe,oak,0,0,0,[[0,0],[.34,0],[.34,.045],[.31,.055],[.29,.093],[.105,.105],[.047,.15],[.047,1.94],[0,1.94]]);
    rim(robe,brass,0,.062,0,.311,.008);
    box(robe,oak,0,1.831,0,1.27,.07,.09,.029);
    for(const s of [-1,1]){
      oval(robe,brass,s*.653,1.832,0,.039,.056,.05);
      oval(robe,gold,s*.687,1.832,0,.018,.026,.025);
    }
    turn(robe,brass,0,1.83,0,[[.075,0],[.117,.061],[.116,.115],[.104,.138],[.118,.152],[.108,.166],[.067,.17],[.038,.195],[.06,.231],[.032,.263],[0,.302]]);
    // Elliptical skirt, a crossed shawl, separate cuffs and an embroidered hem.
    function fall(u,v,extra=0) {
      const a=(u-.5)*tau,k=1-v;
      const width=.294+.22*k*k+.21*smooth(v,.74,.95)-.37*smooth(v,.96,1);
      const crease=sin(a*16+.87*sin(a*3+v*4)+.3*cos(a*5-v*2));
      const f=.019*crease+.009*sin(a*29+v*4)+.012*sin(a*8+v*2);
      return [(width+f+extra)*sin(a),.189+1.757*v-.079*pow(Math.abs(sin(a)),3)*v+.022*k*k*crease,
        (.193+.09*k*k+f+extra)*cos(a)];
    }
    function drape(fn,mat,n=58,h=56) {
      return shade(mesh(clothSurface(n,h,fn),mat,0,0,0,robe));
    }
    drape(fall,silk,144,88);
    drape((u,v)=>fall(u,.009+.068*v,.005),border,144,10);
    for(const y of [.005,.081,.093,.60,.615])drape((u,v)=>fall(u,y+.003*v,.008),gold,144,1);
    for(const s of [-1,1]){
      const sleeve=group(.416*s,1.81,-.015,s*.23,robe);sleeve.rotation.z=s*.166;
      function cuff(u,v,add=0) {
        const a=tau*u, rad=.135+.05*(1-v)+.022*sin(8*a+v)+add;
        return [rad*sin(a),-.719+.735*v+.082*cos(a)*(1-v),rad*cos(a)];
      }
      shade(mesh(clothSurface(64,40,cuff),silk,0,0,0,sleeve));
      mesh(clothSurface(64,6,(u,v)=>cuff(u,.016+.129*v,.006)),band,0,0,0,sleeve);
      for(const y of [.006,.154])mesh(clothSurface(64,2,(u,v)=>cuff(u,y+.009*v,.009)),gold,0,0,0,sleeve);
      oval(sleeve,fill,0,-.68,0,.165,.038,.164).rotation.x=-.43;
    }
    // U-shaped drapery. The crest of each gathered fold casts onto the next.
    function collar(u,v){
      const a=2*u-1;
      const folds=.016*sin(39*v+1.7*a)+.009*sin(63*v+a*3);
      return [a*(.46-.28*v),1.066+v*.744+(.735-.61*v)*pow(Math.abs(a),1.62)+.084*a*(1-a*a),
        .256+.072*(1-v)-.19*Math.pow(a,4)+folds];
    }
    drape(collar,wrap,100,82);
    drape((u,v)=>collar(u,.89+.11*v).map((n,i)=>i===2?n+.009:n),band,100,12);
    const waist=lit(0xf7c46e,{map:strip(brocade,1),side:THREE.DoubleSide});
    drape((u,v)=>fall(.24+u*.52,.493+v*.086,.023),waist,72,8);
    const gemMats=robe.userData.gemMats=[0xb0def1,0xfff4e3,0x80c5dd].map(color=>
      lit(color,{envMap,envMapIntensity:.61,roughness:.06,metalness:.63,flatShading:true,emissive:color,emissiveIntensity:.18}));
    function setJewel(x,y,z,n,r){
      oval(robe,gold,x,y,z,r*1.36,r*1.36,r*.53);
      const stone=mesh(new THREE.IcosahedronGeometry(r,0),gemMats[n%3],x,y,z+r*.36,robe);
      stone.rotation.set(.12,n*.7,.41);
    }
    for(const v of [.21,.39,.57,.75]){
      const line=Array.from({length:61},(_,j)=>{const p=collar(.065+j*.87/60,v);p[2]+=.012;return p});
      arc(robe,line,.003,gold);
      for(let i=1;i<20;i++)setJewel(...line[i*3],i,i===10?.019:.009);
    }
    for(const s of [-1,1]){
      const tail=(u,v)=>[.067*s+.061*s*(1-v)+(u-.5)*.105,.278+.816*v+(s>0?.06:0)*(1-v),.322+.008*cos(u*7+v*3)];
      drape(tail,band,12,20);
      for(let n=0;n<13;n++){
        const [x,y,z]=tail(n/12,0);
        arc(robe,[[x,y,z],[x+.004,y-.05,z+.01],[x+.009,y-.076-rng()*.043,z+.007]],.0028,brass);
      }
    }
    setJewel(0,1.081,.365,0,.043);
  }

  function hearth(x,z){
    const g=group(x,0,z);
    turn(g,bronze,0,0,0,[[0,.567],[.215,.568],[.224,.601],[.313,.633],[.375,.677],[.42,.702],[.493,.753],[.529,.824],[.551,.852],[.55,.9],[.575,.914],[.563,.934],[.527,.934],[.508,.862],[0,.774]],80);
    for(const [h,r] of [[.599,.223],[.709,.427],[.814,.526],[.846,.548],[.902,.557],[.929,.57]])rim(g,brass,0,h,0,r,.008);
    for(let i=0;i<3;i++){
      const leg=group(0,0,0,tau*i/3+.84,g);
      arc(leg,[[0,.03,.407],[0,.077,.392],[0,.13,.372],[0,.44,.289],[0,.59,.277],[0,.68,.357]],.032,bronze);
      for(const [y,d] of [[.06,.401],[.154,.36],[.55,.276]])oval(leg,gold,0,y,d,.047,.019,.047);
      oval(leg,bronze,0,.035,.411,.075,.038,.077);
      oval(leg,brass,0,.619,.313,.059,.085,.077);
    }
    rim(g,bronze,0,.255,0,.337,.015);
    for(let i=0;i<48;i++){
      const a=tau*i/48;
      oval(g,brass,.544*sin(a),.871,.544*cos(a),.019,.019,.019);
      const petal=oval(g,bronze,.464*sin(a),.753,.464*cos(a),.024,.087,.014);
      petal.rotation.order='YXZ';petal.rotation.set(.72,a,0);
    }
    const coal=lit(0x281411,{emissive:0xfe4811,roughness:1});
    const ash=lit(0x251710,{emissive:0x6f1304,emissiveIntensity:.24,roughness:1});
    const heat=lit(0x662503,{emissive:0xff5a0c,emissiveIntensity:1.84});
    oval(g,heat,0,.857,0,.508,.018,.508);
    const rock=new THREE.DodecahedronGeometry(1,0);
    for(let i=0;i<156;i++){
      const a=i*2.4,r=.467*Math.sqrt(i/156);
      const m=mesh(rock,rng()<.55?ash:coal,r*sin(a),.856+rng()*.035+.037*(1-r/.48),r*cos(a),g);
      m.rotation.set(rng()*3,rng()*3,rng()*3);m.scale.set(.03+rng()*.051,.022+rng()*.031,.045+rng()*.043);
    }
    for(const s of [-1,1]){
      const ring=rim(g,brass,s*.587,.803,0,.081,.011);ring.rotation.set(0,1.25,0);
      oval(g,bronze,s*.555,.881,0,.054,.035,.038);
    }
    shadow(g,0,.017,0,1.72,1.72);
    for(let i=0;i<3;i++){
      const a=tau*i/3+.84;
      shadow(g,.41*sin(a),.021,.41*cos(a),.32,.32);
    }
    const flame=fireVolume(g,low,rng,mesh);
    return t=>{flame.uniforms.t.value=t;coal.emissiveIntensity=.36+.14*sin(4*t)+.08*sin(12*t)};
  }
  function finishRooms(){
    // Low timber rails, recessed fields and real mouldings in place of flat stripes.
    function dado(x,z,yaw,w,h=.8){
      const p=group(x,0,z,yaw);
      box(p,oak,0,h/2,0,w,h,.044);
      const n=Math.round(w/1.08), width=w/n;
      for(let i=0;i<n;i++){
        const a=(i+.5)*width-w/2;
        box(p,oxblood,a,h/2,.024,width-.092,h-.206,.02,.009);
        for(const s of [-1,1])box(p,lightWood,a+s*(width/2-.035),h/2,.03,.024,h-.154,.031);
      }
      for(const y of [.056,h-.058]){
        box(p,oak,0,y,.049,w,.098,.088,.014);
        box(p,brass,0,y+.034,.096,w,.008,.006);
      }
    }
    for(const s of [-1,1]){
      const a=-(PI-Math.atan2(8.4,4.8))*s;
      dado(s*3.453,7.102,a,9.4,.863);
      dado(s*3.465,3.165,0,4.6,.86);
      dado(s*(s<0?1.54:1.398),-3,-s*PI/2,11.93,.83);
      dado(s*4.81,-13,-s*PI/2,7.83,.596);
      for(const z of [-16.82,-9.18])dado(s*2.99,z,z< -13?0:PI,3.71,.6);
      const foot=group(s*3.2,0,3.512);
      for(let k=-1;k<=1;k++){
        panel(foot,carved,.922*k,.517,0,.866,.29);
        box(foot,brass,.922*k,.728,0,.884,.016,.012);
        box(foot,brass,.922*k,.304,0,.884,.016,.012);
      }
      for(let i=0;i<13;i++){
        const x=s*(1.928+.207*i);
        const h=.84+.23*rng();
        candle(scene,x,.996,3.366,h);
        glow(0xff932b,.34,x,1+.22*h,3.37,.34);
      }
      for(const z of [-16.65,-9.35]){
        const p=group(s*1.49,0,z,z< -13?0:PI);
        for(const y of [.43,.498,2.89,3.01])box(p,brass,0,y,0,.207,.026,.21);
        box(p,oxblood,0,1.69,0,.165,3.36,.163,.015);
        panel(p,longCarved,0,1.709,.084,2.27,.117,PI/2);
      }
    }
    // Side walls carry narrow fabric hangings suspended from turned rods.
    for(const s of [-1,1]){
      const angle=-(PI-Math.atan2(8.4,4.8))*s;
      for(const z of [5.18,8.88]){
        const x=(1.2+(11.4-z)*4.8/8.4-.228)*s;
        const p=group(x,0,z,angle);
        box(p,brass,0,2.989,0,.954,.036,.053,.012);
        for(const side of [-1,1])oval(p,gold,side*.485,2.989,0,.04,.039,.039);
        const drop=clothSurface(52,14,(u,v)=>[(u-.5)*.79,1.124+v*1.864,.015+.017*sin(21*u+v)+.009*cos(32*u-v)]);
        const silk=lit(0xc1ac8f,{map:brocade,bumpMap:brocade,bumpScale:.0015});

        const uv=drop.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),1-uv.getX(i));
        shade(mesh(drop,silk,0,0,0,p),false);
        for(let i=0;i<18;i++){
          const x=(i/17-.5)*.77;
          arc(p,[[x,1.126,.02],[x,1.02,.035],[x+.009,.965+rng()*.04,.043]],.006,brass);
        }
      }
    }
    for(const z of [10.2,8.2,6.2,4.2]){
      const half=1.2+(11.6-z)/8.6*4.8;
      const w=half*2-.25;
      panel(scene,longCarved,0,3.467,z+.133,w,.18);
      for(const s of [-1,1]){
        const x=s*(half-.42);
        box(scene,oak,x,3.264,z,.68,.15,.31,.021);
        box(scene,oxblood,x+s*.1,3.132,z,.46,.124,.293,.015);
        panel(scene,carved,x,3.26,z+.157,.63,.133);
      }
    }
    for(const z of [3,-9,-17]){
      const p=group(0,0,z+.213);
      for(const s of [-1,1]){
        box(p,oak,1.113*s,1.36,0,.179,2.72,.13,.009);
        panel(p,longCarved,1.113*s,1.373,.067,2.436,.146,PI/2);
        for(const y of [.106,.172,2.56,2.61])box(p,gold,s*1.113,y,0,.193,.03,.163,.005);
        box(p,lightWood,s*1.104,2.724,0,.405,.136,.213,.017);
      }
      box(p,oak,0,2.897,0,2.85,.245,.266,.013);
      panel(p,longCarved,0,2.886,.136,2.704,.199);
      box(p,gold,0,3.029,0,2.94,.029,.317,.009);
    }
    const carpet=lit(0xffffff,{map:runner,bumpMap:runner,bumpScale:.002,roughness:1});
    const thread=lit(0xecce95);
    if(runner)for(let i=0;i<3;i++){
      const z=.749-i*3.77;
      const rug=mesh(clothSurface(22,60,(u,v)=>[(u-.5)*1.28,.017+.003*sin(v*13+u)*pow(2*u-1,6),(v-.5)*-3.664]),carpet,0,0,z);
      rug.receiveShadow=true;
      box(scene,oxblood,0,.007,z,1.28,.011,3.665);
      for(const s of [-1,1])for(let n=0;n<80;n++){
        const m=box(scene,thread,-.622+n*.0158,.011,z+s*1.85,.006,.006,.035+rng()*.029);
        m.rotation.y=(rng()-.5)*.45;
      }
    }
    for(const z of [1.3,-1.5,-4.3,-7.1]){
      const p=group(-1.47,0,z,PI/2);
      for(const s of [-1,1]){
        box(p,oak,s*.716,1.68,0,.114,1.77,.123,.012);
        panel(p,carved,s*.716,1.662,.064,1.63,.089,PI/2);
        for(const y of [.96,2.37])box(p,brass,s*.716,y,0,.13,.035,.14,.005);
      }
      box(p,lightWood,0,.891,0,1.73,.093,.271,.015);
      panel(p,longCarved,0,.865,.139,1.679,.067);
      panel(p,longCarved,0,2.641,.09,1.85,.159);
      const cup=group(.445,.939,-.055,0,p);
      candle(cup,0,0,0,.81);
      glow(0xffbe66,.25,-1.523,1.12,z-.445,.27);
      // Small, uneven pools of light at the sill.
      const bounce=glow(0xffba63,1.93,-1.83,1.74,z,.115);bounce.scale.y=2.5;
    }
    for(let z=2.2;z>-9;z-=1.4){
      panel(scene,longCarved,0,3.286,z+.093,2.95,.147);
      for(const s of [-1,1]){
        box(scene,oxblood,s*1.31,3.113,z,.407,.151,.256,.012);
        panel(scene,carved,s*1.31,3.106,z+.131,.37,.123);
      }
    }
  }
  function frame(g,w,h){
    for(const s of [-1,1]){
      for(const [offset,r,material] of [[.004,.012,gold],[.125,.018,brass],[.154,.016,oak]]){
        box(g,material,0,s*(h/2+offset),.085,w+.26,r*2,.04,.008);
        box(g,material,s*(w/2+offset),0,.085,r*2,h+.26,.04,.008);
      }
      panel(g,longCarved,0,s*(h/2+.065),.085,w+.18,.094);
      panel(g,longCarved,s*(w/2+.065),0,.085,h+.18,.086,PI/2);
      for(const side of [-1,1]){
        const x=s*(w/2+.06),y=side*(h/2+.06);
        oval(g,brass,x,y,.107,.089,.089,.028);
        for(let i=0;i<10;i++)oval(g,gold,x+.052*cos(i*tau/10),y+.052*sin(i*tau/10),.132,.019,.019,.009);
        oval(g,bronze,x,y,.142,.036,.036,.018);
      }
    }
  }
  function lantern(g){
    const warm=new THREE.MeshBasicMaterial({color:new THREE.Color(1.75,.62,.14)});
    for(let i=0;i<14;i++){
      const link=mesh(new THREE.TorusGeometry(.032,.006,6,16),brass,0,.359+.049*i,0,g);
      link.rotation.y=i%2*PI/2;
    }
    const profile=[[.056,-.272],[.12,-.206],[.199,-.131],[.212,.115],[.16,.19],[.052,.276]];
    turn(g,warm,0,0,0,profile,12);
    for(const [r,h] of profile)rim(g,bronze,0,h,0,r+.003,.012);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      arc(g,profile.map(([r,y])=>[r*sin(a),y,r*cos(a)]),.01,brass);
      const p=group(0,0,0,a,g);
      for(const h of [-.066,.052]){
        const loop=mesh(new THREE.TorusGeometry(.044,.005,6,18),bronze,0,h,.212,p);
        loop.scale.y=1.28;
      }
      if(i%2===0){
        box(p,brass,0,-.244,.19,.006,.234,.006);
        oval(p,gold,0,-.345,.19,.017,.032,.017);
      }
    }
    for(const s of [-1,1])oval(g,bronze,0,s*.282,0,.077,.062,.077);
    turn(g,gold,0,-.453,0,[[0,0],[.031,.061],[.016,.102],[.053,.13],[0,.166]]);
  }
  const later=sanctuary({scene,mesh,shade,art,T,M,seeded,low,softDot,pointLight,glow,canvasTexture},{group,lit,metal,arc,oval,box,turn,rim,panel,strip,shadow,clothSurface,envMap,brass,gold,bronze,oak,carved,longCarved,candle});
  return {...later,portrait,reliquary,vestment,hearth,finishRooms,frame,lantern,shadow,elm,envMap,oak,brass,gold,garden,saffron,carved,longCarved};
}

// Integrate a moving density field along the eye ray. Coordinate noise is packed
// into an RG lookup, with adjacent noise slices interpolated in the shader.
function fireVolume(g,low,rng,mesh){
  const data=new Uint8Array(256*256*4);
  for(let i=0;i<65536;i++)data[4*i]=rng()*255;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++)
    data[4*(y*256+x)+1]=data[4*(((y+17)%256)*256+(x+37)%256)];
  const noise=new THREE.DataTexture(data,256,256);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.minFilter=noise.magFilter=THREE.LinearFilter;noise.needsUpdate=true;
  const m=new THREE.ShaderMaterial({
    uniforms:{t:{value:0},field:{value:noise}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec3 point,eye;
      void main(){
        point=position;
        eye=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 point,eye;
      uniform sampler2D field;
      uniform float t;
      float n(vec3 p){
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec2 rg=texture2D(field,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;
        return mix(rg.r,rg.g,f.z)-.5;
      }
      void main(){
        const int steps=${low?17:30};
        vec3 ray=normalize(point-eye);
        vec3 inv=1./ray;
        vec3 halfSize=vec3(.56,.635,.56);
        vec3 travel=max((halfSize-point)*inv,(-halfSize-point)*inv);
        float span=min(min(travel.x,travel.y),travel.z);
        float stepLen=span/float(steps);
        vec3 col=vec3(0.);
        float jitter=fract(dot(gl_FragCoord.xy,vec2(.754877,.56984)));
        for(int i=0;i<steps;i++){
          vec3 p=point+(float(i)+jitter)*stepLen*ray;
          float y=p.y+.635;
          vec3 q=vec3(p.x,y-.83*t,p.z)*vec3(7.,3.2,7.);
          float swirl=n(q*.7);
          p.x+=y*(swirl*.26+.065*sin(4.*t+y*6.));
          p.z+=y*n(q*.72+4.)*.31;
          float radial=length(p.xz);
          if(radial>.5-y*.19)continue;
          q.xz=p.xz*7.;
          float noise=n(q)+.46*n(q*2.13+3.)+.18*n(q*4.33);
          float density=.25-radial-y*.307+noise*.58;
          density-=.13*exp(-38.*radial*radial)*(1.-smoothstep(.0,.6,y));
          float intensity=smoothstep(.0,.098,density)*smoothstep(0.,.055,y)*(1.-smoothstep(.76,1.22,y));
          vec3 hot=mix(vec3(3.42,.23,.01),vec3(5.2,1.91,.28),smoothstep(.04,.275,density));
          col+=hot*intensity*stepLen*1.37;
        }
        gl_FragColor=vec4(col,1.);
      }`
  });
  mesh(new THREE.BoxGeometry(1.12,1.27,1.12),m,0,1.504,0,g);
  return m;
}
