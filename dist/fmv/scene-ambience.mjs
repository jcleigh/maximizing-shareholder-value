export function createSceneAmbience({ url, canPlay }) {
  let context;
  let bufferPromise;
  let source;

  function stop() {
    if (!source) return;
    source.stop();
    source.disconnect();
    source = undefined;
  }

  async function load() {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Scene ambience could not load");
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function update() {
    if (!canPlay()) {
      stop();
      return;
    }
    if (source) return;
    try {
      context ??= new AudioContext();
      // Resume during the interaction, before waiting for the audio file.
      const resumed = context.resume();
      bufferPromise ??= load().catch(error => {
        bufferPromise = undefined;
        throw error;
      });
      const [buffer] = await Promise.all([bufferPromise, resumed]);
      if (!canPlay() || source) return;
      const loop = context.createBufferSource();
      loop.buffer = buffer;
      loop.loop = true;
      loop.connect(context.destination);
      loop.start();
      source = loop;
    } catch {
      // Keep the scene usable if the browser blocks or cannot decode ambience.
    }
  }

  return { update, stop };
}
