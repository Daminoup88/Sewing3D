const MANIFOLD_CDN = 'https://cdn.jsdelivr.net/npm/manifold-3d@3.3.2/';
let manifoldModule = null;
const manifoldReady = (async () => {
    try {
        const Module = (await import(MANIFOLD_CDN + 'manifold.js')).default;
        manifoldModule = await Module({
            locateFile: (file) => MANIFOLD_CDN + file
        });
        manifoldModule.setup();
        console.log('Manifold library initialized.');
    } catch (err) {
        console.error('Failed to load Manifold library:', err);
    }
})();

let scene, camera, renderer, controls;
let sealGroup;
const parts = {};

// Materials ("plushy" appearance)
const materials = {
    plush: new THREE.MeshStandardMaterial({ 
        color: 0xe2e8f0, // Slightly darker off-white/light-gray to contrast with the background
        roughness: 0.8, 
        metalness: 0.05 
    }),
    black: new THREE.MeshStandardMaterial({ 
        color: 0x111111, 
        roughness: 0.2, 
        metalness: 0.8 
    }),
    nose: new THREE.MeshStandardMaterial({ 
        color: 0x2d2d2d, 
        roughness: 0.6 
    })
};

function init() {
    const container = document.getElementById('canvas-container');

    // Scene
    scene = new THREE.Scene();
    // Background color (pastel sky)
    scene.background = new THREE.Color('#e0f2fe');
    // Soft fog for depth
    scene.fog = new THREE.Fog('#e0f2fe', 10, 25);

    // Camera
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(4, 3, 6);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Controls (Orbit)
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 0);
    controls.minDistance = 2;
    controls.maxDistance = 15;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe0f2fe, 0.4);
    hemiLight.position.set(0, 5, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(5, 8, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 25;
    scene.add(dirLight);

    // Create the seal
    createSeal();

    // Event Listeners
    window.addEventListener('resize', onWindowResize);
    setupUIEvents();

    // Start animation loop
    animate();
}

function createSeal() {
    sealGroup = new THREE.Group();

    // 1. Body
    const bodyGeo = new THREE.SphereGeometry(1, 64, 64);
    parts.body = new THREE.Mesh(bodyGeo, materials.plush);
    parts.body.castShadow = true;
    parts.body.receiveShadow = true;
    sealGroup.add(parts.body);

    // 2. Head (Group to move all facial features together)
    parts.headGroup = new THREE.Group();
    sealGroup.add(parts.headGroup);

    const headGeo = new THREE.SphereGeometry(0.7, 64, 64);
    parts.head = new THREE.Mesh(headGeo, materials.plush);
    parts.head.castShadow = true;
    parts.head.receiveShadow = true;
    parts.headGroup.add(parts.head);

    // 3. Facial features
    // const eyeGeo = new THREE.SphereGeometry(0.08, 32, 32);
    
    // parts.eyeL = new THREE.Mesh(eyeGeo, materials.black);
    // parts.eyeL.position.set(0.28, 0.15, 0.6);
    // parts.headGroup.add(parts.eyeL);

    // parts.eyeR = new THREE.Mesh(eyeGeo, materials.black);
    // parts.eyeR.position.set(-0.28, 0.15, 0.6);
    // parts.headGroup.add(parts.eyeR);

    const noseGeo = new THREE.SphereGeometry(0.07, 32, 32);
    parts.nose = new THREE.Mesh(noseGeo, materials.nose);
    parts.nose.position.set(0, 0.02, 0.68);
    // Squish the nose a bit
    parts.nose.scale.set(1.2, 0.8, 0.5); 
    parts.headGroup.add(parts.nose);

    // Cheeks (for the plushy look)
    const cheekGeo = new THREE.SphereGeometry(0.18, 32, 32);
    parts.cheekL = new THREE.Mesh(cheekGeo, materials.plush);
    parts.cheekL.position.set(0.14, -0.05, 0.63);
    parts.headGroup.add(parts.cheekL);

    parts.cheekR = new THREE.Mesh(cheekGeo, materials.plush);
    parts.cheekR.position.set(-0.14, -0.05, 0.63);
    parts.headGroup.add(parts.cheekR);

    // Little ears (hidden by default but adjustable)
    const earGeo = new THREE.SphereGeometry(0.08, 32, 32);
    parts.earL = new THREE.Mesh(earGeo, materials.plush);
    parts.earL.position.set(0.55, 0.4, 0.1);
    parts.headGroup.add(parts.earL);

    parts.earR = new THREE.Mesh(earGeo, materials.plush);
    parts.earR.position.set(-0.55, 0.4, 0.1);
    parts.headGroup.add(parts.earR);

    // 4. Flippers
    const flipperGeo = new THREE.SphereGeometry(0.3, 32, 32);
    
    // Front flippers
    parts.flipperFL = new THREE.Mesh(flipperGeo, materials.plush);
    parts.flipperFL.castShadow = true;
    sealGroup.add(parts.flipperFL);

    parts.flipperFR = new THREE.Mesh(flipperGeo, materials.plush);
    parts.flipperFR.castShadow = true;
    sealGroup.add(parts.flipperFR);

    // Back flippers (split tail)
    parts.flipperBL = new THREE.Mesh(flipperGeo, materials.plush);
    parts.flipperBL.castShadow = true;
    sealGroup.add(parts.flipperBL);

    parts.flipperBR = new THREE.Mesh(flipperGeo, materials.plush);
    parts.flipperBR.castShadow = true;
    sealGroup.add(parts.flipperBR);

    // Small center tail
    const tailGeo = new THREE.SphereGeometry(0.2, 32, 32);
    parts.tail = new THREE.Mesh(tailGeo, materials.plush);
    sealGroup.add(parts.tail);

    scene.add(sealGroup);
    
    // Apply initial values
    updateSealParameters();
}

function updateSealParameters() {
    // Get values from UI
    const belly = parseFloat(document.getElementById('belly').value);
    const chubbiness = parseFloat(document.getElementById('chubbiness').value);
    // const eyes = parseFloat(document.getElementById('eyes').value);
    const ears = parseFloat(document.getElementById('ears').value);
    const flippers = parseFloat(document.getElementById('flippers').value);

    // Update labels
    document.getElementById('val-belly').innerText = belly.toFixed(2);
    document.getElementById('val-chubby').innerText = chubbiness.toFixed(2);
    // document.getElementById('val-eyes').innerText = eyes.toFixed(2);
    document.getElementById('val-ears').innerText = ears.toFixed(2);
    document.getElementById('val-flippers').innerText = flippers.toFixed(2);

    // 1. Body Deformation
    // Base: x=1, y=0.85 (slightly flat), z=1.4 (elongated)
    parts.body.scale.set(
        1 * belly * chubbiness,
        0.85 * belly * chubbiness,
        1.4 * chubbiness
    );

    // 2. Head positioning and scale
    parts.headGroup.scale.setScalar(chubbiness);
    // Head moves forward if body (chubbiness) grows
    parts.headGroup.position.set(
        0, 
        0.25 * chubbiness, 
        1.2 * chubbiness + (belly > 1 ? (belly - 1) * 0.2 : 0) // Pushed by a big belly
    );

    // 3. Facial features
    // parts.eyeL.scale.setScalar(eyes);
    // parts.eyeR.scale.setScalar(eyes);
    
    // Ears (nubs)
    parts.earL.scale.set(ears, ears, ears * 0.5);
    parts.earR.scale.set(ears, ears, ears * 0.5);
    // Cute tilt for the ears
    parts.earL.rotation.set(0, 0, -0.3);
    parts.earR.rotation.set(0, 0, 0.3);

    // 4. Flippers
    const fOffsetX = 0.85 * belly * chubbiness; // Split tail
    
    // Front
    parts.flipperFL.scale.set(1.4 * flippers, 0.2 * flippers, 0.8 * flippers);
    parts.flipperFL.position.set(fOffsetX, -0.35 * chubbiness, 0.5 * chubbiness);
    parts.flipperFL.rotation.set(0.1, 0.5, -0.2);

    parts.flipperFR.scale.set(1.4 * flippers, 0.2 * flippers, 0.8 * flippers);
    parts.flipperFR.position.set(-fOffsetX, -0.35 * chubbiness, 0.5 * chubbiness);
    parts.flipperFR.rotation.set(0.1, -0.5, 0.2);

    // Back
    parts.flipperBL.scale.set(0.8 * flippers, 0.2 * flippers, 1.4 * flippers);
    parts.flipperBL.position.set(0.3 * belly * chubbiness, -0.25 * chubbiness, -1.3 * chubbiness);
    parts.flipperBL.rotation.set(-0.1, -0.3, 0);

    parts.flipperBR.scale.set(0.8 * flippers, 0.2 * flippers, 1.4 * flippers);
    parts.flipperBR.position.set(-0.3 * belly * chubbiness, -0.25 * chubbiness, -1.3 * chubbiness);
    parts.flipperBR.rotation.set(-0.1, 0.3, 0);

    // Center tail
    parts.tail.scale.set(1.2 * flippers, 0.3 * flippers, 1.5 * flippers);
    parts.tail.position.set(0, -0.15 * chubbiness, -1.4 * chubbiness);
    parts.tail.rotation.set(-0.1, 0, 0);
}

function setupUIEvents() {
    const sliders = ['chubbiness', 'belly', /*'eyes',*/ 'ears', 'flippers'];
    sliders.forEach(id => {
        document.getElementById(id).addEventListener('input', updateSealParameters);
    });

    document.getElementById('download-btn').addEventListener('click', downloadOBJ);
}

function showLoader(text) {
    const loader = document.getElementById('loader');
    if (!loader) return;
    const txt = loader.querySelector('.loader-text');
    if (txt && text) txt.innerText = text;
    loader.style.display = 'flex';
    loader.setAttribute('aria-hidden', 'false');
}

function hideLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    loader.style.display = 'none';
    loader.setAttribute('aria-hidden', 'true');
}

async function downloadOBJ() {
    await manifoldReady;
    if (!manifoldModule) {
        alert('Manifold library failed to load. Check the console for details.');
        return;
    }

    const { Manifold, setMinCircularAngle, setMinCircularEdgeLength } = manifoldModule;

    setMinCircularAngle(2);
    setMinCircularEdgeLength(0.02);

    sealGroup.updateMatrixWorld(true);

    const manifolds = [];
    sealGroup.traverse(child => {
        if (!child.isMesh) return;

        const { radius } = child.geometry.parameters;
        const sphere = Manifold.sphere(radius);

        const transformed = sphere.transform(child.matrixWorld.elements);
        sphere.delete();

        manifolds.push(transformed);
    });

    if (manifolds.length === 0) return;

    showLoader('Processing union…');
    await new Promise(r => setTimeout(r, 50));

    try {
        const result = Manifold.union(manifolds);
        const mesh = result.getMesh();

        const objText = manifoldMeshToOBJ(mesh);

        const blob = new Blob([objText], { type: 'text/plain' });
        const url  = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.style.display = 'none';
        link.href = url;
        link.download = 'seal_plushy.obj';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        result.delete();
        manifolds.forEach(m => m.delete());
    } catch (err) {
        console.error('Manifold union/export error:', err);
        alert('Error during export – see console for details.');
    } finally {
        hideLoader();
    }
}

function manifoldMeshToOBJ(mesh) {
    const { vertProperties, triVerts, numProp } = mesh;
    const numVerts = vertProperties.length / numProp;
    const numTris  = triVerts.length / 3;

    const normals = new Float32Array(numVerts * 3);

    for (let i = 0; i < numTris; i++) {
        const ia = triVerts[i * 3],
              ib = triVerts[i * 3 + 1],
              ic = triVerts[i * 3 + 2];

        const ax = vertProperties[ia * numProp],     ay = vertProperties[ia * numProp + 1], az = vertProperties[ia * numProp + 2];
        const bx = vertProperties[ib * numProp],     by = vertProperties[ib * numProp + 1], bz = vertProperties[ib * numProp + 2];
        const cx = vertProperties[ic * numProp],     cy = vertProperties[ic * numProp + 1], cz = vertProperties[ic * numProp + 2];

        const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
        const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;

        const nx = e1y * e2z - e1z * e2y;
        const ny = e1z * e2x - e1x * e2z;
        const nz = e1x * e2y - e1y * e2x;

        normals[ia * 3] += nx; normals[ia * 3 + 1] += ny; normals[ia * 3 + 2] += nz;
        normals[ib * 3] += nx; normals[ib * 3 + 1] += ny; normals[ib * 3 + 2] += nz;
        normals[ic * 3] += nx; normals[ic * 3 + 1] += ny; normals[ic * 3 + 2] += nz;
    }

    for (let i = 0; i < numVerts; i++) {
        const x = normals[i * 3], y = normals[i * 3 + 1], z = normals[i * 3 + 2];
        const len = Math.sqrt(x * x + y * y + z * z) || 1;
        normals[i * 3]     /= len;
        normals[i * 3 + 1] /= len;
        normals[i * 3 + 2] /= len;
    }

    const lines = [
        '# Seal Plushy',
        `# ${numVerts} vertices, ${numTris} faces`,
        ''
    ];

    for (let i = 0; i < numVerts; i++) {
        const x = vertProperties[i * numProp];
        const y = vertProperties[i * numProp + 1];
        const z = vertProperties[i * numProp + 2];
        lines.push(`v ${x.toFixed(6)} ${y.toFixed(6)} ${z.toFixed(6)}`);
    }
    lines.push('');

    for (let i = 0; i < numVerts; i++) {
        lines.push(`vn ${normals[i * 3].toFixed(6)} ${normals[i * 3 + 1].toFixed(6)} ${normals[i * 3 + 2].toFixed(6)}`);
    }
    lines.push('');

    for (let i = 0; i < numTris; i++) {
        const a = triVerts[i * 3] + 1;
        const b = triVerts[i * 3 + 1] + 1;
        const c = triVerts[i * 3 + 2] + 1;
        lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
    }

    return lines.join('\n');
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();

    renderer.render(scene, camera);
}

window.onload = init;
