import * as THREE from 'three';

// --- PART 1: UI ANIMATION (Typewriter) ---
const textToType = "Architecting\nDigital Intelligence.";
const titleElement = document.getElementById('typewriter');
let charIndex = 0;

function typeText() {
    if (charIndex < textToType.length) {
        const char = textToType.charAt(charIndex);
        titleElement.innerHTML += char === '\n' ? '<br>' : char;
        charIndex++;
        setTimeout(typeText, 50); // Speed of typing
    }
}
// Start typing after slight delay
setTimeout(typeText, 1000);


// --- PART 2: THE 3D SCENE ---

const scene = new THREE.Scene();
// Fog adds depth - objects fade into the dark background
scene.fog = new THREE.FogExp2(0x030305, 0.002);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#bg'),
    antialias: true,
    alpha: true
});

renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
camera.position.setZ(30);

// --- THE NEURAL NETWORK ---
// We create particles and lines connecting them

const particleCount = 200; // Optimal number for performance vs look
const group = new THREE.Group();
scene.add(group);

const geometry = new THREE.BufferGeometry();
const particlesData = [];
const positions = new Float32Array(particleCount * 3);
const particlePositions = new Float32Array(particleCount * 3);

// Create random points
for (let i = 0; i < particleCount; i++) {
    const x = Math.random() * 100 - 50;
    const y = Math.random() * 100 - 50;
    const z = Math.random() * 100 - 50;

    particlePositions[i * 3] = x;
    particlePositions[i * 3 + 1] = y;
    particlePositions[i * 3 + 2] = z;

    // Store velocity for animation
    particlesData.push({
        velocity: new THREE.Vector3(-1 + Math.random() * 2, -1 + Math.random() * 2, -1 + Math.random() * 2),
        numConnections: 0
    });
}

// Draw the points
const particles = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(
        new Array(particleCount).fill().map((_, i) => 
            new THREE.Vector3(particlePositions[i*3], particlePositions[i*3+1], particlePositions[i*3+2])
        )
    ),
    new THREE.PointsMaterial({
        color: 0x00f3ff, // Cyan
        size: 0.5,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    })
);
group.add(particles);

// Draw the lines (connections)
// We create a line geometry but will update its positions every frame
const linesGeometry = new THREE.BufferGeometry();
const linesMaterial = new THREE.LineBasicMaterial({
    color: 0xbc13fe, // Purple
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending
});
const linesMesh = new THREE.LineSegments(linesGeometry, linesMaterial);
group.add(linesMesh);

// --- INTERACTION ---
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX);
    mouseY = (event.clientY - windowHalfY);
});

// --- ANIMATION LOOP ---
function animate() {
    requestAnimationFrame(animate);

    // 1. Move Particles
    let vertexpos = 0;
    let colorpos = 0;
    let numConnected = 0;

    // We reset the line positions array every frame
    // (Note: For extreme performance optimization we'd use shaders, but this is fine for <500 points)
    const linePositions = [];

    for (let i = 0; i < particleCount; i++) {
        const data = particlesData[i];

        // Update position based on velocity
        particlePositions[i * 3]     += data.velocity.x * 0.02;
        particlePositions[i * 3 + 1] += data.velocity.y * 0.02;
        particlePositions[i * 3 + 2] += data.velocity.z * 0.02;

        // Boundary check (bounce off walls)
        if (particlePositions[i*3] < -50 || particlePositions[i*3] > 50) data.velocity.x = -data.velocity.x;
        if (particlePositions[i*3+1] < -50 || particlePositions[i*3+1] > 50) data.velocity.y = -data.velocity.y;
        if (particlePositions[i*3+2] < -50 || particlePositions[i*3+2] > 50) data.velocity.z = -data.velocity.z;

        // Check for connections
        for (let j = i + 1; j < particleCount; j++) {
            const dx = particlePositions[i * 3] - particlePositions[j * 3];
            const dy = particlePositions[i * 3 + 1] - particlePositions[j * 3 + 1];
            const dz = particlePositions[i * 3 + 2] - particlePositions[j * 3 + 2];
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (dist < 15) { // If particles are close
                // Add connection to line array
                linePositions.push(
                    particlePositions[i * 3], particlePositions[i * 3 + 1], particlePositions[i * 3 + 2],
                    particlePositions[j * 3], particlePositions[j * 3 + 1], particlePositions[j * 3 + 2]
                );
            }
        }
    }

    // Update the particle geometry
    particles.geometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particles.geometry.attributes.position.needsUpdate = true;

    // Update the line geometry
    linesMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));


    // 2. Scene Rotation (Interaction)
    targetX = mouseX * 0.001;
    targetY = mouseY * 0.001;

    group.rotation.y += 0.002; // Constant slow rotation
    group.rotation.x += 0.05 * (targetY - group.rotation.x);
    group.rotation.y += 0.05 * (targetX - group.rotation.y);

    renderer.render(scene, camera);
}

animate();

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});