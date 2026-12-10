import * as THREE from 'three';

const $ = (selector) => document.querySelector(selector);
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(pointer:fine)').matches;

const slides = [
  {
    title: 'Моменты,<br>которые <em>вкуснее</em><br>слов.',
    description: 'CRÈME — место, где аромат свежего кофе встречается с искусством кондитерского мастерства. Замедлитесь. Почувствуйте момент.',
    name: 'Velvet Latte', price: '590 ₽', eyebrow: 'Москва · кофе и искусство', coffee: '#382016', foam: '#c99568', accent: '#c99c70'
  },
  {
    title: 'Лёгкость,<br>которую хочется<br><em>смаковать.</em>',
    description: 'Нежная молочная текстура, мягкая карамель и тонкий кофейный аромат. Маленькое удовольствие без повода.',
    name: 'Caramel Cloud', price: '650 ₽', eyebrow: 'Сезонная коллекция · limited', coffee: '#684126', foam: '#e5cda9', accent: '#e0bd91'
  },
  {
    title: 'Глубина<br>настоящего<br><em>вкуса.</em>',
    description: 'Насыщенный эспрессо встречается с тёмным шоколадом. Характерный вкус для тех, кто выбирает выразительные сочетания.',
    name: 'Mocha Noir', price: '620 ₽', eyebrow: 'Авторская коллекция · signature', coffee: '#24120d', foam: '#8b5a3a', accent: '#b67c50'
  }
];
let activeSlide = 0;
let sceneApi = null;

// --- РАЗБИВКА ТЕКСТА НА БУКВЫ ---
function prepareScatter(element) {
  if (!element) return;
  const nodes = Array.from(element.childNodes);
  nodes.forEach(node => {
    if (node.nodeType === 3) {
      const text = node.nodeValue;
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < text.length; i++) {
        if (text[i] === ' ') {
          fragment.appendChild(document.createTextNode(' '));
        } else {
          const span = document.createElement('span');
          span.textContent = text[i];
          span.style.display = 'inline-block';
          span.style.transition = 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.4s ease';
          fragment.appendChild(span);
        }
      }
      node.parentNode.replaceChild(fragment, node);
    } else if (node.nodeType === 1 && node.tagName !== 'BR') {
      prepareScatter(node);
    }
  });
}

function applyHoverEffect(element) {
  if (!element || !isFinePointer || prefersReducedMotion) return;
  element.onmouseenter = () => {
    const spans = element.querySelectorAll('span');
    spans.forEach(span => {
      const x = (Math.random() - 0.5) * 120;
      const y = (Math.random() - 0.5) * 120;
      const scale = 0.3 + Math.random() * 0.4;
      const rotate = (Math.random() - 0.5) * 90;
      span.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`;
      span.style.color = '#c79b6e';
    });
  };
  element.onmouseleave = () => {
    const spans = element.querySelectorAll('span');
    spans.forEach(span => {
      span.style.transform = '';
      span.style.color = '';
    });
  };
}

const heroTitle = document.querySelector('#heroTitle');
if (heroTitle) { prepareScatter(heroTitle); applyHoverEffect(heroTitle); }
document.querySelectorAll('h2').forEach(h2 => { prepareScatter(h2); applyHoverEffect(h2); });

// --- SLIDER с защитой от двойных кликов ---
let slideTimer = null;
function setSlide(index) {
  activeSlide = (index + slides.length) % slides.length;
  const slide = slides[activeSlide];
  const title = $('#heroTitle');
  if (slideTimer) clearTimeout(slideTimer);
  title.classList.add('is-changing');
  slideTimer = window.setTimeout(() => {
    title.innerHTML = slide.title;
    prepareScatter(title);
    applyHoverEffect(title);
    $('#heroDescription').textContent = slide.description;
    $('#drinkName').textContent = slide.name;
    $('#drinkPrice').textContent = slide.price;
    $('#heroEyebrow').textContent = slide.eyebrow;
    $('#slideNumber').textContent = String(activeSlide + 1).padStart(2, '0');
    document.querySelectorAll('.slider-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === activeSlide));
    sceneApi?.setDrink(slide, activeSlide);
    title.classList.remove('is-changing');
  }, 180);
}
$('#slidePrev').addEventListener('click', () => setSlide(activeSlide - 1));
$('#slideNext').addEventListener('click', () => setSlide(activeSlide + 1));
document.querySelectorAll('.slider-dot').forEach(dot => dot.addEventListener('click', () => setSlide(Number(dot.dataset.slide))));

// --- МАГНИТНЫЕ КНОПКИ (rAF lerp) ---
if (isFinePointer && !prefersReducedMotion) {
  document.querySelectorAll('.button, .slider-arrow').forEach(el => {
    el.classList.add('magnetic');
    let mx = 0, my = 0, cx = 0, cy = 0;
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      mx = e.clientX - rect.left - rect.width / 2;
      my = e.clientY - rect.top - rect.height / 2;
    });
    el.addEventListener('mouseleave', () => { mx = 0; my = 0; });
    const tick = () => {
      cx += (mx - cx) * 0.15;
      cy += (my - cy) * 0.15;
      el.style.transform = `translate(${cx * 0.4}px, ${cy * 0.4}px)`;
      requestAnimationFrame(tick);
    };
    tick();
  });
}

// --- МОБИЛЬНОЕ МЕНЮ ---
const header = $('#header');
const nav = $('#mainNav');
const toggle = $('#menuToggle');
toggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(isOpen));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
}));

// --- REVEAL НА СКРОЛЛЕ ---
const progressLine = $('#progressLine');
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(node => revealObserver.observe(node));

// --- ПОДСВЕТКА ТЕКСТА ПРИ СКРОЛЛЕ ---
const textToReveal = document.querySelector('.philosophy .body-copy');
let wordSpans = [];
if (textToReveal) {
  textToReveal.classList.add('scroll-reveal-text');
  const words = textToReveal.textContent.trim().split(/\s+/);
  textToReveal.innerHTML = words.map(word => `<span style="opacity: 0.15;">${word}</span>`).join(' ');
  wordSpans = textToReveal.querySelectorAll('span');
}
function updateTextReveal() {
  if (!textToReveal || wordSpans.length === 0) return;
  const rect = textToReveal.getBoundingClientRect();
  const windowHeight = window.innerHeight;
  const startY = windowHeight * 0.85;
  const endY = windowHeight * 0.35;
  let progress = (startY - rect.top) / (startY - endY);
  progress = Math.max(0, Math.min(1, progress));
  const activeWords = Math.floor(progress * wordSpans.length);
  wordSpans.forEach((span, index) => {
    if (index < activeWords) {
      span.style.color = 'var(--cream)';
      span.style.opacity = '1';
    } else {
      span.style.color = '#b7aa9c';
      span.style.opacity = '0.15';
    }
  });
}

// --- ON SCROLL ---
function onScroll() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressLine.style.width = `${progress}%`;
  header.classList.toggle('is-scrolled', window.scrollY > 24);

  if (sceneApi) {
    const heroHeight = document.querySelector('.hero').offsetHeight - window.innerHeight;
    const heroProgress = Math.max(0, Math.min(1, window.scrollY / heroHeight));
    sceneApi.setScroll(heroProgress);

    const canvas = document.getElementById('coffeeScene');
    if (canvas) {
      if (heroProgress > 0.9) {
        const fade = (heroProgress - 0.9) / 0.1;
        canvas.style.opacity = String(Math.max(0, 1 - fade));
        canvas.style.filter = `blur(${fade * 14}px)`;
      } else {
        canvas.style.opacity = '';
        canvas.style.filter = '';
      }
    }
  }
  updateTextReveal();
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// --- АУРА КУРСОРА ---
const aura = $('#cursorAura');
if (isFinePointer && !prefersReducedMotion) {
  window.addEventListener('pointermove', (event) => {
    aura.style.left = `${event.clientX}px`;
    aura.style.top = `${event.clientY}px`;
  }, { passive: true });
}

// --- КАСТОМНЫЙ КУРСОР-ТОЧКА ---
if (isFinePointer && !prefersReducedMotion) {
  document.body.classList.add('has-custom-cursor');
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  document.body.appendChild(dot);
  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let dx = tx, dy = ty;
  window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  const moveDot = () => {
    dx += (tx - dx) * 0.35;
    dy += (ty - dy) * 0.35;
    dot.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%)`;
    requestAnimationFrame(moveDot);
  };
  moveDot();

  document.querySelectorAll('a, button, .product-card, .real-cube').forEach(el => {
    el.addEventListener('mouseenter', () => aura?.classList.add('is-hot'));
    el.addEventListener('mouseleave', () => aura?.classList.remove('is-hot'));
  });
}

// --- ПАРАЛЛАКС JOURNEY ---
const journeyImg = document.querySelector('.journey-image');
if (journeyImg && !prefersReducedMotion) {
  window.addEventListener('scroll', () => {
    const r = journeyImg.getBoundingClientRect();
    if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
    const p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    journeyImg.style.translate = `0 ${(p - 0.5) * 45}px`;
  }, { passive: true });
}

// --- СТАГГЕР КАРТОЧЕК ---
document.querySelectorAll('.product-card').forEach((c, i) => c.style.setProperty('--stagger', i));

// --- 3D СЦЕНА ---
function initCoffeeScene() {
  const canvas = $('#coffeeScene');
  const stage = $('#heroStage');
  const fallback = $('#fallbackCup');
  const showFallback = () => fallback?.classList.add('is-visible');
  if (!canvas || !window.WebGLRenderingContext) { showFallback(); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (error) { showFallback(); return; }

  window.__creme3dReady = true;
  if (fallback) fallback.style.display = 'none';

  const isMobile = window.matchMedia('(max-width: 700px)').matches;
  const dprCap = isMobile ? 1.5 : 1.8;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0605, 0.055);

  const camera = new THREE.PerspectiveCamera(32, stage.clientWidth / stage.clientHeight, 0.05, 100);
  camera.position.set(0, 0.9, 7.2);
  camera.lookAt(0, 0.2, 0);

  // envmap
  function makeEnvCanvas() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#2a1d14'); g.addColorStop(0.45, '#140c07');
    g.addColorStop(0.55, '#201308'); g.addColorStop(1.00, '#080605');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    const key = ctx.createRadialGradient(280, 130, 0, 280, 130, 200);
    key.addColorStop(0, 'rgba(255, 205, 145, 1)');
    key.addColorStop(0.4, 'rgba(255, 175, 105, 0.45)');
    key.addColorStop(1, 'rgba(255, 175, 105, 0)');
    ctx.fillStyle = key; ctx.fillRect(0, 0, 1024, 512);
    const cool = ctx.createRadialGradient(800, 120, 0, 800, 120, 160);
    cool.addColorStop(0, 'rgba(190, 205, 255, 0.6)');
    cool.addColorStop(1, 'rgba(190, 205, 255, 0)');
    ctx.fillStyle = cool; ctx.fillRect(0, 0, 1024, 512);
    const strip = ctx.createLinearGradient(560, 0, 660, 0);
    strip.addColorStop(0, 'rgba(255, 240, 220, 0)');
    strip.addColorStop(0.5, 'rgba(255, 240, 220, 0.55)');
    strip.addColorStop(1, 'rgba(255, 240, 220, 0)');
    ctx.fillStyle = strip; ctx.fillRect(560, 0, 100, 512);
    return c;
  }
  const envTex = new THREE.CanvasTexture(makeEnvCanvas());
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  pmrem.dispose();

  // Свет
  scene.add(new THREE.HemisphereLight(0xffe6c6, 0x1a0f08, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.4);
  keyLight.position.set(-3.8, 5.5, 4.5); scene.add(keyLight);
  const rimLight = new THREE.PointLight(0xffaa66, 22, 10, 2);
  rimLight.position.set(3.0, 1.6, -2.2); scene.add(rimLight);
  const fillLight = new THREE.PointLight(0xfff0d7, 8, 8, 2);
  fillLight.position.set(-3, -1.5, 2.5); scene.add(fillLight);
  const streamLight = new THREE.PointLight(0xffcc88, 6, 4, 2);
  streamLight.position.set(0, 1.8, 0); scene.add(streamLight);

  // Чашка
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0.05, -0.15, 0);
  cupGroup.rotation.set(-0.04, -0.2, -0.06);
  scene.add(cupGroup);

  const cupProfile = [
    new THREE.Vector2(0.00, -1.02), new THREE.Vector2(0.58, -1.02),
    new THREE.Vector2(0.68, -0.94), new THREE.Vector2(0.78, -0.72),
    new THREE.Vector2(0.92, -0.24), new THREE.Vector2(1.02, 0.24),
    new THREE.Vector2(1.04, 0.38), new THREE.Vector2(1.015, 0.43)
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, isMobile ? 64 : 96);
  cupGeo.computeVertexNormals();
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: '#0f0c0a', roughness: 0.28, metalness: 0.05,
    clearcoat: 0.9, clearcoatRoughness: 0.18,
    envMapIntensity: 1.3, side: THREE.DoubleSide
  });
  cupGroup.add(new THREE.Mesh(cupGeo, ceramic));

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#c9a26a', metalness: 1.0, roughness: 0.18, envMapIntensity: 1.6
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.022, 0.018, 16, 96), goldMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.42;
  cupGroup.add(rim);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 20, 64, Math.PI * 1.4), ceramic);
  handle.position.set(1.08, -0.15, 0.02);
  handle.rotation.z = -0.5;
  cupGroup.add(handle);

  const interiorProfile = [
    [0.58, -1.02], [0.67, -0.94], [0.76, -0.72],
    [0.91, -0.24], [1.02, 0.24], [1.04, 0.38]
  ];
  function cupRadiusAt(y) {
    for (let i = 0; i < interiorProfile.length - 1; i++) {
      const [rx, ry] = interiorProfile[i];
      const [nrx, nry] = interiorProfile[i + 1];
      if (y >= ry && y <= nry) {
        const t = (y - ry) / (nry - ry || 1e-6);
        return rx + (nrx - rx) * t;
      }
    }
    return 0.6;
  }

  // Кофе
  const coffeeUniforms = {
    uTime: { value: 0 }, uFill: { value: 0 }, uRipple: { value: 0 },
    uCoffeeColor: { value: new THREE.Color(slides[0].coffee) },
    uCremaColor: { value: new THREE.Color(slides[0].foam) }
  };
  const coffeeMat = new THREE.ShaderMaterial({
    uniforms: coffeeUniforms,
    vertexShader: `
      uniform float uTime; uniform float uRipple; varying vec2 vUv;
      void main() {
        vUv = uv; vec3 pos = position;
        float d = length(pos.xy);
        float ripple = sin(d * 28.0 - uTime * 12.0) * exp(-d * 3.0) * uRipple;
        pos.z += ripple * 0.02;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform float uFill;
      uniform vec3 uCoffeeColor; uniform vec3 uCremaColor; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x),
                   mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += noise(p)*a; p *= 2.03; a *= 0.5; }
        return v;
      }
      void main() {
        vec2 p = vUv - 0.5; float dist = length(p); float ang = atan(p.y, p.x);
        float s1 = fbm(vec2(ang * 2.0 + uTime * 0.20, dist * 5.0 - uTime * 0.15));
        float s2 = fbm(vec2(ang * 3.0 - uTime * 0.15, dist * 8.0 + uTime * 0.10));
        float swirl = s1 * 0.6 + s2 * 0.4;
        float centerMask = 1.0 - smoothstep(0.15, 0.48, dist);
        float crema = smoothstep(0.35, 0.75, swirl) * centerMask;
        crema = max(crema, 0.14 * uFill);
        vec3 col = mix(uCoffeeColor, uCremaColor, crema * uFill);
        col += uCremaColor * smoothstep(0.46, 0.5, dist) * 0.10;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const coffeeSurface = new THREE.Mesh(new THREE.CircleGeometry(1, isMobile ? 48 : 72), coffeeMat);
  coffeeSurface.rotation.x = -Math.PI / 2;
  coffeeSurface.position.y = -0.98;
  coffeeSurface.scale.setScalar(0.001);
  cupGroup.add(coffeeSurface);

  // Кофемашина
  const machineGroup = new THREE.Group();
  machineGroup.position.set(0, 4.0, -0.3);
  scene.add(machineGroup);

  const metalMat = new THREE.MeshStandardMaterial({ color: '#8a8580', metalness: 1.0, roughness: 0.25, envMapIntensity: 1.5 });
  const metalDark = new THREE.MeshStandardMaterial({ color: '#1a1714', metalness: 0.8, roughness: 0.35, envMapIntensity: 1.0 });

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.55, 0.9, 32), metalDark);
  housing.position.y = 0.5; machineGroup.add(housing);
  const groupHead = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.35, 32), metalMat);
  groupHead.position.y = -0.05; machineGroup.add(groupHead);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.5, 16), metalMat);
  spout.position.y = -0.45; machineGroup.add(spout);
  const spoutTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.10, 12), metalMat);
  spoutTip.position.y = -0.72; machineGroup.add(spoutTip);
  const nozzleTipLocal = new THREE.Vector3(0, -0.77, 0);

  // Струя
  const streamMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uStrength: { value: 0 },
      uColor: { value: new THREE.Color('#5a2f18') },
      uHighlight: { value: new THREE.Color('#d4a373') }
    },
    transparent: true,
    vertexShader: `
      uniform float uTime; varying vec2 vUv;
      void main() {
        vUv = uv; vec3 pos = position;
        pos.x += sin(pos.y * 8.0 + uTime * 4.0) * 0.008;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform float uStrength;
      uniform vec3 uColor; uniform vec3 uHighlight; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x),
                   mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
      }
      void main() {
        float flow = noise(vec2(vUv.x * 6.0, vUv.y * 20.0 - uTime * 8.0));
        float flow2 = noise(vec2(vUv.x * 4.0 + 5.0, vUv.y * 14.0 - uTime * 6.0));
        float stream = flow * 0.6 + flow2 * 0.4;
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        edge = pow(edge, 0.5);
        vec3 col = mix(uColor, uHighlight, stream * 0.5);
        col += uHighlight * pow(edge, 3.0) * 0.4;
        float alpha = (0.75 + stream * 0.2) * edge * uStrength;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.022, 1, 12, 8, false), streamMat);
  stream.visible = false;
  scene.add(stream);

  // Splash
  const splashUniforms = { uTime: { value: 0 }, uStrength: { value: 0 } };
  const splashMat = new THREE.ShaderMaterial({
    uniforms: splashUniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `
      uniform float uTime; uniform float uStrength; varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5; float d = length(p);
        float ring = sin(d * 40.0 - uTime * 15.0) * 0.5 + 0.5;
        ring *= smoothstep(0.5, 0.35, d) * smoothstep(0.05, 0.15, d);
        gl_FragColor = vec4(vec3(0.85, 0.7, 0.5), ring * uStrength * 0.6);
      }
    `
  });
  const splash = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), splashMat);
  splash.rotation.x = -Math.PI / 2;
  splash.visible = false;
  scene.add(splash);

  // Пар
  const steamGroup = new THREE.Group();
  steamGroup.position.y = 0.35;
  cupGroup.add(steamGroup);
  const steamUniform = { uTime: { value: 0 }, uOpacity: { value: 0 } };
  const steamVertex = `
    uniform float uTime; varying vec2 vUv; varying float vHeight;
    void main() {
      vUv = uv; vec3 p = position; float y = uv.y;
      p.x += sin(y * 3.0 + uTime * 0.8) * 0.10 * y;
      p.z += cos(y * 2.5 + uTime * 0.6) * 0.06 * y;
      vHeight = y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `;
  const steamFragment = `
    uniform float uTime; uniform float uOpacity;
    varying vec2 vUv; varying float vHeight;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x),
                 mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 3; i++) { v += noise(p)*a; p *= 2.02; a *= 0.5; }
      return v;
    }
    void main() {
      vec2 uv = vUv;
      float horizontal = 1.0 - smoothstep(0.15, 0.5, abs(uv.x - 0.5));
      float vertical = smoothstep(0.0, 0.15, vHeight) * (1.0 - smoothstep(0.55, 1.0, vHeight));
      float n = fbm(vec2(uv.x * 3.0 + uTime * 0.15, uv.y * 2.5 - uTime * 0.30));
      float n2 = fbm(vec2(uv.x * 5.0 - uTime * 0.20, uv.y * 4.0 - uTime * 0.50));
      float a = horizontal * vertical * (n * 0.5 + n2 * 0.5) * uOpacity;
      gl_FragColor = vec4(vec3(0.94, 0.88, 0.82), a);
    }
  `;
  const steamCount = isMobile ? 3 : 5;
  for (let i = 0; i < steamCount; i++) {
    const w = 0.5 + Math.random() * 0.3;
    const h = 1.8 + Math.random() * 0.8;
    const geo = new THREE.PlaneGeometry(w, h, 8, 16);
    geo.translate(0, h / 2, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: steamUniform, vertexShader: steamVertex, fragmentShader: steamFragment,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const plane = new THREE.Mesh(geo, mat);
    const angle = (i / steamCount) * Math.PI * 2;
    plane.position.set(Math.cos(angle) * 0.15, 0, Math.sin(angle) * 0.15);
    plane.rotation.y = angle;
    steamGroup.add(plane);
  }
  steamGroup.visible = false;

  // Тень
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 48),
    new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.5, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.05, -1.18, 0);
  shadow.scale.set(1.1, 0.5, 1);
  scene.add(shadow);

  // Зёрна
  const beanMat = new THREE.MeshStandardMaterial({ color: '#3d2214', roughness: 0.5, metalness: 0.05 });
  const beans = [];
  for (let i = 0; i < 5; i++) {
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), beanMat);
    bean.scale.set(0.7, 1.15, 0.4);
    bean.userData = {
      angle: (i / 5) * Math.PI * 2,
      radius: 2.2 + (i % 2) * 0.3,
      speed: 0.1 + (i % 3) * 0.02,
      y: -0.4 + (i % 3) * 0.3,
      phase: i * 1.2
    };
    scene.add(bean); beans.push(bean);
  }

  // Пылинки
  const dustCount = isMobile ? 30 : 70;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 8;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffcc88, size: 0.014, transparent: true, opacity: 0.5,
    sizeAttenuation: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // Состояние
  const state = {
    scroll: 0,
    pointer: { x: 0, y: 0, targetX: 0, targetY: 0 }
  };
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    state.pointer.targetX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    state.pointer.targetY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => {
    state.pointer.targetX = 0; state.pointer.targetY = 0;
  });

  // Анимация
  const clock = new THREE.Clock();
  const _nozzleWorld = new THREE.Vector3();
  const _coffeeWorld = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const reduced = prefersReducedMotion ? 0 : 1;

  let isVisible = true;
  let rafId = null;
  let lastFrameTime = 0;
  const minFrameInterval = isMobile ? 1000 / 30 : 0;

  function animate() {
    if (!isVisible) { rafId = null; return; }
    rafId = requestAnimationFrame(animate);
    
    const now = performance.now();
    if (now - lastFrameTime < minFrameInterval) return;
    lastFrameTime = now;

    const t = clock.getElapsedTime();
    const p = state.scroll;

    state.pointer.x += (state.pointer.targetX - state.pointer.x) * 0.05;
    state.pointer.y += (state.pointer.targetY - state.pointer.y) * 0.05;

    const machineIn = THREE.MathUtils.smoothstep(p, 0.12, 0.24);
    const streamStart = THREE.MathUtils.smoothstep(p, 0.24, 0.30);
    const fill = THREE.MathUtils.smoothstep(p, 0.28, 0.60);
    const streamEnd = 1 - THREE.MathUtils.smoothstep(p, 0.58, 0.63);
    const steamOn = THREE.MathUtils.smoothstep(p, 0.64, 0.76);

    machineGroup.position.y = THREE.MathUtils.lerp(4.0, 1.7, machineIn);

    const fillLevel = -0.98 + (0.34 + 0.98) * fill;
    coffeeSurface.position.y = fillLevel;
    const surfaceRadius = cupRadiusAt(fillLevel) * 0.995;
    coffeeSurface.scale.setScalar(Math.max(0.001, surfaceRadius));
    coffeeUniforms.uFill.value = fill;
    coffeeUniforms.uTime.value = t;
    coffeeUniforms.uRipple.value = streamStart * streamEnd * (0.3 + 0.7 * fill) * reduced;

    const streamStrength = streamStart * streamEnd;
    if (streamStrength > 0.01) {
      machineGroup.localToWorld(_nozzleWorld.copy(nozzleTipLocal));
      coffeeSurface.getWorldPosition(_coffeeWorld);
      _dir.subVectors(_coffeeWorld, _nozzleWorld);
      const dist = _dir.length();
      _mid.addVectors(_nozzleWorld, _coffeeWorld).multiplyScalar(0.5);
      stream.position.copy(_mid);
      stream.scale.set(1, dist, 1);
      _dir.normalize();
      stream.quaternion.setFromUnitVectors(_up, _dir);
      stream.visible = true;
      streamMat.uniforms.uTime.value = t;
      streamMat.uniforms.uStrength.value = streamStrength * 0.9;
      splash.visible = true;
      splash.position.copy(_coffeeWorld);
      splash.position.y += 0.006;
      splashUniforms.uTime.value = t;
      splashUniforms.uStrength.value = streamStrength * (1 - fill * 0.5);
    } else {
      stream.visible = false;
      splash.visible = false;
    }

    steamUniform.uTime.value = t;
    steamUniform.uOpacity.value = steamOn * 0.35;
    steamGroup.visible = steamOn > 0.01;

    let camX, camY, camZ, lookAtY = 0.10;
    if (p < 0.24) {
      const k = p / 0.24;
      camX = THREE.MathUtils.lerp(0.00, 0.40, k);
      camY = THREE.MathUtils.lerp(0.90, 0.70, k);
      camZ = THREE.MathUtils.lerp(7.20, 4.20, k);
      lookAtY = THREE.MathUtils.lerp(0.20, 0.10, k);
    } else if (p < 0.65) {
      const k = (p - 0.24) / 0.41;
      camX = THREE.MathUtils.lerp(0.40, 0.15, k);
      camY = THREE.MathUtils.lerp(0.70, 1.10, k);
      camZ = THREE.MathUtils.lerp(4.20, 3.40, k);
      lookAtY = THREE.MathUtils.lerp(0.10, 0.15, k);
    } else if (p < 0.72) {
      const k = (p - 0.65) / 0.07;
      camX = THREE.MathUtils.lerp(0.15, 0.00, k);
      camY = THREE.MathUtils.lerp(1.10, 0.90, k);
      camZ = THREE.MathUtils.lerp(3.40, 3.20, k);
    } else {
      const k = (p - 0.72) / 0.28;
      const angle = k * Math.PI * 1.6;
      const radius = THREE.MathUtils.lerp(3.20, 3.00, k);
      camX = Math.sin(angle) * radius;
      camZ = Math.cos(angle) * radius;
      camY = 0.90 + Math.sin(k * Math.PI) * 0.40;
    }
    camX += state.pointer.x * 0.15 * reduced;
    camY -= state.pointer.y * 0.10 * reduced;

    camera.position.x += (camX - camera.position.x) * 0.08;
    camera.position.y += (camY - camera.position.y) * 0.08;
    camera.position.z += (camZ - camera.position.z) * 0.08;
    camera.lookAt(0, lookAtY, 0);

    cupGroup.rotation.y = -0.20 + Math.sin(t * 0.3) * 0.02 * reduced + state.pointer.x * 0.06 * reduced;
    cupGroup.rotation.x = -0.04 + Math.sin(t * 0.4) * 0.01 * reduced + state.pointer.y * -0.03 * reduced;

    beans.forEach((b) => {
      const d = b.userData;
      const a = d.angle + t * d.speed * reduced;
      b.position.x = Math.cos(a) * d.radius;
      b.position.z = Math.sin(a) * d.radius * 0.5;
      b.position.y = d.y + Math.sin(t * 0.6 + d.phase) * 0.1 * reduced;
      b.rotation.y += 0.002 * reduced;
    });

    dust.rotation.y = t * 0.02 * reduced;
    dust.rotation.x = Math.sin(t * 0.1) * 0.05 * reduced;

    renderer.render(scene, camera);
  }
  animate();

  const stageIO = new IntersectionObserver(([e]) => {
    isVisible = e.isIntersecting;
    if (isVisible && rafId === null) animate();
  }, { rootMargin: '200px' });
  stageIO.observe(stage);

  const ro = new ResizeObserver(() => {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  });
  ro.observe(stage);

  sceneApi = {
    setScroll(value) { state.scroll = value; },
    setDrink(slide, index) {
      coffeeUniforms.uCoffeeColor.value.set(slide.coffee);
      coffeeUniforms.uCremaColor.value.set(slide.foam);
      goldMat.color.set('#c9a26a');
      goldMat.emissive.set(slide.accent);
      goldMat.emissive.multiplyScalar(0.06);
      const ceramicTone = index === 1 ? '#12100d' : index === 2 ? '#0e0b09' : '#0f0c0a';
      ceramic.color.set(ceramicTone);
    }
  };
}

initCoffeeScene();
