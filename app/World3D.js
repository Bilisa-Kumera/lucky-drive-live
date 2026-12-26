'use client';
import { useEffect, useRef, useState } from 'react';
import { loadCarModel } from './model';

// Bruno-Simon-style playful 3D world hero: pastel island, car driving a ring road
// with idle physics feel (suspension bounce, body roll, hop on tap), floating
// tickets / coins / cones / trees / clouds / balloons. Scroll = camera journey,
// pointer = parallax, drag = orbit nudge, tap car = hop + spin boost.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

function ticketTexture(THREE, text, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  const r = 42; x.beginPath(); x.roundRect(6, 6, 500, 244, r); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 6; x.setLineDash([16, 14]);
  x.beginPath(); x.moveTo(150, 14); x.lineTo(150, 242); x.stroke(); x.setLineDash([]);
  x.fillStyle = fg; x.textAlign = 'center';
  x.font = '900 92px system-ui,sans-serif'; x.fillText('🎟', 78, 158);
  x.font = '900 74px system-ui,sans-serif'; x.fillText(text, 330, 128);
  x.font = '800 40px system-ui,sans-serif'; x.globalAlpha = .8; x.fillText('GECH EQUB', 330, 192);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function World3D() {
  const mountRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [beep, setBeep] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false, cleanup = null;
    const start = async () => {
      try {
        const THREE = await import('three');
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        if (disposed) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = innerWidth < 768;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.fog = new THREE.Fog(0xffe9c9, 18, 42);
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

        scene.add(new THREE.HemisphereLight(0xfff3d6, 0xffc9a3, 1.15));
        const sun = new THREE.DirectionalLight(0xffe2a8, 2.6); sun.position.set(6, 10, 4); scene.add(sun);
        const fill = new THREE.PointLight(0xffb3d9, 40, 40); fill.position.set(-8, 4, 6); scene.add(fill);

        const mat = (color, rough = .65, metal = 0) =>
          new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
        const world = new THREE.Group(); scene.add(world);

        // Pastel island + sandy rim + ring road with dashes
        const island = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.2, 1.1, 56), mat(0x9fe3b1, .9));
        island.position.y = -0.56; world.add(island);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(7.35, .22, 12, 72), mat(0xffe3ae, .8));
        rim.rotation.x = Math.PI / 2; rim.position.y = -0.02; world.add(rim);
        const road = new THREE.Mesh(new THREE.RingGeometry(2.75, 4.05, 72), mat(0x4a4458, .95));
        road.rotation.x = -Math.PI / 2; road.position.y = 0.012; world.add(road);
        const dashGeo = new THREE.BoxGeometry(.34, .02, .1);
        const dashMat = mat(0xfff6dd, .6);
        for (let i = 0; i < 36; i++) {
          const a = i / 36 * Math.PI * 2, d = new THREE.Mesh(dashGeo, dashMat);
          d.position.set(Math.cos(a) * 3.4, 0.03, Math.sin(a) * 3.4); d.rotation.y = -a; world.add(d);
        }
        // Centre podium + giant gold coin trophy
        const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, .5, 40), mat(0xffd166, .35, .55));
        podium.position.y = .25; world.add(podium);
        const trophy = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, .16, 44),
          new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: .95, roughness: .22, emissive: 0x6b4e00, emissiveIntensity: .35 }));
        trophy.rotation.x = Math.PI / 2; trophy.position.y = 2.0; world.add(trophy);
        const trophyRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, .07, 12, 48), mat(0xfff0b3, .3, .7));
        trophyRing.position.y = 2.0; world.add(trophyRing);

        // Trees, cones, clouds, balloons
        const trees = [];
        const trunkM = mat(0xb07a4f, .9), leafCols = [0x5ecf8a, 0xffb3d9, 0x7fd8c9, 0xffd166];
        [[-5.6, -2.6], [5.8, -3.2], [-6, 2.4], [6.1, 2.2], [0.4, -6.2], [-3.4, 5.6], [4.2, 5.4]].forEach(([x, z], i) => {
          const g = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.13, .18, .8, 10), trunkM); trunk.position.y = .4; g.add(trunk);
          const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 1), mat(leafCols[i % 4], .8));
          leaf.position.y = 1.35; leaf.scale.y = 1.15; g.add(leaf);
          const leaf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), mat(leafCols[(i + 1) % 4], .8));
          leaf2.position.set(.45, 1.05, .2); g.add(leaf2);
          g.position.set(x, 0, z); g.userData.phase = i * 1.3; world.add(g); trees.push(g);
        });
        const coneM = mat(0xff7a3c, .6), coneW = mat(0xffffff, .6);
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2 + .3, g = new THREE.Group();
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 18), coneM); c1.position.y = .28; g.add(c1);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, .13, 18), coneW); band.position.y = .3; g.add(band);
          const base = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .42), coneM); base.position.y = .025; g.add(base);
          const rr = i % 2 ? 4.35 : 2.45;
          g.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); world.add(g);
        }
        const clouds = [];
        const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92 });
        [[-7, 5.4, -6], [6.5, 6.2, -7], [0, 7.2, -9], [-9, 4.4, 2], [9, 5, 1]].forEach(([x, y, z], i) => {
          const g = new THREE.Group();
          [[0, 0, 0, 1], [.9, -.12, 0, .72], [-.9, -.15, .1, .66], [.3, .32, -.2, .6]].forEach(([cx, cy, cz, s]) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 16), cloudM);
            m.position.set(cx, cy, cz); m.scale.y = .62; g.add(m);
          });
          g.position.set(x, y, z); g.userData = { x, speed: .08 + i * .03 }; world.add(g); clouds.push(g);
        });
        const balloons = [];
        [0xff6b9d, 0x4ecdc4, 0xffd166].forEach((col, i) => {
          const g = new THREE.Group();
          const b = new THREE.Mesh(new THREE.SphereGeometry(.42, 22, 18), mat(col, .3));
          b.scale.y = 1.18; g.add(b);
          const knot = new THREE.Mesh(new THREE.ConeGeometry(.09, .16, 10), mat(col, .4));
          knot.position.y = -.55; knot.rotation.x = Math.PI; g.add(knot);
          const lineGeo = new THREE.BufferGeometry().setFromPoints(
            [new THREE.Vector3(0, -.6, 0), new THREE.Vector3(.12, -1.5, 0)]);
          g.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x8a7a5c })));
          g.position.set([-5.2, 5.6, -1.5][i], 3.4 + i * .5, [-4.5, -4, 5.8][i]);
          g.userData.phase = i * 2.1; world.add(g); balloons.push(g);
        });

        // Floating tickets + spinning coins
        const tickets = [];
        [['#4821', '#f5c542', '#3a2a00', -4.6, 2.9, 2.6], ['#7319', '#ff8fab', '#ffffff', 4.8, 3.4, 2.2],
         ['#2048', '#4ecdc4', '#ffffff', -3.2, 4.2, -4.6], ['#9156', '#a78bfa', '#ffffff', 3.6, 4.6, -4.2]].forEach(([txt, bg, fg, x, y, z], i) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .95),
            new THREE.MeshStandardMaterial({ map: ticketTexture(THREE, txt, bg, fg), side: THREE.DoubleSide, roughness: .5, transparent: true }));
          m.position.set(x, y, z); m.userData = { y, phase: i * 1.7 }; world.add(m); tickets.push(m);
        });
        const coins = [];
        const coinM = new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: .95, roughness: .2, emissive: 0x5c4300, emissiveIntensity: .4 });
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          const c = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .06, 26), coinM);
          c.rotation.x = Math.PI / 2;
          c.position.set(Math.cos(a) * 5.6, 1.1 + (i % 3) * .55, Math.sin(a) * 5.6);
          c.userData = { y: c.position.y, phase: i }; world.add(c); coins.push(c);
        }
        // Confetti sparkles
        const N = mobile ? 220 : 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
        const palette = [new THREE.Color(0xf5c542), new THREE.Color(0xff8fab), new THREE.Color(0x4ecdc4), new THREE.Color(0xa78bfa), new THREE.Color(0xffffff)];
        for (let i = 0; i < N; i++) {
          pos.set([(Math.random() - .5) * 20, Math.random() * 8, (Math.random() - .5) * 20], i * 3);
          const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3);
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const sparkles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .11, vertexColors: true, transparent: true, opacity: .9 }));
        world.add(sparkles);

        // The car — drives the ring road
        const proto = await loadCarModel();
        if (disposed) return;
        const carWrap = new THREE.Group(); world.add(carWrap);
        const car = proto.clone(true);
        const box = new THREE.Box3().setFromObject(car);
        const size = box.getSize(new THREE.Vector3());
        const s = 2.55 / Math.max(size.x, size.z);
        car.scale.setScalar(s); car.position.y = -box.min.y * s;
        car.traverse(o => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const cloned = mats.map(m => {
            if (!/body/i.test(m.name)) return m;
            const c = m.clone(); c.color.set('#f2b705'); c.metalness = .55; c.roughness = .3; return c;
          });
          o.material = Array.isArray(o.material) ? cloned : cloned[0];
        });
        // Model forward axis: length along Z in three.js ferrari; rotate so nose = +X travel dir handled per-frame
        carWrap.add(car);
        const blob = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32),
          new THREE.MeshBasicMaterial({ color: 0x3a2a4a, transparent: true, opacity: .28 }));
        blob.rotation.x = -Math.PI / 2; blob.position.y = .02; blob.scale.set(1, .55, 1); world.add(blob);
        setLoaded(true);

        // Interaction: pointer parallax, drag orbit, tap = hop + boost
        let px = 0, py = 0, dragYaw = 0, vel = 0, dragging = false, lastX = 0, downAt = 0, moved = 0;
        let hopV = 0, hopY = 0, boost = 0, scrollP = 0;
        const el = renderer.domElement;
        const down = e => { dragging = true; moved = 0; downAt = performance.now(); lastX = e.clientX; el.setPointerCapture?.(e.pointerId); el.style.cursor = 'grabbing'; };
        const move = e => {
          const r = mount.getBoundingClientRect();
          px = ((e.clientX - r.left) / r.width - .5) * 2;
          py = ((e.clientY - r.top) / r.height - .5) * 2;
          if (!dragging) return;
          const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
          dragYaw += dx * .006; vel = dx * .0006;
        };
        const up = () => {
          dragging = false; el.style.cursor = 'grab';
          if (performance.now() - downAt < 260 && moved < 8 && hopY <= 0.01) {
            hopV = 3.4; boost = 2.6; setBeep(b => b + 1); // tap the world: car hops + zooms
          }
        };
        el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        const onScroll = () => { scrollP = Math.min(1, Math.max(0, scrollY / (innerHeight * .85))); };
        addEventListener('scroll', onScroll, { passive: true }); onScroll();

        let distK = 1;
        const resize = () => {
          const w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h); camera.aspect = w / h;
          distK = camera.aspect < .75 ? 1.95 : camera.aspect < 1.1 ? 1.35 : 1;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(mount);
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .03 });
        io.observe(mount);

        let raf, t = 0, angle = .6, camYaw = 0, last = performance.now();
        const loop = now => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) { last = now; return; }
          const dt = Math.min(.05, (now - last) / 1000); last = now;
          t += dt;
          if (!dragging) { dragYaw += vel; vel *= .94; }
          boost = Math.max(0, boost - dt * 1.5);
          const speed = reduced ? 0 : .32 + boost * .55;
          angle += speed * dt;
          // Hop physics
          if (hopY > 0 || hopV > 0) { hopV -= 11 * dt; hopY = Math.max(0, hopY + hopV * dt); if (hopY === 0) hopV = 0; }
          const R = 3.4, cx = Math.cos(angle) * R, cz = Math.sin(angle) * R;
          const bounce = reduced ? 0 : Math.abs(Math.sin(t * 9)) * .035 * (1 + boost);
          carWrap.position.set(cx, bounce + hopY, cz);
          carWrap.rotation.y = -angle; // tangent heading
          car.rotation.z = reduced ? 0 : Math.sin(t * 9) * .012 - boost * .03; // suspension + lean
          car.rotation.x = hopY > 0 ? -hopV * .05 : Math.sin(t * 7.3) * .008;
          blob.position.set(cx, .02, cz); blob.rotation.z = angle;
          const bs = 1 - hopY * .28; blob.scale.set(bs, .55 * bs, 1);
          blob.material.opacity = .28 - hopY * .1;
          // World life
          trophy.rotation.z = t * .8; trophy.position.y = 2 + Math.sin(t * 1.6) * .12;
          trophyRing.rotation.y = t * .6; trophyRing.position.y = trophy.position.y;
          tickets.forEach(m => {
            m.position.y = m.userData.y + Math.sin(t * 1.3 + m.userData.phase) * .22;
            m.rotation.y = Math.sin(t * .7 + m.userData.phase) * .55;
            m.rotation.z = Math.sin(t * .9 + m.userData.phase) * .12;
          });
          coins.forEach(c => {
            c.rotation.z = t * 2.4 + c.userData.phase;
            c.position.y = c.userData.y + Math.sin(t * 1.8 + c.userData.phase) * .16;
          });
          trees.forEach(g => { g.rotation.z = Math.sin(t * 1.2 + g.userData.phase) * .035; });
          balloons.forEach(g => {
            g.position.y += Math.sin(t * .9 + g.userData.phase) * .0018;
            g.rotation.z = Math.sin(t * .8 + g.userData.phase) * .14;
          });
          clouds.forEach(g => {
            g.position.x += g.userData.speed * dt;
            if (g.position.x > 13) g.position.x = -13;
          });
          sparkles.rotation.y = t * .03;
          world.rotation.y = dragYaw * .35;
          // Scroll journey camera: orbit + descend + push-in, pointer parallax on top
          const targetYaw = .55 + scrollP * 2.5 + dragYaw;
          camYaw += (targetYaw - camYaw) * Math.min(1, dt * 3.2);
          const dist = (12.6 - scrollP * 3.4) * distK;
          const height = (6.4 - scrollP * 3.1) * (distK > 1.2 ? 1.12 : 1);
          camera.position.set(
            Math.sin(camYaw) * dist + px * .9,
            height - py * .8,
            Math.cos(camYaw) * dist);
          camera.lookAt(cx * .28, .75, cz * .28);
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(loop);

        cleanup = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
          removeEventListener('scroll', onScroll);
          el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
          scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : [m]).forEach(x => { x?.map?.dispose?.(); x?.dispose?.(); }); });
          pmrem.dispose(); renderer.dispose(); el.remove();
        };
      } catch (e) { console.error('[World3D] failed', e); if (!disposed) setFailed(true); }
    };
    start();
    return () => { disposed = true; cleanup?.(); };
  }, [attempt]);

  return (
    <div className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${BASE}/byd-atto1.png`} alt="BYD ATTO 1 prize car"
        className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[86%] max-w-[560px] pointer-events-none select-none"
        style={{ opacity: loaded && !failed ? 0 : 1, transition: 'opacity .9s ease', filter: 'drop-shadow(0 30px 30px rgba(90,50,0,.35))' }} />
      <div ref={mountRef} className="absolute inset-0" style={{ opacity: loaded ? 1 : 0, transition: 'opacity 1s ease' }} />
      {!loaded && !failed && (
        <span className="absolute top-4 left-4 z-[3] bg-white/80 backdrop-blur text-[#7a5a00] text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full pointer-events-none shadow">
          <span className="inline-block animate-spin mr-1.5">◐</span>BUILDING 3D WORLD…
        </span>
      )}
      {failed && (
        <button onClick={() => { setFailed(false); setLoaded(false); setAttempt(a => a + 1); }}
          className="absolute top-4 left-4 z-[4] bg-white/90 text-[#7a5a00] text-[11px] font-black tracking-widest px-3 py-2 rounded-full shadow">
          ◉ 3D UNAVAILABLE · TAP TO RETRY
        </button>
      )}
      {beep > 0 && (
        <span key={beep} className="beep-pop absolute z-[3] left-1/2 top-[30%] -translate-x-1/2 bg-[#2b2118] text-[#ffd166] font-black tracking-widest px-4 py-2 rounded-full shadow-xl pointer-events-none">
          BEEP BEEP! 🚗💨
        </span>
      )}
    </div>
  );
}
