import React, { useState } from 'react';
import { roofVentOptions } from '../lib/glazingOptions';
import { roofVentLabel } from '../lib/Calculations/roofVentPricing';
import { fixedGlassOptions } from '../lib/fixedGlazingOptions';
import { fixedGlazingDefaults, fixedGlazingWidthMM } from '../lib/geometry/leanToFixedGlazing';

const fieldset = { margin: 0, minWidth: 0, border: '1px solid #d1d5db', borderRadius: 8, padding: 10, alignSelf: 'start' };
const actions = { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 };

export default function LeanToTradeGlazingOptions({
  fixed, onFixedChange, canAddFixed, fixedError, vents, onVentsChange, ventError,
  inputStyle, buttonStyle, bayPicker, addInBay, roofVentPanel,
}) {
  const [selected, setSelected] = useState('');
  const [selectionError, setSelectionError] = useState('');
  const settings = fixed ?? fixedGlazingDefaults;
  const count = settings.quantity ?? (settings.bay ? 1 : 0);
  const finish = settings.finish;
  const ventCount = Number(vents?.[selected] ?? 0);
  const changeQuantity = quantity => ({ ...settings, bay: undefined, quantity, centresMM: undefined, rafters: undefined });
  const addFixed = () => {
    const next = changeQuantity(count + 1);
    if (!canAddFixed(next)) {
      setSelectionError('There is no room to add another fixed unit to this layout.');
      return;
    }
    setSelectionError('');
    onFixedChange(next);
  };
  const updateVent = delta => {
    const next = { ...vents };
    if (ventCount + delta > 0) next[selected] = ventCount + delta;
    else delete next[selected];
    setSelectionError(onVentsChange(next) ?? '');
  };
  const selectStyle = { ...inputStyle, display: 'block', width: '100%' };
  const removeStyle = { ...inputStyle, width: 'auto', height: 'auto', background: '#fff', color: 'inherit' };
  return <>
    <fieldset style={fieldset}>
      <legend>Fixed glazing</legend>
      {bayPicker}
      <label>Size and finish
        <select style={selectStyle} value={finish} onChange={event => onFixedChange({ ...settings, finish: event.target.value })}>
          {!fixedGlassOptions.some(option => option.label === finish) &&
            <option value={finish}>{fixedGlazingWidthMM} mm · {finish}</option>}
          {fixedGlassOptions.map(({ key, label }) =>
            <option key={key} value={label}>{fixedGlazingWidthMM} mm · {label}</option>)}
        </select>
      </label>
      <div style={actions}>
        {addInBay}
        {!bayPicker&&<button type="button" style={buttonStyle} onClick={addFixed}>Add unit</button>}
        <button type="button" style={removeStyle} disabled={!count}
          onClick={() => { setSelectionError(''); onFixedChange(changeQuantity(count - 1)); }}>Remove unit</button>
      </div>
      {count > 0 && <small>{count} {count === 1 ? 'unit' : 'units'} selected</small>}
      {bayPicker&&<details><summary>Fixed glazing settings</summary>
        <button type="button" style={buttonStyle} onClick={addFixed}>Add automatically</button>
      </details>}
      {fixedError && <p role="status">Check the fixed glazing layout or contact the office for a price.</p>}
    </fieldset>
    {roofVentPanel??<fieldset style={fieldset}>
      <legend>Roof vents</legend>
      <label>Size and finish
        <select style={selectStyle} value={selected} onChange={event => { setSelectionError(''); setSelected(event.target.value); }}>
          <option value="">Select a roof vent</option>
          {roofVentOptions.filter(option => !option.legacy || vents?.[option.code] > 0).map(option =>
            <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
        </select>
      </label>
      <div style={actions}>
        <button type="button" style={buttonStyle} disabled={!selected} onClick={() => updateVent(1)}>Add vent</button>
        <button type="button" style={removeStyle} disabled={!ventCount} onClick={() => updateVent(-1)}>Remove vent</button>
      </div>
      {ventCount > 0 && <small>{ventCount} of this size and finish selected</small>}
      {ventError && <p role="status">Check the roof vent layout or contact the office for a price.</p>}
    </fieldset>}
    {selectionError && <p role="status" style={{ gridColumn: '1 / -1', margin: 0 }}>{selectionError}</p>}
  </>;
}
