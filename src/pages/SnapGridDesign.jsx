import React, {useRef, useState} from 'react';
import {Link, Navigate, useNavigate} from 'react-router-dom';
import {isAdminUser} from '../lib/userRole';
import {clearActiveDesignRecord} from '../lib/activeDesignRecord';
import {VICTORIAN_DESIGN_KEY, normalizeVictorianDesignInputs} from '../lib/geometry/victorianDesignInputs';
import {resolveSnapGridVictorian} from '../lib/geometry/snapGridVictorian';

const labels = ['Left side', 'Left diagonal', 'Centre front', 'Right diagonal', 'Right side'];
const note = 'Internal width and projection calculated from supplied facet lengths. Please verify on site before ordering.';
const same = (a, b) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

export default function SnapGridDesign() {
  const navigate = useNavigate();
  const start = useRef(null);
  const [points, setPoints] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [closed, setClosed] = useState(false);
  const [wall, setWall] = useState(5);
  const [selected, setSelected] = useState(0);
  const [survey, setSurvey] = useState({width: '', projection: ''});
  const [accepted, setAccepted] = useState(false);
  const [values, setValues] = useState(Array(5).fill(''));
  if (!isAdminUser()) return <Navigate to="/quote" replace />;

  const snap = event => {
    const svg = event.currentTarget;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.max(20, Math.min(740, Math.round(local.x / 20) * 20)),
      Math.max(20, Math.min(420, Math.round(local.y / 20) * 20))];
  };
  const append = point => setPoints(previous => same(previous[previous.length - 1], point) ||
    previous.some(vertex => same(vertex, point)) || previous.length >= 6 ? previous : [...previous, point]);
  const edges = points.map((point, index) => [point, points[(index + 1) % points.length]]);
  const ordered = closed ? Array.from({length: 6}, (_, index) => points[(wall + 1 + index) % 6]) : [];
  const [a, , , , , b] = ordered;
  const first = closed && (a[0] < b[0] || (a[0] === b[0] && a[1] > b[1])) ? (wall + 1) % 6 : (wall + 5) % 6;
  const forward = first === (wall + 1) % 6;
  const facetEdges = labels.map((_, index) => (first + (forward ? index : -index) + 6) % 6);
  const validSketch = closed && a[1] === b[1] &&
    ordered.slice(1, -1).every(([, y]) => y > a[1]);
  const resolved = !closed ? null : validSketch ? resolveSnapGridVictorian(values, survey) :
    {error: 'Choose a horizontal house wall above the five frame edges, or edit the outline.'};
  const ready = Boolean(resolved && !resolved.error);
  const scale = ready ? Math.min(620 / resolved.widthMM, 340 / resolved.projMM) : 1;

  const continueToDesign = () => {
    const {widthMM, projMM, victorianFacetGeometry, dimensionsFromFacetLengths} = resolved;
    const inputs = {widthMM, projMM, victorianFacetGeometry, dimensionsFromFacetLengths,
      ...(resolved.surveyRequired ? {snapGridSurveyRequired: true, snapGridSurveyComparison: resolved.comparison} : {})};
    clearActiveDesignRecord();
    localStorage.setItem(VICTORIAN_DESIGN_KEY, JSON.stringify(normalizeVictorianDesignInputs(inputs)));
    navigate('/quote/victorian');
  };

  return <main style={{maxWidth: 1000, margin: '24px auto', padding: '0 16px'}}>
    <Link to="/quote">Home</Link>
    <h1>Snap-grid roof designer</h1>
    <p>Sketch a 3-facet Victorian footprint. Start at a rear corner, draw the five frame edges in order and close at the house wall.</p>
    <svg viewBox="0 0 760 440" role="img" aria-label="Roof outline grid" style={{width: '100%', border: '1px solid #cbd5e1', touchAction: 'none', background: '#f8fafc'}}
      onPointerDown={event => {
        if (closed || event.button !== 0) return;
        const point = snap(event);
        start.current = point;
        event.currentTarget.setPointerCapture(event.pointerId);
        if (!points.length) append(point);
      }}
      onPointerMove={event => {if (!closed) setCursor(snap(event));}}
      onPointerCancel={() => {start.current = null; setCursor(null);}}
      onPointerUp={event => {
        if (closed || !start.current) return;
        const point = snap(event);
        start.current = null;
        if (points.length === 6 && same(points[0], point)) setClosed(true);
        else append(point);
      }}>
      <defs><pattern id="snap-grid-dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="2" fill="#64748b"/><circle cx="39" cy="39" r="1" fill="#64748b"/></pattern></defs>
      <rect width="760" height="440" fill="url(#snap-grid-dots)"/>
      {edges.slice(0, closed ? points.length : Math.max(0, points.length - 1)).map(([from, to], index) =>
        <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
          stroke={closed && index === wall ? '#0f766e' : closed && index === facetEdges[selected] ? '#d97706' : '#2563eb'}
          strokeWidth="5" onClick={() => {if (closed && index !== wall) setSelected(facetEdges.indexOf(index));}}/>)}
      {!closed && points.length > 0 && cursor && <line x1={points[points.length - 1][0]} y1={points[points.length - 1][1]} x2={cursor[0]} y2={cursor[1]} stroke="#64748b" strokeDasharray="5 4"/>}
      {closed && edges.map(([from,to], index) => <text key={index} x={(from[0]+to[0])/2}
        y={(from[1]+to[1])/2-8} textAnchor="middle" fontSize="12" pointerEvents="none">{index+1}</text>)}
      {!closed && points.map(([x,y], index) => <circle key={index} cx={x} cy={y} r="4" fill="#1d4ed8"/>)}
    </svg>
    {!closed && <p>1,000 mm dots · 500 mm snap · {points.length} of 6 corners drawn</p>}
    <button type="button" onClick={() => {setPoints([]); setClosed(false); setSurvey({width:'',projection:''}); setAccepted(false); setWall(5); setValues(Array(5).fill('')); setSelected(0);}}>Clear sketch</button>{' '}
    {closed ? <button type="button" onClick={() => setClosed(false)}>Edit outline</button> : <>
      <button type="button" disabled={!points.length} onClick={() => setPoints(points.slice(0,-1))}>Undo corner</button>{' '}
      <button type="button" disabled={points.length !== 6} onClick={() => setClosed(true)}>Close outline</button>
    </>}
    {closed && <section>
      <h2>Measured internal lengths</h2>
      <label>House wall edge <select value={wall} onChange={event => {setWall(Number(event.target.value)); setAccepted(false); setValues(Array(5).fill('')); setSelected(0);}}>
        {edges.map((_, index) => <option key={index} value={index}>Edge {index + 1}</option>)}
      </select></label>
      <p>Enter the surveyed lengths in millimetres. Sides stay square to the house wall and the centre front stays parallel to it. Without overall dimensions, the diagonals default to 45°.</p>
      <div style={{display:'flex', flexWrap:'wrap', gap:12}}>
        {labels.map((label,index) => <label key={label}>{label}<br/><input type="number" min="0.01" step="any" value={values[index]}
          onFocus={() => setSelected(index)} onChange={event => {setAccepted(false); setValues(values.map((value, i) => i === index ? event.target.value : value));}}
          style={{width:125, outline: selected === index ? '2px solid #d97706' : undefined}}/></label>)}
      </div>
      <p>Enter any overall dimensions supplied with the survey. The fit keeps the facet lengths and gives width and projection equal weight per millimetre.</p>
      <div style={{display:'flex', flexWrap:'wrap', gap:12}}>
        {[['width', 'Surveyed internal width'], ['projection', 'Surveyed internal projection']].map(([key,label]) =>
          <label key={key}>{label} (mm)<br/><input type="number" min="0.01" step="any" value={survey[key]}
            onChange={event => {setAccepted(false); setSurvey({...survey, [key]:event.target.value});}}/></label>)}
      </div>
      {ready ? <>
        <h2>Calculated footprint</h2>
        <p><strong>{Math.round(resolved.widthMM)} mm internal width × {Math.round(resolved.projMM)} mm internal projection</strong></p>
        <svg viewBox="0 0 760 400" role="img" aria-label="Calculated footprint" style={{width:'100%',maxHeight:330}}>
          <polygon points={resolved.points.map(([x,y]) => [70+x*scale, 25+y*scale].join(',')).join(' ')} fill="#eff6ff" stroke="#2563eb" strokeWidth="2"/>
          <line x1="70" y1="25" x2={70+resolved.widthMM*scale} y2="25" stroke="#0f766e" strokeWidth="4"/>
        </svg>
        {resolved.comparison.length > 0 && <table>
          <thead><tr><th>Dimension</th><th>Surveyed (mm)</th><th>Calculated (mm)</th><th>Difference (mm)</th></tr></thead>
          <tbody>{resolved.comparison.map(row => <tr key={row.label}><th scope="row">{row.label}</th>
            <td>{row.requested}</td><td>{row.calculated.toFixed(1)}</td>
            <td>{row.difference > 0.05 ? '+' : ''}{row.difference.toFixed(1)}</td></tr>)}</tbody>
        </table>}
        {resolved.surveyRequired ? <>
          <p role="status"><strong>Further survey required.</strong> The supplied dimensions cannot all be reproduced under this layout. This best-fit outline is for provisional pricing. Confirm the dimensions on site before ordering.</p>
          <label>Customer survey note<br/><textarea readOnly rows={3} style={{width:'100%',maxWidth:640}}
            value={`Please arrange a further survey before ordering. The supplied facet lengths and overall dimensions cannot all be reproduced with square rear corners and a front parallel to the house wall. The provisional internal footprint is ${Math.round(resolved.widthMM)} × ${Math.round(resolved.projMM)} mm. ${resolved.comparison.map(row => `${row.label} supplied: ${row.requested} mm.`).join(' ')}`}/></label>
          <p><label><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)}/>
            {' '}Use this best fit for provisional pricing</label></p>
        </> : <p>{note}</p>}
        <button type="button" disabled={resolved.surveyRequired && !accepted} onClick={continueToDesign}>Continue to Victorian Design/Options</button>
      </> : <p role="status">{resolved.error}</p>}
    </section>}
  </main>;
}
