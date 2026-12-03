import React, { useEffect, useState } from 'react';
import { combinationConnectionAt } from '../../lib/geometry/combinationRafterLayout';
import { buildCombinationGeometry } from '../../lib/geometry/combinationGeometry';

const field = { width: 94, padding: 6 };
const button = { padding: '6px 10px', border: '1px solid #94a3b8', borderRadius: 5, background: 'white' };
const mm = value => Number(value.toFixed(3));
const at = (a, b) => Math.abs(a - b) < 0.01;
const labels = { wall: 'Wall truss', truss: 'Truss', boss: 'Boss truss', jack: 'Jack rafter', rafter: 'Boss rafter' };

function memberRows(geometry, group, showRear) {
  const members = (group?.centresMM ?? []).map(centre => {
    const isBoss = geometry.rafters?.some(rafter =>
      rafter.facetId === group.id && rafter.kind === 'boss' &&
      at(group.number === geometry.rafterGroups.length ? group.boundaryEndMM - rafter.positionMM : rafter.positionMM, centre)
    );
    return {
      kind: isBoss ? 'rafter' : 'jack',
      centre: String(centre),
      locked: (geometry.vents?.lockedByFacet?.[group.id] ?? []).some(point => at(point, centre)),
    };
  });
  if (!showRear) return members;

  const trusses = geometry.layout?.centresMM ?? [];
  return [
    ...trusses.map((centre, index) => ({
      kind: index === 0 ? 'wall' : index === trusses.length - 1 ? 'boss' : 'truss',
      centre: String(centre),
      locked: index === 0 || index === trusses.length - 1 ||
        (geometry.vents?.rearLocked ?? []).some(point => at(point, centre)),
    })),
    ...members,
  ];
}

function FacetRows({ inputs, geometry, materials, group, showRear, onChange }) {
  const start = showRear ? 0 : group.boundaryStartMM;
  const end = group?.boundaryEndMM ?? geometry.terminalTrussCentreMM;
  const signature = JSON.stringify(memberRows(geometry, group, showRear));
  const [draft, setDraft] = useState(null);
  const [message, setMessage] = useState('');
  const rows = draft ?? JSON.parse(signature);
  useEffect(() => { setDraft(null); setMessage(''); }, [signature]);

  const update = next => { setDraft(next); setMessage(''); };
  const edit = (index, centre) => update(rows.map((row, i) => i === index ? { ...row, centre } : row));
  const insert = (index, kind) => update([...rows.slice(0, index), { kind, centre: '', locked: false }, ...rows.slice(index)]);
  const addAfter = (index, row) => insert(index + 1, ['wall', 'truss'].includes(row.kind) ? 'truss' : 'jack');
  const canConnect = group && !group.side && (geometry.leftSide === 'victorian' || geometry.rightSide === 'victorian');
  const connections = canConnect ? inputs.combinationRafterConnections?.[group.id] : undefined;
  const connectionPatch = next => {
    const all = { ...inputs.combinationRafterConnections };
    if (next?.length) all[group.id] = next;
    else delete all[group.id];
    return { combinationRafterConnections: Object.keys(all).length ? all : undefined };
  };
  const setConnection = (positionMM, connection) => {
    const next = (connections ?? []).filter(row => !at(row.positionMM, positionMM));
    if (connection !== 'automatic') next.push({ positionMM, connection });
    commit(connectionPatch(next), false);
  };
  const apply = restore => {
    const patch = {};
    if (restore) {
      if (showRear) patch.combinationRearTrussPositionsMM = undefined;
      if (group) {
        const overrides = { ...inputs.combinationRafterPositionsMM };
        delete overrides[group.id];
        if (connections?.length) Object.assign(patch, connectionPatch());
        patch.combinationRafterPositionsMM = Object.keys(overrides).length ? overrides : undefined;
      }
    } else {
      const centres = rows.map(row => row.centre === '' ? NaN : Number(row.centre));
      if (centres.some((centre, i) => !Number.isFinite(centre) || (i > 0 && centre <= centres[i - 1]))) {
        setMessage('Enter a centre or gap for each member in increasing order.');
        return;
      }
      const original = JSON.parse(signature);
      const points = (list, rear) => list.filter(r => rear ? r.kind === 'truss' : ['jack', 'rafter'].includes(r.kind)).map(r => Number(r.centre));
      const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
      const rear = points(rows, true), facet = points(rows, false);
      if (showRear && changed(rear, points(original, true))) patch.combinationRearTrussPositionsMM = rear;
      if (group && changed(facet, points(original, false))) {
        patch.combinationRafterPositionsMM = { ...inputs.combinationRafterPositionsMM, [group.id]: facet };
        if (connections?.length) {
          const retained = connections.filter(row => facet.some(centre => Math.abs(centre - row.positionMM) < 0.001));
          Object.assign(patch, connectionPatch(retained));
        }
      }
      const blocksVent = geometry.vents?.openings.some(vent => {
        const relevant = vent.side ? showRear : vent.facetId === group?.id;
        return relevant && centres.some(p => p > vent.left + 0.01 && p < vent.right - 0.01);
      });
      if (blocksVent) {
        setMessage('Leave the opening between the locked vent supports clear.');
        return;
      }
    }

    commit(patch, restore);
  };

  const commit = (patch, restore) => {
    const candidate = buildCombinationGeometry({ inputs: { ...inputs, ...patch }, materials });
    if (!candidate.valid) {
      setMessage(candidate.errors.join(' '));
      return;
    }
    onChange(patch);
    setDraft(null);
    setMessage(restore ? 'Automatic spacing restored.' : 'Changes applied.');
  };

  return <div style={{ border: '1px solid #94a3b8', borderRadius: 7, padding: 12, marginTop: 12 }}>
    <p>{showRear
      ? 'Centres from the house wall (mm). Rear trusses are shared across both sides. The wall and boss trusses are fixed.'
      : 'Centres from the left end of the internal facet (mm), viewed on the plan. Hips remain fixed.'}</p>
    {draft && <p role="status">Unapplied changes.</p>}
    <div style={{ display: 'grid', gap: 8 }}>
      {rows.map((row, index) => {
        const previous = index ? rows[index - 1].centre : start;
        const next = index + 1 < rows.length ? rows[index + 1].centre : end;
        const showAdd = group || row.kind !== 'boss';
        return <div key={index} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ minWidth: 122 }}>{labels[row.kind]}{row.locked ? ' — locked' : ''}</span>
          <label>Centre <input style={field} aria-label={`Member ${index + 1} centre`} type="number" step="any"
            disabled={row.locked} value={row.centre} onChange={event => edit(index, event.target.value)} /></label>
          <label>Gap from previous <input style={field} aria-label={`Member ${index + 1} gap from previous`} type="number" step="any"
            disabled={row.locked || previous === ''} value={row.centre === '' || previous === '' ? '' : mm(Number(row.centre) - Number(previous))}
            onChange={event => edit(index, event.target.value === '' ? '' : String(mm(Number(previous) + Number(event.target.value))))} /></label>
          <label>Gap to next <input style={field} aria-label={`Member ${index + 1} gap to next`} type="number" step="any"
            disabled={row.locked || next === ''} value={row.centre === '' || next === '' ? '' : mm(Number(next) - Number(row.centre))}
            onChange={event => edit(index, event.target.value === '' ? '' : String(mm(Number(next) - Number(event.target.value))))} /></label>
          {!row.locked && <button style={button} type="button" onClick={() => update(rows.filter((_, i) => i !== index))}>Remove</button>}
          {showAdd && <button style={button} type="button" onClick={() => addAfter(index, row)}>Add after</button>}
        </div>;
      })}
    </div>
    {!showRear && <p><button style={button} type="button" onClick={() => insert(0, 'jack')}>{rows.length ? 'Add before first rafter' : 'Add rafter'}</button></p>}
    {geometry.leftSide === 'edwardian' && geometry.rightSide === 'edwardian' && group?.id === 'facet-2' &&
      <p><label><input type="checkbox" checked={inputs.combinationSpacingOverride === true}
        onChange={event => onChange({ combinationSpacingOverride: event.target.checked })} /> Acknowledge front rafter gaps over 750mm (admin spacing override)</label></p>}
    <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button type="button" style={{ ...button, background: '#0f766e', color: 'white' }} disabled={!draft} onClick={() => apply(false)}>Apply changes</button>
      <button type="button" style={button} onClick={() => apply(true)}>Restore automatic spacing</button>
    </p>
    {canConnect && group.centresMM.length > 0 && <fieldset>
      <legend>Rafter connections</legend>
      {group.centresMM.map(position => {
        const connection = combinationConnectionAt(connections, position);
        const member = geometry.rafters.find(rafter => rafter.facetId === group.id && at(rafter.positionMM, position));
        const locked = geometry.vents?.lockedByFacet?.[group.id]?.some(centre => at(centre, position));
        const centreLabel = mm(position);
        return <label key={position} style={{ display: 'block', margin: '4px 0' }}>
          {centreLabel} mm{' '}
          <select aria-label={`Connection at ${centreLabel} mm`} value={locked ? 'automatic' : connection ?? 'automatic'}
            disabled={!!locked || !!draft} onChange={event => setConnection(position, event.target.value)}>
            <option value="automatic">{connection && !locked ? 'Automatic' : `Automatic (${member?.kind === 'boss' ? 'Boss' : 'Jack'})`}</option>
            <option value="boss">Boss rafter</option>
            <option value="jack">Jack rafter</option>
          </select>
          {locked && ' Vent support — locked'}
        </label>;
      })}
    </fieldset>}
    {message && <p role="status">{message}</p>}
  </div>;
}

export default function CombinationRafterEditor({ inputs, geometry, materials, onChange }) {
  const [selected, setSelected] = useState('');
  const group = geometry.rafterGroups?.find(facet => facet.id === selected);
  const showRear = selected === 'rear' || group?.side === true;
  useEffect(() => {
    if (selected && selected !== 'rear' && !group) setSelected('');
  }, [group, selected]);

  return <section className="print:hidden" style={{ border: '1px solid #dce1e8', borderRadius: 8, padding: 12, marginBottom: 14 }}>
    <label><strong>Edit Rafter Position</strong>{' '}
      <select style={button} disabled={!geometry.valid} value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">Select facet…</option>
        <option value="rear">Rear trusses — shared across both sides</option>
        {geometry.rafterGroups?.map(facet => <option key={facet.id} value={facet.id}>Facet {facet.number} — RB{facet.number}</option>)}
      </select>
    </label>
    {!geometry.valid && <p>Enter valid roof dimensions to edit rafter positions.</p>}
    {geometry.valid && (showRear || group) &&
      <FacetRows key={selected} inputs={inputs} geometry={geometry} materials={materials} group={group} showRear={showRear} onChange={onChange} />}
  </section>;
}
