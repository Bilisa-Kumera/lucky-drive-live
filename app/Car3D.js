'use client';
import { useEffect, useRef, useState } from 'react';
import { loadCarModel } from './model';

// Real 3D car hero (Three.js, starts immediately on mount). Model: three.js examples ferrari.glb
// (MIT-licensed three.js repo), self-hosted at /models/car.glb for reliability.
// Photo fallback stays visible until the model loads, and forever if WebGL fails.
const COLORS = [
  ['Pearl Cream', '#e8e0cc'], ['Gold', '#c9920e'], ['Midnight', '#101216'],
  ['Crimson', '#8f0f1d'], ['Emerald', '#0c5c46'], ['Ocean', '#14467c'],
];
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function Car3D() {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [color, setColor] = useState(COLORS[0][1]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false, cleanup = null, started = false;

    const start = async () => {
      if (started || disposed) return; started = true;
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        if (disposed) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = innerWidth < 768;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
        camera.position.set(4.6, 1.55, 5.4);

        // Gold showroom lights
        scene.add(new THREE.AmbientLight(0xffe9b0, 0.35));
        const key = new THREE.SpotLight(0xffd97a, 260, 40, 0.7, 0.55); key.position.set(4, 7, 3); scene.add(key);
        const rim = new THREE.PointLight(0xf5c542, 60, 30); rim.position.set(-6, 2.5, -4); scene.add(rim);
        const fill = new THREE.PointLight(0xbfd4ff, 18, 30); fill.position.set(-4, 3, 6); scene.add(fill);

        // Showroom floor: dark glossy disc + glowing gold ring (reflection is a mirrored clone under it)
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(4.4, 64),
          new THREE.MeshStandardMaterial({ color: 0x0b0906, metalness: 0.85, roughness: 0.32, transparent: true, opacity: 0.62 })
        );
        floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; scene.add(floor);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(3.55, 3.68, 96),
          new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; scene.add(ring);
        const ring2 = ring.clone();
        ring2.scale.setScalar(0.72); ring2.material = ring.material.clone(); ring2.material.opacity = 0.3; scene.add(ring2);

        const group = new THREE.Group(); scene.add(group);
        let bodyMats = [];
        const proto = await loadCarModel();
        if (disposed) return;
        const car = proto.clone(true);
        const box = new THREE.Box3().setFromObject(car);
        const size = box.getSize(new THREE.Vector3());
        const s = 4.9 / Math.max(size.x, size.z);
        car.scale.setScalar(s);
        car.position.y = -box.min.y * s;
        car.traverse(o => {
          if (o.isMesh) {
            o.castShadow = false;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            const cloned = mats.map(m => {
              if (!/body/i.test(m.name)) return m;
              const c = m.clone(); bodyMats.push(c); return c;
            });
            o.material = Array.isArray(o.material) ? cloned : cloned[0];
          }
        });
        bodyMats.forEach(m => { m.color.set(COLORS[0][1]); m.metalness = 0.85; m.roughness = 0.28; });
        group.add(car);
        // Mirrored reflection clone
        const refl = car.clone(true);
        refl.scale.y = -s; refl.position.y = box.min.y * s;
        refl.traverse(o => {
          if (o.isMesh) {
            o.material = (Array.isArray(o.material) ? o.material[0] : o.material).clone();
            o.material.transparent = true; o.material.opacity = 0.16; o.material.depthWrite = false;
            if (/body/i.test(o.material.name)) bodyMats.push(o.material);
          }
        });
        group.add(refl);
        apiRef.current = { setColor: hex => bodyMats.forEach(m => m.color.set(hex)) };
        setLoaded(true);

        // Drag rotate with inertia + auto-rotate + scroll parallax
        let rotY = -0.65, vel = 0, dragging = false, lastX = 0, idle = 999, parallax = 0;
        const el = renderer.domElement;
        const down = e => { dragging = true; idle = 0; lastX = e.clientX; el.setPointerCapture?.(e.pointerId); el.style.cursor = 'grabbing'; };
        const move = e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; rotY += dx * 0.009; vel = dx * 0.0009; };
        const up = () => { dragging = false; el.style.cursor = 'grab'; };
        el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        const onScroll = () => { parallax = Math.min(1, scrollY / 700); };
        addEventListener('scroll', onScroll, { passive: true }); onScroll();

        let distK = 1;
        const resize = () => {
          const w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h); camera.aspect = w / h; distK = camera.aspect < 1.15 ? 1.38 : camera.aspect < 1.5 ? 1.15 : 1; camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(mount);

        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
        io.observe(mount);

        let raf, t = 0;
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) return;
          t += 0.016;
          if (!dragging) {
            rotY += vel; vel *= 0.94;
            idle++;
            if (!reduced && idle > 110) rotY += 0.0055; // auto-rotate after ~2s idle
          }
          group.rotation.y = rotY;
          group.position.y = reduced ? 0 : Math.sin(t * 1.4) * 0.018; // gentle float
          camera.position.y = (1.55 + parallax * 1.15) * distK;        // scroll parallax
          camera.position.x = (4.6 - parallax * 0.9) * distK;
          camera.position.z = 5.4 * distK;
          camera.lookAt(0, 0.42, 0);
          ring.material.opacity = 0.65 + Math.sin(t * 2.2) * 0.25;
          renderer.render(scene, camera);
        };
        loop();

        cleanup = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
          removeEventListener('scroll', onScroll);
          el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
          scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : [m]).forEach(x => x?.dispose?.()); });
          pmrem.dispose(); renderer.dispose(); el.remove();
        };
      } catch (e) { console.error('[Car3D] failed', e); if (!disposed) setFailed(true); }
    };

    start(); // immediately — 3D must be visible on page load, no lazy delay
    return () => { disposed = true; cleanup?.(); };
  }, [attempt]);

  return (
    <div className="absolute inset-0">
      {/* Photo fallback / poster while 3D loads */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/byd-atto1.png`} alt="BYD ATTO 1 prize car" className="absolute inset-0 w-full h-full object-contain p-6 pb-24"
        style={{ opacity: loaded && !failed ? 0 : 1, transition: 'opacity .9s ease' }} />
      <div ref={mountRef} className="absolute inset-0" style={{ opacity: loaded ? 1 : 0, transition: 'opacity .9s ease' }} />
      {!loaded && !failed && (
        <span className="absolute top-4 left-4 z-[3] bg-black/60 backdrop-blur border border-[rgba(245,197,66,.5)] text-[#ffdf8a] text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full pointer-events-none">
          <span className="inline-block animate-spin mr-1.5">◐</span>3D CAR LOADING…
        </span>
      )}
      {failed && (
        <button onClick={() => { setFailed(false); setLoaded(false); setAttempt(a => a + 1); }}
          className="absolute top-4 left-4 z-[4] bg-black/70 backdrop-blur border border-[rgba(245,197,66,.6)] text-[#ffdf8a] text-[11px] font-black tracking-widest px-3 py-2 rounded-full">
          ◉ 3D UNAVAILABLE · TAP TO RETRY
        </button>
      )}
      {loaded && !failed && (
        <>
          <span className="absolute top-4 left-4 z-[3] bg-black/55 backdrop-blur border border-[rgba(245,197,66,.4)] text-[#ffdf8a] text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full pointer-events-none">◉ 3D · DRAG TO ROTATE</span>
          <div className="absolute z-[3] right-3 md:right-4 top-[62%] md:top-1/2 -translate-y-1/2 flex flex-col gap-1.5 md:gap-2" role="group" aria-label="Car colour">
            {COLORS.map(([name, hex]) => (
              <button key={hex} aria-label={name} title={name}
                onClick={() => { setColor(hex); apiRef.current?.setColor(hex); }}
                className="w-8 h-8 rounded-full border-2 shadow-lg transition hover:scale-110"
                style={{ background: `radial-gradient(circle at 32% 28%, #ffffff88, transparent 45%), ${hex}`, borderColor: color === hex ? '#f5c542' : 'rgba(255,255,255,.35)', transform: color === hex ? 'scale(1.18)' : undefined }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
