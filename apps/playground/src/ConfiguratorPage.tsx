import { useCallback, useEffect, useState } from 'react';
import {
  createConfiguration,
  DefaultControls,
  parseConfiguration,
  ProductConfigurator,
  serializeConfiguration,
  type ConfigurationOf,
  type ControlsProps,
} from 'product-configurator';
import { MugModel, type MugProduct } from 'product-configurator/mug';
import { studioMug, studioResources } from './resources';

const STORAGE_KEY = 'product-configurator:playground:mug';

function loadSaved(): ConfigurationOf<MugProduct> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseConfiguration(studioMug, raw);
  } catch {
    // Storage unavailable (private mode): start from defaults.
  }
  return createConfiguration(studioMug);
}

/** Replaces the default panel to add a heading, while reusing the default controls. */
function Panel(props: ControlsProps<MugProduct>) {
  return (
    <div className="panel">
      <div className="panel__intro">
        <h1>Design your mug</h1>
        <p>Pick a shape and glaze, then add your own text. Drag to rotate, scroll or pinch to zoom.</p>
      </div>
      <DefaultControls {...props} />
      <p className="panel__note">
        Glaze colours and finishes are a digital approximation. Every handmade piece is unique.
      </p>
    </div>
  );
}

export function ConfiguratorPage() {
  // Controlled usage: the app owns the configuration and persists it.
  const [config, setConfig] = useState(loadSaved);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeConfiguration(config));
    } catch {
      /* ignore */
    }
  }, [config]);

  const onError = useCallback((e: Error) => setError(e.message), []);
  const json = JSON.stringify(config, null, 2);

  return (
    <div className="page page--configurator">
      <ProductConfigurator
        className="studio"
        product={studioMug}
        model={MugModel}
        resources={studioResources}
        value={config}
        onChange={setConfig}
        controls={Panel}
        onError={onError}
      />
      {error && (
        <p className="toast" role="status">
          Some assets failed to load: {error}
        </p>
      )}
      <details className="json">
        <summary>Configuration JSON</summary>
        <pre data-testid="configuration-json">{json}</pre>
        <div className="json__actions">
          <button
            type="button"
            className="pc-button"
            onClick={() => {
              void navigator.clipboard?.writeText(json).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? 'Copied' : 'Copy JSON'}
          </button>
          <button type="button" className="pc-button pc-button--ghost" onClick={() => setConfig(createConfiguration(studioMug))}>
            Reset from parent state
          </button>
        </div>
      </details>
    </div>
  );
}
