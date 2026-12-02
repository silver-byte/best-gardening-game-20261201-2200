// The held tool has its own camera so it stays in the player's hands while orbiting the garden.
export function createWateringCan() {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 3.5, -3.5, 0.1, 12);
  camera.position.z = 6;
  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x305878, 1.35));
  const key = new THREE.DirectionalLight(0xe2f9ff, 1.25);
  key.position.set(-2, 4, 5);
  scene.add(key);

  const mount = new THREE.Group();
  const can = new THREE.Group();
  mount.add(can);
  scene.add(mount);
  const enamel = new THREE.MeshPhongMaterial({ color: 0x138ea1, shininess: 55 });
  const trim = new THREE.MeshPhongMaterial({ color: 0x67d1cf, shininess: 65 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x153c48 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xe9ad55, shininess: 60 });

  function mesh(geometry, material, x, y, z = 0) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    can.add(part);
    return part;
  }
  function tube(points, radius, material) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(curve, 20, radius, 8, false), material, 0, 0);
  }

  const body = mesh(new THREE.CylinderGeometry(0.41, 0.48, 0.63, 28), enamel, 0, 0);
  body.scale.z = 0.82;
  const foot = mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 28), trim, 0, -0.29);
  foot.scale.z = 0.82;
  mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), dark, 0, 0.32);
  mesh(new THREE.TorusGeometry(0.24, 0.038, 8, 28), trim, 0, 0.35).rotation.x = Math.PI / 2;
  tube([[-0.30, 0.21, 0], [-0.58, 0.44, 0], [-0.80, 0.24, 0], [-0.76, -0.12, 0], [-0.43, -0.21, 0]], 0.054, trim);
  tube([[0.31, -0.14, 0], [0.59, -0.11, 0], [0.85, 0.04, 0], [1.12, 0.24, 0]], 0.082, enamel);
  const rose = mesh(new THREE.CylinderGeometry(0.18, 0.09, 0.14, 20), brass, 1.14, 0.26);
  rose.rotation.z = -1.03;

  function render(renderer, pouring) {
    const aspect = window.innerWidth / window.innerHeight;
    camera.left = -3.5 * aspect;
    camera.right = 3.5 * aspect;
    camera.updateProjectionMatrix();
    mount.position.set(0.45, -1.79, 0);
    mount.rotation.x = 0.33;
    can.rotation.set(0, -0.35, -0.10 - pouring * 0.40);
    // Keep the already rendered garden color while discarding its depth for this pass.
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
  }

  return { render };
}
