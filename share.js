// A set lives in the URL fragment. Neither the server nor a link service is needed.
const sharePrefix = '#wheels=';
const maxLinkChars = 128000;
const maxLinkBytes = 2 * 1024 * 1024;
const linkOverflow =
  'This set is too large for a reliable link. Use Export wheels to send the JSON file.';

async function packSet(data, includeUsed = true) {
  // Replace random wheel IDs with stable short IDs to keep links small.
  const ids = new Map(data.wheels.map((w, i) => [w.id, 'w' + i]));
  const snapshot = {
    version: 1,
    active: ids.get(data.active),
    wheels: data.wheels.map((w) => ({
      ...w,
      id: ids.get(w.id),
      items: w.items.map((s) => ({
        text: s.text,
        next: ids.get(s.next) ?? null,
        ...(includeUsed && s.used ? { used: true } : {}),
      })),
    })),
  };
  let bytes = new TextEncoder().encode(JSON.stringify(snapshot));
  if (bytes.length > maxLinkBytes) throw Error(linkOverflow);
  const zip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  if (zip) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  if (bytes.length > maxLinkChars * 0.75) throw Error(linkOverflow);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return (
    sharePrefix +
    (zip ? '1g.' : '1j.') +
    btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  );
}

async function unpackSet(hash) {
  const invalid = 'This wheel link is invalid or incomplete. Ask for the full link or a JSON export.';
  if (hash.length > maxLinkChars + 20) throw Error(linkOverflow);
  const match = /^#wheels=1([gj])\.([A-Za-z0-9_-]+)$/.exec(hash);
  if (!match) throw Error(invalid);
  if (match[1] === 'g' && typeof DecompressionStream !== 'function')
    throw Error('Open this link in a browser with gzip support or request a JSON export.');
  let data;
  try {
    const binary = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'));
    let bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    if (match[1] === 'g') {
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const chunks = [];
      let length = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > maxLinkBytes) {
          await reader.cancel();
          throw Error(invalid);
        }
        chunks.push(value);
      }
      bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    }
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw Error(invalid);
  }
  const list = parseSet(data);
  if (!list.length) throw Error(invalid);
  return { wheels: list, active: byId(list, data.active)?.id || list[0].id };
}

function shareSet() {
  if (!wheels.length) return;
  const used = wheels.some((w) => w.items.some((s) => s.used));
  modal(
    'Share wheel set',
    `
    <p>Share ${plural(wheels.length, 'wheel')} with all segments, links and settings. Anyone with this link can read the set and use their own copy. Spin history stays here.</p>
    ${used ? '<label class="choice include"><input id="progress" type="checkbox" checked> Include progress from this round</label>' : ''}
    <label class="urlLabel">Set link<textarea id="setUrl" rows="3" readonly placeholder="Creating link…"></textarea></label>
    <p id="linkNote" role="status"></p>`,
    button('fileShare', 'Export JSON', 'download', 'quiet') +
      button('copyUrl', 'Copy link', 'copy', 'primary'),
  );
  const field = $('#setUrl'),
    copy = $('#copyUrl'),
    note = $('#linkNote');
  const local = location.protocol === 'file:';
  const base = local
    ? 'https://themaptable-prog.github.io/WheelSpinner/'
    : location.origin + location.pathname;
  let generation = 0;
  async function update() {
    const ticket = ++generation;
    copy.disabled = true;
    copy.innerHTML = icon('copy') + 'Copy link';
    field.value = '';
    note.textContent = '';
    try {
      const hash = await packSet(backup(), $('#progress')?.checked ?? true);
      if (ticket !== generation) return;
      field.value = base + hash;
      copy.disabled = false;
      note.textContent =
        (local ? 'This link opens the GitHub Pages version. ' : '') +
        (field.value.length > 8000
          ? 'Long link. Some apps may shorten it, so keep a JSON backup.'
          : 'Changes after sharing won’t update this link.');
    } catch (e) {
      note.textContent = e.message;
      field.placeholder = 'Use a JSON export instead';
    }
  }
  field.onclick = () => field.select();
  if (used) $('#progress').onchange = update;
  $('#fileShare').onclick = exportSet;
  copy.onclick = async () => {
    field.focus();
    field.select();
    try {
      await navigator.clipboard.writeText(field.value);
      copy.innerHTML = icon('check') + 'Copied';
    } catch {
      if (document.execCommand?.('copy')) copy.innerHTML = icon('check') + 'Copied';
      else note.textContent = 'Copy the selected link using your device’s Copy command.';
    }
  };
  update();
}

function appendSet(incoming) {
  const ids = new Map(incoming.wheels.map((w) => [w.id, uid()]));
  for (const w of incoming.wheels) {
    w.id = ids.get(w.id);
    w.name = uniqueName(w.name);
    for (const s of w.items) if (s.next) s.next = ids.get(s.next);
    wheels.push(w);
  }
  dialog.close();
  show(ids.get(incoming.active));
}
async function receiveSet() {
  const hash = location.hash;
  if (!hash.startsWith(sharePrefix) || running || dialog.open) return;
  modal('Shared wheel set', '<p id="reading">Checking the wheel set…</p>');
  const marker = $('#reading');
  try {
    const incoming = await unpackSet(hash);
    if (!dialog.open || !marker.isConnected || location.hash !== hash) return;
    const count = incoming.wheels.reduce((sum, w) => sum + w.items.length, 0);
    modal(
      'Shared wheel set',
      `<p>${plural(incoming.wheels.length, 'wheel')} · ${plural(count, 'segment')}</p>
     <div class="incoming">${incoming.wheels.map((w) => `<div>${mini(w)}<span>${esc(w.name)}${w.id === incoming.active ? ' · Start here' : ''}</span><small>${remaining(w)}/${w.items.length} left</small></div>`).join('')}</div>
     <p>${wheels.length ? 'Add these as separate wheels to keep your current set. Replacing requires confirmation.' : 'Load a copy on this device to start spinning.'}</p>`,
      (wheels.length ? button('replaceShared', 'Replace…', '', 'quiet') : cancel()) +
        confirmButton(wheels.length ? 'Add to mine' : 'Load set'),
    );
    $('#confirm').onclick = () => appendSet(incoming);
    if ($('#replaceShared'))
      $('#replaceShared').onclick = () => replaceSet(incoming.wheels, incoming.active);
  } catch (e) {
    if (dialog.open && marker.isConnected)
      modal('Cannot load wheel set', '<p>' + esc(e.message) + '</p>');
  } finally {
    if (location.hash === hash) {
      try {
        history.replaceState(history.state, '', location.href.split('#')[0]);
      } catch {}
    } else if (marker.isConnected) dialog.close();
  }
}
