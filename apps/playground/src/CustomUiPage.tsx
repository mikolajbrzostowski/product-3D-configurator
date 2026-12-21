import { useCallback, useState } from 'react';
import { ProductViewer, serializeConfiguration, useConfiguration } from 'product-configurator';
import { MugModel } from 'product-configurator/mug';
import { customMug, customResources } from './resources';

/**
 * A fully custom interface: the app uses the headless `useConfiguration` hook and the standalone
 * `ProductViewer`, with its own components, shapes, glazes and URL-loaded fonts.
 */
export function CustomUiPage() {
  const { configuration, values, setValue, reset } = useConfiguration(customMug);
  const [notice, setNotice] = useState<string | null>(null);
  const onError = useCallback(() => setNotice('A glaze texture failed to load, so the plain glaze colour is shown.'), []);
  const { options } = customMug;

  return (
    <div className="page page--custom">
      <div className="custom__stage">
        <ProductViewer
          model={MugModel}
          values={values}
          resources={customResources}
          orbit={{ autoRotate: true, zoom: true }}
          onError={onError}
          ariaLabel={`Preview of a ${values.shape} mug`}
        />
      </div>

      <aside className="custom__card" aria-label="Customize">
        <p className="eyebrow">Custom UI demo</p>
        <h1>Your own interface</h1>
        <p className="muted">
          Built with <code>useConfiguration</code> + <code>ProductViewer</code>, app-supplied shapes, glazes and fonts.
        </p>

        <div className="chips" role="radiogroup" aria-label="Shape">
          {options.shape.choices.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={values.shape === c.id}
              className="chip"
              onClick={() => setValue('shape', c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <label className="row">
          <span>Glaze</span>
          <select value={values.glaze} onChange={(e) => setValue('glaze', e.target.value)}>
            {options.glaze.choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="row">
          <span>Text</span>
          <input
            value={values.text}
            maxLength={options.text.maxLength}
            onChange={(e) => setValue('text', e.target.value)}
            placeholder="Up to 16 characters"
          />
        </label>

        <label className="row">
          <span>Font</span>
          <select value={values.font} onChange={(e) => setValue('font', e.target.value)}>
            {options.font.choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <div className="row">
          <span>Ink</span>
          <div className="dots" role="radiogroup" aria-label="Text colour">
            {options.textColor.presets?.map((p) => (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={values.textColor === p.value}
                aria-label={p.label}
                className="dot"
                style={{ background: p.value }}
                onClick={() => setValue('textColor', p.value)}
              />
            ))}
          </div>
        </div>

        <label className="row">
          <span>Size</span>
          <input
            type="range"
            min={options.textSize.min}
            max={options.textSize.max}
            step={options.textSize.step}
            value={values.textSize}
            onChange={(e) => setValue('textSize', Number(e.target.value))}
          />
        </label>

        <button type="button" className="pc-button pc-button--ghost" onClick={reset}>
          Reset
        </button>

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <code className="serialized">{serializeConfiguration(configuration)}</code>
      </aside>
    </div>
  );
}
