import './node_modules/peerjs/dist/peerjs.min.js';
import {characterId,normalizeUpgradeLevels} from './characters.js?v=77';
const quickQueue='courtside-quick-1v1-v75';
const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n&31]).join('');
// An optional same-origin endpoint can supply short-lived TURN credentials.
async function iceConfig() {
  const iceServers = [
    {urls:'stun:stun.l.google.com:19302'},
    {urls:'stun:stun.cloudflare.com:3478'},
  ];
  try {
    const response = await fetch(new URL('./turn-config.json', import.meta.url), {
      cache:'no-store', signal:AbortSignal.timeout(2500),
    });
    if (response.ok) {
      const config = await response.json();
      if (Array.isArray(config.iceServers)) iceServers.push(...config.iceServers);
    }
  } catch {
    // Direct connections remain available when the relay is unconfigured or unreachable.
  }
  return {iceServers};
}
// PeerJS Cloud introduces peers. Match state and inputs use WebRTC data channels.
export class DuelPeer {
 constructor(command){
  this.quick=command.type==='quick';
  this.readyState=0;this.host=this.quick||command.type==='create';this.customCode=this.host&&!!command.code;this.code=this.host?(command.code||roomCode()):command.code;
  this.stage=command.stage||'gym';this.capacity=[2,4,6].includes(command.capacity)?command.capacity:4;this.mode='waiting';this.started=false;this.rules={infinity:false,bajillion:false,health:false};this.rulesRevision=0;this.ready=Array(this.capacity).fill(false);this.seats=Array.from({length:this.capacity},()=>({conn:null,token:null,expiry:null}));this.closed=false;this.codeAttempts=0;
  if(this.quick){
   this.queueDeadline=Date.now()+60000;
   this.queueTimer=setTimeout(()=>this.quickTimedOut(),60000);
  }
  this.legendUnlocked=command.legendUnlocked===true;
  this.character=characterId(command.character,this.legendUnlocked);
  this.upgrades=normalizeUpgradeLevels(command.upgrades);
  Object.assign(this.seats[0],{character:this.character,legendUnlocked:this.legendUnlocked,upgrades:this.upgrades});
  iceConfig().then(config=>{if(!this.closed){this.config=config;this.openPeer()}});
 }
 openPeer(){
  this.peer=new window.Peer(this.host?(this.quick?quickQueue:'courtside-v75-'+this.code):undefined,{debug:0,config:this.config});
  this.peer.on('open',()=>{this.readyState=1;this.onopen?.()});
  this.peer.on('connection',c=>this.accept(c));
  this.peer.on('disconnected',()=>{if(!this.closed&&!this.matchedQuick)setTimeout(()=>{if(!this.closed&&!this.matchedQuick&&this.peer.disconnected)this.peer.reconnect()},1000)});
  this.peer.on('error',e=>{if(this.closed)return;
   if(this.quick&&!this.matchedQuick){
    if(this.host&&e.type==='unavailable-id'){this.retryQuick(false);return}
    if(!this.host&&e.type==='peer-unavailable'){this.retryQuick(true);return}
   }
   if(this.host&&e.type==='unavailable-id'&&this.customCode){this.emit({type:'error',message:'That room code is already in use. Choose another code or leave it blank for a random one.'});this.close();return}if(this.host&&e.type==='unavailable-id'&&this.codeAttempts++<5){this.peer.removeAllListeners();this.peer.destroy();this.code=roomCode();this.openPeer();return}if(this.conn?.open||this.seats.some(s=>s.conn?.open))return;this.emit({type:'error',message:e.type==='peer-unavailable'?'Room not found. Check the four-character code and make sure the host still has the room open. If needed, reload both games and create a fresh room.':'Could not reach multiplayer. Check your internet connection, then reload and try again.'});this.close()});
 }
 retryQuick(host){
  if(this.closed||this.queueRetry)return;
  clearTimeout(this.joinTimer);
  this.readyState=0;
  this.conn=null;
  this.peer.removeAllListeners();
  this.peer.destroy();
  this.host=host;
  if(Date.now()>=this.queueDeadline){this.quickTimedOut();return}
  this.queueRetry=setTimeout(()=>{
   this.queueRetry=null;
   if(!this.closed)this.openPeer();
  },host?300+Math.random()*300:0);
 }
 quickTimedOut(){
  this.emit({type:'error',message:'No opponent connected. Try Quick Match again.'});
  this.close();
 }
 emit(m){if(!this.closed)this.onmessage?.({data:JSON.stringify(m)})}
 remote(m,c){if(c===undefined){if(this.host){for(const s of this.seats)this.remote(m,s.conn);return}c=this.conn}if(c?.open&&(!c.dataChannel||c.dataChannel.bufferedAmount<1000000))c.send(m)}
 humanSeats(){return this.seats.map((seat,index)=>index===0||!!seat.conn?.open)}
 characterForSeat(index,value){
  const pick=characterId(value,this.seats[index].legendUnlocked);
  const size=this.capacity/2,team=Math.floor(index/size);
  const taken=this.seats.some((seat,i)=>i!==index&&Math.floor(i/size)===team&&seat.character==='support');
  return pick==='support'&&taken?'allrounder':pick;
 }
 enoughReady(){
  const humans=this.humanSeats();
  return (this.started&&this.capacity>2||humans.every(Boolean))&&humans.every((human,i)=>!human||this.ready[i]);
 }
 startMatch(){
  const resume=this.mode==='paused';
  this.started=true;
  this.mode='playing';
  this.ready.fill(false);
  this.starting=!resume;
  this.worker.postMessage(resume?{type:'pause',value:false}:{
   type:'start',stage:this.stage,fresh:!this.state,size:this.capacity/2,humans:this.humanSeats(),rules:this.rules,
   roster:this.seats.map(seat=>seat.character),upgrades:this.seats.map(seat=>seat.upgrades)
  });
 }
 room(){
  const humans=this.humanSeats();
  const seats=this.seats.map((s,i)=>({
   team:Math.floor(i/(this.capacity/2)),number:i%(this.capacity/2)+1,
   connected:humans[i],ready:this.ready[i],cpu:this.started&&this.capacity>2&&!humans[i],
   reserved:!humans[i]&&!!s.token,character:characterId(s.character,s.legendUnlocked),upgrades:s.upgrades
  }));
  const message={type:'room',code:this.code,stage:this.stage,capacity:this.capacity,mode:this.mode,seats,rules:this.rules,rulesRevision:this.rulesRevision,rulesLocked:this.started||this.quick};
  this.emit(message);this.remote(message);
 }
 pause(){if(this.mode==='playing'){this.mode='paused';this.worker?.postMessage({type:'pause',value:true})}this.ready.fill(false);this.room()}
 end(message){if(this.ending||this.closed)return;this.ending=true;this.remote({type:'ended',message});this.emit({type:'ended',message});this.close()}
 accept(c){
  if(!this.host){c.on('open',()=>c.close());return}
  let player=-1,count=0,stamp=Date.now();
  const handshake=setTimeout(()=>{if(player<0)c.close()},15000);
  c.on('data',m=>{
   if(!m||typeof m!=='object')return;if(Date.now()-stamp>1000){stamp=Date.now();count=0}if(++count>100||JSON.stringify(m).length>8192){c.close();return}
   if(player<0){
    if(m.type!=='hello')return;
    if(this.quick&&m.quick!==true){c.close();return}
    if(this.quick&&this.started){
     this.remote({type:'queue-busy'},c);
     setTimeout(()=>c.close(),200);
     return;
    }
    let slot=typeof m.token==='string'?this.seats.findIndex((s,i)=>i>0&&s.token===m.token):-1;
    if(slot<0&&!this.started){
     const perTeam=this.capacity/2;
     for(let i=0;i<this.capacity;i++){
      const index=i%2===0?i/2:perTeam+(i-1)/2;
      if(index!==0&&!this.seats[index].token){slot=index;break}
     }
    }
    if(slot<0||(this.capacity===2&&this.seats[slot].conn?.open)){this.remote({type:'error',message:'This room is full or reserved for reconnecting players.'},c);setTimeout(()=>c.close(),200);return}
    player=slot;const seat=this.seats[player];clearTimeout(handshake);clearTimeout(seat.expiry);const previous=seat.conn;seat.conn=c;previous?.close();seat.token ||= crypto.randomUUID();
    if(!this.started){
     seat.legendUnlocked=m.legendUnlocked===true;
     seat.character=this.characterForSeat(player,m.character);
     seat.upgrades=normalizeUpgradeLevels(m.upgrades);
    }
    if(this.started&&this.capacity>2)this.worker.postMessage({type:'human',team:player,value:true});
    this.remote({type:'joined',code:this.code,player,team:Math.floor(player/(this.capacity/2)),token:seat.token},c);
    if(this.quick){
     this.matchedQuick=true;
     clearTimeout(this.queueTimer);
     this.startMatch();
     this.peer.disconnect();
    }
    this.room();if(this.state)this.remote({type:'state',state:this.state},c);return;
   }
   if(this.seats[player].conn===c)this.command(player,m);
  });
  c.on('close',()=>{
   clearTimeout(handshake);
   if(player<0||this.seats[player].conn!==c||this.closed)return;
   const seat=this.seats[player];seat.conn=null;this.ready[player]=false;
   if(this.quick){this.end('Your Quick Match opponent left.');return}
   if(this.capacity>2){
    if(this.started)this.worker.postMessage({type:'human',team:player,value:false});
    else{seat.token=null;seat.character=null;seat.upgrades=null;seat.legendUnlocked=false}
    if(this.started)seat.expiry=setTimeout(()=>{seat.token=null;this.room()},60000);
    if(['paused','over'].includes(this.mode)&&this.enoughReady())this.startMatch();
    this.room();
   }else{
    this.pause();
    seat.expiry=setTimeout(()=>this.end('A player did not reconnect. Create a new room.'),60000);
   }
  });
  c.on('error',()=>c.close());
 }
 send(raw){if(this.closed)return;let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==='quick'&&!this.host){this.join(null);return}
  if((m.type==='create'||m.type==='quick')&&this.host){
   this.worker=new Worker(new URL('./peer-simulation.js?v=77',import.meta.url),{type:'module'});
   this.worker.onerror=()=>{this.remote({type:'ended',message:'The host simulation stopped.'});this.emit({type:'ended',message:'The match could not start. Refresh and create a new room.'});this.close()};
   this.worker.onmessage=e=>{const m=e.data;if(m.type!=='state')return;this.state=m.state;if(m.state.phase==='playing')this.starting=false;if(m.state.phase==='over'&&this.mode==='playing'&&!this.starting){this.mode='over';this.ready.fill(false);this.room()}this.emit(m);this.remote(m)};
   this.emit({type:'joined',code:this.code,player:0,team:0,token:crypto.randomUUID()});this.room();return;
  }
  if(m.type==='join'&&!this.host){this.join(m.token);return}
  if(this.host)this.command(0,m);else this.remote(m);
 }
 join(token,attempt=1){
  const conn=this.peer.connect(this.quick?quickQueue:'courtside-v75-'+this.code,{reliable:true,serialization:'json'});
  if(!conn){
   this.emit({type:'error',message:'The matchmaking connection dropped. Check your internet connection and tap Join again.'});
   this.close();return;
  }
  this.conn=conn;
  const fail=()=>{
   if(this.closed||this.conn!==conn||this.joined)return;
   clearTimeout(this.joinTimer);
   this.conn=null;
   conn.close();
   if(this.quick){this.retryQuick(true);return}
   if(attempt===1&&!this.peer.disconnected){
    this.emit({type:'status',message:'Still connecting… Retrying once. Keep both game tabs open.'});
    this.join(token,2);
    return;
   }
   this.emit({type:'error',message:'The connection to the host timed out. Keep both game tabs open and try again on the same Wi-Fi or a shared hotspot. Some networks block direct play.'});
   this.close();
  };
  this.joinTimer=setTimeout(fail,attempt===1?12000:16000);
  conn.on('open',()=>{if(this.conn===conn)this.remote({type:'hello',token,character:this.character,quick:this.quick,legendUnlocked:this.legendUnlocked,upgrades:this.upgrades},conn)});
  conn.on('data',message=>{
   if(this.conn!==conn||!message||typeof message!=='object')return;
   if(this.quick&&message.type==='queue-busy'){this.retryQuick(true);return}
   if(message.type==='joined'){this.matchedQuick=this.quick;this.joined=true;clearTimeout(this.joinTimer);clearTimeout(this.queueTimer)}
   this.emit(message);
  });
  conn.on('close',()=>{
   if(this.closed||this.conn!==conn)return;
   if(!this.joined){fail();return}
   this.close();
  });
  conn.on('error',()=>{if(this.joined)conn.close();else fail()});
 }
 command(team,m){
  if(m.type==='leave'&&team!==0&&this.capacity>2){
   this.seats[team].conn?.close();return;
  }
  if(m.type==='leave'){this.end('A player left the room. Create a new room.');return}
  if(m.type==='pause'){this.pause();return}
  if(m.type==='character'){
   if(this.started||this.quick)return;
   const requested=characterId(m.character,this.seats[team].legendUnlocked);
   const pick=this.characterForSeat(team,requested);
   if(pick!==requested){this.room();return}
   this.seats[team].character=pick;
   this.ready[team]=false;
   this.rulesRevision++;
   this.room();return;
  }
  if(m.type==='rules'){
   if(team!==0||this.started||this.quick)return;
   const rules={infinity:m.infinity===true,bajillion:m.bajillion===true,health:m.health===true};
   if(rules.infinity===this.rules.infinity&&rules.bajillion===this.rules.bajillion&&rules.health===this.rules.health)return;
   this.rules=rules;this.rulesRevision++;this.ready.fill(false);
   this.room();return;
  }
  if(m.type==='go'){
   if(team!==0||this.capacity<=2||!['waiting','over'].includes(this.mode)||this.humanSeats().every(Boolean))return;
   this.startMatch();this.room();return;
  }
  if(m.type==='ready'){
   if(this.mode==='playing')return;
   if(m.rulesRevision!==this.rulesRevision){this.room();return}
   this.ready[team]=m.ready===true;
   if(this.enoughReady())this.startMatch();
   this.room();return;
  }
  if(this.mode!=='playing')return;
  if(m.type==='input'){
   if(!Number.isFinite(m.aim?.x)||!Number.isFinite(m.aim?.z))return;
   const keys={};for(const k of ['KeyW','KeyA','KeyS','KeyD'])keys[k]=m.keys?.[k]===true;
   const bound=(n,max)=>Math.max(-max,Math.min(max,n));
   this.worker.postMessage({type:'input',team,data:{keys,aim:{x:bound(m.aim.x,this.stage==='range'?14:12),y:Number.isFinite(m.aim.y)?bound(m.aim.y,8):1,z:bound(m.aim.z,this.stage==='range'?18.4:16)},move:Number.isFinite(m.move?.x)&&Number.isFinite(m.move?.y)?{x:bound(m.move.x,1),y:bound(m.move.y,1)}:null}});
  }
  if(m.type==='action'&&['jump','dodge','defend','super','down','up','cancel'].includes(m.action))this.worker.postMessage({type:'action',team,action:m.action});
 }
 close(){if(this.closed)return;this.closed=true;this.readyState=3;for(const s of this.seats)clearTimeout(s.expiry);clearTimeout(this.joinTimer);clearTimeout(this.queueTimer);clearTimeout(this.queueRetry);this.worker?.terminate();const peer=this.peer;if(peer)setTimeout(()=>peer.destroy(),150);this.onclose?.()}
}
