// Additional scenery for the walk. All distances are in the same metres as the station layout.
import * as THREE from 'three';

export function artwork(images) {
  return images.map(image => {
    if (!image) return null;
    const tex = new THREE.Texture(image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  });
}

export function scenery({scene, mesh, shade, boxGeo, glow, std, M, T, pointLight, block, random, art, water, boat, softDot, low}) {
  const [sky, painting, silk] = art;
  const brass = std(0xb88238, {metalness:0.48, roughness:0.39, emissive:0x633009, emissiveIntensity:0.36});
  const sunlit = std(0xfcc879,{metalness:.38, roughness:.35, emissive:0xdc8726, emissiveIntensity:.36});
  const tile = std(0x273345,{metalness:.28,roughness:.46});
  const lacquer = std(0x842c23, {roughness:.55});
  const teal = std(0x18605c);
  const paper = new THREE.MeshBasicMaterial({color:new THREE.Color(2.95,1.15,.24)});
  const wick = new THREE.MeshBasicMaterial({color:new THREE.Color(4.6,2.2,.62)});
  function box(x,y,z,w,h,d,mat,parent) {
    return shade(mesh(boxGeo(w,h,d),mat,x,y,z,parent),false);
  }
  function tube(points,r,mat,parent) {
    const line = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(line,Math.max(6,points.length*2),r,6),mat,0,0,0,parent);
  }
  function turned(x,y,z,profile,mat,parent) {
    const geo = new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),16);
    return mesh(geo,mat,x,y,z,parent);
  }
  const strip = silk ? std(0xffffff,{map:silk,emissiveMap:silk,emissive:0xffbd80,emissiveIntensity:.26}) : lacquer;
  const grain = painting ? std(0xffffff,{map:painting,roughness:.96,emissiveMap:painting,emissive:0xffdeb0,emissiveIntensity:.16}) : null;

  // The sky wraps twice with mirrored sampling at the back. Direction-based UVs also
  // work for the reflection camera, keeping the distant ridge fixed as the boat moves.
  let panorama;
  if (sky) {
    sky.wrapS = THREE.MirroredRepeatWrapping;
    panorama = mesh(new THREE.SphereGeometry(205,48,24),new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,
      uniforms:{rangeMap:{value:sky},day:{value:0}},
      vertexShader:`varying vec3 ray;
        void main(){ ray = (modelMatrix * vec4(position,1.)).xyz - cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec3 ray;
        uniform sampler2D rangeMap;
        uniform float day;
        void main(){
          vec3 d=normalize(ray);
          float u=atan(d.x,-d.z)/3.14159265+.64;
          float v=asin(d.y)*1.115+.075;
          vec3 c=texture2D(rangeMap,vec2(u,v)).rgb;
          vec3 blue=mix(c*vec3(.72,.82,.96)+vec3(.008,.013,.024), vec3(.003,.008,.035), smoothstep(.82,1.25,v));
          vec3 morning=mix(c*vec3(1.5,1.35,1.18)+vec3(.115,.15,.18),vec3(.21,.46,.85), smoothstep(.52,.83,v));
          gl_FragColor=vec4(mix(blue,morning,day),1.);
        }`
    }),0,0,-12);
    panorama.renderOrder = -20;
    panorama.userData.noCull = true;
  }

  // Copper roofs built from four curved, ribbed hips with upturned eaves.
  function roof(cx,y,cz,w,d,h,roofMat) {
    const group = new THREE.Group(); scene.add(group); group.position.set(cx,y,cz);
    for (let side=0;side<4;side++) {
      const face=new THREE.Group(); group.add(face); face.rotation.y=side*Math.PI/2;
      const a=side%2?d:w, b=side%2?w:d;
      const at=(s,t)=>[s*(a-d*.91*t),h*(.08*t+.92*t*t)+.19*Math.pow(s,6)*(1-t),b-d*.91*t];
      const g=new THREE.PlaneGeometry(1,1,32,10);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++) pos.setXYZ(i,...at(pos.getX(i)*2,pos.getY(i)+.5));
      g.computeVertexNormals();
      shade(mesh(g,roofMat,0,0,0,face),false);
      const line=Array.from({length:33},(_,i)=>at(i/16-1,0));
      tube(line,.05,brass,face);
      tube(line.map(p=>[p[0],p[1]-.09,p[2]-.03]),.055,lacquer,face);
      const n=Math.round(2*a/.185);
      for(let i=0;i<n;i++){
        const path=Array.from({length:7},(_,j)=>at(i/n*2-1,j/6));
        tube(path,i ? .019 : .058,i?brass:sunlit,face);
      }
      tube([[a-.19,.18,b-.19],[a,.19,b],[a+.11,.27,b+.11],[a+.16,.49,b+.16]],.036,sunlit,face);
    }
    const length=w-d*.91;
    box(0,h,0,length*2+.1,.14,d*.21,brass,group);
    for(const x of [-length,0,length]){
      const g=turned(x,h,0,[[.13,0],[.12,.13],[.072,.18],[.12,.28],[.09,.37],[.05,.4],[0,.68]],sunlit,group);
      if(x===0)g.scale.setScalar(1.46);
    }
  }
  function lamp(x,y,z,h,lit=false) {
    const r=.36*h;
    turned(x,y,z,[[r*.72,-.5*h],[r,-.32*h],[r,.32*h],[r*.72,.5*h]],paper);
    for(const s of [-1,1]) {
      turned(x,y+s*h*.49,z,[[0,-.032],[r*.89,-.032],[r*.94,.032],[0,.032]],brass);
      for(let j=0;j<3;j++)mesh(new THREE.TorusGeometry(r+.001,.007,4,16),brass,x,y+s*h*(.1+j*.103),z).rotation.x=Math.PI/2;
    }
    box(x,y-.65*h,z,.035,.27*h,.035,lacquer);
    glow(0xff9f46,h*3,x,y,z+.04,.27);
    if(lit)pointLight(0xff9b48,2.7,4.5,x,y,z+.17);
  }
  // A lantern pavilion over the portal, between two lower watch towers.
  for(const x of [0,-10.5,10.5]){
    const central=!x, w=central?2.75:1.8, y=central?7.2:6.36;
    box(x,(y+5.44)/2,10.12,w*2,y-5.44,2.76,lacquer);
    const n=central?7:5, spacing=2*w/(n+.5);
    for(let i=0;i<n;i++) {
      const X=x+spacing*(i-(n-1)/2);
      box(X,(y+5.53)/2,11.51,spacing*.76,y-5.74,.035,M.dark);
      box(X,(y+5.53)/2,11.54,spacing*.59,y-5.88,.035,paper);
      box(X,(y+5.53)/2,11.57,.046,y-5.85,.06,M.beam);
      box(X,y-.36,11.57,spacing*.68,.06,.05,M.beam);
    }
    box(x,y-.06,10.25,w*2+.66,.21,3.25,teal);
    box(x,y+.04,10.25,w*2+1,.05,3.56,brass);
    roof(x,y+.13,10.25,w+.78,central?2.09:1.91,central?1.18:.84,central?brass:tile);
  }
  box(0,5.46,11.61,28.58,.062,.77,brass);
  box(0,4.43,11.84,28,.056,.13,brass);
  for(let i=-36;i<=36;i++){
    box(i*.38,5.29,11.89,.145,.19,.23,M.beam);
    if(i%4===0)mesh(new THREE.SphereGeometry(.076,10,8),sunlit,i*.38,4.90,11.87);
  }
  roof(0,3.64,11.67,2.38,1.22,.71,tile);
  for(const sign of [-1,1]) {
    for(const x of [sign*1.34,sign*1.92]){
      box(x,1.81,12.09,.19,3.62,.23,lacquer);
      for(const y of [.18,.28,2.92,3.04,3.37]) box(x,y,12.09,.23,.066,.26,brass);
      box(x,.09,12.09,.35,.18,.35,M.stone);
    }
    for(const a of [5.2,9.5]){
      const x=a*sign;
      box(x,3.22,11.95,1.43,.12,.31,lacquer);
      box(x,1.82,11.94,1.36,.096,.28,brass);
      for(const y of [2.31,2.78])box(x,y,11.85,.72,.046,.05,M.beam);
      glow(0xff973c,2.88,x,2.54,11.97,.16);
    }
    for(const a of [3.18,7.36,11.7]) {
      const x=a*sign;
      box(x,2.08,11.86,.59,4.15,.14,lacquer);
      mesh(new THREE.PlaneGeometry(3.28,.49),strip,x,2.08,11.942).rotation.z=Math.PI/2;
      box(x,3.84,12.15,.055,1.25,.055,M.iron);
      lamp(x,3.42,12.18,.54,a===3.18);
    }
    // Riverbank votive lights, and two stone lanterns on the path.
    for(let i=0;i<32;i++){
      const x=sign*(2.95+i*.36);
      turned(x,0,14,[[.05,0],[.064,.08],[0,.086]],brass);
      mesh(new THREE.SphereGeometry(.037,7,6),wick,x,.125,14).scale.y=1.75;
      if(i%2===0)glow(0xff8622,.48,x,.14,14,.26);
    }
    const x=sign*2.52,z=23.36;
    block(x,z,.31);
    turned(x,0,z,[[.35,0],[.35,.12],[.17,.2],[.12,.52],[.25,.62],[.25,.69],[0,.69]],M.stone);
    box(x,.84,z,.26,.34,.26,paper);
    for(const i of [-1,1])for(const j of [-1,1])box(x+i*.14,.84,z+j*.14,.032,.38,.032,M.beam);
    mesh(new THREE.CylinderGeometry(.09,.48,.21,4),tile,x,1.11,z).rotation.y=.7854;
    turned(x,1.21,z,[[.083,0],[.064,.1],[0,.17]],brass);
    glow(0xffa33b,1.75,x,.87,z+.1,.34);
    pointLight(0xffa458,2.1,4.3,x,.89,z+.28);
  }
  mesh(new THREE.PlaneGeometry(3.73,.32),strip,0,3.43,12.31);
  // A compact light moves with the boat. Its reflection comes from the water pass.
  const lampCase=mesh(new THREE.CylinderGeometry(.077,.077,.19,10),paper,-.19,.426,-.65,boat);
  for(const s of [-1,1])mesh(new THREE.CylinderGeometry(.093,.093,.023,10),M.bronze,-.19,.426+s*.101,-.65,boat);
  const boatLight=pointLight(0xffa049,1.32,3.9,0,.4,21);
  const lampGlow=glow(0xff9f35,1.1,0,0,0,.32);
  // Water's default grey scatter obscures dark reflections. Stretch ripples
  // across the current and retain the full radiance of the reflected lamps.
  water.material.fragmentShader=water.material.fragmentShader
    .replace('worldPosition.xz * size','worldPosition.xz * vec2(0.55,2.8) * size')
    .replace('0.001 + 1.0 / distance','0.004 + .52 / max(distance,1.)')
    .replace('float rf0 = 0.3;', 'float rf0 = 0.48;')
    .replace('vec3( 0.1 ) + reflectionSample * 0.9','vec3(.003,.012,.024) + reflectionSample * .84')
    .replace('sunColor * diffuseLight * 0.3','sunColor * diffuseLight * 0.035');
  water.material.uniforms.size.value=19;

  // Recessed mural panels. Continuous UV ranges keep a landscape aligned
  // across the timber uprights and the two sides of a door.
  function panel(x,y,z,angle,w,h,start,end) {
    if(!grain)return;
    const g=new THREE.Group(); scene.add(g); g.position.set(x,y,z); g.rotation.y=angle;
    box(0,0,0,w+.13,h+.13,.04,M.beam,g);
    const plane=new THREE.PlaneGeometry(w,h);
    const uv=plane.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setX(k,start+(end-start)*uv.getX(k));
    shade(mesh(plane,grain,0,0,.027,g),false);
    for(const s of [-1,1]){
      box(s*(w/2+.012),0,.043,.023,h+.05,.028,brass,g);
      box(0,s*(h/2+.012),.043,w,.024,.028,brass,g);
    }
  }
  for(const s of [-1,1]){
    panel(3.42*s,2.12,3.15,0,3.88,1.79,s<0?0:.56,s<0?.44:1);
    panel(2.5*s,2.45,-31.77,0,2.34,2.76,s<0?0:.64,s<0?.36:1);
    for(const x of [1.69,4.98]){
      box(s*x,3.15,3.54,.018,.81,.018,brass);
      lamp(s*x,2.79,3.54,.36);
    }
    for(const z of [-20.9,-29.1]){
      box(s*2.42,4.26,z,.029,1.48,.029,brass);
      lamp(s*2.42,3.48,z,.61,true);
    }
  }
  for(let i=0;i<4;i++)panel(1.414,1.91,1.24-2.8*i,-Math.PI/2,2.6,1.81,.25*(3-i),.25*(4-i));
  for (const angle of [150,210,330]) {
    const a=angle*Math.PI/180;
    panel(6.76*Math.cos(a),2.61,-25+6.76*Math.sin(a),-a-Math.PI/2,7.42,2.92,angle===210?1:0,angle===210?0:1);
  }
  // The roof silhouette repeats at the end of the walk, now in full sun.
  box(0,7.01,-72.3,5.24,.68,2.72,lacquer);
  box(0,7.29,-72.3,5.7,.14,3.14,teal);
  box(0,6.73,-72.3,5.6,.08,3.1,brass);
  mesh(new THREE.PlaneGeometry(5.24,.44),strip,0,7,-70.925);
  roof(0,7.45,-72.3,3.45,2.1,1.19,brass);
  for(const sign of [-1,1]){
    panel(sign*4.68,1.96,-71.97,0,5.34,1.76,sign<0?0:1,sign<0?1:0);
    for (const x of [1.9,3.84,6.34]){
      box(sign*x,2.95,-69.9,.024,.63,.024,M.iron);
      lamp(sign*x,2.58,-69.9,.48);
    }
    for(const z of [-58.4,-62.2,-66.05]){
      box(sign*7.7,2.95,z,.024,.63,.024,M.iron);
      lamp(sign*7.7,2.58,z,.42);
    }
  }
  // A soft ground contact shadow beneath each freestanding object.
  const contact=new THREE.MeshBasicMaterial({map:softDot,color:0x100806,transparent:true,depthWrite:false,opacity:.82});
  function foot(x,z,w,d,y=.013) {
    const pad=mesh(new THREE.PlaneGeometry(w,d),contact,x,y,z);
    pad.rotation.x=-Math.PI/2;
  }
  foot(0,8.4,2.3,4);foot(0,-25,2.25,2.25);foot(0,-41.65,3.6,3.6,.021);
  for(const s of [-1,1]){
    foot(s*4.2,4.2,2.8,2.8);foot(s*4.9,-22.2,2.6,2.6);foot(s*4.9,-27.8,2.4,2.4);
  }
  // Faceted glazing. The distant peaks return, now in daylight, through pale blue glass.
  for(let k=0;k<16;k++){
    const a=(k+.5)*Math.PI/8;
    for(const y of [.29,.36,4.54,4.62]){
      mesh(new THREE.CylinderGeometry(.173,.173,.037,16),brass,6.75*Math.cos(a),y,-42+6.75*Math.sin(a));
    }
  }
  const dust=Array.from({length:low?78:165},()=>[random()*12-6,random()*4,random()*13-31.5]);
  const coords=new THREE.Float32BufferAttribute(dust.flat(),3);
  const motes=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',coords),
    new THREE.PointsMaterial({size:.028,color:0xffca7e,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,map:softDot}));
  scene.add(motes);

  return function update(t,z) {
    if(panorama){
      panorama.visible=z>2.3||z< -32;
      panorama.material.uniforms.day.value=z<0?1:0;
    }
    if(z>9.3){
      lampCase.getWorldPosition(lampGlow.position);
      boatLight.position.copy(lampGlow.position);
      boatLight.position.y+=.14;
      boatLight.intensity=1.27+.08*Math.sin(t*5)+.04*Math.sin(t*13);
    }
    motes.visible=z< -16&&z> -35;
    if(motes.visible){
      dust.forEach(([x,y,d],i)=>coords.setXYZ(i,x+.21*Math.sin(i+t*.41),.32+(y+t*.062)%4,d+.21*Math.cos(i+t*.33)));
      coords.needsUpdate=true;
    }
  };
}
