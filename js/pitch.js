// Motor de análisis de voz. Todo corre en el teléfono: nada se envía a ningún servidor.
// Detección de tono: algoritmo YIN (de Cheveigné y Kawahara, JASA 2002).

export const NOM = ['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'];
export const nota = m => { const r = Math.round(m); return NOM[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };
export const hz = m => 440 * 2 ** ((m - 69) / 12);
export const aMidi = f => 69 + 12 * Math.log2(f / 440);
export const HOP_S = 0.02;      // un cuadro de análisis cada 20 ms
export const WIN_S = 0.04;      // ventana de 40 ms
export const FMIN = 65, FMAX = 1100;

// YIN sobre y[0 .. W+t1]. Devuelve {f, clar} o null.
export function yin(y, sr, d, r) {
  r = r || new Float32Array(d.length);
  const t0 = Math.max(2, Math.floor(sr / FMAX)), t1 = Math.ceil(sr / FMIN);
  const W = y.length - t1 - 2;
  if (W < 16) return null;
  let run = 0; d[0] = 1;
  for (let tau = 1; tau <= t1 + 1; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) { const q = y[j] - y[j + tau]; s += q * q; }
    r[tau] = s; run += s; d[tau] = run > 0 ? s * tau / run : 1;
  }
  let tau = -1;
  for (let k = t0; k < t1; k++) if (d[k] < 0.15) { while (k + 1 < t1 && d[k + 1] < d[k]) k++; tau = k; break; }
  if (tau < 0) { let b = t0; for (let k = t0; k < t1; k++) if (d[k] < d[b]) b = k; if (d[b] < 0.35) tau = b; }
  if (tau < 0) return null;
  const a0 = r[tau - 1], a1 = r[tau], a2 = r[tau + 1], den = a0 - 2 * a1 + a2;
  let tt = den > 0 ? tau + (a0 - a2) / (2 * den) : tau;
  if (Math.abs(tt - tau) > 1) tt = tau;
  return { f: sr / tt, clar: 1 - d[tau] };
}

// Rastreador en tiempo real: recibe muestras ya submuestreadas (~16 kHz) con su tiempo y produce cuadros.
// Cada cuadro: {t, m (nota MIDI con decimales o NaN), db (volumen relativo dBFS), voz (bool), act (bool: sonido sobre el ruido)}
export class Rastreador {
  constructor(sr) {
    this.sr = sr;
    this.hop = Math.round(sr * HOP_S);
    this.W = Math.round(sr * WIN_S);
    this.t1 = Math.ceil(sr / FMIN);
    this.L = this.W + this.t1 + 2;
    this.buf = new Float32Array(this.L * 4); this.n = 0;
    this.d = new Float32Array(this.t1 + 3); this.r = new Float32Array(this.t1 + 3);
    this.pend = 0; this.piso = null; this.inicio = []; this.ult = [];
    this.umbral = -60;
  }
  // x: Float32Array de muestras; tFin: tiempo (s) de la última muestra
  empujar(x, tFin, cb) {
    for (let i = 0; i < x.length; i++) {
      if (this.n === this.buf.length) { this.buf.copyWithin(0, this.buf.length - this.L); this.n = this.L; }
      this.buf[this.n++] = x[i];
      if (++this.pend >= this.hop && this.n >= this.L) {
        this.pend = 0;
        const t = tFin - (x.length - 1 - i) / this.sr - this.L / 2 / this.sr;
        cb(this.cuadro(this.buf.subarray(this.n - this.L, this.n), t));
      }
    }
  }
  cuadro(y, t) {
    let e = 0; const off = this.L - this.W;
    for (let j = off; j < this.L; j++) e += y[j] * y[j];
    const db = 10 * Math.log10(e / this.W + 1e-12);
    // piso de ruido: se calibra en el primer medio segundo, baja rápido y sube muy lento solo con cuadros cercanos al piso
    if (this.piso === null) {
      this.inicio.push(db);
      if (this.inicio.length >= 25) { const s = [...this.inicio].sort((a, b) => a - b); this.piso = s[s.length >> 1]; }
    } else if (db < this.piso) this.piso = this.piso * 0.7 + db * 0.3;
    else if (db < this.piso + 6) this.piso += 0.01;
    const piso = this.piso ?? Math.min(...this.inicio);
    this.umbral = Math.max(piso + 12, -66);
    const act = db > this.umbral;
    let m = NaN, voz = false;
    if (act) {
      const r = yin(y, this.sr, this.d, this.r);
      if (r && r.clar > 0.78 && r.f >= FMIN && r.f <= FMAX) { m = aMidi(r.f); voz = true; }
    }
    // mediana de 3 para quitar saltos de octava aislados
    this.ult.push(m); if (this.ult.length > 3) this.ult.shift();
    const v = this.ult.filter(q => !isNaN(q));
    let mm = m;
    if (!isNaN(m) && v.length === 3) { const s = [...v].sort((a, b) => a - b); mm = s[1]; }
    return { t, m: mm, db, voz, act };
  }
}

// Detecta inicio y fin de una emisión. tipo 'voz' (necesita tono) o 'aire' (siseo: basta el volumen).
export class Segmentador {
  constructor({ tipo = 'voz', minOn = 0.15, maxPausa = 0.35, maxDur = 120 } = {}) {
    Object.assign(this, { tipo, minOn, maxPausa, maxDur });
    this.estado = 'espera'; this.cuadros = []; this.cand = null; this.ultAct = null; this.pre = [];
  }
  activo(c) { return this.tipo === 'aire' ? c.act : c.voz; }
  // devuelve 'inicio', 'fin' o null
  meter(c) {
    const a = this.activo(c);
    if (this.estado === 'espera') {
      if (a) { if (!this.cand) this.cand = c.t; if (c.t - this.cand >= this.minOn - 1e-9) { this.estado = 'sonando'; this.t0 = this.cand; this.ultAct = c.t; this.cuadros = this.pre.filter(q => q.t >= this.t0); this.cuadros.push(c); return 'inicio'; } }
      else this.cand = null;
      this.pre = (this.pre || []).concat(c).slice(-20);
      return null;
    }
    if (this.estado === 'sonando') {
      this.cuadros.push(c);
      if (a) this.ultAct = c.t;
      if (c.t - this.ultAct >= this.maxPausa || c.t - this.t0 > this.maxDur) {
        this.estado = 'fin'; this.t1 = this.ultAct + HOP_S;
        this.cuadros = this.cuadros.filter(q => q.t <= this.ultAct);
        return 'fin';
      }
    }
    return null;
  }
  get dur() { return this.estado === 'sonando' ? (this.ultAct + HOP_S - this.t0) : this.estado === 'fin' ? this.t1 - this.t0 : 0; }
}

export const mediana = a => { const s = a.filter(x => !isNaN(x)).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : NaN; };
export const cents = (m, ref) => (m - ref) * 100;
// error en cents respecto a la nota objetivo, ignorando la octava (para el modo eco)
export const centsOct = (m, ref) => { let c = (m - ref) * 100; c = ((c % 1200) + 1200) % 1200; return c > 600 ? c - 1200 : c; };

// Quiebres en una sirena: saltos bruscos de tono o cortes breves de la voz
export function quiebres(cuadros) {
  const v = cuadros.filter(c => c.voz);
  if (v.length < 10) return { lista: [], lo: NaN, hi: NaN };
  // mediana móvil de 5 sobre los cuadros con voz
  const m = v.map((c, i) => mediana(v.slice(Math.max(0, i - 2), i + 3).map(q => q.m)));
  const tIni = v[0].t + 0.1, tFin = v[v.length - 1].t - 0.1, lista = [];
  for (let i = 1; i < v.length; i++) {
    const dt = v[i].t - v[i - 1].t, dm = m[i] - m[i - 1];
    if (v[i].t < tIni || v[i].t > tFin) continue;
    if (dt <= 0.05 && Math.abs(dm) > 1.0) lista.push({ t: v[i].t, de: m[i - 1], a: m[i], tipo: 'salto' });
    else if (dt > 0.05) lista.push({ t: v[i].t, de: m[i - 1], a: m[i], tipo: 'corte' });
  }
  const unidos = [];
  for (const q of lista) { const u = unidos[unidos.length - 1]; if (u && q.t - u.t < 0.15) { u.a = q.a; } else unidos.push({ ...q }); }
  let lo = Infinity, hi = -Infinity; m.forEach(x => { if (x < lo) lo = x; if (x > hi) hi = x; });
  return { lista: unidos, lo, hi };
}

// Análisis de un archivo completo (subido por el usuario)
export function analizarArchivo(x, sr) {
  const f = Math.max(1, Math.round(sr / 16000)), sr2 = sr / f, n = Math.floor(x.length / f), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < f; j++) s += x[i * f + j]; y[i] = s / f; }
  const R = new Rastreador(sr2), cuadros = [];
  R.piso = -90; // en archivos usamos un umbral relativo al máximo
  for (let s = 0; s < n; s += 4096) { const ch = y.subarray(s, Math.min(n, s + 4096)); R.empujar(ch, (s + ch.length - 1) / sr2, c => cuadros.push(c)); }
  let mx = -200; cuadros.forEach(c => { if (c.db > mx) mx = c.db; });
  cuadros.forEach(c => { if (c.db < mx - 24) { c.m = NaN; c.voz = false; } });
  return cuadros;
}
