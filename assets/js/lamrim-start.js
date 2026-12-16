// Keep the cover and full written path usable without downloading or running WebGL.
const button = document.getElementById('lr-begin');
try {
  const saved = JSON.parse(localStorage.getItem('lamrim3d-v1'));
  if (saved?.visited?.length) button.textContent = 'Continue the walk';
} catch { /* storage is optional */ }

const names = ['dawn','mural','brocade','elm','carving','saffron','runner','garden','damask','lotus','onyx','meadow','valley'];
function imageURL(name) {
  const compact = matchMedia('(max-width: 820px), (pointer: coarse) and (max-height: 600px)').matches
    || navigator.connection?.saveData;
  return 'assets/img/lamrim/' + (compact ? 'small/' : '') + name + '.avif';
}

function downloadArt() {
  let done = 0;
  return Promise.all(names.map(async name => {
    const image = new Image();
    image.src = imageURL(name);
    try {
      await image.decode();
      return image;
    } catch {
      // The scene has procedural fallbacks for missing textures.
      return null;
    } finally {
      button.style.setProperty('--loaded', (++done / names.length * 100) + '%');
      if (done === names.length) button.textContent = 'Preparing the walk…';
    }
  }));
}

button.addEventListener('click', async () => {
  button.style.minWidth = button.offsetWidth + 'px';
  button.disabled = true;
  button.textContent = 'Loading the walk…';
  try {
    // Fetch engine and textures concurrently, only after an explicit start.
    const engine = import('./lamrim3d.js?v=2');
    window.LAMRIM.images = downloadArt();
    const { begin } = await engine;
    begin();
  } catch (error) {
    console.error('Unable to start Lam Rim', error);
    if (!document.getElementById('lr-nogl').hidden) return;
    button.textContent = 'Reload to retry';
    button.disabled = false;
    button.addEventListener('click', () => location.reload(), { once:true });
  }
}, { once:true });
