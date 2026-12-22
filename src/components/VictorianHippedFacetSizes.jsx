import React, {useState} from 'react';
import RoofOptionsPanel from './RoofOptionsPanel';
import {buildVictorianHippedGeometry} from '../lib/geometry/victorianHippedGeometry';
import {buildVictorianHippedMemberSchedule} from '../lib/Manufacturing/victorianHippedMemberSchedule';
import {buildVictorianHippedRingBeamProfiles} from '../lib/Manufacturing/victorianHippedRingBeamProfiles';
import {buildVictorianHippedWallplateSchedule} from '../lib/Manufacturing/victorianHippedWallplateSchedule';

const fields = [
  ['F1','leftSideMM','Left side'], ['F2','leftChamferMM','Left chamfer'],
  ['F3','frontMM','Front'], ['F4','rightChamferMM','Right chamfer'], ['F5','rightSideMM','Right side'],
];
const mm = value => Number(value.toFixed(1));
const toleranceMM = 10;

export default function VictorianHippedFacetSizes({inputs, geometry, materials, Plan, onAccept}) {
  const [entries,setEntries] = useState({});
  const [review,setReview] = useState(null);
  const [error,setError] = useState('');
  const facets = new Map(geometry.facets?.map(facet => [facet.id,facet]));
  const editable = fields.filter(([id]) => facets.has(id) &&
    (['F2','F3','F4'].includes(id) || facets.has(id === 'F1' ? 'F2' : 'F4')));
  const pending = review?.inputs === inputs ? review : null;

  const preview = () => {
    setReview(null);
    const lengths = Object.fromEntries(editable.map(([id,key]) =>
      [key, Number(entries[key] ?? facets.get(id).internalLengthMM)]));
    if (Object.values(lengths).some(value => !Number.isFinite(value) || value <= 0)) {
      setError('Enter a positive surveyed length for every editable facet.');
      return;
    }
    const specification = {mode:'lengths',toleranceMM,...lengths};
    const next = {...inputs,facetGeometry:specification,quoteDisplayed:false,
      frontWidthReviewedMM:lengths.frontMM,victorianHippedFacetPositionsMM:undefined,summaryPricingState:undefined};
    const candidate = buildVictorianHippedGeometry({inputs:next,materials});
    if (!candidate.valid || candidate.rafterLayout?.glass?.errors?.length) {
      setError((candidate.valid ? candidate.rafterLayout.glass.errors : candidate.errors).join(' '));
      return;
    }
    for (const build of [buildVictorianHippedRingBeamProfiles,buildVictorianHippedMemberSchedule,buildVictorianHippedWallplateSchedule]) {
      const result = build({geometry:candidate,inputs:next,materials});
      if (!result.valid) {
        setError(result.errors.join(' '));
        return;
      }
    }
    const changed = candidate.facets.filter(facet =>
      Math.abs(facet.internalLengthMM - facets.get(facet.id).internalLengthMM) >= 0.05).map(facet => facet.id);
    const differences = editable.map(([id,key,label]) => {
      const actual = candidate.facets.find(facet => facet.id === id).internalLengthMM;
      return {label, surveyed:lengths[key], fitted:mm(actual), difference:mm(actual-lengths[key])};
    });
    setError('');
    setReview({inputs,next,geometry:candidate,changed,differences});
  };

  return <RoofOptionsPanel title="Facet Sizes">
    <p>If the CAD dimensions differ from your survey, enter the internal lengths you measured. QuoteApp holds the overall width and projection and adjusts the plan angles to fit. Each fitted chamfer must be within {toleranceMM} mm of its measured length.</p>
    {!geometry.valid || (!facets.has('F2') && !facets.has('F4')) ?
      <p>Enter valid roof dimensions and choose at least one Victorian end to edit the facet sizes.</p> :
      <>
        <div className="vh-design-grid vh-hip-grid">
          {editable.map(([id,key,label]) => <label key={id}>{id} {label} (mm)
            <input type="number" min="0.1" step="0.1"
              value={entries[key] ?? mm(facets.get(id).internalLengthMM)}
              onChange={event => {
                const value = event.target.value;
                setEntries(old => ({...old,[key]:value}));
                setReview(null);
                setError('');
              }}/>
          </label>)}
        </div>
        <button type="button" onClick={preview}>Preview surveyed sizes</button>
        {error && <p role="alert">{error} Check your survey or contact Timberlite for assistance.</p>}
        {pending && <section aria-label="Surveyed facet preview">
          <p role="status">Check the fitted dimensions and angles against your survey, then accept the revised plan. Changed dimensions appear in red.</p>
          <Plan geometry={pending.geometry} surveyedFacetIds={pending.changed}/>
          <table><thead><tr><th>Facet</th><th>Surveyed (mm)</th><th>Fitted (mm)</th><th>Difference (mm)</th></tr></thead>
            <tbody>{pending.differences.map(row => <tr key={row.label}><th>{row.label}</th>
              <td>{row.surveyed}</td><td>{row.fitted}</td><td>{row.difference}</td></tr>)}</tbody>
          </table>
          <button type="button" onClick={() => {
            onAccept(pending.next);
            setReview(null);
            setEntries({});
          }}>Accept revised plan</button>{' '}
          <button type="button" onClick={() => setReview(null)}>Cancel preview</button>
        </section>}
      </>}
  </RoofOptionsPanel>;
}
