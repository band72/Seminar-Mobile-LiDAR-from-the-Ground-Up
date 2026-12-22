// LIO-SAM Workspace Controller
// High-fidelity simulation of Lidar Inertial Odometry via Smoothing & Mapping

let scene, camera, renderer, controls;
let activeTab = 'slam';

// Simulation State
let isPlaying = true;
let animSpeed = 1.0;
let frameCount = 0;
let imuSampleCount = 0;
let keyframesCount = 0;
let loopClosureCount = 0;

// Simulation Properties
const properties = {
  lidarNoise: 1,      // cm
  imuFreq: 1000,      // Hz
  rtkInterval: 2.0,   // sec
  layers: {
    rays: true,
    imuPred: true,
    pointCloud: true,
    keyframes: true,
    traverse: true
  },
  sceneMode: 'slam' // 'slam', 'factor', 'traverse'
};

// Trajectory generation (Figure-8)
let pathPoints = [];
const numPathPoints = 600;
let currentPathIndex = 0;

// 3D Objects & Groups
let vehicleGroup;
let gridHelper;
let rawPointCloud; // Green environment points
let mappedPointCloud; // points scanned by vehicle
let lidarRaysLines; // cyan scanner rays
let imuPredLine; // orange/cyan prediction path (estimated trajectory)
let gtPathLine; // green ground truth path line
let keyframeGroup; // purple keyframe spheres
let traverseLines; // yellow traverse line
let traverseMarkerGroup; // A, B, C, D, E markers
let loopClosureGroup; // red closure constraint lines
let landmarkGroup; // Detected Monument F, Hydrant L8 labels

// Covariance & Drift variables
let slamDrift = new THREE.Vector3(0, 0, 0);
let driftVelocity = new THREE.Vector3(0, 0, 0);
let rtkTimer = 0;
let lastKeyframeIndex = -1;
let keyframeIndices = [];
let keyframeObjects = []; // Stores meshes and true positions for optimization
let mappedPoints = []; // Stores scanned points, their offset, and true position
let scannerRotation = 0;

// Bounding Survey Control Points (Traverse acting as Landmarks)
const controlMonuments = [
  { id: 'A', pos: new THREE.Vector3(-18, 10, 0), label: 'Control A', active: false },
  { id: 'B', pos: new THREE.Vector3(10, 10, 0), label: 'Control B', active: false },
  { id: 'C', pos: new THREE.Vector3(18, -2, 0), label: 'Control C', active: false },
  { id: 'D', pos: new THREE.Vector3(1, -12, 0), label: 'Control D', active: false },
  { id: 'E', pos: new THREE.Vector3(-10, -12, 0), label: 'Control E', active: false }
];

// ==========================================
// Viewport Initialization
// ==========================================
function initViewport() {
  const container = document.getElementById('canvas-container');
  const width = container.clientWidth;
  const height = container.clientHeight;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060b);
  scene.fog = new THREE.FogExp2(0x04060b, 0.012);

  camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 150);
  camera.position.set(0, -32, 28);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go below ground
  controls.minDistance = 5;
  controls.maxDistance = 100;
  controls.target.set(0, 0, 0);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(10, 20, 30);
  scene.add(dirLight);

  // Coordinate Grid (Dotted Style)
  gridHelper = new THREE.GridHelper(80, 80, 0x1e293b, 0x0f172a);
  gridHelper.rotation.x = Math.PI / 2;
  scene.add(gridHelper);

  window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
  const container = document.getElementById('canvas-container');
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

// ==========================================
// Math Curve Generator (Figure-8 Lemniscate)
// ==========================================
function generatePath() {
  pathPoints = [];
  for (let i = 0; i < numPathPoints; i++) {
    const t = (i / numPathPoints) * Math.PI * 2;
    
    const scaleX = 16.5;
    const scaleY = 9.5;
    
    const rawX = scaleX * Math.sin(t);
    const rawY = scaleY * Math.sin(2 * t) * 1.1;
    
    const angle = -0.15; // rotate radians
    const x = rawX * Math.cos(angle) - rawY * Math.sin(angle);
    const y = rawX * Math.sin(angle) + rawY * Math.cos(angle);
    
    pathPoints.push(new THREE.Vector3(x, y, 0.15));
  }
}

// ==========================================
// Point Cloud & Landmark Generators
// ==========================================
function createEnvironment() {
  const pointsCount = 6000;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(pointsCount * 3);
  const colors = new Float32Array(pointsCount * 3);
  
  const colorBase = new THREE.Color(0x1e293b); // default dark blue-grey for unmapped environment
  
  for (let i = 0; i < pointsCount; i++) {
    let px = 0, py = 0, pz = 0;
    
    const pathIdx = Math.floor(Math.random() * numPathPoints);
    const pathPt = pathPoints[pathIdx];
    
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.0 + Math.random() * 12.0;
    
    px = pathPt.x + Math.cos(angle) * dist;
    py = pathPt.y + Math.sin(angle) * dist;
    pz = Math.random() * 4.5 - 0.2;
    
    // Clustered structures representing structures (walls, poles)
    if (Math.random() > 0.8) {
      const monument = controlMonuments[Math.floor(Math.random() * controlMonuments.length)];
      const lAngle = Math.random() * Math.PI * 2;
      const lDist = Math.random() * 2.0;
      px = monument.pos.x + Math.cos(lAngle) * lDist;
      py = monument.pos.y + Math.sin(lAngle) * lDist;
      pz = Math.random() * 4.0;
    }

    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    
    // Muted ambient environment points color
    colors[i * 3] = colorBase.r;
    colors[i * 3 + 1] = colorBase.g;
    colors[i * 3 + 2] = colorBase.b;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  
  const pMaterial = new THREE.PointsMaterial({
    size: 0.1,
    vertexColors: true,
    transparent: true,
    opacity: 0.35
  });
  
  rawPointCloud = new THREE.Points(geometry, pMaterial);
  scene.add(rawPointCloud);
}

function initSurveyTraverse() {
  traverseMarkerGroup = new THREE.Group();
  scene.add(traverseMarkerGroup);
  
  const monumentGeom = new THREE.CylinderGeometry(0, 0.4, 1.0, 4);
  monumentGeom.rotateX(Math.PI / 2);
  
  const monumentMat = new THREE.MeshStandardMaterial({
    color: 0xeab308, // yellow
    roughness: 0.3,
    metalness: 0.8
  });
  
  controlMonuments.forEach(mon => {
    // Monument Mesh
    const mesh = new THREE.Mesh(monumentGeom, monumentMat);
    mesh.position.copy(mon.pos);
    mesh.position.z = 0.5;
    traverseMarkerGroup.add(mesh);
    
    // Base ring
    const ringGeom = new THREE.RingGeometry(0.5, 0.6, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.position.copy(mon.pos);
    ring.position.z = 0.02;
    traverseMarkerGroup.add(ring);
  });

  // Connect traverse lines
  const points = controlMonuments.map(m => m.pos.clone());
  points.push(controlMonuments[0].pos.clone());
  
  const traverseGeom = new THREE.BufferGeometry().setFromPoints(points);
  const traverseMat = new THREE.LineDashedMaterial({
    color: 0xeab308,
    dashSize: 1,
    gapSize: 0.6
  });
  
  traverseLines = new THREE.Line(traverseGeom, traverseMat);
  traverseLines.computeLineDistances();
  scene.add(traverseLines);
}

// Landmark initialization removed since traverse nodes act as landmarks

function createLabelBillboard(text, position, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 40;
  const ctx = canvas.getContext('2d');
  
  ctx.fillStyle = 'rgba(10, 15, 25, 0.8)';
  ctx.fillRect(0, 0, 180, 40);
  
  ctx.strokeStyle = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 178, 38);
  
  ctx.font = '600 13px Outfit, sans-serif';
  ctx.fillStyle = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 90, 20);
  
  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.copy(position);
  sprite.scale.set(3.5, 0.8, 1);
  landmarkGroup.add(sprite);
}

// ==========================================
// Vehicle Mesh
// ==========================================
function initVehicle() {
  vehicleGroup = new THREE.Group();
  
  // Body (Chassis)
  const bodyGeom = new THREE.BoxGeometry(1.6, 0.9, 0.5);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.7
  });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  body.position.z = 0.35;
  vehicleGroup.add(body);
  
  // Wheels
  const wheelGeom = new THREE.CylinderGeometry(0.25, 0.25, 0.18, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.9 });
  
  const wheelPositions = [
    { x: 0.55, y: 0.5 },
    { x: 0.55, y: -0.5 },
    { x: -0.55, y: 0.5 },
    { x: -0.55, y: -0.5 }
  ];
  
  wheelPositions.forEach(w => {
    const wheel = new THREE.Mesh(wheelGeom, wheelMat);
    wheel.position.set(w.x, w.y, 0.25);
    wheel.rotation.x = Math.PI / 2;
    vehicleGroup.add(wheel);
  });
  
  // LiDAR Scanner head
  const scannerGeom = new THREE.CylinderGeometry(0.18, 0.18, 0.35, 16);
  const scannerMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    roughness: 0.1,
    metalness: 0.9
  });
  const scanner = new THREE.Mesh(scannerGeom, scannerMat);
  scanner.position.set(0, 0, 0.7);
  scanner.rotation.x = Math.PI / 2;
  vehicleGroup.add(scanner);
  
  scene.add(vehicleGroup);
}

// ==========================================
// Active Mapping Layers (SLAM paths, Keyframes, Rays)
// ==========================================
function initMappingLayers() {
  // Ground truth path line (Green)
  const gtGeom = new THREE.BufferGeometry().setFromPoints(pathPoints);
  const gtMat = new THREE.LineBasicMaterial({ color: 0x1e293b, linewidth: 1 }); // thin ambient ground truth path
  gtPathLine = new THREE.Line(gtGeom, gtMat);
  scene.add(gtPathLine);

  // Cyan estimated path line
  const lineGeom = new THREE.BufferGeometry();
  const lineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, linewidth: 3 });
  imuPredLine = new THREE.Line(lineGeom, lineMat);
  scene.add(imuPredLine);
  
  // Scanned Point Cloud Map (bright neon green points accumulated in real-time)
  const mapGeom = new THREE.BufferGeometry();
  const maxMapPoints = 12000;
  const posArr = new Float32Array(maxMapPoints * 3);
  const colArr = new Float32Array(maxMapPoints * 3);
  mapGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  mapGeom.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  
  const mapMat = new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.9
  });
  mappedPointCloud = new THREE.Points(mapGeom, mapMat);
  scene.add(mappedPointCloud);
  
  // LiDAR scan sweep rays
  const raysGeom = new THREE.BufferGeometry();
  const raysMat = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.35
  });
  lidarRaysLines = new THREE.LineSegments(raysGeom, raysMat);
  scene.add(lidarRaysLines);
  
  // Keyframes Group (purple spheres)
  keyframeGroup = new THREE.Group();
  scene.add(keyframeGroup);
  
  // Loop Closure Links Group (red line constraints)
  loopClosureGroup = new THREE.Group();
  scene.add(loopClosureGroup);
}

// ==========================================
// Simulation Loop & State Updates
// ==========================================
const imuPredPoints = [];
const lidarRaysCoords = [];

function updateSimulation() {
  if (!isPlaying) return;
  
  // Get current path points
  const idx = Math.floor(currentPathIndex);
  const nextIdx = (idx + 1) % numPathPoints;
  
  const currentPt = pathPoints[idx];
  const nextPt = pathPoints[nextIdx];
  
  const heading = Math.atan2(nextPt.y - currentPt.y, nextPt.x - currentPt.x);
  
  // 1. Telemetry Counters
  frameCount++;
  imuSampleCount += Math.floor(properties.imuFreq / 60);
  
  document.getElementById('stat-frame').innerText = frameCount;
  document.getElementById('stat-imu').innerText = imuSampleCount.toLocaleString();
  
  // 2. Accumulate Trajectory Drift (smooth integration representing bias drift)
  rtkTimer += 1 / 60;
  let hasRtkFix = false;
  
  const currentRtkLeft = Math.max(0, 100 - (rtkTimer / properties.rtkInterval) * 100);
  document.getElementById('rtk-indicator').style.left = `${currentRtkLeft}%`;
  
  if (rtkTimer >= properties.rtkInterval) {
    rtkTimer = 0;
    hasRtkFix = true;
  }
  
  if (hasRtkFix) {
    // RTK absolute position fix collapses accumulated drift
    driftVelocity.set(0, 0, 0);
    gsap.to(slamDrift, { x: 0, y: 0, z: 0, duration: 0.5 });
  } else {
    // Smooth IMU random walk acceleration, scaled quadratically by inverse of frequency
    const imuFactor = (1100 - properties.imuFreq) / 100; // range 1 (at 1000Hz) to 10 (at 100Hz)
    const biasNoise = 0.00045 * imuFactor * imuFactor; // make it highly sensitive!
    driftVelocity.x += (Math.random() - 0.5) * biasNoise;
    driftVelocity.y += (Math.random() - 0.5) * biasNoise;
    
    // Cap drift velocity based on the IMU rate (higher noise cap at lower frequency)
    driftVelocity.clampLength(0, 0.04 * imuFactor);
    slamDrift.add(driftVelocity);
  }
  
  // Estimated Position (with smooth drift)
  const estPos = currentPt.clone().add(slamDrift);
  
  // 3. Move estimated vehicle
  vehicleGroup.position.copy(estPos);
  vehicleGroup.rotation.z = heading;
  
  // 4. Update Estimated path layer
  imuPredPoints.push(estPos.clone());
  if (imuPredPoints.length > 500) imuPredPoints.shift();
  
  if (properties.layers.imuPred) {
    imuPredLine.geometry.setFromPoints(imuPredPoints);
  } else {
    imuPredLine.geometry.setFromPoints([]);
  }
  
  // 5. LiDAR Scanning Sweep (Animate rotating fans of scanner beams)
  lidarRaysCoords.length = 0;
  scannerRotation += 0.08 * animSpeed;
  const numRays = 8;
  // Make LiDAR noise significantly more sensitive (multiply by 8x for clear visual feedback)
  const noiseAmt = (properties.lidarNoise / 100) * 8.0; 
  
  for (let r = 0; r < numRays; r++) {
    // 3 sectors of rotating laser heads
    const sectorAngle = scannerRotation + (r / numRays) * (Math.PI / 4) - (Math.PI / 8);
    const range = 5.0 + Math.random() * 7.0;
    
    const targetPtTrue = currentPt.clone().add(new THREE.Vector3(
      Math.cos(heading + sectorAngle) * range,
      Math.sin(heading + sectorAngle) * range,
      (Math.random() - 0.5) * 1.5
    ));
    
    // Add scanner accuracy noise to mapping
    const targetPtMapped = targetPtTrue.clone().add(slamDrift).add(new THREE.Vector3(
      (Math.random() - 0.5) * noiseAmt,
      (Math.random() - 0.5) * noiseAmt,
      (Math.random() - 0.5) * noiseAmt
    ));
    
    // Rays coordinates shoot from estimated vehicle sensor
    lidarRaysCoords.push(estPos.clone().add(new THREE.Vector3(0, 0, 0.7)));
    lidarRaysCoords.push(targetPtMapped);
    
    // Accumulate mapped points in local SLAM frame
    if (frameCount % 2 === 0 && mappedPoints.length < 12000) {
      mappedPoints.push({
        truePos: targetPtTrue,
        mappedPos: targetPtMapped,
        driftOffset: slamDrift.clone() // store current drift offset
      });
    }
  }
  
  // Update scanner rays lines
  if (properties.layers.rays) {
    lidarRaysLines.geometry.setFromPoints(lidarRaysCoords);
  } else {
    lidarRaysLines.geometry.setFromPoints([]);
  }
  
  // Render mapped point cloud
  if (properties.layers.pointCloud) {
    const positions = mappedPointCloud.geometry.attributes.position.array;
    const colors = mappedPointCloud.geometry.attributes.color.array;
    
    const maxPts = Math.min(mappedPoints.length, 12000);
    const greenColor = new THREE.Color(0x10b981);
    
    for (let i = 0; i < maxPts; i++) {
      const p = mappedPoints[i];
      // Draw points positioned at true coordinate + the smoothed drift offset
      const pos = p.truePos.clone().add(p.driftOffset);
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      
      const elevationShade = Math.min(1.0, Math.max(0.2, (pos.z + 0.5) / 3.0));
      colors[i * 3] = greenColor.r * elevationShade;
      colors[i * 3 + 1] = greenColor.g * elevationShade;
      colors[i * 3 + 2] = greenColor.b * elevationShade;
    }
    mappedPointCloud.geometry.attributes.position.needsUpdate = true;
    mappedPointCloud.geometry.attributes.color.needsUpdate = true;
    mappedPointCloud.geometry.setDrawRange(0, maxPts);
  } else {
    mappedPointCloud.geometry.setDrawRange(0, 0);
  }
  
  // 6. Register Keyframes
  if (frameCount % 18 === 0) {
    keyframesCount++;
    document.getElementById('stat-keyframes').innerText = keyframesCount;
    keyframeIndices.push(idx);
    
    const kGeom = new THREE.SphereGeometry(0.25, 8, 8);
    const kMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    const kMesh = new THREE.Mesh(kGeom, kMat);
    kMesh.position.copy(estPos);
    keyframeGroup.add(kMesh);
    
    // Store keyframe mapping meta
    keyframeObjects.push({
      mesh: kMesh,
      truePos: currentPt.clone(),
      driftOffset: slamDrift.clone()
    });
    
    // Check for Loop Closures at intersection zones
    const intersectionPoints = [0, 150, 300, 450];
    const isAtIntersection = intersectionPoints.some(ip => Math.abs(idx - ip) < 12);
    
    if (isAtIntersection && keyframesCount > 18 && frameCount - lastKeyframeIndex > 75) {
      // Find a past keyframe close in true position but distant in pose index
      const pastKfIdx = Math.max(0, keyframeObjects.length - 20);
      const pastKf = keyframeObjects[pastKfIdx];
      
      triggerLoopClosure(estPos, pastKf.mesh.position.clone());
      lastKeyframeIndex = frameCount;
    }
  }
  
  // 7. Check distance to traverse monuments (acting as landmarks)
  let activeMon = null;
  controlMonuments.forEach(mon => {
    const dist = currentPt.distanceTo(mon.pos);
    if (dist < 4.0) {
      activeMon = mon;
    }
  });

  if (activeMon) {
    if (!activeMon.active) {
      controlMonuments.forEach(m => m.active = false);
      activeMon.active = true;
      document.getElementById('slam-status-bar').style.borderColor = 'var(--accent-cyan)';
      document.getElementById('status-text').innerHTML = `Status: <span class="accent-cyan">Control Lock: [Monument ${activeMon.id}]</span> - Reference Optimized - Drift error reduced to 0.0cm`;
      
      // Smoothly correct current drift back to zero
      gsap.to(slamDrift, { x: 0, y: 0, z: 0, duration: 1.0, ease: 'power2.out' });
      gsap.to(driftVelocity, { x: 0, y: 0, z: 0, duration: 1.0 });
    }
  } else {
    controlMonuments.forEach(m => m.active = false);
    const statusText = document.getElementById('status-text');
    if (statusText && statusText.innerHTML.indexOf('Loop') === -1) {
      document.getElementById('slam-status-bar').style.borderColor = 'var(--panel-border)';
      document.getElementById('status-text').innerHTML = `Status: Real-time mapping. Accumulating EKF propagation covariance...`;
    }
  }

  // Increment path index
  currentPathIndex = (currentPathIndex + 0.6 * animSpeed) % numPathPoints;
}

// ==========================================
// Loop Closure Graph Optimization (Smoothing)
// ==========================================
function triggerLoopClosure(currentPose, pastPose) {
  loopClosureCount++;
  document.getElementById('stat-loops').innerText = loopClosureCount;
  
  // Draw red loop closure link
  const linkPoints = [currentPose, pastPose];
  const linkGeom = new THREE.BufferGeometry().setFromPoints(linkPoints);
  const linkMat = new THREE.LineBasicMaterial({ color: 0xec4899, linewidth: 3 }); // magenta
  const linkLine = new THREE.Line(linkGeom, linkMat);
  loopClosureGroup.add(linkLine);
  
  document.getElementById('slam-status-bar').style.borderColor = 'var(--accent-magenta)';
  document.getElementById('status-text').innerHTML = `Status: <span class="accent-magenta">Loop Closure Detected</span> - Solving factor-graph pose optimization...`;
  
  // Animate the smooth collapse of drift offsets for the path, keyframes, and point cloud
  const timeline = gsap.timeline();
  
  // 1. Smoothly correct current vehicle drift
  timeline.to(slamDrift, {
    x: 0,
    y: 0,
    z: 0,
    duration: 1.5,
    ease: 'power2.out'
  });
  timeline.to(driftVelocity, {
    x: 0,
    y: 0,
    z: 0,
    duration: 1.5
  }, 0);
  
  // 2. Smoothly adjust all registered keyframe meshes back to their true locations
  keyframeObjects.forEach(kf => {
    timeline.to(kf.driftOffset, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.5,
      ease: 'power2.out',
      onUpdate: () => {
        kf.mesh.position.copy(kf.truePos.clone().add(kf.driftOffset));
      }
    }, 0);
  });
  
  // 3. Smoothly adjust mapped points back to their true locations
  mappedPoints.forEach(p => {
    timeline.to(p.driftOffset, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.5,
      ease: 'power2.out'
    }, 0);
  });
  
  timeline.eventCallback("onComplete", () => {
    document.getElementById('slam-status-bar').style.borderColor = 'var(--panel-border)';
    document.getElementById('status-text').innerHTML = `Status: Loop closure successful. Factor graph constraints resolved. Drift error minimized.`;
    
    // Fade out closure constraint line
    gsap.to(linkMat, {
      opacity: 0,
      duration: 1.2,
      onComplete: () => {
        loopClosureGroup.remove(linkLine);
      }
    });
  });
}

// ==========================================
// Interactive Handlers
// ==========================================
function bindEvents() {
  const sceneButtons = document.querySelectorAll('.scene-btn');
  sceneButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      sceneButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      properties.sceneMode = btn.dataset.scene;
      
      if (properties.sceneMode === 'slam') {
        gsap.to(camera.position, { x: 0, y: -32, z: 28, duration: 1.5, ease: 'power2.out' });
        controls.target.set(0, 0, 0);
        
        keyframeGroup.visible = properties.layers.keyframes;
        traverseLines.visible = properties.layers.traverse;
        traverseMarkerGroup.visible = properties.layers.traverse;
        rawPointCloud.visible = properties.layers.pointCloud;
        mappedPointCloud.visible = properties.layers.pointCloud;
        gtPathLine.visible = true;
      }
      else if (properties.sceneMode === 'factor') {
        // Ortho-like top-down camera view to highlight node links
        gsap.to(camera.position, { x: 0, y: 0, z: 42, duration: 1.5, ease: 'power2.out' });
        controls.target.set(0, 0, 0);
        
        keyframeGroup.visible = true;
        traverseLines.visible = false;
        traverseMarkerGroup.visible = false;
        rawPointCloud.visible = false;
        gtPathLine.visible = false;
      }
      else if (properties.sceneMode === 'traverse') {
        // Focused perspective view on traverse monuments
        gsap.to(camera.position, { x: -15, y: -20, z: 15, duration: 1.5, ease: 'power2.out' });
        controls.target.set(-5, 0, 0);
        
        keyframeGroup.visible = false;
        traverseLines.visible = true;
        traverseMarkerGroup.visible = true;
        rawPointCloud.visible = false;
        gtPathLine.visible = false;
      }
    });
  });

  const playPauseBtn = document.getElementById('btn-play-pause');
  playPauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    if (isPlaying) {
      playPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
      playPauseBtn.classList.remove('paused');
    } else {
      playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
      playPauseBtn.classList.add('paused');
    }
  });

  // Slider inputs
  document.getElementById('input-anim-speed').addEventListener('input', (e) => {
    animSpeed = parseFloat(e.target.value);
    document.getElementById('val-anim-speed').innerText = animSpeed.toFixed(1) + 'x';
  });
  
  document.getElementById('input-lidar-noise').addEventListener('input', (e) => {
    properties.lidarNoise = parseInt(e.target.value);
    document.getElementById('val-lidar-noise').innerText = properties.lidarNoise + ' cm';
  });
  
  document.getElementById('input-imu-freq').addEventListener('input', (e) => {
    properties.imuFreq = parseInt(e.target.value);
    document.getElementById('val-imu-freq').innerText = properties.imuFreq + ' Hz';
  });
  
  document.getElementById('input-rtk-interval').addEventListener('input', (e) => {
    properties.rtkInterval = parseFloat(e.target.value);
    document.getElementById('val-rtk-interval').innerText = properties.rtkInterval.toFixed(1) + ' sec';
  });

  // Checkbox Visibility Layers
  const layerCheckboxRays = document.getElementById('layer-lidar-rays');
  layerCheckboxRays.addEventListener('change', (e) => {
    properties.layers.rays = e.target.checked;
    lidarRaysLines.visible = e.target.checked;
  });
  
  const layerCheckboxImu = document.getElementById('layer-imu-pred');
  layerCheckboxImu.addEventListener('change', (e) => {
    properties.layers.imuPred = e.target.checked;
    imuPredLine.visible = e.target.checked;
  });
  
  const layerCheckboxCloud = document.getElementById('layer-point-cloud');
  layerCheckboxCloud.addEventListener('change', (e) => {
    properties.layers.pointCloud = e.target.checked;
    rawPointCloud.visible = e.target.checked;
    mappedPointCloud.visible = e.target.checked;
  });
  
  const layerCheckboxKeyframes = document.getElementById('layer-keyframes');
  layerCheckboxKeyframes.addEventListener('change', (e) => {
    properties.layers.keyframes = e.target.checked;
    keyframeGroup.visible = e.target.checked;
  });
  
  const layerCheckboxTraverse = document.getElementById('layer-traverse');
  layerCheckboxTraverse.addEventListener('change', (e) => {
    properties.layers.traverse = e.target.checked;
    traverseLines.visible = e.target.checked;
    traverseMarkerGroup.visible = e.target.checked;
  });

  // Modal actions
  const mathModal = document.getElementById('math-modal');
  document.getElementById('btn-tab-math').addEventListener('click', () => {
    mathModal.classList.add('show');
  });
  document.getElementById('btn-close-modal').addEventListener('click', () => {
    mathModal.classList.remove('show');
  });
  mathModal.addEventListener('click', (e) => {
    if (e.target === mathModal) mathModal.classList.remove('show');
  });
}

// ==========================================
// Animation Loop
// ==========================================
function animate() {
  requestAnimationFrame(animate);
  
  if (controls) controls.update();
  updateSimulation();
  
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// ==========================================
// Initial Entry Point
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  initViewport();
  generatePath();
  createEnvironment();
  initSurveyTraverse();
  initVehicle();
  initMappingLayers();
  
  bindEvents();
  animate();
});
