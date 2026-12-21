import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createConfiguration, ProductConfigurator, type ConfigurationOf } from 'product-configurator';
import { createMugProduct, MugModel, type MugResources } from 'product-configurator/mug';
import 'product-configurator/styles.css';

// The consuming app owns its resources.
const resources: MugResources = {
  glazes: [
    { id: 'linen', label: 'Linen', color: '#ece4d6', roughness: 0.3, clearcoat: 0.8 },
    { id: 'moss', label: 'Moss', color: '#6f7d5c', roughness: 0.4, clearcoat: 0.6 },
    { id: 'ink', label: 'Ink', color: '#1f2a3a', roughness: 0.25, clearcoat: 0.9 },
  ],
  fonts: [
    { id: 'serif', label: 'Serif', family: 'Georgia', fallback: 'serif' },
    { id: 'sans', label: 'Sans', family: 'Arial', fallback: 'sans-serif' },
  ],
};

const mug = createMugProduct(resources, { defaults: { text: 'Hello' } });
type MugConfiguration = ConfigurationOf<typeof mug>;

function App() {
  const [config, setConfig] = useState<MugConfiguration>(() => createConfiguration(mug));
  return (
    <div style={{ display: 'grid', gap: 16, padding: 16, height: '100vh', boxSizing: 'border-box', gridTemplateRows: '1fr auto' }}>
      <ProductConfigurator product={mug} model={MugModel} resources={resources} value={config} onChange={setConfig} />
      <pre data-testid="configuration" style={{ margin: 0, fontSize: 12 }}>
        {JSON.stringify(config)}
      </pre>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
