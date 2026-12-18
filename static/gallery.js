const choices = document.querySelectorAll('.game-shelf a');
function selectGame(choice) {
  const {title, clip, id, prompt} = choice.dataset;
  const screen = document.querySelector('#display');
  const poster = choice.querySelector('img').src;
  screen.querySelector('video')?.pause();
  const media = document.createElement(clip ? 'video' : 'img');
  if (clip) {
    Object.assign(media, {poster, controls:true, playsInline:true, preload:'none', src:clip});
    media.setAttribute('aria-label', title+' gameplay');
  } else {
    Object.assign(media, {src:poster, alt:title+' gameplay'});
  }
  screen.replaceChildren(media);
  document.querySelector('#game-title').textContent = title;
  document.querySelector('#game-id').textContent = id;
  document.querySelector('#prompt').textContent = prompt;
  document.querySelector('#copy-prompt').dataset.copy = prompt;
  for (const link of choices) link.setAttribute('aria-current', String(link === choice));
}
for (const link of choices) link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  selectGame(link);
  if (link.dataset.id.endsWith('/3d') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const video = document.querySelector('#display video');
    if (video) video.play().catch(() => {}); // Controls remain available if playback is blocked.
  }
  if (document.querySelector('#display').getBoundingClientRect().top < 0)
    document.querySelector('.cabinet').scrollIntoView({block:'center'});
});

// Deep links select the matching controller replay and copyable agent prompt.
function showAdventure() {
  if (location.hash !== '#fox-hollow') return;
  const game = document.querySelector('.game-shelf a[data-id$="/3d"]');
  if (game) selectGame(game);
}
showAdventure();
window.addEventListener('hashchange', showAdventure);
