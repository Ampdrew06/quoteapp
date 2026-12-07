import React,{useState} from 'react';
import {Link,Navigate} from 'react-router-dom';
import {buildEdwardianPShapeGeometry} from '../../lib/geometry/edwardianPShapeGeometry';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';
import {isAdminUser} from '../../lib/userRole';

const example={overallWidthMM:6000,overallProjectionMM:4500,tailWidthMM:2500,tailProjectionMM:2000,
 pitchDeg:25,tileProductId:'britmetShingle',tailSide:'right',tailHip:false};
const dimensions=[
 ['overallWidthMM','Overall Width'],['overallProjectionMM','Overall Projection'],
 ['tailWidthMM','Tail Width'],['tailProjectionMM','Tail Projection'],
];

function Plan({roof}){
 const scale=Math.min(620/roof.widthMM,420/roof.projectionMM);
 const x=p=>p.xMM*scale,y=p=>p.yMM*scale;
 const coords=points=>points.map(p=>`${x(p)},${y(p)}`).join(' ');
 const member=(line,stroke,width=2)=><line x1={x(line.start)} y1={y(line.start)} x2={x(line.end)} y2={y(line.end)} stroke={stroke} strokeWidth={width}/>;
 return <svg role="img" aria-label={`Edwardian P-Shape roof plan with tail on the ${roof.tailSide}`}
  viewBox={`-24 -35 ${roof.widthMM*scale+48} ${roof.projectionMM*scale+65}`} style={{display:'block',width:'100%',maxHeight:550}}>
  {roof.facets.map(f=><polygon key={f.id} points={coords(f.outline)} fill={f.id.startsWith('tail')?'#e0f2fe':'#f1f5f9'}/>)}
  <polygon points={coords(roof.outline)} fill="none" stroke="#0f172a" strokeWidth="2"/>
  {member(roof.ridge,'#334155')}
  {roof.hips.map((hip,index)=><g key={index}>{member(hip,'#334155')}</g>)}
  {member(roof.valley,'#0369a1',4)}
  <text x={roof.widthMM*scale/2} y={-12} fill="#334155" textAnchor="middle" fontSize="14">House wall</text>
  <text x={(x(roof.valley.start)+x(roof.valley.end))/2+12} y={(y(roof.valley.start)+y(roof.valley.end))/2-4} fill="#075985" fontSize="14">Dry Valley</text>
 </svg>;
}

export default function EdwardianPShapeDesign(){
 const [inputs,setInputs]=useState(example);
 const update=(key,value)=>setInputs(old=>({...old,[key]:value}));
 if(!isAdminUser())return <Navigate to="/quote" replace/>;
 const roof=buildEdwardianPShapeGeometry(inputs);
 const numeric=(key,label,unit)=><label key={key}>{label} ({unit})
  <input type="number" min="0" step="any" value={inputs[key]} onChange={event=>update(key,event.target.value)}/>
 </label>;
 return <main className="p-shape">
  <style>{`
   .p-shape{max-width:1040px;margin:0 auto;padding:20px;color:#0f172a}
   .p-shape section{border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin:16px 0}
   .p-shape .p-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
   .p-shape label{display:block;min-width:0}
   .p-shape input:not([type=checkbox]),.p-shape select{box-sizing:border-box;display:block;width:100%;padding:7px;margin-top:4px;border:1px solid #94a3b8;border-radius:5px;background:white}
   .p-shape details{margin:14px 0}.p-shape summary{font-weight:600;cursor:pointer}
   .p-shape dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px}.p-shape dd{margin:0}
   @media(max-width:650px){.p-shape .p-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `}</style>
  <Link to="/quote">Roof styles</Link>
  <h1>Edwardian P-Shape</h1>
  <p>Geometry preview · internal dimensions</p>
  <section aria-label="Design options">
   <div className="p-grid">
    {dimensions.map(([key,label])=>numeric(key,label,'mm'))}
    {numeric('pitchDeg','Edwardian pitch','°')}
    <label>Tile system<select value={inputs.tileProductId} onChange={event=>update('tileProductId',event.target.value)}>
     {Object.values(TILE_PRODUCTS).map(tile=><option key={tile.id} value={tile.id}>{tile.label}</option>)}
    </select></label>
   </div>
   <details><summary>Orientation</summary>
    <label>Lean-to tail<select value={inputs.tailSide} onChange={event=>update('tailSide',event.target.value)}>
     <option value="right">Right</option><option value="left">Left</option>
    </select></label>
    <label><input type="checkbox" checked={inputs.tailHip} onChange={event=>update('tailHip',event.target.checked)}/> Hip the outside end of the tail</label>
   </details>
   <button type="button" onClick={()=>setInputs(example)}>Reset to reference roof</button>
  </section>
  {roof.valid?<section aria-label="Roof plan">
   <Plan roof={roof}/>
   <dl>
    <dt>Edwardian width</dt><dd>{roof.edwardianWidthMM} mm</dd>
    <dt>Return</dt><dd>{roof.returnMM} mm</dd>
    <dt>Edwardian pitch</dt><dd>{roof.edwardianPitchDeg.toFixed(1)}°</dd>
    <dt>Tail pitch</dt><dd>{roof.tailPitchDeg.toFixed(1)}°</dd>
   </dl>
   {roof.pitchRaised&&<p role="status">Both pitches were raised to meet the {roof.minimumPitchDeg}° tile minimum.</p>}
  </section>:<p role="status">{roof.errors.join(' ')}</p>}
 </main>;
}
