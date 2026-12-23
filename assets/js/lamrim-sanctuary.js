// Details for the six perfections, the crystal hall and the final courtyard.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const {PI,sin,cos,pow}=Math, tau=2*PI, signs=[-1,1];
const V=(...p)=>new THREE.Vector3(...p);

export function sanctuary({scene,mesh,shade,art,T,M,seeded,low,softDot,pointLight,glow,canvasTexture},
    {group,lit,metal,arc,oval,box,turn,rim,panel,strip,shadow,clothSurface,envMap,brass,gold,bronze,oak,carved,longCarved,candle}) {
  const [,mural,brocade,wood,,silk,runner,,damask,lotus,onyx,meadow]=art;
  const rng=seeded(8329);
  const copper=metal(0xa6522e,.33),gilt=metal(0xf4c76c,.23);
  const marble=lit(0xf2e7d8,{map:onyx,bumpMap:onyx,bumpScale:.003,roughness:.32,envMap,envMapIntensity:.32});
  const jade=lit(0x196568,{map:onyx,roughness:.24,metalness:.18,envMap,envMapIntensity:.65});
  const red=lit(0xa72b1e,{map:wood,roughness:.44});
  const weave=lit(0xe5b36e,{map:brocade,roughness:.65,bumpMap:brocade,bumpScale:.003});
  const indigo=lit(0x0f2942,{map:onyx,roughness:.29,envMap,envMapIntensity:.36});
  const ochre=lit(0xffdc99,{map:silk,normalMap:T.wool.normalMap,normalScale:new THREE.Vector2(.21,.21),roughness:.54});
  const velvet=lit(0xdd896d,{map:damask,roughness:.9});
  const rimLight=new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.04,.28)});
  const trim=lit(0xffdbaa,{map:strip(brocade,4),bumpMap:brocade,bumpScale:.004});
  const silkCord=lit(0x74101a,{roughness:.42});
  const inlay=lit(0x9b642c,{metalness:.46,roughness:.32,envMap,envMapIntensity:.43});
  function frieze(g,m,x,y,z,r,h,n=48){
    return mesh(new THREE.CylinderGeometry(r,r,h,n,1,true),m,x,y,z,g);
  }
  function rosette(g,x,y,z,scale){
    const f=group(x,y,z,0,g);f.scale.setScalar(scale);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      oval(f,gold,.055*sin(a),.055*cos(a),0,.015,.034,.01).rotation.z=-a;
    }
    oval(f,jade,0,0,.008,.026,.026,.014);
  }
  function dais(g,y,r,h){
    turn(g,marble,0,y,0,[[0,0],[r,0],[r,h*.18],[r*.93,h*.24],[r*.93,h*.8],[r,h*.9],[r,h],[0,h]]);
    frieze(g,trim,0,y+h*.51,0,r*.935,h*.51);
    for(const v of [.24,.8])rim(g,gold,0,y+h*v,0,r*.94,.008);
  }
  function table(g,h){
    box(g,oak,0,h-.033,0,1.1,.081,.643,.016);
    box(g,gold,0,h-.036,0,1.103,.009,.646,.004);
    box(g,red,0,.105,0,.99,.094,.566,.012);
    panel(g,carved,0,h/2,.264,.856,h-.269);
    for(const s of signs){
      box(g,oak,s*.456,h/2,.237,.065,h-.042,.076,.01);
      box(g,gold,s*.421,h/2,.276,.009,h-.141,.013);
      box(g,gold,0,s*(h-.264)/2+h/2,.272,.86,.009,.009);
      box(g,bronze,s*.443,.04,.229,.094,.073,.079,.008);
      mesh(new THREE.PlaneGeometry(.44,h-.24),carved,s*.463,h/2,0,g).rotation.y=s*PI/2;
      candle(g,s*.438,h+.009,-.192,.78);
    }
    shadow(g,0,.014,0,1.9,1.39);
    shadow(g,0,h+.012,0,1.06,.59);
    g.userData.top=h+.014;
  }
  function greatHall(win) {
    for(const x of signs)for(const z of signs){
      const p=group(2.2*x,0,-25+2.2*z);
      shadow(p,0,.014,0,1.2,1.2);
      for(const [y,w] of [[.38,.183],[3.94,.181],[4.135,.19]]){
        frieze(p,trim,0,y,0,w,.147,24);
        for(const s of signs)rim(p,gold,0,y+.081*s,0,w,.013);
      }
      turn(p,bronze,0,.215,0,[[.228,0],[.226,.035],[.203,.049],[.19,.112],[.182,.14]]);
      for(const h of [.52,3.78])rim(p,gold,0,h,0,.177,.009);
      for(const a of [0,PI/2,PI,PI*1.5]){
        const c=group(0,0,0,a,p);
        panel(c,carved,0,4.525,.12,1.36,.197);
      }
    }
    for(let i=0;i<6;i++){
      const a=(i+.5)*PI/3;
      const g=group(6.72*cos(a),0,-25+6.72*sin(a),-PI/2-a);
      for(const s of signs){
        const door=i===1||i===4, w=door?2.78:3.9,x=s*(door?2.51:1.95);
        box(g,oak,x,.098,0,w,.154,.078,.012);
        box(g,oak,x,.862,0,w,.09,.128,.009);
        box(g,gold,x,.834,.069,w,.012,.018);
        panel(g,trim,x,.753,.025,w,.122);
        for(let k=0;k<(door?3:4);k++){
          const xx=x+(k-(door?1:1.5))*w/(door?3:4);
          box(g,oak,xx,.423,-.014,w/(door?3:4)-.036,.505,.064);
          panel(g,carved,xx,.433,.029,w/(door?3:4)-.127,.327);
        }
      }
      for(const h of [4.19,4.68]){
        box(g,oak,0,h,0,7.78,.128,.118);
        panel(g,longCarved,0,h,.063,7.78,.117);
      }
      for(const x of [-3.74,3.74])box(g,oak,x,2.54,.025,.112,3.28,.135);
      if(i===0){
        // The window occupies the left-hand bay as seen from the hall.
        const side=win.position.clone().sub(g.position).applyAxisAngle(V(0,1,0),-g.rotation.y).x<0?-1:1;
        panel(g,lit(0xf4d7b6,{map:mural}),-side*1.44,2.578,.016,4.37,2.97);
      }
    }
    for(const a of [30,150,180,210,330]){
      const angle=a*PI/180;
      pointLight(0xffdea6,5.8,5.3,4.62*cos(angle),2.58,-25+4.62*sin(angle));
    }
    const bay=group(-.26,0,0,-PI/2,win);
    for(const s of signs){
      panel(bay,carved,s*.762,1.762,.05,1.82,.126,PI/2);
      candle(bay,s*.566,.963,.029,.86);
    }
    panel(bay,carved,0,2.658,.043,1.78,.126);
    panel(bay,trim,0,2.84,.026,1.9,.102);
    const drape=lit(0xffdeaf,{map:brocade,side:THREE.DoubleSide});
    for(const s of signs){
      const geo=clothSurface(36,38,(u,v)=>[s*(.89-.252*u+.112*sin(v*PI)),.865+1.97*v,.149+.027*cos(u*23+v*.8)]);
      mesh(geo,drape,0,0,0,bay);
    }
    const g=group(0,0,-25);
    for(const [y,r] of [[.065,.566],[.152,.55],[.702,.521],[.81,.561]]){
      mesh(new THREE.CylinderGeometry(r,r,.032,6),gold,0,y,0,g);
    }
    for(let i=0;i<6;i++){
      const f=group(0,0,0,(i+.5)*PI/3,g);
      box(f,oak,0,.43,.462,.42,.47,.06,.018);
      panel(f,carved,0,.43,.497,.373,.411,PI/2);
      for(const s of signs)box(f,brass,s*.208,.43,.501,.014,.482,.017);
    }
    for(const [h,r] of [[.857,.126],[.923,.162],[1.048,.264],[1.092,.266]])rim(g,gilt,0,h,0,r,.009);
    for(let i=0;i<26;i++){
      const a=i*tau/26;
      oval(g,brass,.226*sin(a),1,.226*cos(a),.023,.073,.013).rotation.set(.68,a,0,'YXZ');
    }
    for(const s of signs){
      const handle=rim(g,brass,s*.28,1.057,0,.066,.013);
      handle.rotation.set(0,0,0);
    }
    rim(g,inlay,0,.014,0,1.893,.011);
    for(let i=0;i<3;i++)rim(g,bronze,0,.018,0,.572+.019*i,.008);
    // Translucent strands of incense smoke with a soft cross-section.
    const time={value:0},power={value:0};
    for(let i=0;i<5;i++){
      const a=i*1.26, r=i?.114:0;
      const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
        uniforms:{time,power,phase:{value:a}},
        vertexShader:`uniform float time,power,phase;varying vec2 v;
          void main(){
            v=uv;float h=uv.y;float t=time*.94+phase*.56-h*9.;
            float w=.008+h*h*(.29+.15*sin(t+h*5.));
            vec3 p=vec3(.11*h*sin(t)+.43*h*h*sin(t*.78),h*(1.65+power*1.57),h*.24*cos(t*.91));
            vec4 pt=modelViewMatrix*vec4(p,1.);
            pt.x+=w*(uv.x-.5)*2.+.127*h*sin(3.*t+.09*time);
            gl_Position=projectionMatrix*pt;}`,
        fragmentShader:`uniform float time,power,phase;varying vec2 v;
          void main(){float a=pow(sin(3.14159*v.x),2.)*(1.-smoothstep(.16,1.,v.y));
            gl_FragColor=vec4(.88,.81,.75,a*(.066+power*.134)*(.69+.31*cos(phase+v.y*16.-time*2.)));}`});
      const stream=mesh(new THREE.PlaneGeometry(1,1,1,84),mat,r*cos(a),1.49,r*sin(a),g);
      stream.frustumCulled=false;
    }
    const wind=highKite(win);
    return (t,lit)=>{wind(t);time.value=t;power.value=lit;};
  }
  function gift(g,cloth){
    const p=group(0,g.userData.top,0,.23,g);
    const main=new RoundedBoxGeometry(.436,.322,.383,6,.032);
    const attr=main.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),z=attr.getZ(i),y=attr.getY(i);
      attr.setY(i,y+(.005*sin(x*89+z*14)+.003*sin(z*60-x*17))*Math.min(1,Math.abs(y)*6));
    }
    main.computeVertexNormals();shade(mesh(main,cloth,0,.165,0,p));
    const red=new THREE.MeshPhysicalMaterial({map:damask,color:0xffc7b5,roughness:.42,sheen:.5,sheenColor:new THREE.Color(0xce6650),side:THREE.DoubleSide});
    for(let k=0;k<2;k++){
      const f=group(0,0,0,k*PI/2,p);
      box(f,red,0,.166,0,.064,.34+k*.008,k?.451:.399,.011);
      for(const s of signs)box(f,gold,s*.026,.168,0,.002,.34+k*.009,k?.453:.402,.001);
    }
    for(const s of signs){
      const loop=clothSurface(52,12,(u,v)=>{
        const a=u*tau;
        return [s*(.023+.078*(1-cos(a))),.372+.032*(1-cos(a))+.042*sin(a)+.004*sin(v*PI),.05*(v-.5)+.018*cos(a)*s];
      });
      shade(mesh(loop,red,0,0,0,p));
      const tail=clothSurface(40,9,(u,v)=>[s*(.153*u+.048*(v-.5)+.023*sin(6*u)),.358+.009*sin(u*8)-.165*pow(u,8),.21*sin(u*1.8)-.006*v]);
      shade(mesh(tail,red,0,0,0,p));
    }
    box(p,red,0,.377,0,.069,.067,.083,.025);
    rosette(p,0,.376,.043,.34);
  }

  function pine(g){
    const p=group(0,g.userData.top,0,0,g);
    const glaze=lit(0x146278,{map:onyx,roughness:.17,envMap,envMapIntensity:1.06});
    const pot=group(0,0,0,0,p);pot.scale.z=.69;
    turn(pot,glaze,0,0,0,[[0,0],[.196,0],[.196,.015],[.21,.028],[.26,.122],[.277,.129],[.277,.154],[.25,.162],[.241,.118],[0,.118]]);
    for(const [y,r] of [[.027,.212],[.142,.278]])rim(pot,gold,0,y,0,r,.004);
    oval(pot,lit(0x4c3323),0,.137,0,.247,.036,.247);
    const bark=lit(0x66402b,{map:wood,bumpMap:wood,bumpScale:.022});
    const moss=lit(0x395323,{map:onyx,roughness:.93});
    for(let i=0;i<42;i++){
      const a=i*2.4,r=.22*Math.sqrt(i/42);
      oval(pot,moss,sin(a)*r,.16,cos(a)*r,.021+rng()*.032,.01+rng()*.021,.031);
    }
    function branch(path,base,tip){
      const spine=new THREE.CatmullRomCurve3(path.map(q=>V(...q)));
      const geo=new THREE.TubeGeometry(spine,36,1,11);
      const a=geo.attributes.position;
      for(let i=0;i<a.count;i++){
        const u=geo.attributes.uv.getX(i),c=spine.getPointAt(u);
        const v=V().fromBufferAttribute(a,i).sub(c).multiplyScalar((base+(tip-base)*u)*(.93+.117*sin(i*5.24))).add(c);
        a.setXYZ(i,v.x,v.y,v.z);
      }
      geo.computeVertexNormals();shade(mesh(geo,bark,0,0,0,p));
    }
    branch([[.036,.139,0],[-.057,.259,.014],[-.049,.328,.025],[.097,.471,-.01],[.078,.55,-.008],[-.06,.644,.017],[-.074,.707,.032],[-.011,.824,0]],.055,.012);
    for(let j=0;j<6;j++)branch([[-.026,.225,0],[.07*sin(j),.177,.06*cos(j)],[.18*sin(j),.153,.119*cos(j)]],.028,.005);
    const positions=[],colors=[],color=new THREE.Color();
    for(const [x,y,z,w,x0,y0] of [[-.282,.437,.023,.186,-.047,.327],[.274,.55,.02,.171,.048,.425],[.04,.622,-.13,.19,.065,.54],[-.191,.687,.03,.165,-.003,.6],[.145,.736,.012,.14,-.078,.678],[-.036,.824,.022,.179,-.07,.706]]){
      branch([[x0,y0,0],[(x+x0)*.5,y-.069,z],[x,y,z]],.024,.006);
      for(let i=0;i<35;i++){
        const r=w*.94*Math.sqrt(rng()),a=2.4*i;
        const px=x+r*cos(a),py=y+.042-.056*r/w+.071*rng(),pz=z+.62*r*sin(a);
        if(i%4===0)arc(p,[[x,y-.023,z],[px,py-.028,pz],[px,py,pz]],.003,bark);
        for(let k=0;k<(low?32:57);k++){
          const l=.021+rng()*.049,b=k*2.4,j=rng()*.96;
          const nx=px+cos(b)*l*j,ny=py+l*(.94-j*j*.8),nz=pz+sin(b)*l*j;
          positions.push(px-.003,py,pz,px+.003,py,pz+.003,nx,ny,nz);
          color.setHSL(.228+rng()*.115,.43+rng()*.39,.045+rng()*.121);
          for(const f of [.17,.22,1.24])colors.push(color.r*f,color.g*f,color.b*f);
        }
      }
    }
    const needles=new THREE.BufferGeometry();
    needles.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    needles.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    mesh(needles,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),0,0,0,p);
  }
  function waterLily(g,x,y,z,size){
    const stem=group(x,y,z,0,g);stem.scale.setScalar(size);
    for(let k=0;k<3;k++){
      const petal=lit([0xe58398,0xffb2ae,0xffdaba][k],{side:THREE.DoubleSide,roughness:.52,emissive:0x501414,emissiveIntensity:.36});
      const geo=clothSurface(9,18,(u,v)=>{
        const w=Math.pow(Math.max(0,sin(PI*v)),.69);
        return [(u-.5)*.082*w,.012+(k*.039+.046)*v*v+.052*v+.014*(1-sin(u*PI))*w,(.178-.041*k)*v-.026*v*v];
      });
      for(let j=0;j<11;j++)mesh(geo,petal,0,.009*k,0,stem).rotation.y=j*tau/11+k*.28;
    }
    oval(stem,gold,0,.092,0,.039,.035,.039);
    for(let j=0;j<19;j++)oval(stem,ochre,.032*sin(j*2.4),.12,.032*cos(j*2.4),.004,.018,.004);
  }
  function pond(){
    const p=group(-5.5,0,-25);
    const moss=[0x485729,0x7f9438,0x33542b,0x446935].map(c=>lit(c,{map:onyx,roughness:1}));
    for(let i=0;i<240;i++){
      const a=tau*rng(),r=1.094+.154*rng(),k=.028+.087*rng();
      if(sin(a*5)>.71)continue;
      const o=oval(p,moss[i%4],r*cos(a),.189,r*sin(a),k,.021+k*.24,k*.81);o.rotation.y=a;
    }
    const leaf=lit(0x367444,{map:onyx,side:THREE.DoubleSide});
    for(let k=0;k<15;k++){
      const a=k*2.33,r=.648+.173*sin(6.9*k);
      const f=group(r*sin(a),.108+.001*k,r*cos(a),a,p);
      const shape=clothSurface(30,5,(u,v)=>[v*sin(6*u),.135*v*v*(1+.34*cos(42*u)),v*cos(6*u)]);
      const pad=mesh(shape,leaf,0,0,0,f);pad.scale.setScalar(.086+.092*rng());
    }
    waterLily(p,.13,.13,-.57,1.26);
    waterLily(p,-.56,.12,.32,.86);
    waterLily(p,.58,.12,.24,.65);
    rim(p,bronze,0,.093,0,1.268,.016);
    shadow(p,0,.013,0,3.5,3.5);
  }
  function instrument(ms,g,y,tube){
    ms.scale.setScalar(1.47);ms.rotation.y=.79;
    const noir=lit(0x131e20,{metalness:.45,roughness:.23,envMap,envMapIntensity:.46});
    const glass=lit(0x175870,{metalness:.65,roughness:.083,envMap,envMapIntensity:1.32});
    for(const [h,r] of [[.095,.024],[.109,.023],[.054,.024],[-.045,.024],[-.082,.023],[-.113,.019],[-.142,.012]])rim(tube,gilt,0,h,0,r,.003);
    turn(tube,noir,0,.124,0,[[.021,0],[.021,.018],[.029,.022],[.029,.03],[.017,.031],[.017,.023]]);
    oval(tube,glass,0,.152,0,.017,.003,.017);
    turn(ms,brass,0,.027,-.041,[[.031,0],[.031,.015],[.022,.02],[.022,.06],[.032,.064],[.03,.073],[.02,.075]]);
    box(ms,noir,0,.141,.036,.139,.016,.115,.005);
    box(ms,glass,0,.157,.042,.089,.004,.044,.001);
    for(const s of signs){
      box(ms,gold,s*.046,.158,.031,.006,.007,.075,.002);
      const knob=group(.069*s,.238,.002,0,ms);knob.rotation.z=-s*PI/2;
      turn(knob,gilt,0,0,0,[[0,-.068],[.009,-.068],[.01,-.024],[.026,-.018],[.026,0],[.022,.003],[0,.003]]);
      oval(knob,noir,0,.004,0,.017,.003,.017);
      oval(knob,brass,0,.007,0,.007,.003,.007);
      for(let k=0;k<28;k++)oval(knob,bronze,.026*sin(k*tau/28),-.009,.026*cos(k*tau/28),.001,.009,.001);
    }
    const mirror=group(0,.076,.041,0,ms);mirror.rotation.x=.54;
    rim(mirror,gold,0,0,0,.036,.004);
    oval(mirror,glass,0,0,0,.036,.003,.036);
    arc(ms,[[0,.025,-.05],[0,.206,-.109],[0,.315,-.056],[0,.324,.031]],.012,gold);
    shadow(g,-.117,y+.004,0,.59,.44);
  }
  function jewel(gem,x,z){
    const f=group(x,0,z);
    shadow(f,0,.017,0,1.36,1.36);
    for(const [h,r] of [[.092,.296],[.18,.196],[.218,.183],[.76,.168],[.853,.204],[.946,.272]])rim(f,gold,0,h,0,r,.012);
    frieze(f,trim,0,.917,0,.263,.047);
    for(let i=0;i<18;i++){
      const p=group(0,0,0,i*tau/18,f);
      oval(p,inlay,0,.49,.157,.009,.276,.009);
      oval(p,jade,0,.813,.182,.018,.032,.009);
    }
    rim(f,gold,0,1.012,0,.166,.005);
    // Offset alternate rings to break up the crown and pavilion into triangular facets.
    const geo=gem.children[0].geometry,attr=geo.attributes.position;
    for(let i=0;i<attr.count;i++){
      const v=V().fromBufferAttribute(attr,i);
      if(v.y>.025 || v.y===0)v.applyAxisAngle(V(0,1,0),PI/16);
      attr.setXYZ(i,...v.toArray());
    }
    geo.computeVertexNormals();
    gem.scale.setScalar(1.33);gem.position.y=1.192;
    const mat=gem.userData.mat;
    mat.color.set(0x8fd1f3);mat.metalness=.93;mat.envMapIntensity=1.5;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 incident=-normalize(vViewPosition);
        vec3 D=refract(incident,normal,.414);
        vec3 b=reflect(D,normalize(vec3(-normal.x,-normal.y,abs(normal.z))));
        vec3 k=inverseTransformDirection(b,viewMatrix);
        vec3 tint=vec3(.055,.15,.27);
        for(int i=0;i<3;i++){
          float d=float(i)-1.;
          vec3 ray=normalize(k+normal*d*.042);
          vec3 incoming=textureCubeUV(envMap,ray,.025).rgb;
          tint[i]+=incoming[i]*2.7+.42*pow(abs(sin(19.*ray.y+3.*ray.x)),13.);
        }
        outgoingLight=outgoingLight*.29+tint*(.24+1.5*smoothstep(.27,.91,abs(sin(k.x*12.+k.y*8.))));
        #include <opaque_fragment>`);
    };
  }

  function highKite(win){
    if(!meadow||win.userData.views3d)return ()=>{};   // the 3D meadow has a kite of its own
    // Slim bamboo spars, a curved paper sail and a free fluttering tail in front
    // of the distant meadow. They stay outside the depth of the window reveal.
    const air=group(.41,0,0,-PI/2,win);
    air.userData.noCull=true;
    const k=group(.215,2.31,0,0,air);
    const crimson=new THREE.MeshBasicMaterial({color:0xb41a25,side:THREE.DoubleSide});
    const paper=new THREE.MeshBasicMaterial({color:0xffb346,side:THREE.DoubleSide});
    for(const s of signs){
      const sail=clothSurface(7,14,(u,v)=>[s*.071*u*Math.max(.0,v<.64?v/.64:(1-v)/.36),.195*v-.116,.013*sin(u*PI)*sin(v*PI)]);
      mesh(sail,s===1?crimson:paper,0,0,0,k);
    }
    const tail=mesh(new THREE.PlaneGeometry(.009,.16,1,17),crimson,0,-.194,0,k);
    const cord=mesh(new THREE.PlaneGeometry(.002,1),new THREE.MeshBasicMaterial({color:0xffedcf,side:THREE.DoubleSide,transparent:true,opacity:.71}),0,0,-.004,air);
    return t=>{
      k.position.x=.238+.076*sin(t*.89);
      k.position.y=2.32+.037*sin(t*1.33);
      k.rotation.z=-.24+.19*cos(t*.74);
      const p=tail.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=1-tail.geometry.attributes.uv.getY(i);
        p.setX(i,(i%2-.5)*.012+.04*v*sin(9*v-t*4.7));
      }
      p.needsUpdate=true;
      const dx=k.position.x+.061,dy=k.position.y-1.66;
      cord.position.set(-.061+dx*.5,1.66+dy*.5,-.007);
      cord.rotation.z=-Math.atan2(dx,dy);cord.scale.y=Math.hypot(dx,dy);
    };
  }

  function palace(){
    const hall=group(0,0,-42);
    const lapis=lit(0x285977,{map:onyx,roughness:.32,envMap,envMapIntensity:.34});
    const pearl=lit(0xfaf0df,{map:onyx,roughness:.29,emissive:0x37332d});
    const rays=new THREE.MeshBasicMaterial({color:0xbce6ff,side:THREE.DoubleSide,transparent:true,opacity:.19,depthWrite:false});
    const AR=1.3;                          // the arches reach the column's axis
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      const g=group(6.49*cos(a),0,6.49*sin(a),-PI/2-a,hall);
      const col=group(6.75*cos(a+PI/16),0,6.75*sin(a+PI/16),-PI/2-a-PI/16,hall);
      const door=i===4||i===12;
      for(const [y,r,h] of [[.1,.242,.075],[.53,.149,.195],[4.31,.146,.245],[4.69,.212,.069]]){
        frieze(col,lapis,0,y,0,r,h);
        for(const s of signs)rim(col,gilt,0,y+s*h*.5,0,r+.002,.009);
      }
      for(let j=0;j<9;j++){
        const b=j*tau/9;
        const f=group(0,0,0,b,col);
        oval(f,gilt,0,.596,.149,.017,.148,.009);
        oval(f,pearl,0,4.46,.152,.054,.182,.05).rotation.x=.28;
        oval(f,gold,0,4.38,.192,.015,.095,.012).rotation.x=.23;
      }
      shadow(col,0,.014,0,.96,.96);
      // An impost on each column: the arches of both bays spring from it, so no rib ends in mid-air.
      turn(col,pearl,0,3.02,0,[[.134,0],[.15,.05],[.215,.17],[.215,.2],[0,.2]]);
      frieze(col,lapis,0,3.3,0,.2,.16);
      for(const y of [3.22,3.38])rim(col,gilt,0,y,0,.203,.011);
      turn(col,pearl,0,3.38,0,[[.2,0],[.2,.03],[.15,.1],[.136,.16],[0,.16]]);
      // Pointed arches above unobstructed mountain views, with slim mouldings on the inner edge.
      for(const s of signs){
        for(const [r,d,m] of [[AR,.055,pearl],[AR-.062,.014,gilt],[AR-.09,.012,lapis]]){
          const path=[];
          for(let j=0;j<=16;j++){
            const v=j/16;
            path.push([s*r*(1-v*v),3.27+1.34*(v*.85+.15*pow(v,4)),.053-.1*(1-v)*(1-v)]);
          }
          arc(g,path,d,m);
        }
        const fan=clothSurface(16,10,(u,v)=>[s*Math.min(1.16,AR*(1-u*u)),3.27+1.34*(u*.85+.15*pow(u,4))+v*(1.56-1.34*(u*.85+.15*pow(u,4))),.035]);
        mesh(fan,rays,0,0,0,g);
        for(let k=0;k<4;k++){
          const u=.23+.17*k, h=3.27+1.34*(u*.85+.15*pow(u,4));
          box(g,gilt,s*AR*(1-u*u),(4.8+h)/2,.053,.017,4.8-h,.017);
        }
      }
      oval(g,gilt,0,4.613,.057,.07,.115,.046);
      oval(g,jade,0,4.613,.098,.042,.06,.019);
      box(g,marble,0,4.829,.034,2.58,.143,.11);
      box(g,gold,0,4.754,.067,2.56,.019,.052);
      if(!door){
        for(const [h,d,m] of [[.084,.092,marble],[.394,.048,inlay],[.441,.04,pearl],[.481,.018,gold]])box(g,m,0,h,.077,2.492,d,.084);
        box(g,lapis,0,.23,.049,2.489,.208,.032);
        for(let j=-3;j<=3;j++){
          const x=j*.341;
          const diamond=box(g,gold,x,.234,.077,.104,.104,.008);
          diamond.rotation.z=.785;
          oval(g,pearl,x,.234,.086,.038,.038,.014);
        }
      }
      const b=group(0,0,0,a,hall);
      for(const s of signs)arc(b,[[0,.008,2.27],[.32*s,.008,2.94],[.61*s,.008,3.68],[.464*s,.008,4.34],[0,.008,5.1]],.011,inlay);
      const stone=mesh(new THREE.OctahedronGeometry(.112),lapis,0,.006,4.62,b);
      stone.scale.set(.81,.066,1.72);
      const crown=group(0,0,0,a,hall);
      arc(crown,[[0,8.47,0],[.36,8.35,1.42],[.72,8.11,2.39],[.76,7.7,3.85],[0,7.02,5.4]],.024,gold);
    }
    for(const [y,r] of [[4.965,6.55],[5.23,6.616],[6.98,5.55],[7.04,5.483],[8.28,2.13]])rim(hall,gilt,0,y,0,r,.033);
    for(const r of [1.125,1.16,2.24,2.32,5.14,5.22,5.244,6.13,6.15]){
      const m=mesh(new THREE.RingGeometry(r-.012,r+.012,160),r===2.32||r===5.14?lapis:inlay,0,.006,0,hall);
      m.rotation.x=-PI/2;
    }
    // Embroidered cushion seams and contact shading.
    for(const deg of [0,30,60,120,150,180]){
      const a=deg*PI/180,seat=group(1.75*cos(a),0,.4+1.75*sin(a),0,hall);
      shadow(seat,0,.022,0,1.26,1.26);
      frieze(seat,trim,0,.087,0,.299,.081);
      for(const y of [.044,.132])rim(seat,ochre,0,y,0,.299,.006);
      rim(seat,velvet,0,.176,0,.247,.006);
      oval(seat,velvet,0,.207,0,.026,.008,.026);
    }
    const throne=group(0,0,.4,0,hall);
    const floor=mesh(new THREE.CircleGeometry(1.073,96),lit(0xe8b388,{map:lotus}),0,.012,0,throne);
    floor.rotation.x=-PI/2;
    for(const [y,w] of [[.151,1.33],[.558,1.24],[.651,1.338]]){
      box(throne,marble,0,y,0,w,.052,w-.146,.012);
      box(throne,gold,0,y+.024,0,w+.01,.017,w-.132,.006);
    }
    panel(throne,carved,0,.358,.548,1.131,.342);
    panel(throne,weave,0,.75,.476,1.041,.092);
    for(const s of signs){
      const side=group(s*.605,0,0,s*PI/2,throne);
      panel(side,carved,0,.35,.009,.98,.326);
      turn(throne,gold,s*.596,.68,-.526,[[0,0],[.055,0],[.046,.07],[.038,.61],[.062,.68],[.024,.726],[0,.778]]);
      oval(throne,gilt,s*.596,1.46,-.526,.047,.08,.047);
      panel(throne,weave,s*.457,1.059,-.489,.145,.686);
    }
    panel(throne,velvet,0,1.085,-.48,.76,.542);
    box(throne,gold,0,1.431,-.547,1.34,.033,.15,.01);
    for(let i=0;i<2;i++)pointLight(0xffda9e,2.6,5,2.1*(i?1:-1),2.4,-40.25);
    shadow(hall,0,.023,-1.6,2.6,2.6);
    frieze(hall,lapis,0,.116,-1.6,.796,.105);
    for(const y of [.067,.175])rim(hall,gold,0,y,-1.6,.799,.009);
  }

  function scripture(){
    const g=group(-4.1,0,-40.9,Math.atan2(1.5,.9));
    const ash=lit(0xd2aa79,{map:wood,envMap,envMapIntensity:.3,roughness:.45});
    const page=lit(0xd1ad79,{map:onyx,roughness:.81});
    shadow(g,0,.018,0,2.26,1.67);
    for(const s of signs)for(const n of signs){
      const f=group(s*.47,0,n*.228,0,g);
      turn(f,ash,0,0,0,[[0,0],[.063,0],[.065,.024],[.04,.046],[.034,.084],[.054,.127],[.03,.177],[.033,.481],[.061,.541],[.047,.575],[.044,.645]]);
      for(const y of [.052,.148,.509,.598])rim(f,brass,0,y,0,.043,.006);
      shadow(f,0,.017,0,.28,.28);
    }
    box(g,ash,0,.676,0,1.06,.156,.551,.013);
    panel(g,carved,0,.681,.28,.927,.116);
    box(g,ash,0,.786,0,1.178,.083,.647,.016);
    box(g,brass,0,.764,0,1.18,.008,.65,.004);
    panel(g,weave,0,.832,0,1.02,.48).rotation.x=-PI/2;
    shadow(g,0,.837,0,1.08,.61);
    const book=group(0,.839,0,-.05,g);
    for(const y of [.016,.168]){
      box(book,oak,0,y,0,.788,.031,.312,.006);
      box(book,gold,0,y-.002,0,.79,.004,.314,.002);
    }
    box(book,page,0,.092,0,.748,.124,.281,.007);
    for(let i=0;i<21;i++){
      const w=.747+.011*rng();
      box(book,i%4? page:inlay,0,.038+.0054*i,0,w,.0017,.281+.011*rng());
    }
    for(const s of signs){
      const panel=group(s*.258,0,0,0,book);
      box(panel,ochre,0,.096,0,.216,.194,.329,.012);
      for(const n of signs)box(panel,gilt,.094*n,.097,0,.003,.198,.333,.001);
      for(let k=-1;k<=1;k++){
        const x=s*.241+k*.009;
        arc(book,[[x,.008,-.158],[x,.022,-.171],[x,.173,-.171],[x,.198,-.158],[x,.199,.001],[x,.198,.157],[x,.179,.171],[x,.025,.171],[x,.005,.156]],.0048,silkCord);
      }
    }
    panel(book,weave,0,.186,0,.296,.284).rotation.x=-PI/2;
    for(const s of signs){
      arc(book,[[.24*s,.207,0],[.172*s,.204,.008],[0,.205,.018]],.005,silkCord);
      arc(book,[[0,.21,0],[.06*s,.219,-.063],[.104*s,.213,-.028],[0,.21,.004],[.09*s,.209,.09],[.102*s,.191,.166],[.11*s,.126,.178]],.005,silkCord);
      oval(book,gold,.11*s,.134,.178,.012,.015,.012);
      for(let i=-3;i<=3;i++)arc(book,[[.11*s,.123,.18],[.11*s+i*.004,.072,.18+sin(i)*.006]],.003,silkCord);
    }
    oval(book,jade,0,.213,.014,.024,.014,.019);
    pointLight(0xffe2ad,1.3,3,-3.4,2.26,-40.54);
  }
  function altar(g,flames){
    for(const y of [.079,.438,1.474,1.592]){
      box(g,marble,0,y,0,2.59,.103,.746,.018);
      box(g,gilt,0,y-.048,0,2.573,.022,.747,.008);
    }
    for(let i=0;i<=4;i++){
      const x=-1.15+i*.575;
      turn(g,marble,x,.51,.233,[[0,0],[.082,0],[.082,.035],[.052,.074],[.04,.116],[.039,.548],[.057,.609],[.073,.622],[.072,.659],[0,.667]]);
      for(const y of [.562,.622,1.051,1.136])rim(g,gilt,x,y,.233,.062,.009);
      box(g,gold,x,.262,.314,.019,.24,.016);
    }
    const inner=lit(0x174152,{map:onyx,roughness:.26,envMap,envMapIntensity:.56});
    for(let i=0;i<4;i++){
      const x=-.8625+i*.575;
      box(g,inner,x,.965,-.157,.477,.905,.044,.018);
      for(const r of [.175,.192,.238]){
        mesh(new THREE.TorusGeometry(r,.006,6,48),gold,x,.963,-.124,g);
      }
      for(let j=0;j<20;j++){
        const a=j*tau/20;
        oval(g,brass,x+.208*sin(a),.963+.208*cos(a),-.126,.008,.016,.006).rotation.z=-a;
      }
      for(const r of [.204,.262]){
        mesh(new THREE.TorusGeometry(r,.011,8,36,PI),gilt,x,1.17,.293,g);
      }
      box(g,indigo,x,.267,.305,.531,.245,.023,.016);
      panel(g,carved,x,.267,.323,.472,.206);
      rosette(g,x,1.459,.38,.61);
      const bowl=group(x,.506,.029,0,g);
      turn(bowl,brass,0,0,0,[[0,0],[.124,0],[.128,.018],[.107,.047],[.06,.058],[.043,.101],[.068,.127],[.042,.15],[.061,.177],[.119,.205],[.146,.267],[.142,.283],[.125,.284],[0,.229]]);
      for(const [y,r] of [[.032,.12],[.121,.068],[.215,.125],[.261,.146],[.283,.142]])rim(bowl,gilt,0,y,0,r,.005);
      oval(bowl,rimLight,0,.275,0,.124,.006,.124);
      const flame=turn(bowl,new THREE.MeshBasicMaterial({color:new THREE.Color(6,2.8,.49)}),0,.276,0,[[0,0],[.017,.006],[.021,.018],[.015,.046],[.004,.082],[0,.104]],16);
      flames.push(flame);
      glow(0xffad41,.62,5.836,.856,-42+x,.38);
      glow(0xffc167,.249,5.835,.854,-42+x,.69);
      shadow(g,x,.512,.029,.436,.403);
    }
    shadow(g,0,.014,0,3.56,1.61);
  }
  function threshold(){
    const ice=lit(0x8fbed6,{map:onyx,metalness:.31,envMap,envMapIntensity:.82,roughness:.13});
    for(const [index,z] of [-45.5,-47.3].entries()){
      const g=group(0,0,z);
      for(const s of signs){
        const p=group(.852*s,0,0,0,g);
        dais(p,0,.199,.171);
        for(const y of [.238,1.906])frieze(p,gold,0,y,0,.115,.058);
        for(const sign of signs)box(p,index?rimLight:gilt,sign*.08,1.074,.081,.015,1.701,.021);
        if(!index){
          box(p,ice,0,1.076,-.038,.103,1.688,.06);
          for(let j=0;j<12;j++){
            const geo=new THREE.OctahedronGeometry(.064);
            mesh(geo,j%2?ice:marble,0,.326+.137*j,.077,p).scale.set(.751,1,.38);
          }
        }
      }
      for(const r of [.757,.935]){
        mesh(new THREE.TorusGeometry(r,.016,10,64,PI),index?rimLight:gilt,0,2,.055,g);
      }
      for(let i=0;i<=24;i++){
        const a=i*PI/24;
        const stone=mesh(new THREE.OctahedronGeometry(.093),index?rimLight:(i%2?ice:marble),.85*cos(a),2+.85*sin(a),.018,g);
        stone.rotation.z=a;stone.scale.set(1,.63,.8);
      }
      for(const s of signs)rosette(g,s*.852,1.907,.118,1);
    }
    // Raised sill and continuous paving between the arch and courtyard.
    for(const [z,len] of [[-33.755,3.4],[-50.54,3.99]]){
      const g=group(0,0,z);
      box(g,marble,0,-.053,0,1.708,.11,len);
      panel(g,lit(0xefd3ae,{map:runner}),0,.011,0,1.023,len).rotation.x=-PI/2;
      const w=z< -40?.815:1.113;
      for(const s of signs){
        box(g,oak,s*w,.317,0,.057,.633,len);
        box(g,gold,s*w,.646,0,.081,.026,len);
        const p=group(w*s,0,0,-PI/2*s,g);
        panel(p,weave,0,2.632,.04,len,.27);
        for(const k of signs)box(p,oak,k*len*.37,1.49,.058,.101,2.98,.081);
      }
      for(const n of signs){
        box(g,oak,0,2.8,n*len*.37,w*2,.111,.11);
        box(g,gold,0,2.721,n*len*.37,w*2,.021,.107);
      }
      pointLight(0xffd8a1,3.35,5,0,2.238,z);
    }
  }

  function vesture(g){
    const ruby=lit(0xe59784,{map:damask,roughness:.82,side:THREE.DoubleSide});
    const flesh=lit(0xa66443);
    const collar=ochre.clone();collar.side=THREE.DoubleSide;
    for(let k=0;k<5;k++){
      const lower=k>1;
      const part=clothSurface(52,12,(u,v)=>{
        const a=PI*(u-.5),q=cos(a);
        const r=.239+.013*k+.009*sin(v*PI);
        return [sin(a)*r,.609+.092*v-.039*k-.083*q+(lower?-.137:.063)*sin(a),r*.85*q+.027];
      });
      shade(mesh(part,lower?ruby:collar,0,0,0,g));
    }
    for(const s of signs){
      oval(g,flesh,.026*s,.253+s*.014,.241,.075,.022,.043);
      oval(g,flesh,.023*s,.289,.241,.028,.011,.016).rotation.z=-s*.38;
      const knee=oval(g,ruby,.212*s,.132,.079,.218,.114,.247);
      knee.rotation.y=s*.35;
      for(let i=0;i<3;i++)arc(g,[[.398*s,.097,.116],[.281*s,.16-i*.028,.291],[.123*s,.172-i*.036,.361],[0,.16-i*.034,.377]],.018,ruby);
    }
    const lap=clothSurface(48,20,(u,v)=>{
      const a=(u-.5)*PI;
      return [sin(a)*.425,.039+.195*v-.032*cos(a),.088+cos(a)*(.26+.011*sin(46*u+4*v)+.04*sin(PI*v))];
    });
    shade(mesh(lap,ruby,0,0,0,g));
  }

  const wheelSkin=lit(0xffcb79,{map:strip(art[4],2),bumpMap:strip(art[4],2),bumpScale:.021,metalness:.32,roughness:.4,envMap,envMapIntensity:.47,emissive:0x491900,emissiveMap:art[4],emissiveIntensity:1.4});
  function wheel(g){
    g.userData.noCull=true;
    frieze(g,wheelSkin,0,.225,0,.174,.24);
    for(const y of [.043,.111,.34,.408])rim(g,gilt,0,y,0,.17,.006);
    for(const y of [.069,.38])frieze(g,copper,0,y,0,.171,.044);
    for(const s of signs){
      const bead=oval(g,jade,s*.174,.222,0,.018,.035,.035);
      const edge=rim(g,gold,s*.178,.222,0,.036,.006);edge.rotation.z=PI/2;
    }
  }
  function petalTree(p,tips){
    const planter=group(p[0],0,p[1]);
    shadow(planter,0,.015,0,3.55,3.55);
    for(let i=0;i<4;i++){
      const side=group(0,0,0,i*PI/2,planter);
      panel(side,carved,0,.332,.764,1.323,.333);
      for(const y of [.124,.543])box(side,bronze,0,y,.76,1.52,.025,.03);
    }
    const moss=lit(0x476d28,{map:onyx});
    for(let i=0;i<47;i++){
      const a=i*2.39,r=.71*Math.sqrt(i/47);
      oval(planter,moss,r*sin(a),.67,r*cos(a),.132,.057+rng()*.085,.106);
    }
    const count=low?88:177;
    const petal=new THREE.SphereGeometry(1,6,4);
    const blooms=new THREE.InstancedMesh(petal,lit(0xffd1dd,{emissive:0x731e20,emissiveIntensity:.26}),tips.length*count);
    const m=new THREE.Object3D(),color=new THREE.Color();
    let index=0;
    for(const q of tips){
      for(let j=0;j<count;j++){
        const a=rng()*tau,r=Math.sqrt(rng())*.94;
        const y=(rng()-.37)*(.9-.4*r);
        m.position.copy(q).add(V(sin(a)*r,y,cos(a)*r));
        m.rotation.set(rng()*PI,rng()*PI,rng()*PI);
        m.scale.setScalar(.016+.042*rng());m.scale.y*=.71;m.updateMatrix();
        blooms.setMatrixAt(index,m.matrix);
        blooms.setColorAt(index++,color.setRGB(1,.35+.6*rng(),.45+.5*rng()));
      }
    }
    blooms.receiveShadow=true;scene.add(blooms);
  }
  function courtyard(water,points){
    const court=group(0,0,-62);
    const pale=lit(0xe0c39b,{map:onyx,bumpMap:onyx,bumpScale:.017,envMap,envMapIntensity:.27,roughness:.58});
    const stone=lit(0x728b86,{map:onyx,roughness:.42});
    const reed=lit(0x346d42,{map:onyx,side:THREE.DoubleSide});
    const border=lit(0xedbf81,{map:strip(art[4],10),bumpMap:strip(art[4],10),bumpScale:.03,roughness:.32,metalness:.27,envMap,envMapIntensity:.41});
    for(const [x,z] of points){
      const c=group(x,0,z);
      shadow(c,0,.132,0,.974,.834);
      for(const y of [.32,2.792]){
        frieze(c,trim,0,y,0,.162,.198,12);
        for(const s of signs)rim(c,brass,0,y+.106*s,0,.16,.014);
      }
    }
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      const b=group(sin(a)*7.6,0,cos(a)*7.55-.25,PI+a,court);
      panel(b,border,0,3.326,.153,15.46,.241);
      for(const y of [3.19,3.468,3.68,4.053])box(b,gold,0,y,.122,15.32,.029,.063);
      for(let j=-7;j<=7;j++){
        box(b,oak,j,3.864,.121,.043,.348,.041);
        if(j<7)oval(b,gilt,j+.5,3.866,.135,.055,.055,.019);
      }
      panel(b,border,0,6.012,-2.21,19.8,.273);
      box(b,gold,0,6.472,-2.23,20.2,.045,.221);
    }
    for(const s of signs){
      const gallery=group(s*9.8,0,-.2,-s*PI/2,court);
      for(const h of [.816,1.422]){
        box(gallery,oak,0,h,0,13.64,.115,.39,.021);
        panel(gallery,border,0,h,.203,13.59,.093);
      }
      for(let i=0;i<17;i++){
        const x=(i-8)*.8;
        box(gallery,oak,x,1.126,-.095,.092,.634,.131,.009);
        box(gallery,brass,x,1.121,-.032,.021,.555,.022);
      }
      for(const z of [-58.4,-62.2,-66.05])pointLight(0xffc27a,4.7,5.4,s*8.483,2.55,z);
      pointLight(0xffce84,5.2,5.5,s*3.2,2.72,-70.2);
    }
    // Stone coping and a carved frieze under the raised lip of the fountain.
    for(const [y,r,t,m] of [[.095,2.284,.027,bronze],[.149,2.272,.014,gold],[.492,2.251,.012,gold],[.53,2.263,.027,bronze],[.612,2.16,.014,gold],[.61,1.979,.016,bronze],[.566,1.876,.017,stone]]){
      rim(court,m,0,y,0,r,t);
    }
    frieze(court,border,0,.32,0,2.284,.315,112);
    turn(court,pale,0,0,0,[[2.308,.519],[2.307,.558],[2.246,.609],[2.228,.632],[1.919,.632],[1.846,.556],[1.844,.406]],108);
    for(const r of [1.963,2.182])rim(court,inlay,0,.63,0,r,.008);
    for(let i=0;i<36;i++){
      const p=group(0,0,0,tau*i/36,court);
      box(p,stone,0,.633,2.067,.005,.003,.311);
      oval(p,jade,0,.634,2.074,.022,.005,.046);
    }
    // Foliated stem, two tiers of overlapping carved petals and a small spring.
    dais(court,.456,.362,.173);
    turn(court,stone,0,0,0,[[.279,.57],[.277,.67],[.192,.77],[.162,.925],[.166,1.204],[.21,1.29],[.254,1.345],[.311,1.433],[.352,1.53]]);
    for(const [r,h] of [[.26,.69],[.196,.776],[.18,1.218],[.259,1.356],[.303,1.415],[.626,1.742]])rim(court,gilt,0,h,0,r,.015);
    for(let k=0;k<16;k++){
      const p=group(0,0,0,k*tau/16,court);
      oval(p,gold,0,1.014,.165,.014,.224,.017);
    }
    for(let k=0;k<2;k++){
      const shape=clothSurface(13,20,(u,v)=>{
        const b=Math.max(sin(PI*v),0)**.67,edge=sin(PI*u);
        return [(u-.5)*(.24+.057*k)*b,1.347+.071*k+.327*v*v+.056*v-.035*b*edge,.14+.121*k+v*.397+.087*b*edge];
      });
      const mat=(k?pale:stone).clone();mat.side=THREE.DoubleSide;
      for(let i=0;i<16;i++){
        const p=group(0,0,0,(i+k*.5)*tau/16,court);
        shade(mesh(shape,mat,0,0,0,p));
      }
    }
    waterLily(court,0,1.726,0,1.41);
    for(const [x,z,sc] of [[-1.32,.53,1.04],[1.12,-.892,1.27],[-.4,-1.445,.83]]){
      for(let j=0;j<5;j++){
        const a=j*2.424,t=.106+.082*rng();
        const leaf=mesh(new THREE.CircleGeometry(t,36,.21,6.045),reed,x+sin(a)*.245,.473+j*.002,z+cos(a)*.245,court);
        leaf.rotation.set(-PI/2,.017,a);
      }
      waterLily(court,x,.482,z,sc);
    }
    // A ballistic sheet broken into rivulets. v is elapsed fall time normalised
    // to the 1.29 m drop. The flow thins as the vertical velocity increases.
    const seconds={value:0};
    const liquid=new THREE.ShaderMaterial({
      uniforms:{seconds},transparent:true,side:THREE.DoubleSide,depthWrite:false,
      vertexShader:`uniform float seconds;varying vec2 st;varying float face;
        void main(){
          st=uv;float a=uv.x*6.2831853,t=uv.y;
          float wave=.011*sin(32.*a+1.7*seconds)+.018*sin(16.*a);
          float r=.622+(.348+wave+.046*sin(a*5.))*t+.009*t*sin(33.*t-14.*seconds+21.*a);
          vec3 p=vec3(sin(a)*r,1.756-1.298*t*t,r*cos(a));
          vec3 n=vec3(sin(a),.146/max(.016,t),cos(a));
          face=abs(dot(normalize(n),normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz)));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`uniform float seconds;varying vec2 st;varying float face;
        void main(){
          float x=st.x*100.531,t=st.y,s=seconds-0.514*t;
          float a=x+.068*sin(x*4.+s*5.)+.12*t*sin(s*9.+x*2.);
          float f=sin(4.*a+s*5.)+.5*cos(11.*a-9.*s)+.3*sin(14.*a+34.*s);
          float flow=smoothstep(-.84,-.31,cos(a)-.56*sqrt(t)+.19*f);
          float shine=pow(max(.0,.61*f),6.)+pow(1.-face,3.)*.45;
          float rim=1.-smoothstep(.01,.13,t);
          vec3 c=mix(vec3(.085,.223,.248),vec3(.61,.86,1.),.5+.24*f)+shine*2.9+rim*.49;
          gl_FragColor=vec4(c,flow*(.235+.37*shine+.18*rim+.085*f)*(1.-.23*t));}`
    });
    const cascade=mesh(new THREE.PlaneGeometry(2.3,2,192,36),liquid,0,0,0,court);
    cascade.frustumCulled=false;
    const foam=new THREE.BufferGeometry();
    const count=low?300:810,pos=new Float32Array(count*3);
    foam.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const bubbles=new THREE.Points(foam,new THREE.PointsMaterial({color:0xc3ecf4,size:.039,map:softDot,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));
    bubbles.frustumCulled=false;court.add(bubbles);
    water.material.fragmentShader=water.material.fragmentShader.replace('float rf0 = 0.3;', 'float rf0 = 0.16;')
      .replace('sunColor * diffuseLight * 0.3','sunColor * diffuseLight * 0.082')
      .replace('vec3( 0.1 ) + reflectionSample * 0.9','vec3(.016,.08,.084) + reflectionSample * .67')
      .replace('vec3 scatter =',`float radial=length(worldPosition.xz-vec2(.0,-62.));
        float ripples=sin(radial*56.-time*13.+.67*sin(14.*worldPosition.z+time));
        reflectionSample+=vec3(.24,.36,.38)*pow(max(.0,ripples),9.)*exp(-pow(abs(radial-1.)*3.4,2.));
        vec3 scatter =`);
    return t=>{
      seconds.value=t;
      for(let i=0;i<count;i++){
        const u=(i*.3748+t*(2.17+sin(i)*.68))%1;
        const a=tau*(i%16)/16+.106*sin(i*5.78);
        const r=.948+.052*sin(5*a)+.061*cos(7.8*i)+u*.155;
        pos[i*3]=r*sin(a);pos[i*3+1]=.464+(.107+.088*sin(i))*4*u*(1-u);pos[i*3+2]=r*cos(a);
      }
      foam.attributes.position.needsUpdate=true;
    };
  }


  return {table,greatHall,gift,pine,pond,instrument,jewel,marble,indigo,vesture,palace,scripture,altar,threshold,courtyard,wheel,petalTree};
}
