import React,{useState} from 'react';
import {roofVentOptions} from '../lib/glazingOptions';
import {roofVentLabel} from '../lib/Calculations/roofVentPricing';
import RoofVentOptions from './RoofVentOptions';
import {buildHippedLeanToVentLayout} from '../lib/geometry/hippedLeanToVentLayout';

export default function HippedLeanToVentOptions({geometry,byFacet,onChange,layout,pricing,inputStyle,buttonStyle,onPosition,bays,renderBayPlan,checkPlacement}){
 const [chosen,setChosen]=useState('');
 const [bayNumber,setBayNumber]=useState(null);
 const [code,setCode]=useState('');
 const [error,setError]=useState('');
 const setCentre = (index, centre) => setError(onPosition(index, centre));
 const secondaryButtonStyle = { ...inputStyle, width: 'auto', height: 'auto', background: '#fff', color: 'inherit' };
 const frontVents=layout.openings.filter(item=>item.facet==='front'&&item.centreMM!=null);
 const facet=layout.facets.some(item=>item.id===chosen)?chosen:'';
 const placeInBay=bay=>{
  if(!code||!bay||!layout.facets.some(item=>item.id===bay.facetId))return null;
  const facetId=bay.facetId;
  const existing=layout.openings.filter(vent=>vent.facet===facetId);
  const quantities={...byFacet[facetId],[code]:Number(byFacet[facetId]?.[code]??0)+1};
  const centres=[];
  let index=0;
  for(const option of roofVentOptions){
   const previous=Number(byFacet[facetId]?.[option.code]??0);
   const group=existing.slice(index,index+previous).map(vent=>vent.centreMM);
   if(group.length!==previous||group.some(centre=>!Number.isFinite(centre)))return null;
   if(option.code===code)group.push(bay.labelPoint[facetId==='front'?0:1]);
   centres.push(...group.sort((a,b)=>a-b));
   index+=previous;
  }
  const next=facetId==='front'?{...byFacet,front:quantities,frontCentresMM:centres,frontCentreSpacingMM:undefined}:
   {...byFacet,[facetId]:quantities,sideCentresMM:{...byFacet.sideCentresMM,[facetId]:centres}};
  const result=buildHippedLeanToVentLayout(geometry,next);
  if(result.errors.length||checkPlacement?.(next)===false)return null;
  return next;
 };
 const visibleBays=renderBayPlan?(bays??[]).filter(bay=>layout.facets.some(item=>item.id===bay.facetId)):[];
 const placements=new Map(code?visibleBays.flatMap(bay=>{
  const next=placeInBay(bay);
  return next?[[bay.bayNumber,next]]:[];
 }):[]);
 const picked=visibleBays.find(bay=>bay.bayNumber===bayNumber);
 return <fieldset style={{ margin: 0, minWidth: 0, border: '1px solid #d1d5db', borderRadius: 8, padding: 12, background: '#fff' }}>
  <legend>Roof vents</legend>
  {renderBayPlan&&<>
   {renderBayPlan(code?visibleBays.filter(bay=>placements.has(bay.bayNumber)):visibleBays,bayNumber,setBayNumber)}
   <p role="status">{picked?`B${picked.bayNumber} · ${layout.facets.find(item=>item.id===picked.facetId)?.label}`:
    code&&!placements.size?'No suitable bay for this vent.':'Select a numbered bay on the plan.'}</p>
   <label>Size and finish<select style={inputStyle} value={code} onChange={event=>{setCode(event.target.value);setError('');}}>
    <option value="">Select a roof vent</option>
    {roofVentOptions.filter(option=>!option.legacy).map(option=>
     <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
   </select></label>
   <button type="button" style={buttonStyle} disabled={!placements.has(bayNumber)} onClick={()=>{
    const next=placeInBay(picked);
    if(!next)return;
    const message=onChange(next);
    setError(message??'');
    if(!message)setBayNumber(null);
   }}>Add vent</button>
  </>}
  <details open={renderBayPlan?undefined:true}>
   <summary>Vent settings and removal</summary>
  <label style={{ display: 'block', maxWidth: 280 }}>Facet<select style={{ ...inputStyle, display: 'block' }} value={facet} onChange={event=>{setChosen(event.target.value);setError('');}}>
   <option value="">Select a facet</option>
   {layout.facets.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
  </select></label>
  {facet&&<div style={{ marginTop: 10 }}><RoofVentOptions legend={layout.facets.find(item => item.id === facet)?.label} inputStyle={inputStyle} buttonStyle={buttonStyle} key={facet} quantities={byFacet[facet]??{}} pricing={{count:Object.values(byFacet[facet]??{}).reduce((sum,value)=>sum+Number(value),0)}} showPrice={false}
   onChange={quantities=>{
    const next={...byFacet,[facet]:quantities};
    if(facet==='front'){delete next.frontCentresMM;delete next.frontCentreSpacingMM;}
    else if(next.sideCentresMM){
     next.sideCentresMM={...next.sideCentresMM};
     delete next.sideCentresMM[facet];
    }
    const result=buildHippedLeanToVentLayout(geometry,next);
    const previous=Object.values(byFacet[facet]??{}).reduce((sum,value)=>sum+Number(value),0);
    const count=Object.values(quantities).reduce((sum,value)=>sum+Number(value),0);
    if(count>previous&&result.errors.length){setError(result.errors.join(' '));return;}
    setError('');onChange(next);
   }}/></div>}
  {frontVents.map((vent,index)=><div key={`${vent.id}-${vent.centreMM}`}>
   <label>Front vent {index+1} centre (mm from left internal corner){' '}
    <input style={{ ...inputStyle, width: 100 }} type="number" step="0.1" defaultValue={vent.centreMM}
     onBlur={event=>{const value=event.target.value;if(value!==''&&Number(value)!==vent.centreMM){setCentre(index,Number(value));event.target.value=vent.centreMM;}}}
     onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/>
   </label>
  </div>)}
  {byFacet.frontCentresMM&&<button type="button" style={secondaryButtonStyle} onClick={()=>{const next={...byFacet};delete next.frontCentresMM;setError('');onChange(next);}}>Reset front vent positions</button>}
  {facet!=='front'&&byFacet.sideCentresMM?.[facet]&&<button type="button" style={secondaryButtonStyle} onClick={()=>{
   const sideCentresMM={...byFacet.sideCentresMM};
   delete sideCentresMM[facet];
   setError(onChange({...byFacet,sideCentresMM})??'');
  }}>Reset side vent positions</button>}
  {Object.entries(byFacet).filter(([id,items])=>!['frontCentresMM','frontCentreSpacingMM','sideCentresMM'].includes(id)&&!layout.facets.some(item=>item.id===id)&&Object.keys(items).length>0).map(([id])=>
   <button key={id} type="button" style={secondaryButtonStyle} onClick={()=>onChange({...byFacet,[id]:{}})}>Remove vents from unavailable {id} facet</button>)}
  </details>
  {(error||layout.errors.length>0||pricing.error)&&<p role="alert">{[error,...layout.errors,pricing.error].filter(Boolean).join(' ')}</p>}
  {pricing.net>0&&<p>Roof vents included: £{pricing.net.toFixed(2)} ex VAT, including slate flashing, one pole and carriage.</p>}
 </fieldset>;
}
