import { nota, hz, Rastreador, Segmentador, mediana, centsOct, quiebres, analizarArchivo, HOP_S } from './pitch.js';

const VERSION = '1.1.0';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const d1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const firm = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(Math.round(x));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- Contenido del programa (documentos 00 a 05) ----------
const VID = { titze: 'https://youtu.be/0xYDvwvmBIM', trino: 'https://www.youtube.com/watch?v=ABjuetCDrDU', vfe: 'https://www.youtube.com/user/lpinkerton2', mix: 'https://m.youtube.com/watch?v=YjfTlQcqDr0', hom: 'https://m.youtube.com/watch?v=_QmmrqngvFg', messa: 'https://ir.lib.uwo.ca/bel_canto_videos/7', aire: 'https://www.backstage.com/magazine/article/watch-singing-exercises-maximize-breath-5754/' };
const PAT = { cinco: { n: '5 notas: 1-2-3-4-5-4-3-2-1', s: [0, 2, 4, 5, 7, 5, 4, 2, 0] }, desc: { n: 'Descendente: 5-4-3-2-1', s: [7, 5, 4, 2, 0], top: true }, oct: { n: 'Arpegio de octava: 1-3-5-8-5-3-1', s: [0, 4, 7, 12, 7, 4, 0] }, nueve: { n: '9 notas (agilidad)', s: [0, 2, 4, 5, 7, 9, 11, 12, 14, 12, 11, 9, 7, 5, 4, 2, 0] }, oym: { n: 'Octava y media', s: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 17, 16, 14, 12, 11, 9, 7, 5, 4, 2, 0] }, sirena: { n: 'Sirena de una octava', sir: true }, messa: { n: 'Messa di voce (nota de 8 s)', messa: true } };
const BASE = { h: { cinco: 48, desc: 57, oct: 48, nueve: 48, oym: 45, sirena: 48, messa: 53 }, m: { cinco: 57, desc: 69, oct: 57, nueve: 57, oym: 55, sirena: 57, messa: 62 } };
const NIV = {
  1: { n: 'Fundamentos', d: 'Apoyo sin tensión, voz eficiente con ejercicios semiocluidos, fuerza con Stemple y afinación de notas sueltas.', p: [
    { t: 'Cuerpo y postura', m: 2, h: 'De pie, peso repartido, rodillas sueltas. Rota hombros, deja caer la mandíbula y estira el cuello con suavidad. Empiezas sin tensión.' },
    { t: 'Siseo de apoyo', m: 3, h: 'Inhala en silencio dejando que se abran costillas bajas y espalda. Sisea «sss» parejo, sin que empiece fuerte y se apague. Tres siseos largos y cinco ataques cortos. Si la garganta se aprieta, para y reinicia.', v: 'aire', herr: 'stemple' },
    { t: 'Pajilla', m: 4, h: 'Fona por una pajilla: tres notas cómodas sostenidas, cinco sirenas lentas grave-agudo-grave y la melodía de tu canción. La contrapresión se siente en la boca, nunca en la garganta.', v: 'titze', pat: 'sirena', herr: 'sirena' },
    { t: 'Trino labial en 5 notas', m: 3, h: 'Labios sueltos, dientes separados. Trino en 1-2-3-4-5-4-3-2-1 subiendo de semitono en semitono solo mientras sea cómodo.', v: 'trino', pat: 'cinco' },
    { t: 'Función vocal (Stemple)', m: 6, h: 'Los cuatro pasos, dos veces cada uno, suave y sin aire: «i» en la nota indicada, deslizamiento grave-agudo, agudo-grave y las cinco notas en «ol». El cronómetro de Ejercicios arranca y para solo con tu voz.', v: 'vfe', herr: 'stemple' },
    { t: 'Afinación de notas sueltas', m: 3, h: 'En el afinador toca una nota del teclado y cántala 5 segundos en «u» o «mi». Mira la aguja y guarda la toma. Haz tres notas.', herr: 'afinador' },
    { t: 'Canción en tono cómodo', m: 3, h: 'Una frase de tu canción primero en pajilla y luego con letra, en un tono que no te exija.' },
    { t: 'Enfriamiento', m: 1, h: 'Deslizamientos descendentes suaves en «u» o tarareo, a volumen bajo.', pat: 'desc' }] },
  2: { n: 'Coordinación de registros', d: 'Conectar voz de pecho y de cabeza, cruzar el primer passaggio y empezar a controlar el volumen en una nota.', p: [
    { t: 'Cuerpo y siseo', m: 3, h: 'Postura alta y suelta. Dos siseos largos y ataques cortos que pasan a trino labial.', v: 'aire' },
    { t: 'Pajilla y sirenas', m: 3, h: 'Sirenas lentas en pajilla de lo grave a lo agudo y de vuelta. Meta: que el cambio de registro no se oiga. Revísalas en Ejercicios › Sirenas.', v: 'titze', pat: 'sirena', herr: 'sirena' },
    { t: 'Función vocal', m: 4, h: 'Mantenimiento: los cuatro pasos una vez cada uno. Los tiempos se guardan solos.', v: 'vfe', herr: 'stemple' },
    { t: '«Gee» o «gug» en 5 notas', m: 3, h: 'Volumen medio-suave, subiendo por semitonos. La «g» ordena la lengua; si aprieta, cambia a «ni» o «mum».', pat: 'cinco' },
    { t: 'Bajar la voz de cabeza', m: 4, h: 'Empieza en falsete en «u» y desliza despacio una octava hacia abajo, primero con la nariz tapada. Luego el patrón 5-4-3-2-1 en «u» desde arriba.', v: 'hom', pat: 'desc' },
    { t: 'Octava con vocales cerradas', m: 4, h: 'Arpegio en «u», luego «o», luego «a». Al subir deja que la vocal se cierre y redondee; la «i» va hacia «ü». Laringe estable, sin tragar.', v: 'mix', pat: 'oct' },
    { t: 'Messa di voce en registro medio', m: 3, h: 'En una nota cómoda: suave, crece a medio, vuelve a suave, sin que cambie la afinación. Sube un semitono y repite.', v: 'messa', herr: 'messa' },
    { t: 'Canción', m: 4, h: 'Una canción con passaggio moderado. Pasa primero las frases difíciles por la pajilla.' },
    { t: 'Enfriamiento', m: 2, h: 'Deslizamientos descendentes y tarareo suave.', pat: 'desc' }] },
  3: { n: 'Expansión y estilo', d: 'Agudos en voz mixta, messa di voce en el passaggio, agilidad, vibrato libre y fraseo de tus referentes.', p: [
    { t: 'Calentamiento semiocluido', m: 4, h: 'Pajilla y trino en escala de octava y media, de lo cómodo hacia arriba.', v: 'titze', pat: 'oym' },
    { t: 'Poder (Stemple paso 4)', m: 3, h: 'Las cinco notas en «ol», suave y sin aire, el mayor tiempo posible.', v: 'vfe', herr: 'stemple' },
    { t: '«Nay» por el passaggio', m: 3, h: 'Arpegio de octava en «nay» con sonido nasal y malcriado: ayuda al cierre y a subir sin quiebre. Sin volumen excesivo.', pat: 'oct' },
    { t: 'De abierta a cerrada', m: 3, h: 'Desliza a través del passaggio desde una vocal abierta en pecho hacia una cerrada en mixta, adelgazando al subir.', v: 'mix', herr: 'sirena' },
    { t: 'Notas sostenidas en el passaggio', m: 3, h: 'Sostén notas de tu zona de cambio en «u» y «o», estables, sin empujar. Míralas en el afinador.', herr: 'afinador' },
    { t: 'Escalera de messa di voce', m: 4, h: 'Suave-medio-suave, subiendo por semitonos hasta entrar al passaggio. Deja que el vibrato aparezca solo.', v: 'messa', herr: 'messa' },
    { t: 'Agilidad en 9 notas', m: 3, h: 'Escala de 9 notas ligera y ligada, primero lenta; sube el tempo solo si sigue limpia.', pat: 'nueve' },
    { t: 'Estilo: escuchar, imitar, comparar', m: 7, h: 'Escucha una frase de un referente (por ejemplo, de «La incondicional»), imítala en pajilla y luego con letra, grábate y revisa la afinación con «Analizar una grabación» y el color de oído.', herr: 'archivo' },
    { t: 'Enfriamiento', m: 2, h: 'Sirenas descendentes en pajilla y tarareo.', pat: 'desc' }] },
  4: { n: 'Profesional', d: 'Repertorio completo como en un show, resistencia, revisión con grabación y mantenimiento técnico.', p: [
    { t: 'Calentamiento semiocluido', m: 4, h: 'Pajilla y trino en octava y media.', v: 'titze', pat: 'oym' },
    { t: 'Bloque técnico rotativo', m: 6, h: 'Lunes y jueves: passaggio. Martes y viernes: messa di voce. Miércoles y sábado: agilidad. Domingo: descanso o solo semiocluidos.', pat: 'oct' },
    { t: 'Repertorio en bloque', m: 21, h: 'Dos o tres canciones seguidas, sin parar, como en un show. Graba todo con el celular.' },
    { t: 'Revisión de la grabación', m: 6, h: 'Escucha, pasa por «Analizar una grabación» las dos frases más difíciles y anota en el historial qué mejorar mañana.', herr: 'archivo' },
    { t: 'Enfriamiento', m: 3, h: 'Sirenas descendentes en pajilla y tarareo suave.', pat: 'desc' }] } };
const CLAVE = { 1: { t: 'Stemple: pasos 1 y 4', h: 'Solo la «i» sostenida y las cinco notas en «ol», una vez cada uno.', v: 'vfe', herr: 'stemple' }, 2: { t: 'Bajar la voz de cabeza', h: 'Falsete en «u» deslizando una octava hacia abajo y el patrón 5-4-3-2-1.', pat: 'desc' }, 3: { t: 'Messa di voce', h: 'Suave-medio-suave en tres notas, la última dentro del passaggio.', herr: 'messa' }, 4: { t: 'Una canción en pajilla', h: 'Canta completa la canción más difícil de tu repertorio a través de la pajilla.', v: 'titze' } };
const turno = n => [{ t: 'Cuerpo', m: 1, h: 'Hombros, mandíbula y cuello sueltos.' }, { t: 'Pajilla o trino', m: 2, h: 'Notas sostenidas cómodas.', v: 'titze' }, { t: 'Sirenas pequeñas', m: 2, h: 'Sirenas cortas en pajilla o trino, sin buscar extremos.', pat: 'sirena', herr: 'sirena' }, { t: '5 notas en «gee» o «gug»', m: 2, h: 'Volumen medio-suave, cuatro a seis repeticiones subiendo por semitonos.', pat: 'cinco' }, { m: 3, ...CLAVE[n] }];
// Semáforo amarillo (protocolo 05): solo semiocluidos y Stemple suave, sin repertorio.
const amarillo = () => [{ t: 'Cuerpo', m: 1, h: 'Hombros, mandíbula y cuello sueltos.' }, { t: 'Pajilla: notas y sirenas suaves', m: 4, h: 'Notas cómodas sostenidas y sirenas pequeñas en pajilla, a volumen bajo. Si la molestia sube, para.', v: 'titze', herr: 'sirena' }, { t: 'Trino labial suave', m: 3, h: 'Trino en 5 notas solo en tu zona cómoda, sin subir a los extremos.', v: 'trino', pat: 'cinco' }, { t: 'Stemple suave', m: 4, h: 'Los cuatro pasos una vez cada uno, muy suave. Hoy no busques récords de tiempo.', v: 'vfe', herr: 'stemple' }, { t: 'Enfriamiento', m: 1, h: 'Tarareo suave descendente.' }];
const HERR = { stemple: 'Abrir cronómetro de Stemple', sirena: 'Revisar sirenas (quiebres)', messa: 'Abrir messa di voce', afinador: 'Abrir afinador', archivo: 'Analizar una grabación', escala: 'Calificar en eco' };

// ---------- Datos guardados (solo en este teléfono) ----------
const hoyK = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let S = { voz: 'h', niv: 1, modo: 'c', meta: 15, dec: ',' };
let H = { dias: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem('ev-ajustes') || '{}')); } catch (e) { }
try { const h = JSON.parse(localStorage.getItem('ev-historial') || 'null'); if (h && h.dias) H = h; } catch (e) { }
try { const viejo = JSON.parse(localStorage.getItem('estudio-vocal') || 'null'); if (viejo && !localStorage.getItem('ev-ajustes')) { ['voz', 'niv', 'modo', 'meta'].forEach(k => { if (viejo[k] != null) S[k] = viejo[k]; }); } } catch (e) { }
const guardarS = () => { try { localStorage.setItem('ev-ajustes', JSON.stringify(S)); } catch (e) { } };
let persistPedido = false;
const guardarH = () => {
  try { localStorage.setItem('ev-historial', JSON.stringify(H)); } catch (e) { aviso('No pude guardar: el almacenamiento está lleno. Exporta una copia.'); }
  if (!persistPedido && navigator.storage && navigator.storage.persist) { persistPedido = true; navigator.storage.persist().then(pintarPersist); }
};
function hoy() {
  const k = hoyK();
  if (!H.dias[k]) H.dias[k] = { fecha: k, nivel: S.niv, sesion: '', minutos: 0, rut: null, stemple: [], sirenas: [], rango: null, escalas: [], messa: [], afin: [], esfuerzo: null, molestia: null, sinDormir: false, notas: '' };
  return H.dias[k];
}

// ---------- Audio de salida (teclado y patrones) ----------
let AC, master, osc = [], tms = [];
function audio() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination); cargarPiano(); }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
// Piano: muestras del Salamander Grand Piano V3 (Yamaha C5, Alexander Holm, CC-BY 3.0), una cada tercera menor.
const MUESTRAS = { 36: 'C2', 39: 'Ds2', 42: 'Fs2', 45: 'A2', 48: 'C3', 51: 'Ds3', 54: 'Fs3', 57: 'A3', 60: 'C4', 63: 'Ds4', 66: 'Fs4', 69: 'A4', 72: 'C5', 75: 'Ds5', 78: 'Fs5', 81: 'A5', 84: 'C6' };
const BUF = {}; let pianoBus = null, pianoCarga = null;
function cargarPiano() {
  if (pianoCarga) return pianoCarga;
  const a = audio();
  pianoBus = a.createGain(); pianoBus.gain.value = 1.8; pianoBus.connect(a.destination);
  pianoCarga = Promise.all(Object.entries(MUESTRAS).map(([m, n]) => fetch('piano/' + n + '.mp3').then(r => r.arrayBuffer())
    .then(b => new Promise((ok, ko) => { const p = a.decodeAudioData(b, ok, ko); if (p && p.then) p.then(ok, ko); }))
    .then(ab => { BUF[m] = ab; }).catch(() => { })));
  return pianoCarga;
}
function tono(m, t0, d, glide) {
  const a = audio();
  Mic.silHasta = Math.max(Mic.silHasta, t0 + d + 0.25); // el micrófono ignora lo que suena por el parlante
  const base = Object.keys(MUESTRAS).map(Number).reduce((p, q) => Math.abs(q - m) < Math.abs(p - m) ? q : p);
  if (!glide && BUF[base]) {
    const src = a.createBufferSource(), g = a.createGain();
    src.buffer = BUF[base]; src.playbackRate.value = 2 ** ((m - base) / 12);
    g.gain.setValueAtTime(1, t0); g.gain.setValueAtTime(1, t0 + d); g.gain.linearRampToValueAtTime(0, t0 + d + 0.15); // apagador al soltar la tecla
    src.connect(g); g.connect(pianoBus); src.start(t0); src.stop(t0 + d + 0.2); osc.push(src);
    return;
  }
  // Deslizamientos (modelo de sirena) o piano aún sin cargar: tono suave tipo voz
  const g = a.createGain(), o = a.createOscillator(), f = a.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1200;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.9, t0 + 0.06); g.gain.setValueAtTime(0.9, t0 + Math.max(0.08, d - 0.12)); g.gain.linearRampToValueAtTime(0, t0 + d);
  o.type = 'sine'; o.frequency.setValueAtTime(hz(m), t0);
  (glide || []).forEach(([mm, tt]) => o.frequency.linearRampToValueAtTime(hz(mm), t0 + tt));
  o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.03); osc.push(o);
}
function marca(kb, m, t0, d) { const a = audio(), ms = (t0 - a.currentTime) * 1000; tms.push(setTimeout(() => { const k = kb.querySelector(`.k[data-m="${m}"]`); if (k) { k.classList.add('suena'); tms.push(setTimeout(() => k.classList.remove('suena'), d * 1000 - 30)); } }, ms)); }
function campana() { try { const a = audio(), t = a.currentTime + 0.05; tono(76, t, 0.25); tono(83, t + 0.22, 0.5); } catch (e) { } }
function parar() { osc.forEach(o => { try { o.stop(); } catch (e) { } }); osc = []; tms.forEach(clearTimeout); tms = []; $$('.suena').forEach(k => k.classList.remove('suena')); if (ronda) { ronda = null; $('#esEstado').textContent = ''; } Mic.silHasta = 0; }

// ---------- Micrófono en vivo (análisis dentro del teléfono) ----------
const Mic = { on: false, R: null, oy: new Set(), silHasta: 0, ult: null, mod: false };
let wakeLock = null;
async function micOn() {
  if (Mic.on) return true;
  const a = audio();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Este navegador no da acceso al micrófono. Abre la app desde Chrome.');
    if (!Mic.mod) { await a.audioWorklet.addModule('js/mic-worklet.js'); Mic.mod = true; }
    Mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    Mic.src = a.createMediaStreamSource(Mic.stream);
    Mic.node = new AudioWorkletNode(a, 'microfono');
    Mic.mudo = a.createGain(); Mic.mudo.gain.value = 0;
    Mic.src.connect(Mic.node); Mic.node.connect(Mic.mudo); Mic.mudo.connect(a.destination);
    Mic.R = null;
    Mic.node.port.onmessage = e => {
      const d = e.data;
      if (d.sr) { Mic.R = new Rastreador(d.sr); return; }
      if (!Mic.R) return;
      Mic.R.empujar(d.x, d.t, c => { c.sil = c.t < Mic.silHasta; Mic.ult = c; Mic.oy.forEach(f => f(c)); });
    };
    Mic.on = true; pedirWake(); pintarMic();
    return true;
  } catch (e) {
    aviso(e.name === 'NotAllowedError' ? 'Falta el permiso del micrófono: actívalo en el candado de la barra de direcciones o en Ajustes del sitio.' : 'No pude abrir el micrófono: ' + e.message);
    return false;
  }
}
function micOff() {
  if (!Mic.on) return;
  try { Mic.stream.getTracks().forEach(t => t.stop()); Mic.src.disconnect(); Mic.node.disconnect(); Mic.node.port.onmessage = null; } catch (e) { }
  Mic.on = false; Mic.ult = null; soltarWake(); pintarMic();
  cancelarTodo();
}
function pintarMic() { $('#micBtn').setAttribute('aria-pressed', String(Mic.on)); $('#micTxt').textContent = Mic.on ? 'Escuchando' : 'Micrófono'; if (!Mic.on) $('#micLvl').style.width = '0'; }
async function pedirWake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { } }
function soltarWake() { try { wakeLock && wakeLock.release(); } catch (e) { } wakeLock = null; }
$('#micBtn').onclick = () => { if (Mic.on) micOff(); else micOn(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { micOff(); pausa(); pintarRutina(); } });
let lvlPend = false;
Mic.oy.add(c => { if (lvlPend) return; lvlPend = true; requestAnimationFrame(() => { lvlPend = false; if (Mic.on) $('#micLvl').style.width = clamp((c.db + 70) / 60 * 100, 0, 100) + '%'; }); });

// ---------- Avisos ----------
let avisoT;
function aviso(txt, btn, fn) {
  $('#avisoTxt').textContent = txt; const b = $('#avisoBtn'); b.textContent = btn || 'Cerrar';
  b.onclick = () => { $('#aviso').hidden = true; fn && fn(); };
  $('#aviso').hidden = false; clearTimeout(avisoT); if (!fn) avisoT = setTimeout(() => $('#aviso').hidden = true, 6000);
}

// ---------- Pestañas ----------
let tabActual = 'rutina';
function irTab(t, sub) {
  tabActual = t;
  $$('section.scr').forEach(s => s.hidden = s.id !== 's-' + t);
  $$('nav.tabs button').forEach(b => { if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (sub) subEj(sub);
  if (t === 'afinador') { micOn(); bucleAf(); }
  if (t === 'historial') pintarHist();
  window.scrollTo(0, 0);
}
$$('nav.tabs button').forEach(b => b.onclick = () => irTab(b.dataset.tab));
function subEj(v) { $$('#subEj button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); $$('#s-ejercicios .sub').forEach(p => p.hidden = p.id !== 'p-' + v); if (v === 'messa') pintarMessa(); }
$('#subEj').onclick = e => { const b = e.target.closest('button'); if (b) subEj(b.dataset.v); };

// ---------- Rutina ----------
let paso = 0, rest = 0, fin = 0, iv = null;
function modoEf() { const d = hoy(); if (d.molestia != null && d.molestia >= 4) return 'r'; if (d.molestia != null && d.molestia >= 2) return 'a'; if (d.sinDormir) return 't'; return S.modo; }
const pasos = () => { const m = modoEf(); return m === 'r' ? [] : m === 'a' ? amarillo() : m === 't' ? turno(S.niv) : NIV[S.niv].p; };
const ETQ = { c: 'Completa', t: 'Turno', a: 'Semiocluidos', r: 'Descanso' };
function rut() { const d = hoy(), clave = S.niv + '-' + modoEf(); if (!d.rut || d.rut.clave !== clave) d.rut = { clave, hechos: [] }; return d.rut; }
const hechos = () => new Set(rut().hechos);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function segs() { $$('#voz button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.voz))); $$('#niv button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === S.niv))); $$('#modo button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.modo))); }
function semaforo() {
  const d = hoy(), m = modoEf(), el = $('#sem');
  el.className = 'sem ' + (d.molestia == null ? '' : m === 'r' ? 'r' : m === 'a' ? 'a' : 'v');
  let t;
  if (d.molestia == null) t = 'Marca tu molestia antes de empezar. Verde (0–1): sesión completa. Amarillo (2–3): solo semiocluidos y Stemple suave. Rojo (4 o más): descanso.';
  else if (m === 'r') t = 'Rojo: descanso vocal hoy. Si la ronquera dura más de 2 semanas, hay dolor o dificultad para tragar, consulta.';
  else if (m === 'a') t = 'Amarillo: hoy solo semiocluidos y Stemple suave, sin repertorio.';
  else t = 'Verde: puedes hacer la sesión.';
  if (d.sinDormir && m !== 'r' && m !== 'a') t += ' Noche sin dormir: hoy solo la sesión de 10 minutos o descanso.';
  $('#semTxt').textContent = t;
  $('#molestia').value = d.molestia ?? ''; $('#sinDormir').checked = !!d.sinDormir;
}
function pintarRutina() {
  const P = pasos(), h = hechos(), d = hoy(), m = modoEf();
  semaforo();
  $('#titNivel').textContent = `Nivel ${S.niv} · ${ETQ[m].toLowerCase()}`;
  if (!P.length) {
    $('#prog').textContent = ''; $('#strip').innerHTML = ''; $('#pasos').innerHTML = ''; $('#nivelDesc').textContent = '';
    $('#pasoN').textContent = 'Semáforo en rojo'; $('#pasoT').textContent = 'Descanso vocal'; $('#reloj').textContent = '–';
    $('#pasoH').textContent = 'Hoy no cantes. Hidrátate, evita hablar fuerte y duerme. Mañana vuelve a marcar tu molestia.';
    ['#go', '#sig', '#patBtn', '#herrBtn', '#vid'].forEach(s => $(s).hidden = true);
    d.sesion = 'Descanso'; guardarH(); return;
  }
  ['#go', '#sig'].forEach(s => $(s).hidden = false);
  if (paso >= P.length) paso = 0;
  const tot = P.reduce((a, p) => a + p.m, 0), hm = P.filter((p, i) => h.has(i)).reduce((a, p) => a + p.m, 0);
  $('#prog').textContent = `${hm} de ${tot} min`;
  $('#nivelDesc').textContent = m === 'a' ? 'Sesión de semáforo amarillo (protocolo de salud vocal).' : NIV[S.niv].d;
  $('#strip').innerHTML = P.map((p, i) => `<button class="ss${h.has(i) ? ' done' : ''}${i === paso ? ' act' : ''}" style="--w:${p.m}" data-i="${i}" role="listitem" aria-label="Paso ${i + 1}: ${p.t}"><i${i === paso && !h.has(i) ? ` id="fill" style="--p:${rest > 0 ? Math.max(0, 100 * (1 - rest / (p.m * 60))) : 0}%"` : ''}></i><span>${i + 1}</span></button>`).join('');
  $('#pasos').innerHTML = P.map((p, i) => `<li><button class="${i === paso ? 'act ' : ''}${h.has(i) ? 'done' : ''}" data-i="${i}"><b>${h.has(i) ? '✓' : i + 1}</b><span>${p.t}</span><em>${p.m} min</em></button></li>`).join('');
  const p = P[paso];
  $('#pasoN').textContent = `Paso ${paso + 1} de ${P.length} · ${p.m} min`; $('#pasoT').textContent = p.t; $('#pasoH').textContent = p.h;
  $('#reloj').textContent = mmss(iv ? rest : (rest || p.m * 60));
  const pb = $('#patBtn'); pb.hidden = !p.pat; if (p.pat) pb.textContent = 'Tocar: ' + PAT[p.pat].n.split(':')[0];
  const herr = p.herr || (p.pat && PAT[p.pat].s ? 'escala' : null), hb = $('#herrBtn'); hb.hidden = !herr; if (herr) { hb.textContent = HERR[herr]; hb.dataset.h = herr; }
  const v = $('#vid'); v.hidden = !p.v; if (p.v) v.href = VID[p.v];
  $('#go').textContent = iv ? 'Pausar' : (rest > 0 && rest < p.m * 60 ? 'Seguir' : 'Iniciar');
  d.nivel = S.niv; d.sesion = ETQ[m]; d.minutos = hm;
}
function irA(i) { pausa(); paso = i; rest = pasos()[i] ? pasos()[i].m * 60 : 0; pintarRutina(); }
function pausa() { if (iv) { clearInterval(iv); iv = null; rest = (fin - Date.now()) / 1000; } }
function marcarHecho(i) { const r = rut(); if (!r.hechos.includes(i)) r.hechos.push(i); guardarH(); }
function tick() {
  rest = (fin - Date.now()) / 1000; $('#reloj').textContent = mmss(rest);
  const f = $('#fill'); if (f) f.style.setProperty('--p', (100 * (1 - rest / (pasos()[paso].m * 60))) + '%');
  if (rest <= 0) { clearInterval(iv); iv = null; marcarHecho(paso); campana(); const P = pasos(); if (paso < P.length - 1) { paso++; rest = P[paso].m * 60; } pintarRutina(); guardarH(); }
}
$('#go').onclick = () => { audio(); if (iv) pausa(); else { if (rest <= 0) rest = pasos()[paso].m * 60; fin = Date.now() + rest * 1000; iv = setInterval(tick, 250); } pintarRutina(); };
$('#sig').onclick = () => { marcarHecho(paso); const P = pasos(); irA(Math.min(paso + 1, P.length - 1)); };
$('#reset').onclick = () => { rut().hechos = []; guardarH(); irA(0); };
$('#strip').onclick = e => { const b = e.target.closest('[data-i]'); if (b) irA(+b.dataset.i); };
$('#pasos').onclick = e => { const b = e.target.closest('[data-i]'); if (b) irA(+b.dataset.i); };
$('#patBtn').onclick = () => { const k = pasos()[paso].pat; $('#pat').value = k; $('#eco').value = '0'; setRaiz(BASE[S.voz][k]); tocar(); };
$('#herrBtn').onclick = () => {
  const h = $('#herrBtn').dataset.h, p = pasos()[paso];
  if (h === 'escala') { $('#pat').value = p.pat; $('#eco').value = '1'; setRaiz(BASE[S.voz][p.pat]); irTab('escalas'); }
  else if (h === 'afinador') irTab('afinador');
  else if (h === 'archivo') { irTab('afinador'); $('#s-afinador details').open = true; }
  else irTab('ejercicios', h);
};
$('#voz').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.voz = b.dataset.v; guardarS(); segs(); setRaiz(BASE[S.voz][$('#pat').value]); pintarVfe(); msM = BASE[S.voz].messa; pintarMessa(); };
$('#niv').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.niv = +b.dataset.v; guardarS(); segs(); irA(0); };
$('#modo').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.modo = b.dataset.v; guardarS(); segs(); irA(0); };
const opc010 = '<option value="">Elige</option>' + Array.from({ length: 11 }, (_, i) => `<option value="${i}">${i}</option>`).join('');
$('#molestia').innerHTML = opc010; $('#molestia2').innerHTML = opc010.replace('Elige', '–'); $('#esfuerzo').innerHTML = opc010.replace('Elige', '–');
function setMolestia(v) { const d = hoy(); d.molestia = v === '' ? null : +v; guardarH(); irA(0); $('#molestia2').value = d.molestia ?? ''; }
$('#molestia').onchange = e => setMolestia(e.target.value);
$('#molestia2').onchange = e => { setMolestia(e.target.value); pintarHist(); };
$('#sinDormir').onchange = e => { hoy().sinDormir = e.target.checked; guardarH(); irA(0); };

// ---------- Teclados ----------
function teclado(cont, onKey) {
  const WW = 34, neg = [1, 3, 6, 8, 10], pos = {}; let x = 0, h = '';
  for (let m = 36; m <= 84; m++) if (!neg.includes(m % 12)) { pos[m] = x; h += `<button class="k w" data-m="${m}" style="left:${x * WW}px" aria-label="${nota(m)}">${m % 12 === 0 ? nota(m) : ''}</button>`; x++; }
  for (let m = 36; m <= 84; m++) if (neg.includes(m % 12)) h += `<button class="k b" data-m="${m}" style="left:${(pos[m - 1] + 1) * WW - 12}px" aria-label="${nota(m)}"></button>`;
  cont.style.width = (x * WW) + 'px'; cont.innerHTML = h;
  cont.onclick = e => { const k = e.target.closest('.k'); if (k) onKey(+k.dataset.m, k); };
  return {
    k: m => cont.querySelector(`.k[data-m="${Math.round(m)}"]`),
    clase(cl, set) { cont.querySelectorAll('.' + cl).forEach(q => q.classList.remove(cl)); set.forEach(m => { const k = cont.querySelector(`.k[data-m="${m}"]`); if (k) k.classList.add(cl); }); },
    centrar(m) { const k = cont.querySelector(`.k[data-m="${Math.round(m)}"]`), w = cont.parentElement; if (k) w.scrollLeft = Math.max(0, parseFloat(k.style.left) - w.clientWidth / 3); }
  };
}

// ---------- Escalas y modo eco calificado ----------
let raiz = 48, ronda = null;
const KB = teclado($('#kb'), (m, k) => { parar(); const a = audio(); tono(m, a.currentTime + 0.02, 1.4); marca($('#kb'), m, a.currentTime + 0.02, 1.4); fijarObjetivo(m); });
function notasPatron() { const p = PAT[$('#pat').value]; if (p.messa || p.sir) return p.sir ? [raiz, raiz + 12] : [raiz]; return [...new Set((p.top ? p.s.map(x => x - 7) : p.s).map(x => raiz + x))]; }
function setRaiz(m) { raiz = clamp(m, 36, 72); $('#raiz').textContent = nota(raiz); const ns = notasPatron(); $('#notas').textContent = 'Notas de la primera repetición: ' + ns.map(nota).join(' · '); KB.clase('en', ns); KB.centrar(raiz); }
$('#pat').innerHTML = Object.entries(PAT).map(([k, p]) => `<option value="${k}">${p.n}</option>`).join('');
$('#pat').onchange = () => setRaiz(BASE[S.voz][$('#pat').value]);
$('#subir').onclick = () => setRaiz(raiz + 1); $('#bajar').onclick = () => setRaiz(raiz - 1);
$('#bpm').oninput = () => $('#bpmv').textContent = $('#bpm').value + ' por minuto'; $('#bpm').oninput();
$('#tocar').onclick = tocar; $('#parar').onclick = parar;
async function tocar() {
  parar();
  const k = $('#pat').value, p = PAT[k], beat = 60 / +$('#bpm').value, reps = +$('#reps').value, eco = $('#eco').value === '1';
  if (eco && (p.messa || p.sir)) { $('#esEstado').textContent = 'La sirena y la messa di voce se califican en Ejercicios. Elige otro patrón o el modo Acompañar.'; return; }
  if (eco && !(await micOn())) return;
  const a = audio(); let t = a.currentTime + 0.3; const plan = [];
  for (let r = 0; r < reps; r++) {
    const ro = raiz + r;
    if (p.messa) { tono(ro, t, 8); marca($('#kb'), ro, t, 8); t += 8 + beat * 2; continue; }
    if (p.sir) { tono(ro, t, 6, [[ro + 12, 3], [ro, 6]]); marca($('#kb'), ro, t, 6); t += 6 + beat * 2; continue; }
    const notas = (p.top ? p.s.map(x => x - 7) : p.s).map(x => ro + x);
    notas.forEach((m, i) => { tono(m, t + i * beat, beat * 0.92); marca($('#kb'), m, t + i * beat, beat * 0.92); });
    const tEnd = t + notas.length * beat;
    if (eco) { const w0 = tEnd + 0.05, w1 = w0 + beat * (notas.length + 1.5); plan.push({ notas, t0: t, w0, w1, cuadros: [] }); t = w1 + beat * 0.5; }
    else t = tEnd + beat * 1.5;
  }
  if (!eco) { $('#esEstado').textContent = ''; return; }
  ronda = { plan, beat, pat: k, raiz, res: [] };
  $('#esRes').hidden = false; $('#ronda').innerHTML = ''; $('#esResumen').textContent = '';
  plan.forEach((rp, i) => {
    tms.push(setTimeout(() => { if (ronda) $('#esEstado').textContent = `Escucha (${i + 1} de ${plan.length})`; }, (rp.t0 - a.currentTime) * 1000));
    tms.push(setTimeout(() => { if (ronda) { $('#esEstado').textContent = `Tu turno: repite (${i + 1} de ${plan.length})`; $('#esEstado').classList.add('vivo'); } }, (rp.w0 - a.currentTime) * 1000));
    tms.push(setTimeout(() => { if (!ronda) return; $('#esEstado').classList.remove('vivo'); calificarRep(rp, i); if (i === plan.length - 1) cerrarRonda(); }, (rp.w1 - a.currentTime + 0.15) * 1000));
  });
}
Mic.oy.add(c => {
  if (!ronda) return;
  const rp = ronda.plan.find(r => c.t >= r.w0 && c.t <= r.w1);
  if (rp && !c.sil) { rp.cuadros.push(c); KB.clase('canta', c.voz ? [Math.round(c.m)] : []); }
  else KB.clase('canta', []);
});
// Alineación por segmentos (programación dinámica): reparte tus cuadros con voz entre las notas esperadas
function alinear(m, notas) {
  const N = m.length, K = notas.length; let L = 3;
  if (N < K * L) L = 1; if (N < K) return null;
  const P = notas.map(nt => { const p = new Float64Array(N + 1); for (let i = 0; i < N; i++) p[i + 1] = p[i] + Math.min(Math.abs(centsOct(m[i], nt)), 300) / 100; return p; });
  const D = notas.map(() => new Float64Array(N + 1).fill(Infinity)), B = notas.map(() => new Int32Array(N + 1));
  for (let j = L; j <= N; j++) D[0][j] = P[0][j];
  for (let k = 1; k < K; k++) {
    let best = Infinity, bi = -1;
    for (let j = (k + 1) * L; j <= N; j++) {
      const i = j - L; const v = D[k - 1][i] - P[k][i]; if (v < best) { best = v; bi = i; }
      D[k][j] = P[k][j] + best; B[k][j] = bi;
    }
  }
  const seg = []; let j = N;
  for (let k = K - 1; k >= 0; k--) { const i = k ? B[k][j] : 0; seg[k] = [i, j]; j = i; }
  return seg;
}
function calificarRep(rp, idx) {
  const v = rp.cuadros.filter(c => c.voz), notas = rp.notas;
  let res;
  const seg = v.length >= 5 ? alinear(v.map(c => c.m), notas) : null;
  if (!seg) res = notas.map(n => ({ n, err: null }));
  else res = notas.map((n, k) => { const [i, j] = seg[k], len = j - i; if (len < 2) return { n, err: null }; const a = i + Math.floor(len * 0.2), b = Math.max(a + 1, j - Math.floor(len * 0.2)); const med = mediana(v.slice(a, b).map(c => c.m)); return { n, err: isNaN(med) ? null : centsOct(med, n) }; });
  ronda.res.push(res);
  const cl = e => e == null ? 'nada' : Math.abs(e) <= 25 ? 'ok' : Math.abs(e) <= 50 ? 'cer' : 'mal';
  const fila = document.createElement('div'); fila.className = 'rep';
  fila.innerHTML = `<b>${nota(notas[0])}</b>` + res.map(r => `<span class="chipn ${cl(r.err)}">${nota(r.n)}<small>${r.err == null ? 'sin voz' : firm(r.err) + ' c'}</small></span>`).join('');
  $('#ronda').append(fila);
}
function cerrarRonda() {
  const todas = ronda.res.flat(), ok = todas.filter(r => r.err != null && Math.abs(r.err) <= 25).length, n = todas.length, cant = todas.filter(r => r.err != null).length;
  const pct = n ? ok / n : 0;
  $('#esResumen').textContent = `${ok} de ${n} notas dentro de ±25 cents (${Math.round(pct * 100)} %)` + (cant < n ? ` · ${n - cant} sin voz detectada` : '');
  $('#esEstado').textContent = 'Listo. Mira cada nota abajo.';
  if (cant > 0) { hoy().escalas.push({ pat: PAT[ronda.pat].n.split(':')[0], raiz: nota(ronda.raiz), n, ok, pct: Math.round(pct * 100) / 100 }); guardarH(); }
  KB.clase('canta', []);
  ronda = null;
}

// ---------- Afinador ----------
let objetivo = null, afTraza = [], afCentro = 57, afToma = { voz: 0, ok: 0 }, afLoop = false;
function fijarObjetivo(m) {
  objetivo = m; KB.clase('obj', m == null ? [] : [m]);
  $('#afObj').textContent = m == null ? 'Sin nota objetivo: se compara con la nota más cercana.' : 'Nota objetivo: ' + nota(m);
  $('#afQuitar').hidden = m == null;
  afToma = { voz: 0, ok: 0 }; pintarToma();
}
$('#afQuitar').onclick = () => fijarObjetivo(null);
const refDe = m => objetivo != null ? objetivo : Math.round(m);
Mic.oy.add(c => {
  afTraza.push(c); if (afTraza.length > 500) afTraza.splice(0, afTraza.length - 400);
  if (tabActual === 'afinador' && c.voz && !c.sil) { afToma.voz++; if (Math.abs((c.m - refDe(c.m)) * 100) <= 25) afToma.ok++; if (afToma.voz % 10 === 0) pintarToma(); }
});
function pintarToma() { $('#afIn').textContent = afToma.voz ? Math.round(100 * afToma.ok / afToma.voz) + ' %' : '–'; $('#afSeg').textContent = d1(afToma.voz * HOP_S) + ' s'; }
$('#afReset').onclick = () => { afToma = { voz: 0, ok: 0 }; pintarToma(); };
$('#afGuardar').onclick = () => {
  if (afToma.voz < 25) { aviso('Canta al menos medio segundo antes de guardar.'); return; }
  hoy().afin.push({ fuente: 'afinador', obj: objetivo == null ? null : nota(objetivo), seg: Math.round(afToma.voz * HOP_S * 10) / 10, pct: Math.round(100 * afToma.ok / afToma.voz) / 100 });
  guardarH(); aviso('Toma guardada: ' + Math.round(100 * afToma.ok / afToma.voz) + ' % dentro de ±25 cents.'); afToma = { voz: 0, ok: 0 }; pintarToma();
};
(function marcasAguja() {
  const P = (c, r) => { const a = c / 50 * Math.PI / 2; return [150 + r * Math.sin(a), 140 - r * Math.cos(a)]; };
  const [x0, y0] = P(-25, 120), [x1, y1] = P(25, 120); $('#zonaOk').setAttribute('d', `M${x0} ${y0} A120 120 0 0 1 ${x1} ${y1}`);
  $('#marcas').innerHTML = [-50, -25, 0, 25, 50].map(c => { const [a, b] = P(c, 102), [e, f] = P(c, 130); const [tx, ty] = P(c, 88); return `<line x1="${a}" y1="${b}" x2="${e}" y2="${f}" stroke="var(--mut)" stroke-width="2"/><text x="${tx}" y="${ty + 4}" text-anchor="middle">${c > 0 ? '+' + c : c}</text>`; }).join('');
})();
function bucleAf() {
  if (afLoop) return; afLoop = true;
  const paso = () => { if (tabActual !== 'afinador') { afLoop = false; return; } dibujarAf(); requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
const sonda = document.createElement('i'); sonda.style.display = 'none'; document.body.append(sonda);
const colCache = {};
function col(n) { if (!colCache[n]) { sonda.style.color = `var(${n})`; colCache[n] = getComputedStyle(sonda).color; } return colCache[n]; }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { for (const k in colCache) delete colCache[k]; });
function dibujarAf() {
  const cv = $('#roll'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (!W) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ult = Mic.ult, now = ult ? ult.t : 0;
  // lectura
  if (ult && ult.voz) {
    const ref = refDe(ult.m), c = (ult.m - ref) * 100;
    $('#afNota').innerHTML = nota(ult.m).replace(/(-?\d+)$/, '<small>$1</small>');
    $('#afHz').textContent = Math.round(hz(ult.m)) + ' Hz';
    $('#afCents').textContent = Math.abs(c) > 50 ? (c > 0 ? 'Alto: ' : 'Bajo: ') + d1(Math.abs(c) / 100) + ' semitonos' : firm(c) + ' cents';
    $('#ag').style.transform = `rotate(${clamp(c, -50, 50) / 50 * 90}deg)`;
    $('#ag line').setAttribute('stroke', Math.abs(c) <= 25 ? col('--ok') : col('--off'));
    afCentro += (ult.m - afCentro) * 0.08;
  } else if (Mic.on) { $('#afHz').textContent = 'Canta una nota'; $('#afCents').textContent = ''; }
  if (objetivo != null && !(ult && ult.voz)) afCentro += (objetivo - afCentro) * 0.05;
  const span = 14, lo = afCentro - span / 2, KBW = 54, Y = m => H - (m - lo) / span * H;
  g.clearRect(0, 0, W, H);
  const neg = [1, 3, 6, 8, 10];
  for (let m = Math.floor(lo); m <= Math.ceil(lo + span); m++) {
    const y0 = Y(m + 0.5), y1 = Y(m - 0.5), negra = neg.includes(((m % 12) + 12) % 12);
    if (m === objetivo) { g.fillStyle = col('--ok'); g.globalAlpha = 0.16; g.fillRect(KBW, y0, W - KBW, y1 - y0); g.globalAlpha = 1; }
    else if (negra) { g.fillStyle = col('--panel'); g.fillRect(KBW, y0, W - KBW, y1 - y0); }
    g.fillStyle = negra ? '#1a0a0e' : '#ffffff'; g.fillRect(0, y0, KBW - (negra ? 16 : 0), y1 - y0);
    g.strokeStyle = col('--line'); g.lineWidth = 1; g.beginPath(); g.moveTo(0, y1); g.lineTo(W, y1); g.stroke();
    if (ult && ult.voz && Math.round(ult.m) === m) { g.fillStyle = '#ffb08f'; g.fillRect(0, y0, KBW - (negra ? 16 : 0), y1 - y0); }
    if (m === objetivo) { g.fillStyle = '#0d8a55'; g.fillRect(KBW - 6, y0, 6, y1 - y0); }
    g.fillStyle = negra ? '#f7e8eb' : '#6d4750'; g.font = '600 11px Inter,sans-serif'; g.textBaseline = 'middle'; g.fillText(nota(m), 4, (y0 + y1) / 2);
  }
  g.strokeStyle = col('--line'); g.beginPath(); g.moveTo(KBW, 0); g.lineTo(KBW, H); g.stroke();
  const ventana = 6, X = t => KBW + (1 - (now - t) / ventana) * (W - KBW - 10);
  g.lineWidth = 3; g.lineCap = 'round';
  let prev = null;
  for (const c of afTraza) {
    if (now - c.t > ventana) { prev = null; continue; }
    if (!c.voz) { prev = null; continue; }
    if (prev && c.t - prev.t < 0.07) {
      const ok = Math.abs((c.m - refDe(c.m)) * 100) <= 25;
      g.strokeStyle = ok ? col('--ok') : col('--off'); g.beginPath(); g.moveTo(X(prev.t), Y(prev.m)); g.lineTo(X(c.t), Y(c.m)); g.stroke();
    }
    prev = c;
  }
  if (ult && ult.voz) { g.fillStyle = col('--acc'); g.beginPath(); g.arc(X(ult.t), Y(ult.m), 6, 0, 7); g.fill(); }
  if (!Mic.on) { g.fillStyle = col('--mut'); g.font = '600 15px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('Toca «Micrófono» arriba para empezar', (W + KBW) / 2, H / 2); g.textAlign = 'left'; }
}
$('#roll').addEventListener('click', e => {
  const r = e.currentTarget.getBoundingClientRect(); if (e.clientX - r.left > 70) return;
  const H = r.height, m = Math.round(afCentro - 7 + (H - (e.clientY - r.top)) / H * 14);
  fijarObjetivo(m); const a = audio(); tono(m, a.currentTime + 0.02, 1.2);
});

// ---------- Stemple: cronómetro automático ----------
let st = { fase: 'idle' }, stT = null;
function pintarVfe() {
  const h = S.voz === 'h', w = h ? 53 : 65, pw = h ? [48, 50, 52, 53, 55] : [60, 62, 64, 65, 67];
  $('#vfe1').innerHTML = `<button class="btn" data-ej="i" data-m="${w}">«i» ${nota(w)}</button>`;
  $('#vfe4').innerHTML = pw.map(m => `<button class="btn" data-ej="ol" data-m="${m}">${nota(m)}</button>`).join('');
  $('#meta').value = S.meta; pintarInts();
}
function etiquetaEj(ej) { return ej.tipo === 'sss' ? '«sss»' : `«${ej.tipo}» ${nota(ej.m)}`; }
function pintarInts() {
  const L = hoy().stemple, mx = Math.max(S.meta, ...L.map(x => x.s), 1);
  $('#ints').innerHTML = L.length ? '<p class="mut peq">Intentos de hoy</p>' + L.slice(-10).map(x => `<div class="ir${x.s >= S.meta ? ' meta-ok' : ''}"><span>${x.tipo === 'sss' ? '«sss»' : '«' + x.tipo + '» ' + x.nota}</span><div><i style="width:${100 * x.s / mx}%"></i></div><output>${d1(x.s)} s</output></div>`).join('') + `<button class="btn" id="borrarInt" style="margin-top:6px;align-self:start">Borrar el último</button>` : '<p class="mut peq">Tus intentos de hoy aparecerán aquí, comparados con tu meta.</p>';
}
const stEstado = (t, vivo) => { $('#stEstado').textContent = t; $('#stEstado').classList.toggle('vivo', !!vivo); };
function stBotones() { const act = st.fase !== 'idle' && st.fase !== 'listo'; $('#stCancel').disabled = !act; $('#stOtra').disabled = !st.ej || (act && !$('#stManual').checked); $('#stOtra').textContent = $('#stManual').checked ? (st.fase === 'manual' ? 'Detener' : 'Iniciar') : 'Repetir'; }
async function stIniciar(ej) {
  cancelarSt(); st = { fase: 'nota', ej }; $('#stNota').textContent = 'Ejercicio: ' + etiquetaEj(ej); $('#cron').textContent = '0,0 s'; $('#stVivo').textContent = '';
  $$('#p-stemple .nbtns .btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ej === ej.tipo && (+b.dataset.m || 0) === (ej.m || 0))));
  if ($('#stManual').checked) { if (ej.m) { const a = audio(); tono(ej.m, a.currentTime + 0.05, 2.5); } st.fase = 'listo'; stEstado('Modo manual: toca «Iniciar» al empezar y «Detener» al terminar.'); stBotones(); return; }
  if (!(await micOn())) { st.fase = 'idle'; stBotones(); return; }
  const armar = () => { if (st.ej !== ej || st.fase === 'idle') return; st.seg = new Segmentador({ tipo: ej.tipo === 'sss' ? 'aire' : 'voz', minOn: 0.15, maxPausa: 0.35 }); st.fase = 'espera'; stEstado('Te escucho: empieza cuando quieras', true); stT = setTimeout(() => { if (st.fase === 'espera') { st.fase = 'idle'; stEstado('No escuché nada en 20 s. Toca el ejercicio otra vez.'); stBotones(); } }, 20000); stBotones(); };
  if (ej.tipo !== 'sss') { const a = audio(); tono(ej.m, a.currentTime + 0.05, 2.5); stEstado('Escucha la nota e inhala…'); stT = setTimeout(armar, 2650); }
  else { Mic.silHasta = audio().currentTime + 0.3; armar(); }
  stBotones();
}
function cancelarSt() { clearTimeout(stT); clearInterval(st.man); st = { fase: 'idle', ej: st.ej }; stBotones(); }
Mic.oy.add(c => {
  if (st.fase !== 'espera' && st.fase !== 'sonando') return;
  if (c.sil) return;
  const r = st.seg.meter(c);
  if (r === 'inicio') { clearTimeout(stT); st.fase = 'sonando'; stEstado('Sonando… suave y sin aire', true); }
  if (st.fase === 'sonando') {
    $('#cron').textContent = d1(st.seg.dur) + ' s';
    if (c.voz && st.ej.m) { const k = (c.m - st.ej.m) * 100; $('#stVivo').textContent = `${nota(c.m)} · ${Math.abs(k) > 50 ? 'lejos de ' + nota(st.ej.m) : firm(k) + ' cents'}`; }
  }
  if (r === 'fin') stFin();
});
function stFin() {
  const s = st.seg, ej = st.ej, dur = s.dur, v = s.cuadros.filter(c => c.voz);
  const reg = { tipo: ej.tipo, nota: ej.m ? nota(ej.m) : '', s: Math.round(dur * 10) / 10 };
  let txt = `Listo: ${d1(dur)} s`;
  if (ej.m && v.length) {
    const med = mediana(v.map(c => c.m)), c = (med - ej.m) * 100, inn = v.filter(q => Math.abs((q.m - ej.m) * 100) <= 25).length / v.length;
    reg.c = Math.round(c); reg.in = Math.round(inn * 100) / 100;
    txt += Math.abs(c) > 100 ? ` · cantaste cerca de ${nota(med)} (objetivo ${nota(ej.m)})` : ` · centro ${firm(c)} c · ${Math.round(inn * 100)} % dentro de ±25 c`;
  }
  if (dur >= S.meta) txt += ' · ¡meta alcanzada!';
  $('#cron').textContent = d1(dur) + ' s';
  hoy().stemple.push(reg); guardarH(); pintarInts();
  st.fase = 'listo'; stEstado(txt); $('#stVivo').textContent = ''; stBotones();
}
$('#p-stemple').addEventListener('click', e => {
  const b = e.target.closest('[data-ej]'); if (b) stIniciar({ tipo: b.dataset.ej, m: +b.dataset.m || null });
  if (e.target.id === 'borrarInt') { hoy().stemple.pop(); guardarH(); pintarInts(); }
});
$('#stOtra').onclick = () => {
  if (!$('#stManual').checked) { if (st.ej) stIniciar(st.ej); return; }
  if (st.fase !== 'manual') { st.fase = 'manual'; st.t0 = Date.now(); st.man = setInterval(() => $('#cron').textContent = d1((Date.now() - st.t0) / 1000) + ' s', 100); stEstado('Cronometrando…', true); }
  else { clearInterval(st.man); const s = (Date.now() - st.t0) / 1000; hoy().stemple.push({ tipo: st.ej.tipo, nota: st.ej.m ? nota(st.ej.m) : '', s: Math.round(s * 10) / 10, manual: true }); guardarH(); pintarInts(); st.fase = 'listo'; stEstado(`Listo: ${d1(s)} s`); }
  stBotones();
};
$('#stCancel').onclick = () => { cancelarSt(); stEstado('Cancelado.'); };
$('#stManual').onchange = () => { cancelarSt(); stEstado($('#stManual').checked ? 'Modo manual: elige el ejercicio.' : ''); };
$('#meta').onchange = () => { S.meta = Math.max(1, +$('#meta').value || 15); guardarS(); pintarInts(); };

// ---------- Sirenas: quiebres ----------
let sir = { fase: 'idle' }, sirT = null;
const sirEstado = (t, vivo) => { $('#sirEstado').textContent = t; $('#sirEstado').classList.toggle('vivo', !!vivo); };
const DIR = { sube: 'grave → agudo', baja: 'agudo → grave', ida: 'ida y vuelta' };
async function sirIniciar(dir) {
  clearTimeout(sirT); if (!(await micOn())) return;
  sir = { fase: 'espera', dir, seg: new Segmentador({ tipo: 'voz', minOn: 0.15, maxPausa: 0.45, maxDur: 30 }), n: 0 };
  sirEstado('Te escucho: desliza cuando quieras (' + DIR[dir] + ')', true); $('#sirCancel').disabled = false; $('#sirLista').innerHTML = '';
  sirT = setTimeout(() => { if (sir.fase === 'espera') { sir.fase = 'idle'; sirEstado('No escuché nada en 20 s.'); $('#sirCancel').disabled = true; } }, 20000);
}
Mic.oy.add(c => {
  if (sir.fase !== 'espera' && sir.fase !== 'sonando') return;
  if (c.sil) return;
  const r = sir.seg.meter(c);
  if (r === 'inicio') { clearTimeout(sirT); sir.fase = 'sonando'; sirEstado('Deslizando…', true); }
  if (sir.fase === 'sonando' && ++sir.n % 6 === 0) grafSirena(sir.seg.cuadros, [], sir.seg.t0);
  if (r === 'fin') {
    const q = quiebres(sir.seg.cuadros), t0 = sir.seg.t0;
    grafSirena(sir.seg.cuadros, q.lista, t0);
    $('#sirLista').innerHTML = q.lista.length ? q.lista.map(x => `<li>${x.tipo === 'salto' ? `Salto brusco de ${nota(x.de)} a ${nota(x.a)}` : `Corte de voz entre ${nota(x.de)} y ${nota(x.a)}`} <span class="mut">(a los ${d1(x.t - t0)} s)</span></li>`).join('') : '<li>Sin saltos bruscos ni cortes: deslizamiento continuo.</li>';
    sirEstado(`Listo: ${d1(sir.seg.dur)} s, de ${nota(q.lo)} a ${nota(q.hi)}${q.lista.length ? ` · ${q.lista.length} posible${q.lista.length > 1 ? 's' : ''} quiebre${q.lista.length > 1 ? 's' : ''}` : ''}`);
    if (!isNaN(q.lo)) { hoy().sirenas.push({ dir: sir.dir, lo: nota(q.lo), hi: nota(q.hi), quiebres: q.lista.map(x => ({ t: Math.round((x.t - t0) * 10) / 10, de: nota(x.de), a: nota(x.a), tipo: x.tipo })) }); guardarH(); }
    sir.fase = 'idle'; $('#sirCancel').disabled = true;
  }
});
$('#p-sirena').addEventListener('click', e => { const b = e.target.closest('[data-sir]'); if (b) sirIniciar(b.dataset.sir); });
$('#sirCancel').onclick = () => { clearTimeout(sirT); sir.fase = 'idle'; sirEstado('Cancelado.'); $('#sirCancel').disabled = true; };
$('#sirModelo').onclick = () => { parar(); const a = audio(), b = BASE[S.voz].sirena; tono(b, a.currentTime + 0.05, 6, [[b + 12, 3], [b, 6]]); };
const natur = [0, 2, 4, 5, 7, 9, 11];
function grafSirena(cuadros, lista, t0) {
  const s = $('#sirSvg'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const v = cuadros.filter(c => c.voz); if (!v.length) { s.innerHTML = ''; return; }
  const L = 46, R = 10, T = 12, B = 26; let lo = Infinity, hi = -Infinity; v.forEach(c => { lo = Math.min(lo, c.m); hi = Math.max(hi, c.m); });
  lo = Math.floor(lo) - 1; hi = Math.ceil(hi) + 1; if (hi - lo < 8) { const c = (hi + lo) / 2; lo = Math.floor(c - 4); hi = Math.ceil(c + 4); }
  const dur = Math.max(1, cuadros[cuadros.length - 1].t - t0), X = t => L + (t - t0) / dur * (W - L - R), Y = m => T + (hi - m) / (hi - lo) * (H - T - B);
  let g = '';
  for (let m = lo; m <= hi; m++) { const y = Y(m); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)"/>`; if (hi - lo <= 14 || natur.includes(((m % 12) + 12) % 12)) g += `<text x="${L - 6}" y="${y + 4}" text-anchor="end">${nota(m)}</text>`; }
  const st2 = dur > 10 ? 2 : 1; for (let t = 0; t <= dur; t += st2) g += `<text x="${X(t0 + t)}" y="${H - 7}" text-anchor="middle">${t}s</text>`;
  let d = '', prev = null; for (const c of v) { d += (prev && c.t - prev.t < 0.07 ? 'L' : 'M') + X(c.t).toFixed(1) + ' ' + Y(c.m).toFixed(1); prev = c; }
  g += `<path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  lista.forEach(q => { const x = X(q.t); g += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" stroke="var(--off)" stroke-width="3" opacity=".8"/><text x="${clamp(x, L + 30, W - 40)}" y="${T + 12}" text-anchor="middle" style="fill:var(--off);font-weight:600">${nota((q.de + q.a) / 2)}</text>`; });
  s.innerHTML = g;
}

// ---------- Messa di voce ----------
let msM = BASE[S.voz].messa, ms = { fase: 'idle' }, msT = null;
const msEstado = (t, vivo) => { $('#msEstado').textContent = t; $('#msEstado').classList.toggle('vivo', !!vivo); };
function pintarMessa() { $('#msNota').textContent = nota(msM); }
$('#msSube').onclick = () => { msM = clamp(msM + 1, 36, 84); pintarMessa(); };
$('#msBaja').onclick = () => { msM = clamp(msM - 1, 36, 84); pintarMessa(); };
$('#msGo').onclick = async () => {
  clearTimeout(msT); if (!(await micOn())) return;
  const a = audio(); tono(msM, a.currentTime + 0.05, 1.5); ms = { fase: 'nota', m: msM, n: 0 }; msEstado('Escucha la nota e inhala…'); $('#msCancel').disabled = false;
  ['#msCen', '#msDin', '#msDer', '#msPico'].forEach(s => $(s).textContent = '–'); $('#msT1').className = 'tile';
  msT = setTimeout(() => {
    if (ms.fase !== 'nota') return;
    ms.fase = 'espera'; ms.seg = new Segmentador({ tipo: 'voz', minOn: 0.15, maxPausa: 0.4, maxDur: 40 }); msEstado('Empieza suave cuando quieras', true);
    msT = setTimeout(() => { if (ms.fase === 'espera') { ms.fase = 'idle'; msEstado('No escuché nada en 20 s.'); $('#msCancel').disabled = true; } }, 20000);
  }, 1650);
};
$('#msCancel').onclick = () => { clearTimeout(msT); ms.fase = 'idle'; msEstado('Cancelado.'); $('#msCancel').disabled = true; };
Mic.oy.add(c => {
  if (ms.fase !== 'espera' && ms.fase !== 'sonando') return;
  if (c.sil) return;
  const r = ms.seg.meter(c);
  if (r === 'inicio') { clearTimeout(msT); ms.fase = 'sonando'; }
  if (ms.fase === 'sonando') {
    const obj = +$('#msDur').value, dur = ms.seg.dur;
    msEstado(dur < obj * 0.4 ? `Crece poco a poco… ${d1(dur)} s` : dur < obj * 0.6 ? `En el punto medio… ${d1(dur)} s` : dur < obj ? `Vuelve a suave… ${d1(dur)} s` : `Cierra suave cuando quieras · ${d1(dur)} s`, true);
    if (++ms.n % 5 === 0) grafMessa(ms.seg.cuadros, ms.m, ms.seg.t0);
  }
  if (r === 'fin') msFin();
});
function suav(a, w) { return a.map((_, i) => { const s = a.slice(Math.max(0, i - w), i + w + 1); return s.reduce((p, q) => p + q, 0) / s.length; }); }
function msFin() {
  const s = ms.seg, v = s.cuadros.filter(c => c.voz), m = ms.m; grafMessa(s.cuadros, m, s.t0);
  ms.fase = 'idle'; $('#msCancel').disabled = true;
  if (v.length < 25) { msEstado('Muy corto para analizar. Inténtalo de nuevo.'); return; }
  const cs = v.map(c => centsOct(c.m, m)), dbs = suav(v.map(c => c.db), 7), n = v.length, q = Math.max(3, Math.floor(n * 0.15));
  const cen = mediana(cs), ini = mediana(dbs.slice(0, q)), finv = mediana(dbs.slice(-q)); let pk = 0; dbs.forEach((x, i) => { if (x > dbs[pk]) pk = i; });
  const ord = dbs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), cuarto = Math.max(3, Math.floor(n / 4));
  const suaveC = mediana(ord.slice(0, cuarto).map(x => cs[x[1]])), fuerteC = mediana(ord.slice(-cuarto).map(x => cs[x[1]]));
  const din = dbs[pk] - ini, ret = dbs[pk] - finv, der = fuerteC - suaveC, pos = (v[pk].t - s.t0) / s.dur;
  $('#msCen').textContent = firm(cen) + ' c'; $('#msT1').className = 'tile ' + (Math.abs(cen) <= 15 ? 'ok' : 'no');
  $('#msDin').textContent = `+${Math.round(din)} / −${Math.round(ret)} dB`;
  $('#msDer').textContent = firm(der) + ' c';
  $('#msPico').textContent = Math.round(pos * 100) + ' %';
  msEstado(`Listo: ${d1(s.dur)} s en ${nota(m)}. ${Math.abs(cen) <= 15 ? 'Centro dentro de ±15 c.' : 'Centro fuera de ±15 c.'} ${Math.abs(der) > 20 ? (der > 0 ? 'Al crecer subiste de tono.' : 'Al crecer bajaste de tono.') : 'La afinación se mantuvo al crecer.'}`);
  hoy().messa.push({ nota: nota(m), dur: Math.round(s.dur * 10) / 10, cen: Math.round(cen), din: Math.round(din), ret: Math.round(ret), der: Math.round(der), pico: Math.round(pos * 100) }); guardarH();
}
function grafMessa(cuadros, m, t0) {
  const s = $('#msSvg'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const v = cuadros.filter(c => c.voz), obj = +$('#msDur').value; if (!v.length) { s.innerHTML = ''; return; }
  const L = 42, R = 42, T = 12, B = 26, dur = Math.max(obj, v[v.length - 1].t - t0) + 0.5;
  const X = t => L + (t - t0) / dur * (W - L - R), Yc = c => T + (50 - clamp(c, -50, 50)) / 100 * (H - T - B);
  const dbs = suav(v.map(c => c.db), 7), mx = Math.max(...dbs), Yd = d => T + (0 - clamp(d - mx, -30, 0)) / 30 * (H - T - B);
  let g = `<rect x="${L}" y="${Yc(15)}" width="${W - L - R}" height="${Yc(-15) - Yc(15)}" fill="var(--ok)" opacity=".1"/>`;
  [-50, -25, 0, 25, 50].forEach(c => { g += `<line x1="${L}" x2="${W - R}" y1="${Yc(c)}" y2="${Yc(c)}" stroke="var(--line)"/><text x="${L - 6}" y="${Yc(c) + 4}" text-anchor="end">${c > 0 ? '+' + c : c}</text>`; });
  [0, -10, -20, -30].forEach(d => { g += `<text x="${W - R + 6}" y="${Yd(mx + d) + 4}">${d}</text>`; });
  for (let t = 0; t <= dur; t += 2) g += `<text x="${X(t0 + t)}" y="${H - 7}" text-anchor="middle">${t}s</text>`;
  let pc = '', pd = '', prev = null;
  v.forEach((c, i) => { const k = prev && c.t - prev.t < 0.07 ? 'L' : 'M'; pc += k + X(c.t).toFixed(1) + ' ' + Yc(centsOct(c.m, m)).toFixed(1); pd += k + X(c.t).toFixed(1) + ' ' + Yd(dbs[i]).toFixed(1); prev = c; });
  g += `<path d="${pd}" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linejoin="round"/><path d="${pc}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>`;
  s.innerHTML = g;
}

// ---------- Rango ----------
let rg = { on: false, lo: null, hi: null, ven: [] };
const RKB = teclado($('#rgKb'), m => { const a = audio(); tono(m, a.currentTime + 0.02, 1.2); });
function pintarRango() {
  $('#rgLo').textContent = rg.lo == null ? '–' : nota(rg.lo); $('#rgHi').textContent = rg.hi == null ? '–' : nota(rg.hi);
  $('#rgSpan').textContent = rg.lo == null ? '–' : (rg.hi - rg.lo) + ' semitonos';
  const set = []; if (rg.lo != null) for (let m = rg.lo; m <= rg.hi; m++) set.push(m); RKB.clase('rg', set);
  $('#rgGuardar').disabled = rg.lo == null || rg.lo === rg.hi;
}
$('#rgGo').onclick = async () => {
  if (rg.on) { rg.on = false; $('#rgGo').textContent = 'Empezar a medir'; $('#rgAhora').textContent = '–'; RKB.clase('canta', []); return; }
  if (!(await micOn())) return; rg.on = true; rg.ven = []; $('#rgGo').textContent = 'Detener';
};
$('#rgReset').onclick = () => { rg.lo = rg.hi = null; rg.ven = []; pintarRango(); };
$('#rgGuardar').onclick = () => { hoy().rango = { lo: nota(rg.lo), hi: nota(rg.hi) }; guardarH(); aviso(`Rango guardado: ${nota(rg.lo)} a ${nota(rg.hi)}.`); };
Mic.oy.add(c => {
  if (!rg.on || c.sil) return;
  if (!c.voz) { rg.ven = []; return; }
  rg.ven.push(c.m); if (rg.ven.length > 20) rg.ven.shift();
  $('#rgAhora').textContent = nota(c.m); RKB.clase('canta', [Math.round(c.m)]);
  if (rg.ven.length >= 20) {
    const mn = Math.min(...rg.ven), mx = Math.max(...rg.ven);
    if (mx - mn <= 0.7) { const n = Math.round(mediana(rg.ven)); let cambio = false; if (rg.lo == null || n < rg.lo) { rg.lo = n; cambio = true; } if (rg.hi == null || n > rg.hi) { rg.hi = n; cambio = true; } if (cambio) { pintarRango(); RKB.centrar(n); } }
  }
});

// ---------- Analizar una grabación ----------
let arRes = null;
$('#archivo').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; $('#arEstado').textContent = 'Analizando…';
  try {
    const buf = await f.arrayBuffer(), a = audio(), ab = await new Promise((ok, ko) => { const p = a.decodeAudioData(buf, ok, ko); if (p && p.then) p.then(ok, ko); });
    setTimeout(() => {
      const c0 = ab.getChannelData(0), lim = Math.min(c0.length, ab.sampleRate * 180); let x = c0.subarray(0, lim);
      if (ab.numberOfChannels > 1) { const c1 = ab.getChannelData(1); x = new Float32Array(lim); for (let i = 0; i < lim; i++) x[i] = (c0[i] + c1[i]) / 2; }
      const cuadros = analizarArchivo(x, ab.sampleRate), v = cuadros.filter(c => c.voz);
      if (v.length < 10) { $('#arEstado').textContent = 'No encontré voz clara. Graba más cerca y sin música de fondo.'; return; }
      let best = 0, ini = null, ult = null; v.forEach(c => { if (ini == null || c.t - ult > 0.15) ini = c.t; ult = c.t; best = Math.max(best, c.t - ini + HOP_S); });
      const med = mediana(v.map(c => c.m)), er = v.map(c => (c.m - refDe(c.m)) * 100), dentro = er.filter(q => Math.abs(q) <= 25).length / er.length, dev = er.reduce((p, q) => p + Math.abs(q), 0) / er.length;
      const ref = objetivo != null ? objetivo : Math.round(med);
      arRes = { pct: dentro, seg: v.length * HOP_S };
      $('#arTmf').textContent = d1(best) + ' s'; $('#arCen').textContent = nota(med) + ' ' + firm((med - ref) * 100) + 'c'; $('#arIn').textContent = Math.round(dentro * 100) + ' %'; $('#arDev').textContent = Math.round(dev) + ' c';
      $('#arEstado').textContent = f.name + (ab.duration > 180 ? ' (primeros 3 minutos)' : ''); $('#arGuardar').disabled = false;
      grafArchivo(cuadros);
    }, 30);
  } catch (err) { $('#arEstado').textContent = 'No pude leer ese audio. Prueba con .m4a, .mp3 o .wav.'; }
};
$('#arGuardar').onclick = () => { if (!arRes) return; hoy().afin.push({ fuente: 'archivo', pct: Math.round(arRes.pct * 100) / 100, seg: Math.round(arRes.seg * 10) / 10 }); guardarH(); $('#arGuardar').disabled = true; aviso('Análisis guardado en el historial de hoy.'); };
function grafArchivo(cuadros) {
  const s = $('#arSvg'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  const v = cuadros.filter(c => c.voz); let lo = Infinity, hi = -Infinity; v.forEach(c => { lo = Math.min(lo, c.m); hi = Math.max(hi, c.m); });
  lo = Math.floor(lo) - 1; hi = Math.ceil(hi) + 1; if (hi - lo < 6) { const c = (hi + lo) / 2; lo = Math.floor(c - 3); hi = Math.ceil(c + 3); }
  const L = 46, R = 10, T = 12, B = 26, dur = cuadros[cuadros.length - 1].t || 1, X = t => L + t / dur * (W - L - R), Y = m => T + (hi - m) / (hi - lo) * (H - T - B);
  let g = ''; for (let m = lo; m <= hi; m++) { const y = Y(m); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)"/>`; if (hi - lo <= 14 || natur.includes(((m % 12) + 12) % 12)) g += `<text x="${L - 6}" y="${y + 4}" text-anchor="end">${nota(m)}</text>`; }
  const stp = dur > 60 ? 10 : dur > 20 ? 5 : dur > 8 ? 2 : 1; for (let t = 0; t <= dur; t += stp) g += `<text x="${X(t)}" y="${H - 7}" text-anchor="middle">${t}s</text>`;
  const k = Math.max(1, Math.ceil(v.length / 1500)); for (let i = 0; i < v.length; i += k) { const c = v[i], ok = Math.abs((c.m - refDe(c.m)) * 100) <= 25; g += `<circle cx="${X(c.t).toFixed(1)}" cy="${Y(c.m).toFixed(1)}" r="2.2" fill="var(--${ok ? 'ok' : 'off'})"/>`; }
  s.innerHTML = g;
}

// ---------- Historial y bitácora ----------
const best = (d, t) => { const a = (d.stemple || []).filter(x => x.tipo === t).map(x => x.s); return a.length ? Math.max(...a) : null; };
function afinDia(d) {
  const a = (d.afin || []).filter(x => x.seg > 0); if (a.length) { const tot = a.reduce((p, x) => p + x.seg, 0); return a.reduce((p, x) => p + x.pct * x.seg, 0) / tot; }
  const e = d.escalas || []; if (e.length) { const n = e.reduce((p, x) => p + x.n, 0); return e.reduce((p, x) => p + x.ok, 0) / n; }
  return null;
}
function notasAuto(d) {
  const t = [];
  (d.sirenas || []).forEach(s => { if (s.quiebres.length) t.push(`Sirena ${DIR[s.dir] || ''}: ${s.quiebres.map(q => (q.tipo === 'salto' ? 'salto ' : 'corte ') + q.de + '→' + q.a).join(', ')}`); });
  const e = d.escalas || []; if (e.length) { const n = e.reduce((p, x) => p + x.n, 0), ok = e.reduce((p, x) => p + x.ok, 0); t.push(`Escalas eco: ${Math.round(100 * ok / n)} % de ${n} notas`); }
  (d.messa || []).slice(-2).forEach(m => t.push(`Messa ${m.nota}: centro ${firm(m.cen)} c, +${m.din} dB, deriva ${firm(m.der)} c`));
  if ((d.afin || []).length && e.length) t.push('Afinación de tomas del afinador');
  return t.join('. ');
}
function fila(d) {
  const num = x => x == null || isNaN(x) ? '' : String(Math.round(x * 10) / 10).replace('.', S.dec);
  const lim = s => String(s ?? '').replace(/[\t\r\n]+/g, ' ').trim();
  const q = (d.sirenas || []).length ? ((d.sirenas.some(s => s.quiebres.length)) ? 'Sí' : 'No') : '';
  const af = afinDia(d);
  const notas = [d.notas, notasAuto(d)].filter(Boolean).join('. ');
  return [d.fecha, d.nivel, d.sesion, d.minutos || '', num(best(d, 'i')), num(best(d, 'ol')), num(best(d, 'sss')), d.rango ? d.rango.lo : '', d.rango ? d.rango.hi : '', q, af == null ? '' : Math.round(af * 100) + '%', d.esfuerzo ?? '', d.molestia ?? '', notas].map(lim);
}
const COLS = ['Fecha', 'Nivel', 'Sesión', 'Minutos', 'TMF «i» (s)', 'TMF «ol» mejor (s)', 'Siseo (s)', 'Nota más grave', 'Nota más aguda', 'Quiebres', 'Afinación ±25c (%)', 'Esfuerzo 0–10', 'Molestia o ronquera 0–10', 'Notas'];
const fechaBonita = k => { const [y, m, d] = k.split('-'); return `${+d}/${+m}/${y}`; };
function pintarHist() {
  const d = hoy(); $('#hoyTit').textContent = 'Hoy, ' + fechaBonita(d.fecha);
  $('#esfuerzo').value = d.esfuerzo ?? ''; $('#molestia2').value = d.molestia ?? ''; $('#notasHoy').value = d.notas || ''; $('#dec').value = S.dec;
  const f = fila(d), tile = (v, l) => `<div class="tile"><b>${v || '–'}</b><span>${l}</span></div>`;
  $('#hoyTiles').innerHTML = tile(f[3] && f[3] + ' min', 'Minutos de rutina') + tile(f[4] && f[4] + ' s', 'TMF «i»') + tile(f[5] && f[5] + ' s', 'TMF «ol» mejor') + tile(f[6] && f[6] + ' s', 'Siseo') + tile(f[7] && f[7] + '–' + f[8], 'Rango') + tile(f[9], 'Quiebres') + tile(f[10], 'Afinación ±25 c') + tile((d.messa || []).length ? firm(d.messa[d.messa.length - 1].cen) + ' c' : '', 'Messa: centro');
  $('#filaTxt').value = f.join('\t');
  const ks = Object.keys(H.dias).sort().reverse().filter(k => k !== d.fecha);
  $('#dias').innerHTML = ks.length ? ks.slice(0, 60).map(k => { const x = H.dias[k], r = fila(x); return `<li><b>${fechaBonita(k)}</b> · Nivel ${x.nivel} · ${x.sesion || '–'}${r[3] ? ' · ' + r[3] + ' min' : ''}${r[4] ? ' · «i» ' + r[4] + ' s' : ''}${r[10] ? ' · afinación ' + r[10] : ''} <button class="btn" data-copia="${k}" style="min-height:36px;margin-left:6px">Copiar fila</button></li>`; }).join('') : '<li class="mut">Aún no hay días anteriores.</li>';
}
async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); aviso('Fila copiada. Pégala en la columna Fecha de una fila vacía de la bitácora.'); }
  catch (e) { const t = $('#filaTxt'); t.value = txt; t.focus(); t.select(); aviso('Selecciona el texto de abajo y cópialo.'); }
}
$('#copiarFila').onclick = () => { pintarHist(); copiar($('#filaTxt').value); };
$('#dias').onclick = e => { const b = e.target.closest('[data-copia]'); if (b) copiar(fila(H.dias[b.dataset.copia]).join('\t')); };
$('#esfuerzo').onchange = e => { hoy().esfuerzo = e.target.value === '' ? null : +e.target.value; guardarH(); pintarHist(); };
$('#notasHoy').onchange = e => { hoy().notas = e.target.value; guardarH(); pintarHist(); };
$('#dec').onchange = e => { S.dec = e.target.value; guardarS(); pintarHist(); };
function descargar(nombre, txt, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nombre; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
$('#expJson').onclick = () => descargar(`estudio-vocal-copia-${hoyK()}.json`, JSON.stringify({ app: 'estudio-vocal', version: VERSION, ajustes: S, historial: H }, null, 1), 'application/json');
$('#expCsv').onclick = () => { const sep = S.dec === ',' ? ';' : ',', q = s => /[";,\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; const filas = [COLS, ...Object.keys(H.dias).sort().map(k => fila(H.dias[k]))]; descargar(`estudio-vocal-${hoyK()}.csv`, '﻿' + filas.map(r => r.map(q).join(sep)).join('\r\n'), 'text/csv'); };
$('#impJson').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const j = JSON.parse(await f.text()); const dias = j.historial && j.historial.dias; if (!dias) throw 0; const n = Object.keys(dias).length; Object.keys(dias).forEach(k => { if (!H.dias[k]) H.dias[k] = dias[k]; }); guardarH(); pintarHist(); aviso(`Copia restaurada: ${n} días leídos (los días que ya tenías no se tocaron).`); }
  catch (err) { aviso('Ese archivo no es una copia del Estudio vocal.'); }
  e.target.value = '';
};
$('#borrarTodo').onclick = () => { if (confirm('¿Borrar todo el historial de este teléfono? No se puede deshacer.')) { H = { dias: {} }; guardarH(); pintarHist(); irA(0); } };
function pintarPersist(ok) { $('#persist').textContent = ok === true ? 'El navegador marcó estos datos como persistentes.' : ok === false ? 'El navegador puede borrar estos datos si falta espacio: exporta copias.' : ''; }
if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p => pintarPersist(p ? true : undefined));

function cancelarTodo() {
  if (st.fase === 'espera' || st.fase === 'sonando' || st.fase === 'nota') { cancelarSt(); stEstado(''); }
  if (sir.fase !== 'idle') { sir.fase = 'idle'; sirEstado(''); $('#sirCancel').disabled = true; }
  if (ms.fase !== 'idle') { ms.fase = 'idle'; msEstado(''); $('#msCancel').disabled = true; }
  if (rg.on) $('#rgGo').click();
  if (ronda) parar();
}

// ---------- PWA: instalación y uso sin internet ----------
let promptInst = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInst = e; $('#instalar').hidden = false; });
$('#instalar').onclick = async () => { if (!promptInst) return; promptInst.prompt(); await promptInst.userChoice; promptInst = null; $('#instalar').hidden = true; };
window.addEventListener('appinstalled', () => { $('#instalar').hidden = true; });
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => { const nw = reg.installing; nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) aviso('Hay una versión nueva del Estudio vocal.', 'Actualizar', () => nw.postMessage('activar')); }); });
  }).catch(() => { });
  const habiaControl = !!navigator.serviceWorker.controller; let recargando = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargando || !habiaControl) return; recargando = true; location.reload(); });
}
$('#version').textContent = 'Versión ' + VERSION + '.';

// ---------- Inicio ----------
segs(); setRaiz(BASE[S.voz].cinco); pintarVfe(); pintarMessa(); pintarRango();
{ const h = hechos(), P = pasos(); const i = P.findIndex((_, k) => !h.has(k)); irA(i < 0 ? 0 : i); }
// Acceso para pruebas automáticas (no envía nada a ningún lado)
try { audio(); } catch (e) { } // empieza a cargar el piano en segundo plano
window.EV = { BUF, analizarArchivo, Mic, get st() { return st; }, get sir() { return sir; }, get ms() { return ms; }, get rg() { return rg; }, get H() { return H; }, get ronda() { return ronda; }, hoy, fila, irTab, micOn };
