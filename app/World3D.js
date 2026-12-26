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
  const keysRef = useRef({ left: false, right: false, gas: false, brake: false, hop: false, steer: 0, touch: 0 });
  const speedRef = useRef(null);
  const modeRef = useRef(null);
  const press = (k, v) => e => { e.preventDefault(); keysRef.current[k] = v; keysRef.current.touch = performance.now(); };
  const hopTap = e => { e.preventDefault(); keysRef.current.hop = true; keysRef.current.touch = performance.now(); };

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
        scene.fog = new THREE.Fog(0x050505, 16, 40);
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1409, .8));
        const sun = new THREE.DirectionalLight(0xffe2a8, 3.2); sun.position.set(6, 10, 4); scene.add(sun);
        const fill = new THREE.PointLight(0xf5c542, 55, 40); fill.position.set(-8, 4, 6); scene.add(fill);

        const mat = (color, rough = .65, metal = 0) =>
          new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
        const world = new THREE.Group(); scene.add(world);

        // Pastel island + sandy rim + ring road with dashes
        const island = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 7.2, 1.1, 56), mat(0x111114, .85));
        island.position.y = -0.56; world.add(island);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(8.55, .22, 12, 72), mat(0xf5c542, .35, .6));
        rim.rotation.x = Math.PI / 2; rim.position.y = -0.02; world.add(rim);
        const road = new THREE.Mesh(new THREE.RingGeometry(3.55, 5.55, 72), mat(0x1c1c20, .95));
        road.rotation.x = -Math.PI / 2; road.position.y = 0.012; world.add(road);
        const dashGeo = new THREE.BoxGeometry(.34, .02, .1);
        const dashMat = mat(0xfff6dd, .6);
        for (let i = 0; i < 36; i++) {
          const a = i / 36 * Math.PI * 2, d = new THREE.Mesh(dashGeo, dashMat);
          d.position.set(Math.cos(a) * 4.55, 0.03, Math.sin(a) * 4.55); d.rotation.y = -a; world.add(d);
        }
        // Centre podium + giant gold coin trophy
        const podium = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.15, .42, 40), mat(0xffd166, .35, .55));
        podium.position.y = .25; world.add(podium);
        const trophy = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .14, 44),
          new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: .95, roughness: .22, emissive: 0x6b4e00, emissiveIntensity: .35 }));
        trophy.rotation.x = Math.PI / 2; trophy.position.y = 1.45; world.add(trophy);
        const trophyRing = new THREE.Mesh(new THREE.TorusGeometry(.74, .06, 12, 48), mat(0xfff0b3, .3, .7));
        trophyRing.position.y = 1.45; world.add(trophyRing);

        // Trees, cones, clouds, balloons
        const trees = [];
        const trunkM = mat(0xb07a4f, .9), leafCols = [0x2a2a30, 0x3a3325, 0x222228, 0xf5c542];
        [[-6.6, -3.4], [6.8, -3.8], [-7.2, .6], [7.3, .4], [0.4, -7], [-5.4, -6], [5.6, -6.2]].forEach(([x, z], i) => {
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
        const cloudM = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 1, transparent: true, opacity: .85 });
        [[-7, 5.4, -6], [6.5, 6.2, -7], [0, 7.2, -9], [-9, 4.4, 2], [9, 5, 1]].forEach(([x, y, z], i) => {
          const g = new THREE.Group();
          [[0, 0, 0, 1], [.9, -.12, 0, .72], [-.9, -.15, .1, .66], [.3, .32, -.2, .6]].forEach(([cx, cy, cz, s]) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 16), cloudM);
            m.position.set(cx, cy, cz); m.scale.y = .62; g.add(m);
          });
          g.position.set(x, y, z); g.userData = { x, speed: .08 + i * .03 }; world.add(g); clouds.push(g);
        });
        const balloons = [];
        [0xf5c542, 0xffffff, 0x8a8a92].forEach((col, i) => {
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
        [['#4821', '#111114', '#f5c542', -6.4, 3.1, 1.8], ['#7319', '#1c1c20', '#ffffff', 6.5, 3.6, 1.6],
         ['#2048', '#111114', '#ffffff', -4.6, 4.5, -5.2], ['#9156', '#f5c542', '#111114', 4.8, 4.8, -5]].forEach(([txt, bg, fg, x, y, z], i) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.45, .73),
            new THREE.MeshStandardMaterial({ map: ticketTexture(THREE, txt, bg, fg), side: THREE.DoubleSide, roughness: .5, transparent: true }));
          m.position.set(x, y, z); m.userData = { y, phase: i * 1.7 }; world.add(m); tickets.push(m);
        });
        const coins = [];
        const coinM = new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: .95, roughness: .2, emissive: 0x5c4300, emissiveIntensity: .4 });
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          const c = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .06, 26), coinM);
          c.rotation.x = Math.PI / 2;
          c.position.set(Math.cos(a) * 6.7, 1.7 + (i % 3) * .6, Math.sin(a) * 6.7);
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
        const s = (mobile ? 3.55 : 4.35) / Math.max(size.x, size.z);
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
        const blob = new THREE.Mesh(new THREE.CircleGeometry(2.35, 32),
          new THREE.MeshBasicMaterial({ color: 0x3a2a4a, transparent: true, opacity: .28 }));
        blob.rotation.x = -Math.PI / 2; blob.position.y = .02; blob.scale.set(1, .55, 1); world.add(blob);
        setLoaded(true);

        // Interaction: YOU drive — drag steer, buttons, WASD/arrows, hop. Idle = autopilot.
        let px = 0, py = 0, dragging = false, lastX = 0, lastY = 0, downAt = 0, moved = 0;
        let hopV = 0, hopY = 0, boost = 0, scrollP = 0;
        const el = renderer.domElement;
        el.style.touchAction = 'pan-y';
        const down = e => { dragging = true; moved = 0; downAt = performance.now(); lastX = e.clientX; lastY = e.clientY; keysRef.current.touch = performance.now(); el.setPointerCapture?.(e.pointerId); el.style.cursor = 'grabbing'; };
        const move = e => {
          const r = mount.getBoundingClientRect();
          px = ((e.clientX - r.left) / r.width - .5) * 2;
          py = ((e.clientY - r.top) / r.height - .5) * 2;
          if (!dragging) return;
          const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
          moved += Math.abs(dx) + Math.abs(dy);
          keysRef.current.steer = Math.max(-1, Math.min(1, keysRef.current.steer + dx * .012));
          keysRef.current.gas = dy < -2; keysRef.current.brake = dy > 3;
          keysRef.current.touch = performance.now();
        };
        const up = () => {
          dragging = false; el.style.cursor = 'grab';
          keysRef.current.gas = false; keysRef.current.brake = false;
          if (performance.now() - downAt < 240 && moved < 8 && hopY <= 0.01) { hopV = 3.6; boost = 1.6; setBeep(b => b + 1); }
        };
        el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        const keyMap = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake' };
        const keyDown = e => {
          if (e.code === 'Space') { if (hopY <= 0.01) { hopV = 3.6; setBeep(b => b + 1); } keysRef.current.touch = performance.now(); return; }
          const k = keyMap[e.code]; if (!k) return;
          if (mount.getBoundingClientRect().bottom > 0 && scrollY < innerHeight) e.preventDefault();
          keysRef.current[k] = true; keysRef.current.touch = performance.now();
        };
        const keyUp = e => { const k = keyMap[e.code]; if (k) keysRef.current[k] = false; };
        addEventListener('keydown', keyDown); addEventListener('keyup', keyUp);
        const onScroll = () => { scrollP = Math.min(1, Math.max(0, scrollY / (innerHeight * .85))); };
        addEventListener('scroll', onScroll, { passive: true }); onScroll();

        let distK = 1;
        const resize = () => {
          const w = mount.clientWidth, h = mount.clientHeight;
          if (!w || !h) return;
          renderer.setSize(w, h); camera.aspect = w / h;
          distK = camera.aspect < .75 ? 1.45 : camera.aspect < 1.1 ? 1.18 : 1;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize); ro.observe(mount);
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .03 });
        io.observe(mount);

        let raf, t = 0, heading = Math.PI / 2, carX = 0, carZ = 4.55, velCar = 0, steerVis = 0, camPos = null, last = performance.now(), uiTick = 0;
        const loop = now => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) { last = now; return; }
          const dt = Math.min(.05, (now - last) / 1000); last = now;
          t += dt;
          const K = keysRef.current;
          if (K.hop) { K.hop = false; if (hopY <= 0.01) { hopV = 3.6; setBeep(b => b + 1); } }
          const idle = performance.now() - K.touch > 6000;
          const manual = !idle && (K.left || K.right || K.gas || K.brake || dragging || Math.abs(K.steer) > .05);
          boost = Math.max(0, boost - dt * 1.5);
          if (idle && !reduced) {
            // Autopilot: gentle ring-road cruise until you grab control
            const targetA = Math.atan2(carZ, carX) + dt * .22;
            carX = Math.cos(targetA) * 4.55; carZ = Math.sin(targetA) * 4.55;
            heading = Math.atan2(Math.cos(targetA), -Math.sin(targetA)) + Math.PI;
            velCar += (2.1 - velCar) * dt * 1.5; steerVis += (.35 - steerVis) * dt * 3;
          } else {
            const steerIn = (K.left ? 1 : 0) - (K.right ? 1 : 0) - K.steer;
            K.steer *= Math.pow(.12, dt); // drag steer springs back
            steerVis += (Math.max(-1, Math.min(1, steerIn)) - steerVis) * Math.min(1, dt * 10);
            if (K.gas) velCar += 7.5 * dt;
            if (K.brake) velCar -= (velCar > .4 ? 11 : 4.5) * dt;
            velCar -= velCar * .55 * dt; // rolling friction
            velCar = Math.max(-3.2, Math.min(8.5 + boost * 2, velCar));
            heading += steerVis * dt * (0.55 + Math.min(1, Math.abs(velCar) / 4) * 1.25) * (velCar < 0 ? -1 : 1);
            carX += Math.sin(heading) * velCar * dt;
            carZ += Math.cos(heading) * velCar * dt;
            const rr = Math.hypot(carX, carZ);
            if (rr > 7.3) { carX *= 7.3 / rr; carZ *= 7.3 / rr; velCar *= .55; } // island edge soft-stop
          }
          if (hopY > 0 || hopV > 0) { hopV -= 11 * dt; hopY = Math.max(0, hopY + hopV * dt); if (hopY === 0) hopV = 0; }
          const bounce = reduced ? 0 : Math.abs(Math.sin(t * 9)) * .03 * Math.min(1, Math.abs(velCar) / 3);
          carWrap.position.set(carX, bounce + hopY, carZ);
          carWrap.rotation.y = heading;
          car.rotation.z = steerVis * -.07 * Math.min(1, Math.abs(velCar) / 4);
          car.rotation.x = hopY > 0 ? -hopV * .045 : (K.gas ? -.025 : K.brake ? .03 : Math.sin(t * 7.3) * .006);
          blob.position.set(carX, .02, carZ); blob.rotation.z = -heading;
          const bs = 1 - hopY * .25; blob.scale.set(bs, .55 * bs, 1);
          blob.material.opacity = .3 - hopY * .1;
          if ((uiTick += dt) > .12) { uiTick = 0;
            if (speedRef.current) speedRef.current.textContent = Math.round(Math.abs(velCar) * 14) + ' km/h';
            if (modeRef.current) modeRef.current.textContent = idle ? '🤖 AUTO · grab controls!' : '🕹 YOU DRIVE';
          }
          // World life
          trophy.rotation.z = t * .8; trophy.position.y = 1.45 + Math.sin(t * 1.6) * .1;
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
          // Camera follows the car, close and low so it fills the frame
          const dist = (10.2 - scrollP * 1.6) * distK;
          const desired = new THREE.Vector3(
            carX * .62 + Math.sin(scrollP * 1.4) * 2.2 + px * .7,
            (4.6 - scrollP * 1.1) * (distK > 1.2 ? 1.15 : 1) - py * .5,
            carZ * .45 + dist);
          if (!camPos) camPos = desired.clone();
          camPos.lerp(desired, Math.min(1, dt * 3.4));
          camera.position.copy(camPos);
          camera.fov += ((38 + Math.min(9, Math.abs(velCar) * 1.1)) - camera.fov) * dt * 3;
          camera.updateProjectionMatrix();
          camera.lookAt(carX * .92, .85, carZ * .92);
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(loop);

        cleanup = () => {
          cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
          removeEventListener('scroll', onScroll); removeEventListener('keydown', keyDown); removeEventListener('keyup', keyUp);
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
        <span className="absolute top-[74px] left-4 z-[3] bg-black/70 backdrop-blur text-[#ffdf8a] border border-white/15 text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full pointer-events-none shadow">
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

      {/* Drive controls — touch + mouse */}
      <div className="absolute z-[5] inset-x-0 bottom-[248px] md:bottom-[158px] px-3 flex items-end justify-between pointer-events-none select-none">
        <div className="flex gap-2 pointer-events-auto">
          {[['left','◀'],['right','▶']].map(([k,icon]) => (
            <button key={k} aria-label={k} onPointerDown={press(k,true)} onPointerUp={press(k,false)} onPointerLeave={press(k,false)} onPointerCancel={press(k,false)} onContextMenu={e=>e.preventDefault()}
              className="w-14 h-14 md:w-[72px] md:h-[72px] rounded-full bg-[#2b2118]/85 backdrop-blur text-[#ffd166] text-2xl font-black shadow-[0_6px_0_rgba(0,0,0,.45)] active:translate-y-1 active:shadow-none border-2 border-[#ffd166]/60" style={{touchAction:'none'}}>{icon}</button>
          ))}
        </div>
        <div className="hidden sm:flex flex-col items-center gap-1 pointer-events-none">
          <span ref={modeRef} className="bg-black/70 backdrop-blur text-white/80 border border-white/15 text-[11px] font-black tracking-widest px-3 py-1.5 rounded-full shadow">🤖 AUTO · grab controls!</span>
          <span ref={speedRef} className="bg-[#2b2118]/85 text-[#ffd166] text-xs font-black px-3 py-1 rounded-full tabular-nums">0 km/h</span>
          <span className="text-white/60 text-[10px] font-black tracking-widest bg-black/50 border border-white/10 px-2 py-0.5 rounded-full">WASD / ARROWS · SPACE = HOP · DRAG = STEER</span>
        </div>
        <div className="flex gap-2 items-end pointer-events-auto">
          <button aria-label="hop" onPointerDown={hopTap} onContextMenu={e=>e.preventDefault()}
            className="w-14 h-14 rounded-full bg-white text-black text-xl font-black shadow-[0_6px_0_rgba(150,30,80,.5)] active:translate-y-1 active:shadow-none border-2 border-white/70" style={{touchAction:'none'}}>⤒</button>
          <button aria-label="brake" onPointerDown={press('brake',true)} onPointerUp={press('brake',false)} onPointerLeave={press('brake',false)} onPointerCancel={press('brake',false)} onContextMenu={e=>e.preventDefault()}
            className="w-14 h-14 md:w-[72px] md:h-[72px] rounded-full bg-[#c0392b]/90 backdrop-blur text-white text-[11px] font-black tracking-wider shadow-[0_6px_0_rgba(0,0,0,.45)] active:translate-y-1 active:shadow-none border-2 border-white/60" style={{touchAction:'none'}}>BRAKE</button>
          <button aria-label="accelerate" onPointerDown={press('gas',true)} onPointerUp={press('gas',false)} onPointerLeave={press('gas',false)} onPointerCancel={press('gas',false)} onContextMenu={e=>e.preventDefault()}
            className="w-[68px] h-[68px] md:w-[88px] md:h-[88px] rounded-full bg-gradient-to-br from-[#7be495] to-[#1e9e57] text-white text-[12px] font-black tracking-wider shadow-[0_7px_0_rgba(10,90,45,.55)] active:translate-y-1 active:shadow-none border-2 border-white/70" style={{touchAction:'none'}}>GAS ▲</button>
        </div>
      </div>
      <span className="sm:hidden absolute z-[5] top-[118px] right-3 bg-[#2b2118]/85 text-[#ffd166] text-[11px] font-black px-2.5 py-1 rounded-full pointer-events-none"><span>🕹 DRIVE</span></span>
    </div>
  );
}
