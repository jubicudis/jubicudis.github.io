// The breakfast subject is actual geometry in Violet's existing scene, not a
// separate canvas or a claim about PA-000's physical optical output.
export function createCausalVisuals(T,scene){
  const root=new T.Group();root.name='breakfast-egg';root.visible=false;scene.add(root);
  const light={value:1};
  // Deliberately scoped illumination of this thought experiment. The presenter
  // is not in the represented room. No room-light change alters Violet.
  const materials=[];
  function material(color){
    const m=new T.ShaderMaterial({
      uniforms:{surface:{value:new T.Color(color)},illumination:light},
      vertexShader:'varying vec3 n; void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform vec3 surface; uniform float illumination; varying vec3 n; void main(){float d=.36+.64*max(0.0,dot(normalize(n),normalize(vec3(-.5,.8,1.))));gl_FragColor=vec4(surface*d*illumination,1.0); #include <colorspace_fragment>\n }'.replace('; #include',';\n #include'),
      side:T.DoubleSide
    });materials.push(m);return m;
  }
  const shell=material(0xf5e3cc),interior=material(0xe1c4a6),bowlMat=material(0x8bacc5),
    tableMat=material(0x4f3832),whiteMat=material(0xf4f3de),yolkMat=material(0xf5b526);
  function mesh(geometry,mat,parent,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  // Real room surfaces retain their geometry even when the modeled light is absent.
  const wall=mesh(new T.BoxGeometry(3.9,2.05,.10),material(0x353b4f),root,0,.47,-.92);
  const table=mesh(new T.BoxGeometry(3.7,.14,2.1),tableMat,root,0,-.48,0);
  table.rotation.x=.18;
  const points=[[0,0],[.48,0],[.68,.05],[.83,.18],[.96,.32],[1,.41],[.96,.44],[.9,.37],[.76,.22],[.57,.10],[0,.08]].map(p=>new T.Vector2(...p));
  const bowl=mesh(new T.LatheGeometry(points,64),bowlMat,root,.20,-.42,.05);
  bowl.rotation.x=.36;
  // Two genuine shell volumes meeting at the same rim. Opened they acquire
  // independently visible positions; the contents occupy the original bowl.
  function shellHalf(top){
    const g=new T.SphereGeometry(1,48,24,0,Math.PI*2,top?0:Math.PI/2,Math.PI/2);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const taper=1-.14*y;p.setXYZ(i,x*.39*taper,y*.56,z*.39*taper);
    }g.computeVertexNormals();return g;
  }
  const egg=new T.Group();egg.name='egg-shell';root.add(egg);
  const top=mesh(shellHalf(true),shell,egg),bottom=mesh(shellHalf(false),shell,egg);
  const rim=new T.RingGeometry(.35,.39,48);rim.rotateX(-Math.PI/2);
  const rimTop=mesh(rim.clone(),interior,top),rimBottom=mesh(rim,interior,bottom);
  const contents=new T.Group();contents.name='accessible-egg-contents';root.add(contents);
  const white=mesh(new T.SphereGeometry(1,40,24),whiteMat,contents,.20,-.13,.32);white.scale.set(.67,.085,.53);
  const yolk=mesh(new T.SphereGeometry(1,40,24),yolkMat,contents,.25,-.035,.32);yolk.scale.set(.27,.13,.25);
  const marker=new T.Vector3();let current=null,drawnGeneration=null,reportedGeneration=null;
  function witness(o){o.onAfterRender=()=>{if(current)drawnGeneration=current.generation;};}
  witness(top);witness(yolk);
  function apply(p){
    if(!p?.requested){root.visible=false;current=null;return;}
    root.visible=true;
    if(current?.generation===p.generation)return;
    current=p;drawnGeneration=null;reportedGeneration=null;
    const opened=p.requested!=='intact-lit';light.value=p.requested==='open-dark'?0:1;
    egg.position.set(0,.36,.18);
    top.position.set(opened?-.88:0,opened?-.21:0,opened?.25:0);
    bottom.position.set(opened?.78:0,opened?-.23:0,opened?.24:0);
    top.rotation.set(opened?.32:0,0,opened?1.10:0);
    bottom.rotation.set(opened?-.32:0,0,opened?-1.08:0);
    contents.visible=opened;
  }
  function layout(camera,mobile){
    const width=camera.right-camera.left,height=camera.top-camera.bottom;
    root.position.set(mobile?0:width*.20,mobile?-height*.12:-height*.035,0);
    root.scale.setScalar(Math.min(width/(mobile?4.5:8.5),height/(mobile?6.6:3.7)));
    root.rotation.set(.14,-.18,0);
  }
  function observe(renderer,canvas,camera){
    if(!current||current.delivery!=='awaiting-observation'||reportedGeneration===current.generation||
       drawnGeneration!==current.generation)return null;
    const target=current.requested==='intact-lit'?top:yolk;
    if(target===top)target.localToWorld(marker.set(0,.15,.36));else target.localToWorld(marker.set(0,.10,.98));
    marker.project(camera);
    if(!Number.isFinite(marker.x)||!Number.isFinite(marker.y)||Math.abs(marker.x)>=1||Math.abs(marker.y)>=1)return null;
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    gl.readPixels(Math.floor((marker.x*.5+.5)*canvas.width),Math.floor((marker.y*.5+.5)*canvas.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const rgb=Array.from(pixel.slice(0,3)),dark=current.requested==='open-dark';
    if(dark?rgb.some(x=>x!==0):!rgb.some(x=>x>0))return null;
    reportedGeneration=current.generation;
    return Object.freeze({type:'principle-scene-observed',generation:current.generation,scene:current.requested,
      subject:'breakfast-egg',drawn:true,pixel:rgb});
  }
  return Object.freeze({apply,layout,observe});
}

// One person, one desk and one computer retain their identities across the
// first experience illustration. The screen is a part of that computer.
export function createComputerExperience(T,scene,approvedArt){
  const root=new T.Group();root.name='intended-computer-experience';root.visible=false;scene.add(root);
  const material=color=>new T.MeshStandardMaterial({color,roughness:.72,metalness:.05});
  const personMat=material(0x30394e),skin=material(0xa0a8b7),deskMat=material(0x6e5546),caseMat=material(0x44536b);
  const screenMat=new T.MeshBasicMaterial({color:0x000000});
  function mesh(geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);return m;}
  const box=(x,y,z,a,b,c,m)=>mesh(new T.BoxGeometry(a,b,c),m,x,y,z);
  const ball=(x,y,z,r,m)=>mesh(new T.SphereGeometry(r,24,16),m,x,y,z);
  const desk=box(.31,-.14,0,2.65,.14,1.04,deskMat);
  for(const x of [-.88,1.50])for(const z of [-.40,.40])box(x,-.71,z,.095,1.13,.095,deskMat);
  const monitor=box(.68,.63,0,1.32,.89,.13,caseMat);
  const screen=box(.68,.63,.076,1.17,.74,.012,screenMat);
  const display=mesh(new T.PlaneGeometry(.82,.61),new T.MeshBasicMaterial({map:approvedArt,transparent:true,depthWrite:false}),.68,.63,.09);
  display.visible=false;
  box(.68,.105,-.04,.16,.30,.17,caseMat);box(.68,.015,.04,.60,.065,.42,caseMat);
  box(.11,-.035,.35,.77,.055,.25,caseMat);
  // A standing person in ordinary silhouette. The hand is a real member,
  // reaching the power control; the power response follows observed contact.
  // Person members have stable mesh identities for the duration of the demonstration.
  const head=ball(-1.16,.91,.36,.24,skin);
  const torso=box(-1.16,.32,.36,.48,.70,.32,personMat);
  const upper=new T.Mesh(new T.CylinderGeometry(.085,.10,1,12),personMat),lower=new T.Mesh(new T.CylinderGeometry(.07,.085,1,12),personMat);
  root.add(upper,lower);
  const hand=ball(-.82,.11,.40,.085,skin);
  const shoulder=new T.Vector3(-.91,.56,.38),elbow=new T.Vector3(-.47,.20,.52);
  const resting=new T.Vector3(-.53,.04,.54);
  // The contact is the monitor's physical power control on its bezel.
  const control=ball(.06,.28,.088,.033,material(0xc8d8ed));
  for(const [x,z] of [[-1.28,.36],[-1.02,.36]]){
    const leg=mesh(new T.CapsuleGeometry(.10,.58,6,12),personMat,x,-.36,z);
    box(x,-.82,z+.06,.24,.12,.40,personMat);
  }
  function segment(m,a,b){const delta=new T.Vector3().subVectors(b,a);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.y=delta.length();m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());}
  let current=null,drawn=new Set(),reported=null;
  head.onAfterRender=()=>drawn.add('person');monitor.onAfterRender=()=>drawn.add('computer');screen.onAfterRender=()=>drawn.add('screen');
  function apply(p){
    root.visible=!!p?.requested;
    if(!root.visible){current=null;return;}
    if(current?.generation===p.generation)return;
    current=p;drawn=new Set();reported=null;
    const on=p.requested==='welcoming';
    screenMat.color.set(on?0x4c7099:0x000000);display.visible=on;
    hand.position.copy(on?resting:control.position);
    segment(upper,shoulder,elbow);segment(lower,elbow,hand.position);
  }
  function layout(camera,mobile){
    const width=camera.right-camera.left,height=camera.top-camera.bottom;
    root.position.set(mobile?0:width*.21,mobile?-height*.12:-height*.06,0);
    root.scale.setScalar(Math.min(width/(mobile?3.6:7.4),height/(mobile?6.3:3.1)));
    root.rotation.set(-.055,-.12,0);
  }
  function observe(renderer,canvas,camera){
    if(!current||reported===current.generation||!['person','computer','screen'].every(k=>drawn.has(k)))return null;
    const marker=screen.localToWorld(new T.Vector3(.52,.29,.007)).project(camera);
    if(Math.abs(marker.x)>=1||Math.abs(marker.y)>=1)return null;
    const pixel=new Uint8Array(4),gl=renderer.getContext();
    gl.readPixels(Math.floor((marker.x*.5+.5)*canvas.width),Math.floor((marker.y*.5+.5)*canvas.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const rgb=Array.from(pixel.slice(0,3)),on=current.requested==='welcoming';
    if(on?!rgb.some(x=>x>0):rgb.some(x=>x!==0))return null;
    const contact=hand.position.distanceToSquared(control.position)===0;
    if(!on&&!contact)return null;
    reported=current.generation;
    return {type:'experience-scene-observed',generation:current.generation,pose:current.requested,
      personDrawn:true,computerDrawn:true,screenDrawn:true,contact,pixel:rgb};
  }
  return Object.freeze({apply,layout,observe});
}
