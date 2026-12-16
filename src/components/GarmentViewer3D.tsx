import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ArchiveItem, Garment3DConfig } from '../data/catalog';

interface GarmentViewer3DProps {
  item: ArchiveItem;
  showAlternate?: boolean;
}

const modelCache = new Map<string, Promise<THREE.Group>>();
const textureCache = new Map<string, THREE.Texture>();
const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

function createBlankTexture(): THREE.DataTexture {
  const data = new Uint8Array([0, 0, 0, 0]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

const BLANK_TEXTURE = createBlankTexture();

function loadCachedModel(url: string): Promise<THREE.Group> {
  let cached = modelCache.get(url);
  if (!cached) {
    cached = new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      );
    });
    modelCache.set(url, cached);
  }
  return cached;
}

function loadCachedTexture(url?: string): THREE.Texture {
  if (!url) return BLANK_TEXTURE;
  let tex = textureCache.get(url);
  if (!tex) {
    tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    textureCache.set(url, tex);
  }
  return tex;
}

function createGarmentMaterial(
  config: Garment3DConfig,
  sourceMaterial?: THREE.Material | THREE.Material[]
): THREE.MeshStandardMaterial {
  const srcStd = Array.isArray(sourceMaterial)
    ? (sourceMaterial[0] as THREE.MeshStandardMaterial | undefined)
    : (sourceMaterial as THREE.MeshStandardMaterial | undefined);

  const frontTex = loadCachedTexture(config.frontDecal.src);
  const backTex = loadCachedTexture(config.backDecal.src);
  const cuffLTex = loadCachedTexture(config.cuffLeftDecal?.src);
  const cuffRTex = loadCachedTexture(config.cuffRightDecal?.src);

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.baseColor),
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
    // Keep subtle baked cloth micro-detail if present without tinting white/brown color
    roughnessMap: srcStd?.roughnessMap ?? null,
    normalMap: srcStd?.normalMap ?? null,
  });

  const uniforms = {
    uFrontMap: { value: frontTex },
    uFrontRect: { value: new THREE.Vector4(...config.frontDecal.rect) },
    uBackMap: { value: backTex },
    uBackRect: { value: new THREE.Vector4(...config.backDecal.rect) },
    uCuffLMap: { value: cuffLTex },
    uCuffLRect: {
      value: new THREE.Vector4(
        ...(config.cuffLeftDecal?.rect ?? [10, 11, 10, 11])
      ),
    },
    uCuffRMap: { value: cuffRTex },
    uCuffRRect: {
      value: new THREE.Vector4(
        ...(config.cuffRightDecal?.rect ?? [10, 11, 10, 11])
      ),
    },
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGarmentPos;
        varying vec3 vGarmentNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGarmentPos = position;
        vGarmentNormal = normalize(normal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGarmentPos;
        varying vec3 vGarmentNormal;
        uniform sampler2D uFrontMap;
        uniform vec4 uFrontRect;
        uniform sampler2D uBackMap;
        uniform vec4 uBackRect;
        uniform sampler2D uCuffLMap;
        uniform vec4 uCuffLRect;
        uniform sampler2D uCuffRMap;
        uniform vec4 uCuffRRect;

        vec4 sampleZone(sampler2D tex, vec4 rect, vec2 pos, bool mirrorX) {
          float u = (pos.x - rect.x) / max(0.0001, (rect.y - rect.x));
          if (mirrorX) u = 1.0 - u;
          float v = (pos.y - rect.z) / max(0.0001, (rect.w - rect.z));
          if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) return vec4(0.0);
          vec4 s = texture2D(tex, vec2(u, v));
          s.rgb = pow(max(s.rgb, vec3(0.0)), vec3(2.2));
          return s;
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Front torso & cuff prints (+Z face)
        if (vGarmentNormal.z > 0.12 && vGarmentPos.z > -0.04) {
          vec4 fDecal = sampleZone(uFrontMap, uFrontRect, vGarmentPos.xy, false);
          diffuseColor.rgb = mix(diffuseColor.rgb, fDecal.rgb, fDecal.a);

          vec4 cL = sampleZone(uCuffLMap, uCuffLRect, vGarmentPos.xy, false);
          diffuseColor.rgb = mix(diffuseColor.rgb, cL.rgb, cL.a);

          vec4 cR = sampleZone(uCuffRMap, uCuffRRect, vGarmentPos.xy, false);
          diffuseColor.rgb = mix(diffuseColor.rgb, cR.rgb, cR.a);
        }
        // Back prints (-Z face, mirrored X so text reads left-to-right from behind)
        if (vGarmentNormal.z < -0.12 && vGarmentPos.z < 0.04) {
          vec4 bDecal = sampleZone(uBackMap, uBackRect, vGarmentPos.xy, true);
          diffuseColor.rgb = mix(diffuseColor.rgb, bDecal.rgb, bDecal.a);
        }`
      );
  };

  mat.customProgramCacheKey = () =>
    `giorno-garment-${config.modelUrl}-${config.frontDecal.src}-${config.backDecal.src}`;

  return mat;
}

export function GarmentViewer3D({
  item,
  showAlternate = false,
}: GarmentViewer3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // Refs to live Three.js objects so switching garments swaps meshes instantaneously without recreating WebGL context
  const sceneRef = useRef<THREE.Scene | null>(null);
  const garmentSlotRef = useRef<THREE.Group | null>(null);
  const wrapperRef = useRef<THREE.Group | null>(null);
  const targetFlipYRef = useRef<number>(item.model3d.initialRotationY);
  const controlsRef = useRef<OrbitControls | null>(null);
  const resumeTimerRef = useRef<number | null>(null);

  // 1. Initialize persistent WebGL studio stage once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 402;
    const height = container.clientHeight || 350;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 0.02, 3.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    // Allow vertical mobile scroll while letting horizontal drag orbit the 3D garment
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    // Subtle soft studio environment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    // 3-point fashion studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e2e2, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(2.2, 2.8, 3.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf8f8ff, 0.55);
    fillLight.position.set(-2.5, 1.2, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.65);
    rimLight.position.set(0.0, 2.0, -3.2);
    scene.add(rimLight);

    // Soft grounded shadow disc below the garment
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 128, 12, 128, 128, 120);
      grad.addColorStop(0, 'rgba(0,0,0,0.13)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.05)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.95),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.96;
    scene.add(shadowPlane);

    const garmentSlot = new THREE.Group();
    garmentSlotRef.current = garmentSlot;
    scene.add(garmentSlot);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.85;
    controls.minPolarAngle = Math.PI * 0.36;
    controls.maxPolarAngle = Math.PI * 0.64;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.65;
    controls.target.set(0, -0.02, 0);
    controls.update();
    controlsRef.current = controls;

    const handleStart = () => {
      controls.autoRotate = false;
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
    const handleEnd = () => {
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
      resumeTimerRef.current = window.setTimeout(() => {
        controls.autoRotate = true;
      }, 2400);
    };
    controls.addEventListener('start', handleStart);
    controls.addEventListener('end', handleEnd);

    // Preload both GLB models immediately in the background
    void loadCachedModel('/models/boxy-tee.glb');
    void loadCachedModel('/models/long-sleeve.glb');

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      // Subtle floating editorial hover motion & smooth Front/Back 180deg flip tween
      garmentSlot.position.y = Math.sin(t * 1.4) * 0.018;
      if (wrapperRef.current) {
        const diff = targetFlipYRef.current - wrapperRef.current.rotation.y;
        if (Math.abs(diff) > 0.002) {
          wrapperRef.current.rotation.y += diff * 0.14;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
      ro.disconnect();
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('end', handleEnd);
      controls.dispose();
      shadowTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2. Swap 3D garment model & prints instantaneously whenever selected archive item changes
  useEffect(() => {
    let cancelled = false;
    const slot = garmentSlotRef.current;
    if (!slot) return;

    const config = item.model3d;
    loadCachedModel(config.modelUrl)
      .then((template) => {
        if (cancelled || !garmentSlotRef.current) return;

        // Clear previous garment meshes & dispose custom material
        while (slot.children.length > 0) {
          const child = slot.children[0];
          child.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = (obj as THREE.Mesh).material;
              if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
              else m?.dispose();
            }
          });
          slot.remove(child);
        }

        const clone = template.clone(true);
        clone.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.material = createGarmentMaterial(config, mesh.material);
          }
        });

        // Normalize visual scale so boxy tee and long sleeve frame identically in studio stage
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y);
        const targetExtent = config.modelUrl.includes('long-sleeve') ? 1.54 : 1.64;
        const scale = maxDim > 0 ? targetExtent / maxDim : 1;
        clone.scale.setScalar(scale);
        clone.position.set(
          -center.x * scale,
          -center.y * scale + 0.04,
          -center.z * scale
        );

        const wrapper = new THREE.Group();
        wrapper.add(clone);
        const initialY =
          config.initialRotationY + (showAlternate ? Math.PI : 0);
        wrapper.rotation.y = initialY;
        targetFlipYRef.current = initialY;
        wrapperRef.current = wrapper;

        slot.add(wrapper);

        // Reset camera angle smoothly to front of wrapper so initialRotationY frames the hero side
        if (controlsRef.current) {
          controlsRef.current.reset();
          controlsRef.current.autoRotate = true;
        }
        setReady(true);
      })
      .catch((err) => {
        console.error('Failed to load 3D garment model:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [item]);

  // 3. Smoothly spin 3D garment 180deg between Front & Back when card is flipped
  useEffect(() => {
    const nextY = item.model3d.initialRotationY + (showAlternate ? Math.PI : 0);
    targetFlipYRef.current = nextY;
    if (controlsRef.current) {
      controlsRef.current.reset();
      controlsRef.current.autoRotate = false;
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
      resumeTimerRef.current = window.setTimeout(() => {
        if (controlsRef.current) controlsRef.current.autoRotate = true;
      }, 2800);
    }
  }, [showAlternate, item.model3d.initialRotationY]);

  return (
    <div
      ref={containerRef}
      aria-label={`${item.name} 3D view`}
      className="relative h-full w-full cursor-grab active:cursor-grabbing"
    >
      {/* Clean fallback flat-lay only until WebGL mesh is ready on first load */}
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full max-w-[330px] object-contain opacity-90"
          />
        </div>
      )}
    </div>
  );
}
