'use client';
import { useEffect, useRef, useState } from 'react';
import { loadCarModel } from './model';

// Playful Bruno-Simon-style 3D car for cards + detail. Same self-hosted model as
// the hero, tinted per lottery round. Tap = spin boost + hop. Drag = rotate
// (detail only; cards keep touch scrolling/swiping). Photo fallback behind.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export default function MiniCar3D({ color = '#c9920e', label = '3D car', interactive = false, speed = 1 }) {
  const mountRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false, cleanup = null, started = false;

    const start = async () => {
      if (started || disposed) return; started = true;
      try {
        const THREE = await import('three');
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        if (disposed) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = innerWidth < 768;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.4 : 1.8));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        renderer.domElement.style.cssText = `position:absolute;inset:0;width:100%;height:100%;touch-action:${interactive ? 'pan-y' : 'pan-x pan-y'};cursor:${interactive ? 'grab' : 'pointer'}`;
        renderer.domElement.setAttribute('aria-label', label);
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

        scene.add(new THREE.AmbientLight(0xffe9b0, 0.4));
        const key = new THREE.SpotLight(0xffd97a, 220, 40, 0.75, 0.6); key.position.set(4, 7, 3); scene.add(key);
        const rim = new THREE.PointLight(0xf5c542, 55, 30); rim.position.set(-6, 2.5, -4); scene.add(rim);

        // Playful gold podium: disc + double ring
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(3.4, 56),
          new THREE.MeshStandardMaterial({ color: 0x0d0a05, metalness: 0.85, roughness: 0.3, transparent: true, opacity: 0.66 })
        );
        floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; scene.add(floor);
        const mkRing = (r, op) => {
          const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.1, 80),
            new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: op, side: THREE.DoubleSide }));
          m.rotation.x = -Math.PI / 2; m.position.y = 0.012; scene.add(m); return m;
        };
        const ring = mkRing(2.75, 0.85), ring2 = mkRing(2.0, 0.3);

        // Floating gold sparkles (Bruno-style confetti dust)
        const N = mobile ? 70 : 130;
        const pos = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const a = Math.random() * Math.PI * 2, r = 1.6 + Math.random() * 2.6;
          pos.set([Math.cos(a) * r, Math.random() * 2.2, Math.sin(a) * r], i * 3);
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const sparkles = new THREE.Points(pGeo, new THREE.PointsMaterial({
          color: 0xffd97a, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false,
        }));
        scene.add(sparkles);

        const group = new THREE.Group(); scene.add(group);
        const proto = await loadCarModel();
        if (disposed) return;
        const car = proto.clone(true);
        const box = new THREE.Box3().setFromObject(car);
        const size = box.getSize(new THREE.Vector3());
        const s = 4.6 / Math.max(size.x, size.z);
        car.scale.setScalar(s);
        car.position.y = -box.min.y * s;
        car.traverse(o => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const cloned = mats.map(m => {
            if (!/body/i.test(m.name)) return m;
            const c = m.clone(); c.color.set(color); c.metalness = 0.85; c.roughness = 0.26; return c;
          });
          o.material = Array.isArray(o.material) ? cloned : cloned[0];
        });
        group.add(car);
        // Soft mirrored reflection
        const refl = car.clone(true);
        refl.scale.y = -s; refl.position.y = box.min.y * s;
        refl.traverse(o => {
          if (!o.isMesh) return;
          o.material = (Array.isArray(o.material) ? o.material[0] : o.material).clone();
          o.material.transparent = true; o.material.opacity = 0.14; o.material.depthWrite = false;
        });
        group.add(refl);
        setLoaded(true);

        // Play: auto-spin, tap boost + hop, drag rotate (detail), hover spin-up
        let rotY = -0.65 + Math.random() * 0.4, vel = 0, hop = 0, dragging = false, lastX = 0, moved = 0;
        const el = renderer.domElement;
        const down = e => { dragging = true; moved = 0; lastX = e.clientX; if (interactive) el.setPointerCapture?.(e.pointerId); };
        const move = e => {
          if (!dragging || !interactive) return;
          const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
          rotY += dx * 0.01; vel = dx * 0.0012;
        };
        const up = () => {
          if (dragging && moved < 6) { vel += 0.22; hop = 1; } // tap: spin + hop
          dragging = false;
        };
        const enter = () => { if (!reduced) vel += 0.05; };
        el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        el.addEventListener('pointerenter', enter);

        let distK = 1;
        const resize = () => {
          const w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h); camera.aspect = w / h;
          distK = camera.aspect < 1.1 ? 1.42 : camera.aspect < 1.5 ? 1.18 : 1;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(mount);
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.04 });
        io.observe(mount);

        let raf, t = Math.random() * 10;
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) return;
          t += 0.016;
          if (!dragging || !interactive) {
            rotY += vel; vel *= 0.955;
            if (!reduced) rotY += 0.006 * speed; // cheerful constant spin
          }
          hop *= 0.92;
          group.rotation.y = rotY;
          group.rotation.z = reduced ? 0 : Math.sin(t * 2.1) * 0.012 + hop * Math.sin(t * 22) * 0.03; // playful wobble
          group.position.y = (reduced ? 0 : Math.abs(Math.sin(t * 1.7)) * 0.05) + hop * 0.16;          // bounce + hop
          sparkles.rotation.y = t * 0.12;
          sparkles.position.y = Math.sin(t * 0.9) * 0.08;
          ring.material.opacity = 0.6 + Math.sin(t * 2.6) * 0.3;
          ring2.scale.setScalar(1 + Math.sin(t * 2.6) * 0.03);
          camera.position.set(4.3 * distK, 1.5 * distK, 5.1 * distK);
          camera.lookAt(0, 0.4, 0);
          renderer.render(scene, camera);
        };
        loop();

        cleanup = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
          el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
          el.removeEventListener('pointerenter', enter);
          scene.traverse(o => { if (o.geometry && o.geometry !== pGeo) { /* shared model geometry: keep */ } });
          pGeo.dispose(); sparkles.material.dispose();
          floor.geometry.dispose(); ring.geometry.dispose(); ring2.geometry.dispose();
          pmrem.dispose(); renderer.dispose(); el.remove();
        };
      } catch (e) { console.error('[MiniCar3D] failed', e); if (!disposed) setFailed(true); }
    };

    start(); // immediately, no lazy delay
    return () => { disposed = true; cleanup?.(); };
  }, [color, interactive, label, speed, attempt]);

  return (
    <div className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/suv-hero.jpg`} alt={label} className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: loaded && !failed ? 0 : 1, transition: 'opacity .8s ease' }} />
      <div ref={mountRef} className="absolute inset-0" style={{ opacity: loaded ? 1 : 0, transition: 'opacity .8s ease' }} />
      {!loaded && !failed && (
        <span className="absolute bottom-2.5 left-2.5 z-[3] bg-black/60 backdrop-blur border border-[rgba(245,197,66,.5)] text-[#ffdf8a] text-[10px] font-black tracking-widest px-2.5 py-1 rounded-full pointer-events-none">
          <span className="inline-block animate-spin mr-1">◐</span>3D LOADING…
        </span>
      )}
      {failed && (
        <button onClick={() => { setFailed(false); setLoaded(false); setAttempt(a => a + 1); }}
          className="absolute bottom-2.5 left-2.5 z-[4] bg-black/70 backdrop-blur border border-[rgba(245,197,66,.6)] text-[#ffdf8a] text-[10px] font-black tracking-widest px-2.5 py-1.5 rounded-full">
          ◉ 3D RETRY
        </button>
      )}
      {loaded && !failed && (
        <span className="absolute bottom-2.5 left-2.5 z-[3] bg-black/55 backdrop-blur border border-[rgba(245,197,66,.4)] text-[#ffdf8a] text-[10px] font-black tracking-widest px-2.5 py-1 rounded-full pointer-events-none">
          ◉ 3D · {interactive ? 'DRAG TO ROTATE' : 'TAP TO SPIN'}
        </span>
      )}
    </div>
  );
}
