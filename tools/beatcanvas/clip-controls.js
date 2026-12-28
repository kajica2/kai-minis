import { bounds, fadeLimit, formatTime, fullClip, parseTime, trim } from './clip.js';

export function clipControls(onChange) {
  const get = id => document.getElementById(id);
  const selection = get('selection');
  const reset = get('reset-clip');
  const edges = ['start', 'end'];
  const sliders = [['fadeIn', get('fade-in')], ['fadeOut', get('fade-out')]];
  let clip;
  let drag;

  function render() {
    for (const part of [selection, get('trim-row'), get('trim-hint'), get('fades')]) part.hidden = !clip;
    if (!clip) return;
    selection.style.left = `${100 * clip.start / clip.duration}%`;
    selection.style.right = `${100 * (1 - clip.end / clip.duration)}%`;
    for (const edge of edges) {
      const handle = get('trim-' + edge);
      const [min, max] = bounds(clip, edge);
      const value = formatTime(clip[edge], 2);
      handle.setAttribute('aria-valuemin', min);
      handle.setAttribute('aria-valuemax', max);
      handle.setAttribute('aria-valuenow', clip[edge]);
      handle.setAttribute('aria-valuetext', value);
      get(edge + '-time').value = value;
    }
    const limit = fadeLimit(clip);
    for (const [key, slider] of sliders) {
      slider.disabled = !limit;
      slider.max = limit;
      slider.value = clip[key];
      const label = String(clip[key]).replace('.', ',') + ' s';
      slider.setAttribute('aria-valuetext', label);
      slider.style.setProperty('--fill', (limit ? 100 * clip[key] / limit : 0) + '%');
      get(slider.id + '-value').textContent = label;
    }
    reset.disabled = !clip.start && clip.end === clip.duration && !clip.fadeIn && !clip.fadeOut;
  }

  function change(next, rewind = true) {
    clip = next;
    render();
    onChange(clip, rewind);
  }

  for (const edge of edges) {
    const handle = get('trim-' + edge);
    const field = get(edge + '-time');
    handle.addEventListener('pointerdown', event => {
      if (!clip || drag || event.button !== 0) return;
      const width = get('wave-canvas').getBoundingClientRect().width;
      if (!width) return;
      handle.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, width, clip };
    });
    handle.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id) return;
      const delta = (event.clientX - drag.x) / drag.width * drag.clip.duration;
      const next = trim(drag.clip, edge, drag.clip[edge] + delta);
      if (next[edge] !== clip[edge]) change(next);
    });
    function release(event) {
      if (event.pointerId === drag?.id) drag = null;
    }
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
    handle.addEventListener('lostpointercapture', release);
    handle.addEventListener('keydown', event => {
      const [min, max] = bounds(clip, edge);
      const step = event.shiftKey ? 1 : .1;
      const value = clip[edge];
      const positions = {
        Home: min, End: max, ArrowLeft: value - step, ArrowDown: value - step,
        ArrowRight: value + step, ArrowUp: value + step,
      };
      if (!Object.hasOwn(positions, event.key)) return;
      event.preventDefault();
      change(trim(clip, edge, positions[event.key]));
    });
    field.addEventListener('focus', () => field.select());
    field.addEventListener('keydown', event => {
      if (event.key === 'Escape') field.value = formatTime(clip[edge], 2);
      if (event.key === 'Enter' || event.key === 'Escape') field.blur();
    });
    field.addEventListener('blur', () => {
      if (!clip || field.value === formatTime(clip[edge], 2)) return;
      const seconds = parseTime(field.value);
      if (Number.isFinite(seconds)) change(trim(clip, edge, seconds));
      else field.value = formatTime(clip[edge], 2);
    });
  }

  for (const [key, slider] of sliders) {
    slider.addEventListener('input', () => change({ ...clip, [key]: slider.valueAsNumber }, false));
  }
  reset.addEventListener('click', () => change(fullClip(clip.duration)));
  return {
    setClip(next) {
      drag = null;
      clip = next;
      render();
    },
  };
}
