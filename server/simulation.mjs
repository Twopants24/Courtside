import { parentPort } from 'node:worker_threads';
import { readFile } from 'node:fs/promises';
const elements=new Map();
function element(id=''){if(elements.has(id))return elements.get(id);const e={style:{},dataset:{},textContent:'',innerHTML:'',hidden:false,value:'',checked:false,addEventListener(){},setAttribute(){},focus(){},closest(){return null},getContext(){return {fillRect(){},fillText(){},clearRect(){}}}};elements.set(id,e);return e}
globalThis.document={getElementById:element,querySelector:element,querySelectorAll:()=>[],createElement:()=>element('canvas'+Math.random())};
globalThis.window={addEventListener(){},dispatchEvent(){}};globalThis.devicePixelRatio=1;globalThis.innerWidth=1280;globalThis.innerHeight=800;globalThis.requestAnimationFrame=()=>{};globalThis.location={search:''};globalThis.__COURTSIDE_SERVER__=true;
let source=await readFile(new URL('../game.js',import.meta.url),'utf8');source=source.replace("'./node_modules/three/build/three.module.js'",JSON.stringify(new URL('./three-headless.mjs',import.meta.url).href));
source=source.replace(/'\.\/(?:characters|court-art)\.js\?v=\d+'/g,
  specifier=>JSON.stringify(new URL('../'+specifier.slice(3,-1),import.meta.url).href));
const {onlineEngine:engine}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
let active=false,tick=0,last=performance.now(),acc=0;
parentPort.on('message',m=>{if(m.type==='start'){engine.start(m.stage,m.fresh);active=true;last=performance.now();acc=0}if(m.type==='pause')engine.pause(m.value);if(m.type==='input')engine.input(m.team,m.data);if(m.type==='action')engine.action(m.team,m.action)});
setInterval(()=>{if(!active)return;const now=performance.now();acc+=Math.min((now-last)/1000,.1);last=now;let steps=0;while(acc>=1/120&&steps++<12){engine.step(1/120);acc-=1/120}if(++tick%3===0)parentPort.postMessage({type:'state',state:engine.snapshot()})},1000/60);
parentPort.postMessage({type:'loaded'});
