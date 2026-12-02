(function () {
'use strict';
if (typeof THREE === 'undefined') { console.error('[earth-cursor] Three.js não carregou.'); return; }

/* ========= CONFIGURAÇÃO (ajuste aqui) ========= */
const CONFIG = {
  texture: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_atmos_2048.jpg',
    'images/earth_atmos_2048.jpg', // reserva local
  ],
  lights: [ // luzes das cidades, vistas só no lado da noite
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_lights_2048.png',
    'images/earth_lights_2048.png', // reserva local (opcional)
  ],
  date: null,               // null = data e hora de agora (real). Para testar: '2026-12-21T12:00:00Z'
  clockwise: false,         // false = a Terra gira para leste (anti-horário visto do polo norte), como a real
  secondsPerRotation: 10,   // quanto dura 1 dia (meio-dia até o meio-dia seguinte) na tela
  sunTowardCamera: 13,      // graus: o Sol fica à esquerda, levemente voltado para quem olha
  cameraElevation: 28,      // graus: de quanto "por cima" da órbita a câmera olha
  sizeVsViewport: 0.24,     // tamanho do conjunto (Terra + Lua) em relação à tela
  followSpeed: 3.2,         // quanto maior, mais rápido segue o mouse
  zIndex: 150,
};

const MOON = {
  texture: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/moon_1024.jpg',
    'images/moon_1024.jpg', // reserva local
  ],
  radius: 1737.4 / 6371, // tamanho real da Lua em relação à Terra (≈ 0,273 do raio da Terra, que vale 1)
  orbitRadius: 2.2,      // distância até a Terra (comprimida: a real seria ~60 raios da Terra, não cabe na tela)
  inclination: 5.145,    // inclinação real da órbita da Lua em relação à órbita da Terra (graus)
  realRatio: true,       // true = proporção real: a Lua leva 29,53 dias para voltar à mesma fase
  orbitSec: 14,          // só usado quando realRatio = false (modo rápido, para ver a Lua girar logo)
};
/* ============================================== */

// Constantes reais (distâncias em raios da Terra)
const OBLIQUITY = 23.44;       // inclinação do eixo da Terra (graus)
const SYNODIC_DAYS = 29.530589; // de lua nova a lua nova
const REAL_MOON_DIST = 60.3;   // distância real Terra-Lua
const REAL_SUN_RADIUS = 109.2; // raio do Sol
const REAL_SUN_DIST = 23455;   // distância real Terra-Sol

// Câmera distante com FOV estreito: mesmo enquadramento, mas sem a Lua parecer maior quando passa na frente
const CAM_Z = 40;
const FOV = 9;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const speedFactor = reduceMotion ? 0.3 : 1;
const TAU = Math.PI * 2;
const deg = (d) => (d * Math.PI) / 180;

/* ---------- Astronomia: onde estão o Sol, a Lua e a Terra agora ---------- */
const norm360 = (x) => ((x % 360) + 360) % 360;
const sinD = (d) => Math.sin(deg(d));

// Fórmulas aproximadas (precisão de cerca de 1 grau, de sobra para a tela)
function astronomy(date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0; // dias desde J2000
  const g = norm360(357.528 + 0.9856003 * d);
  const sunL = norm360(280.460 + 0.9856474 * d + 1.915 * sinD(g) + 0.020 * sinD(2 * g));

  const Lp = 218.316 + 13.176396 * d;  // longitude média da Lua
  const Mp = 134.963 + 13.064993 * d;  // anomalia média da Lua
  const Ms = 357.529 + 0.98560028 * d; // anomalia média do Sol
  const D = 297.850 + 12.190749 * d;   // elongação média
  const F = 93.272 + 13.229350 * d;    // argumento de latitude
  const moonL = norm360(
    Lp + 6.289 * sinD(Mp) + 1.274 * sinD(2 * D - Mp) + 0.658 * sinD(2 * D) +
    0.214 * sinD(2 * Mp) - 0.186 * sinD(Ms) - 0.114 * sinD(2 * F)
  );
  return {
    sunL,                                          // longitude do Sol na eclíptica
    moonL,                                         // longitude da Lua na eclíptica
    node: norm360(Lp - F),                         // nó ascendente da órbita lunar
    gmst: norm360(280.46061837 + 360.98564736629 * d), // ângulo de rotação da Terra (Greenwich)
  };
}
const A = astronomy(CONFIG.date ? new Date(CONFIG.date) : new Date());

// Carrega a primeira textura que funcionar da lista (CDN primeiro, depois a cópia local)
function loadTexture(urls, onLoad) {
  const list = Array.isArray(urls) ? urls : [urls];
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const tryAt = (i) => {
    if (i >= list.length) { console.warn('[earth-cursor] textura não carregou:', list); return; }
    loader.load(list[i], onLoad, undefined, () => tryAt(i + 1));
  };
  tryAt(0);
}

/* ---------- Renderer / cena ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (err) {
  console.error('[earth-cursor] WebGL indisponível:', err);
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
Object.assign(renderer.domElement.style, {
  position: 'fixed',
  inset: '0',
  width: '100%',
  height: '100%',
  pointerEvents: 'none', // não atrapalha cliques no site
  zIndex: String(CONFIG.zIndex),
});
renderer.domElement.setAttribute('aria-hidden', 'true');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
camera.position.z = CAM_Z;

// No espaço quase não há luz ambiente: o lado da noite fica escuro de verdade
scene.add(new THREE.AmbientLight(0xffffff, 0.03));

/* ---------- Grupos: Terra, Lua e Sol seguem a geometria real ---------- */
const root = new THREE.Group();   // segue o mouse
scene.add(root);

const ecliptic = new THREE.Group(); // inclina o plano da órbita para a câmera olhar "de cima"
ecliptic.rotation.x = deg(CONFIG.cameraElevation);
root.add(ecliptic);

// Coordenadas reais da eclíptica; girado para o Sol ficar sempre do lado esquerdo da tela
const sky = new THREE.Group();
sky.rotation.y = deg(180 + CONFIG.sunTowardCamera - A.sunL);
ecliptic.add(sky);

// Direção do Sol visto da Terra (no referencial da tela), usada pelos shaders
const sunView = new THREE.Vector3(-1, 0, 0.2).normalize();

/* ---------- Sol: luz paralela vinda do espaço ---------- */
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(Math.cos(deg(A.sunL)), 0, -Math.sin(deg(A.sunL))).multiplyScalar(50);
sky.add(sun);
sky.add(sun.target); // alvo no centro da Terra

/* ---------- Eclipses reais (sombras em escala verdadeira) ---------- */
// Terra e Lua estão comprimidas na tela, então a sombra é calculada com as distâncias reais.
const ECL = {
  uEarth: { value: new THREE.Vector3() },       // centro da Terra (mundo)
  uMoon: { value: new THREE.Vector3() },        // centro da Lua (mundo)
  uAnti: { value: new THREE.Vector3(1, 0, 0) }, // direção Sol -> Terra (mundo)
  uUnit: { value: 1 },                          // tamanho de 1 raio da Terra no mundo
};
const ECL_HEAD = `
uniform vec3 uEarth;
uniform vec3 uMoon;
uniform vec3 uAnti;
uniform float uUnit;
varying vec3 vEclPos;
const float MOON_DIST = ${REAL_MOON_DIST.toFixed(1)};
const float MOON_R = ${(MOON.radius).toFixed(4)};
const float K_UMBRA_EARTH = ${((REAL_SUN_RADIUS - 1) / REAL_SUN_DIST).toFixed(6)};
const float K_PENUMBRA_EARTH = ${((REAL_SUN_RADIUS + 1) / REAL_SUN_DIST).toFixed(6)};
const float K_UMBRA_MOON = ${((REAL_SUN_RADIUS - MOON.radius) / REAL_SUN_DIST).toFixed(6)};
const float K_PENUMBRA_MOON = ${((REAL_SUN_RADIUS + MOON.radius) / REAL_SUN_DIST).toFixed(6)};

// Eclipse lunar: sombra da Terra caindo sobre este ponto da Lua (0 = sombra, 1 = iluminado)
float lunarShadow() {
  vec3 q = normalize(uMoon - uEarth) * MOON_DIST + (vEclPos - uMoon) / uUnit;
  float along = dot(q, uAnti);
  if (along <= 0.0) return 1.0;
  float perp = length(q - uAnti * along);
  return smoothstep(1.0 - along * K_UMBRA_EARTH, 1.0 + along * K_PENUMBRA_EARTH, perp);
}

// Eclipse solar: sombra da Lua caindo sobre este ponto da Terra (0 = sombra, 1 = iluminado)
float solarShadow() {
  vec3 m = normalize(uMoon - uEarth) * MOON_DIST;
  vec3 r = (vEclPos - uEarth) / uUnit - m;
  float along = dot(r, uAnti);
  if (along <= 0.0) return 1.0;
  float perp = length(r - uAnti * along);
  float inner = max(MOON_R - along * K_UMBRA_MOON, 0.0);
  return smoothstep(inner, MOON_R + along * K_PENUMBRA_MOON, perp);
}
`;

// Injeta a sombra de eclipse no material padrão do three.js
function addEclipse(material, key, fnName, tint) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ECL);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEclPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEclPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + ECL_HEAD)
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight *= mix(${tint}, vec3(1.0), ${fnName}());\n#include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => key; // programas diferentes para Terra e Lua
}

/* ---------- Terra ---------- */
// Eixo inclinado 23,44° em relação à órbita: a estação (inverno/verão) sai da data real
const earthTilt = new THREE.Group();
earthTilt.rotation.x = -deg(OBLIQUITY);
sky.add(earthTilt);

const earth = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 64),
  new THREE.MeshStandardMaterial({ color: 0x1a3a6b, roughness: 1, metalness: 0 })
);
earth.rotation.y = deg(A.gmst); // começa na hora real: o lado do dia é o que está sob o Sol agora
addEclipse(earth.material, 'earth-eclipse', 'solarShadow', 'vec3(0.12)');
earthTilt.add(earth);

loadTexture(CONFIG.texture, (tex) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  earth.material.map = tex;
  earth.material.color.set(0xffffff);
  earth.material.needsUpdate = true;
});

/* ---------- Luzes das cidades (só aparecem no lado da noite) ---------- */
const nightLights = new THREE.Mesh(
  new THREE.SphereGeometry(1.002, 64, 64),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: null }, uSun: { value: sunView } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      void main() {
        vUv = uv;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uSun;
      varying vec2 vUv;
      varying vec3 vN;
      void main() {
        float night = smoothstep(0.10, -0.15, dot(normalize(vN), uSun));
        vec3 c = texture2D(uMap, vUv).rgb * vec3(1.0, 0.85, 0.6) * night * 1.3;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
);
nightLights.visible = false;
earth.add(nightLights); // gira junto com a Terra

loadTexture(CONFIG.lights, (tex) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  nightLights.material.uniforms.uMap.value = tex;
  nightLights.visible = true;
});

/* ---------- Atmosfera (mais forte no lado iluminado) ---------- */
const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.14, 64, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uColor: { value: new THREE.Color(0.26, 0.65, 1.0) },
        uSun: { value: sunView },
      },
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vN;
        void main() {
          vN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uSun;
        varying vec3 vN;
        void main() {
          float i = pow(max(0.62 - dot(vN, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
          float lit = smoothstep(-0.35, 0.35, dot(normalize(vN), uSun));
          gl_FragColor = vec4(uColor, 1.0) * i * 0.9 * (0.1 + 0.9 * lit);
        }`,
    })
);
root.add(atmosphere);

/* ---------- Lua ---------- */
// Órbita real: inclinada 5,1° em relação à eclíptica, com o nó ascendente na posição de hoje
const moonNode = new THREE.Group();
moonNode.rotation.y = deg(A.node);
sky.add(moonNode);

const moonIncl = new THREE.Group();
moonIncl.rotation.x = deg(MOON.inclination);
moonNode.add(moonIncl);

const moonPivot = new THREE.Group();  // gira e leva a Lua ao redor da Terra
moonPivot.rotation.y = deg(A.moonL - A.node); // começa na posição (fase) real de hoje
moonIncl.add(moonPivot);

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(MOON.radius, 48, 48),
  new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1, metalness: 0 })
);
moon.position.x = MOON.orbitRadius;
moon.rotation.y = Math.PI; // a mesma face fica sempre voltada para a Terra
addEclipse(moon.material, 'moon-eclipse', 'lunarShadow', 'vec3(0.22, 0.06, 0.03)'); // eclipse: Lua avermelhada
moonPivot.add(moon);

loadTexture(MOON.texture, (tex) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  moon.material.map = tex;
  moon.material.color.set(0xffffff);
  moon.material.needsUpdate = true;
});

/* ---------- Cliques na Terra: acelera e, no 5º clique, superGirada + fumaça ---------- */
const SPEED_LEVELS = [1, 2.5, 5, 9, 15];   // multiplicador da rotação após 0..4 cliques
const CLICKS_FOR_SUPER = 5;                // quinto clique = superGirada
const clickState = { clicks: 0, idle: 0, mul: 1, boost: 0, heat: 0, smoke: 0 };
const WHITE = new THREE.Color(1, 1, 1);
const RED_TINT = new THREE.Color(1.0, 0.18, 0.1);
const ATMO_BLUE = new THREE.Color(0.26, 0.65, 1.0);
const ATMO_RED = new THREE.Color(1.0, 0.25, 0.1);

const SMOKE_MAX = 260;
const smokePos = new Float32Array(SMOKE_MAX * 3);
const smokeVel = new Float32Array(SMOKE_MAX * 3);
const smokeSize = new Float32Array(SMOKE_MAX);
const smokeAlpha = new Float32Array(SMOKE_MAX);
const smokeTone = new Float32Array(SMOKE_MAX);
const smokeAge = new Float32Array(SMOKE_MAX).fill(-1); // -1 = partícula livre
const smokeLife = new Float32Array(SMOKE_MAX);
const smokeBase = new Float32Array(SMOKE_MAX);
let smokeNext = 0;
let smokeCarry = 0;

const smokeGeo = new THREE.BufferGeometry();
smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3).setUsage(THREE.DynamicDrawUsage));
smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(smokeSize, 1).setUsage(THREE.DynamicDrawUsage));
smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(smokeAlpha, 1).setUsage(THREE.DynamicDrawUsage));
smokeGeo.setAttribute('aTone', new THREE.BufferAttribute(smokeTone, 1));

const smokeMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthTest: false,
  uniforms: { uScale: { value: 600 } },
  vertexShader: `
    attribute float aSize;
    attribute float aAlpha;
    attribute float aTone;
    uniform float uScale;
    varying float vAlpha;
    varying float vTone;
    void main() {
      vAlpha = aAlpha;
      vTone = aTone;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uScale / max(-mv.z, 0.1);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying float vAlpha;
    varying float vTone;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float a = smoothstep(1.0, 0.15, d);
      vec3 col = mix(vec3(0.28, 0.28, 0.30), vec3(0.82, 0.82, 0.84), vTone);
      gl_FragColor = vec4(col, a * vAlpha);
    }`,
});

const smoke = new THREE.Points(smokeGeo, smokeMaterial);
smoke.frustumCulled = false;
smoke.renderOrder = 10;
scene.add(smoke);

function emitSmoke() {
  const R = root.scale.x;
  const u = Math.random() * 2 - 1;
  const th = Math.random() * TAU;
  const s = Math.sqrt(1 - u * u);
  const dx = s * Math.cos(th);
  const dy = u;
  const dz = s * Math.sin(th);
  const i = smokeNext;
  smokeNext = (smokeNext + 1) % SMOKE_MAX;
  const sp = R * (0.35 + Math.random() * 0.7);

  smokePos[i * 3] = root.position.x + dx * R * 1.02;
  smokePos[i * 3 + 1] = root.position.y + dy * R * 1.02;
  smokePos[i * 3 + 2] = root.position.z + dz * R * 1.02;
  smokeVel[i * 3] = dx * sp;
  smokeVel[i * 3 + 1] = dy * sp + R * 0.35; // tende a subir
  smokeVel[i * 3 + 2] = dz * sp * 0.5;
  smokeAge[i] = 0;
  smokeLife[i] = 2.2 + Math.random() * 1.6;
  smokeBase[i] = R * (0.3 + Math.random() * 0.25);
  smokeTone[i] = Math.random();
}

function updateSmoke(dt) {
  if (clickState.smoke > 0) {
    clickState.smoke -= dt;
    smokeCarry += dt * 85;
    while (smokeCarry >= 1) { emitSmoke(); smokeCarry -= 1; }
  }
  const R = root.scale.x;
  const drag = Math.exp(-0.9 * dt);
  for (let i = 0; i < SMOKE_MAX; i++) {
    if (smokeAge[i] < 0) { smokeAlpha[i] = 0; continue; }
    smokeAge[i] += dt;
    const t = smokeAge[i] / smokeLife[i];
    if (t >= 1) { smokeAge[i] = -1; smokeAlpha[i] = 0; continue; }

    smokeVel[i * 3] *= drag;
    smokeVel[i * 3 + 1] = smokeVel[i * 3 + 1] * drag + R * 0.25 * dt;
    smokeVel[i * 3 + 2] *= drag;
    smokePos[i * 3] += smokeVel[i * 3] * dt;
    smokePos[i * 3 + 1] += smokeVel[i * 3 + 1] * dt;
    smokePos[i * 3 + 2] += smokeVel[i * 3 + 2] * dt;

    smokeSize[i] = smokeBase[i] * (1 + 2.6 * t);
    smokeAlpha[i] = 0.5 * Math.min(1, t * 10) * Math.pow(1 - t, 1.4);
  }
  smokeGeo.attributes.position.needsUpdate = true;
  smokeGeo.attributes.aSize.needsUpdate = true;
  smokeGeo.attributes.aAlpha.needsUpdate = true;
}

// Devolve o multiplicador total da velocidade de rotação neste frame
function updateClickEffects(dt) {
  const c = clickState;
  if (c.clicks > 0) {
    c.idle += dt;
    if (c.idle > 4) c.clicks = 0; // sem cliques por 4s: volta ao normal aos poucos
  }
  c.mul += (SPEED_LEVELS[c.clicks] - c.mul) * (1 - Math.exp(-4 * dt));
  c.boost *= Math.exp(-dt / 1.3);

  // a Terra fica avermelhada conforme acelera, bem vermelha na superGirada, e depois esfria até o normal
  const targetHeat = Math.max(c.clicks * 0.08, Math.min(1, c.boost / 50));
  const heatRate = targetHeat > c.heat ? 6 : 1.0; // esquenta rápido, esfria devagar
  c.heat += (targetHeat - c.heat) * (1 - Math.exp(-heatRate * dt));
  if (c.heat < 0.002) c.heat = 0;

  if (earth.material.map) earth.material.color.copy(WHITE).lerp(RED_TINT, c.heat * 0.85);
  earth.material.emissive.setHex(0xff2a05);
  earth.material.emissiveIntensity = c.heat * 0.5;
  atmosphere.material.uniforms.uColor.value.copy(ATMO_BLUE).lerp(ATMO_RED, c.heat);
  if (moon.material.map) moon.material.color.copy(WHITE).lerp(RED_TINT, c.heat * 0.5);

  return c.mul + c.boost;
}

function handleEarthClick(x, y) {
  const v = root.position.clone().project(camera);
  const cx = (v.x * 0.5 + 0.5) * window.innerWidth;
  const cy = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const radiusPx = (root.scale.x / (2 * halfH)) * window.innerHeight;
  if (Math.hypot(x - cx, y - cy) > Math.max(radiusPx * 1.35, 28)) return; // clicou fora da Terra

  const c = clickState;
  c.clicks += 1;
  c.idle = 0;
  if (c.clicks >= CLICKS_FOR_SUPER) {
    c.clicks = 0;
    c.boost = reduceMotion ? 8 : 50;      // superGirada
    c.smoke = reduceMotion ? 1.5 : 4;     // segundos emitindo fumaça
  }
}

/* ---------- Seguir o mouse ---------- */
const target = new THREE.Vector3(0, 0, 0);
let halfW = 1;
let halfH = 1;

function setTargetFromPointer(clientX, clientY) {
  const nx = (clientX / window.innerWidth) * 2 - 1;
  const ny = -((clientY / window.innerHeight) * 2 - 1);
  target.set(nx * halfW, ny * halfH, 0);
}
window.addEventListener('pointermove', (e) => setTargetFromPointer(e.clientX, e.clientY), { passive: true });
window.addEventListener(
  'pointerdown',
  (e) => {
    handleEarthClick(e.clientX, e.clientY);
    setTargetFromPointer(e.clientX, e.clientY);
  },
  { passive: true }
);

/* ---------- Resize ---------- */
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  halfH = Math.tan(deg(FOV / 2)) * CAM_Z;
  halfW = halfH * camera.aspect;

  // escala do tamanho das partículas de fumaça (em pixels do buffer de desenho)
  smokeMaterial.uniforms.uScale.value =
    renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(deg(FOV / 2)));

  const outerRadius = (MOON.orbitRadius + MOON.radius) * 1.05;
  const visible = Math.min(halfH * 2, halfW * 2);
  root.scale.setScalar((visible * CONFIG.sizeVsViewport) / (outerRadius * 2));
}
window.addEventListener('resize', resize);
resize();

/* ---------- Posição do Sol neste frame (para sombras e brilho) ---------- */
const sunWorld = new THREE.Vector3();
function updateSunUniforms() {
  root.updateMatrixWorld(true);
  earth.getWorldPosition(ECL.uEarth.value);
  moon.getWorldPosition(ECL.uMoon.value);
  sun.getWorldPosition(sunWorld);
  ECL.uAnti.value.copy(ECL.uEarth.value).sub(sunWorld).normalize(); // do Sol para a Terra
  ECL.uUnit.value = root.scale.x;
  sunView.copy(sunWorld).sub(ECL.uEarth.value).normalize();         // da Terra para o Sol (câmera sem rotação)
}

/* ---------- Loop ---------- */
const clock = new THREE.Clock();
const earthRate = ((CONFIG.clockwise ? -1 : 1) * TAU) / CONFIG.secondsPerRotation; // 1 dia solar por volta
const moonSec = MOON.realRatio ? CONFIG.secondsPerRotation * SYNODIC_DAYS : MOON.orbitSec;
const moonRate = TAU / moonSec; // a Lua anda para leste, como a Terra gira (mesmo sentido)
const lean = new THREE.Vector2();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);

  // posição suave até o mouse
  const k = 1 - Math.exp(-CONFIG.followSpeed * (reduceMotion ? 0.5 : 1) * dt);
  const dx = target.x - root.position.x;
  const dy = target.y - root.position.y;
  root.position.x += dx * k;
  root.position.y += dy * k;

  // inclina levemente na direção do movimento
  const lk = 1 - Math.exp(-6 * dt);
  lean.x += (THREE.MathUtils.clamp(-dy * 0.12, -0.5, 0.5) - lean.x) * lk;
  lean.y += (THREE.MathUtils.clamp(dx * 0.12, -0.5, 0.5) - lean.y) * lk;
  root.rotation.x = lean.x;
  root.rotation.y = lean.y;

  // cliques na Terra aceleram a rotação (5º clique = superGirada + fumaça)
  const boost = updateClickEffects(dt);
  const orbitBoost = 1 + (boost - 1) * 0.3; // a Lua acompanha, mais de leve
  updateSmoke(dt);

  // Terra gira no próprio eixo (dia e noite)
  earth.rotation.y += earthRate * speedFactor * boost * dt;

  // Lua orbita a Terra (fases)
  moonPivot.rotation.y += moonRate * speedFactor * orbitBoost * dt;

  updateSunUniforms();
  renderer.render(scene, camera);
});
})();
