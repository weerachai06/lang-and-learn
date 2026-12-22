// Posts ~100 ms mic frames to the main thread.
class Capture extends AudioWorkletProcessor {
  buffer = new Float32Array(Math.round(sampleRate / 10));
  used = 0;
  process([input]) {
    const channel = input[0];
    if (!channel) return true;
    for (const sample of channel) {
      this.buffer[this.used++] = sample;
      if (this.used === this.buffer.length) {
        this.port.postMessage(this.buffer.slice());
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor("capture", Capture);
