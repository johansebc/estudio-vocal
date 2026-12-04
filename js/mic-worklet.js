// Recibe el audio del micrófono dentro del teléfono, lo submuestrea a ~24 kHz y lo pasa al hilo principal cada ~10 ms.
class Microfono extends AudioWorkletProcessor {
  constructor() {
    super();
    this.f = Math.max(1, Math.floor(sampleRate / 22000));
    this.len = Math.round(sampleRate / this.f * 0.01);
    this.out = new Float32Array(this.len);
    this.n = 0; this.acc = 0; this.k = 0;
    this.port.postMessage({ sr: sampleRate / this.f });
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.acc += ch[i];
      if (++this.k === this.f) {
        this.out[this.n++] = this.acc / this.f; this.acc = 0; this.k = 0;
        if (this.n === this.len) {
          const tFin = currentTime + (i + 1) / sampleRate;
          this.port.postMessage({ x: this.out, t: tFin }, [this.out.buffer]);
          this.out = new Float32Array(this.len); this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('microfono', Microfono);
