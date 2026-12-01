const $ = id => document.getElementById(id);
const intro = document.querySelector('.intro');
const copy = intro.querySelector('.intro-copy');
const setup = intro.querySelector('.intro-setup');
const matchMode = $('matchMode');
const quick = document.createElement('div');
quick.className = 'quick-play';
quick.innerHTML = '<button type="button" id="quickTraining">Training <span>→</span></button>';
quick.prepend($('start'));
quick.append($('onlineLaunch'));
copy.querySelector('p').after(quick);
copy.querySelector('p').textContent = 'Pick a court and a character, then play solo or invite a friend.';
$('onlineLaunch').textContent = 'Play Online →';
$('quickTraining').onclick = () => {
  matchMode.value = 'training';
  matchMode.dispatchEvent(new Event('change'));
  $('start').click();
};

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
setup.querySelector('.desktop')?.remove();
const recap = document.createElement('p');
recap.id = 'roundRecap';
recap.hidden = true;
quick.after(recap);

const practiceTools = $('trainingTools');
const drill = document.createElement('select');
drill.id = 'trainingDrill';
drill.setAttribute('aria-label', 'Practice drill');
drill.innerHTML = '<option value="free">Free practice</option><option value="aim">Target drill</option><option value="defense">Defense drill</option>';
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
  if ([...select.options].some(option => option.value === preferences?.[key])) {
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
