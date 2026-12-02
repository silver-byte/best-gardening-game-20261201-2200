// Procedural three.js mesh builders: one mesh per crop, rebuilt as a plant's stage changes.
// Each plant is a small scene group so it can sway gently. The produce is crop-specific: red
// tomato spheres on a vine, a tall sunflower with a yellow petal head, a big ribbed orange
// pumpkin, and a berry bush with purple berries.
import { CROPS } from './config.js';
import { STAGE_GROWING, STAGE_MATURE, STAGE_SEED, STAGE_SPROUT } from './garden.js';

function leafShape(size) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(size * 0.5, size * 0.9, size, 0);
  shape.quadraticCurveTo(size * 0.5, -size * 0.4, 0, 0);
  return shape;
}

function makeLeaf(color, size) {
  const geo = new THREE.ShapeGeometry(leafShape(size));
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

function buildStageSeed() {
  // a low mound of loose soil
  const group = new THREE.Group();
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 8),
    new THREE.MeshLambertMaterial({ color: 0x6a4422 }),
  );
  mound.scale.set(1.1, 0.45, 1.1);
  mound.position.y = 0.12;
  group.add(mound);
  return group;
}

function buildStageSprout(crop) {
  const group = new THREE.Group();
  const color = crop.tint;
  // a small green stem with two tiny leaves
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.28, 6),
    new THREE.MeshLambertMaterial({ color }),
  );
  stem.position.y = 0.18;
  group.add(stem);
  const leaf = makeLeaf(color, 0.16);
  leaf.position.set(0.08, 0.26, 0);
  leaf.rotation.z = 0.4;
  group.add(leaf);
  const leaf2 = makeLeaf(color, 0.14);
  leaf2.position.set(-0.07, 0.3, 0.02);
  leaf2.rotation.z = -0.4;
  group.add(leaf2);
  return group;
}

function buildStageGrowing(crop) {
  const group = new THREE.Group();
  const color = crop.tint;
  // a taller stem with a fan of leaves
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.6, 7),
    new THREE.MeshLambertMaterial({ color }),
  );
  stem.position.y = 0.38;
  group.add(stem);
  const angles = [0, 1.2, 2.4, -0.9, 0.5, 1.9];
  for (let i = 0; i < angles.length; i += 1) {
    const leaf = makeLeaf(color, 0.26);
    leaf.position.set(Math.cos(angles[i]) * 0.2, 0.42, Math.sin(angles[i]) * 0.2);
    leaf.rotation.y = -angles[i];
    leaf.rotation.x = 0.5;
    group.add(leaf);
  }
  return group;
}

function buildTomatoProduce(group, crop) {
  const produce = crop.produce;
  for (let i = 0; i < 6; i += 1) {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshLambertMaterial({ color: produce }),
    );
    sphere.position.set(Math.cos(i * 1.3) * 0.24, 0.55 + (i % 3) * 0.08, Math.sin(i * 1.3) * 0.24);
    group.add(sphere);
  }
}

function buildSunflowerProduce(group, crop) {
  // tall stem with a big yellow petal head
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 1.7, 8),
    new THREE.MeshLambertMaterial({ color: crop.tint }),
  );
  stem.position.y = 0.85;
  group.add(stem);
  const head = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10),
    new THREE.MeshLambertMaterial({ color: 0x7b4b1f }),
  );
  head.add(disc);
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const petal = makeLeaf(crop.produce, 0.22);
    petal.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    petal.rotation.y = -a;
    petal.rotation.x = 0.4;
    head.add(petal);
  }
  head.position.y = 1.72;
  group.add(head);
}

function buildPumpkinProduce(group, crop) {
  // a big ribbed orange pumpkin sitting on the soil
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 10),
    new THREE.MeshLambertMaterial({ color: crop.produce }),
  );
  body.scale.set(1, 0.75, 1);
  body.position.y = 0.3;
  group.add(body);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.5, 0.04),
      new THREE.MeshLambertMaterial({ color: 0xd95b0d }),
    );
    rib.position.set(Math.cos(a) * 0.42, 0.3, Math.sin(a) * 0.42);
    rib.rotation.y = -a;
    group.add(rib);
  }
  const vine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5),
    new THREE.MeshLambertMaterial({ color: crop.tint }),
  );
  vine.rotation.z = 0.8;
  vine.position.set(0.3, 0.25, 0.1);
  group.add(vine);
}

function buildBerryProduce(group, crop) {
  // a leafy bush dotted with purple berries
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = makeLeaf(crop.tint, 0.3);
    leaf.position.set(Math.cos(a) * 0.3, 0.6 + (i % 2) * 0.1, Math.sin(a) * 0.3);
    leaf.rotation.y = -a;
    leaf.rotation.x = 0.5;
    group.add(leaf);
  }
  const berryMat = new THREE.MeshLambertMaterial({ color: crop.produce });
  for (let i = 0; i < 10; i += 1) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6), berryMat);
    const a = i * 21;
    sphere.position.set(Math.cos(a) * 0.28, 0.7 + (i % 3) * 0.08, Math.sin(a) * 0.28);
    group.add(sphere);
  }
}

// Build a fresh plant group at the given stage; the caller replaces the group when stage changes.
export function buildPlant(cropKey, stage) {
  const crop = CROPS[cropKey];
  const group = new THREE.Group();
  if (stage === STAGE_SEED) {
    group.add(buildStageSeed());
  } else if (stage === STAGE_SPROUT) {
    group.add(buildStageSprout(crop));
  } else {
    if (stage === STAGE_GROWING) {
      group.add(buildStageGrowing(crop));
    } else {
      group.add(buildStageGrowing(crop));
      if (cropKey === 'tomato') buildTomatoProduce(group, crop);
      else if (cropKey === 'sunflower') buildSunflowerProduce(group, crop);
      else if (cropKey === 'pumpkin') buildPumpkinProduce(group, crop);
      else if (cropKey === 'berry') buildBerryProduce(group, crop);
    }
  }
  return group;
}