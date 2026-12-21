import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Texture } from 'three';
import type { FontDefinition } from '../text/fonts.js';
import { useCanvasTextTexture } from '../text/useCanvasTextTexture.js';
import { ErrorBoundary } from '../viewer/ErrorBoundary.js';
import { useFrameOnChange, type ProductModelProps } from '../viewer/ProductViewer.js';
import { createBodyGeometry, createHandleGeometry, createPrintBandGeometry, printAreaSize } from './geometry.js';
import type { GlazePreset, MugResources } from './glaze.js';
import type { MugValues } from './product.js';
import { defaultMugProfiles, type MugProfile } from './profiles.js';

const TEXT_TEXTURE_WIDTH = 2048;

function applyGlaze(material: MeshPhysicalMaterial, glaze: GlazePreset) {
  material.color.set(glaze.color);
  material.roughness = glaze.roughness;
  material.clearcoat = glaze.clearcoat ?? 0.6;
  material.clearcoatRoughness = glaze.clearcoatRoughness ?? 0.08;
}

type MapKey = 'map' | 'normalMap' | 'roughnessMap';

/** Loads the optional glaze textures and attaches them to the shared material. Suspends while loading. */
function GlazeMaps({ glaze, material }: { glaze: GlazePreset; material: MeshPhysicalMaterial }) {
  const invalidate = useThree((s) => s.invalidate);
  const urls: Partial<Record<MapKey, string>> = {};
  if (glaze.mapUrl) urls.map = glaze.mapUrl;
  if (glaze.normalMapUrl) urls.normalMap = glaze.normalMapUrl;
  if (glaze.roughnessMapUrl) urls.roughnessMap = glaze.roughnessMapUrl;
  const textures = useTexture(urls as Record<string, string>) as Partial<Record<MapKey, Texture>>;

  useLayoutEffect(() => {
    const [ru, rv] = glaze.textureRepeat ?? [2, 1];
    for (const key of Object.keys(textures) as MapKey[]) {
      const tex = textures[key];
      if (!tex) continue;
      tex.wrapS = tex.wrapT = RepeatWrapping;
      tex.repeat.set(ru, rv);
      if (key === 'map') tex.colorSpace = SRGBColorSpace;
      tex.needsUpdate = true;
      material[key] = tex;
    }
    material.normalScale.setScalar(glaze.normalScale ?? 1);
    material.needsUpdate = true;
    invalidate();
    return () => {
      material.map = null;
      material.normalMap = null;
      material.roughnessMap = null;
      material.needsUpdate = true;
      invalidate();
    };
  }, [textures, material, glaze, invalidate]);

  return null;
}

/** The personalization text, drawn on a band that hugs the printable area. */
function PrintBand({ geometry, profile, glaze, font, text, color, size }: {
  geometry: BufferGeometry;
  profile: MugProfile;
  glaze: GlazePreset;
  font: FontDefinition;
  text: string;
  color: string;
  size: number;
}) {
  const area = useMemo(() => printAreaSize(profile), [profile]);
  const height = Math.min(2048, Math.max(128, Math.round((TEXT_TEXTURE_WIDTH * area.height) / area.width)));
  const texture = useCanvasTextTexture({ text, font, color, size, width: TEXT_TEXTURE_WIDTH, height });

  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    if (material.map !== texture) {
      material.map = texture;
      material.needsUpdate = true;
    }
    // The print sits under the glaze, so it shares the glaze's gloss.
    material.roughness = Math.min(glaze.roughness, 0.6);
    material.clearcoat = glaze.clearcoat ?? 0.6;
    material.clearcoatRoughness = glaze.clearcoatRoughness ?? 0.08;
  }, [material, texture, glaze]);

  return <mesh geometry={geometry} material={material} visible={text.trim() !== ''} renderOrder={1} receiveShadow />;
}

/**
 * The procedural ceramic mug. Use it as the `model` of `ProductConfigurator` or `ProductViewer`.
 *
 * - Geometry is rebuilt only when the shape changes; old geometry is disposed.
 * - Glaze changes update the existing material in place.
 * - Text edits redraw the existing canvas texture.
 * - Missing or failing glaze textures fall back to the plain glaze colour and are reported via `onError`.
 */
export function MugModel({ values, resources, onError }: ProductModelProps<MugValues, MugResources>) {
  const invalidate = useThree((s) => s.invalidate);
  const shapes = resources.shapes ?? defaultMugProfiles;
  const profile = shapes.find((s) => s.id === values.shape) ?? shapes[0]!;
  const glaze = resources.glazes.find((g) => g.id === values.glaze) ?? resources.glazes[0]!;
  const font = resources.fonts.find((f) => f.id === values.font) ?? resources.fonts[0]!;

  useFrameOnChange(profile.id);

  const geometries = useMemo(
    () => ({
      body: createBodyGeometry(profile),
      handle: createHandleGeometry(profile),
      band: createPrintBandGeometry(profile),
    }),
    [profile],
  );
  useEffect(
    () => () => {
      geometries.body.dispose();
      geometries.handle.dispose();
      geometries.band.dispose();
    },
    [geometries],
  );

  const material = useMemo(() => new MeshPhysicalMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    applyGlaze(material, glaze);
    invalidate();
  }, [material, glaze, invalidate]);

  const hasMaps = Boolean(glaze.mapUrl || glaze.normalMapUrl || glaze.roughnessMapUrl);

  return (
    <group>
      <mesh geometry={geometries.body} material={material} castShadow receiveShadow />
      <mesh geometry={geometries.handle} material={material} castShadow receiveShadow />
      {hasMaps && (
        <ErrorBoundary resetKey={glaze.id} {...(onError ? { onError } : {})}>
          <Suspense fallback={null}>
            <GlazeMaps glaze={glaze} material={material} />
          </Suspense>
        </ErrorBoundary>
      )}
      <PrintBand
        geometry={geometries.band}
        profile={profile}
        glaze={glaze}
        font={font}
        text={values.text}
        color={values.textColor}
        size={values.textSize / 100}
      />
    </group>
  );
}
