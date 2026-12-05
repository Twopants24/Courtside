import {onlineEngine as engine,playerProfile,touchControls} from './game.js?v=83';
import {DuelPeer} from './peer-transport.js?v=83';
import {characters,characterId,characterPicker} from './characters.js?v=83';
const $=id=>document.getElementById(id);
const panel=document.createElement('div');panel.id='onlinePanel';panel.hidden=true;panel.innerHTML=`<div class="online-card" role="dialog" aria-modal="true" aria-label="Online multiplayer"><div class="eyebrow">COURTSIDE ONLINE</div><h2>Play Online</h2><p id="onlineStatus" role="status">Create a room, then invite your friends.</p><div id="onlineSetup"><button id="quickMatch">Quick Match · 1v1 ↗</button><h3>Private match</h3><label class="stage-picker">PLAYERS<select id="onlineCapacity"><option value="4">4 players · 2v2</option><option value="2">2 players · 1v1</option><option value="6">6 players · 3v3</option></select></label><label class="stage-picker">YOUR ROOM CODE (OPTIONAL)<input id="customRoomCode" placeholder="BLANK = RANDOM" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false"><small>Choose 4 letters or numbers.</small></label><button id="createRoom">CREATE ROOM ↗</button><div class="online-join"><input id="roomCode" autocapitalize="characters" spellcheck="false" aria-label="Invite code" placeholder="4-CHARACTER CODE" maxlength="4" autocomplete="off"><button id="joinRoom">JOIN</button></div><small>1v1, 2v2 or 3v3 · hosted by your browser · keep this tab open<br>Keyboard + mouse or mobile touch controls.</small></div><div id="onlineLobby" hidden><div class="room-code" id="inviteCode"></div><button id="copyInvite">COPY INVITE LINK</button><p id="seatStatus"></p><p id="rosterCount" hidden></p><fieldset class="online-rules"><legend>Match rules</legend><label><input type="checkbox" id="onlineInfinity"> Infinity Mode <small>No timer. Everyone returns.</small></label><label><input type="checkbox" id="onlineBajillion"> Bajillion Balls <small>Three balls per player, including bots.</small></label><label><input type="checkbox" id="onlineHealth"> Health Mode <small>HP depends on your character. Catches still get the thrower out.</small></label><small id="rulesHint"></small></fieldset><button id="goRoom" hidden>GO WITH CPU PLAYERS ↗</button><button id="readyRoom">READY TO PLAY ↗</button></div><button id="leaveRoom" class="online-secondary">BACK TO SINGLE PLAYER</button></div>`;document.body.append(panel);
const launch=document.createElement('button');launch.id='onlineLaunch';launch.className='online-secondary';launch.textContent='PLAY ONLINE · PEER TO PEER';$('start').after(launch);
const badge=document.createElement('button');badge.id='onlineBadge';badge.hidden=true;document.body.append(badge);
let ws=null,seat=null,room=null,replica=false,keys={},manual=false,reconnectUntil=0,retry=null;
let connecting=false;
function setConnecting(active){
 connecting=active;
 $('joinRoom').disabled=active;$('createRoom').disabled=active;$('quickMatch').disabled=active;
 $('joinRoom').textContent=active?'WAIT…':'JOIN';
}
const seatKey='courtside-peer-seat-v75';
function saveSeat(value){
 try{if(value)sessionStorage.setItem(seatKey,JSON.stringify(value));else sessionStorage.removeItem(seatKey)}catch{}
}
const send=m=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(m))};
const notice=text=>$('onlineStatus').textContent=text;
const picker=characterPicker('onlineCharacter',()=>room?.seats[seat?.player]?.upgrades);
const legendOption=picker.select.querySelector('option[value=legend]');
$('readyRoom').before(picker.label);
const recap=document.createElement('p');
recap.id='onlineRoundRecap';
recap.hidden=true;
$('onlineStatus').after(recap);
picker.select.addEventListener('change',()=>send({type:'character',character:picker.select.value}));
function show(){$('overlay').inert=true;panel.hidden=false;$('onlineSetup').hidden=!!seat;$('onlineLobby').hidden=!seat}
function leave(message){$('leaveRoom').textContent='Back to single player';setConnecting(false);$('overlay').inert=false;manual=true;clearTimeout(retry);send({type:'leave'});ws?.close();ws=null;if(seat)saveSeat(null);seat=null;room=null;keys={};if(replica)engine.leave();replica=false;badge.hidden=true;panel.hidden= !message;$('onlineSetup').hidden=false;$('onlineLobby').hidden=true;if(message)notice(message)}
function renderRoom(){if(!room||!seat)return;$('readyRoom').disabled=false;badge.hidden=false;badge.textContent=`${seat.quick?'QUICK MATCH':'ONLINE · '+seat.code} · ${seat.team?'SOUTH':'NORTH'} · MENU`;const playing=room.mode==='playing';
const humans=room.seats.filter(s=>s.connected).length,missing=room.capacity-humans;
const canEdit=seat.player===0&&!room.rulesLocked&&!seat.quick;
legendOption.disabled=!playerProfile().legendUnlocked;
legendOption.textContent=legendOption.disabled?'Courtside Legend · Finish Career to unlock':'Courtside Legend';
picker.select.value=characterId(room.seats[seat.player].character,true);
picker.select.disabled=room.rulesLocked;
const supportTaken=room.seats.some((s,i)=>i!==seat.player&&s.team===seat.team&&s.character==='support');
const supportOption=picker.select.querySelector('option[value="support"]');
supportOption.disabled=supportTaken;
supportOption.textContent=supportTaken?'Support (taken by teammate)':'Support';
picker.update();
$('onlineInfinity').checked=room.rules.infinity;
$('onlineBajillion').checked=room.rules.bajillion;
$('onlineHealth').checked=room.rules.health;
$('onlineInfinity').disabled=$('onlineBajillion').disabled=$('onlineHealth').disabled=!canEdit;
$('rulesHint').textContent=room.rulesLocked?'Rules are set for this room.':canEdit?'Changing rules clears Ready for everyone.':'The host chooses the rules.';
const canGo=seat.player===0&&room.capacity>2&&missing>0&&['waiting','over'].includes(room.mode);
$('goRoom').hidden=!canGo;$('goRoom').disabled=false;
$('rosterCount').hidden=room.capacity<=2;
$('rosterCount').textContent=missing?`${humans} human${humans===1?'':'s'} + ${missing} CPU${room.mode==='waiting'?' if the host starts now':''}`:`${humans} humans`;
panel.hidden=playing;$('onlineSetup').hidden=true;$('onlineLobby').hidden=false;$('inviteCode').textContent=seat.quick?'Quick Match':seat.code;
$('copyInvite').hidden=seat.quick;
$('rulesHint').closest('fieldset').hidden=seat.quick;
picker.label.hidden=seat.quick;
$('readyRoom').hidden=seat.quick&&room.mode==='waiting';
$('leaveRoom').textContent=seat.quick&&room.mode==='waiting'?'Cancel search':'Back to single player';
$('seatStatus').textContent=room.seats.map((s,i)=>`${s.team?'SOUTH':'NORTH'} ${s.number}${s.connected ? ` · ${characters[characterId(s.character,true)].name}` : ''}${i===seat.player?' (YOU)':''}: ${s.cpu?(s.reserved?'CPU · seat held for rejoin':'CPU'):!s.connected?'open seat':s.ready?'ready':'not ready'}`).join(' · ');notice(room.mode==='over'?'ROUND OVER · Ready up for a rematch.':room.mode==='paused'?'MATCH PAUSED · All players ready up to resume.':playing?'GAME ON':room.capacity>2&&missing?'Share the invite or start with CPU players.':humans<room.capacity&&seat.quick?'Looking for another player…':humans<room.capacity?'Waiting for your friend to join. Share the invite link or room code.':'Everyone is in. Each player needs to press Ready.');$('readyRoom').textContent=room.seats[seat.player].ready?'CANCEL READY':room.mode==='over'?'READY FOR REMATCH ↗':room.mode==='paused'?'READY TO RESUME ↗':'READY TO PLAY ↗';if(playing){keys={};$('game').focus()}}
function connect(command){
 if(ws){ws.onclose=null;ws.close()}
 manual=false;room=null;setConnecting(true);$('readyRoom').disabled=true;
 notice(command.type==='quick'?'Looking for another player…':command.type==='create'?'Opening your room…':'Finding the host room…');
 if(!window.RTCPeerConnection||!window.isSecureContext){
  leave('This browser cannot open a game connection. Open the HTTPS game link in Safari, Chrome, or Firefox.');
  return;
 }
 const socket=ws=new DuelPeer({...command,...playerProfile()});
 let signalingTimedOut=false;
 const connectTimeout=setTimeout(()=>{
  if(socket.readyState===WebSocket.CONNECTING){
   signalingTimedOut=true;
   notice('The matchmaking service did not respond. Check your internet connection and try again.');
   socket.close();
  }
 },12000);
 socket.onopen=()=>{
  clearTimeout(connectTimeout);
  if(command.type==='join')notice('Connecting to the host… Keep both game tabs open.');
  send(command);
 };
 socket.onmessage=e=>{
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.type==='joined'){
   seat={code:m.code,team:m.team,player:m.player,token:m.token,quick:command.type==='quick'};
   saveSeat(seat.quick?null:seat);reconnectUntil=0;setConnecting(false);show();
  }
  if(m.type==='status')notice(m.message);
  if(m.type==='room'){room=m;renderRoom()}
  if(m.type==='state'&&seat){
   if(!replica){engine.beginReplica(seat.player,m.state);replica=true}else engine.apply(m.state,seat.player);
  }
  if(m.type==='error'){
   if(seat){leave(m.message)}else{notice(m.message);manual=true;setConnecting(false);socket.close();saveSeat(null)}
  }
  if(m.type==='ended')leave(m.message);
 };
 socket.onclose=()=>{
  clearTimeout(connectTimeout);
  if(socket!==ws||manual)return;
  setConnecting(false);keys={};show();
  if(command.type==='quick'){leave('Quick Match disconnected. Try again.');return}
  if(seat){
   if(seat.player===0){leave('The host connection ended. Create a new room.');return}
   if(!reconnectUntil)reconnectUntil=Date.now()+60000;
   if(Date.now()<reconnectUntil){
    notice('Connection lost. Trying to reclaim your seat…');
    retry=setTimeout(()=>connect({type:'join',...seat}),1500);
   }else leave('Unable to reconnect. Create or join a new room.');
  }else if(!signalingTimedOut)notice('Connection closed. Ask the host to keep the room open and try again.');
 };
}
$('quickMatch').onclick=()=>{if(!connecting&&!seat)connect({type:'quick',capacity:2,stage:'gym'})};
launch.onclick=()=>{if(window.courtside.getState().trainingMode)return;show();notice('Create a room, then invite your friends.')};$('createRoom').onclick=()=>{const code=$('customRoomCode').value.trim().toUpperCase();if(code&&!/^[A-Z0-9]{4}$/.test(code)){notice('Choose exactly four letters or numbers, or leave the code blank.');return}if(connecting||window.courtside.getState().trainingMode)return;connect({type:'create',code,stage:['triangle','square'].includes(window.courtside.getState().stage)?'gym':window.courtside.getState().stage,capacity:Number($('onlineCapacity').value)})};$('joinRoom').onclick=()=>{const code=$('roomCode').value.trim().toUpperCase();if(!/^[A-Z0-9]{4}$/.test(code)){notice('Enter the four-character invite code.');return}if(connecting)return;connect({type:'join',code})};$('customRoomCode').onkeydown=e=>{if(e.key==='Enter')$('createRoom').click()};$('roomCode').onkeydown=e=>{if(e.key==='Enter')$('joinRoom').click()};$('goRoom').onclick=()=>{if(!room||seat?.player!==0)return;$('goRoom').disabled=true;send({type:'go'})};$('readyRoom').onclick=()=>{if(!room||!seat)return;$('readyRoom').disabled=true;send({type:'ready',ready:!room.seats[seat.player].ready,rulesRevision:room.rulesRevision})};$('leaveRoom').onclick=()=>leave();$('copyInvite').onclick=async()=>{const url=new URL(location.href);url.search='?v=83&room='+seat.code;try{await navigator.clipboard.writeText(url.href);notice('Invite link copied. Send it to your friend.')}catch{notice('Invite: '+url.href)}};badge.onclick=()=>{send({type:'pause'});show()};window.addEventListener('online-pause',()=>{send({type:'pause'});show()});
function updateRules(){
 if(seat?.player!==0||room?.rulesLocked)return;
 send({type:'rules',infinity:$('onlineInfinity').checked,bajillion:$('onlineBajillion').checked,health:$('onlineHealth').checked});
}
$('onlineInfinity').onchange=$('onlineBajillion').onchange=$('onlineHealth').onchange=updateRules;
window.addEventListener('keydown',e=>{if(!seat||e.target.closest?.('input,button'))return;if(e.code==='Escape'&&!e.repeat){send({type:'pause'});return}if(room?.mode!=='playing')return;if(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();keys[e.code]=true;const action={Space:'jump',ShiftLeft:'dodge',ShiftRight:'dodge',KeyE:'defend',KeyQ:'super'}[e.code];if(action&&!e.repeat)send({type:'action',action})});window.addEventListener('keyup',e=>keys[e.code]=false);$('game').addEventListener('mousedown',e=>{if(seat&&e.button===0&&room?.mode==='playing'){send({type:'input',keys,move:touchControls.vector(keys),aim:engine.aim()});send({type:'action',action:'down'})}});window.addEventListener('mouseup',e=>{if(seat&&e.button===0){send({type:'input',keys,move:touchControls.vector(keys),aim:engine.aim()});send({type:'action',action:'up'})}});function onBackground(){
 keys={};
 if(!seat||room?.mode!=='playing')return;
 if(seat.quick||(room.capacity>2&&seat.player!==0)){
  touchControls.cancel();
  send({type:'input',keys,move:null,aim:engine.aim()});
 }else send({type:'pause'});
}
window.addEventListener('blur',onBackground);setInterval(()=>{if(seat&&room?.mode==='playing')send({type:'input',keys,move:touchControls.vector(keys),aim:engine.aim()})},1000/30);
const invite=new URLSearchParams(location.search).get('room');let saved;try{saved=JSON.parse(sessionStorage.getItem(seatKey))}catch{}if(saved?.player>0&&(!invite||invite.toUpperCase()===saved.code)){seat=saved;show();connect({type:'join',...seat})}else if(invite){$('roomCode').value=invite.toUpperCase();show();notice('Tap Join to enter the room. The host needs to keep their game open.')}

window.addEventListener('touch-action',e=>{if(!seat)return;send({type:'input',keys,move:touchControls.vector(keys),aim:engine.aim()});send({type:'action',action:e.detail})});

document.addEventListener('visibilitychange',()=>{if(document.hidden)onBackground()});
