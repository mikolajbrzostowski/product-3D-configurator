import { Bounds, ContactShadows, Environment, Lightformer, OrbitControls, useBounds } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Box3, Vector3, type DirectionalLight, type Group } from 'three';

/** Orbit control settings of {@link ProductViewer}. Distances are multiples of the model size. */
export interface OrbitSettings {
  /** Allow zooming. Default `true`. */
  zoom?: boolean;
  /** Allow panning. Default `false`. */
  pan?: boolean;
  /** Slowly rotate the model while idle. Default `false`. */
  autoRotate?: boolean;
  /** Minimum camera distance as a multiple of the model's bounding size. Default `0.9`. */
  minDistance?: number;
  /** Maximum camera distance as a multiple of the model's bounding size. Default `4`. */
  maxDistance?: number;
  /** Lowest polar angle in radians (0 = looking straight down). Default `0.15`. */
  minPolarAngle?: number;
  /** Highest polar angle in radians. Default `Math.PI * 0.62` (slightly below the horizon). */
  maxPolarAngle?: number;
}

interface ModelMetrics {
  center: Vector3;
  size: number;
  minY: number;
}

const DEFAULT_METRICS: ModelMetrics = { center: new Vector3(0, 0.5, 0), size: 1, minY: 0 };

function measure(object: Group): ModelMetrics | null {
  object.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(object);
  if (box.isEmpty()) return null;
  const sizeVec = box.getSize(new Vector3());
  return { center: box.getCenter(new Vector3()), size: Math.max(sizeVec.x, sizeVec.y, sizeVec.z), minY: box.min.y };
}

/** Re-fits the camera whenever `frameKey` changes (skips the initial mount, handled by `Bounds`). */
function Refit({ frameKey }: { frameKey: unknown }) {
  const bounds = useBounds();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    bounds.refresh().reset().fit();
  }, [frameKey, bounds]);
  return null;
}

interface StudioProps {
  children: ReactNode;
  shadows: boolean;
  environment: boolean;
  orbit: OrbitSettings | false;
  /** Changes when the model's size may have changed. */
  frameKey: unknown;
}

/**
 * Lighting, reflections, ground shadow and orbit controls, all scaled to the measured size of the
 * model so products of any unit scale look right. Contains no product-specific logic.
 */
export function Studio({ children, shadows, environment, orbit, frameKey }: StudioProps) {
  const group = useRef<Group>(null);
  const light = useRef<DirectionalLight>(null);
  const [metrics, setMetrics] = useState<ModelMetrics>(DEFAULT_METRICS);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    if (!group.current) return;
    const next = measure(group.current);
    if (next) setMetrics(next);
  }, [frameKey]);

  const { center, size, minY } = metrics;

  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.copy(center);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    const r = size * 1.2;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = size * 0.1;
    cam.far = size * 8;
    cam.updateProjectionMatrix();
    l.shadow.needsUpdate = true;
    invalidate();
  }, [center, size, invalidate]);

  const keyPos: [number, number, number] = [center.x + size * 1.6, center.y + size * 2.6, center.z + size * 1.8];

  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#ffffff', '#d8d2c8', 0.45]} />
      <directionalLight
        ref={light}
        position={keyPos}
        intensity={2.2}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={size * 0.01}
        shadow-radius={4}
      />
      <directionalLight position={[center.x - size * 2, center.y + size, center.z - size]} intensity={0.6} />

      {environment && (
        // A procedural studio environment: soft boxes rendered once into a cube map. No HDR downloads.
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.5} position={[0, 5, -6]} scale={[12, 4, 1]} />
          <Lightformer form="rect" intensity={1.5} position={[-6, 2, 1]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="circle" intensity={2} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={4} />
          <Lightformer form="rect" intensity={0.4} position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} color="#e8e2d8" />
        </Environment>
      )}

      {/* Only the model is inside Bounds, so ground shadows never affect framing. */}
      <Bounds fit clip observe margin={1.25} maxDuration={0.6}>
        <Refit frameKey={frameKey} />
        <group ref={group}>{children}</group>
      </Bounds>

      {shadows && (
        <ContactShadows
          key={`${size}:${minY}`}
          position={[center.x, minY + size * 0.001, center.z]}
          scale={size * 3.5}
          far={size * 0.8}
          blur={2.4}
          opacity={0.55}
          resolution={512}
          frames={1}
        />
      )}

      {orbit !== false && (
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.12}
          enablePan={orbit.pan ?? false}
          enableZoom={orbit.zoom ?? true}
          autoRotate={orbit.autoRotate ?? false}
          autoRotateSpeed={0.8}
          minDistance={size * (orbit.minDistance ?? 0.9)}
          maxDistance={size * (orbit.maxDistance ?? 4)}
          minPolarAngle={orbit.minPolarAngle ?? 0.15}
          maxPolarAngle={orbit.maxPolarAngle ?? Math.PI * 0.62}
        />
      )}
    </>
  );
}
