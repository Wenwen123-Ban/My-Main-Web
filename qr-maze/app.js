import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const MAZE_SIZE = 7.3;
const BOARD_TOP = 0.25;
const sceneWindow = document.getElementById("scene-window");
const canvas = document.getElementById("maze-canvas");
const loadingNotice = document.getElementById("scene-loading");
const viewStatus = document.getElementById("view-status");
const feedback = document.getElementById("qr-feedback");
const form = document.getElementById("link-form");
const linkInput = document.getElementById("link-input");
const sourceElement = document.getElementById("qr-source");
const downloadButton = document.getElementById("download-qr");
const copyButton = document.getElementById("copy-link");
const viewButtons = Array.from(document.querySelectorAll("[data-view-mode]"));

let renderer = null;
let camera = null;
let controls = null;
let scene = null;
let mazeRoot = null;
let mazeModules = null;
let latestQrCanvas = null;
let currentLink = "";
let isCustomCode = false;
let cameraTweenId = 0;
let wallHeight = 0.55;
let insideView = { position: [0, 0.42, 0], target: [0.4, 0.42, 0] };

function makeMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, flatShading: true, ...options });
}

function addMesh(geometry, material, position, parent = scene) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position.x, position.y, position.z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addRail(width, height, depth, position, material) {
  const rail = addMesh(new THREE.BoxGeometry(width, height, depth), material, position, mazeRoot);
  rail.castShadow = true;
  return rail;
}

function addMazePlatform() {
  mazeRoot = new THREE.Group();
  scene.add(mazeRoot);

  const frameMaterial = makeMaterial(0x435765, { roughness: 0.62 });
  const edge = MAZE_SIZE / 2;
  addMesh(new THREE.BoxGeometry(MAZE_SIZE + 0.24, 0.23, MAZE_SIZE + 0.24), frameMaterial, { x: 0, y: 0.105, z: 0 }, mazeRoot);
  addMesh(new THREE.BoxGeometry(MAZE_SIZE, 0.08, MAZE_SIZE), makeMaterial(0xdce7dc, { roughness: 0.92 }), { x: 0, y: BOARD_TOP - 0.04, z: 0 }, mazeRoot);

  const railHeight = 0.2;
  const railDepth = 0.16;
  const railOffset = edge + 0.035;
  addRail(MAZE_SIZE + 0.24, railHeight, railDepth, { x: 0, y: BOARD_TOP + railHeight / 2, z: -railOffset }, frameMaterial);
  addRail(MAZE_SIZE + 0.24, railHeight, railDepth, { x: 0, y: BOARD_TOP + railHeight / 2, z: railOffset }, frameMaterial);
  addRail(railDepth, railHeight, MAZE_SIZE, { x: -railOffset, y: BOARD_TOP + railHeight / 2, z: 0 }, frameMaterial);
  addRail(railDepth, railHeight, MAZE_SIZE, { x: railOffset, y: BOARD_TOP + railHeight / 2, z: 0 }, frameMaterial);

  const legMaterial = makeMaterial(0x354b56, { roughness: 0.72 });
  [-3.22, 3.22].forEach((x) => {
    [-3.22, 3.22].forEach((z) => {
      addMesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), legMaterial, { x, y: -0.1, z }, mazeRoot);
    });
  });
  mazeModules = new THREE.Group();
  mazeRoot.add(mazeModules);
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe8efed);
  scene.fog = new THREE.Fog(0xe8efed, 18, 38);
  camera = new THREE.PerspectiveCamera(36, 1, 0.01, 60);
  camera.position.set(9, 7.4, 10);
  camera.up.set(0, 1, 0);

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "low-power" });
  } catch (error) {
    loadingNotice.hidden = false;
    viewStatus.textContent = "3D rendering is unavailable in this browser";
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const ambient = new THREE.HemisphereLight(0xf5fbff, 0x5b6870, 2.05);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff0d9, 3.3);
  sun.position.set(-5, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -8;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xc9e6e8, 1.25);
  fill.position.set(6, 4, -5);
  scene.add(fill);

  const floor = addMesh(new THREE.CircleGeometry(14, 64), makeMaterial(0xd4dfdc, { roughness: 1 }), { x: 0, y: -0.2, z: 0 });
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.castShadow = false;
  addMazePlatform();

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.65, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 0.02;
  controls.maxDistance = 20;
  controls.minPolarAngle = 0.035;
  controls.maxPolarAngle = Math.PI - 0.035;
  controls.addEventListener("change", updateViewStatus);
  controls.addEventListener("start", () => setActiveView(null));

  const resize = () => {
    if (!renderer || !camera) return;
    const width = sceneWindow.clientWidth;
    const height = sceneWindow.clientHeight;
    if (width < 1 || height < 1) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  new ResizeObserver(resize).observe(sceneWindow);
  resize();
  updateViewStatus();

  const render = () => {
    requestAnimationFrame(render);
    controls.update();
    renderer.render(scene, camera);
  };
  render();
}

function updateViewStatus() {
  if (!camera) return;
  if (camera.position.y < BOARD_TOP + wallHeight) {
    viewStatus.textContent = "Inside the maze · passages hide the full code";
  } else if (camera.position.y > BOARD_TOP + wallHeight + 2.2) {
    viewStatus.textContent = "Above the maze · raised walls form the QR";
  } else {
    viewStatus.textContent = "Orbit view · maze walls encode the link";
  }
}

function setActiveView(mode) {
  viewButtons.forEach((button) => {
    const active = button.dataset.viewMode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function moveToView(mode) {
  if (!controls || !camera) return;
  const views = {
    orbit: { position: [9, 7.4, 10], target: [0, 0.65, 0], up: [0, 1, 0] },
    top: { position: [0, 14.5, 0.02], target: [0, BOARD_TOP, 0], up: [0, 0, -1] },
    inside: { position: insideView.position, target: insideView.target, up: [0, 1, 0] }
  };
  const destination = views[mode];
  if (!destination) return;
  window.cancelAnimationFrame(cameraTweenId);
  setActiveView(mode);
  controls.enabled = false;
  camera.up.set(...destination.up);
  const startPosition = camera.position.clone();
  const startTarget = controls.target.clone();
  const endPosition = new THREE.Vector3(...destination.position);
  const endTarget = new THREE.Vector3(...destination.target);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    camera.position.copy(endPosition);
    controls.target.copy(endTarget);
    controls.enabled = true;
    controls.update();
    updateViewStatus();
    return;
  }
  const startTime = performance.now();
  const tween = (now) => {
    const progress = Math.min(1, (now - startTime) / 760);
    const eased = progress * progress * (3 - 2 * progress);
    camera.position.lerpVectors(startPosition, endPosition, eased);
    controls.target.lerpVectors(startTarget, endTarget, eased);
    camera.lookAt(controls.target);
    controls.update();
    if (progress < 1) {
      cameraTweenId = window.requestAnimationFrame(tween);
    } else {
      controls.enabled = true;
      updateViewStatus();
    }
  };
  cameraTweenId = window.requestAnimationFrame(tween);
}

function normalizedUrl(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed) throw new Error("Add a link before building the maze.");
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch (error) {
    throw new Error("That link does not look valid. Try a full website address.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Use an http or https website link.");
  }
  if (new TextEncoder().encode(parsed.href).length > 1800) {
    throw new Error("That link is too long for this QR preview. Try a shorter URL.");
  }
  return parsed.href;
}

function loadQrLibrary() {
  if (window.QRCode) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("The QR code library did not load. Refresh while online and try again."));
    document.head.append(script);
  });
}

const qrLibraryReady = loadQrLibrary();

function makeQrMatrix(value) {
  if (!window.QRCode) throw new Error("The QR code library did not load. Refresh while online and try again.");
  sourceElement.replaceChildren();
  const code = new window.QRCode(sourceElement, {
    text: value,
    width: 512,
    height: 512,
    colorDark: "#182e39",
    colorLight: "#ffffff",
    correctLevel: window.QRCode.CorrectLevel.M
  });
  const model = code._oQRCode;
  if (!model || typeof model.getModuleCount !== "function" || typeof model.isDark !== "function") {
    throw new Error("This browser could not read the QR pattern for the maze.");
  }
  const count = model.getModuleCount();
  const matrix = Array.from({ length: count }, (_, row) =>
    Array.from({ length: count }, (_, column) => model.isDark(row, column))
  );

  const output = document.createElement("canvas");
  output.width = 768;
  output.height = 768;
  const context = output.getContext("2d");
  const quietZone = 4;
  const padding = 32;
  const moduleSize = (output.width - padding * 2) / (count + quietZone * 2);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, output.width, output.height);
  context.fillStyle = "#182e39";
  matrix.forEach((row, rowIndex) => {
    row.forEach((isDark, columnIndex) => {
      if (!isDark) return;
      context.fillRect(
        padding + (columnIndex + quietZone) * moduleSize,
        padding + (rowIndex + quietZone) * moduleSize,
        moduleSize,
        moduleSize
      );
    });
  });
  return { matrix, canvas: output };
}

function findInsideView(matrix, cell, height) {
  let best = { row: Math.floor(matrix.length / 2), start: 0, length: 0 };
  matrix.forEach((row, rowIndex) => {
    let runStart = -1;
    row.forEach((isWall, columnIndex) => {
      if (!isWall && runStart < 0) runStart = columnIndex;
      if ((isWall || columnIndex === row.length - 1) && runStart >= 0) {
        const end = isWall ? columnIndex - 1 : columnIndex;
        const length = end - runStart + 1;
        if (length > best.length) best = { row: rowIndex, start: runStart, length };
        runStart = -1;
      }
    });
  });
  const column = best.start + Math.floor(Math.max(0, best.length - 1) / 2);
  const x = (column - (matrix.length - 1) / 2) * cell;
  const z = (best.row - (matrix.length - 1) / 2) * cell;
  const direction = column < best.start + best.length - 1 ? 1 : -1;
  const lookDistance = Math.max(cell * 0.72, 0.025);
  const y = BOARD_TOP + Math.min(height * 0.4, 0.28);
  insideView = { position: [x, y, z], target: [x + direction * lookDistance, y, z] };
}

function placeQrInMaze(qrCode) {
  latestQrCanvas = qrCode.canvas;
  if (!mazeRoot || !mazeModules) return;
  mazeModules.children.forEach((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  });
  mazeModules.clear();

  const matrix = qrCode.matrix;
  const cell = MAZE_SIZE / (matrix.length + 8);
  wallHeight = Math.max(0.12, Math.min(0.78, cell * 2.8));
  findInsideView(matrix, cell, wallHeight);

  const wallCells = [];
  const pathCells = [];
  const center = (matrix.length - 1) / 2;
  matrix.forEach((row, rowIndex) => {
    row.forEach((isWall, columnIndex) => {
      const cellPosition = {
        x: (columnIndex - center) * cell,
        z: (rowIndex - center) * cell
      };
      (isWall ? wallCells : pathCells).push(cellPosition);
    });
  });

  const dummy = new THREE.Object3D();
  const walls = new THREE.InstancedMesh(
    new THREE.BoxGeometry(cell * 0.96, wallHeight, cell * 0.96),
    makeMaterial(0x182e39, { roughness: 0.7 }),
    wallCells.length
  );
  walls.castShadow = true;
  walls.receiveShadow = true;
  wallCells.forEach((position, index) => {
    dummy.position.set(position.x, BOARD_TOP + wallHeight / 2, position.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    walls.setMatrixAt(index, dummy.matrix);
  });
  walls.instanceMatrix.needsUpdate = true;
  walls.computeBoundingSphere();
  mazeModules.add(walls);

  const floorTiles = new THREE.InstancedMesh(
    new THREE.BoxGeometry(cell * 0.94, 0.025, cell * 0.94),
    makeMaterial(0xf0eedc, { roughness: 0.88 }),
    pathCells.length
  );
  floorTiles.castShadow = false;
  floorTiles.receiveShadow = true;
  pathCells.forEach((position, index) => {
    dummy.position.set(position.x, BOARD_TOP + 0.0125, position.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    floorTiles.setMatrixAt(index, dummy.matrix);
  });
  floorTiles.instanceMatrix.needsUpdate = true;
  floorTiles.computeBoundingSphere();
  mazeModules.add(floorTiles);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedback.removeAttribute("data-state");
  try {
    currentLink = normalizedUrl(linkInput.value);
    await qrLibraryReady;
    const qrCode = makeQrMatrix(currentLink);
    placeQrInMaze(qrCode);
    isCustomCode = true;
    downloadButton.disabled = false;
    copyButton.disabled = false;
    feedback.textContent = "The maze is ready. From above, its raised walls read as your QR code.";
    linkInput.value = currentLink;
    if (camera && camera.position.y < BOARD_TOP + wallHeight) moveToView("orbit");
  } catch (error) {
    feedback.dataset.state = "error";
    feedback.textContent = error.message;
    linkInput.focus();
  }
});

downloadButton.addEventListener("click", () => {
  if (!latestQrCanvas || !isCustomCode) return;
  const link = document.createElement("a");
  link.href = latestQrCanvas.toDataURL("image/png");
  link.download = "qr-maze-code.png";
  link.click();
});

copyButton.addEventListener("click", async () => {
  if (!currentLink || !isCustomCode) return;
  try {
    await navigator.clipboard.writeText(currentLink);
    feedback.textContent = "Link copied. Its QR maze is ready to explore.";
  } catch (error) {
    feedback.textContent = "Clipboard access is unavailable here. Your link is still shown in the field.";
  }
});

viewButtons.forEach((button) => {
  button.addEventListener("click", () => moveToView(button.dataset.viewMode));
});

setupScene();
qrLibraryReady
  .then(() => placeQrInMaze(makeQrMatrix("https://example.com")))
  .catch((error) => {
    feedback.textContent = "Enter a link to start. " + error.message;
  });
