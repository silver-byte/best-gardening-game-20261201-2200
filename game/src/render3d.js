// The three.js scene: camera, lights, the ground plane with its fence, path and props, and the
// beds. It exposes a small API the loop calls: sync(garden) to rebuild any plant whose stage
// changed, waterBed to spawn droplets, and harvestBed to spawn a sparkle burst.
import { BED, COLORS, GRID, SCENE } from './config.js';
import { buildPlant } from './plants.js';
import { createWateringCan } from './watering.js';

const PROP_SWAY = 0.02;

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 20, 42);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 60);
  const wateringCan = createWateringCan();

  // Lights: a warm sun casting soft shadows and a cool fill from the other side.
  const sun = new THREE.DirectionalLight(0xfff2d0, 1.1);
  sun.position.set(8, 16, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfe0ff, 0.35);
  fill.position.set(-8, 8, -6);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffeedd, 0.45));

  // ---- ground, fence, path and props ----
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(SCENE.groundSize, SCENE.groundSize),
    new THREE.MeshLambertMaterial({ color: COLORS.grass }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // a stone path leading up the middle
  const pathMat = new THREE.MeshLambertMaterial({ color: COLORS.stone });
  for (let i = -3; i <= 3; i += 1) {
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 8), pathMat);
    slab.position.set(0, 0.05, i * 0.9);
    slab.rotation.x = Math.PI / 2;
    slab.receiveShadow = true;
    scene.add(slab);
  }

  // low wooden fence around the garden
  const fenceMat = new THREE.MeshLambertMaterial({ color: COLORS.fence });
  const halfW = (GRID.cols - 1) * SCENE.bedSpacingX / 2 + SCENE.bedWidth / 2 + 1.6;
  const halfD = (GRID.rows - 1) * SCENE.bedSpacingZ / 2 + SCENE.bedDepth / 2 + 1.4;
  const posts = [];
  for (let i = -4; i <= 4; i += 1) {
    posts.push([i * 0.9, halfD]);
    posts.push([i * 0.9, -halfD]);
    posts.push([halfW, i * 0.7]);
    posts.push([-halfW, i * 0.7]);
  }
  for (const [x, z] of posts) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.85, 6), fenceMat);
    post.position.set(x, 0.42, z);
    post.castShadow = true;
    scene.add(post);
  }

  // one leafy tree in a corner, out of the beds' way
  const treeGroup = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.8, 8), new THREE.MeshLambertMaterial({ color: 0x7b5230 }));
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  treeGroup.add(trunk);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 9), new THREE.MeshLambertMaterial({ color: 0x3f7a3a }));
  canopy.position.y = 2.3;
  canopy.castShadow = true;
  treeGroup.add(canopy);
  treeGroup.position.set(-halfW - 1.2, 0, halfD + 1.0);
  scene.add(treeGroup);

  // a watering well on the other corner
  const well = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.9, 10), new THREE.MeshLambertMaterial({ color: COLORS.stone }));
  base.position.y = 0.45;
  well.add(base);
  const wellWater = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.1, 8), new THREE.MeshLambertMaterial({ color: COLORS.water }));
  wellWater.position.y = 0.92;
  well.add(wellWater);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 10), new THREE.MeshLambertMaterial({ color: COLORS.wood }));
  roof.position.y = 1.05;
  well.add(roof);
  const poleA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), new THREE.MeshLambertMaterial({ color: COLORS.wood }));
  poleA.position.set(-0.35, 0.5, 0);
  well.add(poleA);
  const poleB = poleA.clone();
  poleB.position.set(0.35, 0.5, 0);
  well.add(poleB);
  well.position.set(halfW + 1.2, 0, -halfD - 0.8);
  scene.add(well);

  // a few rocks and flowers outside the beds
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8a8a8a });
  const rockPos = [[-3.6, 1.4], [3.9, -1.8], [-2.2, -3.4], [4.2, 2.6], [-4.0, -2.4]];
  for (const [x, z] of rockPos) {
    const rock = new THREE.Mesh(new THREE.SphereGeometry(0.16 + ((x * 7 + z * 13) % 5) * 0.03, 7, 5), rockMat);
    rock.scale.set(1, 0.7, 1);
    rock.position.set(x, 0.1, z);
    rock.castShadow = true;
    scene.add(rock);
  }
  const flowerColors = [0xff6f91, 0xffd54f, 0xffffff, 0xff8ad4];
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.7;
    const fx = Math.cos(a) * 4.4;
    const fz = Math.sin(a) * 3.8;
    if (Math.abs(fx) < halfW + 0.6 && Math.abs(fz) < halfD + 0.6) continue;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 5), new THREE.MeshLambertMaterial({ color: flowerColors[i % 4] }));
    flower.position.set(fx, 0.22, fz);
    scene.add(flower);
    const fstem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4), new THREE.MeshLambertMaterial({ color: 0x3f7a3a }));
    fstem.position.set(fx, 0.1, fz);
    scene.add(fstem);
  }

  // ---- beds ----
  const bedObjects = [];
  const bedMeshes = [];
  const dirtMat = new THREE.MeshLambertMaterial({ color: COLORS.dirt });
  const wetDirtMat = new THREE.MeshLambertMaterial({ color: 0x553621 });
  const frameMat = new THREE.MeshLambertMaterial({ color: COLORS.wood });
  let bedIndex = 0;
  for (let z = 0; z < GRID.rows; z += 1) {
    for (let x = 0; x < GRID.cols; x += 1) {
      const bx = (x - (GRID.cols - 1) / 2) * SCENE.bedSpacingX;
      const bz = (z - (GRID.rows - 1) / 2) * SCENE.bedSpacingZ;
      const bed = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(SCENE.bedWidth + 0.3, 0.4, SCENE.bedDepth + 0.3), frameMat);
      base.position.y = SCENE.bedY - 0.2;
      base.castShadow = true;
      base.receiveShadow = true;
      base.userData.bedIndex = bedIndex;
      bed.add(base);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(SCENE.bedWidth, 0.18, SCENE.bedDepth), dirtMat);
      soil.position.y = SCENE.bedY - 0.02;
      soil.receiveShadow = true;
      soil.userData.bedIndex = bedIndex;
      bed.add(soil);
      const plantAnchor = new THREE.Group();
      plantAnchor.position.y = SCENE.bedY;
      bed.add(plantAnchor);
      bed.position.set(bx, 0, bz);
      scene.add(bed);
      bedObjects.push({ x, z, group: bed, soil, anchor: plantAnchor, plantGroup: null, key: (x * 10 + z) });
      bedMeshes.push(base, soil);
      bedIndex += 1;
    }
  }

  // ---- transient effects (droplets, sparkles) ----
  const effects = [];
  const dropGeometry = new THREE.SphereGeometry(1, 8, 6);
  let pourTime = 0;

  function spawnWaterDroplets(pos, random) {
    for (let i = 0; i < 28; i += 1) {
      const size = 0.036 + random() * 0.032;
      const drop = new THREE.Mesh(
        dropGeometry,
        new THREE.MeshBasicMaterial({ color: i % 3 ? 0x79dbff : 0xd5f8ff, transparent: true }),
      );
      drop.position.copy(pos).add(new THREE.Vector3((random() - 0.5) * 1.4, 0.24 + random() * 1.42, (random() - 0.5) * 0.9));
      drop.scale.set(size, size * 2.2, size);
      scene.add(drop);
      effects.push({ kind: 'drop', mesh: drop, life: 0.9, speed: 0.85 + random() * 0.55 });
    }
  }

  function spawnSparkle(pos) {
    for (let i = 0; i < 12; i += 1) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 5, 4),
        new THREE.MeshLambertMaterial({ color: COLORS.gold }),
      );
      const a = (i / 12) * Math.PI * 2;
      spark.position.copy(pos);
      scene.add(spark);
      effects.push({ kind: 'spark', mesh: spark, life: 0.7, a, vx: Math.cos(a) * 1.4, vy: 1.8, vz: Math.sin(a) * 1.4 });
    }
  }

  // ---- per-frame state ----
  let swayTime = 0;

  function sync(garden) {
    // update plant meshes where the stage changed
    for (const bed of garden.beds) {
      const b = bedObjects.find((o) => o.x === bed.x && o.z === bed.z);
      if (!b) continue;
      b.soil.material = bed.watered ? wetDirtMat : dirtMat;
      const plant = bed.plant;
      if (plant === null) {
        if (b.plantGroup) {
          b.anchor.remove(b.plantGroup);
          b.plantGroup = null;
        }
        continue;
      }
      if (b.plantGroup && b.plantGroup.userData.stage === plant.stage && b.plantGroup.userData.crop === plant.crop) {
        applyWilt(bed, b);
        continue;
      }
      if (b.plantGroup) b.anchor.remove(b.plantGroup);
      const group = buildPlant(plant.crop, plant.stage);
      group.userData.stage = plant.stage;
      group.userData.crop = plant.crop;
      b.anchor.add(group);
      b.plantGroup = group;
      applyWilt(bed, b);
    }
  }

  // Reuse each mesh's original color so watering reverses the wilt.
  function applyWilt(bed, b) {
    const dry = bed.moisture < BED.wiltingThreshold;
    if (b.plantGroup.userData.dry === dry) return;
    b.plantGroup.userData.dry = dry;
    b.plantGroup.rotation.z = dry ? -0.2 : 0;
    b.plantGroup.traverse((obj) => {
      if (!obj.isMesh || !obj.material.color) return;
      if (!obj.userData.healthyMaterial && dry) {
        obj.userData.healthyMaterial = obj.material;
        obj.userData.wiltMaterial = obj.material.clone();
        obj.userData.wiltMaterial.color.multiplyScalar(0.65).offsetHSL(0, -0.24, 0);
      }
      if (obj.userData.healthyMaterial) obj.material = dry ? obj.userData.wiltMaterial : obj.userData.healthyMaterial;
    });
  }

  function frame(dt) {
    swayTime += dt;
    pourTime = Math.max(0, pourTime - dt);
    for (const b of bedObjects) {
      if (!b.plantGroup) continue;
      if (b.plantGroup.userData.stage >= 1) {
        b.plantGroup.rotation.y = Math.sin(swayTime * 1.3 + b.key) * PROP_SWAY;
      }
    }
    for (let i = effects.length - 1; i >= 0; i -= 1) {
      const e = effects[i];
      e.life -= dt;
      if (e.kind === 'drop') {
        e.mesh.position.y -= e.speed * dt;
        e.mesh.material.opacity = Math.max(0, Math.min(1, e.life * 4));
        if (e.mesh.position.y < SCENE.bedY + 0.09) e.life = 0;
      } else {
        e.mesh.position.x += e.vx * dt;
        e.mesh.position.y += e.vy * dt;
        e.mesh.position.z += e.vz * dt;
        e.vy -= 3 * dt;
        e.mesh.scale.multiplyScalar(0.97);
      }
      if (e.life <= 0) {
        scene.remove(e.mesh);
        if (e.kind !== 'drop') e.mesh.geometry.dispose();
        e.mesh.material.dispose();
        effects.splice(i, 1);
      }
    }
  }

  function waterBed(bed, random = Math.random) {
    const b = bedObjects.find((o) => o.x === bed.x && o.z === bed.z);
    if (!b) return;
    b.soil.material = wetDirtMat;
    if (b.plantGroup) applyWilt(bed, b);
    pourTime = 0.8;
    spawnWaterDroplets(b.group.position.clone().setY(SCENE.bedY), random);
  }

  function harvestBed(bed) {
    const b = bedObjects.find((o) => o.x === bed.x && o.z === bed.z);
    if (b) spawnSparkle(b.group.position.clone().setY(SCENE.bedY + 0.4));
  }

  // a soft day tint that shifts slowly with the season's day count
  const baseSky = new THREE.Color(COLORS.sky);
  function tintDay(day) {
    const k = Math.min(1, (day - 1) / 14);
    const warm = new THREE.Color(1, 1 - k * 0.05, 1 - k * 0.08);
    scene.background.copy(baseSky).multiply(warm);
  }

  function render(day, tool) {
    tintDay(day);
    renderer.render(scene, camera);
    if (tool === 'water') wateringCan.render(renderer, Math.min(1, pourTime * 2.5));
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  camera.position.set(...SCENE.cameraPosition);
  camera.lookAt(0, 0.6, 0);

  return { render, frame, sync, waterBed, harvestBed, resize, scene, camera, bedMeshes };
}
