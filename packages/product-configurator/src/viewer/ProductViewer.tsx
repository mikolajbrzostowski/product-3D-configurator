import { Canvas } from '@react-three/fiber';
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { ConfigurationValues } from '../core/definition.js';
import { ErrorBoundary } from './ErrorBoundary.js';
import { Studio, type OrbitSettings } from './Studio.js';

/**
 * Props received by a product model component — the primary extension point of the library.
 *
 * A model is an ordinary React Three Fiber component. It should rest on the `y = 0` plane; it may
 * use any scale, since lighting, shadows and camera adapt to its measured size.
 */
export interface ProductModelProps<V = ConfigurationValues, R = unknown> {
  /** The current configuration values. */
  values: V;
  /** Consumer-supplied resources (materials, fonts, textures, …). */
  resources: R;
  /** Report a non-fatal problem, such as a texture that failed to load. */
  onError?: (error: Error) => void;
}

/** A React Three Fiber component that renders a product for a given configuration. */
export type ProductModel<V = ConfigurationValues, R = unknown> = ComponentType<ProductModelProps<V, R>>;

/** Props of {@link ProductViewer}. */
export interface ProductViewerProps<V = ConfigurationValues, R = unknown> {
  /** The product model component to render. */
  model: ProductModel<V, R>;
  /** Configuration values passed to the model. */
  values: V;
  /** Resources passed to the model. */
  resources: R;
  /** The camera re-frames the model whenever this value changes. Models can also call {@link useFrameOnChange}. */
  frameKey?: string | number;
  /** Orbit controls settings, or `false` to disable user interaction. */
  orbit?: OrbitSettings | false;
  /** Render shadows. Default `true`. */
  shadows?: boolean;
  /** Render the procedural studio environment used for reflections. Default `true`. */
  environment?: boolean;
  /** Initial vertical field of view in degrees. Default `32`. */
  fov?: number;
  /** Initial camera direction (normalized internally); distance is computed by framing. Default `[0.45, 0.5, 1.6]`. */
  cameraDirection?: [number, number, number];
  /** Called when the model, an asset, or WebGL fails. */
  onError?: (error: Error) => void;
  /** Shown instead of the canvas if WebGL is unavailable or the viewer crashes. */
  fallback?: ReactNode;
  /** Accessible description of the preview. Default `"Interactive 3D product preview"`. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
  /** Extra React Three Fiber content rendered inside the scene. */
  children?: ReactNode;
}

interface ViewerContextValue {
  setModelFrameKey: (key: unknown) => void;
}

const ViewerContext = createContext<ViewerContextValue | null>(null);

/**
 * Call from inside a product model to re-frame the camera (and re-measure lights and shadows)
 * whenever `key` changes — typically when the model's geometry or size changes.
 *
 * @example
 * function MugModel({ values }) {
 *   useFrameOnChange(values.shape);
 *   // ...
 * }
 */
export function useFrameOnChange(key: unknown): void {
  const ctx = useContext(ViewerContext);
  useEffect(() => {
    ctx?.setModelFrameKey(key);
  }, [ctx, key]);
}

const DEFAULT_ORBIT: OrbitSettings = {};

/**
 * Generic interactive 3D viewer. Renders the given `model` with studio lighting, soft shadows,
 * orbit/zoom controls and automatic camera framing. Renders on demand: no GPU work while idle.
 * Knows nothing about specific products.
 *
 * @example
 * <ProductViewer model={MugModel} values={configuration.values} resources={resources} />
 */
export function ProductViewer<V, R>(props: ProductViewerProps<V, R>) {
  const {
    model: Model,
    values,
    resources,
    frameKey,
    orbit = DEFAULT_ORBIT,
    shadows = true,
    environment = true,
    fov = 32,
    cameraDirection = [0.45, 0.5, 1.6],
    onError,
    fallback,
    ariaLabel = 'Interactive 3D product preview',
    className,
    style,
    children,
  } = props;

  const [modelFrameKey, setModelFrameKeyState] = useState<unknown>(undefined);
  const setModelFrameKey = useCallback((key: unknown) => setModelFrameKeyState(() => key), []);
  const [ctx] = useState<ViewerContextValue>(() => ({ setModelFrameKey }));
  const combinedKey = `${String(frameKey)}|${String(modelFrameKey)}`;

  const defaultFallback = (
    <div className="pc-viewer__fallback" role="note">
      3D preview is not available on this device.
    </div>
  );

  return (
    <div
      className={['pc-viewer', className].filter(Boolean).join(' ')}
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: 0, ...style }}
      role="img"
      aria-label={ariaLabel}
    >
      <ErrorBoundary fallback={fallback ?? defaultFallback} {...(onError ? { onError } : {})}>
        <Canvas
          frameloop="demand"
          shadows={shadows ? 'soft' : false}
          dpr={[1, 2]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          camera={{ fov, near: 0.01, far: 1000, position: cameraDirection }}
          style={{ touchAction: 'none' }}
        >
          <ViewerContext.Provider value={ctx}>
            <Suspense fallback={null}>
              <Studio shadows={shadows} environment={environment} orbit={orbit} frameKey={combinedKey}>
                <ErrorBoundary {...(onError ? { onError } : {})} resetKey={Model}>
                  <Model values={values} resources={resources} {...(onError ? { onError } : {})} />
                </ErrorBoundary>
              </Studio>
              {children}
            </Suspense>
          </ViewerContext.Provider>
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}
