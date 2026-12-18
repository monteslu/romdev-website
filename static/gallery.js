import { installPlayer } from './player.js';
const choices = document.querySelectorAll('.game-shelf a');
function selectGame(choice) {
  const { title, clip, id, prompt } = choice.dataset;
  const screen = document.querySelector('#display');
  const poster = choice.querySelector('img').src;
  screen.querySelector('video')?.pause();
  const media = document.createElement(clip ? 'video' : 'img');
  if (clip) {
    Object.assign(media, { poster, controls: true, playsInline: true, preload: 'none', src: clip });
    media.setAttribute('aria-label', title + ' gameplay');
  } else {
    Object.assign(media, { src: poster, alt: title + ' gameplay' });
  }
  screen.replaceChildren(media);
  document.querySelector('#download').href = choice.dataset.rom;
  document.querySelector('#game-title').textContent = title;
  document.querySelector('#game-id').textContent = id;
  document.querySelector('#prompt').textContent = prompt;
  document.querySelector('#copy-prompt').dataset.copy = prompt;
  for (const link of choices) link.setAttribute('aria-current', String(link === choice));
}
for (const link of choices)
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectGame(link);
    history.replaceState(null, '', link.href);
    if (document.querySelector('#display').getBoundingClientRect().top < 0)
      document.querySelector('.cabinet').scrollIntoView({ block: 'center' });
  });

for (const link of choices) {
  const game = link.dataset.id.split('/')[1];
  link.href = game === '3d' ? '#fox-hollow' : '#game-' + game;
}
function selected() {
  return document.querySelector('.game-shelf [aria-current=true]');
}
function chooseFromUrl() {
  const choice = Array.from(choices).find((el) => el.hash === location.hash);
  if (choice) selectGame(choice);
}
chooseFromUrl();
window.addEventListener('hashchange', chooseFromUrl);
document.querySelector('#share-game').addEventListener('click', async (e) => {
  const button = e.currentTarget,
    url = selected().href;
  try {
    await navigator.clipboard.writeText(url);
    button.textContent = 'Copied!';
    setTimeout(() => (button.textContent = 'Copy link'), 1600);
  } catch {
    window.prompt('Game link', url);
  }
});
if (document.querySelector('#player')) installPlayer(selected);
