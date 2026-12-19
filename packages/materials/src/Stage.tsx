import { ContactShadows, Environment, Lightformer, MeshRefractionMaterial, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { Effect, ToneMappingMode } from 'postprocessing';
import { forwardRef, type ComponentRef, type RefObject, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { METALS, STONES, stoneById } from '@j3d/shared';
import { getGemEnvMap } from './envmaps';
import { detectQuality, type Quality } from './quality';

export interface StageProps {
  model: THREE.Object3D;
  /** Framing: larger radius = more space around the piece (default 1.3) */
  fitRadius?: number;
  /** Framing: lower value moves the piece higher on screen (default -0.12) */
  fitTargetY?: number;
  /** Mesh keys (node names) that are stones; everything else is metal */
  stoneKeys: string[];
  metal: string;
  stone: string;
  background: string;
  autoRotate?: boolean;
  quality?: Quality;
  /** Locked per-part colours (two-tone): meshKey → metal/stone id */
  overrides?: Record<string, string>;
  /** Editor: click a part */
  onPartClick?: (meshKey: string) => void;
  highlightKey?: string | null;
  /** Needed to take thumbnails from the canvas */
  preserveDrawingBuffer?: boolean;
  className?: string;
  /** Called once, after the first frames have really been drawn (shaders compiled, environment baked) */
  onReady?: () => void;
}

export interface StageHandle {
  reset(): void;
  canvas(): HTMLCanvasElement | null;
  /** Which part is under this screen point? (drag-and-drop, tap-to-paint) */
  pickAt(clientX: number, clientY: number): string | null;
  /** 0 = default framing, 1 = closest zoom */
  zoom(f: number): void;
  /** Smoothly dolly in (k < 1) or out (k > 1) from the current distance */
  zoomBy(k: number): void;
}

interface PartGeo {
  key: string;
  geometry: THREE.BufferGeometry;
}

/** Collect meshes and normalise the model to ~2 units so camera settings work for any piece. */
function useParts(model: THREE.Object3D) {
  return useMemo(() => {
    model.updateMatrixWorld(true);
    const parts: PartGeo[] = [];
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const g = m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      parts.push({ key: m.name || m.parent?.name || String(parts.length), geometry: g });
    });
    const box = new THREE.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox!);
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 2 / Math.max(size.x, size.y, size.z, 1e-6);
    for (const p of parts) {
      p.geometry.translate(-center.x, -center.y, -center.z);
      p.geometry.scale(scale, scale, scale);
      p.geometry.computeBoundingSphere();
    }
    return { parts, floorY: (-size.y / 2) * scale - 0.02 };
  }, [model]);
}

function Jewel({ parts, stoneKeys, metal, stone, overrides, quality, onPartClick, highlightKey }: {
  parts: PartGeo[];
  stoneKeys: Set<string>;
  metal: string;
  stone: string;
  overrides: Record<string, string>;
  quality: Quality;
  onPartClick?: (k: string) => void;
  highlightKey?: string | null;
}) {
  const gemEnv = useMemo(() => getGemEnvMap(), []);
  // One shared material per metal preset (cheap to switch, two-tone just picks another)
  const metalMats = useMemo(
    () =>
      new Map(
        METALS.map((m) => [m.id, new THREE.MeshPhysicalMaterial({ color: m.color, metalness: 1, roughness: m.roughness, envMapIntensity: 1.55 })]),
      ),
    [],
  );
  const click = onPartClick
    ? (k: string) => (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPartClick(k);
      }
    : () => undefined;

  return (
    <group>
      {parts.map((p) => {
        const own = overrides[p.key];
        if (!stoneKeys.has(p.key)) {
          const mat = metalMats.get(own && METALS.some((m) => m.id === own) ? own : metal) ?? metalMats.get('yg')!;
          return <mesh key={p.key} geometry={p.geometry} material={mat} onClick={click(p.key)} userData={{ key: p.key }} />;
        }
        const sp = stoneById(own && STONES.some((x) => x.id === own) ? own : stone);
        return (
          <mesh key={p.key} geometry={p.geometry} onClick={click(p.key)} userData={{ key: p.key }}>
            <MeshRefractionMaterial
              envMap={gemEnv}
              bounces={quality === 'high' ? 4 : 2}
              ior={sp.ior}
              fresnel={1}
              // Chromatic aberration ("fire") breaks the BVH shader in drei 10.7 (GL sampler mismatch, stones vanish).
              // Re-test when drei/three-mesh-bvh update; until then dispersion is off.
              aberrationStrength={0}
              color={sp.color}
              toneMapped={false}
            />
          </mesh>
        );
      })}
      {highlightKey &&
        parts
          .filter((p) => p.key === highlightKey)
          .map((p) => (
            // Soft gold tint over the selected part. Not a wireframe: on detailed CAD that turns into a dense
            // mesh of lines, and with depthTest off it showed through the stones.
            <mesh key={`hl-${p.key}`} geometry={p.geometry} renderOrder={10} raycast={() => null}>
              <meshBasicMaterial color="#ffcf6e" transparent opacity={0.38} depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} toneMapped={false} />
            </mesh>
          ))}
    </group>
  );
}

/** Exposes a screen-point → part lookup to the outside (for HTML drag-and-drop onto the canvas). */
function Picker({ pickRef }: { pickRef: RefObject<StageHandle['pickAt'] | null> }) {
  const { camera, scene, gl } = useThree();
  useLayoutEffect(() => {
    const ray = new THREE.Raycaster();
    pickRef.current = (x, y) => {
      const r = gl.domElement.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      for (const hit of ray.intersectObjects(scene.children, true)) {
        const k = hit.object.userData?.key as string | undefined;
        if (k) return k;
      }
      return null;
    };
  }, [camera, scene, gl, pickRef]);
  return null;
}

/** Frame the piece for any screen shape (portrait phones need the camera further back), 3/4 view. */
function CameraFit({ controls, radius = 1.3, targetY = -0.12, fitDist }: { controls: RefObject<ComponentRef<typeof OrbitControls> | null>; radius?: number; targetY?: number; fitDist: RefObject<number> }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(size.height, 1);
    // model is normalised to ~2 units; radius sets the margin around it
    // portrait screens are width-limited, so they have spare height for the UI
    const r = aspect < 1 ? Math.min(radius, 1.35) : radius;
    let dist = r / Math.tan(((cam.fov / 2) * Math.PI) / 180);
    if (aspect < 1) dist /= aspect;
    cam.position.copy(new THREE.Vector3(0.5, 0.35, 1).normalize().multiplyScalar(dist));
    fitDist.current = dist;
    const c = controls.current;
    if (c) {
      c.target.set(0, targetY, 0); // lift the piece above the bottom buttons
      c.update();
      c.saveState(); // so "reset" / double-tap returns here
    }
  }, [camera, size.width, size.height, controls, radius, targetY]);
  return null;
}

/**
 * Lays the stage colour behind the piece *after* tone mapping. Tone-mapping the background itself turns
 * a white stage light grey (the curve maps 1.0 below white). The scene renders on a transparent clear, so here
 * alpha tells piece from background (input is premultiplied, which also keeps the contact shadow).
 */
class BackdropEffect extends Effect {
  constructor(color: string) {
    super('BackdropEffect', 'uniform vec3 bg; void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(inputColor.rgb + bg * (1.0 - inputColor.a), 1.0); }', {
      uniforms: new Map([['bg', new THREE.Uniform(new THREE.Color(color))]]),
    });
  }
}

const MIN_DIST = 1.6;
const MAX_DIST = 16;

/** Fires `onReady` after a few rendered frames: the first one compiles every shader, so earlier the canvas is blank. */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current || ++frames.current < 3) return;
    done.current = true;
    onReady?.();
  });
  return null;
}
const NO_OVERRIDES: Record<string, string> = {};

export const JewelleryStage = forwardRef<StageHandle, StageProps>(function JewelleryStage(props, ref) {
  const { model, stoneKeys, metal, stone, overrides, background, autoRotate = true, onPartClick, highlightKey, preserveDrawingBuffer, className } = props;
  const pick = useRef<StageHandle['pickAt'] | null>(null);
  const [quality, setQuality] = useState<Quality>(() => props.quality ?? detectQuality());
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const fitDist = useRef(4);
  const canvasEl = useRef<HTMLCanvasElement>(null);
  const { parts, floorY } = useParts(model);
  const stones = useMemo(() => new Set(stoneKeys), [stoneKeys]);
  const [interacting, setInteracting] = useState(false);
  const backdrop = useMemo(() => new BackdropEffect(background), [background]);

  useImperativeHandle(ref, () => ({
    reset: () => controls.current?.reset(),
    canvas: () => canvasEl.current,
    pickAt: (x, y) => pick.current?.(x, y) ?? null,
    zoom: (f) => {
      const c = controls.current;
      if (!c) return;
      const d = fitDist.current + (MIN_DIST - fitDist.current) * Math.min(1, Math.max(0, f));
      const dir = c.object.position.clone().sub(c.target).normalize();
      c.object.position.copy(c.target.clone().add(dir.multiplyScalar(d)));
      c.update();
    },
    zoomBy: (k) => {
      const c = controls.current;
      if (!c) return;
      const from = c.object.position.distanceTo(c.target);
      const to = Math.min(MAX_DIST, Math.max(MIN_DIST, from * k));
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 260);
        const e = 1 - (1 - t) ** 3;
        const dir = c.object.position.clone().sub(c.target).normalize();
        c.object.position.copy(c.target.clone().add(dir.multiplyScalar(from + (to - from) * e)));
        c.update();
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  }));

  return (
    <Canvas
      ref={canvasEl}
      className={className}
      dpr={quality === 'high' ? [1, 2] : [1, 1.25]}
      camera={{ position: [0, 0.5, 4.2], fov: 32, near: 0.05, far: 100 }}
      gl={{ antialias: true, preserveDrawingBuffer: !!preserveDrawingBuffer, toneMapping: THREE.NeutralToneMapping }}
      onDoubleClick={() => controls.current?.reset()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* High quality: the background is added after tone mapping by BackdropEffect */}
      {quality !== 'high' && <color attach="background" args={[background]} />}
      <PerformanceMonitor onDecline={() => setQuality('fast')} />
      {/* Soft studio light for metal (separate from the gem environment) */}
      <Environment resolution={256} frames={1}>
        {/* Warm grey surround seen only in reflections (a <color attach="background"> here leaks into the main scene) */}
        {/* Jewellery-studio contrast: a dim surround with crisp softboxes and strip lights, so polished
            metal shows bright highlights against deep reflections instead of flat grey */}
        <mesh scale={50}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshBasicMaterial color="#8c877e" side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={4} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
        <Lightformer form="rect" intensity={3} position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[7, 0.9, 1]} />
        <Lightformer form="rect" intensity={3} position={[5, 0.5, -1]} rotation-y={-Math.PI / 2} scale={[7, 0.9, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-3, 2, -4]} rotation-y={Math.PI / 5} scale={[2.5, 5, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[3, -1, 4]} rotation-y={Math.PI + Math.PI / 5} scale={[1.6, 5, 1]} />
        <Lightformer form="ring" intensity={2.5} position={[0, 1, 5]} scale={1.6} />
        <Lightformer form="rect" intensity={0.8} position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} color="#fff7ea" />
      </Environment>
      <Jewel parts={parts} stoneKeys={stones} metal={metal} stone={stone} overrides={overrides ?? NO_OVERRIDES} quality={quality} onPartClick={onPartClick} highlightKey={highlightKey} />
      <Picker pickRef={pick} />
      <ReadySignal onReady={props.onReady} />
      <CameraFit controls={controls} radius={props.fitRadius} targetY={props.fitTargetY} fitDist={fitDist} />
      <ContactShadows position={[0, floorY, 0]} opacity={0.35} scale={6} blur={2.6} far={3} frames={1} />
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        enableDamping
        minDistance={MIN_DIST}
        maxDistance={MAX_DIST}
        autoRotate={autoRotate && !interacting}
        autoRotateSpeed={1.6}
        onStart={() => setInteracting(true)}
        onEnd={() => setTimeout(() => setInteracting(false), 2500)}
      />
      {quality === 'high' && (
        <EffectComposer multisampling={4}>
          <Bloom luminanceThreshold={0.92} luminanceSmoothing={0.1} intensity={0.55} mipmapBlur />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <primitive object={backdrop} />
        </EffectComposer>
      )}
    </Canvas>
  );
});
