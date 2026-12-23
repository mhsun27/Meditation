// Reading the path doesn't require any 3D downloads.
const button = document.getElementById('lr-begin');
const meter = document.getElementById('lr-loading');
const bar = document.getElementById('lr-progress');
const label = document.getElementById('lr-phase');
const percent = document.getElementById('lr-percent');
let nearHall = false;
try {
  const saved = JSON.parse(localStorage.getItem('lamrim3d-v1'));
  if (saved?.visited?.length) {
    button.textContent = 'Continue the walk';
    nearHall = saved.visited.some(id => ['fire','robe','windows'].includes(id)) && !saved.visited.includes('mirrors');
  }
} catch { /* storage is optional */ }

const names = ['dawn','mural','brocade','elm','carving','saffron','runner','garden','damask','lotus','onyx','meadow','vestments'];
function imageURL(name) {
  const compact = matchMedia('(max-width: 820px), (pointer: coarse) and (max-height: 600px)').matches
    || navigator.connection?.saveData;
  return 'assets/img/lamrim/' + (compact ? 'small/' : '') + name + '.avif';
}

async function loadImage(name) {
  const image = new Image();
  image.src = imageURL(name);
  try {
    await image.decode();
    return image;
  } catch {
    return null; // Let the room use its fallback if an image is unavailable.
  }
}

// Image decoding and 3D setup overlap. Weight completed work independently
// so a fast download never fills the bar while the renderer is still busy.
let decoded = 0, setup = 2;
function updateMeter(phase) {
  const value = setup + Math.round(26 * decoded / names.length);
  if (phase && label.textContent !== phase) label.textContent = phase;
  bar.setAttribute('aria-valuenow', value);
  percent.textContent = value + '%';
  bar.style.setProperty('--fraction', value / 100);
}

async function prepare(points, phase) {
  setup = points;
  updateMeter(phase);
  // Give the browser a paint before each expensive synchronous WebGL step.
  if (!document.hidden) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function hallway() {
  // The first two windows look onto 3D scenes, so only the last two need pictures.
  return Promise.all([null,null,'town','blossoms'].map(name => name && loadImage(name)));
}

button.addEventListener('click', async () => {
  button.disabled = true;
  button.hidden = true;
  meter.hidden = false;
  const data = window.LAMRIM;
  data.prepare = prepare;
  updateMeter('Loading scenery');
  try {
    // Start the largest dependency in parallel with the scene module.
    const engine = Promise.all([import('./lamrim3d.js?v=7'), import('three')]);
    data.images = Promise.all(names.map(async name => {
      const image = await loadImage(name);
      decoded++;
      updateMeter();
      return image;
    }));
    // The forest comes first on a new walk. A saved walk may start at a window.
    const resumedViews = nearHall ? hallway() : null;
    const [{ begin, setHallViews }] = await engine;
    if (resumedViews) {
      await prepare(69, 'Opening the windows');
      setHallViews(await resumedViews);
    }
    await begin();
    if (!resumedViews) setHallViews(await hallway());
  } catch (error) {
    console.error('Unable to start Lam Rim', error);
    meter.hidden = true;
    if (!document.getElementById('lr-nogl').hidden) return;
    button.textContent = 'Reload to retry';
    button.hidden = false;
    button.disabled = false;
    button.addEventListener('click', () => location.reload(), { once:true });
  }
}, { once:true });
