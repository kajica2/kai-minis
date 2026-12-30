export function drawTitle(ctx, {width,height}, item, level) {
  const lines = item.words.split('\n');
  const size = item.size * (1 + level * item.pulse * .004);
  const lineHeight = size * 1.14;
  ctx.save();
  ctx.font = '800 ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = item.ink;
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = size * .09;
  ctx.shadowOffsetY = size * .035;
  let widest = 0;
  lines.forEach((line, i) => {
    widest = Math.max(widest, ctx.measureText(line).width);
    ctx.fillText(line, item.x * width, item.y * height + (i - (lines.length - 1)/2) * lineHeight);
  });
  ctx.restore();
  return {w:widest/width, h:lines.length*lineHeight/height};
}

export function titleEditor(change, texts = {}) {
  const get = id => document.getElementById(id);
  const read = (key, fallback) => {
    const value = texts[key];
    return typeof value === 'function' ? String(value()) : (value ?? fallback);
  };
  let lastDefaultWords = read('defaultWords', 'Tvoj tekst');
  const canvas = get('titles'), ctx = canvas.getContext('2d');
  const list = get('title-list'), tools = get('type-tools');
  const fields = {words:get('words'), ink:get('ink'), size:get('font-size'), pulse:get('pulse')};
  const items = [];
  let selected, serial = 0, lastLevel, dirty = true;

  function refresh() {
    dirty = true;
    change();
  }
  function ranges() {
    for (const el of [fields.size, fields.pulse]) {
      el.style.setProperty('--fill', (el.value-el.min)/(el.max-el.min)*100 + '%');
      el.nextElementSibling.value = el.value + (el === fields.pulse ? '%' : '');
    }
  }
  function label(item) {
    const name = item.id + ' · ' + (item.words.trim().replace(/\s+/g,' ').slice(0,40) || read('fallbackLabel', 'Tekst'));
    item.option.textContent = name;
    item.hit.setAttribute('aria-label', name + ' — ' + read('moveSuffix', 'pomeri strelicama'));
  }
  function select(item) {
    selected = item;
    tools.hidden = !item;
    if (!item) return;
    list.value = item.id;
    for (const it of items) it.hit.setAttribute('aria-pressed', String(it === item));
    for (const [key, field] of Object.entries(fields)) field.value = item[key];
    ranges();
  }
  list.onchange = () => select(items[list.selectedIndex]);
  for (const [key, field] of Object.entries(fields)) {
    field.oninput = () => {
      selected[key] = field.type === 'range' ? field.valueAsNumber : field.value;
      if (key === 'words') label(selected);
      ranges();
      refresh();
    };
  }
  function movable(item) {
    const hit = item.hit;
    let drag;
    function move(x,y) {
      item.x = Math.max(0, Math.min(1,x));
      item.y = Math.max(0, Math.min(1,y));
      refresh();
    }
    hit.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      select(item);
      hit.setPointerCapture(e.pointerId);
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:item.x, top:item.y};
    };
    hit.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const rect = canvas.getBoundingClientRect();
      move(drag.left+(e.clientX-drag.x)/rect.width, drag.top+(e.clientY-drag.y)/rect.height);
    };
    hit.onlostpointercapture = () => { drag = null; };
    hit.onclick = () => select(item);
    hit.ondblclick = () => { select(item); fields.words.select(); };
    hit.onkeydown = e => {
      const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if (!delta) return;
      e.preventDefault();
      select(item);
      const step = e.shiftKey ? .05 : .005;
      move(item.x+step*delta[0],item.y+step*delta[1]);
    };
  }
  get('add-title').onclick = () => {
    const hit = document.createElement('button');
    hit.type = 'button';
    const item = {id:++serial, words:lastDefaultWords, ink:'#ffffff', size:120, pulse:40,
      x:.5, y:[.5,.68,.32,.84,.16][items.length%5], hit, option:new Option('',String(serial))};
    items.push(item);
    list.add(item.option);
    get('handles').append(hit);
    movable(item);
    label(item);
    select(item);
    refresh();
    fields.words.focus();
    fields.words.select();
  };
  get('delete-title').onclick = () => {
    selected.hit.remove();
    selected.option.remove();
    items.splice(items.indexOf(selected),1);
    select(items.at(-1));
    refresh();
    if (!selected) get('add-title').focus();
  };
  function draw(context, size, level) {
    for (const item of items) {
      const {w,h} = drawTitle(context,size,item,level);
      if (context !== ctx) continue;
      item.hit.hidden = !item.words.trim();
      Object.assign(item.hit.style,{left:item.x*100+'%', top:item.y*100+'%', width:w*100+'%', height:h*100+'%'});
    }
  }
  function preview(size, level) {
    if (!dirty && canvas.width === size.width && canvas.height === size.height &&
        (level === lastLevel || !items.some(item => item.pulse))) return;
    dirty = false;
    lastLevel = level;
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    } else ctx.clearRect(0,0,size.width,size.height);
    draw(ctx,size,level);
  }
  function setTexts(next = {}) {
    const prevDefault = lastDefaultWords;
    texts = next;
    const nextDefault = read('defaultWords', prevDefault);
    lastDefaultWords = nextDefault;
    for (const item of items) {
      if (item.words === prevDefault) item.words = nextDefault;
      label(item);
    }
    if (selected) fields.words.value = selected.words;
    refresh();
  }
  return {preview, draw, visible:() => items.some(item => item.words.trim()), setTexts};
}
