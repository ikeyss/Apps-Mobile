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
  secondsPerRotation: 12,   // quanto dura 1 dia (meio-dia até o meio-dia seguinte) na tela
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
  realRatio: false,      // true = proporção real (29,53 dias por volta, bem lenta); false = usa orbitSec
  orbitSec: 48,          // segundos para a Lua dar uma volta (e passar por todas as fases)
};

// Cliques na Terra
const CLICKS = {
  fireAt: 20,            // do 20º clique em diante a Terra pega fogo (e o fogo cresce a cada clique)
  explodeAt: 25,         // 25º clique seguido = explosão
  rebirthAt: 7.6,        // segundos depois da explosão até a Terra começar a nascer de novo
  birthSec: 5.5,         // quanto leva para crescer do tamanho de um grão até o normal
  fragments: 60000,      // pedaços visíveis na explosão
  maxSpeed: 90,          // limite da velocidade de rotação (múltiplo do normal)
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

// Lê as cores da textura para que os pedaços da explosão tenham as cores dos continentes e oceanos
let earthSampler = null;
let moonSampler = null;
function makeSampler(img) {
  try {
    const W = 1024, H = 512;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    const data = ctx.getImageData(0, 0, W, H).data;
    return (u, v) => {
      const x = Math.min(W - 1, Math.max(0, (u * W) | 0));
      const y = Math.min(H - 1, Math.max(0, ((1 - v) * H) | 0));
      const k = (y * W + x) * 4;
      return [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255];
    };
  } catch (err) {
    return null; // sem permissão de leitura: usa uma paleta padrão
  }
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
  earthSampler = makeSampler(tex.image);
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
  moonSampler = makeSampler(tex.image);
});

/* ---------- Estado dos cliques ---------- */
// Cada clique acelera Terra e Lua, deixa a Terra mais vermelha e aumenta a fumaça.
// No 20º clique ela pega fogo e, no 25º, explode.
// Sem cliques, tudo esfria aos poucos e volta ao normal.
const SPEED_LEVELS = [1, 2.5, 5, 9, 15];   // multiplicador da rotação após 0..4 cliques
const speedForClicks = (n) => (n < SPEED_LEVELS.length ? SPEED_LEVELS[n] : 15 + (n - 4) * 3);
const clickState = { clicks: 0, idle: 0, decay: 0, mul: 1, boost: 0, heat: 0, fire: 0, smoke: 0, kick: 0 };
const WHITE = new THREE.Color(1, 1, 1);
const RED_TINT = new THREE.Color(1.0, 0.18, 0.1);
const ATMO_BLUE = new THREE.Color(0.26, 0.65, 1.0);
const ATMO_RED = new THREE.Color(1.0, 0.25, 0.1);
const EMIS_RED = new THREE.Color(0xff2a05);
const EMIS_WHITE = new THREE.Color(0xffc080);

// Fases: 'normal' -> 'exploding' (pedaços voando) -> 'reborn' (nascendo e crescendo) -> 'normal'
let phase = 'normal';
let phaseT = 0;
let bodyScale = 1; // tamanho da Terra, da Lua e da atmosfera (1 = normal)
const explodeAt = new THREE.Vector3();
const stageOf = () => Math.min(clickState.clicks / (CLICKS.explodeAt - 1), 1); // 0..1 até a explosão

/* ---------- Fumaça ---------- */
const SMOKE_MAX = 4000;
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
let burstCarry = 0;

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

// stage 0..1: quanto mais perto da explosão, mais fumaça grossa e rápida.
// volume = true: fumaça nascendo de dentro da Terra (explosão).
function emitSmoke(stage, volume) {
  const R = root.scale.x;
  const u = Math.random() * 2 - 1;
  const th = Math.random() * TAU;
  const s = Math.sqrt(1 - u * u);
  const dx = s * Math.cos(th);
  const dy = u;
  const dz = s * Math.sin(th);
  const i = smokeNext;
  smokeNext = (smokeNext + 1) % SMOKE_MAX;
  const grow = 1 + stage * 0.9;
  const r0 = volume ? Math.cbrt(Math.random()) * 0.95 : 1.02;
  const sp = R * (0.35 + Math.random() * 0.7) * grow * (volume ? 2.2 : 1);
  const origin = volume ? explodeAt : root.position;

  smokePos[i * 3] = origin.x + dx * R * r0;
  smokePos[i * 3 + 1] = origin.y + dy * R * r0;
  smokePos[i * 3 + 2] = origin.z + dz * R * r0;
  smokeVel[i * 3] = dx * sp;
  smokeVel[i * 3 + 1] = dy * sp + R * 0.35; // tende a subir
  smokeVel[i * 3 + 2] = dz * sp * 0.5;
  smokeAge[i] = 0;
  smokeLife[i] = (volume ? 2.6 : 2.2) + Math.random() * (volume ? 2.0 : 1.6);
  smokeBase[i] = R * (0.3 + Math.random() * 0.25) * grow * (volume ? 1.5 : 1);
  smokeTone[i] = volume ? Math.random() * 0.55 : Math.random(); // da explosão: mais escura
}

function updateSmoke(dt) {
  // taxa de emissão: cresce com os cliques; o 5º clique, 10º... dão rajadas extras
  let rate = 0;
  if (phase === 'normal') {
    if (clickState.clicks >= 5) rate = 60 + (clickState.clicks - 4) * 55;
    if (clickState.smoke > 0) { clickState.smoke -= dt; rate = Math.max(rate, 85); }
  }
  if (rate > 0) {
    smokeCarry += dt * rate;
    const stage = stageOf();
    while (smokeCarry >= 1) { emitSmoke(stage, false); smokeCarry -= 1; }
  } else {
    smokeCarry = 0;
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

/* ---------- Explosão: pedaços, clarão e onda de choque ---------- */
const N = CLICKS.fragments;
const N_MOON = Math.floor(N * 0.18);
const dStart = new Float32Array(N * 3);
const dVel = new Float32Array(N * 3);
const dInfo = new Float32Array(N * 4);   // tamanho, vida, sorteio, calor
const dColor = new Float32Array(N * 3);

const debrisGeo = new THREE.BufferGeometry();
debrisGeo.setAttribute('position', new THREE.BufferAttribute(dStart, 3));
debrisGeo.setAttribute('aVel', new THREE.BufferAttribute(dVel, 3));
debrisGeo.setAttribute('aInfo', new THREE.BufferAttribute(dInfo, 4));
debrisGeo.setAttribute('aColor', new THREE.BufferAttribute(dColor, 3));

// A posição de cada pedaço é calculada na placa de vídeo: início + velocidade com atrito
const debrisMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthTest: false,
  uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uK: { value: 0.28 } },
  vertexShader: `
    attribute vec3 aVel;
    attribute vec4 aInfo;
    attribute vec3 aColor;
    uniform float uTime;
    uniform float uScale;
    uniform float uK;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float t = uTime;
      float d = (1.0 - exp(-uK * t)) / uK;
      vec3 pos = position + aVel * d;
      float f = clamp(1.0 - t / aInfo.y, 0.0, 1.0);
      vAlpha = clamp(f * 2.5, 0.0, 1.0);
      float hot = aInfo.w * exp(-t * 0.8);
      vec3 c = mix(aColor, vec3(1.0, 0.55, 0.15), hot);
      c += vec3(1.0, 0.8, 0.5) * exp(-t * 5.0) * aInfo.w;
      vColor = c;
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = aInfo.x * uScale / max(-mv.z, 0.1) * (0.5 + 0.5 * f);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float a = smoothstep(1.0, 0.55, d) * vAlpha;
      if (a < 0.01) discard;
      gl_FragColor = vec4(vColor, a);
    }`,
});
const debris = new THREE.Points(debrisGeo, debrisMaterial);
debris.frustumCulled = false;
debris.renderOrder = 9;
debris.visible = false;
scene.add(debris);

// Clarão e onda de choque: planos que sempre olham para a câmera, com brilho aditivo
function makeGlow(body) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // luz aditiva com alfa "pré-multiplicado": onde não há brilho, o canvas continua transparente
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: { uAlpha: { value: 0 }, uColor: { value: new THREE.Color(1, 1, 1) }, uR: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uAlpha;
        uniform vec3 uColor;
        uniform float uR;
        varying vec2 vUv;
        void main() {
          float r = length(vUv - 0.5) * 2.0;
          ${body}
        }`,
    })
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  scene.add(mesh);
  return mesh;
}
const GLOW_BODY = 'float g = pow(max(1.0 - r, 0.0), 2.0); float a = clamp(g * uAlpha, 0.0, 1.0); gl_FragColor = vec4(uColor * a, a);';
const flashGlow = makeGlow(GLOW_BODY);
const birthGlow = makeGlow(GLOW_BODY);
const shockRing = makeGlow(
  'float ring = smoothstep(uR - 0.10, uR, r) * (1.0 - smoothstep(uR, uR + 0.015, r)); float a = clamp(ring * uAlpha, 0.0, 1.0); gl_FragColor = vec4(uColor * a, a);'
);
shockRing.material.uniforms.uColor.value.setRGB(1.0, 0.8, 0.55);

const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

function setBodyScale(s) {
  bodyScale = s;
  ecliptic.scale.setScalar(s);
  atmosphere.scale.setScalar(s);
}

// Sorteia os pedaços dentro de uma esfera (a Terra ou a Lua), com as cores da textura
const _p = new THREE.Vector3();
const _c = new THREE.Vector3();
function fillDebris(from, to, mesh, sampler, localR, Rw, isMoon) {
  mesh.getWorldPosition(_c);
  const m = mesh.matrixWorld;
  for (let i = from; i < to; i++) {
    const th = Math.random() * TAU;
    const u = Math.random() * 2 - 1;
    const s = Math.sqrt(1 - u * u);
    const lx = s * Math.cos(th), ly = u, lz = s * Math.sin(th); // direção local (para achar a cor)
    const rr = Math.cbrt(Math.random());                         // 0 = centro, 1 = superfície
    _p.set(lx * rr * localR, ly * rr * localR, lz * rr * localR).applyMatrix4(m);

    const k3 = i * 3;
    dStart[k3] = _p.x; dStart[k3 + 1] = _p.y; dStart[k3 + 2] = _p.z;

    // velocidade: para fora do centro, com desordem; poucos pedaços muito rápidos
    let vx = _p.x - _c.x, vy = _p.y - _c.y, vz = _p.z - _c.z;
    const len = Math.hypot(vx, vy, vz) || 1;
    vx = vx / len + (Math.random() - 0.5) * 0.9;
    vy = vy / len + (Math.random() - 0.5) * 0.9;
    vz = (vz / len + (Math.random() - 0.5) * 0.9) * 0.5;
    const l2 = Math.hypot(vx, vy, vz) || 1;
    const speed = (0.35 + Math.pow(Math.random(), 2.2) * 5.8) * Rw;
    dVel[k3] = (vx / l2) * speed; dVel[k3 + 1] = (vy / l2) * speed; dVel[k3 + 2] = (vz / l2) * speed;

    const k4 = i * 4;
    dInfo[k4] = Rw * (0.035 + Math.pow(Math.random(), 4) * 0.16); // tamanho
    dInfo[k4 + 1] = 3.2 + Math.random() * 4.2;                    // vida (s)
    dInfo[k4 + 2] = Math.random();
    const inner = rr < 0.72;
    dInfo[k4 + 3] = inner ? 1 : (isMoon ? 0.25 : 0.4) * Math.random(); // calor: o miolo nasce em brasa

    let r, g, b;
    if (inner && !isMoon) {          // magma
      r = 1; g = 0.35 + Math.random() * 0.35; b = 0.06;
    } else {
      let col = null;
      if (sampler) {
        const lon = Math.atan2(-lz, lx);
        const lat = Math.asin(ly);
        col = sampler(0.5 + lon / TAU, 0.5 + lat / Math.PI);
      }
      if (col) {
        const k = 0.75 + Math.random() * 0.5;
        r = Math.min(1, col[0] * k); g = Math.min(1, col[1] * k); b = Math.min(1, col[2] * k);
      } else if (isMoon) {
        r = g = b = 0.35 + Math.random() * 0.4;
      } else {
        const q = Math.random();
        if (q < 0.55) { r = 0.1; g = 0.25; b = 0.5; }
        else if (q < 0.8) { r = 0.25; g = 0.4; b = 0.18; }
        else if (q < 0.93) { r = 0.55; g = 0.42; b = 0.28; }
        else { r = g = b = 0.9; }
      }
    }
    dColor[k3] = r; dColor[k3 + 1] = g; dColor[k3 + 2] = b;
  }
}

function explode() {
  root.updateMatrixWorld(true);
  earth.getWorldPosition(explodeAt);
  const Rw = root.scale.x * bodyScale;
  fillDebris(0, N - N_MOON, earth, earthSampler, 1, Rw, false);
  fillDebris(N - N_MOON, N, moon, moonSampler, MOON.radius, Rw, true);
  for (const name of ['position', 'aVel', 'aInfo', 'aColor']) debrisGeo.attributes[name].needsUpdate = true;
  debrisMaterial.uniforms.uTime.value = 0;
  debris.visible = true;

  // some o planeta e a atmosfera; reinicia o estado dos cliques
  ecliptic.visible = false;
  atmosphere.visible = false;
  Object.assign(clickState, { clicks: 0, idle: 0, decay: 0, mul: 1, boost: 0, heat: 0, fire: 0, smoke: 0, kick: 0 });
  ecliptic.position.set(0, 0, 0);
  atmosphere.position.set(0, 0, 0);

  // explosão de fumaça saindo de dentro
  for (let i = 0; i < 1400; i++) emitSmoke(1, true);
  for (let i = 0; i < 1200; i++) emitFlame(1, true); // bola de fogo
  burstCarry = 0;

  flashGlow.position.copy(explodeAt);
  shockRing.position.copy(explodeAt);
  phase = 'exploding';
  phaseT = 0;
}

function beginRebirth() {
  phase = 'reborn';
  phaseT = 0;
  debris.visible = false;
  flashGlow.visible = false;
  shockRing.visible = false;
  setBodyScale(0.001);
  ecliptic.visible = true;
  atmosphere.visible = true;
  clickState.boost = 10; // nasce girando rápido e vai se acalmando
  birthGlow.material.uniforms.uColor.value.setRGB(0.55, 0.8, 1.0);
}

function updateExplosion(dt) {
  if (phase === 'normal') return;
  phaseT += dt;
  const t = phaseT;
  const Rw = root.scale.x;

  if (phase === 'exploding') {
    debrisMaterial.uniforms.uTime.value = t;

    // clarão
    const fa = Math.max(0, 1 - t / 0.9);
    flashGlow.visible = fa > 0;
    flashGlow.material.uniforms.uAlpha.value = fa * fa * 1.2;
    flashGlow.material.uniforms.uColor.value.setRGB(1.0, 0.72, 0.4);
    flashGlow.scale.setScalar(Rw * (3 + t * 9));

    // onda de choque atravessando a tela
    const sr = Math.min(t / 1.8, 1);
    shockRing.visible = sr < 1;
    shockRing.material.uniforms.uR.value = easeOutCubic(sr);
    shockRing.material.uniforms.uAlpha.value = (1 - sr) * (1 - sr) * 0.8;
    shockRing.scale.setScalar(Math.hypot(halfW, halfH) * 2);

    // a tela treme
    if (!reduceMotion && t < 0.9) {
      const a = 18 * Math.pow(1 - t / 0.9, 2);
      renderer.domElement.style.transform =
        `translate(${((Math.random() - 0.5) * a * 2).toFixed(1)}px, ${((Math.random() - 0.5) * a * 2).toFixed(1)}px)`;
    } else {
      renderer.domElement.style.transform = '';
    }

    // mais fumaça nos primeiros instantes; depois ela só vai diminuindo
    if (t < 1.4) {
      burstCarry += dt * 1100;
      while (burstCarry >= 1) { emitSmoke(1, true); burstCarry -= 1; }
    }

    if (t >= CLICKS.rebirthAt) beginRebirth();
  } else if (phase === 'reborn') {
    const x = Math.min(t / CLICKS.birthSec, 1);
    setBodyScale(Math.max(0.001, easeOutBack(x)));

    // brilho azulado do nascimento, seguindo a Terra
    const ba = Math.max(0, 1 - t / 1.6);
    birthGlow.visible = ba > 0;
    birthGlow.position.copy(root.position);
    birthGlow.material.uniforms.uAlpha.value = ba * ba * 0.7;
    birthGlow.scale.setScalar(Rw * (1.5 + x * 2.5));

    if (x >= 1) {
      setBodyScale(1);
      birthGlow.visible = false;
      phase = 'normal';
    }
  }
}

/* ---------- Fogo: a Terra pega fogo a partir do 20º clique ---------- */
const FLAME_MAX = 3200;
const flamePos = new Float32Array(FLAME_MAX * 3);
const flameVel = new Float32Array(FLAME_MAX * 3);
const flameSize = new Float32Array(FLAME_MAX);
const flameT = new Float32Array(FLAME_MAX);                // idade de 0 a 1
const flameAge = new Float32Array(FLAME_MAX).fill(-1);     // -1 = chama livre
const flameLife = new Float32Array(FLAME_MAX);
const flameBase = new Float32Array(FLAME_MAX);
let flameNext = 0;
let flameCarry = 0;

const flameGeo = new THREE.BufferGeometry();
flameGeo.setAttribute('position', new THREE.BufferAttribute(flamePos, 3).setUsage(THREE.DynamicDrawUsage));
flameGeo.setAttribute('aSize', new THREE.BufferAttribute(flameSize, 1).setUsage(THREE.DynamicDrawUsage));
flameGeo.setAttribute('aT', new THREE.BufferAttribute(flameT, 1).setUsage(THREE.DynamicDrawUsage));

const flameMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: THREE.AdditiveBlending,
  uniforms: { uScale: { value: 600 } },
  vertexShader: `
    attribute float aSize;
    attribute float aT;
    uniform float uScale;
    varying float vT;
    void main() {
      vT = aT;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uScale / max(-mv.z, 0.1);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying float vT;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float a = smoothstep(1.0, 0.0, d);
      vec3 col = mix(vec3(1.0, 0.95, 0.6), vec3(1.0, 0.42, 0.06), smoothstep(0.0, 0.35, vT));
      col = mix(col, vec3(0.55, 0.06, 0.02), smoothstep(0.35, 0.95, vT));
      float fade = smoothstep(0.0, 0.08, vT) * pow(1.0 - clamp(vT, 0.0, 1.0), 1.2);
      gl_FragColor = vec4(col, a * fade * 0.85);
    }`,
});
const flames = new THREE.Points(flameGeo, flameMaterial);
flames.frustumCulled = false;
flames.renderOrder = 11;
scene.add(flames);

// brilho alaranjado ao redor da Terra em chamas
const flameGlow = makeGlow(GLOW_BODY);
flameGlow.material.uniforms.uColor.value.setRGB(1.0, 0.42, 0.08);

// level 0..1: quanto mais fogo, maiores e mais rápidas as chamas. volume = true: bola de fogo da explosão.
function emitFlame(level, volume) {
  const R = root.scale.x;
  const u = Math.random() * 2 - 1;
  const th = Math.random() * TAU;
  const s = Math.sqrt(1 - u * u);
  const dx = s * Math.cos(th);
  const dy = u;
  const dz = s * Math.sin(th);
  const i = flameNext;
  flameNext = (flameNext + 1) % FLAME_MAX;
  const r0 = volume ? Math.cbrt(Math.random()) * 0.95 : 1.0;
  const origin = volume ? explodeAt : root.position;
  const sp = R * (0.4 + Math.random() * 0.9) * (0.6 + level * 1.4) * (volume ? 2.6 : 1);

  flamePos[i * 3] = origin.x + dx * R * r0;
  flamePos[i * 3 + 1] = origin.y + dy * R * r0;
  flamePos[i * 3 + 2] = origin.z + dz * R * r0;
  flameVel[i * 3] = dx * sp;
  flameVel[i * 3 + 1] = dy * sp + R * 0.5; // as chamas sobem
  flameVel[i * 3 + 2] = dz * sp * 0.5;
  flameAge[i] = 0;
  flameLife[i] = (volume ? 0.8 : 0.45) + Math.random() * (volume ? 1.0 : 0.8) * (0.7 + level * 0.6);
  flameBase[i] = R * (0.28 + Math.random() * 0.35) * (0.7 + level * 0.9) * (volume ? 1.4 : 1);
}

function updateFlames(dt) {
  const c = clickState;
  const R = root.scale.x;
  if (phase === 'normal' && c.fire > 0) {
    flameCarry += dt * (140 + c.fire * 1500);
    while (flameCarry >= 1) { emitFlame(c.fire, false); flameCarry -= 1; }
  } else {
    flameCarry = 0;
  }

  const drag = Math.exp(-1.6 * dt);
  for (let i = 0; i < FLAME_MAX; i++) {
    if (flameAge[i] < 0) { flameSize[i] = 0; flameT[i] = 2; continue; }
    flameAge[i] += dt;
    const t = flameAge[i] / flameLife[i];
    if (t >= 1) { flameAge[i] = -1; flameSize[i] = 0; flameT[i] = 2; continue; }

    flameVel[i * 3] *= drag;
    flameVel[i * 3 + 1] = flameVel[i * 3 + 1] * drag + R * 1.2 * dt;
    flameVel[i * 3 + 2] *= drag;
    flamePos[i * 3] += flameVel[i * 3] * dt;
    flamePos[i * 3 + 1] += flameVel[i * 3 + 1] * dt;
    flamePos[i * 3 + 2] += flameVel[i * 3 + 2] * dt;

    flameT[i] = t;
    flameSize[i] = flameBase[i] * (0.5 + 1.4 * t);
  }
  flameGeo.attributes.position.needsUpdate = true;
  flameGeo.attributes.aSize.needsUpdate = true;
  flameGeo.attributes.aT.needsUpdate = true;

  // aura alaranjada que pulsa e cresce com o fogo
  const on = phase === 'normal' && c.fire > 0.01;
  flameGlow.visible = on;
  if (on) {
    flameGlow.position.copy(root.position);
    flameGlow.scale.setScalar(R * (1.5 + c.fire * 1.8));
    flameGlow.material.uniforms.uAlpha.value = (0.12 + c.fire * 0.5) * (0.75 + Math.random() * 0.25);
  }
}

/* ---------- Efeitos dos cliques (velocidade, calor, tremor) ---------- */
// Devolve o multiplicador total da velocidade de rotação neste frame
function updateClickEffects(dt) {
  const c = clickState;
  if (c.clicks > 0) {
    c.idle += dt;
    if (c.idle > 3) { // sem cliques por 3s: esfria aos poucos, um nível a cada 0,35s
      c.decay += dt;
      while (c.decay > 0.35 && c.clicks > 0) { c.clicks -= 1; c.decay -= 0.35; }
    }
  } else {
    c.decay = 0;
  }
  c.mul += (speedForClicks(c.clicks) - c.mul) * (1 - Math.exp(-4 * dt));
  c.boost *= Math.exp(-dt / 1.3);
  c.kick *= Math.exp(-dt / 0.25);

  // o vermelho fica mais intenso a cada clique, até o 20º, quando ela pega fogo
  const targetHeat = Math.max(Math.min(1, c.clicks / CLICKS.fireAt), Math.min(1, c.boost / 50));
  const heatRate = targetHeat > c.heat ? 6 : 1.0; // esquenta rápido, esfria devagar
  c.heat += (targetHeat - c.heat) * (1 - Math.exp(-heatRate * dt));
  if (c.heat < 0.002) c.heat = 0;

  // fogo: nasce no 20º clique e cresce até o 25º
  const targetFire = c.clicks >= CLICKS.fireAt
    ? Math.min(1, (c.clicks - CLICKS.fireAt + 1) / (CLICKS.explodeAt - CLICKS.fireAt)) : 0;
  c.fire += (targetFire - c.fire) * (1 - Math.exp(-(targetFire > c.fire ? 5 : 1.5) * dt));
  if (c.fire < 0.002) c.fire = 0;

  if (earth.material.map) earth.material.color.copy(WHITE).lerp(RED_TINT, c.heat * 0.9);
  earth.material.emissive.copy(EMIS_RED).lerp(EMIS_WHITE, c.fire * 0.7);
  earth.material.emissiveIntensity = Math.pow(c.heat, 1.6) * 0.9 + c.fire * 0.9;
  atmosphere.material.uniforms.uColor.value.copy(ATMO_BLUE).lerp(ATMO_RED, c.heat);
  if (moon.material.map) moon.material.color.copy(WHITE).lerp(RED_TINT, c.heat * 0.5);

  // tremor: cresce com os cliques e dá um tranco a cada clique
  const stage = stageOf();
  const amp = (stage * stage * 0.14 + c.kick * 0.035 * (1 + stage * 2)) * (reduceMotion ? 0.2 : 1);
  ecliptic.position.set((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp * 2, 0);
  atmosphere.position.copy(ecliptic.position);

  return Math.min(c.mul + c.boost, CLICKS.maxSpeed);
}

function handleEarthClick(x, y) {
  if (phase !== 'normal') return; // durante a explosão e o renascimento, cliques não contam
  const v = root.position.clone().project(camera);
  const cx = (v.x * 0.5 + 0.5) * window.innerWidth;
  const cy = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const radiusPx = (root.scale.x / (2 * halfH)) * window.innerHeight;
  if (Math.hypot(x - cx, y - cy) > Math.max(radiusPx * 1.35, 28)) return; // clicou fora da Terra

  const c = clickState;
  c.clicks += 1;
  c.idle = 0;
  c.decay = 0;
  c.kick = 1;
  c.boost += 4;
  if (c.clicks >= CLICKS.explodeAt) { explode(); return; }
  if (c.clicks === CLICKS.fireAt) { for (let i = 0; i < 500; i++) emitFlame(0.6, false); } // pega fogo!
  if (c.clicks % 5 === 0) { // 5º, 10º, 15º e 20º clique: superGirada com rajada de fumaça
    c.boost = Math.max(c.boost, reduceMotion ? 8 : 50 + (c.clicks - 5) * 4);
    c.smoke = Math.max(c.smoke, reduceMotion ? 1.5 : 4);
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

  // escala do tamanho das partículas (em pixels do buffer de desenho)
  const pointScale = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(deg(FOV / 2)));
  smokeMaterial.uniforms.uScale.value = pointScale;
  debrisMaterial.uniforms.uScale.value = pointScale;
  flameMaterial.uniforms.uScale.value = pointScale;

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
  ECL.uUnit.value = root.scale.x * bodyScale;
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

  // cliques na Terra aceleram a rotação; muitos cliques seguidos explodem a Terra
  const boost = updateClickEffects(dt);
  const orbitBoost = 1 + (boost - 1) * 0.3; // a Lua acompanha, mais de leve
  updateSmoke(dt);
  updateFlames(dt);
  updateExplosion(dt);

  // Terra gira no próprio eixo (dia e noite)
  earth.rotation.y += earthRate * speedFactor * boost * dt;

  // Lua orbita a Terra (fases)
  moonPivot.rotation.y += moonRate * speedFactor * orbitBoost * dt;

  updateSunUniforms();
  renderer.render(scene, camera);
});
})();
