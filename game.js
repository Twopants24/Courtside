import * as THREE from './node_modules/three/build/three.module.js';
import {characters,characterId,characterPicker,normalizeUpgradeLevels,upgradedStats,supportAura} from './characters.js?v=86';
import {createCourtArt} from './court-art.js?v=86';
let networkReplica=false,networkSettings=null,networkRound=-1;
let shopLevels=null,legendUnlocked=false;
export function setShopLevels(levels){shopLevels=normalizeUpgradeLevels(levels)}
export function unlockCareerLegend(){legendUnlocked=true}
export function playerProfile(){return {character:soloCharacter,upgrades:shopLevels,legendUnlocked}}
let soloCharacter='allrounder',onlineCharacters=null,onlineUpgrades=null;
const cpuRoster=['sprinter','powerhouse','acrobat','allrounder','support'];
const cpuSettings={
  casual:{move:.82,aimSpread:1.65,reaction:1.2,windup:.85},
  standard:{move:1,aimSpread:1,reaction:3,windup:.52},
  competitive:{move:1.15,aimSpread:.55,reaction:4.6,windup:.38}
};
let soloCpu=cpuSettings.standard;
let careerMatch=null,bossScene=null;
const $=id=>document.getElementById(id), clamp=THREE.MathUtils.clamp;
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true});
const compactDisplay=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio,compactDisplay?1.5:2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x819eaa,45,95);const camera=new THREE.PerspectiveCamera(52,1,.1,150);
const hemisphere=new THREE.HemisphereLight(0xe6f8ff,0x817052,1.55);
const sun=new THREE.DirectionalLight(0xfff5da,2.35);
sun.position.set(-12,24,8);sun.castShadow=true;
const shadowSize=compactDisplay?1024:2048;
sun.shadow.mapSize.set(shadowSize,shadowSize);
sun.shadow.normalBias=.032;sun.shadow.bias=-.00012;sun.shadow.radius=2;
Object.assign(sun.shadow.camera,{left:-27,right:27,top:29,bottom:-29,near:1,far:76});
scene.add(hemisphere,sun);
const art=globalThis.__COURTSIDE_SERVER__?null:createCourtArt(THREE,renderer,scene,sun,hemisphere);
const mat=(c,r=.75)=>new THREE.MeshStandardMaterial({color:c,roughness:r});const surface=(color,map,roughness=.72)=>new THREE.MeshStandardMaterial({color,map:map??null,roughness});
const wood=surface(0xd9a46a,art?.parquet,.46),teal=mat(0x188e89),red=mat(0xee705c),white=mat(0xf9eed9),dark=mat(0x193845),gold=surface(art?0xffffff:0xffd35d,art?.ball,.57),skin=mat(0xf4c3a2);
const courtBoxGeometry=new THREE.BoxGeometry(1,1,1);
const ballGeometry=new THREE.SphereGeometry(.28,16,12);
function box(w,h,d,material,x,y,z){
  const mesh=new THREE.Mesh(courtBoxGeometry,material);
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.receiveShadow=true;scene.add(mesh);
  return mesh;
}
function batchCourtBoxes(group){
  if(!art)return;
  const materials=new Map();
  for(const child of group.children){
    if(child.geometry!==courtBoxGeometry||child.material.transparent)continue;
    if(!materials.has(child.material))materials.set(child.material,[[],[]]);
    materials.get(child.material)[Number(child.castShadow)].push(child);
  }
  for(const [material,sets] of materials){
    for(const boxes of sets){
      if(boxes.length<3)continue;
      const batch=new THREE.InstancedMesh(courtBoxGeometry,material,boxes.length);
      batch.receiveShadow=true;batch.castShadow=boxes[0].castShadow;
      boxes.forEach((mesh,index)=>{
        mesh.updateMatrix();
        batch.setMatrixAt(index,mesh.matrix);
      });
      batch.computeBoundingSphere();
      group.remove(...boxes);
      group.add(batch);
    }
  }
}
function paintCourtWordmark(color){
  if(!art)return;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.lineCap='round';
  for(const y of [62,194]){
    ctx.beginPath();ctx.moveTo(120,y);ctx.lineTo(392,y);ctx.stroke();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.font='italic 900 66px sans-serif';ctx.fillText('COURTSIDE',256,123,392);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const logo=new THREE.Mesh(new THREE.PlaneGeometry(5.65,2.825),
    new THREE.MeshBasicMaterial({map,transparent:true,opacity:.48,depthWrite:false,toneMapped:false}));
  logo.rotation.x=-Math.PI/2;logo.position.set(0,.033,4.3);scene.add(logo);
}
const gymObjectsStart = scene.children.length;
box(36,.4,44,surface(0x31576b,art?.rubber),0,-.35,0);
box(25,.18,33,wood,0,-.1,0);
box(24,.012,15.5,surface(0xd5ad72,art?.parquet,.44),0,.008,8);
box(24,.012,15.5,surface(0xcf9463,art?.parquet,.44),0,.008,-8);
for(let x of [-12,12])box(.08,.025,32,white,x,.024,0);for(let z of [-16,0,16])box(24,.028,.1,white,0,.027,z);box(24,.03,.13,teal,0,.03,.22);box(24,.03,.13,red,0,.03,-.22);
let ring=new THREE.Mesh(new THREE.RingGeometry(2.7,2.76,80),white);ring.rotation.x=-Math.PI/2;ring.position.y=.035;scene.add(ring);
box(36,8,.5,mat(0xa4bac1),0,3.5,-22);box(.5,8,44,mat(0x7698a5),-18,3.5,0);box(.5,8,44,mat(0x7698a5),18,3.5,0);
const gymWindow=mat(0xcde9e9),gymSeats=[mat(0x476e7d),mat(0x345363)];
for(const x of [-18,18]){
  for(let z=-18;z<=18;z+=6){
    box(.15,2.7,4,gymWindow,x*.988,5,z);
    box(.22,.12,4.2,white,x*.985,3.62,z);
  }
  for(let level=0;level<3;level++)box(2.1,.5,29,gymSeats[level%2],x*.88,level*.55,0);
}
for(let x of [-8,8]){box(.18,6,.2,dark,x,3,-20);box(3,1.8,.15,white,x,5.5,-19.8);box(1.15,.75,.18,red,x,5.25,-19.65);let hoop=new THREE.Mesh(new THREE.TorusGeometry(.6,.06,8,24),red);hoop.rotation.x=Math.PI/2;hoop.position.set(x,4.75,-19.05);scene.add(hoop)}
function sign(text,x,y,z,w,h,accent='#a3f4ce'){
  if(!art)return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#0b1d2a';ctx.fillRect(0,0,1024,256);
  ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.strokeRect(15,15,994,226);
  for(let n=0;n<7;n++){
    ctx.fillStyle=n%2?accent:'#335368';
    ctx.fillRect(38+n*12,34,7,10);ctx.fillRect(905+n*12,212,7,10);
  }
  ctx.fillStyle=accent;ctx.font='900 113px sans-serif';ctx.textAlign='center';
  ctx.fillText(text,512,165,900);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  board.position.set(x,y,z);scene.add(board);
}
if(art){
  const padding=surface(0x17394e,art.panels),concrete=mat(0x586675);
  const glass=new THREE.MeshBasicMaterial({color:0xbbdef1,toneMapped:false});
  const frame=mat(0x2b4155);
  box(35,2.25,.3,padding,0,.95,-21.59);
  box(35,.18,.22,red,0,2.15,-21.38);
  box(35,4.9,.55,concrete,0,9.88,-22);
  for(let x=-15;x<=15;x+=5){
    box(.38,12,.78,frame,x,5.65,-21.64);
    if(x===15)continue;
    box(4.36,2.3,.15,glass,x+2.5,9.25,-21.63);
    box(.09,2.3,.19,frame,x+2.5,9.25,-21.49);
  }
  for(const x of [-8,8]){
    box(3.15,1.95,.14,dark,x,5.5,-19.88);
    const net=new THREE.Mesh(
      new THREE.CylinderGeometry(.57,.37,.52,12,3,true),
      new THREE.MeshBasicMaterial({color:0xfff2dc,wireframe:true,transparent:true,opacity:.65})
    );
    net.position.set(x,4.47,-19.05);scene.add(net);
  }
}
sign('COURTSIDE',0,5.6,-21.08,10,2.05,'#f5e3b4');
paintCourtWordmark('#fcf1d3');
const gymStage = new THREE.Group();
for (const object of scene.children.slice(gymObjectsStart)) gymStage.add(object);
scene.add(gymStage);
const arenaStart = scene.children.length;
const arenaFloor=surface(0x172e4a,art?.rubber),arenaNorth=surface(0x347984,art?.rubber),arenaSouth=surface(0x5c5086,art?.rubber);
const stadiumSteel = mat(0x142535), seatBlue = mat(0x275578), seatPurple = mat(0x675080);
const ledMint = new THREE.MeshBasicMaterial({color:0x83ffd3}), ledCoral = new THREE.MeshBasicMaterial({color:0xff937f});
box(56,.5,60,stadiumSteel,0,-.45,0);
box(25,.18,33,arenaFloor,0,-.1,0);
box(24,.012,15.8,arenaNorth,0,.008,8);
box(24,.012,15.8,arenaSouth,0,.008,-8);
for (const x of [-12,12]) box(.09,.025,32,white,x,.025,0);
for (const z of [-16,0,16]) box(24,.025,.1,white,0,.025,z);
const arenaCircle = new THREE.Mesh(new THREE.RingGeometry(2.7,2.78,80),white);
arenaCircle.rotation.x=-Math.PI/2;arenaCircle.position.y=.035;scene.add(arenaCircle);
for (const x of [-13,13]) {
  box(.16,.15,33,ledMint,x,.12,0);
  box(.4,.7,34,stadiumSteel,x*1.055,.2,0);
}
for (const z of [-17,17]) box(26,.15,.16,ledCoral,0,.12,z);
// Tiered seating wraps three sides, leaving the camera end open.
for (let tier=0;tier<7;tier++) {
  const y=.6+tier*.75;
  for (const side of [-1,1]) {
    box(1.5,.65,40,stadiumSteel,side*(15+tier*1.5),y,0);
    box(.9,.24,39,tier%2?seatPurple:seatBlue,side*(15+tier*1.5),y+.44,0);
  }
  box(48,.65,1.5,stadiumSteel,0,y,-20-tier*1.5);
  box(47,.24,.9,tier%2?seatBlue:seatPurple,0,y+.44,-20-tier*1.5);
}
const crowdGeometry=new THREE.CapsuleGeometry(.16,.25,compactDisplay?1:2,compactDisplay?5:6);
const crowdHeads=art?new THREE.InstancedMesh(
  new THREE.SphereGeometry(.14,compactDisplay?5:7,compactDisplay?3:5).translate(0,.36,0),
  mat(0xffffff),600
):null;
const crowdComplexions=[0xe8b189,0x8d583f,0xb77957,0xe6c3a6,0x633f33];
const crowd=new THREE.InstancedMesh(crowdGeometry,mat(0xffffff),600);
const dummy=new THREE.Object3D(),crowdSeats=[];
const fanShirts=[
  [0x2e786e,0x455e68,0x889790,0x285445,0x32383f,0x638e82,0xc5ae8b],
  [0xa25449,0x885c5c,0x4a4653,0x7f392e,0x343139,0xc49a79,0x968179],
];
function addSpectator(x,y,z,team,yaw){
  const i=crowdSeats.length;
  const variation=((i*53+Math.floor((x+32)*43+(z+36)*57+y*71))%101)/100;
  if(variation<.16)return;
  const width=.78+variation*.23,height=1.08+((i*31)%19)*.026;
  const position=new THREE.Vector3(x+(variation-.5)*.48,y+(height-1.6)*.19,z+(((i*17)%23)/22-.5)*.7);
  crowdSeats.push({position,width,height,yaw:yaw+(variation-.5)*.65,delay:.13*variation,hop:.25+.43*variation});
  crowd.setColorAt(i,new THREE.Color(fanShirts[team][(i*11+Math.floor(x*x+z*z))%7]));
}
for(let tier=0;tier<7;tier++){
  const y=1.5+tier*.75;
  for(let n=0;n<24;n++)for(const side of [-1,1]){
    if(n===7||n===16)continue;
    addSpectator(side*(15+tier*1.5),y,-18+n*1.55,side<0?0:1,-side*Math.PI/2);
  }
  for(let n=0;n<32;n++){
    if(n===8||n===16||n===24)continue;
    addSpectator(-22+n*1.42,y,-20-tier*1.5,n<16?0:1,0);
  }
}
const spectator=crowdSeats.length;
crowd.count=spectator;scene.add(crowd);
if(crowdHeads){
  crowdHeads.count=spectator;
  for(let i=0;i<spectator;i++){
    crowdHeads.setColorAt(i,new THREE.Color(crowdComplexions[i%crowdComplexions.length]));
  }
  scene.add(crowdHeads);
}
const floodlight=new THREE.MeshBasicMaterial({color:0xf0faff});
for(const x of [-15,15]) {
  box(.35,13,.35,stadiumSteel,x,6.5,-19);
  box(5,.7,.6,stadiumSteel,x,13,-19);
  for(let i=0;i<5;i++) box(.65,.4,.1,floodlight,x-1.8+i*.9,13,-18.65);
}
box(15,3.5,.5,stadiumSteel,0,8,-25);
sign('THE ARENA',0,8,-24.7,14,3,'#a9e7ff');
if(art){
  const glass=mat(0x213956);
  const bulb=new THREE.SpriteMaterial({map:art.glow,color:0x85beff,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  for(const x of [-15,15]){
    const glare=new THREE.Sprite(bulb);
    glare.scale.set(8.5,3.1,1);glare.position.set(x,13,-18.5);scene.add(glare);
  }
  box(48,2.8,.6,glass,0,10.1,-31.6);
  box(48,.16,.3,ledMint,0,11.58,-31.24);
  box(48,.14,.3,ledCoral,0,8.86,-31.24);
  for(let x=-22;x<=22;x+=4)box(.2,2.8,.3,stadiumSteel,x,10.1,-31.2);
}
sign('NORTH FANS',-7,3,-19,8,1.1);sign('SOUTH FANS',7,3,-19,8,1.1);
paintCourtWordmark('#f7e6bf');
const arenaStage=new THREE.Group();
for(const object of scene.children.slice(arenaStart)) arenaStage.add(object);
scene.add(arenaStage);arenaStage.visible=false;
const bossStageStart=scene.children.length;
const foundrySteel=mat(0x272a3d),foundryDeck=surface(0x3e3e55,art?.panels,.55);
const amberLight=new THREE.MeshBasicMaterial({color:0xff963e});
const violetLight=new THREE.MeshBasicMaterial({color:0xab8dff});
box(34,.6,42,foundrySteel,0,-.48,0);
box(24.3,.2,32.3,foundryDeck,0,-.1,0);
for(const side of [-1,1]){
  const light=side===1?violetLight:amberLight;
  box(24,.014,15.7,surface(side===1?0x49467b:0x70505f,art?.panels,.56),0,.006,8*side);
  box(24,.026,.09,light,0,.022,16*side);
  for(const x of [-12,12])box(.075,.026,16,light,x,.022,8*side);
  for(const x of [-14,14]){
    box(1.2,.35,17,foundrySteel,x,-.05,8.75*side);
    box(.09,.026,17,light,x,.15,8.75*side);
  }
}
for(const x of [-15,15]){
  for(const z of [-13,-6,6,13]){
    box(1.25,6.2,1.25,foundrySteel,x,3,z);
    box(.12,4.5,.45,z<0?amberLight:violetLight,x-Math.sign(x)*.65,3.45,z);
    if(art)box(1.6,.24,1.6,foundryDeck,x,5.6,z);
  }
}
box(29,3,.85,foundrySteel,0,1.4,-18);
box(14,.65,1.5,foundrySteel,0,5.5,-18);
for(const x of [-6.2,6.2])box(.55,5.6,1.25,foundrySteel,x,2.8,-18);
if(art){
  box(30,7,.5,foundrySteel,0,5,-23);
  for(let x=-14;x<=14;x+=2){
    box(.44,7,.45,foundryDeck,x,5,-22.7);
    box(.12,3,.13,x%4===0?amberLight:violetLight,x,4.25,-22.42);
  }
}
sign('THE FOUNDRY',0,6.75,-17.15,12,2.1,'#ffc084');
box(24,.025,.085,amberLight,0,.023,0);
for(const radius of [2.2,3.35]){
  const emblem=new THREE.Mesh(new THREE.RingGeometry(radius,radius+.075,8),radius<3?amberLight:violetLight);
  emblem.rotation.x=-Math.PI/2;
  emblem.position.y=.038;
  scene.add(emblem);
}
const foundryStage=new THREE.Group();
for(const object of scene.children.slice(bossStageStart))foundryStage.add(object);
scene.add(foundryStage);foundryStage.visible=false;
const courseStart=scene.children.length,obstacles=[];
box(38,.4,44,surface(0x1e4445,art?.rubber),0,-.35,0);box(25,.18,33,surface(0x507972,art?.panels),0,-.1,0);
for(const z of [-16,0,16])box(24,.03,.1,white,0,.03,z);
for(const x of [-12,12])box(.1,.03,32,white,x,.03,0);
for(const side of [-1,1]){
  for(const x of [-5,5])obstacles.push({x,z:side*5.3,w:2.4,d:1.2,h:2.2,type:'cover'});
  obstacles.push({x:0,z:side*7,w:4,d:.6,h:.65,type:'hurdle'});
  for(const x of [-9,9])obstacles.push({x,z:side*3.6,w:1.2,d:1.2,h:2.8,type:'pillar'});
}
const courseCover=mat(0x344b63),courseHurdle=mat(0xe2a544);
const coverCap=mat(0xff985a),hurdleCap=mat(0xffe7a0),coverBand=mat(0xa3e8ca);
for(const o of obstacles){
  const obstacle=box(o.w,o.h,o.d,o.type==='hurdle'?courseHurdle:courseCover,o.x,o.h/2,o.z);
  obstacle.castShadow=true;
  box(o.w+.04,.12,o.d+.04,o.type==='hurdle'?hurdleCap:coverCap,o.x,o.h-.06,o.z);
  if(o.type!=='hurdle')box(o.w+.06,.09,o.d+.06,coverBand,o.x,.25,o.z);
}
for(const x of [-16,16]){box(.25,3,36,mat(0x426360),x,1,0);for(let z=-16;z<=16;z+=4)box(.35,4,.35,dark,x,1.6,z)}
if(art){
  const wall=mat(0x355257),steel=mat(0x263d4e);
  box(35,5,.7,wall,0,2.45,-20.8);
  box(35,.38,.85,steel,0,5.05,-20.8);
  for(let x=-16;x<=16;x+=4){
    box(.3,5,1,steel,x,2.45,-20.45);
    box(2.8,.1,.45,white,x,.27,-20.12);
  }
  for(const o of obstacles)for(const side of [-1,1]){
    if(o.type==='hurdle'){
      for(const offset of [-1.34,-.45,.45,1.34]){
        const stripe=box(.24,.29,.015,dark,o.x+offset,.35,o.z+side*(o.d/2+.01));
        stripe.rotation.z=-.55;
      }
    }else box(o.w*.56,.085,.028,white,o.x,o.h*.67,o.z+side*(o.d/2+.024));
  }
}
sign('THE GAUNTLET',0,5.8,-20,12,2.2,'#ffe6a6');
const courseStage=new THREE.Group();for(const object of scene.children.slice(courseStart))courseStage.add(object);scene.add(courseStage);courseStage.visible=false;
const rangeStart=scene.children.length;
const rangeScale=1.15,rangeWidth=28,rangeLength=34,rangeObstacles=[];
const slate=surface(0x484765,art?.panels),edgeGlow=new THREE.MeshBasicMaterial({color:0xb296ed}),rock=mat(0x27263b);
const crystalMaterial=new THREE.MeshStandardMaterial({color:0x9d8bff,emissive:0x7358d6,emissiveIntensity:.44,roughness:.26,flatShading:true});
box(rangeWidth,.36,rangeLength,slate,0,-.18,0);
const islandBase=new THREE.Mesh(new THREE.CylinderGeometry(1,.35,8,4),rock);
islandBase.rotation.y=Math.PI/4;islandBase.scale.set(rangeWidth/Math.SQRT2,1,rangeLength/Math.SQRT2);
islandBase.position.y=-4.15;scene.add(islandBase);
box(rangeWidth-.3,.02,8,surface(0x695d8a,art?.panels),0,0,0);
for(const z of [-17,-4,4,17]){
  for(let x=-13;x<14;x+=2)box(1.2,.025,.09,edgeGlow,x,.03,z);
}
for(const x of [-14,14]){
  box(.11,.025,34,edgeGlow,x,.03,0);
  for(const z of [-16,16]){
    const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(1),crystalMaterial);
    crystal.scale.set(.55,1.6,.55);crystal.position.set(x,1.6,z);scene.add(crystal);
  }
}
for(const side of [-1,1]){
  rangeObstacles.push({x:side*8,z:side*6.5,w:3.1,d:2.6,h:2.6,type:'crystal'});
  rangeObstacles.push({x:side*-5.5,z:side*8,w:2.5,d:2,h:.53,type:'ledge'});
}
for(const o of rangeObstacles){
  box(o.w,o.h,o.d,o.type==='ledge'?mat(0x735787):rock,o.x,o.h/2,o.z);
  if(o.type==='ledge'){
    box(o.w,.1,o.d,edgeGlow,o.x,o.h-.05,o.z);
  }else{
    const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(1),crystalMaterial);
    crystal.position.set(o.x,o.h+.6,o.z);crystal.scale.set(.72,1.3,.72);
    scene.add(crystal);
  }
}
for(const [x,y,z,size] of [[-24,-8,-11,3],[26,-10,-13,4],[-22,-13,15,2.5],[22,-8,16,2]]){
  const shard=new THREE.Mesh(new THREE.OctahedronGeometry(size),rock);
  shard.scale.y=1.6;shard.position.set(x,y,z);scene.add(shard);
}
if(art){
  const crystals=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),crystalMaterial,12);
  for(let i=0;i<12;i++){
    const angle=i*2.39996,distance=29+(i%4)*4;
    dummy.position.set(Math.cos(angle)*distance,-4+(i%5)*1.4,Math.sin(angle)*distance);
    dummy.rotation.set(i*.47,i*.32,-i*.21);
    dummy.scale.set(.34+(i%3)*.3,1.05+(i%4)*.6,.57);
    dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix);
  }
  scene.add(crystals);
  for(const x of [-3.9,3.9])box(.28,3.9,.42,rock,x,1.75,-16.95);
  box(8.45,.21,.42,rock,0,2.6,-16.95);
  dummy.rotation.set(0,0,0);
}
sign('AETHER ISLE',0,3.4,-17.2,9,1.5,'#e5ceff');
const rangeStage=new THREE.Group();
for(const object of scene.children.slice(rangeStart))rangeStage.add(object);
scene.add(rangeStage);rangeStage.visible=false;
const stairsStart=scene.children.length;
const galleryHeight=4.48, galleryInner=6.2, galleryEnd=6.3;
const stairInner=9.1, stairEntrance=14.3, stairRise=.32, stairRun=(stairEntrance-galleryEnd)/14;
const glassHalfDepth=3.4;
const stairSurfaces=[];
const galleryMeshes=[];
const stairStone=surface(0x344868,art?.panels),stairBase=mat(0x131e35);
const stairLights=[new THREE.MeshBasicMaterial({color:0x5ff4ed}),new THREE.MeshBasicMaterial({color:0xff9e77})];
const treadMaterial=surface(0x526f97,art?.rubber);
box(32,.55,39,stairBase,0,-.48,0);
box(25,.2,33,stairStone,0,-.1,0);
box(12.4,.025,32,surface(0x42678a,art?.rubber),0,.014,0);
box(24,.03,.1,white,0,.03,0);
for(const side of [-1,1]){
  const edge=stairLights[side<0?0:1];
  const gallery={x:side*9.1,z:0,w:5.8,d:2*galleryEnd,base:galleryHeight-.36,h:galleryHeight};
  stairSurfaces.push(gallery);
  const deck=box(gallery.w,.36,gallery.d,treadMaterial.clone(),gallery.x,galleryHeight-.18,0);
  const stripe=box(.095,.035,gallery.d,edge.clone(),side*(galleryInner+.09),galleryHeight+.018,0);
  galleryMeshes.push({side,deck,stripe});
  gallery.mesh=deck;
  for(const end of [-1,1]){
    const post=box(.42,galleryHeight-.36,.42,stairStone,side*12.15,(galleryHeight-.36)/2,end*5.65);
    post.castShadow=true;
    for(let n=1;n<=14;n++){
      const h=n*stairRise,z=end*(stairEntrance-(n-.5)*stairRun);
      stairSurfaces.push({x:side*10.55,z,w:2.9,d:stairRun,base:0,h});
      box(2.9,h,stairRun,stairStone,side*10.55,h/2,z);
      box(2.88,.035,stairRun-.016,treadMaterial,side*10.55,h-.017,z);
      box(2.85,.027,.055,edge,side*10.55,h+.006,z+end*(stairRun/2-.055));
    }
  }
  box(.12,.035,32,edge,side*12,.02,0);
}
const glassFloor={x:0,z:0,w:galleryInner*2,d:glassHalfDepth*2,base:galleryHeight-.2,h:galleryHeight};
stairSurfaces.push(glassFloor);
const courtGlass=new THREE.MeshBasicMaterial({color:0x70dfff,transparent:true,opacity:.22,depthWrite:false});
const glassFrame=new THREE.MeshBasicMaterial({color:0x93e9fb});
box(glassFloor.w,.2,glassFloor.d,courtGlass,0,galleryHeight-.1,0);
for(const z of [-glassHalfDepth,glassHalfDepth])box(glassFloor.w,.05,.065,glassFrame,0,galleryHeight-.03,z);
for(const x of [-3.1,0,3.1])box(.04,.028,glassFloor.d,glassFrame,x,galleryHeight-.035,0);
if(art){
  box(30,6.5,.5,stairBase,0,3.05,-19.6);
  for(const x of [-13,-9,9,13]){
    box(.45,6.5,.7,stairStone,x,3.05,-19.23);
    box(.11,5.9,.12,stairLights[x<0?0:1],x,3.05,-18.82);
  }
  for(const y of [1.1,4.4,6.25])box(30,.12,.58,stairStone,0,y,-19.24);
}
sign('THE STAIRCASE',0,5.4,-18,13,1.85,'#b4f9ff');
const stairsStage=new THREE.Group();
for(const object of scene.children.slice(stairsStart))stairsStage.add(object);
scene.add(stairsStage);stairsStage.visible=false;
for(const court of [gymStage,arenaStage,foundryStage,courseStage,rangeStage,stairsStage])batchCourtBoxes(court);

function floorBelow(x,z,y){
  let floor=0;
  if(stage==='stairs'){
    for(const surface of stairSurfaces){
      if(surface.h<=y&&surface.h>floor&&insideObstacle(x,z,surface,.00001))floor=surface.h;
    }
  }
  return floor;
}
const playerHeight=p=>p.floorY+p.jumpY;
function moveOnStairs(p,oldX,oldZ){
  const feet=playerHeight(p);
  const grounded=p.jumpV<=0&&p.jumpY===0;
  const reachable=feet+(grounded?stairRise+.025:.015);
  const blocked=(x,z)=>stairSurfaces.some(s=>s.base===0&&s.h>reachable&&insideObstacle(x,z,s,0));
  if(blocked(p.x,p.z)){
    if(!blocked(oldX,p.z))p.x=oldX;
    else if(!blocked(p.x,oldZ))p.z=oldZ;
    else{p.x=oldX;p.z=oldZ}
  }
  const nextFloor=floorBelow(p.x,p.z,reachable);
  if(p.floorY!==nextFloor){
    p.floorY=nextFloor;
    p.jumpY=Math.max(0,feet-nextFloor);
  }
}
function routeStairBot(p,target){
  if(target.y<galleryHeight){
    if(p.floorY>=galleryHeight-.01){
      const x=Math.sign(p.x||1)*(galleryInner-.8);
      if(Math.abs(p.z)<=glassHalfDepth+.2&&Math.abs(p.x)<galleryInner+1)return {x:p.x,z:Math.sign(p.z||target.z||1)*(glassHalfDepth+.9)};
      if(Math.abs(target.x)>=galleryInner)return {x,z:p.z};
    }
    return target;
  }
  if(p.floorY>=galleryHeight-.01)return target;
  const x=Math.sign(p.floorY>0?p.x:target.x||p.x||1)*10.55;
  const z=Math.sign(p.z|| (p.team?-1:1));
  if(p.floorY>0)return {x,z:z*(galleryEnd-.6)};
  if(Math.abs(p.x-x)<.9&&Math.abs(p.z)>stairEntrance-.32)return {x,z:z*(galleryEnd-.6)};
  if(Math.abs(p.z)<stairEntrance+.08){
    const lane=Math.sign(x)*(stairInner-.8);
    if(Math.abs(p.x)>=stairInner-.35)return {x:lane,z:p.z};
    return {x:lane,z:z*(stairEntrance+.45)};
  }
  return {x,z:z*(stairEntrance+.45)};
}
function updateGalleryVisibility(active,eyeView){
  for(const {side,deck,stripe} of galleryMeshes){
    const underneath=active&&!eyeView&&controlled.alive&&controlled.floorY===0&&controlled.x*side>galleryInner-.65&&Math.abs(controlled.z)<galleryEnd+.6;
    for(const mesh of [deck,stripe]){
      mesh.material.transparent=underneath;
      mesh.material.opacity=underneath?.23:1;
      mesh.material.depthWrite=!underneath;
    }
  }
}
const activeObstacles=()=>stage==='range'?rangeObstacles:stage==='course'?obstacles:[];
function insideObstacle(x,z,o,pad=.45){return Math.abs(x-o.x)<o.w/2+pad&&Math.abs(z-o.z)<o.d/2+pad}
const teamNames=['NORTH','SOUTH','GOLD','VIOLET'];
const triangleScale=1.5;
const corners=[[0,15],[-11,-10],[11,-10]].map(([x,z])=>[x*triangleScale,z*triangleScale]);
const squareRadius=16;
const squareCorners=[[-16,16],[-16,-16],[16,-16],[16,16]];
const isCornerCourt=()=>stage==='triangle'||stage==='square';
const sharedCourt=()=>stage==='range'||stage==='stairs';
const courtScale=()=>stage==='range'?rangeScale:isCornerCourt()?triangleScale:1;
const squareCornerShare=.75;
const squareWeights=(x,z)=>squareCorners.map(([cx,cz])=>.5+(Math.sign(cx)*x+Math.sign(cz)*z)/(4*squareRadius));
const cornerWeights=(x,z)=>stage==='square'?squareWeights(x,z):triangleWeights(x,z);
const cornerLimit=()=>stage==='square'?squareCornerShare:cornerShare;
const triangleStage=new THREE.Group();
const cornerShare=.56;
function triangleWeights(x,z){
  x/=triangleScale;z/=triangleScale;
  const top=(z+10)/25;
  return [top,(1-top-x/11)/2,(1-top+x/11)/2];
}
function trianglePoint(weights){
  return corners.reduce(([x,z],[cx,cz],i)=>[x+cx*weights[i],z+cz*weights[i]],[0,0]);
}
function courtPatch(group,points,color,y){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(([x,z])=>[x,y,z]),3));
  geometry.computeVertexNormals();
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(([x,z])=>[(x+18)/36,(z+18)/36]),2));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,map:art?.rubber??null,side:THREE.DoubleSide}));
  mesh.receiveShadow=true;group.add(mesh);
}
function buildCornerCourt(group,vertices,zoneDepth){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),surface(0x182739,art?.panels));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.045;
  ground.receiveShadow=true;group.add(ground);
  for(let i=1;i<vertices.length-1;i++)courtPatch(group,[vertices[0],vertices[i],vertices[i+1]],0x344451,.01);
  const outline=(points,color)=>new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(x,.05,z))),
    new THREE.LineBasicMaterial({color})
  );
  group.add(outline(vertices,0xe4e9dc));
  if(art){
    const footprint=new THREE.Shape();
    vertices.forEach(([x,z],index)=>{
      if(index===0)footprint.moveTo(x*1.045,-z*1.045);
      else footprint.lineTo(x*1.045,-z*1.045);
    });
    footprint.closePath();
    ground.position.y=-.42;
    const foundation=new THREE.Mesh(
      new THREE.ExtrudeGeometry(footprint,{depth:.27,bevelEnabled:false}),
      mat(0x395774)
    );
    foundation.rotation.x=-Math.PI/2;foundation.position.y=-.27;
    foundation.receiveShadow=true;group.add(foundation);
    const edgeMaterial=new THREE.MeshBasicMaterial({color:0x9dbfdf});
    vertices.forEach(([x,z],index)=>{
      const [nextX,nextZ]=vertices[(index+1)%vertices.length];
      const dx=nextX-x,dz=nextZ-z;
      const beam=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz),.055,.085),edgeMaterial);
      beam.position.set((x+nextX)/2,.04,(z+nextZ)/2);
      beam.rotation.y=-Math.atan2(dz,dx);
      group.add(beam);
    });
    const marker=new THREE.Mesh(new THREE.RingGeometry(2.58,2.65,vertices.length===3?6:8),edgeMaterial);
    marker.rotation.x=-Math.PI/2;marker.position.y=.04;group.add(marker);
  }
  vertices.forEach(([x,z],team)=>{
    const neighbors=[vertices[(team+vertices.length-1)%vertices.length],vertices[(team+1)%vertices.length]];
    const zone=[[x,z],...neighbors.map(([nx,nz])=>[x+(nx-x)*zoneDepth,z+(nz-z)*zoneDepth])];
    courtPatch(group,zone,[0x167970,0xb34e4c,0xa97a29,0x734cad][team],.025);
    group.add(outline(zone,[0x75eddb,0xffa390,0xffdf80,0xd6b6ff][team]));
  });
  scene.add(group);group.visible=false;
}
buildCornerCourt(triangleStage,corners,1-cornerShare);
const squareStage=new THREE.Group();
buildCornerCourt(squareStage,squareCorners,2*(1-squareCornerShare));
const teamCount=()=>stage==='square'?4:stage==='triangle'?3:2;
function spawnPoint(team,id,depth=.65){
  if(stage==='stairs')return [spawnX(id)*.85,team?-11.5:11.5];
  if(stage==='range')return [spawnX(id)*.9,(team?-1:1)*(depth>.7?13:11)];
  if(!isCornerCourt())return [spawnX(id),team?-9:9];
  if(stage==='square'){
    const [x,z]=squareCorners[team];
    const spread=(id-(teamSize-1)/2)*1.35;
    const setback=depth>.7?4:6;
    return [Math.sign(x)*(squareRadius-setback+spread),Math.sign(z)*(squareRadius-setback-spread)];
  }
  const offset=(id-(teamSize-1)/2)*Math.min(.065,((1-depth)/2-.015)/Math.max(1,(teamSize-1)/2));
  const weights=Array(3).fill((1-depth)/2);
  weights[team]=depth;weights[(team+1)%3]+=offset;weights[(team+2)%3]-=offset;
  return trianglePoint(weights);
}
function cornerTravel(fromX,fromZ,toX,toZ,team=-1){
  const from=cornerWeights(fromX,fromZ),to=cornerWeights(toX,toZ);
  const limits=from.map((_,i)=>[
    stage==='triangle'?(team<0?0:.012):-Infinity,
    team<0||team===i?Infinity:cornerLimit()
  ]);
  if(stage==='square'){
    from.push(fromX,fromZ);to.push(toX,toZ);
    const edge=squareRadius-(team<0?0:.4);
    limits.push([-edge,edge],[-edge,edge]);
  }
  let fraction=1,wall=-1;
  for(let i=0;i<from.length;i++){
    const [low,high]=limits[i];
    const bound=to[i]<low?low:to[i]>high?high:null;
    if(bound===null)continue;
    const crossing=from[i]===to[i]?0:Math.max(0,(bound-from[i])/(to[i]-from[i]));
    if(crossing<fraction){fraction=crossing;wall=i}
  }
  return {fraction,wall};
}
function safeBallPosition(point){for(let pass=0;pass<3;pass++)for(const o of activeObstacles())if(insideObstacle(point.x,point.z,o,.5))point.z=o.z+Math.sign(point.z-o.z||o.z)*(o.d/2+.65);return point}
function steerObstacles(p){
  if(!activeObstacles().length)return;
  if(p.navPoint){const dx=p.navPoint.x-p.x,dz=p.navPoint.z-p.z;if(Math.hypot(dx,dz)<.4)p.navPoint=null;else{p.move.set(dx,0,dz).normalize();return}}
  if(p.move.lengthSq()<.01)return;
  const o=activeObstacles().find(o=>insideObstacle(p.x+p.move.x*1.8,p.z+p.move.z*1.8,o,.7));if(!o)return;
  if(Math.abs(p.move.z)>=Math.abs(p.move.x))p.navPoint={x:o.x+Math.sign(p.x-o.x||p.id%2-.5)*(o.w/2+1),z:o.z+Math.sign(p.move.z)*(o.d/2+1)};
  else p.navPoint={x:o.x+Math.sign(p.move.x)*(o.w/2+1),z:o.z+Math.sign(p.z-o.z||1)*(o.d/2+1)};
  p.move.set(p.navPoint.x-p.x,0,p.navPoint.z-p.z).normalize();
}
function resolveObstacles(p){for(const o of activeObstacles()){if(p.jumpY>=o.h+.05||!insideObstacle(p.x,p.z,o))continue;const dx=(o.w/2+.45)-Math.abs(p.x-o.x),dz=(o.d/2+.45)-Math.abs(p.z-o.z);if(dx<dz)p.x=o.x+Math.sign(p.x-o.x||1)*(o.w/2+.45);else p.z=o.z+Math.sign(p.z-o.z||1)*(o.d/2+.45)}}
function obstacleContact(start,end){
  let hit=null;
  const surfaces=stage==='stairs'?stairSurfaces:activeObstacles();
  for(const o of surfaces){let entry=0,leave=1,normal=new THREE.Vector3();let valid=true;
    for(const axis of ['x','y','z']){const base=o.base??0,center=axis==='x'?o.x:axis==='z'?o.z:(o.h+base)/2,half=(axis==='x'?o.w:axis==='z'?o.d:o.h-base)/2+.28,delta=end[axis]-start[axis];
      if(Math.abs(delta)<1e-8){if(start[axis]<center-half||start[axis]>center+half){valid=false;break}continue}
      let t1=(center-half-start[axis])/delta,t2=(center+half-start[axis])/delta;if(t1>t2)[t1,t2]=[t2,t1];if(t1>entry||(normal.lengthSq()===0&&Math.abs(t1-entry)<1e-8)){entry=Math.max(0,t1);normal.set(0,0,0);normal[axis]=delta>0?-1:1}leave=Math.min(leave,t2);if(entry>leave){valid=false;break}
    }
    if(valid&&entry>=0&&entry<=1&&normal.lengthSq()>0&&(!hit||entry<hit.t))hit={t:entry,normal};
  }return hit;
}
let stage='gym',infinityMode=false,bajillionMode=false,teamSize=3,trainingMode=false,healthMode=false;
const hitDamage={ball:35,overcharge:50,fire:25,blast:70};
const spawnX=id=>teamSize===1?0:(id-(teamSize-1)/2)*(teamSize===2?8:teamSize===3?6:4.5);
const humanId=()=>Math.floor((teamSize-1)/2);
let crowdReactionTime=0,crowdLastTeam=null,crowdReactionCount=0,crowdAudioCount=0,crowdSources=[];
function stopCrowdAudio() {
  for(const node of crowdSources){try{node.stop()}catch{}try{node.disconnect()}catch{}}
  crowdSources=[];
}
function poseCrowd(time) {
  for(let i=0;i<crowdSeats.length;i++) {
    const seat=crowdSeats[i];
    const progress=clamp((.9-time-seat.delay)/.68,0,1);
    const hop=time>0?Math.sin(progress*Math.PI)*seat.hop:0;
    dummy.position.copy(seat.position);dummy.position.y+=hop;
    dummy.rotation.set(0,seat.yaw,0);
    dummy.scale.set(seat.width,seat.height,seat.width);
    dummy.updateMatrix();crowd.setMatrixAt(i,dummy.matrix);crowdHeads?.setMatrixAt(i,dummy.matrix);
  }
  dummy.rotation.set(0,0,0);
  crowd.instanceMatrix.needsUpdate=true;
  if(crowdHeads)crowdHeads.instanceMatrix.needsUpdate=true;
}
function clearCrowd() {
  crowdReactionTime=0;crowdLastTeam=null;poseCrowd(0);stopCrowdAudio();$('crowdReaction').hidden=true;
}
function playCrowdAudio(eliminatedTeam) {
  stopCrowdAudio();
  if(muted||audio?.state!=='running')return;
  try {
    const now=audio.currentTime;
    // One bounded pair of crowd voices: home fans on the left, away fans on the right.
    for(let team=0;team<2;team++) {
      const cheer=team!==eliminatedTeam, gain=audio.createGain(), pan=audio.createStereoPanner();
      pan.pan.value=team? .7:-.7;gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(cheer?.055:.045,now+.09);gain.gain.exponentialRampToValueAtTime(.001,now+.78);gain.connect(pan).connect(audio.destination);
      const noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.8),audio.sampleRate);const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.6;
      const wash=audio.createBufferSource(),filter=audio.createBiquadFilter();wash.buffer=noise;filter.type='bandpass';filter.frequency.value=cheer?1400:380;filter.Q.value=.8;wash.connect(filter).connect(gain);wash.start(now);wash.stop(now+.8);crowdSources.push(wash,gain,pan,filter);
      for(let voice=0;voice<4;voice++) {
        const oscillator=audio.createOscillator(),level=audio.createGain(),vowel=audio.createBiquadFilter();
        oscillator.type='sawtooth';const pitch=(cheer?240:105)+voice*13;
        oscillator.frequency.setValueAtTime(pitch,now);oscillator.frequency.linearRampToValueAtTime(pitch*(cheer?1.65:.76),now+.55);
        vowel.type='lowpass';vowel.frequency.value=cheer?1100:420;level.gain.value=.22;
        oscillator.connect(vowel).connect(level).connect(gain);oscillator.start(now+voice*.014);oscillator.stop(now+.8);crowdSources.push(oscillator,level,vowel);
      }
    }
    crowdAudioCount++;
  } catch {}
}
function reactCrowd(team) {
  if(stage!=='arena')return;
  crowdReactionTime=.9;crowdLastTeam=team;crowdReactionCount++;
  $('crowdReaction').hidden=false;
  $('crowdReaction').textContent=team===0?'NORTH FANS: BOO! · SOUTH FANS: YEAH!':'NORTH FANS: YEAH! · SOUTH FANS: BOO!';
  playCrowdAudio(team);
}
function animateCrowd(dt) {
  if(stage!=='arena'||crowdReactionTime<=0||phase==='paused')return;
  crowdReactionTime=Math.max(0,crowdReactionTime-dt);poseCrowd(crowdReactionTime);
  if(crowdReactionTime===0){$('crowdReaction').hidden=true;stopCrowdAudio()}
}

function setInfinity(enabled){
  infinityMode=enabled;sudden=false;remaining=120;
  document.querySelectorAll('.infinity-toggle').forEach(input=>input.checked=enabled);
  $('timer').textContent=enabled?'∞':'2:00';
  message(enabled?'INFINITY ON · EVERYONE RETURNS · NO TIME LIMIT':'NORMAL MODE · 2 MINUTES · WIN CHECK ON RESUME',3);
  if(phase==='playing')checkWin();
}
document.querySelectorAll('.infinity-toggle').forEach(input=>input.addEventListener('change',()=>setInfinity(input.checked)));

function setBajillion(enabled){
  if(bajillionMode===enabled)return;bajillionMode=enabled;
  document.querySelectorAll('.bajillion-toggle').forEach(input=>input.checked=enabled);
  score=Array(teamCount()).fill(0);round=0;keys={};reset();
  if(phase==='over'){
    phase='intro';document.querySelector('.eyebrow').textContent='NEW BALLS. NEW MATCH.';
    document.querySelector('h1').textContent='Courtside';
    document.querySelector('.intro p').innerHTML=`${teamSize} versus ${teamSize}. One team left standing.<br>Grab a ball, line up a shot, and keep moving.`;
    document.querySelector('.eyebrow').textContent='DODGEBALL';document.querySelector('.intro p').innerHTML='Grab a ball, line up a shot, and keep moving.';document.querySelector('.tips').style.display='flex';$('start').innerHTML='Play solo';
  }
  message(`${enabled?'BAJILLION BALLS ON':'NORMAL BALLS'} · ${balls.length} BALLS · MATCH RESET`,3);
}
document.querySelectorAll('.bajillion-toggle').forEach(input=>input.addEventListener('change',()=>setBajillion(input.checked)));
function initialBallPosition(i,count){
  if(trainingMode&&i===0)return safeBallPosition(new THREE.Vector3(controlled.x,.28,controlled.z-1.3));
  if(stage==='range'){
    const columns=Math.min(10,count),row=Math.floor(i/columns),rows=Math.ceil(count/columns);
    const rowLength=Math.min(columns,count-row*columns);
    return new THREE.Vector3((i%columns-(rowLength-1)/2)*2.35,.28,(row-(rows-1)/2)*2.5);
  }
  if(isCornerCourt()){
    const angle=i*2.399963, radius=3.7*triangleScale*Math.sqrt((i+.5)/count);
    return new THREE.Vector3(Math.cos(angle)*radius,.28,Math.sin(angle)*radius);
  }
  if(stage==='stairs'&&!trainingMode){
    const upstairs=Math.floor(count/3);
    if(i>=count-upstairs){
      const slot=i-count+upstairs;
      return new THREE.Vector3(slot%2?9:-9,galleryHeight+.28,((slot>>1)-(Math.ceil(upstairs/2)-1)/2)*1.8);
    }
    count-=upstairs;
  }
  if(!bajillionMode)return safeBallPosition(new THREE.Vector3((i-(count-1)/2)*Math.min(4,18/(count-1)),.28,0));
  const pair=Math.floor(i/2),half=Math.ceil(count/2),cols=Math.min(6,half),row=Math.floor(pair/cols),rowCount=Math.min(cols,half-row*cols),col=pair%cols;
  return safeBallPosition(new THREE.Vector3((col-(rowCount-1)/2)*Math.min(4,18/Math.max(1,rowCount-1)),.28,(i%2?1:-1)*(1.6+row*2.3)));
}

function changeTeamSize(value){
  const next=Number(value);if(![1,2,3,5].includes(next)||next===teamSize)return;
  teamSize=next;document.querySelectorAll('.size-select').forEach(select=>select.value=String(next));
  score=Array(teamCount()).fill(0);round=0;keys={};reset();
  if(phase==='over'){
    phase='intro';document.querySelector('.eyebrow').textContent='NEW TEAMS. NEW MATCH.';
    document.querySelector('h1').textContent='Courtside';
    document.querySelector('.eyebrow').textContent='DODGEBALL';document.querySelector('.intro p').innerHTML='Grab a ball, line up a shot, and keep moving.';document.querySelector('.tips').style.display='flex';$('start').innerHTML='Play solo';
  }
  if(phase==='intro')document.querySelector('.intro p').innerHTML=`${teamSize} versus ${teamSize}. One team left standing.<br>Grab a ball, line up a shot, and keep moving.`;
  message(`${next}v${next} SELECTED · MATCH RESET`,3);
}
document.querySelectorAll('.size-select').forEach(select=>select.addEventListener('change',()=>changeTeamSize(select.value)));

function switchStage(next) {
  if((!['gym','arena','course','triangle','square','range','stairs'].includes(next)&&!(next==='foundry'&&careerMatch?.bossHealth))||next===stage)return;
  stage=next;gymStage.visible=stage==='gym';arenaStage.visible=stage==='arena';courseStage.visible=stage==='course';triangleStage.visible=stage==='triangle';squareStage.visible=stage==='square';rangeStage.visible=stage==='range';stairsStage.visible=stage==='stairs';
  const isArena=stage==='arena',isFoundry=stage==='foundry';
  foundryStage.visible=isFoundry;
  scene.fog.near=45*courtScale();scene.fog.far=95*courtScale();
  art?.light(stage);
  document.querySelectorAll('.stage-select').forEach(select=>select.value=stage);document.querySelectorAll('.stage-card').forEach(card=>card.setAttribute('aria-pressed',String(card.dataset.stage===stage)));
  $('stageLabel').textContent=isFoundry?'THE FOUNDRY / FINAL BOSS':stage==='stairs'?'THE STAIRCASE / NO MAN’S LAND':stage==='range'?"AETHER ISLE / NO MAN’S LAND":stage==='square'?"SQUARE / NO MAN’S LAND":stage==='triangle'?"TRIANGLE / NO MAN’S LAND":isArena?'THE ARENA / STADIUM':stage==='course'?'OBSTACLE COURSE / THE GAUNTLET':'THE GYM / CLASSIC';
  score=Array(teamCount()).fill(0);round=0;keys={};reset();
  if(phase==='over') {
    phase='intro';document.querySelector('.eyebrow').textContent='NEW STAGE. NEW MATCH.';
    document.querySelector('h1').textContent='Courtside';
    document.querySelector('.intro p').innerHTML=`${teamSize} versus ${teamSize}. One team left standing.<br>Grab a ball, line up a shot, and keep moving.`;
    document.querySelector('.eyebrow').textContent='DODGEBALL';document.querySelector('.intro p').innerHTML='Grab a ball, line up a shot, and keep moving.';document.querySelector('.tips').style.display='flex';$('start').innerHTML='Play solo';
  }
  message(`${isFoundry?'THE FOUNDRY':stage==='stairs'?'THE STAIRCASE':stage==='range'?'AETHER ISLE':stage==='square'?'SQUARE':stage==='triangle'?'TRIANGLE':isArena?'ARENA':stage==='course'?'OBSTACLE COURSE':'GYM'} SELECTED · MATCH RESET`,3);
}
document.querySelectorAll('.stage-card').forEach(card=>{
  card.addEventListener('click',()=>switchStage(card.dataset.stage));
  card.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const cards=[...card.parentElement.querySelectorAll('.stage-card')],index=cards.indexOf(card),next=event.key==='Home'?0:event.key==='End'?cards.length-1:(index+(event.key==='ArrowRight'?1:cards.length-1))%cards.length;cards[next].focus();cards[next].click()});
});
document.querySelectorAll('.stage-select').forEach(select=>select.addEventListener('change',()=>switchStage(select.value)));

const SUPER_RADIUS=5,blueFireMaterial=new THREE.MeshBasicMaterial({color:0x23cfff});
const MAX_FIRE=512,fireMaterial=new THREE.MeshBasicMaterial({color:0xff722f}),fireGlowMaterial=new THREE.MeshBasicMaterial({color:0xffb12d,transparent:true,opacity:.55,side:THREE.DoubleSide});
const flameShape=new THREE.LatheGeometry(
  [[.24,-.5],[.37,-.31],[.31,-.04],[.19,.19],[.07,.38],[0,.5]].map(([r,y])=>new THREE.Vector2(r,y)),
  7
);
const fireColumns=new THREE.InstancedMesh(flameShape,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),MAX_FIRE);
const fireGround=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.64,1.64),new THREE.MeshBasicMaterial({
  color:0xffffff,map:art?.glow??null,transparent:true,opacity:.86,
  blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,
}),MAX_FIRE);
const fireColors=[0xff6c2e,0xff9342,0xffb95c,0x178cff,0x40c9ff,0x9eeeff].map(c=>new THREE.Color(c));
const fireLight=[new THREE.Color(0xff8128),new THREE.Color(0x29caff)];
fireColumns.frustumCulled=fireGround.frustumCulled=false;fireColumns.count=fireGround.count=0;scene.add(fireColumns,fireGround);
let explosions=[],explosionCount=0;
let hazards=[],holdTime=0,fireClock=0,nextShotId=1;
function extinguish(b){b.homingTarget=null;b.homingTime=0;b.flaming=false;if(b.flame)b.flame.visible=false;b.mesh.material=gold}
function clearFire(){for(const fx of explosions){disposeExplosion(fx)}explosions=[];for(const b of balls){b.superShot=false;b.superOwner=null}hazards=[];fireColumns.count=fireGround.count=0;holdTime=0;for(const b of balls)extinguish(b);$('overcharge').style.width='0%';$('overchargeLabel').textContent='OVERCHARGE · HOLD 3s'}
function removeShotFire(id){hazards=hazards.filter(h=>h.shot!==id)}
function emitFire(b,end){
  while(b.fireLast.distanceTo(end)>=.45){
    const point=b.fireLast.clone().lerp(end,.45/b.fireLast.distanceTo(end));b.fireLast.copy(point);
    if(Math.abs(point.x)>11.5||Math.abs(point.z)>15.5)continue;
    if(hazards.length>=MAX_FIRE)hazards.shift();
    hazards.push({x:point.x,y:floorBelow(point.x,point.z,point.y-.25),z:point.z,life:5,team:b.thrower.team,owner:b.thrower,super:b.superShot,shot:b.shot});
  }
}
function updateFire(dt){
  for(const h of hazards)h.life-=dt;
  hazards=hazards.filter(h=>h.life>0);
  for(const p of players){
    if(!p.alive||p.protection>0||(healthMode&&p.nextFireHit>fireClock))continue;
    const touching=hazards.find(h=>h.team!==p.team&&(h.super||p.jumpY<.6)&&Math.abs(p.floorY-(h.y??0))<.55&&Math.hypot(p.x-h.x,p.z-h.z)<.8);
    if(touching){
      p.nextFireHit=fireClock+.8;
      if(!damagePlayer(p,touching.owner,hitDamage.fire))continue;
      message(`${teamNames[p.team]} 0${p.id+1} OUT · FIRE TRAIL`,2);
      if(sudden&&!infinityMode){finish(touching.owner.team);return}
      checkWin();if(phase!=='playing')return;
    }
  }
}
function armSuper(p){
  if(!p.alive||p.superMeter<100||!p.ball){if(p===controlled)message(!p.ball?'PICK UP A BALL TO ARM SUPER':'SUPER NEEDS 5 OPPONENT OUTS',1.5);return}
  p.superArmed=!p.superArmed;p.ball.flaming=p.superArmed;
  if(p===controlled){holdTime=p.superArmed?3:0;charge=p.superArmed?1:0;message(p.superArmed?'SUPER ARMED · THROW TO DETONATE ON BOUNCE':'SUPER DISARMED · METER SAVED',2)}
  sync();
}
function disposeExplosion(fx){scene.remove(fx.mesh);fx.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}
function explodeSuper(b,visualOnly=false){
  if(!b.superShot)return;
  const owner=b.superOwner;b.superShot=false;b.superOwner=null;explosionCount++;
  const center=new THREE.Vector3(clamp(b.pos.x,-12*courtScale(),12*courtScale()),.06,clamp(b.pos.z,-16*courtScale(),16*courtScale()));
  center.y=visualOnly?b.pos.y:floorBelow(center.x,center.z,b.pos.y+.01)+.06;
  const clips=[new THREE.Plane(new THREE.Vector3(1,0,0),12),new THREE.Plane(new THREE.Vector3(-1,0,0),12),new THREE.Plane(new THREE.Vector3(0,0,1),16),new THREE.Plane(new THREE.Vector3(0,0,-1),16)];
  const fxMat=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,clippingPlanes:clips,toneMapped:false});
  renderer.localClippingEnabled=true;
  const mesh=new THREE.Group();mesh.position.copy(center);
  const disk=new THREE.Mesh(new THREE.CircleGeometry(SUPER_RADIUS,64),fxMat(0x168dff,.32));disk.rotation.x=-Math.PI/2;mesh.add(disk);
  const edge=new THREE.Mesh(new THREE.RingGeometry(SUPER_RADIUS-.1,SUPER_RADIUS,64),fxMat(0x8ef7ff,.9));edge.rotation.x=-Math.PI/2;edge.position.y=.02;mesh.add(edge);
  const wave=new THREE.Mesh(new THREE.RingGeometry(SUPER_RADIUS-.22,SUPER_RADIUS,64),fxMat(0xb9fdff,.95));wave.rotation.x=-Math.PI/2;wave.position.y=.05;wave.scale.setScalar(.08);mesh.add(wave);
  const flashMaterial=fxMat(0x63cdff,.95);
  flashMaterial.map=art?.glow??null;
  flashMaterial.blending=THREE.AdditiveBlending;
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(SUPER_RADIUS*2,SUPER_RADIUS*2),flashMaterial);
  flash.rotation.x=-Math.PI/2;flash.position.y=.07;flash.scale.setScalar(.22);mesh.add(flash);
  const flames=[],embers=[];
  for(let i=0;i<28;i++){
    const angle=i*2.39996,radius=Math.sqrt((i+.5)/28)*(SUPER_RADIUS-.6),height=1.2+(i%5)*.27;
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.38,height,6),fxMat(i%2?0x1a9dff:0x9beeff,.85));flame.position.set(Math.cos(angle)*radius,height/2,Math.sin(angle)*radius);mesh.add(flame);flames.push(flame);
  }
  for(let i=0;i<20;i++){
    const angle=i*2.39996,radius=Math.sqrt((i+.5)/20)*(SUPER_RADIUS-.4);
    const ember=new THREE.Mesh(new THREE.OctahedronGeometry(.11),fxMat(0xb3ffff,.9));ember.position.set(Math.cos(angle)*radius,.3,Math.sin(angle)*radius);mesh.add(ember);embers.push(ember);
  }
  scene.add(mesh);if(explosions.length>=8)disposeExplosion(explosions.shift());
  explosions.push({id:explosionCount,mesh,life:1.2,disk,edge,wave,flash,flames,embers});beep(65,.25,'sawtooth',.09);
  if(visualOnly)return;
  for(const p of players){
    if(p.alive&&owner&&p.team!==owner.team&&p.protection<=0&&p.dash<=0&&Math.abs(p.floorY-center.y)<1.65&&Math.hypot(p.x-center.x,p.z-center.z)<=SUPER_RADIUS){
      if(damagePlayer(p,owner,hitDamage.blast)&&sudden&&!infinityMode){finish(owner.team);return}
    }
  }
  checkWin();
}
function updateExplosions(dt){
  for(let i=explosions.length-1;i>=0;i--){
    const fx=explosions[i];fx.life-=dt;const age=1.2-fx.life,fade=Math.max(0,fx.life/1.2);
    fx.disk.material.opacity=fade*.32;fx.edge.material.opacity=fade*.9;
    fx.flash.scale.setScalar(Math.min(1,.22+age*4));
    fx.flash.material.opacity=Math.max(0,1-age*2.8);
    fx.wave.scale.setScalar(Math.min(1,.08+age/.5));fx.wave.material.opacity=Math.max(0,1-age/.8);
    fx.flames.forEach((flame,n)=>{flame.scale.y=Math.max(.01,Math.min(1,fx.life/.75))*(1+Math.sin(age*20+n)*.12);flame.material.opacity=Math.max(0,1-age/1.05)*.85});
    fx.embers.forEach((ember,n)=>{ember.position.y+=dt*(1.1+n%3*.3);ember.material.opacity=fade*.9});
    if(fx.life<=0){disposeExplosion(fx);explosions.splice(i,1)}
  }
}

function drawFire(){
  fireColumns.count=fireGround.count=hazards.length;
  if(!hazards.length)return;
  for(let i=0;i<hazards.length;i++){
    const h=hazards[i],fade=Math.min(1,h.life/.5),height=((h.super?1.1:.65)+Math.sin(fireClock*16+i)*.18)*fade;
    dummy.position.set(h.x,(h.y??0)+height/2+.04,h.z);dummy.rotation.set(.15*Math.sin(fireClock*9+i),i,.14*Math.cos(fireClock*8+i));dummy.scale.set(fade,height,fade);dummy.updateMatrix();fireColumns.setMatrixAt(i,dummy.matrix);fireColumns.setColorAt(i,fireColors[(h.super?3:0)+i%3]);
    dummy.position.y=(h.y??0)+.045;dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.setScalar(fade);dummy.updateMatrix();fireGround.setMatrixAt(i,dummy.matrix);fireGround.setColorAt(i,fireLight[Number(h.super===true)]);
  }
  dummy.rotation.set(0,0,0);fireColumns.instanceMatrix.needsUpdate=true;fireGround.instanceMatrix.needsUpdate=true;fireColumns.instanceColor.needsUpdate=true;fireGround.instanceColor.needsUpdate=true;
}

let firstPerson=false,cameraWasEye=false,cameraSnap=false;
let lookYaw=0,lookPitch=-.13;
const viewYaw=()=>lookYaw+(controlled.team===1?Math.PI:0);
function lookAround(dx,dy){
  lookYaw=(lookYaw-dx*.006)%(2*Math.PI);
  lookPitch=clamp(lookPitch-dy*.004,-1.25,1.25);
  touchAutoAim=false;touchAim=null;mouse.set(0,0);
}
$('game').addEventListener('wheel',event=>{
  if(!firstPerson||phase!=='playing')return;
  event.preventDefault();
  const units=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
  lookAround(event.deltaX*units,event.deltaY*units);
},{passive:false});
function viewMovement(x,z){
  const yaw=viewYaw(),cos=Math.cos(yaw),sin=Math.sin(yaw);
  return {x:x*cos+z*sin,y:z*cos-x*sin};
}
let touchEnabled=false,touchAutoAim=true,touchMove=null,touchAim=null;
let players=[],balls=[],particles=[],controlled,phase='intro',remaining=120,sudden=false,score=[0,0],round=0,charge=0,charging=false,keys={},mouse=new THREE.Vector2(0,0),aim=new THREE.Vector3(0,0,-7),msgTime=0,muted=false,audio,activeBeeps=0;
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.9),clock={last:performance.now(),getDelta(){let now=performance.now(),dt=(now-this.last)/1000;this.last=now;return dt}};
const soundEvents=[];
let soundSequence=0,lastRemoteSound=0,resumingAudio;
export function unlockGameAudio(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audio??=new Audio();
  if(audio.state!=='running'&&!resumingAudio){
    resumingAudio=audio.resume().finally(()=>{resumingAudio=undefined});
    resumingAudio.catch(()=>{});
  }
  return audio;
}
function beep(freq=300,duration=.08,type='sine',volume=.06){
  if(globalThis.__COURTSIDE_SERVER__){
    soundEvents.push([++soundSequence,freq,duration,type,volume]);
    if(soundEvents.length>12)soundEvents.shift();
    return;
  }
  if(muted||activeBeeps>=16||!audio)return;
  if(audio.state!=='running'){
    resumingAudio?.then(()=>beep(freq,duration,type,volume),()=>{});
    return;
  }
  const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
  o.type=type;
  o.frequency.setValueAtTime(freq,now);
  o.frequency.exponentialRampToValueAtTime(freq*.55,now+duration);
  g.gain.setValueAtTime(volume,now);
  g.gain.exponentialRampToValueAtTime(.001,now+duration);
  o.connect(g);
  g.connect(audio.destination);
  activeBeeps++;
  o.onended=()=>{activeBeeps--;o.disconnect();g.disconnect()};
  o.start(now);o.stop(now+duration);
}
function message(s,t=2){$('message').textContent=s;msgTime=t}
const jerseyTextures=new Map(),jerseyPrints=new Map();
const jerseyMaterials=[0,1,2,3].map(team=>({shirt:new THREE.MeshStandardMaterial({color:[0x249f95,0xf47f68,0xf4bc4e,0xad83e8][team],roughness:.85}),trim:new THREE.MeshStandardMaterial({color:team?0x4d2932:0xffedbc,roughness:.85})}));
const legendJersey={shirt:new THREE.MeshStandardMaterial({color:0xd1972f,roughness:.65}),trim:mat(0x282036)};
const bossJersey={shirt:mat(0x251b37),trim:mat(0xff9c48)};
const bossScale=1.55;
const bossAttacks=['Meteor Slam','normal','Curveball','normal'];
function playerJersey(team,character){return character==='legend'?legendJersey:jerseyMaterials[team]}
const athleteLooks={
  allrounder:{chest:1,waist:1,head:1,gear:0xf5efdf,hair:0x392822,badge:'★'},
  sprinter:{chest:.9,waist:.9,head:.94,gear:0xffdf75,hair:0x2f2021,badge:'»'},
  powerhouse:{chest:1.22,waist:1.12,head:1.08,gear:0x243044,hair:0x684333,badge:'◆'},
  acrobat:{chest:.93,waist:.88,head:.97,gear:0x8be8ff,hair:0x171624,badge:'▲'},
  support:{chest:.96,waist:.94,head:1.02,gear:0xccff9f,hair:0x573127,badge:'+'},
  legend:{chest:1.07,waist:.98,head:1,gear:0xffe5a1,hair:0x392822,badge:'♛'},
  boss:{chest:1.25,waist:1.13,head:1.09,gear:0xffa451,hair:0x322024,badge:'◆'},
};
function jerseyTexture(key,team,id,style,gear){
  if(jerseyTextures.has(key))return jerseyTextures.get(key);
  const c=document.createElement('canvas');c.width=256;c.height=320;
  const ctx=c.getContext('2d'),name=style==='boss'?'FOUNDRY':style==='legend'?'LEGEND':teamNames[team];
  ctx.fillStyle='#fff8e9';ctx.textAlign='center';ctx.font='bold 33px sans-serif';ctx.fillText(name,128,81);
  ctx.font='900 150px Arial';
  const number=String(id+1).padStart(2,'0');
  if(art){ctx.lineWidth=9;ctx.strokeStyle='#142538';ctx.strokeText(number,128,217);}
  ctx.fillText(number,128,217);
  ctx.fillStyle=new THREE.Color(gear).getStyle();
  ctx.fillRect(88,239,21,4);ctx.fillRect(147,239,21,4);
  ctx.font='bold 38px sans-serif';ctx.fillText(athleteLooks[style].badge,128,253);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  jerseyTextures.set(key,texture);return texture;
}
const playerSkin=[0xdba37f,0x9d6147,0xefbb94,0x714331,0xc48863].map(color=>mat(color));
const modelGeometries=new Map();
const modelMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83});
const partSphere=new THREE.SphereGeometry(1,12,9);
const headGeometry=new THREE.SphereGeometry(1,20,16);
const headVertices=headGeometry.attributes.position;
for(let i=0;i<headVertices.count;i++){
  const x=headVertices.getX(i),y=headVertices.getY(i),z=headVertices.getZ(i);
  const jaw=Math.max(0,-y);
  headVertices.setXYZ(i,x*(1-.22*jaw*jaw),y,z>0?Math.pow(z,.74):z);
}
headGeometry.computeVertexNormals();
const jerseyProfile=new THREE.LatheGeometry([
  [0,-.5],[.81,-.5],[.85,-.43],[.88,-.2],[.96,.12],[1,.27],[.91,.39],[.52,.49],[0,.5]
].map(([radius,y])=>new THREE.Vector2(radius,y)),16);
const partCylinder=new THREE.CylinderGeometry(.88,1,1,10);
const partBox=new THREE.BoxGeometry(1,1,1);
const printPlane=new THREE.PlaneGeometry(.48,.54);
printPlane.userData.shared=true;
function modelMesh(key,build){
  if(!modelGeometries.has(key)){
    const positions=[],normals=[],colors=[];
    const add=(primitive,color,x,y,z,width,height,depth)=>{
      const shape=primitive.toNonIndexed();
      shape.scale(width,height,depth).translate(x,y,z);
      positions.push(...shape.attributes.position.array);
      normals.push(...shape.attributes.normal.array);
      for(let i=0;i<shape.attributes.position.count;i++)colors.push(color.r,color.g,color.b);
      shape.dispose();
    };
    build(
      (color,...dims)=>add(partSphere,new THREE.Color(color),...dims),
      (color,...dims)=>add(partCylinder,new THREE.Color(color),...dims),
      (color,...dims)=>add(partBox,new THREE.Color(color),...dims),
      (color,...dims)=>add(jerseyProfile,new THREE.Color(color),...dims),
      (color,...dims)=>add(headGeometry,new THREE.Color(color),...dims)
    );
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.userData.shared=true;modelGeometries.set(key,geometry);
  }
  const mesh=new THREE.Mesh(modelGeometries.get(key),modelMaterial);
  mesh.castShadow=true;return mesh;
}
function addPlayerBody(g,team,id,character,boss){
  const look=character ? characters[character].look : (team*2+id)%playerSkin.length;
  const complexion=playerSkin[look],skinColor=complexion.color;
  const style=boss?'boss':character??'allrounder';
  const {chest,waist,head,gear,hair}=athleteLooks[style];
  const {shirt,trim}=boss?bossJersey:playerJersey(team,character);
  const jersey=shirt.color,accent=trim.color,shorts=0x23262d;
  const broad=character==='powerhouse';
  const faceShade=skinColor.clone().multiplyScalar(.7);
  const hairLight=new THREE.Color(hair).lerp(new THREE.Color(0xd49665),.14);
  g.add(modelMesh(`body:${team}:${look}:${style}`,(oval,tube,boxPart,tailored,face)=>{
    tailored(jersey,0,1.289,0,.356*chest,.67,.265);
    oval(shorts,0,.907,0,.319*waist,.158,.224);
    tube(accent,0,1.007,0,.306*waist,.039,.219);
    for(const side of [-1,1]){
      oval(accent,side*.282*chest,1.18,0,.028,.177,.109);
    }
    tube(skinColor,0,1.638,0,.092,.165,.094);
    tube(accent,0,1.608,0,.134,.048,.128);
    if(boss){
      for(const side of [-1,1]){
        oval(0x181227,side*.409,1.55,.004,.183,.139,.236);
        oval(gear,side*.421,1.609,.016,.154,.059,.202);
        boxPart(gear,side*.29,1.31,.18,.093,.045,.073);
      }
    }
  }));
  const portrait=modelMesh(`head:${look}:${style}`,(oval,tube,boxPart,tailored,face)=>{
    face(skinColor,0,1.865,0,.203*head,.226,.184);
    oval(hair,0,1.986,-.045,.207*head,.141,.18);
    oval(hair,0,1.905,-.133,.188*head,.127,.087);
    for(const side of [-1,1]){
      oval(skinColor,side*.194*head,1.858,-.006,.036,.059,.038);
      oval(faceShade,side*.217*head,1.863,.006,.014,.034,.024);
      oval(0xddd2bf,side*.076*head,1.9,.163,.031,.014,.014);
      oval(0x372b29,side*.075*head,1.9,.175,.012,.013,.007);
      oval(hair,side*.074*head,1.934,.161,.046,.01,.015);
    }
    oval(skinColor,0,1.842,.173,.027,.038,.035);
    oval(faceShade,0,1.772,.175,.039,.008,.008);
    if(style==='allrounder'||style==='legend'){
      for(const [x,y,z,w,h,d] of [[-.086,2.055,.06,.129,.101,.139],[.035,2.048,.035,.146,.085,.14],[-.158,2.014,.086,.062,.075,.099]]){
        oval(hairLight,x,y,z,w,h,d);
      }
      if(style==='legend'){
        tube(0xffdf72,0,1.997,-.024,.214,.043,.212);
        boxPart(0xffe6a4,0,2.007,.191,.119,.067,.021);
      }
    }
    if(broad&&!boss){
      oval(hairLight,0,2.048,.038,.19,.07,.148);
      oval(hair,0,1.729,.144,.077,.025,.022);
    }
    if(boss){
      boxPart(0x140f25,0,1.91,.176,.369,.119,.071);
      boxPart(0xff9a54,0,1.909,.216,.297,.035,.018);

    }
    if(style==='support'){
      oval(hair,0,2.095,-.163,.123,.128,.143);
      for(const side of [-1,1])oval(hairLight,side*.134,1.978,.047,.08,.118,.126);
      tube(gear,0,1.995,.002,.202,.035,.19);
      for(const side of [-1,1])oval(gear,side*.21,1.824,.015,.02,.02,.02);
    }
    if(style==='sprinter'){
      tube(gear,0,1.979,-.008,.211,.046,.219);
      oval(gear,0,1.98,-.222,.054,.052,.054);
      oval(hair,0,1.889,-.286,.096,.135,.112);
      oval(hairLight,.025,1.743,-.322,.064,.145,.067);
      oval(hairLight,-.04,2.068,.032,.15,.079,.139);
    }
    if(style==='acrobat'){
      for(let i=0;i<9;i++){
        const angle=i*Math.PI*2/9;
        oval(i%3===0?hairLight:hair,.13*Math.cos(angle),2.052+.018*(i%3),.117*Math.sin(angle),.085,.091,.081);
      }
      oval(hair,0,2.133,0,.101,.085,.098);
      boxPart(0x24324f,0,1.904,.173,.32,.06,.049);
      for(const side of [-1,1]){
        oval(0x21334f,side*.077,1.903,.194,.085,.044,.033);
        oval(gear,side*.077,1.905,.217,.066,.027,.012);
      }
    }
  });
  const headScale=boss?.87:.79;
  portrait.scale.set(headScale,headScale,headScale);
  portrait.position.y=1.65*(1-headScale);
  g.add(portrait);
  const key=`${team}:${id}:${style}`;
  if(!jerseyPrints.has(key))jerseyPrints.set(key,new THREE.MeshStandardMaterial({
    map:jerseyTexture(key,team,id,style,gear),roughness:.85,alphaTest:.3,
  }));
  for(const side of [-1,1]){
    const print=new THREE.Mesh(printPlane,jerseyPrints.get(key));
    print.position.set(0,1.29,side*.267);if(side<0)print.rotation.y=Math.PI;g.add(print);
  }
  const limbs=[],knees=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.168*waist,.815,0);
    leg.add(modelMesh(`thigh:${look}:${team}:${style}:${side}`,(oval,tube,boxPart)=>{
      tube(shorts,0,-.137,0,.133*waist,.30,.128*waist);
      tube(jersey,0,-.264,0,.131*waist,.041,.13*waist);
      boxPart(accent,side*.115*waist,-.14,0,.024,.22,.045);
      oval(skinColor,0,-.313,0,.093,.085,.088);
    }));
    const knee=new THREE.Group();knee.position.y=-.345;
    knee.add(modelMesh(`shin:${look}:${team}:${style}`,(oval,tube,boxPart)=>{
      tube(skinColor,0,-.126,.007,.081,.29,.078);
      tube(0xf6ecdb,0,-.275,.005,.082,.143,.085);
      oval(0x263044,0,-.388,.069,.111,.083,.172);
      oval(gear,0,-.401,.16,.099,.051,.083);
      oval(0x151c2b,0,-.395,-.046,.1,.064,.068);
      boxPart(0xe6dfce,0,-.452,.065,.197,.032,.263);
      boxPart(jersey,0,-.343,.11,.13,.025,.056);
      for(const lace of [0,1,2])boxPart(0xf8ecd7,0,-.33-lace*.015,.087+lace*.029,.097,.012,.012);
      if(character==='acrobat')oval(0x283557,0,-.03,.075,.097,.111,.064);
    }));
    leg.add(knee);knees.push(knee);
    g.add(leg);limbs.push(leg);
  }
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.333*chest,1.485,0);
    arm.rotation.z=side*.13;
    arm.add(modelMesh(`arm:${team}:${look}:${style}:${side}`,(oval,tube,boxPart)=>{
      const longSleeve=style==='support';
      oval(jersey,0,-.075,0,.113*chest,.123,.108*chest);
      tube(jersey,0,-.15,0,.104*chest,.196,.103*chest);
      tube(accent,0,-.223,0,.104*chest,.031,.103*chest);
      tube(gear,0,-.19,0,.101*chest,.017,.102*chest);
      oval(longSleeve?jersey:skinColor,0,-.293,.004,.082*chest,.123,.081*chest);
      oval(longSleeve?jersey:skinColor,0,-.425,.03,.069*chest,.141,.074*chest);
      oval(skinColor,0,-.55,.046,.061,.082,.05);
      oval(skinColor,.019,-.604,.047,.035,.04,.039);
      oval(skinColor,-side*.042,-.553,.077,.029,.054,.03);
      tube(gear,0,-.49,.036,.071*chest,.055,.076*chest);
      if(broad){
        tube(0x243044,0,-.352,.02,.084*chest,.214,.087*chest);
        tube(gear,0,-.364,.023,.089*chest,.062,.092*chest);
      }
    }));
    g.add(arm);limbs.push(arm);
  }
  return {limbs,knees,complexion};
}
const auraGeometry=new THREE.RingGeometry(.965,1,64);
const auraMaterial=new THREE.MeshBasicMaterial({color:0xb5ff8a,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
const healthBarWidth=1.4;
const healthBarGeometry=new THREE.PlaneGeometry(1,1);
healthBarGeometry.userData.shared=true;
const healthBarTrack=new THREE.MeshBasicMaterial({color:0x18232f});
const healthBarColors=[0x63f1ca,0xff8c81,0xffd35d,0xcaa5ff].map(color=>new THREE.MeshBasicMaterial({color}));
function addHealthBar(player){
  const group=new THREE.Group();
  group.position.y=2.52;
  const track=new THREE.Mesh(healthBarGeometry,healthBarTrack);
  track.scale.set(healthBarWidth+.12,.24,1);
  const fill=new THREE.Mesh(healthBarGeometry,healthBarColors[player.team]);
  fill.scale.y=.14;
  fill.position.z=.009;
  group.add(track,fill);
  player.g.add(group);
  return {group,fill};
}
function updateHealthBars(active,eyeView){
  for(const player of players){
    const visible=healthMode&&active&&player.alive&&(!eyeView||player!==controlled);
    if(!player.healthBar&&!visible)continue;
    const {group,fill}=player.healthBar??=addHealthBar(player);
    group.visible=visible;
    if(!visible)continue;
    const fraction=clamp(player.health/player.maxHealth,0,1);
    fill.scale.x=healthBarWidth*fraction;
    fill.position.x=(fill.scale.x-healthBarWidth)*.5;
    group.quaternion.copy(player.g.quaternion).invert().multiply(camera.quaternion);
  }
}
function makePlayer(team,id,character=null,boss=false,upgrades=null){
  const [x,z]=spawnPoint(team,id),g=new THREE.Group();
  const rig=new THREE.Group();rig.rotation.order='YXZ';g.add(rig);
  const {limbs,knees,complexion}=addPlayerBody(rig,team,id,character,boss);
  if(boss)g.scale.setScalar(bossScale);
  const marker=new THREE.Mesh(new THREE.RingGeometry(.65,.74,40),new THREE.MeshBasicMaterial({color:0xb8ffdb,side:THREE.DoubleSide}));
  marker.rotation.x=-Math.PI/2;marker.position.y=.055;g.add(marker);
  g.position.set(x,0,z);g.rotation.y=team?0:Math.PI;marker.visible=team===0&&id===humanId();
  scene.add(g);
  let aura=null;
  if(character==='support'&&!globalThis.__COURTSIDE_SERVER__){
    aura=new THREE.Mesh(auraGeometry,auraMaterial);
    aura.rotation.x=-Math.PI/2;
    aura.visible=false;
    scene.add(aura);
  }
  const stats=upgradedStats(character,upgrades);
  const maxHealth=stats.maxHealth;
  return {g,rig,team,id,character,boss,bossAttackIndex:0,stats,maxHealth,upgradeLevels:upgrades,complexion,limbs,knees,marker,x,z,visualYaw:g.rotation.y,gait:0,pace:0,runBlend:0,dodgeLean:0,alive:true,floorY:0,health:maxHealth,nextFireHit:0,lifeId:0,blockTime:0,jumpY:0,jumpV:0,jumpCd:0,
    aura,auraRadius:character==='support'?supportAura.start:0,
    roundStats:{throws:0,hits:0,outs:0,catches:0,blocks:0},
    superMeter:0,superArmed:false,outTime:0,protection:0,ball:null,cool:1+Math.random(),dodge:0,dash:0,
    catchCd:0,catchTime:0,wind:0,throwPose:0,throwPlan:null,navPoint:null,target:null,
    dir:new THREE.Vector3(0,0,-1),move:new THREE.Vector3(),seed:Math.random()*6};
}
function hasSupportBuff(p){
  return p.alive&&players.some(ally=>ally!==p&&ally.alive&&ally.team===p.team&&ally.auraRadius>0&&Math.abs(p.floorY-ally.floorY)<1&&
    (ally.x-p.x)**2+(ally.z-p.z)**2<=ally.auraRadius**2);
}
function updateAuraVisuals(active){
  for(const p of players){
    if(!p.aura)continue;
    p.aura.visible=active&&p.alive;
    if(!p.aura.visible)continue;
    p.aura.position.set(p.g.position.x,p.floorY+.065,p.g.position.z);
    p.aura.scale.setScalar(p.auraRadius);
  }
  document.body?.classList.toggle('support-buff',active&&hasSupportBuff(controlled));
}
const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const blend=(from,to,alpha)=>from+(to-from)*alpha;
function animatePlayer(p,dx,dz,dt){
  const rate=1-Math.exp(-dt*18),distance=Math.hypot(dx,dz),speed=distance/dt;
  const airborne=p.jumpY>.08,rolling=p.dash>0;
  const grounded=!airborne&&!rolling;
  const run=clamp((speed-2.8)/(6.4-2.8),0,1);
  p.pace=blend(p.pace,clamp(speed/2.2,0,1),rate);
  if(grounded){
    p.runBlend=blend(p.runBlend,run*run*(3-2*run),rate);
    // A running cycle covers more ground, so cadence rises without rapid foot shuffling.
    const cycleDistance=blend(1.95,3.1,p.runBlend);
    p.gait=(p.gait+distance/cycleDistance*Math.PI*2)%(Math.PI*2);
  }

  // Movement is expressed relative to aim so backpedals and side steps read differently.
  const yaw=p.g.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const magnitude=Math.max(.001,distance);
  const side=(dx*cos-dz*sin)/magnitude,forward=(dx*sin+dz*cos)/magnitude;
  const defend=p.catchTime>0||p.blockTime>0;
  const acting=defend||p.throwPose>0||!!p.ball;
  const turn=acting?0:side*.57*p.pace;
  p.visualYaw+=angleDelta(p.visualYaw,yaw+turn)*rate;
  p.rig.rotation.y=angleDelta(yaw,p.visualYaw);

  const tuck=rolling?Math.sin(Math.PI*clamp(1-p.dash/.24,0,1))*.7+.3:0;
  p.dodgeLean=blend(p.dodgeLean,tuck,1-Math.exp(-dt*25));
  const dodgeSide=p.dir.x*cos-p.dir.z*sin,dodgeForward=p.dir.x*sin+p.dir.z*cos;
  const stride=Math.sin(p.gait),lift=Math.cos(p.gait);
  const weight=grounded?p.pace:0;
  const strideAngle=blend(.37,.84,p.runBlend);
  const kneeLift=blend(.36,1.03,p.runBlend);
  const armSwing=blend(.24,.62,p.runBlend);
  const lean=blend(.035,.24,p.runBlend);
  p.rig.rotation.x=blend(p.rig.rotation.x,forward*lean*weight+dodgeForward*.58*p.dodgeLean,rate);
  p.rig.rotation.z=blend(p.rig.rotation.z,-side*lean*.7*weight-dodgeSide*.88*p.dodgeLean,rate);
  const rise=blend(.028*Math.abs(lift),.102*Math.abs(stride),p.runBlend);
  p.rig.position.y=blend(p.rig.position.y,rise*weight-.08*p.dodgeLean,rate);
  p.rig.scale.y=1-.21*p.dodgeLean;
  for(let i=0;i<2;i++){
    const leg=p.limbs[i],legSide=i===0?-1:1;
    const step=stride*legSide;
    const swing=-step*forward*strideAngle*weight;
    leg.rotation.x=blend(leg.rotation.x,airborne?-.52:swing-.4*p.dodgeLean,rate);
    leg.rotation.z=blend(leg.rotation.z,legSide*.06+side*step*strideAngle*.68*weight,rate);
    p.knees[i].rotation.x=blend(p.knees[i].rotation.x,airborne?.8:Math.max(0,lift*legSide)*kneeLift*weight+.62*p.dodgeLean,rate);
  }
  const power=p.networkHuman?Math.min(1,(p.netCharge||0)/1.1):p===controlled?charge:Math.min(1,p.wind/1.1);
  const left=defend?-1.5:rolling?-.85:-stride*armSwing*weight;
  const right=defend?-1.5:p.throwPose>0?-1.55:p.ball?-(.7+power*1.3):rolling?-.85:stride*armSwing*weight;
  p.limbs[2].rotation.x=blend(p.limbs[2].rotation.x,left,rate);
  p.limbs[3].rotation.x=blend(p.limbs[3].rotation.x,right,rate);
}
function resetPlayerPose(p){
  p.visualYaw=p.g.rotation.y;p.pace=p.gait=p.runBlend=p.dodgeLean=0;
  p.rig.rotation.set(0,0,0);p.rig.position.y=0;p.rig.scale.y=1;
  p.limbs.forEach((limb,i)=>{limb.rotation.x=0;if(i<2)limb.rotation.z=0});
  p.knees.forEach(knee=>knee.rotation.x=0);
}
function copyReplicaPose(p,dt){
  if(!p.poseTarget)return;
  const {rotation,limbs,pose}=p.poseTarget,alpha=1-Math.exp(-dt*24);
  for(let i=0;i<4;i++)p.limbs[i].rotation.x=blend(p.limbs[i].rotation.x,limbs[i],alpha);
  if(!pose)return;
  const [yaw,pitch,roll,y,stretch,left,right,leftKnee,rightKnee]=pose;
  p.visualYaw+=angleDelta(p.visualYaw,yaw)*alpha;
  p.rig.rotation.y=angleDelta(rotation,p.visualYaw);
  p.rig.rotation.x=blend(p.rig.rotation.x,pitch,alpha);
  p.rig.rotation.z=blend(p.rig.rotation.z,roll,alpha);
  p.rig.position.y=blend(p.rig.position.y,y,alpha);
  p.rig.scale.y=blend(p.rig.scale.y,stretch,alpha);
  p.limbs[0].rotation.z=blend(p.limbs[0].rotation.z,left,alpha);
  p.limbs[1].rotation.z=blend(p.limbs[1].rotation.z,right,alpha);
  p.knees[0].rotation.x=blend(p.knees[0].rotation.x,leftKnee,alpha);
  p.knees[1].rotation.x=blend(p.knees[1].rotation.x,rightKnee,alpha);
}
const practiceRoles=['Target','Moving','Block'];
function makeDummy(id){
  const dummy=makePlayer(1,id);
  dummy.dummy=practiceRoles[id];dummy.reaction=0;dummy.readyTime=0;
  dummy.x=(id-1)*4.3;dummy.z=stage==='course'?-8.5:stage==='range'?-3.5:-3;
  if(dummy.dummy==='Moving')dummy.patrolTime=0;
  dummy.g.position.set(dummy.x,dummy.floorY,dummy.z);dummy.g.rotation.y=0;dummy.visualYaw=0;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#173444';ctx.fillRect(0,0,256,64);
  ctx.fillStyle='#fff1a1';ctx.font='bold 34px sans-serif';ctx.textAlign='center';
  ctx.fillText(dummy.dummy.toUpperCase()+' DUMMY',128,44);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map}));
  label.position.y=2.55;label.scale.set(2.05,.51,1);dummy.g.add(label);
  dummy.practiceLabel=label;
  return dummy;
}
function reactDummy(dummy,text,color){
  dummy.reaction=.4;dummy.readyTime=.65;
  burst(new THREE.Vector3(dummy.x,dummy.floorY+1.1,dummy.z),color);
  message(text,1.4);beep(750,.08,'triangle');
}
function updateDummy(dummy,dt){
  dummy.reaction=Math.max(0,dummy.reaction-dt);
  dummy.readyTime=Math.max(0,dummy.readyTime-dt);
  dummy.throwPose=Math.max(0,dummy.throwPose-dt);
  const previousX=dummy.x;
  if(dummy.dummy==='Moving'){
    dummy.patrolTime=(dummy.patrolTime+dt)%4;
    dummy.x=2.8*Math.sin(dummy.patrolTime*Math.PI/2);
    dummy.g.position.x=dummy.x;
  }
  dummy.blockTime=dummy.dummy==='Block'&&!dummy.readyTime?1:0;
  dummy.g.rotation.y=Math.atan2(controlled.x-dummy.x,controlled.z-dummy.z);
  dummy.g.scale.setScalar(1+.14*dummy.reaction/.4);
  dummy.marker.visible=true;
  dummy.marker.material.color.set(dummy.reaction>0?0xffed9a:0xc8d3e1);
  animatePlayer(dummy,dummy.x-previousX,0,dt);
  dummy.rig.rotation.x+=dummy.reaction*.18;
}
function feedPracticeShot(manual=true){
  if(!trainingMode||phase!=='playing'||!controlled.alive||balls.some(b=>b.live&&b.thrower?.dummy))return;
  const ball=balls.find(b=>!b.holder&&!b.live);
  if(!ball){message('WAIT FOR A BALL TO LAND',1);return}
  const dummy=players.slice(1).sort((a,b)=>Math.hypot(a.x-controlled.x,a.z-controlled.z)-Math.hypot(b.x-controlled.x,b.z-controlled.z))[0];
  dummy.ball=ball;ball.holder=dummy;
  throwBall(dummy,.58,{x:controlled.x,y:playerHeight(controlled)+1,z:controlled.z});
  reactDummy(dummy,controlled.ball?'PRACTICE SHOT · BLOCK':'PRACTICE SHOT · CATCH',0xa5e8ff);
  if(manual)$('game').focus();
  return true;
}
function resetPractice(){
  if(!trainingMode)return;
  reset();keys={};holdTime=0;throwHistory.length=0;
  const cue=practiceDrill==='aim'?'TAKE A BALL · LAND 5 HITS':
    practiceDrill==='reaction'?'AUTO SHOTS · MAKE 5 CATCHES OR BLOCKS':
    practiceDrill==='defense'?'CALL AN INCOMING SHOT · CATCH OR BLOCK':'TRAINING RESET';
  message(cue,2.5);
  if(phase==='playing')$('game').focus();
}
let practiceDrill='free',nextReactionShot=0;
function updateReactionDrill(){
  if(!trainingMode||practiceDrill!=='reaction'||!controlled.alive||fireClock<nextReactionShot)return;
  const saves=controlled.roundStats.catches+controlled.roundStats.blocks;
  if(saves>=5)return;
  nextReactionShot=fireClock+(feedPracticeShot(false)?2.8:.2);
}
function takePracticeBall(){
  if(!trainingMode||phase!=='playing'||!controlled.alive||controlled.ball)return;
  const ball=balls.find(b=>!b.holder&&!b.live);
  if(!ball){message('WAIT FOR A BALL TO LAND',1);return}
  ball.holder=controlled;
  ball.thrower=null;
  ball.vel.set(0,0,0);
  controlled.ball=ball;
  controlled.superMeter=100;
  $('game').focus();
}
if(!globalThis.__COURTSIDE_SERVER__){
  // The menu creates these controls after the game module loads.
  document.addEventListener('change',event=>{
    if(event.target.id==='cpuDifficulty'){
      soloCpu=cpuSettings[event.target.value]||cpuSettings.standard;
      return;
    }
    if(event.target.id!=='trainingDrill'||!trainingMode)return;
    practiceDrill=event.target.value;
    resetPractice();
  });
  document.addEventListener('click',event=>{
    if(event.target.id==='trainingBall')takePracticeBall();
  });
}
function selectMatchMode(mode){
  trainingMode=mode==='training';
  healthMode=mode==='health';
  $('matchMode').value=mode;
  reset();holdTime=0;keys={};
}
if($('matchMode'))$('matchMode').onchange=event=>selectMatchMode(event.target.value);
if(!globalThis.__COURTSIDE_SERVER__){
  const picker=characterPicker('soloCharacter',()=>shopLevels);
  window.addEventListener('shop-updated',picker.update);
  $('matchMode').parentElement.parentElement.after(picker.label);
  picker.select.addEventListener('change',()=>{soloCharacter=characterId(picker.select.value,legendUnlocked)});
}
if($('trainingFeed'))$('trainingFeed').onclick=feedPracticeShot;
if($('trainingReset'))$('trainingReset').onclick=resetPractice;
if($('trainingExit'))$('trainingExit').onclick=()=>{
  if(careerMatch){endCareerMatch();return}
  phase='intro';score=Array(teamCount()).fill(0);round=0;selectMatchMode('match');
  $('overlay').style.display='flex';$('pauseScreen').hidden=true;
  $('overlay').scrollTop=0;
  $('start').textContent='Play solo';
  $('quickTraining').hidden=false;
  document.querySelector('.eyebrow').textContent='DODGEBALL';
  document.querySelector('h1').textContent='Courtside';
  document.querySelector('.intro p').textContent='Pick a court and a player to start a match.';
  document.querySelector('.tips').style.display='flex';
  document.querySelector('.intro-setup .size-select').closest('label').hidden=false;
  $('pause').innerHTML='Ⅱ <span>PAUSE</span>';
};
export function startCareerMatch(fixture){
  if(networkReplica||careerMatch||!['intro','over'].includes(phase))return false;
  careerMatch={name:fixture.name,bossHealth:fixture.bossHealth,cpu:cpuSettings[fixture.difficulty],saved:{stage,teamSize,infinityMode,bajillionMode,trainingMode,healthMode,score,round}};
  phase='intro';
  trainingMode=false;
  healthMode=!!careerMatch.bossHealth;
  infinityMode=false;
  bajillionMode=false;
  teamSize=fixture.size;
  switchStage(fixture.stage);
  score=Array(teamCount()).fill(0);
  round=0;
  document.body.classList.add('career-playing');
  $('pauseScreen').hidden=true;
  $('start').click();
  if(careerMatch.bossHealth)playBossScene(false);
  else message(fixture.name.toUpperCase()+' · WIN TO ADVANCE',3);
  return true;
}
function endCareerMatch(winner){
  const result={played:winner!==undefined,won:winner===0,stats:{...controlled.roundStats}};
  const {saved}=careerMatch;
  careerMatch=null;
  document.body.classList.remove('career-playing');
  phase='intro';
  ({teamSize,infinityMode,bajillionMode,trainingMode,healthMode}=saved);
  switchStage(saved.stage);
  score=saved.score;round=saved.round;
  reset();
  $('pauseScreen').hidden=true;
  $('pause').innerHTML='Ⅱ <span>PAUSE</span>';
  $('overlay').style.display='flex';
  $('start').textContent=trainingMode?'Start training':'Play solo';
  document.querySelector('.eyebrow').textContent='DODGEBALL';
  document.querySelector('h1').textContent='Courtside';
  document.querySelector('.intro p').textContent='Pick a court and a player to start a match.';
  document.querySelector('.tips').style.display='flex';
  window.dispatchEvent(new CustomEvent('career-result',{detail:result}));
}
function reset(){clearCrowd();clearFire();nextReactionShot=fireClock+2;for(let p of players){scene.remove(p.g);if(p.aura)scene.remove(p.aura);p.g.traverse(o=>{if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();if(o===p.marker)o.material.dispose()});if(p.practiceLabel){p.practiceLabel.material.map.dispose();p.practiceLabel.material.dispose()}}for(let b of balls){scene.remove(b.mesh,b.trail,b.flame);b.trail.geometry.dispose();b.trail.material.dispose()}for(let p of particles)scene.remove(p.m);particles=[];players=[];balls=[];if(trainingMode){
 controlled=makePlayer(0,humanId(),soloCharacter,false,shopLevels);controlled.superMeter=100;players.push(controlled);
 for(let i=0;i<practiceRoles.length;i++)players.push(makeDummy(i));
}else{
 for(let team=0;team<teamCount();team++){
  const picks=onlineCharacters
    ? onlineCharacters.slice(team*teamSize,(team+1)*teamSize)
    : Array.from({length:teamSize},(_,slot)=>team===0&&slot===humanId()?soloCharacter:null);
  const reservedSupport=picks.indexOf('support');
  let hasSupport=reservedSupport!==-1;
  for(let slot=0;slot<teamSize;slot++){
    const rotation=slot+team+Math.max(0,round);
    let character=picks[slot]??cpuRoster[rotation%cpuRoster.length];
    if(character==='support'&&slot!==reservedSupport){
      if(hasSupport||teamSize===1)character=cpuRoster[rotation%(cpuRoster.length-1)];
      else hasSupport=true;
    }
    const boss=team===1&&careerMatch?.bossHealth;
    const upgrades=onlineCharacters?onlineUpgrades?.[team*teamSize+slot]:team===0&&slot===humanId()?shopLevels:null;
    const player=makePlayer(team,slot,boss?'powerhouse':character,!!boss,upgrades);
    if(boss)player.maxHealth=player.health=boss;
    players.push(player);
  }
 }
 controlled=players[humanId()];
}
const ballCount=trainingMode?(bajillionMode?18:9):bajillionMode?teamSize*teamCount()*3:teamSize+teamCount();
for(let i=0;i<ballCount;i++){
  const pos=initialBallPosition(i,ballCount);
  const mesh=new THREE.Mesh(ballGeometry,gold);
  mesh.castShadow=true;mesh.position.copy(pos);
  const trailGeometry=new THREE.BufferGeometry();
  trailGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3).setUsage(THREE.DynamicDrawUsage));
  const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:0xffdc6c,transparent:true,opacity:.7}));
  trail.frustumCulled=false;trail.visible=false;
  const flame=new THREE.Mesh(flameShape,fireMaterial);
  flame.visible=false;
  scene.add(mesh,trail,flame);
  balls.push({mesh,trail,flame,flaming:false,homingTarget:null,homingTime:0,reflections:0,superShot:false,superOwner:null,shot:0,fireLast:new THREE.Vector3(),pos,vel:new THREE.Vector3(),live:false,thrower:null,holder:null,lock:0});
}
remaining=120;sudden=false;charge=0;charging=false;round++;sync();$('timer').textContent=(trainingMode||infinityMode||careerMatch?.bossHealth)?'∞':'2:00';$('charge').style.width='0%';$('ballStatus').textContent='WALK OVER A BALL TO PICK UP';$('jumpStatus').textContent='READY';$('dodgeStatus').textContent='READY';$('catchStatus').textContent='READY';$('returnNotice').hidden=true;}
function hudText(id,value){
  const element=$(id);
  if(element.textContent!==value)element.textContent=value;
}
function hudWidth(id,value){
  const style=$(id).style;
  if(style.width!==value)style.width=value;
}
function sync(){
  if(!art)return;
  document.body?.classList.toggle('training-mode',trainingMode);
  document.body?.classList.toggle('training-playing',trainingMode&&phase==='playing');
  $('healthHud').hidden=!healthMode||phase==='intro';
  if(healthMode){
    $('healthMeter').max=controlled.maxHealth;
    $('healthMeter').value=controlled.health;
    hudText('healthValue',Math.ceil(controlled.health)+' / '+controlled.maxHealth);
  }
  const boss=careerMatch?.bossHealth&&players[1];
  $('bossHud').hidden=!boss||phase==='intro';
  if(boss){
    $('bossMeter').max=boss.maxHealth;
    $('bossMeter').value=boss.health;
    const warning=boss.throwPlan&&boss.throwPlan!=='normal'?boss.throwPlan:'';
    const moveText=warning?`${warning} incoming`:boss.health<=boss.maxHealth/2?'SECOND WIND':'';
    hudText('bossMove',moveText);
    hudText('bossValue',`${Math.ceil(boss.health)} / ${boss.maxHealth} HP`);
  }
  hudText('superHint',trainingMode?'PICK UP A BALL TO REFILL SUPER · Q TO ARM':'+20% PER OPPONENT OUT · Q TO ARM WITH A BALL');

  for(const [id,team] of [['gold',2],['violet',3]]){
    const status=$(id+'Team');if(!status)continue;
    status.hidden=team>=teamCount();
    hudText(id+'Alive',players.filter(p=>p.team===team).map(p=>p.alive?'●':p.outTime>0?`${Math.ceil(p.outTime)}s`:'○').join(' '));
  }
hudText('modeLabel',careerMatch?'CAREER · '+careerMatch.name:trainingMode?'TRAINING':`${Array(teamCount()).fill(teamSize).join('v')}${healthMode?' / HEALTH':''}${bajillionMode?' / '+balls.length+' BALLS':''}`);hudText('homeAlive',players.filter(p=>p.team===0).map(p=>p.alive?'●':p.outTime>0?`${Math.ceil(p.outTime)}s`:'○').join(' '));hudText('awayAlive',players.filter(p=>p.team===1).map(p=>p.alive?'●':p.outTime>0?`${Math.ceil(p.outTime)}s`:'○').join(' '));hudText('series',score.join(' — '));hudText('playerName',`${controlled.stats.name.toUpperCase()} / YOU`);hudWidth('superFill',controlled.superMeter+'%');hudText('superLabel',controlled.superArmed?'SUPER ARMED · CLICK TO THROW':controlled.superMeter>=100?'SUPER READY · Q TO ARM':'SUPER · '+controlled.superMeter+'%');}
const burstGeometry=new THREE.SphereGeometry(.07,6,4),burstMaterials=new Map();
function burst(pos,color){
  if(!burstMaterials.has(color))burstMaterials.set(color,new THREE.MeshBasicMaterial({color}));
  for(let i=0;i<12&&particles.length<160;i++){
    const m=new THREE.Mesh(burstGeometry,burstMaterials.get(color));
    m.position.copy(pos);
    scene.add(m);
    particles.push({m,v:new THREE.Vector3((Math.random()-.5)*8,Math.random()*5,(Math.random()-.5)*8),life:.5});
  }
}
function damagePlayer(p,credit,amount){
  if(!healthMode||p.health<=amount)return eliminate(p,credit);
  p.health-=amount;
  burst(new THREE.Vector3(p.x,playerHeight(p)+1,p.z),0xffca75);
  beep(210,.08,'triangle');
  if(p===controlled)message(`HIT · ${Math.ceil(p.health)} HP LEFT`,1.3);
  return false;
}
function eliminate(p,credit=null) {
  if (!p || !p.alive) return false;
  if(p.dummy){reactDummy(p,p.dummy.toUpperCase()+' DUMMY HIT',0xffdb75);return false}
  if(credit&&credit!==p&&credit.team!==p.team){
    credit.superMeter=Math.min(100,credit.superMeter+20);
    credit.roundStats.outs++;
  }
  p.superArmed=false;p.netCharging=false;p.netCharge=0;p.netKeys={};p.netMove=null;
  if(!trainingMode)reactCrowd(p.team);
  if(careerMatch?.bossHealth&&p.team===1){
    careerMatch.bossDefeat={position:p.g.position.clone(),yaw:p.g.rotation.y};
  }
  const hitPosition = new THREE.Vector3(p.x,p.floorY+1,p.z);
  p.alive=false;p.health=0;p.outTime=trainingMode?2:5;p.protection=0;
  if(p.character==='support')p.auraRadius=supportAura.start;
  if(p.ball){const b=p.ball;b.holder=null;b.pos.set(p.x,p.floorY+.3,p.z);b.vel.set(0,0,0);b.live=false;b.thrower=null;extinguish(b);b.lock=.25;p.ball=null}
  p.jumpY=0;p.jumpV=0;p.jumpCd=0;p.blockTime=0;p.catchTime=0;p.catchCd=0;p.dash=0;p.dodge=0;p.wind=0;p.throwPlan=null;p.navPoint=null;p.target=null;p.move.set(0,0,0);
  p.x=p.team?14:-14;p.z=(p.team?-8:8)+(p.id-(teamSize-1)/2)*2.3;
  if(stage==='range'){[p.x,p.z]=spawnPoint(p.team,p.id,.74);}
  if(isCornerCourt()){
    const [x,z]=spawnPoint(p.team,p.id,.74);
    p.x=x;p.z=z;
  }
  p.floorY=0;p.g.position.set(p.x,0,p.z);p.g.rotation.y=p.team?-Math.PI/2:Math.PI/2;p.g.scale.setScalar(.85);
  p.marker.position.y=.055;p.marker.visible=true;p.marker.material.color.set(0xffd35d);p.marker.scale.setScalar(1);
  resetPlayerPose(p);
  burst(hitPosition,p.team?0xff9981:0x89ffcf);beep(120,.15,'sawtooth');
  if(p===controlled){charging=false;charge=0;holdTime=0;keys={};message(trainingMode?'PRACTICE HIT · BACK IN 2 SECONDS':'SIDELINED · YOU RETURN IN 5 SECONDS',3)}
  sync();
  return true;
}
function returnPlayer(p) {
  p.alive=true;p.floorY=0;p.health=p.maxHealth;p.nextFireHit=0;p.netCharging=false;p.netCharge=0;p.netKeys={};p.netMove=null;p.lifeId++;p.blockTime=0;p.jumpY=0;p.jumpV=0;p.jumpCd=0;p.outTime=0;p.protection=1.5;p.cool=1;p.dodge=0;p.catchCd=0;
  p.x=spawnX(p.id);p.z=p.team?-12:12;if(isCornerCourt()||stage==='range'||stage==='stairs')[p.x,p.z]=spawnPoint(p.team,p.id,.74);p.g.scale.setScalar(1);p.marker.position.y=.055;p.g.position.set(p.x,0,p.z);
  if(p===controlled){keys={};charging=false;charge=0;message('BACK IN · PROTECTED FOR 1.5 SECONDS',2);beep(700,.16)}
  sync();
}

const throwHistory=[];
const upAxis=new THREE.Vector3(0,1,0);
function throwBall(p,power,target,special=null){if(!p.alive||!p.ball)return;let b=p.ball;if(special==='Meteor Slam'){b.superShot=true;b.superOwner=p;b.flaming=true}else if(p.superArmed&&p.superMeter>=100){p.superMeter=0;p.superArmed=false;b.superShot=true;b.superOwner=p;b.flaming=true;power=1}p.throwPose=.22;p.roundStats.throws++;throwHistory.push({team:p.team,id:p.id,human:p===controlled||!!p.networkHuman,type:special??(b.superShot?"super":b.flaming?"overcharge":"normal"),wind:p.wind});if(throwHistory.length>80)throwHistory.shift();p.throwPlan=null;p.ball=null;b.holder=null;b.homingTarget=null;b.homingTime=0;b.reflections=0;b.thrower=p;b.live=true;b.shot=nextShotId++;b.fireLast.set(p.x,(p.boss?1.55:1.1)+playerHeight(p),p.z);b.lock=.2;b.pos.set(p.x,(p.boss?1.55:1.1)+playerHeight(p),p.z);let dir=new THREE.Vector3(target.x-p.x,0,target.z-p.z).normalize();if(dir.lengthSq()<.1)dir.set(0,0,p.team?1:-1);b.vel.copy(dir).multiplyScalar((17+power*14)*p.stats.throwScale*(hasSupportBuff(p)?supportAura.throwScale:1));b.vel.y=1.05+power*.4;if(stage==='stairs'||p.boss){
  const travel=Math.max(.15,Math.hypot(target.x-p.x,target.z-p.z)/Math.hypot(b.vel.x,b.vel.z));
  b.vel.y=clamp(((Number.isFinite(target.y)?target.y:1)-b.pos.y)/travel+2.5*travel,p.boss?-7:-4,6);
}
if(special==='Curveball'){
  b.vel.applyAxisAngle(upAxis,p.bossAttackIndex%4===3?.4:-.4);
  b.homingTarget=controlled;b.homingLife=controlled.lifeId;b.homingTime=1.35;
}p.cool=.8+Math.random()*.6;p.wind=0;beep(280+power*350,.13,'triangle');}
function finish(winner){if(infinityMode||phase!=='playing')return;
if(winner===0&&careerMatch?.bossDefeat&&!careerMatch.defeatShown){playBossScene(true);return}
phase='over';clearFire();for(const p of players){p.outTime=0;p.superArmed=false;p.catchTime=0;p.blockTime=0;p.jumpY=0;p.jumpV=0;p.jumpCd=0;p.g.position.y=p.floorY;}$('returnNotice').hidden=true;charging=false;charge=0;keys={};if(winner!==null)score[winner]++;sync();$('overlay').style.display='flex';document.querySelector('.eyebrow').textContent=`ROUND ${round} COMPLETE · ${score.map((points,i)=>teamNames[i]+' '+points).join(' · ')}`;document.querySelector('h1').innerHTML=winner===null?'ROUND<br><em>DRAW.</em>':winner===0?'COURT<br><em>CONQUERED.</em>':'NEXT<br><em>ROUND.</em>';document.querySelector('.intro p').innerHTML=winner===null?'No team wins this round.':winner===0?'North takes the win. Your court, your rules.':teamNames[winner]+' takes this round.';document.querySelector('.tips').style.display='none';$('start').innerHTML='REMATCH <span>↗</span>';beep(winner===0?700:170,.4);
if(winner===0&&!trainingMode&&!onlineCharacters&&!networkReplica&&!globalThis.__COURTSIDE_SERVER__){
  window.dispatchEvent(new CustomEvent('solo-win',{detail:{career:!!careerMatch}}));
}
if(careerMatch)endCareerMatch(winner);}
function checkWin(){
  if(infinityMode||trainingMode)return;
  const counts=Array(teamCount()).fill(0);
  for(const p of players)if(p.alive)counts[p.team]++;
  const alive=counts.map((count,team)=>count?team:null).filter(team=>team!==null);
  if(alive.length<2){finish(alive[0]??null);return}
  if(!careerMatch?.bossHealth&&remaining<=0&&!sudden){
    const leaders=alive.filter(team=>counts[team]===Math.max(...counts));
    if(leaders.length===1)finish(leaders[0]);
    else{sudden=true;message('SUDDEN DEATH · NEXT ELIMINATION WINS',5)}
  }
}
function jump(p){if(!p.alive||p.jumpY>0||p.jumpCd>0)return;p.jumpV=7.4;p.jumpY=.001;p.jumpCd=1.05;beep(370,.09,'triangle',.035)}
function dodge(p){if(!p.alive||p.dodge>0)return;p.dodge=p.stats.dodge;p.dash=.24;if(p.move.lengthSq()>.01)p.dir.copy(p.move).normalize();else p.dir.set(p.team?1:-1,0,0);beep(160,.12,'triangle')}
function catchBall(p){if(p.alive&&p.catchCd<=0){p.catchTime=p.ball?0:.24;p.blockTime=p.ball ? .24 : 0;p.catchCd=1.25;beep(p.ball?650:520,.06)}}
function reflectShot(b,p){
  const target=b.thrower;removeShotFire(b.shot);
  b.shot=nextShotId++;b.thrower=p;if(b.superShot)b.superOwner=p;
  b.reflections=(b.reflections||0)+1;b.homingTarget=target?.alive?target:null;b.homingLife=target?.lifeId;b.homingTime=2;
  const direction=target?.alive?new THREE.Vector3(target.x-p.x,playerHeight(target)-playerHeight(p),target.z-p.z).normalize():b.vel.clone().negate().normalize();
  const speed=clamp(b.vel.length(),17,31);b.vel.copy(direction).multiplyScalar(speed);
  b.pos.set(p.x,playerHeight(p)+1.1,p.z).addScaledVector(direction,.9);b.fireLast.copy(b.pos);b.live=true;b.holder=null;b.lock=.15;
  p.blockTime=0;b.mesh.position.copy(b.pos);b.trail.visible=true;
  message(`${teamNames[p.team]} BLOCK · RETURN TO SENDER`,2);beep(800,.14,'triangle');burst(b.pos,0xb3eeff);
}
function steerHoming(b,dt){
  if(!b.live||!b.homingTarget)return;const target=b.homingTarget;b.homingTime-=dt;
  if(!target.alive||target.lifeId!==b.homingLife||b.homingTime<=0){b.homingTarget=null;return}
  const speed=clamp(b.vel.length(),17,31),direction=b.vel.clone().normalize(),wanted=new THREE.Vector3(target.x,playerHeight(target)+1,target.z).sub(b.pos).normalize(),angle=direction.angleTo(wanted);
  direction.lerp(wanted,Math.min(1,dt*5/Math.max(angle,.001))).normalize();b.vel.copy(direction).multiplyScalar(speed);
}
function updateBossThrow(p,dt){
  if(!p.throwPlan){
    p.throwPlan=bossAttacks[p.bossAttackIndex++%bossAttacks.length];
    if(p.throwPlan!=='normal'){
      message(p.throwPlan.toUpperCase()+' INCOMING',1.5);
      beep(110,.2,'triangle');
    }
  }
  p.wind+=dt;
  const special=p.throwPlan;
  const phaseTwo=p.health<=p.maxHealth/2;
  if(p.wind<(special==='normal'?.6:phaseTwo?.92:1.28))return;
  const target={x:controlled.x,y:special==='Meteor Slam'?.28:playerHeight(controlled)+1,z:controlled.z};
  throwBall(p,special==='Meteor Slam'?.8:.4,target,special==='normal'?null:special);
  p.cool=phaseTwo?.6:1.15;
}
function nearestOpponent(player){
  let nearest=null,best=Infinity;
  for(const opponent of players){
    if(!opponent.alive||opponent.team===player.team)continue;
    const distance=(opponent.x-player.x)**2+(opponent.z-player.z)**2;
    if(distance<best){nearest=opponent;best=distance}
  }
  return nearest;
}
function nearestLooseBall(player){
  let nearest=null,best=Infinity;
  const shared=sharedCourt(),corners=isCornerCourt();
  for(const ball of balls){
    if(ball.holder||ball.live||ball.lock>0)continue;
    const {x,z}=ball.pos;
    if(!shared&&(corners
      ?cornerWeights(x,z).some((weight,i)=>i!==player.team&&weight>cornerLimit())
      :player.team?z>=.8:z<=-.8))continue;
    const distance=(x-player.x)**2+(z-player.z)**2;
    if(distance<best){nearest=ball;best=distance}
  }
  return nearest;
}
function updateBallVisual(ball,dt=0){
  const {mesh,trail,flame,pos,vel}=ball;
  mesh.position.copy(pos);
  if(dt)mesh.rotation.x+=dt*vel.length();
  flame.visible=ball.flaming;
  const blue=ball.superShot||ball.holder?.superArmed;
  mesh.material=ball.flaming?(blue?blueFireMaterial:fireMaterial):gold;
  if(flame.visible){
    flame.material=mesh.material;
    flame.position.copy(pos);flame.position.y+=.5;
    flame.scale.setScalar((blue?1.6:1)*(1+Math.sin(fireClock*18)*.12));
  }
  trail.visible=ball.live;
  if(!trail.visible)return;
  trail.material.color.set(blue?0x79f4ff:ball.thrower?.boss&&ball.homingTarget?0xdf9bff:0xffdc6c);
  const positions=trail.geometry.attributes.position;
  positions.setXYZ(0,pos.x,pos.y,pos.z);
  positions.setXYZ(1,pos.x-vel.x*.065,pos.y-vel.y*.065,pos.z-vel.z*.065);
  positions.needsUpdate=true;
}
const previousBallPosition=new THREE.Vector3(),nextBallPosition=new THREE.Vector3();
const flightSegment=new THREE.Vector3(),contactOffset=new THREE.Vector3();
function update(dt){const cpu=onlineCharacters?cpuSettings.standard:careerMatch?.cpu??soloCpu;if(phase!=='playing')return;checkWin();if(phase!=='playing')return;if(!infinityMode&&!trainingMode&&!careerMatch?.bossHealth)remaining-=dt;fireClock+=dt;updateReactionDrill();for(let p of players){if(p.dummy){updateDummy(p,dt);continue}if(!p.alive){p.outTime=Math.max(0,p.outTime-dt);p.marker.scale.setScalar(.6+p.outTime/5);if(p.outTime<=0)returnPlayer(p);else continue;}if(p.auraRadius>0)p.auraRadius=Math.min(supportAura.max,p.auraRadius+dt*supportAura.growth);p.jumpCd=Math.max(0,p.jumpCd-dt);if(p.jumpY>0||p.jumpV>0){p.jumpY+=p.jumpV*dt;p.jumpV-=19*dt;if(p.jumpY<=0){p.jumpY=0;p.jumpV=0;p.jumpCd=Math.max(p.jumpCd,.25)}}p.protection=Math.max(0,p.protection-dt);p.cool-=dt;p.throwPose=Math.max(0,p.throwPose-dt);p.dodge=Math.max(0,p.dodge-dt);p.catchCd=Math.max(0,p.catchCd-dt);p.catchTime=Math.max(0,p.catchTime-dt);p.blockTime=Math.max(0,p.blockTime-dt);p.dash=Math.max(0,p.dash-dt);p.move.set(0,0,0);
if(p.networkHuman){
 const k=p.netKeys||{},direction=p.team?-1:1;
 p.move.set(((k.KeyD?1:0)-(k.KeyA?1:0))*direction,0,((k.KeyS?1:0)-(k.KeyW?1:0))*direction);if(p.netMove){p.move.set(p.netMove.x*direction,0,p.netMove.y*direction);if(p.move.length()>1)p.move.normalize()}else if(p.move.lengthSq())p.move.normalize();
 if(p.netCharging&&p.ball){p.netCharge=Math.min(3,(p.netCharge||0)+dt);if(p.netCharge>=3)p.ball.flaming=true}
}else if(p===controlled){p.move.set((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));if(touchMove)p.move.set(touchMove.x,0,touchMove.y);else if(p.move.lengthSq()>0)p.move.normalize();if(firstPerson){const move=viewMovement(p.move.x,p.move.z);p.move.set(move.x,0,move.y)}if(charging&&p.ball){holdTime=Math.min(3,holdTime+dt);charge=Math.min(1,holdTime/1.1);if(holdTime>=3&&!p.ball.flaming){p.ball.flaming=true;message('OVERCHARGED · RELEASE TO LEAVE FIRE',2);beep(950,.2,'triangle')}}}else{
const threats=balls.some(b=>b.live&&b.thrower?.team!==p.team&&Math.hypot(b.pos.x-p.x,b.pos.y-playerHeight(p)-1,b.pos.z-p.z)<4);if(threats&&Math.random()<dt*cpu.reaction){if(Math.random()<.4)catchBall(p);else{p.move.x=Math.random()<.5?-1:1;dodge(p)}}
if(p.ball){if(!p.target?.alive)p.target=nearestOpponent(p);p.move.set(Math.sin(performance.now()*.0007+p.seed)*.7,0,((isCornerCourt()?0:p.team?-5:5)-p.z)*.3);if(stage==='range'&&p.target){
  const dx=p.target.x-p.x,dz=p.target.z-p.z,distance=Math.hypot(dx,dz);
  if(distance>9)p.move.set(dx,0,dz).normalize();
}
if(stage==='stairs'&&p.target&&Math.abs(p.floorY-p.target.floorY)>=2){
  const waypoint=routeStairBot(p,{x:p.target.x,y:p.target.floorY,z:p.target.z});
  p.move.set(waypoint.x-p.x,0,waypoint.z-p.z).normalize();
}
if(p.cool<=0&&p.target&&(stage!=='stairs'||Math.abs(p.floorY-p.target.floorY)<2)&&(stage!=='range'||Math.hypot(p.target.x-p.x,p.target.z-p.z)<14)){
  if(p.boss)updateBossThrow(p,dt);
  else{
  if(!p.throwPlan)p.throwPlan=p.superMeter>=100?'super':Math.random()<.4?'overcharge':'normal';
  p.wind+=dt;
  if(p.throwPlan==='overcharge'&&p.wind>=3&&!p.ball.flaming){p.ball.flaming=true;beep(720,.12,'triangle',.035)}
  if(p.wind>=(p.throwPlan==='overcharge'?3.12:cpu.windup)){
    if(p.superMeter>=100&&!p.superArmed)armSuper(p);
    let t=p.target;throwBall(p,p.throwPlan==='overcharge'?1:.25+Math.random()*.6,{y:playerHeight(t)+1,x:t.x+t.move.x*.7+(Math.random()-.5)*3*cpu.aimSpread,z:t.z+t.move.z*.7+(Math.random()-.5)*2*cpu.aimSpread})}}}}else{const b=nearestLooseBall(p);if(b){const target=stage==='stairs'?routeStairBot(p,b.pos):b.pos;p.move.set(target.x-p.x,0,target.z-p.z);if(p.move.length()>.15)p.move.normalize();}else p.move.set((spawnX(p.id)-p.x)*.2,0,((p.team?-6:6)-p.z)*.2)}}
if(p!==controlled&&!p.networkHuman)steerObstacles(p);
let speed=p===controlled||p.networkHuman?p.stats.move:4.7*p.stats.move/7.5*cpu.move;if(hasSupportBuff(p))speed*=supportAura.move;if(p.ball&&p.wind>0)speed*=.45;if(p.networkHuman?p.netCharging:p===controlled&&charging)speed*=.68;const oldX=p.x,oldZ=p.z;if(p.dash>0){p.x+=p.dir.x*20*dt;p.z+=p.dir.z*20*dt}else{p.x+=p.move.x*speed*dt;p.z+=p.move.z*speed*dt}if(isCornerCourt()){
  const {fraction}=cornerTravel(oldX,oldZ,p.x,p.z,trainingMode?-1:p.team);
  p.x=oldX+(p.x-oldX)*fraction;p.z=oldZ+(p.z-oldZ)*fraction;
}else if(stage==='range'){p.x=clamp(p.x,-rangeWidth/2+.6,rangeWidth/2-.6);p.z=clamp(p.z,-rangeLength/2+.6,rangeLength/2-.6);
}else if(trainingMode||stage==='stairs'){p.x=clamp(p.x,-11.3,11.3);p.z=clamp(p.z,-15.3,15.3);
}else{p.x=clamp(p.x,-11.3,11.3);p.z=clamp(p.z,p.team?-15.3:.48,p.team?-.48:15.3);}
resolveObstacles(p);if(stage==='stairs')moveOnStairs(p,oldX,oldZ);p.g.position.set(p.x,playerHeight(p)+(p.dash>0?.18:0),p.z);p.marker.position.y=.055-p.jumpY-(p.dash>0?.18:0);let tx=p.networkHuman?p.netAim.x:p===controlled?aim.x:p.target?.x??p.x,tz=p.networkHuman?p.netAim.z:p===controlled?aim.z:p.team?10:-10;p.g.rotation.y=Math.atan2(tx-p.x,tz-p.z);p.marker.visible=p===controlled||p.catchTime>0||p.blockTime>0||p.wind>.1||p.protection>0;p.marker.material.color.set(p.protection>0?0x6de8ff:p.blockTime>0?0x8ccfff:p.catchTime>0?0xffffff:p.throwPlan==='overcharge'&&p.wind>1.1?0xff793d:p.wind>.1?0xffca56:0xb8ffdb);p.marker.scale.setScalar(p.protection>0?1.2+Math.sin(performance.now()*.012)*.15:p.wind>0?1+Math.min(1,p.wind/3):1);animatePlayer(p,p.x-oldX,p.z-oldZ,dt);
}
for (const b of balls) {
  b.lock = Math.max(0, b.lock - dt);
  if (b.holder) {
    const p = b.holder;
    b.pos.set(p.x + Math.sin(p.g.rotation.y) * .65, playerHeight(p)+(p.boss?1.75:1.3) + (p.networkHuman?Math.min(1,(p.netCharge||0)/1.1):p === controlled ? charge : Math.min(1,p.wind/1.1)) * .5, p.z + Math.cos(p.g.rotation.y) * .65);
  } else {
    steerHoming(b,dt);
    const prev=previousBallPosition.copy(b.pos);
    const next=nextBallPosition.copy(prev).addScaledVector(b.vel,dt);
    const obstacleHit=obstacleContact(prev,next);if(obstacleHit)next.lerpVectors(prev,next,obstacleHit.t).addScaledVector(obstacleHit.normal,.005);
    // Resolve contact only along the live flight, before the first floor/wall bounce.
    let flightEnd = 1;
    if (next.y < .28 && prev.y > .28) flightEnd = Math.min(flightEnd, (.28 - prev.y) / (next.y - prev.y));
    for (const axis of ['x', 'z']) {
      const bound = stage==='range'?((axis==='x'?rangeWidth:rangeLength)/2-.3):(axis==='x'?11.65:15.65)*courtScale();
      if (Math.abs(next[axis]) > bound) flightEnd = Math.min(flightEnd, (Math.sign(next[axis]) * bound - prev[axis]) / (next[axis] - prev[axis]));
    }
    const courtWall=isCornerCourt()?cornerTravel(prev.x,prev.z,next.x,next.z):null;
    if(courtWall)flightEnd=Math.min(flightEnd,courtWall.fraction);
    b.pos.copy(next);
    b.vel.y -= 5 * dt;
    let contact = null;
    if (b.live && b.thrower) {
      const segment=flightSegment.subVectors(next,prev).multiplyScalar(clamp(flightEnd,0,1));
      const lengthSquared=segment.lengthSq()||1;
      for (const p of players) {
        if (!p.alive || p.team === b.thrower.team || p.dash > 0 || p.protection > 0) continue;
        const offset=contactOffset.set(p.x,playerHeight(p)+(p.boss?1.38:1),p.z).sub(prev);
        const t=clamp(offset.dot(segment)/lengthSquared,0,1);
        const canCatch = p.catchTime > 0 && !p.ball;
        const canBlock=p.blockTime>0&&(!!p.ball||p.dummy==='Block')&&(b.reflections||0)<8;
        // Extended hands catch a live ball before it reaches the body.
        const reach=(canCatch||canBlock?1.15:.74)+(p.boss?.33:0);
        if(offset.addScaledVector(segment,-t).lengthSq()<reach*reach&&(!contact||t<contact.t))contact={p,t,canCatch,canBlock};
      }
    }
    if (contact) {
      const {p, canCatch,canBlock} = contact;
      if(canBlock){
        p.roundStats.blocks++;
        reflectShot(b,p);
        if(p.dummy)reactDummy(p,'BLOCK DUMMY · RETURN TO SENDER',0xa7ecff);
        else if(trainingMode)message('BLOCKED · RETURN TO SENDER',2);
        continue;
      }
      const originalThrower = b.thrower;
      const damage=b.flaming?hitDamage.overcharge:hitDamage.ball;
      let knockedOut;
      if(canCatch)removeShotFire(b.shot);
      extinguish(b);
      b.live = false;
      b.thrower = null;
      if (canCatch) {
        p.roundStats.catches++;
        b.superShot=false;b.superOwner=null;
        const bossFight=careerMatch?.bossHealth;
        knockedOut=bossFight?damagePlayer(originalThrower,p,p===controlled?100:50):eliminate(originalThrower,p);
        b.holder = p;
        p.ball = b;
        p.cool = .65;
        p.catchTime = 0;
        b.vel.set(0, 0, 0);
        b.pos.set(p.x, playerHeight(p)+1.3, p.z);
        b.mesh.position.copy(b.pos);
        b.trail.visible = false;
        message(!knockedOut?(bossFight?`CATCH · ${p===controlled?100:50} DAMAGE`:'CATCH · BALL SECURED'):`${teamNames[p.team]} CATCH · ${teamNames[originalThrower.team]} 0${originalThrower.id + 1} OUT`,3);
        beep(900, .17);
        burst(new THREE.Vector3(p.x, playerHeight(p)+1, p.z), 0xffe8a3);
      } else {
        originalThrower.roundStats.hits++;
        knockedOut=damagePlayer(p,originalThrower,damage);
        if (knockedOut&&p.team !== controlled.team) message(teamNames[p.team]+' PLAYER OUT', 1.3);
      }
      if (knockedOut&&sudden&&!infinityMode) { finish(canCatch ? p.team : originalThrower.team); return; }
      checkWin();
      if (phase !== 'playing') return;
    }
    if (!contact && b.live && b.flaming) emitFire(b,prev.clone().lerp(next,clamp(flightEnd,0,1)));
    if(!contact&&obstacleHit&&flightEnd>=.999){
      explodeSuper(b);if(phase!=='playing')return;
      b.vel.reflect(obstacleHit.normal).multiplyScalar(.55);if(obstacleHit.normal.y>.5){
        if(stage==='stairs')b.vel.y=b.vel.y>.5?b.vel.y:0;
        else if(Math.hypot(b.vel.x,b.vel.z)<1.5)b.vel.x=1.5;
      }
      b.live=false;b.thrower=null;extinguish(b);beep(100,.06,'triangle',.025);
    }
    if (!b.holder) {
      const floor=.28;
      if (b.pos.y < floor) {
        explodeSuper(b);if(phase!=='playing')return;
        b.pos.y = floor;
        if (b.live) beep(90, .05, 'sine', .025);
        b.live = false;
        extinguish(b);
        b.thrower = null;
        b.vel.y = Math.abs(b.vel.y) > .8 ? Math.abs(b.vel.y) * .35 : 0;
        b.vel.x *= Math.exp(-2 * dt);
        b.vel.z *= Math.exp(-2 * dt);
      }
      if(courtWall?.wall>=0){
        b.pos.lerpVectors(prev,next,Math.max(0,courtWall.fraction-.001));
        explodeSuper(b);if(phase!=='playing')return;
        b.vel.x*= -.55;b.vel.z*= -.55;
        b.live=false;extinguish(b);b.thrower=null;
      }
      for (const axis of ['x', 'z']) {
        const bound = stage==='range'?((axis==='x'?rangeWidth:rangeLength)/2-.3):(axis==='x'?11.65:15.65)*courtScale();
        if (Math.abs(b.pos[axis]) > bound) {
          explodeSuper(b);if(phase!=='playing')return;
          b.pos[axis] = Math.sign(b.pos[axis]) * bound;
          b.vel[axis] *= -.6;
          b.live = false;
          extinguish(b);
          b.thrower = null;
        }
      }
      if (!b.live && !b.superShot && b.lock <= 0 && b.pos.y < floorBelow(b.pos.x,b.pos.z,b.pos.y+.001)+.7) {
        for (const p of players) {
          if (!p.alive || p.dummy || p.ball || p.jumpY>.35 || Math.abs(p.floorY-b.pos.y)>.7 || Math.hypot(p.x - b.pos.x, p.z - b.pos.z) >= 1.05) continue;
          b.holder = p;
          b.superShot=false;b.superOwner=null;
          b.thrower = null;
          p.ball = b;
          b.vel.set(0, 0, 0);
          p.cool = .5 + Math.random() * .8;
          if (p === controlled) { if(trainingMode)p.superMeter=100;beep(550, .06); message('BALL PICKED UP · NO ELIMINATION', 1.4); }
          break;
        }
      }
    }
  }
  if(art)updateBallVisual(b,dt);
}
updateExplosions(dt);updateFire(dt);if(phase!=='playing')return;
if(healthMode){
  for(const p of players){
    if(p.health<p.maxHealth&&hasSupportBuff(p)){
      p.health=Math.min(p.maxHealth,p.health+supportAura.healPerSecond*dt);
    }
  }
}
for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;p.m.position.addScaledVector(p.v,dt);p.v.y-=12*dt;p.m.scale.setScalar(Math.max(.01,p.life*2));if(p.life<=0){scene.remove(p.m);particles.splice(i,1)}}checkWin();msgTime-=dt;if(msgTime<=0)hudText('message','');}
function renderSoloHud(){
  if(phase!=='playing'||networkReplica)return;
  sync();
  hudText('timer',(trainingMode||infinityMode||careerMatch?.bossHealth)?'∞':sudden?'NEXT OUT':`${Math.floor(Math.max(0,remaining)/60)}:${String(Math.floor(Math.max(0,remaining)%60)).padStart(2,'0')}`);
  $('returnNotice').hidden=controlled.alive;
  if(!controlled.alive&&!firstPerson)hudText('returnNotice',`SIDELINED · BACK IN ${controlled.outTime.toFixed(1)}s`);
  hudText('ballStatus',!controlled.alive?'SIDELINED · SAME PLAYER RETURNS':controlled.protection>0?'RETURN SHIELD · '+controlled.protection.toFixed(1)+'s':controlled.ball?charging?'CHARGING SHOT':'BALL IN HAND · AIM & THROW':'WALK OVER A BALL TO PICK UP');
  hudWidth('charge',Math.round(charge*1000)/10+'%');
  hudWidth('overcharge',Math.round(Math.max(0,(holdTime-1.1)/1.9)*1000)/10+'%');
  hudText('overchargeLabel',controlled.ball?.flaming?'FIRE READY · RELEASE':holdTime>1.1?'OVERCHARGING · '+holdTime.toFixed(1)+' / 3s':'OVERCHARGE · HOLD 3s');
  hudText('jumpStatus',controlled.jumpY>.6?'AIRBORNE':controlled.jumpCd>0?controlled.jumpCd.toFixed(1)+'s':'READY');
  hudText('dodgeStatus',controlled.dodge>0?controlled.dodge.toFixed(1)+'s':'READY');
  hudText('defenseLabel',controlled.ball?'BLOCK':'CATCH');
  hudText('catchStatus',controlled.blockTime>0?'BLOCK!':controlled.catchTime>0?'CATCH!':controlled.catchCd>0?controlled.catchCd.toFixed(1)+'s':'READY');
}
const aimRing=new THREE.Mesh(new THREE.RingGeometry(.35,.43,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,side:THREE.DoubleSide}));aimRing.rotation.x=-Math.PI/2;scene.add(aimRing);const aimLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineDashedMaterial({color:0xffffff,transparent:true,opacity:.35,dashSize:.35,gapSize:.25}));aimLine.frustumCulled=false;
const aimLinePosition=aimLine.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
const aimLineDistance=new THREE.BufferAttribute(new Float32Array(2),1).setUsage(THREE.DynamicDrawUsage);
aimLine.geometry.setAttribute('lineDistance',aimLineDistance);
scene.add(aimLine);
function resize(){const width=document.documentElement?.clientWidth||innerWidth,height=document.documentElement?.clientHeight||innerHeight;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix()}window.addEventListener('resize',resize);resize();
function pause(){if(networkReplica){window.dispatchEvent(new Event('online-pause'));return}if(phase==='playing'){phase='paused';for(const p of players){p.blockTime=0;p.catchTime=0}stopCrowdAudio();message('PAUSED · PRESS ESC OR RESUME',100);$('pause').innerHTML='▶ RESUME';$('pauseScreen').hidden=false;charging=false;charge=0;holdTime=0;controlled.superArmed=false;if(controlled.ball)extinguish(controlled.ball);keys={}}else if(phase==='paused'){phase='playing';$('pauseScreen').hidden=true;$('game').focus();message('BACK IN PLAY',1);$('pause').innerHTML='Ⅱ <span>PAUSE</span>'}sync()}
$('start').onclick=()=>{reset();keys={};cameraSnap=true;phase='playing';sync();$('game').focus();$('overlay').style.display='none';beep(650,.12);message(trainingMode?'TRAINING · F FOR INCOMING SHOT · R TO RESET':'GAME ON · COLLECT A BALL',3)};$('pause').onclick=pause;$('resume').onclick=pause;$('sound').onclick=()=>{muted=!muted;if(muted)stopCrowdAudio();else beep(520,.12);$('sound').textContent=muted?'SOUND OFF':'SOUND ON'};
window.addEventListener('keydown',e=>{if(networkReplica)return;if(bossScene){if(e.code==='Escape'&&!e.repeat){e.preventDefault();closeBossScene()}return}if(e.code!=='Escape'&&e.target.closest?.('button,select,input,summary'))return;if(['Space','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&!e.repeat)pause();keys[e.code]=true;if(phase==='playing'&&!e.repeat){if(e.code==='Space')jump(controlled);if(e.code==='ShiftLeft'||e.code==='ShiftRight')dodge(controlled);if(e.code==='KeyE')catchBall(controlled);if(e.code==='KeyQ')armSuper(controlled);if(trainingMode&&e.code==='KeyF')feedPracticeShot();if(trainingMode&&e.code==='KeyR')resetPractice()}});window.addEventListener('keyup',e=>{if(!networkReplica)keys[e.code]=false});window.addEventListener('blur',()=>{if(networkReplica)return;keys={};if(phase==='playing')pause()});window.addEventListener('mousemove',e=>{mouse.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1)});$('game').addEventListener('mousedown',e=>{if(networkReplica)return;if(e.button===0&&phase==='playing'&&controlled.ball){charging=true;charge=controlled.superArmed?1:0;holdTime=controlled.superArmed?3:0}});window.addEventListener('mouseup',e=>{if(networkReplica)return;if(e.button===0&&charging){if(phase==='playing')throwBall(controlled,charge,aim);charging=false;charge=0;holdTime=0}});window.addEventListener('contextmenu',e=>e.preventDefault());
reset();camera.position.set(13,21,30);let accumulator=0;
const viewBall=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),gold);viewBall.position.set(.28,-.23,-.62);viewBall.visible=false;camera.add(viewBall);scene.add(camera);
// Camera-space arms are allocated once and rendered in a separate depth pass.
const viewArms=new THREE.Group();camera.add(viewArms);
const armUp=new THREE.Vector3(0,1,0),armDelta=new THREE.Vector3();
const heldBallOffset=new THREE.Vector3(0,-.109,-.104);
const fingerGeometry=new THREE.CapsuleGeometry(1,1,4,8);
fingerGeometry.rotateX(Math.PI/2);
function makeFinger(x,z,length,radius){
 const root=new THREE.Group(),tip=new THREE.Group();
 root.position.set(x,0,z);
 tip.position.z=-length*.57;
 const segments=[root,tip].map((joint,i)=>{
  const mesh=new THREE.Mesh(fingerGeometry,skin);
  const segmentLength=length*(i===0?.57:.43);
  mesh.scale.set(radius*(i===0?1:.84),radius*(i===0?1:.84),(segmentLength+radius)/3);
  mesh.position.z=-segmentLength/2;
  joint.add(mesh);
  return mesh;
 });
 root.add(tip);
 return {root,tip,segments};
}
const wristBands=Object.fromEntries(Object.entries(athleteLooks).map(([style,look])=>[style,mat(look.gear)]));
const armModels=[-1,1].map(side=>{
 const upper=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,1,8),jerseyMaterials[0].shirt);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.079,.079,.045,8),jerseyMaterials[0].trim);
 const forearm=new THREE.Mesh(new THREE.CylinderGeometry(.052,.068,1,12),skin);
 const wristBand=new THREE.Mesh(new THREE.CylinderGeometry(.055,.058,.052,12),wristBands.allrounder);
 const hand=new THREE.Group();
 hand.rotation.order='YXZ';
 const palm=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),skin);
 palm.scale.set(.058,.028,.063);palm.position.z=-.025;
 const fingers=[.077,.091,.086,.067].map((length,i)=>makeFinger(side*(i-1.5)*.025,-.068,length,.013));
 const thumb=makeFinger(-side*.047,-.01,.074,.016);
 hand.add(palm,thumb.root,...fingers.map(finger=>finger.root));
 viewArms.add(upper,cuff,forearm,wristBand,hand);
 return {side,upper,cuff,forearm,wristBand,hand,palm,fingers,thumb,wrist:new THREE.Vector3(side*.29,-.3,-.7)};
});
viewArms.traverse(o=>o.layers.set(1));viewBall.layers.set(1);
scene.traverse(o=>{if(o.isLight)o.layers.enable(1)});
let armsPose='idle',viewHadBall=false,viewThrowTime=0,viewPlayer=null;
function armSegment(mesh,a,b){armDelta.subVectors(b,a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=armDelta.length();mesh.quaternion.setFromUnitVectors(armUp,armDelta.normalize())}
function updateViewArms(dt,visible,held){
 viewArms.visible=visible;if(viewPlayer!==controlled){viewPlayer=controlled;viewHadBall=false;viewThrowTime=0}
 if(phase==='playing'){viewThrowTime=Math.max(0,viewThrowTime-dt);if(viewHadBall&&!held&&controlled.alive)viewThrowTime=.24}
 viewHadBall=!!held;
 const power=Math.min(1,(networkReplica?controlled.netCharge||0:holdTime)/3),defend=controlled.blockTime>0||controlled.catchTime>0;
 armsPose=!controlled.alive?'sideline':defend?(held?'block':'catch'):viewThrowTime>0?'throw':controlled.dash>0?'dodge':controlled.jumpY>.1?'jump':held?(power>0?'charge':'hold'):'idle';
 if(!visible)return;
 const narrow=Math.min(1,camera.aspect/.9),bob=controlled.alive?Math.sin(fireClock*5)*.008:0;
 for(const a of armModels){
  const side=a.side,right=side===1;
  let x=side*.29,y=-.3+bob,z=-.7;
  if(held){x=right?.24:-.22;y=right?-.27:-.33;z=right?-.72:-.68;if(right){x+=power*.08;y+=power*.12;z+=power*.13}}
  if(defend){x=side*(held?.18:.13);y=-.08;z=-.78}
  if(armsPose==='throw'&&right){x=.12;y=-.04;z=-.98}
  if(armsPose==='jump')y+=.06;
  if(armsPose==='dodge'){x*=.75;y-=.08}
  if(!controlled.alive){y=-.36;z=-.68}
  const target=new THREE.Vector3(x*narrow,y,z);a.wrist.lerp(target,1-Math.exp(-dt*24));
  const shoulder=new THREE.Vector3(side*.43*narrow,-.64,-.36),elbow=new THREE.Vector3(side*.38*narrow,-.42+bob,-.53);
  if(defend)elbow.y=-.31;
  armSegment(a.upper,shoulder,elbow);armSegment(a.forearm,elbow,a.wrist);a.cuff.position.copy(elbow);a.cuff.quaternion.copy(a.upper.quaternion);a.hand.position.copy(a.wrist);
  a.wristBand.position.copy(a.wrist).lerp(elbow,.11);a.wristBand.quaternion.copy(a.forearm.quaternion);
  const gripsBall=!!held&&right;
  const openPalm=defend&&!gripsBall;
  const curl=gripsBall?.76:openPalm?.08:armsPose==='throw'?.12:.34;
  // Fingers flex toward local -Y. Turn the whole hand over only to grip the ball.
  const pitch=gripsBall?-.16:openPalm?1.05:.2;
  const roll=gripsBall?Math.PI-.18:side*(openPalm?.08:.33);
  a.hand.rotation.set(pitch,side*(openPalm?-.13:.14),roll);
  for(const [index,finger] of a.fingers.entries()){
   finger.root.rotation.z=0;
   finger.root.rotation.y=side*(index-1.5)*(openPalm?.16:.075);
   finger.root.rotation.x=-curl-(openPalm?0:index*.05);
   finger.tip.rotation.x=-curl*.85;
   for(const mesh of finger.segments)mesh.material=controlled.complexion;
  }
  a.thumb.root.rotation.set(gripsBall?-.73:-.22,side*(openPalm?.88:gripsBall?.31:.55),0);
  a.thumb.tip.rotation.x=gripsBall?-.65:-.19;
  for(const mesh of a.thumb.segments)mesh.material=controlled.complexion;
  a.palm.material=controlled.complexion;
  a.wristBand.material=wristBands[controlled.character]??wristBands.allrounder;
  const {shirt,trim}=playerJersey(controlled.team,controlled.character);
  a.upper.material=shirt;a.cuff.material=trim;
  a.forearm.material=controlled.character==='support'?shirt:controlled.complexion;
 }
 const grippingHand=armModels[1].hand;
 viewBall.position.copy(heldBallOffset).applyQuaternion(grippingHand.quaternion).add(grippingHand.position);
}
function roundSummary(s){
  return `${s.outs} outs · ${s.catches} catches · ${s.blocks} blocks · ${s.throws} throws`;
}
let lastRoundHud='';
let lastMusicScene='';
function updateIncomingWarning(){
  const warning=$('incomingWarning');
  let soonest=.48;
  if(phase==='playing'&&controlled.alive&&!controlled.protection){
    for(const b of balls){
      if(!b.live||!b.thrower||b.thrower.team===controlled.team)continue;
      const dx=controlled.x-b.pos.x,dz=controlled.z-b.pos.z,{x,y,z}=b.vel;
      const t=(dx*x+dz*z)/(x*x+z*z);
      if(!(t>0&&t<soonest))continue;
      const height=b.pos.y+y*t-2.5*t*t;
      const floor=controlled.floorY;
      if(height>floor+.28&&Math.abs(height-floor-1-controlled.jumpY)<.9&&Math.hypot(dx-x*t,dz-z*t)<.95)soonest=t;
    }
  }
  warning.hidden=soonest===.48;
}
function syncCourtMusic(){
  const musicScene=stage+'|'+phase;
  if(musicScene!==lastMusicScene){
    lastMusicScene=musicScene;
    window.dispatchEvent(new CustomEvent('court-music',{detail:{stage,phase}}));
  }
}
const feedbackLabels={catches:'CATCH',blocks:'BLOCK',outs:'KNOCKOUT',hits:'HIT'};
const feedbackKeys=Object.keys(feedbackLabels);
let feedbackPlayer=null,previousStats={},feedbackClock=0;
function renderMatchFeedback(dt){
  const feedback=$('matchFeedback');
  const {roundStats:stats}=controlled;
  if(feedbackPlayer!==controlled){
    feedbackPlayer=controlled;
    previousStats={...stats};
    feedbackClock=0;
  }else if(phase==='playing'){
    const main=feedbackKeys.find(key=>stats[key]>previousStats[key]);
    if(main){
      const count=stats[main]-previousStats[main];
      feedback.dataset.action=main;
      feedback.textContent=feedbackLabels[main]+(count>1?` ×${count}`:'')+
        (stats.outs>previousStats.outs&&main!=='outs'?' · KNOCKOUT':'');
      feedbackClock=1;
      previousStats={...stats};
    }
  }else{
    feedbackClock=0;
  }
  feedbackClock=Math.max(0,feedbackClock-dt);
  feedback.hidden=feedbackClock===0;
  if(!feedback.hidden)feedback.style.setProperty('--feedback-progress',String(feedbackClock));
}
function renderRoundHud(){
  if(!document.body)return;
  syncCourtMusic();
  const s=controlled.roundStats;
  let stats=roundSummary(s);
  if(trainingMode){
    if(practiceDrill==='aim'){
      stats=s.hits>=5?`Target drill complete · ${s.hits} hits`:`Target drill · ${s.hits}/5 hits`;
    }else if(practiceDrill==='defense'||practiceDrill==='reaction'){
      const saves=s.catches+s.blocks,name=practiceDrill==='reaction'?'Reaction drill':'Defense drill';
      stats=saves>=5?`${name} complete · ${saves} saves`:`${name} · ${saves}/5 catches or blocks`;
    }else stats=`${s.hits} hits · ${s.catches} catches · ${s.blocks} blocks`;
  }
  const hud=$('roundHud'),recap=$('roundRecap'),onlineRecap=$('onlineRoundRecap');
  const isOver=phase==='over';
  const hudKey=phase+'|'+networkReplica+'|'+stats;
  if(lastRoundHud!==hudKey){
    lastRoundHud=hudKey;
    document.body.classList.toggle('menu-visible',phase==='intro'||isOver&&!networkReplica);
    hud.hidden=phase!=='playing';
    $('roundMetrics').textContent=stats;
    if(recap){recap.hidden=!isOver||networkReplica;recap.textContent=stats}
    if(onlineRecap){onlineRecap.hidden=!isOver||!networkReplica;onlineRecap.textContent=stats}
  }
  if(trainingMode&&phase==='playing'){
    const takeBall=$('trainingBall'),feed=$('trainingFeed');
    if(takeBall)takeBall.disabled=!controlled.alive||!!controlled.ball;
    if(feed)feed.disabled=!controlled.alive||balls.some(b=>b.live&&b.thrower?.dummy);
  }
  const ballState=controlled.superArmed?'super':controlled.ball?.flaming?'fire':controlled.ball?'held':'empty';
  if(document.body.dataset.ballState!==ballState)document.body.dataset.ballState=ballState;
  updateIncomingWarning();
}
function setCameraMode(value){firstPerson=value;cameraSnap=true;lookYaw=0;lookPitch=-.13;document.querySelectorAll('.camera-toggle').forEach(b=>{b.textContent=firstPerson?'CAMERA · FIRST PERSON':'CAMERA · THIRD PERSON';b.setAttribute('aria-pressed',String(firstPerson))});mouse.set(0,0);touchAim=null;touchAutoAim=true;}
document.querySelectorAll('.camera-toggle').forEach(b=>b.addEventListener('click',()=>setCameraMode(!firstPerson)));
window.addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.target.closest?.('input,select,textarea')){e.preventDefault();setCameraMode(!firstPerson)}});
const stairAimPoint=new THREE.Vector3();
function intersectAimSurface(target){
  if(stage!=='stairs')return ray.ray.intersectPlane(plane,target);
  let nearest=Infinity;
  if(ray.ray.intersectPlane(plane,target))nearest=target.distanceToSquared(ray.ray.origin);
  for(const surface of stairSurfaces){
    if(surface.mesh?.material.transparent||(surface===glassFloor&&controlled.floorY===0&&insideObstacle(controlled.x,controlled.z,glassFloor,0)))continue;
    plane.constant=-.9-surface.h;
    if(ray.ray.intersectPlane(plane,stairAimPoint)&&insideObstacle(stairAimPoint.x,stairAimPoint.z,surface,0)){
      const distance=stairAimPoint.distanceToSquared(ray.ray.origin);
      if(distance<nearest){nearest=distance;target.copy(stairAimPoint)}
    }
  }
  plane.constant=-.9;
  return nearest<Infinity?target:null;
}
function aimFromView(target){ray.setFromCamera(mouse,camera);if(!intersectAimSurface(target)||ray.ray.direction.y>=-.015||target.distanceTo(camera.position)>40*courtScale()){target.copy(camera.position).addScaledVector(ray.ray.direction,30);target.y=stage==='stairs'?clamp(target.y,.9,galleryHeight+1):.9}target.x=clamp(target.x,-12*courtScale(),12*courtScale());target.z=clamp(target.z,-16*courtScale(),16*courtScale());return target}
function playBossScene(defeated){
  const boss=players[1];
  if(defeated){
    careerMatch.defeatShown=true;
    boss.g.position.copy(careerMatch.bossDefeat.position);
    boss.g.rotation.y=careerMatch.bossDefeat.yaw;
    boss.g.scale.setScalar(bossScale);
    boss.marker.visible=false;
    clearFire();
  }
  bossScene={boss,defeated,elapsed:0,duration:defeated?3.25:3.75,reducedMotion:window.matchMedia('(prefers-reduced-motion: reduce)').matches};
  phase='cinematic';
  keys={};
  charging=false;
  document.body.classList.add('boss-cinematic');
  $('bossSceneTag').textContent=defeated?'CAREER COMPLETE':'THE FOUNDRY · FINAL CHALLENGE';
  $('bossSceneTitle').textContent=defeated?'Boss defeated':'The Final Boss';
  $('bossSceneDetail').textContent=defeated?'COURTSIDE CHAMPION':'1,000 HP · NO TIME LIMIT';
  $('bossScene').hidden=false;
  $('skipBossScene').focus();
  beep(defeated?440:85,.4,'triangle');
}
function closeBossScene(){
  if(!bossScene)return;
  const {defeated}=bossScene;
  bossScene=null;
  $('bossScene').hidden=true;
  document.body.classList.remove('boss-cinematic');
  cameraSnap=true;
  phase='playing';
  if(defeated)finish(0);
  else{
    sync();
    message('FINAL BOSS · CATCHES DEAL DAMAGE',3);
    $('game').focus();
  }
}
$('skipBossScene').onclick=closeBossScene;
function renderBossScene(dt){
  syncCourtMusic();
  const {boss,defeated,duration,reducedMotion}=bossScene;
  bossScene.elapsed+=dt;
  const elapsed=bossScene.elapsed;
  const progress=reducedMotion?1:clamp(elapsed/duration,0,1);
  const point=boss.g.position;
  const angle=boss.g.rotation.y+blend(.85,.12,progress);
  const distance=blend(9,5.8,progress);
  camera.fov=44;
  camera.updateProjectionMatrix();
  camera.position.set(point.x+Math.sin(angle)*distance,point.y+blend(3.5,2.1,progress),point.z+Math.cos(angle)*distance);
  if(defeated){
    const kneel=clamp(progress*2,0,1);
    boss.rig.position.y=-.47*kneel;
    boss.rig.rotation.x=.29*kneel;
    boss.knees[0].rotation.x=boss.knees[1].rotation.x=.85*kneel;
    boss.limbs[2].rotation.x=boss.limbs[3].rotation.x=0;
  }
  camera.lookAt(point.x,point.y+(defeated?1.45:2.13),point.z);
  aimLine.visible=false;
  aimRing.visible=false;
  animateCrowd(dt);
  drawFire();
  renderer.render(scene,camera);
  if(elapsed>=duration)closeBossScene();
}
const followDestination=new THREE.Vector3(),followTarget=new THREE.Vector3();
const followVelocity=new THREE.Vector3(),lookVelocity=new THREE.Vector3(),lookPosition=new THREE.Vector3();
const springOffset=new THREE.Vector3(),springStep=new THREE.Vector3();
function stepCameraSpring(position,velocity,target,rate,dt){
 // Exact critically damped spring. Both position and aim ease out without overshooting.
 const decay=Math.exp(-rate*dt);
 springOffset.subVectors(position,target);
 springStep.copy(velocity).addScaledVector(springOffset,rate).multiplyScalar(dt);
 position.copy(target).addScaledVector(springOffset.add(springStep),decay);
 velocity.addScaledVector(springStep,-rate).multiplyScalar(decay);
}
function updateThirdPersonCamera(active,dt){
 const body=controlled.g.position,side=controlled.team?-1:1;
 followTarget.set(0,0,0);
 if(isCornerCourt())followDestination.set(0,27,29).multiplyScalar(triangleScale);
 else if(stage==='range'){
  if(active){
   followDestination.set(body.x*.55,18,body.z+side*20);
   followTarget.x=body.x*.78;
  }else followDestination.set(23,24,36);
 }else if(active){
  followDestination.set(controlled.alive?body.x*.35:0,18,controlled.alive?body.z+side*19:side*28);
 }else followDestination.set(13,21,30);
 if(active&&controlled.alive&&!isCornerCourt()){
  if(stage!=='range')followTarget.x=body.x*.2;
  followTarget.z=body.z-side*8;
 }
 if(cameraSnap||cameraWasEye){
  camera.position.copy(followDestination);
  lookPosition.copy(followTarget);
  followVelocity.set(0,0,0);
  lookVelocity.set(0,0,0);
 }else{
  stepCameraSpring(camera.position,followVelocity,followDestination,8,dt);
  stepCameraSpring(lookPosition,lookVelocity,followTarget,9,dt);
 }
 camera.lookAt(lookPosition);
}
const reticlePosition=new THREE.Vector3();
function frame(){requestAnimationFrame(frame);let dt=Math.min(clock.getDelta(),.05);if(bossScene){renderBossScene(dt);return}accumulator+=dt;while(accumulator>=1/120){if(!networkReplica)update(1/120);accumulator-=1/120}
if(networkReplica)for(const p of players){if(p.renderTarget)p.g.position.lerp(p.renderTarget,1-Math.exp(-dt*22));copyReplicaPose(p,dt)}
let active=phase==='playing'||phase==='paused',eyeView=firstPerson&&(active||phase==='over');
 updateAuraVisuals(active);
const fov=eyeView?80:52;if(camera.fov!==fov){camera.fov=fov;camera.near=eyeView?.04:.1;camera.updateProjectionMatrix()}
if(eyeView){const body=controlled.g.position,yaw=viewYaw();camera.position.set(body.x,body.y+1.65,body.z);camera.lookAt(body.x-Math.sin(yaw)*Math.cos(lookPitch),body.y+1.65+Math.sin(lookPitch),body.z-Math.cos(yaw)*Math.cos(lookPitch))}else updateThirdPersonCamera(active,dt);
if(stage==='stairs')updateGalleryVisibility(active,eyeView);
updateHealthBars(active,eyeView);
cameraWasEye=eyeView;cameraSnap=false;document.body?.classList.toggle('first-person-view',eyeView);
aimFromView(aim);if(touchEnabled){if(touchAutoAim){const target=nearestOpponent(controlled);aim.set(target?.x??0,target?playerHeight(target)+1:1,target?.z??(controlled.team?9:-9))}else if(touchAim)aim.copy(touchAim)}aim.x=clamp(aim.x,-12*courtScale(),12*courtScale());aim.z=clamp(aim.z,-16*courtScale(),16*courtScale());aimRing.position.set(aim.x,floorBelow(aim.x,aim.z,aim.y)+.06,aim.z);aimRing.visible=active&&controlled.alive;aimLine.visible=active&&!!controlled.ball;if(aimLine.visible){const floor=floorBelow(aim.x,aim.z,aim.y);
  aimLinePosition.setXYZ(0,controlled.x,controlled.floorY+.08,controlled.z);
  aimLinePosition.setXYZ(1,aim.x,floor+.08,aim.z);
  aimLineDistance.setX(1,Math.hypot(aim.x-controlled.x,floor-controlled.floorY,aim.z-controlled.z));
  aimLinePosition.needsUpdate=aimLineDistance.needsUpdate=true;}if(networkReplica){
  if(phase==='playing'){fireClock+=dt;updateExplosions(dt)}
}
animateCrowd(dt);drawFire();renderSoloHud();renderRoundHud();renderMatchFeedback(dt);
const held=controlled.ball,bodyVisible=controlled.g.visible,ballVisible=held?.mesh.visible,flameVisible=held?.flame.visible;
updateViewArms(dt,eyeView,held);
viewBall.visible=eyeView&&!!held;if(viewBall.visible){viewBall.material=held.flaming?(held.superShot||controlled.superArmed?blueFireMaterial:fireMaterial):gold;viewBall.rotation.y+=dt*2}
if(eyeView){controlled.g.visible=false;if(held){held.mesh.visible=false;held.flame.visible=false}}
const reticle=$('firstPersonAim');
reticle.hidden=!eyeView||!controlled.alive;
if(!reticle.hidden){
  reticlePosition.copy(aim);reticlePosition.y=stage==='stairs'?aim.y:.9;reticlePosition.project(camera);
  reticle.style.left=((reticlePosition.x+1)*50)+'%';reticle.style.top=((1-reticlePosition.y)*50)+'%';
}
if(eyeView&&!controlled.alive){$('returnNotice').hidden=false;$('returnNotice').textContent=phase==='over'?'SIDELINED · ROUND COMPLETE':`SIDELINED · RETURN IN ${controlled.outTime.toFixed(1)}s${phase==='paused'?' · PAUSED':''}`}
renderer.render(scene,camera);if(eyeView){const auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.clearDepth();camera.layers.set(1);renderer.render(scene,camera);camera.layers.set(0);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow}controlled.g.visible=bodyVisible;if(held){held.mesh.visible=ballVisible;held.flame.visible=flameVisible}}frame();
// Read-only match snapshot for diagnostics.
window.courtside={getState:()=>({trainingMode,healthMode,camera:{mode:firstPerson?'first':'third',eye:firstPerson&&(phase==='playing'||phase==='paused'||phase==='over'),position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),heldBall:viewBall.visible,arms:viewArms.visible,armsPose,armTeam:controlled.team},stage,teamSize,bajillionMode,infinityMode,throws:throwHistory.slice(),holdTime,explosions:{radius:SUPER_RADIUS,count:explosions.length,total:explosionCount},fire:{count:hazards.length,maxLife:Math.max(0,...hazards.map(h=>h.life))},crowd:{time:crowdReactionTime,eliminatedTeam:crowdLastTeam,reactions:crowdReactionCount,audioReactions:crowdAudioCount,audioNodes:crowdSources.length,north:crowdLastTeam===null?null:crowdLastTeam===0?"boo":"cheer",south:crowdLastTeam===null?null:crowdLastTeam===1?"boo":"cheer"},muted,phase,remaining,sudden,score:[...score],controlled:controlled.id,players:players.map(p=>({team:p.team,id:p.id,character:p.character,auraRadius:p.auraRadius,buffed:hasSupportBuff(p),roundStats:{...p.roundStats},cpu:networkReplica&&!p.networkHuman,dummy:p.dummy??null,alive:p.alive,health:p.health,maxHealth:p.maxHealth,floorY:p.floorY,blockTime:p.blockTime,catchTime:p.catchTime,jumpY:p.jumpY,jumpCd:p.jumpCd,superMeter:p.superMeter,superArmed:p.superArmed,throwPlan:p.throwPlan,wind:p.wind,outTime:p.outTime,protection:p.protection,x:p.x,z:p.z,ball:!!p.ball,dodge:p.dodge,catchCd:p.catchCd})),balls:balls.map(b=>({live:b.live,homing:b.homingTarget?{team:b.homingTarget.team,id:b.homingTarget.id}:null,reflections:b.reflections,flaming:b.flaming,superShot:b.superShot,thrower:b.thrower?{team:b.thrower.team,id:b.thrower.id}:null,held:!!b.holder,x:b.pos.x,y:b.pos.y,z:b.pos.z}))})};

// The authoritative server and browser replica share one rules implementation.
const netFields=['networkHuman','alive','health','floorY','lifeId','x','z','jumpY','jumpV','jumpCd','outTime','protection','superMeter','superArmed','catchTime','blockTime','catchCd','dodge','dash','wind','netCharge','netCharging','auraRadius'];
export const onlineEngine={
 start(stageName='gym',fresh=false,size=1,humans=null,rules={},roster=null,upgrades=null){
  onlineCharacters=Array.from({length:([2,3].includes(size)?size:1)*2},(_,index)=>
    humans?.[index]===false && !roster?.[index] ? null : characterId(roster?.[index],true));
  onlineUpgrades=upgrades;
  networkReplica=false;teamSize=[2,3].includes(size)?size:1;infinityMode=rules.infinity===true;bajillionMode=rules.bajillion===true;healthMode=rules.health===true;if(fresh){score=Array(teamCount()).fill(0);round=0}switchStage(['triangle','square'].includes(stageName)?'gym':stageName);reset();phase='playing';muted=!!globalThis.__COURTSIDE_SERVER__;
  players.forEach((_,index)=>this.setHuman(index,humans?.[index]??true));
  controlled=players[0];$('overlay').style.display='none';return this.snapshot();
 },
 setHuman(index,value){
  const p=players[index];if(!p||Boolean(p.networkHuman)===value&&p.netAim)return;
  p.networkHuman=value;p.netKeys={};p.netMove=null;p.netAim={x:0,z:p.team?9:-9};
  p.netCharge=0;p.netCharging=false;p.wind=0;p.throwPlan=null;p.navPoint=null;p.target=null;
  if(p.ball)extinguish(p.ball);
 },
 pause(value){if(value){if(phase==='playing')phase='paused';for(const p of players){p.netKeys={};p.netMove=null;p.netCharging=false;p.netCharge=0;p.catchTime=0;p.blockTime=0;p.superArmed=false;if(p.ball)extinguish(p.ball)}}else if(phase==='paused')phase='playing'},
 input(team,data){const p=players[team];if(!p||phase!=='playing')return;p.netKeys=data.keys;p.netMove=data.move||null;p.netAim=data.aim},
 action(team,action){const p=players[team];if(!p||!p.alive||phase!=='playing')return;
  if(action==='cancel'){p.netCharging=false;p.netCharge=0;if(p.ball&&!p.superArmed)extinguish(p.ball)}
  if(action==='jump')jump(p);if(action==='dodge')dodge(p);if(action==='defend')catchBall(p);if(action==='super')armSuper(p);
  if(action==='down'&&p.ball){p.netCharging=true;p.netCharge=p.superArmed?3:0}
  if(action==='up'&&p.netCharging){if(p.ball)throwBall(p,Math.min(1,p.netCharge/1.1),p.netAim);p.netCharging=false;p.netCharge=0}
 },
 step(dt){update(dt)},
 snapshot(){return {round,stage,teamSize,infinityMode,bajillionMode,healthMode,phase,remaining,sudden,score:[...score],message:$('message').textContent,fireClock,soundEvents:soundEvents.slice(),crowd:{count:crowdReactionCount,team:crowdLastTeam},
  players:players.map(p=>({...Object.fromEntries(netFields.map(k=>[k,p[k]??0])),team:p.team,id:p.id,character:p.character,upgradeLevels:p.upgradeLevels,roundStats:p.roundStats,ball:balls.indexOf(p.ball),rotation:p.g.rotation.y,scale:p.g.scale.toArray(),limbs:p.limbs.map(l=>l.rotation.x),
   pose:[p.visualYaw,p.rig.rotation.x,p.rig.rotation.z,p.rig.position.y,p.rig.scale.y,
    p.limbs[0].rotation.z,p.limbs[1].rotation.z,p.knees[0].rotation.x,p.knees[1].rotation.x]})),
  balls:balls.map(b=>({pos:b.pos.toArray(),vel:b.vel.toArray(),live:b.live,flaming:b.flaming,superShot:b.superShot,holder:players.indexOf(b.holder),owner:players.indexOf(b.thrower),homing:players.indexOf(b.homingTarget)})),
  hazards:hazards.map(h=>({x:h.x,y:h.y,z:h.z,life:h.life,team:h.team,super:h.super})),explosions:explosions.map(f=>({id:f.id,x:f.mesh.position.x,y:f.mesh.position.y,z:f.mesh.position.z,life:f.life}))}},
 beginReplica(team,s){lastRemoteSound=s.soundEvents?.at(-1)?.[0]??0;onlineCharacters=s.players.map(p=>p.character==null?null:characterId(p.character,true));onlineUpgrades=s.players.map(p=>p.upgradeLevels);if(!networkReplica)networkSettings={stage,teamSize,infinityMode,bajillionMode,healthMode};teamSize=s.teamSize||1;infinityMode=!!s.infinityMode;bajillionMode=!!s.bajillionMode;healthMode=!!s.healthMode;switchStage(s.stage);reset();networkReplica=true;networkRound=-1;controlled=players[team];$('overlay').style.display='none';$('pauseScreen').hidden=true;this.apply(s,team)},
 apply(s,team){
  for(const [id,...sound] of s.soundEvents||[]){
    if(id<=lastRemoteSound)continue;
    lastRemoteSound=id;
    beep(...sound);
  }
  if(networkRound!==s.round){onlineCharacters=s.players.map(p=>p.character==null?null:characterId(p.character,true));onlineUpgrades=s.players.map(p=>p.upgradeLevels);teamSize=s.teamSize||1;infinityMode=!!s.infinityMode;bajillionMode=!!s.bajillionMode;healthMode=!!s.healthMode;reset();controlled=players[team];networkRound=s.round}
  networkReplica=true;phase=s.phase;remaining=s.remaining;sudden=s.sudden;score=[...s.score];fireClock=s.fireClock;
  for(let i=0;i<players.length;i++){let p=players[i],v=s.players[i];if(p.alive&&!v.alive)burst(new THREE.Vector3(p.x,p.floorY+1,p.z),p.team?0xff9981:0x89ffcf);for(const k of netFields)p[k]=v[k];if(v.roundStats)p.roundStats=v.roundStats;p.ball=v.ball<0?null:balls[v.ball];p.g.visible=true;p.g.rotation.y=v.rotation;p.g.scale.fromArray(v.scale);p.renderTarget=new THREE.Vector3(v.x,(v.floorY??0)+v.jumpY+(v.dash>0?.18:0),v.z);if(p.g.position.distanceTo(p.renderTarget)>5)p.g.position.copy(p.renderTarget);p.poseTarget=v;p.marker.visible=p===controlled||!p.alive||p.protection>0||p.catchTime>0||p.blockTime>0;p.marker.position.y=.055-v.jumpY;p.marker.material.color.set(!p.alive?0xffd35d:p.blockTime>0?0x8ccfff:p.protection>0?0x6de8ff:0xb8ffdb)}
  for(let i=0;i<balls.length;i++){const b=balls[i],v=s.balls[i];b.pos.fromArray(v.pos);b.vel.fromArray(v.vel);b.live=v.live;b.flaming=v.flaming;b.superShot=v.superShot;b.holder=v.holder<0?null:players[v.holder];b.thrower=v.owner<0?null:players[v.owner];b.homingTarget=v.homing<0?null:players[v.homing];updateBallVisual(b)}
  hazards=s.hazards.map(h=>({...h}));
  for(const f of s.explosions){let fx=explosions.find(e=>e.id===f.id);if(!fx){explodeSuper({superShot:true,superOwner:null,pos:new THREE.Vector3(f.x,f.y??.06,f.z)},true);fx=explosions.at(-1);fx.id=f.id}fx.life=f.life}
  for(let i=explosions.length-1;i>=0;i--)if(!s.explosions.some(f=>f.id===explosions[i].id)){disposeExplosion(explosions[i]);explosions.splice(i,1)}
  if(s.crowd.count>crowdReactionCount&&s.crowd.team!==null)reactCrowd(s.crowd.team);crowdReactionCount=s.crowd.count;
  if($('message').textContent!==s.message)$('message').textContent=s.message;
  sync();$('timer').textContent=(trainingMode||infinityMode||careerMatch?.bossHealth)?'∞':sudden?'NEXT OUT':Math.floor(Math.max(0,remaining)/60)+':'+String(Math.floor(Math.max(0,remaining)%60)).padStart(2,'0');
  $('returnNotice').hidden=controlled.alive||phase!=='playing';$('returnNotice').textContent='BACK IN '+controlled.outTime.toFixed(1)+'s';
  $('ballStatus').textContent=controlled.ball?'BALL IN HAND · HOLD TO CHARGE':'FIND A BALL';$('defenseLabel').textContent=controlled.ball?'BLOCK':'CATCH';
  $('charge').style.width=Math.min(100,controlled.netCharge/1.1*100)+'%';$('overcharge').style.width=Math.max(0,(controlled.netCharge-1.1)/1.9*100)+'%';$('overchargeLabel').textContent=controlled.ball?.flaming?'FIRE READY':'OVERCHARGE · HOLD 3s';
  $('jumpStatus').textContent=controlled.jumpCd>0?controlled.jumpCd.toFixed(1)+'s':'READY';$('dodgeStatus').textContent=controlled.dodge>0?controlled.dodge.toFixed(1)+'s':'READY';$('catchStatus').textContent=controlled.catchCd>0?controlled.catchCd.toFixed(1)+'s':'READY';
  document.querySelector('.playercard small').textContent='ONLINE / '+(controlled.team?'SOUTH':'NORTH');
 },
 aim(){return {x:aim.x,y:aim.y,z:aim.z}},
 leave(){onlineCharacters=null;onlineUpgrades=null;networkReplica=false;for(const p of players)p.networkHuman=false;phase='intro';if(networkSettings){const saved=networkSettings;teamSize=saved.teamSize;infinityMode=saved.infinityMode;bajillionMode=saved.bajillionMode;healthMode=saved.healthMode;switchStage(saved.stage)}reset();$('overlay').style.display='flex';$('pauseScreen').hidden=true;document.querySelector('h1').textContent='Courtside';document.querySelector('.eyebrow').textContent='DODGEBALL';document.querySelector('.intro p').innerHTML='Grab a ball, line up a shot, and keep moving.';document.querySelector('.tips').style.display='flex';$('start').innerHTML='Play solo';document.querySelector('.playercard small').textContent='ON COURT / NORTH';document.querySelectorAll('.size-select').forEach(e=>e.value=String(teamSize));document.querySelectorAll('.infinity-toggle').forEach(e=>e.checked=infinityMode);document.querySelectorAll('.bajillion-toggle').forEach(e=>e.checked=bajillionMode)}
};

// Direct input bridge: mobile and desktop use the same gameplay actions.
export const touchControls={
 enable(value){touchEnabled=value;if(!value)this.cancel()},
 move(x,y){touchMove=x||y?{x,y}:null},
 vector(keys={}){
  if(!firstPerson)return touchMove;
  const input=touchMove||{x:Number(!!keys.KeyD)-Number(!!keys.KeyA),y:Number(!!keys.KeyS)-Number(!!keys.KeyW)};
  const move=viewMovement(input.x,input.y),sign=controlled.team===1?-1:1;
  return {x:move.x*sign,y:move.y*sign};
 },
 lookDrag(dx,dy){if(!firstPerson)return false;if(dx||dy)lookAround(dx,dy);return true},
 autoAim(value=true){touchAutoAim=value;touchAim=null},
 aimScreen(x,y){mouse.set(x/innerWidth*2-1,1-y/innerHeight*2);touchAim=aimFromView(new THREE.Vector3());touchAim.x=clamp(touchAim.x,-12*courtScale(),12*courtScale());touchAim.z=clamp(touchAim.z,-16*courtScale(),16*courtScale());touchAutoAim=false;aim.copy(touchAim)},
 action(action){
  if(networkReplica){window.dispatchEvent(new CustomEvent('touch-action',{detail:action}));return}
  if(action==='cancel'){charging=false;charge=0;holdTime=0;if(controlled.ball&&!controlled.superArmed)extinguish(controlled.ball);return}
  if(phase!=='playing'||!controlled.alive)return;
  if(action==='jump')jump(controlled);if(action==='dodge')dodge(controlled);if(action==='defend')catchBall(controlled);if(action==='super')armSuper(controlled);
  if(action==='down'&&controlled.ball){charging=true;charge=controlled.superArmed?1:0;holdTime=controlled.superArmed?3:0}
  if(action==='up'&&charging){throwBall(controlled,charge,aim);charging=false;charge=0;holdTime=0}
 },
 cancel(){touchMove=null;this.action('cancel')},
 state(){return {phase,round,alive:controlled.alive,life:controlled.lifeId,ball:!!controlled.ball,jump:controlled.jumpCd,dodge:controlled.dodge,defense:controlled.catchCd,meter:controlled.superMeter,armed:controlled.superArmed,hold:networkReplica?controlled.netCharge||0:holdTime,autoAim:touchAutoAim}}
};
