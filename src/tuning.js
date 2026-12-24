// Builds the slider panel. Values are remembered in this browser.
(() => {
  const STORAGE_KEY = 'orbbound-tuning';
  const panel = document.getElementById('tuning');
  const controls = [];

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch {}

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch {}
  }

  for (const [key, label, fallback, min, max, step] of SETTINGS) {
    if (Number.isFinite(saved[key])) config[key] = saved[key];

    const row = document.createElement('label');
    const value = document.createElement('span');
    const slider = document.createElement('input');
    Object.assign(slider, { type: 'range', min, max, step, value: config[key] });
    value.textContent = config[key];
    slider.addEventListener('input', () => {
      config[key] = Number(slider.value);
      value.textContent = slider.value;
      save();
    });
    // Give the keyboard back to the game after dragging.
    slider.addEventListener('change', () => slider.blur());
    row.append(label, value, slider);
    panel.append(row);
    controls.push({ key, fallback, slider, value });
  }

  document.getElementById('reset').addEventListener('click', (e) => {
    for (const c of controls) {
      config[c.key] = c.fallback;
      c.slider.value = c.fallback;
      c.value.textContent = c.fallback;
    }
    save();
    e.target.blur();
  });
})();
