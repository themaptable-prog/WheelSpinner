'use strict';
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  share:
    'M9 12l7-5M9 13l7 4M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M6 18L18 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  clock: 'M3 11a9 9 0 1 1 2.6 7.2M3 5v6h6M12 7v5l3 2',
  folder: 'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  circle: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  expand: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  collapse: 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5',
  group: 'M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20v-2q0-4 7-4t7 4v2M16 4a4 4 0 0 1 0 7M18 14q5 1 5 5',
  check: 'M4 12l5 5L20 6',
  edit: 'M4 15L16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
  link: 'M10 13a5 5 0 0 0 7 .5l4-4A5 5 0 0 0 14 2.6L11.5 5M14 11a5 5 0 0 0-7-.5l-4 4a5 5 0 0 0 7 7l2.5-2.5',
  rotate: 'M20.5 9a9 9 0 0 0-15-3L3 9m0-6v6h6M3.5 15a9 9 0 0 0 15 3l2.5-3m0 6v-6h-6',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4M12 10v4l3 1M18 7l2-2',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  download: 'M12 3v12m5-5-5 5-5-5M4 16v5h16v-5',
  upload: 'M12 15V3m5 5-5-5-5 5M4 16v5h16v-5',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  skip: 'M5 5l10 7-10 7zM19 5v14',
  chevrons: 'M4 6l6 6-6 6M13 6l6 6-6 6',
  branch: 'M6 3v10q0 4 4 4h10m-4-4 4 4-4 4',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8h.01',
};
const icon = (name) =>
  `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
const button = (id, title, symbol, style = '') =>
  `<button id="${id}" class="${style}">${symbol ? icon(symbol) : ''}${title}</button>`;
const ib = (id, title, symbol) =>
  `<button id="${id}" class="icon" aria-label="${title}" title="${title}">${icon(symbol)}</button>`;
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const key = 'petejects.wheelspinner.1',
  historyKey = key + '.history';
const dialog = $('#dialog'),
  stage = $('#stage'),
  editor = $('#editor');
const rotations = new WeakMap();
let wheels,
  active,
  historyLog = [],
  grid = false,
  group = new Set(),
  running = false,
  selecting = false;
let selected = new Set(),
  focusMode = false,
  storageBlocked = false,
  noticeTimer;
const current = () => byId(wheels, active);
const backup = () => ({ version: 1, wheels, active });
function setStatus(saved) {
  $('#saved').innerHTML = saved
    ? icon('check') + 'Saved on this device'
    : 'Session only · Export to keep';
  $('#saved').classList.toggle('warn', !saved);
}
function save() {
  try {
    if (storageBlocked) throw Error();
    localStorage.setItem(key, JSON.stringify(backup()));
    setStatus(true);
  } catch {
    setStatus(false);
  }
}
function saveHistory() {
  try {
    localStorage.setItem(historyKey, JSON.stringify(historyLog));
  } catch {
    notify('History is only available for this session.');
  }
}
function notify(text) {
  const n = $('#notice');
  clearTimeout(noticeTimer);
  n.hidden = false;
  n.textContent = text;
  noticeTimer = setTimeout(() => (n.hidden = true), 3500);
}
function init() {
  $$('[data-icon]').forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
  try {
    const raw = localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : null;
    wheels = raw ? parseSet(data) : [];
    active = byId(wheels, data?.active)?.id || wheels[0]?.id;
  } catch {
    storageBlocked = true;
    wheels = [];
    notify('Saved wheels unavailable. Export new wheels to keep them.');
  }
  try {
    const log = JSON.parse(localStorage.getItem(historyKey) || '[]');
    if (Array.isArray(log))
      historyLog = log
        .filter(
          (r) =>
            r &&
            Number.isFinite(r.time) &&
            Array.isArray(r.paths) &&
            r.paths.every(
              (p) =>
                Array.isArray(p) &&
                p.every(
                  (s) =>
                    s &&
                    typeof s.name === 'string' &&
                    typeof s.text === 'string' &&
                    /^#[0-9a-f]{6}$/i.test(s.color),
                ),
            ),
        )
        .slice(0, 50);
  } catch {}
  window.addEventListener('resize', () => {
    if (innerWidth >= 1000) drawer(false);
  });
  $('#menu').onclick = () => drawer(true);
  $('#shade').onclick = $('#closeMenu').onclick = () => drawer(false);
  $('#new').onclick = () => configure();
  $('#history').onclick = openHistory;
  $('#files').onclick = manage;
  $('#share').onclick = shareSet;
  window.addEventListener('hashchange', receiveSet);
  dialog.addEventListener('close', receiveSet);
  $('#file').onchange = importSet;
  $('#group').onclick = chooseGroup;
  $('#connections').onclick = () => {
    drawer(false);
    connections();
  };
  $('#single').onclick = () => show(active, false);
  $('#grid').onclick = () => show(active, true);
  $('#focus').onclick = () => focus(!focusMode);
  document.addEventListener('keydown', (e) => {
    if (dialog.open) return;
    if (e.key === 'Escape') {
      drawer(false);
      focus(false);
    }
    if (
      e.code === 'Space' &&
      !e.repeat &&
      !running &&
      !grid &&
      current() &&
      !document.body.classList.contains('drawer') &&
      !e.target.closest('input,select,textarea,button,[contenteditable]')
    ) {
      e.preventDefault();
      start([current()]);
    }
  });
  save();
  render();
  receiveSet();
}
function drawer(open) {
  document.body.classList.toggle('drawer', open);
  $('#shade').hidden = !open;
}
function focus(on) {
  focusMode = on;
  document.body.classList.toggle('focus', on);
  $('#focus').innerHTML = icon(on ? 'collapse' : 'expand');
  $('#focus').title = on ? 'Exit focus mode' : 'Focus mode';
  $('#focus').setAttribute('aria-label', $('#focus').title);
}
function show(id, multi = false) {
  if (running) return;
  active = id;
  grid = multi;
  selecting = false;
  selected.clear();
  drawer(false);
  save();
  render();
  stage.scrollTop = 0;
  if (innerWidth < 1000) window.scrollTo(0, 0);
}
function render() {
  $('#single').setAttribute('aria-pressed', !grid);
  $('#grid').setAttribute('aria-pressed', grid);
  for (const id of ['single', 'grid', 'group', 'focus']) $('#' + id).disabled = !wheels.length;
  document.body.classList.toggle('empty', !wheels.length);
  $('#share').disabled = !wheels.length;
  if (!wheels.length) focus(false);
  renderList();
  renderStage();
  renderEditor();
}
function renderList() {
  $('#number').textContent = wheels.length;
  $('#list').innerHTML = wheels
    .map(
      (w) => `
        <button data-wheel="${w.id}" class="entry ${active === w.id ? 'active' : ''}" title="${esc(w.name)}">
        ${mini(w)}<span><b>${esc(w.name)}</b><small>${w.rule === 'allow' ? plural(w.items.length, 'segment') : remaining(w) + ' of ' + w.items.length + ' left'}</small></span>
        ${countLinks(w) ? `<em title="${countLinks(w)} linked">${icon('link')}${countLinks(w)}</em>` : ''}</button>`,
    )
    .join('');
  $$('.entry').forEach((b) => (b.onclick = () => show(b.dataset.wheel)));
  $('#group').innerHTML = icon('group') + 'Group spin' + (group.size > 1 ? ' (' + group.size + ')' : '');
  $('#group').disabled = wheels.length < 2;
  $('#connections').disabled = !wheels.length;
}
function heading(w) {
  return `<div class="wheelTitle"><h2>${esc(w.name)}</h2><button class="icon settings" title="Wheel settings" aria-label="Edit wheel settings">${icon('edit')}</button></div>`;
}
function renderStage() {
  stage.className = grid ? 'cards' : 'solo';
  if (!current()) {
    stage.innerHTML = `<div class="blank">
      <img src="apple-touch-icon.png" alt="">
      <h2>Create your first wheel</h2>
      <p>Add your choices, then link any segment to another wheel.</p>
      <div class="welcomeActions">${button('create', 'New wheel', 'plus', 'primary')}${button('openImport', 'Import JSON', 'upload')}</div>
      <small>Try the demo under <b>Manage → Load demo</b>.</small></div>`;
    $('#create').onclick = () => configure();
    $('#openImport').onclick = () => {
      manage();
      $('#file').click();
    };
    return;
  }
  const visible = grid ? wheels : [current()];
  stage.innerHTML = visible
    .map(
      (w) => `
        <section class="unit" data-id="${w.id}">
        ${heading(w)}
        ${face(w)}
        <div class="actions">
        ${grid ? `<button class="editSegments" title="Edit segments">${icon('list')}Edit</button>` : ''}
        <button class="primary spin">${icon('rotate')}${grid ? 'Spin' : 'Spin wheel'}</button>
        </div>
        </section>`,
    )
    .join('');
  $$('.unit').forEach((unit, i) => {
    const w = visible[i];
    draw($('canvas', unit), w, rotations.get(w));
    $('canvas', unit).style.transform = 'rotate(' + (rotations.get(w) || 0) + 'deg)';
    $('.settings', unit).onclick = () => configure(w);
    const spin = $('.spin', unit),
      wheel = $('.wheel', unit);
    if (!remaining(w)) {
      spin.innerHTML = icon('rotate') + 'Restore wheel';
      wheel.setAttribute('aria-label', 'Restore wheel');
      wheel.onclick = spin.onclick = () => restore([w]);
    } else wheel.onclick = spin.onclick = () => start([w]);
    if (grid) $('.editSegments', unit).onclick = () => show(w.id);
  });
}
function restore(list) {
  for (const w of list) {
    resetWheel(w);
    rotations.delete(w);
  }
  save();
  render();
  notify(list.length === 1 ? 'Restored ' + list[0].name : 'All wheels restored');
}
function ruleOptions(value) {
  return Object.entries(rules)
    .map(([k, v]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${v}</option>`)
    .join('');
}
function options(w, blocked, chosen, create = true) {
  return (
    `<option value="">None</option>` +
    (create ? '<option value="new">＋ New subwheel…</option>' : '') +
    wheels
      .filter((x) => x !== w)
      .map(
        (x) =>
          `<option value="${x.id}" ${x.id === chosen ? 'selected' : ''} ${blocked.has(x.id) ? 'disabled' : ''}>${esc(x.name)}${blocked.has(x.id) ? ' (loop)' : ''}</option>`,
      )
      .join('')
  );
}
function renderEditor() {
  const w = current();
  if (!w) {
    editor.innerHTML = '';
    return;
  }
  const blocked = ancestors(wheels, w.id);
  editor.innerHTML = `
        <div class="sectionHead"><h2>Segments <small>${w.items.length}</small></h2>
        ${button('bulk', 'Edit list', 'list', 'quiet')}</div>
        <div class="columns"><span>Label</span><span>Subwheel ${ib('help', 'How subwheels work', 'info')}</span></div>
        <div id="rows">${w.items
          .map(
            (s, i) => `
            <div class="row ${s.used ? 'used' : ''}" data-index="${i}">
                ${selecting ? `<input type="checkbox" aria-label="Select segment ${i + 1}" ${selected.has(i) ? 'checked' : ''}>` : `<span class="dot" style="background:${colour(w, i)}"></span>`}
                <input class="label" aria-label="Segment ${i + 1}" title="${esc(s.text)}${s.used ? (w.rule === 'remove' ? ' (removed until restored)' : ' (already won)') : ''}" value="${esc(s.text)}">
                <label class="pick ${s.next ? 'linked' : ''}"><select aria-label="Subwheel for segment ${i + 1}" title="${esc(byId(wheels, s.next)?.name || 'Stop here')}">${options(w, blocked, s.next)}</select>${icon('down')}</label>
                <button class="icon remove" aria-label="Remove segment ${i + 1}" title="Remove segment" ${w.items.length === 1 ? 'disabled' : ''}>${icon('x')}</button>
            </div>`,
          )
          .join('')}</div>
        <div class="editTools">${
          selecting
            ? `
            <div class="between"><label><input id="all" type="checkbox"> All</label><span id="selCount"></span>${button('cancelSel', 'Cancel', '', 'quiet')}</div>
            <div class="assign"><select id="target" aria-label="Assign subwheel">${options(w, blocked, null)}</select>${button('apply', 'Apply', '', 'primary')}</div>`
            : `
            ${button('add', 'Segment', 'plus')}${button('select', 'Link multiple', 'link')}`
        }
        </div>
        <div class="playRules">
           <div class="between"><label for="repeat">After a win</label><small>${remaining(w)} / ${w.items.length} left</small></div>
           <div class="assign">
             <select id="repeat" aria-label="After a win">${ruleOptions(w.rule)}</select>
             <button id="restore" title="Restore all results on this wheel" ${remaining(w) === w.items.length ? 'disabled' : ''}>${icon('rotate')}Restore</button>
           </div>
           <small>${ruleHelp[w.rule]}</small>
        </div>
        <div class="appearance">
            <button id="palette"><i class="swatch">${swatch(w.palette)}</i>${paletteNames[w.palette]}${icon('down')}</button>
            <button id="duration">${icon('timer')}${w.duration}s${icon('down')}</button>
        </div>`;
  $('#help').onclick = () =>
    modal(
      'How subwheels work',
      `<p>Each segment can spin one more wheel automatically. Choose an existing wheel or create a new one in its dropdown. Choose <b>None</b> to stop there.</p><p>Use <b>Link multiple</b> to give several segments the same subwheel. Each subwheel can have its own links. Wheels that would cause a loop are disabled.</p><p>Choose any wheel in My wheels to edit or spin it directly. Use Group spin to run independent paths together.</p>`,
    );
  $('#bulk').onclick = () => bulk(w);
  $('#repeat').onchange = (e) => {
    changeRule(w, e.target.value);
    rotations.delete(w);
    save();
    render();
  };
  $('#restore').onclick = () => restore([w]);
  $('#palette').onclick = () => configure(w, null, 'paletteSelect');
  $('#duration').onclick = () => configure(w, null, 'seconds');
  $('#rows').onchange = (e) => {
    const row = e.target.closest('.row'),
      i = Number(row.dataset.index),
      item = w.items[i],
      input = e.target;
    if (input.matches('[type=checkbox]')) {
      if (input.checked) selected.add(i);
      else selected.delete(i);
      selectionInfo();
      return;
    }
    if (input.matches('.label')) {
      input.value = input.value.trim() || item.text;
      item.text = input.title = input.value;
      save();
      refreshDrawing(w);
      return;
    }
    if (input.value === 'new') {
      input.value = item.next || '';
      configure(null, [i]);
      return;
    }
    item.next = input.value || null;
    input.title = byId(wheels, item.next)?.name || 'Stop here';
    input.parentElement.classList.toggle('linked', !!item.next);
    save();
    renderList();
    refreshDrawing(w);
  };
  $('#rows').onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.matches('.label')) e.target.blur();
  };
  $('#rows').onclick = (e) => {
    const b = e.target.closest('.remove');
    if (!b) return;
    const i = Number(b.closest('.row').dataset.index);
    w.items.splice(i, 1);
    selected.clear();
    commitRows();
  };
  if (selecting) {
    $('#cancelSel').onclick = endSelection;
    $('#all').onchange = (e) => {
      selected = e.target.checked ? new Set(w.items.keys()) : new Set();
      $$('.row [type=checkbox]').forEach((b) => (b.checked = e.target.checked));
      selectionInfo();
    };
    $('#apply').onclick = () => {
      const target = $('#target').value;
      if (target === 'new') {
        configure(null, [...selected]);
        return;
      }
      for (const i of selected) w.items[i].next = target || null;
      selecting = false;
      selected.clear();
      commitRows();
    };
    selectionInfo();
  } else {
    $('#add').disabled = w.items.length >= 1000;
    $('#add').onclick = () => {
      w.items.push(segment('Option ' + (w.items.length + 1)));
      commitRows();
      const input = $('.row:last-child .label');
      input.focus();
      input.select();
    };
    $('#select').onclick = () => {
      selecting = true;
      editKeepScroll();
    };
  }
}
function editKeepScroll() {
  const scroll = $('#rows')?.scrollTop || 0;
  renderEditor();
  if ($('#rows')) $('#rows').scrollTop = scroll;
}
function commitRows() {
  rotations.delete(current());
  save();
  renderList();
  renderStage();
  editKeepScroll();
}
function refreshDrawing(w) {
  draw($(`.unit[data-id="${w.id}"] canvas`), w, rotations.get(w));
}
function endSelection() {
  selecting = false;
  selected.clear();
  editKeepScroll();
}
function selectionInfo() {
  $('#selCount').textContent = selected.size + ' selected';
  $('#apply').disabled = !selected.size;
  $('#all').checked = selected.size === current().items.length;
  $('#all').indeterminate = !!selected.size && !$('#all').checked;
}
function swatch(name) {
  return PALETTES[name]
    .slice(0, 5)
    .map((c) => `<i style="background:${c}"></i>`)
    .join('');
}

function modal(title, body, footer = '') {
  dialog.innerHTML = `<div class="sectionHead"><h2 id="dialogTitle">${title}</h2>${ib('close', 'Close', 'x')}</div>
        <div class="content">${body}<div role="alert" id="error"></div></div>
        ${footer ? `<footer>${footer}</footer>` : ''}`;
  $('#close').onclick = () => dialog.close();
  if ($('#cancel')) $('#cancel').onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}
const cancel = () => button('cancel', 'Cancel', '', 'quiet');
const confirmButton = (title) => button('confirm', title, '', 'primary');
const labels = () =>
  $('#lines')
    .value.split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean);
function linesField(items) {
  return `<label>Segments <span class="muted">One per line · Up to 1,000</span>
    <textarea id="lines" rows="6" placeholder="Option 1&#10;Option 2">${esc(items.join('\n'))}</textarea></label>`;
}
function validLines() {
  if (!labels().length || labels().length > 1000) {
    $('#error').textContent = 'Add between 1 and 1,000 non-empty segments.';
    return false;
  }
  return true;
}
function uniqueName(base) {
  let name = base,
    i = 2;
  while (wheels.some((w) => w.name === name)) name = base + ' ' + i++;
  return name;
}
function configure(w = null, indices = null, field = 'name') {
  if (running) return;
  const parent = current();
  const palette = w?.palette || 'festival',
    seconds = w?.duration || 4;
  const fallback = uniqueName(indices ? 'Subwheel' : 'Wheel ' + (wheels.length + 1));
  modal(
    w ? 'Wheel settings' : indices ? 'New subwheel' : 'New wheel',
    `
        ${indices ? `<p>Link to ${plural(indices.length, 'segment')} on <b>${esc(parent.name)}</b>.</p>` : ''}
        <label>Wheel name<input id="name" value="${esc(w?.name || '')}" placeholder="${esc(fallback)}"></label>
        ${w ? '' : linesField(['Option 1', 'Option 2', 'Option 3', 'Option 4'])}
        <div class="fields"><label>Palette<select id="paletteSelect">${Object.entries(paletteNames)
          .map(([k, v]) => `<option value="${k}" ${k === palette ? 'selected' : ''}>${v}</option>`)
          .join('')}</select>
        <span id="preview" class="swatch">${swatch(palette)}</span></label>
        <label>Spin time <b id="time">${seconds}s</b><input type="range" id="seconds" min="1" max="10" step=".5" value="${seconds}"></label></div>
        <label>After a win<select id="rule">${ruleOptions(w?.rule || 'allow')}</select>
        <small id="ruleNote"></small></label>
        ${w ? `<div class="between">${button('duplicate', 'Duplicate', 'copy', 'quiet')}${button('delete', 'Delete wheel', 'trash', 'danger quiet')}</div>` : ''}`,
    cancel() + confirmButton(w ? 'Save' : indices ? 'Create & link' : 'Create wheel'),
  );
  const rule = $('#rule');
  rule.onchange = () => ($('#ruleNote').textContent = ruleHelp[rule.value]);
  rule.onchange();
  $('#paletteSelect').onchange = (e) => ($('#preview').innerHTML = swatch(e.target.value));
  $('#seconds').oninput = (e) => ($('#time').textContent = e.target.value + 's');
  $('#confirm').onclick = () => {
    const name = $('#name').value.trim() || w?.name || fallback;
    if (wheels.some((x) => x !== w && x.name === name)) {
      $('#error').textContent = 'Choose a different wheel name.';
      return;
    }
    const palette = $('#paletteSelect').value,
      duration = Number($('#seconds').value);
    if (w) {
      Object.assign(w, { name, palette, duration });
      if (w.rule !== rule.value) rotations.delete(w);
      changeRule(w, rule.value);
    } else {
      if (!validLines()) return;
      const created = makeWheel(name, labels(), palette, duration);
      changeRule(created, rule.value);
      wheels.push(created);
      if (indices) {
        for (const i of indices) parent.items[i].next = created.id;
        selected.clear();
        selecting = false;
        dialog.close();
        commitRows();
        notify('Created and linked ' + name);
        return;
      }
      active = created.id;
      grid = false;
      selected.clear();
      selecting = false;
    }
    dialog.close();
    save();
    render();
  };
  if (w) {
    $('#delete').onclick = () => {
      const n = wheels.flatMap((x) => x.items).filter((s) => s.next === w.id).length;
      ask(
        'Delete wheel?',
        `Delete <b>${esc(w.name)}</b>? ${n ? plural(n, 'segment') + ' will be unlinked. ' : ''}Other wheels will be kept.`,
        () => {
          wheels = unlinkWheel(wheels, w.id);
          group.delete(w.id);
          show(active === w.id ? wheels[0]?.id : active, grid);
        },
        'Delete',
      );
    };
    $('#duplicate').onclick = () => {
      const copy = structuredClone(w);
      copy.name = uniqueName(w.name + ' copy');
      copy.id = uid();
      resetWheel(copy);
      wheels.push(copy);
      dialog.close();
      show(copy.id);
    };
  }
  $('#' + field).focus();
}
function ask(title, body, action, label) {
  modal(title, `<p>${body}</p>`, cancel() + button('confirm', label, '', 'danger'));
  $('#confirm').onclick = () => {
    dialog.close();
    action();
  };
}
function bulk(w) {
  modal(
    'Edit segment list',
    linesField(w.items.map((s) => s.text)) +
      `
        <p>Links and played status follow unchanged labels in order. To keep a link when renaming a label, edit its row directly.</p><div id="report"></div>`,
    cancel() + confirmButton('Apply list'),
  );
  function update() {
    const items = reconcile(w.items, labels());
    const lost = countLinks(w) - countLinks({ items });
    $('#report').textContent =
      plural(items.length, 'segment') + (lost ? ' · ' + plural(lost, 'link') + ' will be removed' : '');
    $('#report').classList.toggle('warn', lost > 0);
    return items;
  }
  $('#lines').oninput = update;
  update();
  $('#confirm').onclick = () => {
    if (!validLines()) return;
    w.items = update();
    selected.clear();
    selecting = false;
    dialog.close();
    commitRows();
  };
}
function manage() {
  modal(
    'Manage wheels',
    `
        <p>Export all wheels and their links to a JSON file. Spin history stays on this device.</p>
        <div class="toolList">${button('shareMenu', 'Share wheel set', 'share')}${button('export', 'Export wheels', 'download')}${button('import', 'Import wheels', 'upload')}
        ${button('restoreAll', 'Restore all wheels', 'rotate')}${button('example', 'Load demo', 'circle')}${button('clear', 'Clear wheels', 'trash', 'danger')}</div>`,
  );
  $('#export').onclick = exportSet;
  $('#shareMenu').disabled = !wheels.length;
  $('#shareMenu').onclick = shareSet;
  $('#restoreAll').disabled = !wheels.some((w) => w.items.some((s) => s.used));
  $('#restoreAll').onclick = () =>
    ask(
      'Restore all wheels?',
      'All winners will be available again. Your wheel settings and spin history will stay the same.',
      () => restore(wheels),
      'Restore all',
    );
  $('#import').onclick = () => $('#file').click();
  $('#example').onclick = () => replaceSet(examples());
  $('#clear').onclick = () => replaceSet([]);
}
function exportSet() {
  const a = document.createElement('a');
  a.download = 'WheelSpinner.json';
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(backup(), null, 2)], { type: 'application/json' }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function replaceSet(next, id) {
  const apply = () => {
    wheels = next;
    group.clear();
    storageBlocked = false;
    show(byId(next, id)?.id || next[0]?.id);
  };
  if (!wheels.length) {
    dialog.close();
    apply();
    return;
  }
  ask(
    next.length ? 'Replace wheels?' : 'Clear all wheels?',
    `This will ${next.length ? 'replace' : 'remove'} all ${wheels.length} current wheels and their links. Export them first if you want a backup.`,
    apply,
    next.length ? 'Replace' : 'Clear all',
  );
}
async function importSet(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    const data = JSON.parse(await file.text());
    const next = parseSet(data);
    if (dialog.open && $('#import')) replaceSet(next, data.active);
  } catch (err) {
    if ($('#import'))
      $('#error').textContent = err instanceof SyntaxError ? 'Invalid JSON file.' : err.message;
  }
}
function connections() {
  const jump = (w) =>
    `<button class="quiet jump" data-jump="${w.id}">${mini(w)}<b>${esc(w.name)}</b></button>`;
  const links = wheels
    .map((w) => {
      const targets = new Map();
      for (const s of w.items)
        if (s.next) {
          if (!targets.has(s.next)) targets.set(s.next, []);
          targets.get(s.next).push(s.text);
        }
      if (!targets.size) return '';
      const rows = Array.from(
        targets,
        ([id, labels]) => `<div class="edge">
            <span>${esc(labels.join(' · '))}</span>${icon('arrow')}${jump(byId(wheels, id))}
            </div>`,
      ).join('');
      return `<section class="parent">${jump(w)}${rows}</section>`;
    })
    .join('');
  modal(
    'Wheel links',
    links
      ? '<p>Choose a wheel to edit its segments. Unlinked segments end the spin.</p>' + links
      : '<p>No links yet. Choose a subwheel beside a segment, or use Link multiple to assign several at once.</p>',
  );
  $$('.jump').forEach(
    (b) =>
      (b.onclick = () => {
        dialog.close();
        show(b.dataset.jump);
      }),
  );
}
function chooseGroup() {
  modal(
    'Group spin',
    `<p>Choose starting wheels to spin together. Shared subwheels use the same remaining results across all paths.</p>
        ${wheels.map((w) => `<label class="choice"><input type="checkbox" value="${w.id}" ${(group.size ? group.has(w.id) : w === current()) ? 'checked' : ''}>${mini(w)}${esc(w.name)}</label>`).join('')}`,
    cancel() + confirmButton('Spin group'),
  );
  const picks = () => $$('.choice input:checked').map((c) => c.value);
  const sync = () => ($('#confirm').disabled = picks().length < 2);
  $$('.choice input').forEach((input) => (input.onchange = sync));
  sync();
  $('#confirm').onclick = () => {
    group = new Set(picks());
    drawer(false);
    dialog.close();
    start(wheels.filter((w) => group.has(w.id)));
  };
}
function pathHtml(steps) {
  return `<ol>${steps.map((s) => `<li><i class="dot" style="background:${s.color}"></i><span>${esc(s.name)}</span><b>${esc(s.text)}</b></li>`).join('')}</ol>`;
}
function openHistory() {
  modal(
    'Spin history',
    historyLog.length
      ? historyLog
          .map(
            (r) => `
        <article><time>${new Date(r.time).toLocaleString()}</time>${r.paths.map(pathHtml).join('')}</article>`,
          )
          .join('')
      : '<p>Completed spins will appear here, including every subwheel result.</p>',
    historyLog.length ? button('clearLog', 'Clear history', 'trash', 'danger quiet') : '',
  );
  if ($('#clearLog'))
    $('#clearLog').onclick = () =>
      ask(
        'Clear spin history?',
        'All previous results will be removed.',
        () => {
          historyLog = [];
          saveHistory();
        },
        'Clear history',
      );
}

function spinAnimation(canvas, w, controller, slots, choice) {
  const index = slots.indexOf(choice);
  const turns = 4 + Math.floor(Math.random() * 3);
  const initial = rotations.get(w) || 0;
  const target = (-360 * index) / slots.length;
  const degrees = 360 * turns + target;
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(t) {
      const progress = controller.skip
        ? 1
        : Math.max(0, Math.min((t - start) / (prefersStill.matches ? 220 : w.duration * 1000), 1));
      const angle =
        prefersStill.matches || progress === 1
          ? degrees
          : initial + (degrees - initial) * (1 - (1 - progress) ** 3);
      canvas.style.transform = `rotate(${angle}deg)`;
      if (progress < 1) requestAnimationFrame(frame);
      else {
        rotations.set(w, target);
        controller.skip = false;
        resolve(index);
      }
    }
    requestAnimationFrame(frame);
  });
}
async function runUnit(unit, root) {
  const controller = { skip: false };
  return journey(
    wheels,
    root,
    async (w, steps) => {
      unit.innerHTML = `
        <div class="wheelTitle"><h2>${esc(w.name)}</h2></div>
        ${face(w)}
        <div class="actions"><button class="skip">${icon('skip')}Skip animation</button></div>
        <div class="trail" aria-live="polite"></div>`;
      const canvas = $('canvas', unit),
        trail = $('.trail', unit);
      const wheel = $('.wheel', unit),
        skip = $('.skip', unit);
      wheel.disabled = skip.disabled = true;
      wheel.setAttribute('aria-label', 'Skip animation');
      wheel.onclick = skip.onclick = () => (controller.skip = true);
      const displayTrail = () => {
        trail.textContent = steps.map((s) => s.text).join(' → ');
        trail.scrollLeft = trail.scrollWidth;
      };
      displayTrail();
      draw(canvas, w, rotations.get(w));
      return takeTurn(
        w,
        async () => {
          if (!remaining(w)) {
            draw(canvas, w);
            $('.actions', unit).innerHTML = '<strong>No results left</strong>';
            trail.textContent = 'Restore this wheel to play again.';
            return null;
          }
          displayTrail();
          const index = await drawResult(
            w,
            async (slots, i) => {
              wheel.disabled = skip.disabled = false;
              draw(canvas, w, rotations.get(w), slots);
              await spinAnimation(canvas, w, controller, slots, i);
              wheel.disabled = skip.disabled = true;
              draw(canvas, w, rotations.get(w), slots);
            },
            async (item) => {
              trail.textContent = item.text + ' already won · Spinning again';
              await new Promise((done) => setTimeout(done, 650));
            },
          );
          if (w.rule !== 'allow') {
            save();
            if (w.rule === 'remove') rotations.delete(w);
          }
          return index;
        },
        () => {
          trail.textContent = 'Waiting for the other spin…';
        },
      );
    },
    async (w, steps, next) => {
      $('.actions', unit).innerHTML = `<strong>${esc(steps.at(-1).text)}</strong>`;
      $('.trail', unit).textContent = next ? 'Next → ' + next.name : 'Complete';
      if (next) await new Promise((done) => setTimeout(done, 850));
    },
  );
}
async function start(roots) {
  if (running || !roots.length || dialog.open) return;
  if (roots.every((w) => !remaining(w))) {
    modal(
      'No results left',
      '<p>Restore the starting wheels to make all of their segments available again.</p>',
      cancel() + confirmButton('Restore'),
    );
    $('#confirm').onclick = () => {
      dialog.close();
      restore(roots);
    };
    return;
  }
  running = true;
  drawer(false);
  for (const element of $$('header,#library,#editor,.switch')) element.inert = true;
  document.body.classList.add('running');
  stage.className = roots.length > 1 ? 'cards' : 'solo';
  stage.innerHTML = roots.map(() => '<section class="unit"></section>').join('');
  stage.scrollTop = 0;
  if (innerWidth < 1000) window.scrollTo(0, 0);
  try {
    const paths = await Promise.all($$('.unit').map((unit, i) => runUnit(unit, roots[i])));
    const empty = wheels.filter(
      (w) => !remaining(w) && paths.some((path) => path.some((step) => step.name === w.name)),
    );
    historyLog.unshift({ time: Date.now(), paths });
    historyLog = historyLog.slice(0, 50);
    saveHistory();
    await new Promise((done) => setTimeout(done, 450));
    modal(
      paths.length > 1 ? 'Group results' : 'Spin result',
      `<div id="results">${paths.map(pathHtml).join('')}</div>
        ${empty.map((w) => `<div class="out"><span>${esc(w.name)} · No results left</span><button data-reset="${w.id}">Restore</button></div>`).join('')}`,
      button('done', 'Done', '', 'quiet') + button('again', 'Spin again', 'rotate', 'primary'),
    );
    const syncAgain = () => ($('#again').disabled = roots.every((w) => !remaining(w)));
    syncAgain();
    $$('[data-reset]', dialog).forEach(
      (b) =>
        (b.onclick = () => {
          restore([byId(wheels, b.dataset.reset)]);
          b.disabled = true;
          b.textContent = 'Restored';
          $('span', b.parentElement).textContent = byId(wheels, b.dataset.reset).name;
          syncAgain();
        }),
    );
    $('#again').onclick = () => {
      dialog.close();
      start(roots);
    };
    $('#done').onclick = () => dialog.close();
    if (paths.some((path) => path.some((step) => !step.stopped))) celebrate();
  } catch (error) {
    notify(error.message);
  } finally {
    running = false;
    for (const element of $$('header,#library,#editor,.switch')) element.inert = false;
    document.body.classList.remove('running');
    render();
  }
}
init();
document.fonts.ready.then(() => {
  if (!running) for (const unit of $$('.unit')) refreshDrawing(byId(wheels, unit.dataset.id));
});
