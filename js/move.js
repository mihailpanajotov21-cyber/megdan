// Новият адрес на играта. Телефонът пази напредъка отделно за всеки адрес, затова старият го праща на новия след #.
// Докато новият не е наш и не отговаря с home.json, нищо не се случва.
const NEW = 'https://playsixthgear.com/',
  KEY = 'megdan2',
  SKIP = [KEY + '.acc'], // ключът на акаунта не пътува в адрес: на новия се влиза пак с код
  MOST = 1500000; // по-дълъг адрес браузърът отрязва

const squeeze = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('gzip'))).arrayBuffer());
const text = u => {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function pack(light) {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(KEY) && !SKIP.includes(k) && !(light && k.startsWith(KEY + '.ghost.'))) o[k] = localStorage.getItem(k);
  }
  return o[KEY] ? text(await squeeze(JSON.stringify(o), CompressionStream)) : '';
}

// На стария адрес: щом новият е готов, играта се отваря там заедно с напредъка. ok: може ли да се тръгне точно сега
export async function leave(ok) {
  if (!location.hostname.endsWith('.github.io')) return;
  try {
    const r = await fetch(NEW + 'home.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!r.ok || (await r.json()).game !== 'Sixth Gear' || r.url !== NEW + 'home.json') return;
    let d = await pack();
    if (d.length > MOST) d = await pack(true);
    if (ok()) location.replace(NEW + location.search + (d && '#m=' + d));
  } catch {
    /* без връзка или новият адрес още го няма */
  }
}

// На новия адрес: взима пратения напредък, но не пипа вече започната тук игра
async function land() {
  const t = location.hash.slice(3);
  try {
    history.replaceState(history.state, '', location.pathname + location.search);
    const o = JSON.parse(new TextDecoder().decode(await squeeze(bytes(t), DecompressionStream)));
    const here = JSON.parse(localStorage.getItem(KEY) || 'null');
    for (const [k, v] of Object.entries(o)) {
      if (typeof v !== 'string' || !k.startsWith(KEY) || SKIP.includes(k)) continue;
      if (k === KEY ? !here?.races : localStorage.getItem(k) === null) localStorage.setItem(k, v);
    }
  } catch {
    /* повреден адрес: започва се наново */
  }
}
export const landed = location.hash.startsWith('#m=') ? land() : null;
