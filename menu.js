import {setShopLevels,startCareerMatch,unlockCareerLegend} from './game.js?v=83';

import {maxUpgradeLevel,normalizeUpgradeLevels} from './characters.js?v=83';

const $ = id => document.getElementById(id);
const intro = document.querySelector('.intro');
const copy = intro.querySelector('.intro-copy');
const setup = intro.querySelector('.intro-setup');
const matchMode = $('matchMode');
const quick = document.createElement('div');
quick.className = 'quick-play';
quick.innerHTML = '<button type="button" id="quickTraining">Training <span>→</span></button><button type="button" id="careerLaunch">Career <span>→</span></button>';
quick.prepend($('start'));
quick.append($('onlineLaunch'));
const shopLaunch=document.createElement('button');
shopLaunch.type='button';
shopLaunch.id='shopLaunch';
quick.append(shopLaunch);
copy.querySelector('p').after(quick);
copy.querySelector('p').textContent = 'Pick a court and a character, then play solo or invite a friend.';
$('onlineLaunch').textContent = 'Play Online →';
$('quickTraining').onclick = () => {
  matchMode.value = 'training';
  matchMode.dispatchEvent(new Event('change'));
  $('start').click();
};

const winCoins=100;
const shopKey='courtside-shop-v1';
const catalog=[
  {id:'move',name:'Running Shoes',bonus:'+5% movement speed per level'},
  {id:'throwScale',name:'Power Grip',bonus:'+5% throw speed per level'},
  {id:'dodge',name:'Quick Reflexes',bonus:'6% shorter dodge cooldown per level'},
  {id:'maxHealth',name:'Padded Jersey',bonus:'+10 HP per level in Health Mode'},
];
let savedShop;
try{savedShop=JSON.parse(localStorage.getItem(shopKey))}catch{}
const wallet={
  coins:Number.isSafeInteger(savedShop?.coins)?Math.max(0,savedShop.coins):0,
  levels:normalizeUpgradeLevels(savedShop?.levels),
};

const shop=document.createElement('dialog');
shop.id='shopBoard';
shop.setAttribute('aria-labelledby','shopTitle');
shop.innerHTML=`
  <div class="career-heading">
    <h2 id="shopTitle">Upgrade Shop</h2>
    <form method="dialog"><button type="submit">Close</button></form>
  </div>
  <p>Earn ${winCoins} coins per solo or Career win. Upgrades apply in solo, Career, Training, and online.</p>
  <p id="shopBalance" role="status"></p>
  <ul id="shopItems"></ul>
  <p id="shopStatus" role="status" hidden></p>
`;
document.body.append(shop);
const upgradeRows=catalog.map(({id,name,bonus})=>{
  const row=document.createElement('li');
  row.innerHTML=`<div><strong>${name}</strong><small>${bonus}</small><small class="upgrade-level"></small></div><button type="button"></button>`;
  const button=row.querySelector('button');
  const levelText=row.querySelector('.upgrade-level');
  const price=()=>winCoins*(wallet.levels[id]+1);
  button.onclick=()=>{
    if(wallet.levels[id]>=maxUpgradeLevel||wallet.coins<price())return;
    wallet.coins-=price();
    wallet.levels[id]++;
    setShopStatus(`${name} upgraded to level ${wallet.levels[id]}.${saveShop()}`);
    updateShop();
    if(button.disabled)shop.querySelector('form button').focus();
  };
  $('shopItems').append(row);
  return ()=>{
    const level=wallet.levels[id];
    levelText.textContent=`Level ${level} of ${maxUpgradeLevel}`;
    button.disabled=level===maxUpgradeLevel||wallet.coins<price();
    button.textContent=level===maxUpgradeLevel?'Maxed':`Buy · ${price()} coins`;
    button.setAttribute('aria-label',`${name} · ${button.textContent}`);
  };
});
function saveShop(){
  try{localStorage.setItem(shopKey,JSON.stringify(wallet));return ''}
  catch{return ' Coins and upgrades are saved for this visit only.'}
}
function setShopStatus(message){
  $('shopStatus').hidden=!message;
  $('shopStatus').textContent=message;
}
function updateShop(){
  shopLaunch.textContent=`Shop · ${wallet.coins} coins`;
  $('shopBalance').textContent=`${wallet.coins} coins`;
  upgradeRows.forEach(update=>update());
  setShopLevels(wallet.levels);
  window.dispatchEvent(new Event('shop-updated'));
}
shopLaunch.onclick=()=>{setShopStatus('');shop.showModal()};
let careerCoinNotice='';
window.addEventListener('solo-win',({detail})=>{
  wallet.coins+=winCoins;
  const reward=`+${winCoins} coins.${saveShop()}`;
  updateShop();
  if(detail.career)careerCoinNotice=reward;
  else copy.querySelector('p').append(' '+reward);
});
updateShop();

const setupTitle = document.createElement('h2');
setupTitle.className = 'setup-title';
setupTitle.textContent = 'Match setup';
setup.prepend(setupTitle);
const options = document.createElement('details');
options.className = 'match-options';
options.innerHTML = '<summary>Camera, difficulty & rules</summary>';
options.append(...setup.querySelectorAll('.camera-toggle,.camera-help,.infinity-option'));
const difficulty = document.createElement('label');
difficulty.className = 'stage-picker';
difficulty.innerHTML = 'SOLO CPU DIFFICULTY<select id="cpuDifficulty"><option value="casual">Casual</option><option value="standard" selected>Standard</option><option value="competitive">Competitive</option></select>';
options.prepend(difficulty);
setup.append(options);
const musicOption = document.createElement('button');
musicOption.type = 'button';
musicOption.setAttribute('data-music-toggle', '');
musicOption.textContent = 'Music on';
options.append(musicOption);
setup.querySelector('.desktop')?.remove();
const recap = document.createElement('p');
recap.id = 'roundRecap';
recap.hidden = true;
quick.after(recap);

const practiceTools = $('trainingTools');
const drill = document.createElement('select');
drill.id = 'trainingDrill';
drill.setAttribute('aria-label', 'Practice drill');
drill.innerHTML = '<option value="free">Free practice</option><option value="aim">Target drill</option><option value="defense">Defense drill</option><option value="reaction">Reaction drill</option>';
const takeBall = document.createElement('button');
takeBall.type = 'button';
takeBall.id = 'trainingBall';
takeBall.textContent = 'Take ball';
practiceTools.prepend(drill, takeBall);
$('trainingFeed').textContent = 'Incoming shot';
$('trainingReset').textContent = 'Reset';
$('trainingExit').textContent = 'Main menu';
const pauseContent = $('pauseScreen').firstElementChild;
const pauseActions = document.createElement('div');
pauseActions.className = 'pause-actions';
pauseActions.append($('resume'), $('trainingExit'));
pauseContent.querySelector('p').after(pauseActions);
const pauseSettings = document.createElement('details');
pauseSettings.className = 'match-options pause-settings';
pauseSettings.innerHTML = '<summary>Match settings</summary>';
pauseSettings.append(...pauseContent.querySelectorAll('.stage-gallery,.camera-toggle,.camera-help,.setup-selectors,.infinity-option'));
pauseActions.after(pauseSettings);

const rules = document.createElement('details');
rules.className = 'how-to-play';
rules.innerHTML = '<summary>How to play</summary>';
rules.append(copy.querySelector('.tips'));
copy.append(rules);

const chapters=[
  {name:'Rookie Season',matches:[
    {name:'Rookie Trials',court:'The Gym',stage:'gym',size:1,difficulty:'casual'},
    {name:'Gauntlet Qualifier',court:'The Gauntlet',stage:'course',size:2,difficulty:'standard'},
    {name:'Triple Threat',court:'The Triangle',stage:'triangle',size:2,difficulty:'standard'},
  ]},
  {name:'The Playoffs',matches:[
    {name:'Four Corners',court:'The Square',stage:'square',size:2,difficulty:'standard'},
    {name:'Island Semifinal',court:'Aether Isle',stage:'range',size:3,difficulty:'competitive'},
    {name:'Stadium Final',court:'The Arena',stage:'arena',size:5,difficulty:'competitive'}
  ]},
  {name:'All-Star Circuit',matches:[
    {name:'Staircase Showdown',court:'The Staircase',stage:'stairs',size:3,difficulty:'standard'},
    {name:'Gauntlet Rematch',court:'The Gauntlet',stage:'course',size:5,difficulty:'competitive'},
    {name:'All-Star Final',court:'The Arena',stage:'arena',size:5,difficulty:'competitive'}
  ]}
];
const bossFixture={name:'The Final Boss',court:'The Foundry',stage:'foundry',size:1,difficulty:'competitive',bossHealth:1000};
const fixtures=[...chapters.flatMap(chapter=>chapter.matches),bossFixture];
const careerSave='courtside-career-v1';
let savedCareer;
try{savedCareer=JSON.parse(localStorage.getItem(careerSave))}catch{}
const record=fixtures.map((_,i)=>{
  const rounds=savedCareer?.[i];
  return {wins:Number.isSafeInteger(rounds?.wins)&&rounds.wins>0?rounds.wins:0,
    attempts:Number.isSafeInteger(rounds?.attempts)&&rounds.attempts>0?rounds.attempts:0};
});
const careerComplete=()=>record.slice(0,-1).every(row=>row.wins>0);
const legendOption=$('soloCharacter').querySelector('option[value="legend"]');
function unlockLegend(){
  unlockCareerLegend();
  legendOption.disabled=false;
  legendOption.textContent='Courtside Legend';
}
if(careerComplete())unlockLegend();

const picks = [setup.querySelector('.size-select'), $('soloCharacter'), $('cpuDifficulty')];
let preferences;
try {
  preferences = JSON.parse(localStorage.getItem('courtside-setup') || '{}');
} catch {}
function saveSetup() {
  const stage = setup.querySelector('.stage-card[aria-pressed="true"]')?.dataset.stage;
  intro.dataset.court = stage || 'gym';
  try {
    localStorage.setItem('courtside-setup', JSON.stringify({
      stage, size:picks[0].value, character:picks[1].value, difficulty:picks[2].value
    }));
  } catch {}
}
for (const [index, key] of ['size','character','difficulty'].entries()) {
  const select = picks[index];
  if ([...select.options].some(option => !option.disabled && option.value === preferences?.[key])) {
    select.value = preferences[key];
    select.dispatchEvent(new Event('change'));
  }
  select.addEventListener('change', saveSetup);
}
// An invite may already have made the setup menu inert. Leave the current
// room's stage to the host when that happens.
if (!$('overlay').inert) {
  const previous = [...setup.querySelectorAll('.stage-card')]
    .find(card => card.dataset.stage === preferences?.stage);
  previous?.click();
}
setup.querySelectorAll('.stage-card').forEach(card => card.addEventListener('click', saveSetup));
function updateMode() {
  const training = matchMode.value === 'training';
  $('quickTraining').hidden = training;
  picks[0].closest('label').hidden = training;
  difficulty.hidden = training;
  $('start').textContent = training ? 'Start Training ↗' : 'Play Solo ↗';
}
matchMode.addEventListener('change', updateMode);
updateMode();
if (!$('overlay').inert) saveSetup();

const career=document.createElement('dialog');
career.id='careerBoard';
career.setAttribute('aria-labelledby','careerTitle');
career.innerHTML=`
  <div class="career-heading">
    <h2 id="careerTitle">Career</h2>
    <form method="dialog"><button type="submit">Close</button></form>
  </div>
  <p id="careerProgress"></p>
  <p id="careerReward"></p>
  <p id="careerResult" role="status" hidden></p>
  <details class="career-recovery">
    <summary>Admin recovery</summary>
    <form id="careerRecovery">
      <label>Recovery code <input name="code" type="password" required maxlength="64" autocomplete="off" spellcheck="false"></label>
      <button type="submit">Restore unlocks</button>
      <p id="careerRecoveryStatus" role="status"></p>
    </form>
  </details>
  <div id="careerChapters"></div>
`;
document.body.append(career);
let activeFixture=-1;
const openCareer=(result='')=>{
  const next=record.findIndex(row=>!row.wins);
  const cleared=next===-1?fixtures.length:next;
  $('careerProgress').textContent=next===-1?'Courtside Champion · final boss defeated':careerComplete()?'All chapters complete · final boss unlocked':`${chapters.filter(chapter=>chapter.matches.every(fixture=>record[fixtures.indexOf(fixture)].wins)).length} of ${chapters.length} chapters complete · win to unlock the next match`;
  $('careerReward').textContent=careerComplete()?'Courtside Legend unlocked · equip it in Character':'Win all nine matches to unlock Courtside Legend.';
  $('careerResult').textContent=result;
  $('careerResult').hidden=!result;
  let first=0;
  const sections=chapters.map((chapter,index)=>{
    const start=first;
    first+=chapter.matches.length;
    const section=document.createElement('section');
    section.className='career-chapter';
    const title=document.createElement('h3');
    title.textContent=`Chapter ${index+1} · ${chapter.name}`;
    const status=document.createElement('small');
    const wins=record.slice(start,first).filter(row=>row.wins>0).length;
    status.textContent=start>cleared?'Locked':wins===chapter.matches.length?'Complete':`${wins}/${chapter.matches.length} won`;
    const list=document.createElement('ol');
    list.replaceChildren(...chapter.matches.map((fixture,offset)=>makeCareerRow(fixture,start+offset,cleared)));
    section.append(title,status,list);
    return section;
  });
  const finale=document.createElement('section');
  finale.className='career-chapter career-finale';
  const heading=document.createElement('h3');
  heading.textContent='Final Boss';
  const status=document.createElement('small');
  status.textContent=!careerComplete()?'Finish Chapter 3':record[first].wins?'Defeated':'Unlocked';
  const list=document.createElement('ol');
  list.append(makeCareerRow(bossFixture,first,cleared));
  finale.append(heading,status,list);
  $('careerChapters').replaceChildren(...sections,finale);
  if(!career.open)career.showModal();
  career.querySelector(`button[data-fixture="${Math.min(cleared,fixtures.length-1)}"]`)?.focus();
};
function makeCareerRow(fixture,i,cleared){
  const row=document.createElement('li');
  const btn=document.createElement('button');
  const locked=i>cleared;
  btn.type='button';
  btn.dataset.fixture=String(i);
  btn.disabled=locked;
  const sizes=Array(fixture.stage==='triangle'?3:fixture.stage==='square'?4:2).fill(fixture.size).join('v');
  btn.innerHTML=`<img src="stages/${fixture.stage}.png?v=83" alt=""><span><strong>${fixture.name}</strong><small>${fixture.court} · ${sizes} · ${fixture.bossHealth?`${fixture.bossHealth.toLocaleString()} boss HP`:fixture.difficulty}</small></span><b>${locked?'Locked':record[i].wins?'Replay':record[i].attempts?'Retry':'Play'}</b>`;
  btn.onclick=()=>{
    activeFixture=i;
    career.close();
    if(!startCareerMatch(fixture)){activeFixture=-1;openCareer('Return to the main menu to start a career match.')}
  };
  row.append(btn);
  return row;
}
const recoveryForm=$('careerRecovery');
const recoveryCodeHash='9157f04ae1a64d0590ecd19b015201eff4a855cd17bc3941d93558fb9307d9d9';
recoveryForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const input=recoveryForm.elements.namedItem('code');
  const button=recoveryForm.querySelector('button');
  button.disabled=true;
  try{
    const bytes=new TextEncoder().encode(input.value.trim());
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    if(hash!==recoveryCodeHash){
      $('careerRecoveryStatus').textContent='That recovery code is incorrect.';
      return;
    }
    for(const row of record){
      row.wins=Math.max(1,row.wins);
      row.attempts=Math.max(row.wins,row.attempts);
    }
    for(const {id} of catalog)wallet.levels[id]=maxUpgradeLevel;
    let careerSaved=true;
    try{localStorage.setItem(careerSave,JSON.stringify(record))}catch{careerSaved=false}
    const shopNotice=saveShop();
    unlockLegend();
    updateShop();
    recoveryForm.closest('details').open=false;
    $('careerRecoveryStatus').textContent='';
    openCareer('Career complete. Courtside Legend and all shop upgrades unlocked.'+
      (careerSaved&&!shopNotice?'':' Browser storage is unavailable. Some progress may only last for this visit.'));
  }catch{
    $('careerRecoveryStatus').textContent='Recovery is unavailable in this browser.';
  }finally{
    input.value='';
    button.disabled=false;
  }
});
$('careerLaunch').onclick=()=>openCareer();
window.addEventListener('career-result',({detail})=>{
  if(activeFixture<0)return;
  const fixture=fixtures[activeFixture],row=record[activeFixture];
  activeFixture=-1;
  const coinNotice=careerCoinNotice;
  careerCoinNotice='';
  if(!detail.played){openCareer('Match left. Pick it again to retry.');return}
  const wasComplete=careerComplete();
  row.attempts++;
  if(detail.won)row.wins++;
  let saveNotice='';
  try{localStorage.setItem(careerSave,JSON.stringify(record))}catch{saveNotice=' Progress is saved for this visit only.'}
  const unlocked=careerComplete()&&!wasComplete;
  if(unlocked)unlockLegend();
  const {outs,catches,blocks}=detail.stats;
  openCareer(`${fixture.name} · ${detail.won?'Won':'Try again'} · Outs ${outs} · Catches ${catches} · Blocks ${blocks}.${unlocked?' Courtside Legend unlocked!':''}${saveNotice}${coinNotice?' '+coinNotice:''}`);
});
