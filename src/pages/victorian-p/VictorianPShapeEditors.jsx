import React,{useState} from 'react';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import {victorianPShapeRafterBounds,victorianPShapeRafterStations} from '../../lib/geometry/victorianPShapeRafterEdits';

const threeFacetFields=['leftSideMM','leftChamferMM','frontMM','rightChamferMM','rightSideMM'];

export default function VictorianPShapeEditors({roof,onFacetChange,onRafterChange,isFacetLocked}){
 const [angles,setAngles]=useState(()=>roof.cornerAnglesDeg.map(String));
 const three=roof.frontFacetCount===3;
 const [geometryMode,setGeometryMode]=useState(roof.facetGeometrySpec?.mode??'angles');
 const [lengths,setLengths]=useState(()=>roof.facetGeometrySpec?.lengthsMM??
  (roof.facetGeometrySpec&&three?threeFacetFields.map(key=>roof.facetGeometrySpec[key]):
   roof.surveyedFacets.map(facet=>String(Number(facet.internalLengthMM.toFixed(3))))));
 const [measurementTolerance,setMeasurementTolerance]=useState(roof.facetGeometrySpec?.toleranceMM??2);
 const [facetId,setFacetId]=useState('');
 const [draft,setDraft]=useState({});
 const [facetMessage,setFacetMessage]=useState('');
 const [rafterMessage,setRafterMessage]=useState('');
 const facet=roof.facets.find(item=>item.id===facetId);
 const framingLocked=Boolean(facet&&isFacetLocked(facet));
 const stations=facet?victorianPShapeRafterStations(roof,facet):[];
 const [first,last]=facet?victorianPShapeRafterBounds(facet):[0,0];
 const editKey=row=>row.manualAddition?.id??row.id;
 const centre=row=>draft[editKey(row)]?.station??draft[editKey(row)]??row.station;
 const visible=[...stations,...Object.entries(draft).flatMap(([id,value])=>
  value?.facetId===facetId&&!stations.some(row=>editKey(row)===id)?
   [{id,station:value.station,removable:true,manualAddition:{id,sourceFacetId:facetId}}]:[])]
  .filter(row=>draft[editKey(row)]!==null).sort((a,b)=>Number(centre(a))-Number(centre(b)));
 const formatted=value=>Number(value.toFixed(3));
 const setCentre=(row,value)=>setDraft(old=>({...old,[editKey(row)]:
  row.manualAddition&&value!==null?{facetId:row.manualAddition.sourceFacetId,station:value}:value}));
 const addAfter=(before,after)=>{
  const id=`manual-${window.crypto.randomUUID()}`;
  setDraft(old=>({...old,[id]:{facetId,station:formatted((before+after)/2)}}));
 };
 const saveLayout=()=>{
  const error=onRafterChange(draft);
  if(!error)setDraft({});
  setRafterMessage(error??'Rafter layout applied.');
 };
 const applyGeometry=()=>{
  let error;
  if(geometryMode==='angles'){
   if(angles.some(value=>value.trim()==='')){setFacetMessage('Enter all corner angles.');return;}
   error=onFacetChange(angles.map(Number));
  }else{
   if(lengths.some(value=>String(value).trim()===''||!(Number(value)>0))||
    String(measurementTolerance).trim()===''||!(Number(measurementTolerance)>=0)){
    setFacetMessage('Enter positive facet lengths and a non-negative measurement tolerance.');
    return;
   }
   const specification=three?Object.fromEntries(threeFacetFields.map((key,index)=>[key,lengths[index]])):{lengthsMM:lengths};
   error=onFacetChange(null,{...specification,mode:geometryMode,toleranceMM:Number(measurementTolerance)});
  }
  if(!error)setDraft({});
  setFacetMessage(error??'Facet geometry applied.');
 };
 return <>
  <RoofOptionsPanel title="Edit facet geometry — admin">
   <p className="vps-help">Enter internal measurements for the Victorian section, from the outer side towards the lean-to return. Overall width and projection are held. Applying geometry restores automatic rafter spacing.</p>
   <label>Geometry input method <select value={geometryMode} onChange={event=>{setGeometryMode(event.target.value);setFacetMessage('');}}>
    {three&&<option value="lengths">Measured facet lengths</option>}
    <option value="survey">Best-fit survey — allow different pitches</option>
    <option value="angles">Corner angles</option>
   </select></label>
   {geometryMode==='angles'?
   <div className="vps-fields">{angles.map((value,index)=><label key={index}>Corner {index+1} (°)
    <input type="number" step="any" value={value} onChange={event=>{
     const next=event.target.value;
     setAngles(old=>old.map((angle,i)=>i===index?next:angle));
    }}/>
   </label>)}</div>:<div className="vps-fields">
    {lengths.map((value,index)=><label key={index}>Facet {index+1} (mm)
     <input type="number" min="0" step="0.001" value={value} onChange={event=>{
      const next=event.target.value;
      setLengths(old=>old.map((length,i)=>i===index?next:length));
     }}/>
    </label>)}
    <label>Measurement tolerance per facet (mm)<input type="number" min="0" step="any"
     value={measurementTolerance} onChange={event=>setMeasurementTolerance(event.target.value)}/></label>
   </div>}
   <button type="button" onClick={applyGeometry}>Apply facet geometry</button>{' '}
   <button type="button" onClick={()=>{
    const error=onFacetChange(null);
    if(!error){setGeometryMode('angles');setAngles(Array(roof.frontFacetCount+1).fill(roof.frontFacetCount===3?'135':'150'));setDraft({});}
    setFacetMessage(error??'Standard template restored.');
   }}>Restore standard template</button>
   {facetMessage&&<p role="status">{facetMessage}</p>}
   {roof.facetFit&&<>
    {roof.facetFit.requiresManufactureReview&&<p role="status">
     Best-fit survey requires workshop review.{roof.facetFit.outsideTolerance&&' Some fitted lengths exceed the entered tolerance.'}
    </p>}
    <div className="vps-table-wrap"><table>
     <thead><tr><th>Facet</th><th>Measured (mm)</th><th>Fitted (mm)</th><th>Difference (mm)</th><th>Pitch (°)</th></tr></thead>
     <tbody>{roof.surveyedFacets.map((facet,index)=><tr key={index}>
      <td>{index+1}</td><td>{roof.facetFit.suppliedMM?.[index]??'—'}</td>
      <td>{formatted(facet.internalLengthMM)}</td>
      <td>{roof.facetFit.differencesMM?formatted(roof.facetFit.differencesMM[index]):'—'}</td>
      <td>{formatted(facet.pitchDeg)}</td>
     </tr>)}</tbody>
    </table></div>
   </>}
  </RoofOptionsPanel>
  <RoofOptionsPanel title="Edit rafter position — admin">
   <p className="vps-help">Side stations are measured from the house wall. Other stations are measured along the selected internal eave. Fixed boss and valley datums are locked.</p>
   {framingLocked&&<p className="vps-help">Remove glazing on this facet before changing its rafters.</p>}
   <label>Facet <select value={facetId} onChange={event=>{
    setFacetId(event.target.value);setRafterMessage('');
   }}>
    <option value="">Select facet</option>
    {roof.facets.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
   </select></label>
   {facet&&<div className="vps-table-wrap"><table>
    <thead><tr><th>Member</th><th>Centre (mm)</th><th>Gap from previous (mm)</th><th>Gap to next (mm)</th><th>Action</th></tr></thead>
    <tbody><tr><td colSpan={4}>Start of facet · {formatted(first)} mm</td>
     <td><button type="button" disabled={framingLocked||Number(visible[0]?centre(visible[0]):last)-first<96}
      onClick={()=>addAfter(first,Number(visible[0]?centre(visible[0]):last))}>Add after</button></td></tr>
    {visible.map((row,index)=>{
     const previous=visible[index-1], next=visible[index+1];
     const before=previous?Number(centre(previous)):first;
     const after=next?Number(centre(next)):last;
     const current=Number(centre(row));
     const disabled=framingLocked||row.fixed;
     return <tr key={row.id}>
      <td>{row.id}{row.fixed?' · locked':''}</td>
      <td><input type="number" step="any" aria-label={`${row.id} centre`} value={centre(row)}
       disabled={disabled} onChange={event=>setCentre(row,event.target.value)}/></td>
      <td><input type="number" step="any" aria-label={`${row.id} gap from previous`} value={formatted(current-before)}
       disabled={disabled} onChange={event=>setCentre(row,event.target.value===''?'':before+Number(event.target.value))}/></td>
      <td><input type="number" step="any" aria-label={`${row.id} gap to next`} value={after==null?'':formatted(after-current)}
       disabled={disabled||after==null} onChange={event=>setCentre(row,event.target.value===''?'':after-Number(event.target.value))}/></td>
      <td>{row.removable&&<button type="button" disabled={framingLocked} onClick={()=>setCentre(row,null)}>Remove</button>}{' '}
       <button type="button" disabled={framingLocked||after-current<96}
        onClick={()=>addAfter(current,after)}>Add after</button></td>
     </tr>;
    })}</tbody>
   </table>{!visible.length&&<p>No editable rafters are scheduled on this facet.</p>}</div>}
   <button type="button" disabled={framingLocked||!Object.keys(draft).length} onClick={saveLayout}>Apply changes</button>{' '}
   <button type="button" disabled={!Object.keys(draft).length} onClick={()=>setDraft({})}>Discard changes</button>{' '}
   <button type="button" disabled={framingLocked} onClick={()=>{
    const error=onRafterChange(null);
    if(!error)setDraft({});
    setRafterMessage(error??'Automatic layout restored.');
   }}>Restore automatic layout</button>
   {rafterMessage&&<p role="status">{rafterMessage}</p>}
  </RoofOptionsPanel>
 </>;
}
