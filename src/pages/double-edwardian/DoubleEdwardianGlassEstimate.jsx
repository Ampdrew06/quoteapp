import { doubleEdwardianGlassLayoutKey } from '../../lib/Manufacturing/doubleEdwardianGlazingOption';
import { previewDoubleEdwardianGlass } from '../../lib/Manufacturing/doubleEdwardianGlassPreview';
import { DoubleEdwardianPlan } from './DoubleEdwardianDesign';
import React from 'react';
import { developedDoubleEdwardianFacets } from '../../lib/geometry/doubleEdwardianSurfaces';
import { doubleEdwardianGlassBays, estimateGlassSupportFaces } from '../../lib/Manufacturing/doubleEdwardianGlassEstimate';
import { fixedGlassOptions } from '../../lib/fixedGlazingOptions';

const mm = value => Math.round(value);

export default function DoubleEdwardianGlassEstimate({ inputs, geometry, tileSurface, frameSurface, materials, selection, onChange, onApply }) {
  const layoutKey = doubleEdwardianGlassLayoutKey(geometry);
  const selectionMatches = selection?.layoutKey === layoutKey;
  const bayNumber = selectionMatches ? selection.bayNumber : '';
  const glass = fixedGlassOptions.find(option => option.key === selection?.glassKey) ??
    fixedGlassOptions.find(option => option.key === 'glazing_fixed_ambi_neutral_12');
  const glassKey = glass.key;
  const bays = doubleEdwardianGlassBays(geometry, tileSurface, frameSurface);
  const bay = bays.find(item => String(item.bayNumber) === bayNumber);
  const saveSelection = (nextBay, nextGlass) => onChange({ layoutKey, bayNumber: nextBay, glassKey: nextGlass });
  const preview = bay && previewDoubleEdwardianGlass({ inputs, geometry, tileSurface, bayNumber:bay.bayNumber });
  const estimate = preview?.estimate;
  const frameOutline = estimate && developedDoubleEdwardianFacets(geometry, frameSurface)
    .find(facet => facet.id === preview.facetId).outline;
  const support = estimate && estimateGlassSupportFaces(frameOutline, preview.leftSupportMM, preview.rightSupportMM, estimate);
  const rate = materials?.[glassKey] ?? glass.cost;
  return <section>
    <h2>Fixed glazing estimate</h2>
    <p>Provisional dimensions from the selected bay’s tile surface. For estimating only.</p>
    <div className="de-glass-estimate-controls">
    <label>Bay{' '}
      <select value={bayNumber} onChange={event => saveSelection(event.target.value, glassKey)}>
        <option value="">Select a numbered bay</option>
        {bays.map(item => <option key={item.bayNumber} value={item.bayNumber}>B{item.bayNumber} · {item.facet}</option>)}
      </select>
    </label>{' '}
    <label>Glass specification{' '}
      <select value={glassKey} onChange={event => saveSelection(bayNumber, event.target.value)}>
        {fixedGlassOptions.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
      </select>
    </label>
    </div>
    <p className="de-glass-estimate-print">
      {bay ? `B${bay.bayNumber} · ${bay.facet} · ${glass.label}` : 'No glazing bay selected.'}
    </p>
    {estimate ? <dl>
      <dt>Outer pane</dt><dd>{estimate.shape} · 600 mm wide · {estimate.areaM2.toFixed(3)} m²</dd>
      <dt>Square-cut side cappings</dt><dd>{mm(estimate.leftCapMM)} mm left · {mm(estimate.rightCapMM)} mm right</dd>
      <dt>Hip bearing edges</dt><dd>{estimate.hipLengthsMM.length ? estimate.hipLengthsMM.map(length => `${mm(length)} mm`).join(' + ') : 'None'}</dd>
      <dt>Glazed support faces (estimated)</dt><dd>{support.plyAreaM2.toFixed(3)} m² of 18 mm ply · {support.pirAreaM2.toFixed(3)} m² of 50 mm PIR stock to trim</dd>
      <dt>Proposed rafter centres from facet datum</dt><dd>{`${mm(preview.leftSupportMM)} mm and ${mm(preview.rightSupportMM)} mm`}</dd>
      <dt>Base glass material cost ex VAT</dt>
      <dd>{rate !== '' && Number.isFinite(Number(rate)) && Number(rate) >= 0 ? `£${(estimate.areaM2 * Number(rate)).toFixed(2)}` : 'Set the glass rate in Materials.'}</dd>
    </dl> : null}
    {preview&&<details key={layoutKey+bayNumber}>
      <summary>Preview glazing and rafter positions</summary>
      {preview.error ? <p role="status">{preview.error}</p> : <>
        <p>B{bay.bayNumber} selected{preview.bayNumber!==bay.bayNumber?` · B${preview.bayNumber} on the preview plan`:''} · {preview.estimate.shape} · {preview.estimate.areaM2.toFixed(3)} m²</p>
        {onApply && <button type="button" onClick={() => onApply(selection)}>Apply fixed glazing</button>}
        <p>Preview side cappings: {mm(preview.estimate.leftCapMM)} mm and {mm(preview.estimate.rightCapMM)} mm.</p>
        <ul>{preview.changes.map(change=><li key={change.facet}>
          {change.facet}: remove {change.removed.map(mm).join(', ')||'none'} · add {change.added.map(mm).join(', ')||'none'} (mm from facet datum)
        </li>)}</ul>
        {preview.geometry.layout.warnings?.map(warning=><p key={warning}>{warning}</p>)}
        <DoubleEdwardianPlan geometry={preview.geometry} manufacture valleyFinish={inputs.valleyFinish} glassPreviewOutline={preview.outline}/>
      </>}
    </details>}
  </section>;
}
