// Shared 3D car model loader — one download for hero + every card/detail car.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
let modelPromise = null;

export function loadCarModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
      const loader = new GLTFLoader();
      const draco = new DRACOLoader();
      draco.setDecoderPath(`${BASE}/draco/`);
      loader.setDRACOLoader(draco);
      return new Promise((res, rej) =>
        loader.load(`${BASE}/models/car.glb`, g => res(g.scene), undefined, rej));
    })();
    // Allow a retry if the first download fails (flaky mobile network)
    modelPromise.catch(() => { modelPromise = null; });
  }
  return modelPromise;
}
