import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Procedural BYD ATTO 1 / Toyota Vitz style hatchback: tall boxy body, flat
// roof, dark glass cabin, black cladding + arches, angular headlights, plate.
// Front faces +Z. Length ~4.2 units, ground at y=0.
export function plateTexture(THREE, text) {
  const label = String(text || 'GECH').trim() || 'GECH';
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#101114'; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = '#f5c542'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 112);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // Shrink to fit longer featured names (e.g. Dongfeng M-Hero) on the plate.
  let size = 58;
  x.font = `900 ${size}px system-ui,sans-serif`;
  while (size > 24 && x.measureText(label).width > 464) {
    size -= 2; x.font = `900 ${size}px system-ui,sans-serif`;
  }
  x.fillText(label, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildHatchback(THREE, color = '#efe6d0', plate = 'GECH') {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, metalness: .35, roughness: .32 });
  const black = new THREE.MeshStandardMaterial({ color: 0x141519, metalness: .2, roughness: .65 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x10161f, metalness: .85, roughness: .12 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: .95, roughness: .2 });
  const RB = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 4, r);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };

  // Tall hatch body + black lower cladding (ATTO 1 cues)
  add(RB(1.92, .78, 4.2, .16), paint, 0, .68, 0);
  add(RB(1.96, .3, 4.24, .1), black, 0, .34, 0);
  add(RB(1.86, .34, .5, .12), paint, 0, .92, 1.92, -.18);          // short sloped nose
  add(RB(1.8, .5, .34, .1), paint, 0, .86, -2.02);                 // upright hatch tail
  // Glass cabin + flat roof + pillars
  add(RB(1.68, .74, 2.35, .14), glass, 0, 1.34, -.28);
  add(RB(1.76, .11, 2.15, .05), paint, 0, 1.74, -.34);
  add(RB(1.7, .62, .09, .03), glass, 0, 1.32, .94, -.42);          // windshield
  add(RB(1.62, .55, .09, .03), glass, 0, 1.34, -1.5, .3);          // rear window
  [-0.82, 0.82].forEach(x => {
    add(RB(.09, .72, .12, .03), paint, x, 1.34, .78, -.35);        // A pillars
    add(RB(.09, .72, .14, .03), black, x, 1.34, -.28);             // B pillars
    add(RB(.1, .72, .2, .03), paint, x, 1.34, -1.42, .25);         // C pillars
    // mirrors, handles, side crease
    add(RB(.3, .16, .2, .05), black, x * 1.14, 1.22, .82);
    add(RB(.04, .05, .34, .02), chrome, x * 1.005, .98, .25);
    add(RB(.04, .05, .34, .02), chrome, x * 1.005, .98, -.75);
    add(RB(.03, .16, 1.7, .01), black, x * 1.005, .52, -.5, 0, 0, 0);
  });
  // Front: angular headlights, black grille panel, plate
  [-0.62, 0.62].forEach(x => {
    add(RB(.52, .16, .08, .04), new THREE.MeshStandardMaterial({ color: 0xdff2ff, metalness: .6, roughness: .15, emissive: 0x9fd4ff, emissiveIntensity: .55 }), x, .92, 2.13, -.1, x > 0 ? -.18 : .18);
    add(RB(.4, .2, .07, .03), black, x, .48, 2.14);
  });
  add(RB(1.15, .34, .08, .04), black, 0, .55, 2.14);
  const plateMesh = add(new THREE.PlaneGeometry(.86, .22),
    new THREE.MeshStandardMaterial({ map: plateTexture(THREE, plate), roughness: .5 }), 0, .55, 2.19);
  plateMesh.name = 'plate';
  add(RB(.5, .06, .05, .02), chrome, 0, .98, 2.16);                // badge bar
  // Rear light bar + plate
  add(RB(1.5, .13, .07, .04), new THREE.MeshStandardMaterial({ color: 0xb01020, emissive: 0xff2233, emissiveIntensity: .7, roughness: .3 }), 0, 1.0, -2.2);
  const rearPlate = add(new THREE.PlaneGeometry(.8, .2),
    new THREE.MeshStandardMaterial({ map: plateTexture(THREE, plate), roughness: .5 }), 0, .62, -2.21, 0, Math.PI);
  rearPlate.name = 'plate';
  // Wheels with black arches + hubcaps
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .92 });
  [[-.94, 1.38], [.94, 1.38], [-.94, -1.42], [.94, -1.42]].forEach(([x, z]) => {
    const arch = add(new THREE.TorusGeometry(.5, .09, 10, 24, Math.PI), black, x, .46, z, 0, Math.PI / 2);
    arch.rotation.z = 0;
    const wheel = add(new THREE.CylinderGeometry(.43, .43, .3, 28), tyre, x, .43, z, 0, 0, Math.PI / 2);
    wheel.name = 'wheel';
    add(new THREE.CylinderGeometry(.24, .24, .32, 20), chrome, x, .43, z, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(.09, .09, .34, 12), black, x, .43, z, 0, 0, Math.PI / 2);
  });
  return g;
}
