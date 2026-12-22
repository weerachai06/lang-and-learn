import { fromPcm16, OUTPUT_RATE } from "./pcm.ts";

/** Schedules reply chunks back to back. flush() silences them on barge-in. */
export function createPlayer(audio: AudioContext) {
  const playing = new Set<AudioBufferSourceNode>();
  let playAt = 0;
  // Everything audible passes through the analyser, so the waveform shows what is heard.
  const analyser = audio.createAnalyser();
  analyser.fftSize = 128;
  analyser.connect(audio.destination);
  return {
    analyser,
    speaking: () => playing.size > 0,
    play(data: ArrayBuffer) {
      const samples = fromPcm16(data);
      if (!samples.length) return;
      const buffer = audio.createBuffer(1, samples.length, OUTPUT_RATE);
      buffer.copyToChannel(samples, 0);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(analyser);
      source.onended = () => playing.delete(source);
      playAt = Math.max(playAt, audio.currentTime + 0.02);
      source.start(playAt);
      playAt += buffer.duration;
      playing.add(source);
    },
    flush() {
      playing.forEach((s) => s.stop());
      playing.clear();
      playAt = 0;
    },
  };
}
