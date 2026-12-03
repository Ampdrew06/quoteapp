import {victorianConnectionAt} from '../lib/geometry/victorianRafterLayout';
import {buildVictorianFiveGeometry} from '../lib/geometry/victorianFiveGeometry';
import {buildVictorianFiveSummaryMaterialsModel} from '../lib/Calculations/victorianFiveQuotation';
import React,{useState} from 'react';
import RafterPositionEditor from './RafterPositionEditor';
import {buildVictorianGeometry} from '../lib/geometry/victorianGeometry';
import {buildVictorianSummaryMaterialsModel} from '../lib/Calculations/victorianSummaryMaterialsModel';

export default function VictorianRafterPositionEditor({inputs,materials,admin,onChange,five=false}) {
 const [facet,setFacet]=useState(''),[message,setMessage]=useState('');
 const geometryBuilder=five?buildVictorianFiveGeometry:buildVictorianGeometry,modelBuilder=five?buildVictorianFiveSummaryMaterialsModel:buildVictorianSummaryMaterialsModel;
 const automatic=geometryBuilder({inputs:{...inputs,victorianRearTrussPositionsMM:undefined,victorianSideJackPositionsMM:undefined,victorianFacetPositionsMM:undefined},materials});
 if(!admin)return null;
 if(!automatic.valid)return <section style={{margin:'14px 0'}}>
  <label style={{fontWeight:700}}>Edit Rafter Position <select aria-label="Edit Rafter Position" disabled style={{padding:7,marginLeft:8}}><option>Select facet…</option></select></label>
  <p style={{fontSize:12,color:'#475569'}}>Enter valid roof dimensions and apply any facet geometry changes to edit rafter positions.</p>
  {Number(inputs.widthMM)>0&&Number(inputs.projMM)>0&&<p role="alert">{automatic.errors.join(' ')}</p>}
 </section>;
 const f=automatic.facets.find(f=>f.id===facet),i=automatic.facets.indexOf(f);
 const side=i===0?'left':i===automatic.facets.length-1?'right':null;
 const sidePositions=(g,side)=>g.jackRafters.filter(r=>r.facetId===(side==='left'?g.facets[0].id:g.facets[g.facets.length-1].id)).map(r=>side==='left'?r.positionMM:g.facets[g.facets.length-1].internalLengthMM-r.positionMM).sort((a,b)=>a-b);
 const automaticPositions=f?(side?[...automatic.layout.centresMM.slice(1,-1),automatic.terminalTrussCentreMM,...sidePositions(automatic,side)]:[...automatic.intermediateBars,...automatic.jackRafters].filter(r=>r.facetId===facet).map(r=>r.positionMM).sort((a,b)=>a-b)):[];
 const active=geometryBuilder({inputs,materials});
 const locked=active.vents?.lockedByFacet[facet]??[];
 const positions=f&&active.valid?(side?[...active.layout.centresMM.slice(1,-1),active.terminalTrussCentreMM,...sidePositions(active,side)]
  :[...active.intermediateBars,...active.jackRafters].filter(r=>r.facetId===facet).map(r=>r.positionMM).sort((a,b)=>a-b)):null;
 const connections=inputs.victorianRafterConnections?.[facet]??[];
 const apply=(value,nextConnections=connections)=>{
  if(value&&locked.length){
   const bays=active.vents.openings.filter(vent=>side?vent.side:vent.facetId===facet);
   if(bays.some(({left,right})=>!value.some(p=>Math.abs(p-left)<0.01)||!value.some(p=>Math.abs(p-right)<0.01)||
    value.some(p=>p>left+0.01&&p<right-0.01))){setMessage('Keep the vent supports in place and leave the opening clear.');return false;}
  }
  let patch;
  if(side){
   if(value!=null&&!value.some(p=>Math.abs(p-automatic.terminalTrussCentreMM)<0.01)){setMessage('The boss truss must remain at its fixed centre.');return false;}
   patch={victorianRearTrussPositionsMM:value==null?null:value.filter(p=>p<automatic.terminalTrussCentreMM-0.01),victorianSideJackPositionsMM:{...inputs.victorianSideJackPositionsMM,[side]:value==null?null:value.filter(p=>p>automatic.terminalTrussCentreMM+0.01)}};
  }else patch={
   victorianFacetPositionsMM:{...inputs.victorianFacetPositionsMM,[facet]:value},
   ...(!five?{victorianRafterConnections:{...inputs.victorianRafterConnections,[facet]:
    value==null?undefined:nextConnections.filter(row=>value.some(position=>Math.abs(position-row.positionMM)<0.001))}}:{}),
  };
  const checked=modelBuilder({inputs:{...inputs,...patch},materials});
  if(!checked.valid){setMessage(checked.errors.join(' '));return false;}
  onChange(patch);setMessage('');return true;
 };
 const setConnection=(position,connection)=>{
  const next=connections.filter(row=>Math.abs(row.positionMM-position)>=0.001);
  if(connection!=='automatic')next.push({positionMM:position,connection});
  apply(positions,next);
 };
 return <section style={{margin:'14px 0'}}>
  <label style={{fontWeight:700}}>Edit Rafter Position <select aria-label="Edit Rafter Position" value={facet} onChange={e=>{setFacet(e.target.value);setMessage('');}} style={{padding:7,marginLeft:8}}>
   <option value="">Select facet…</option>{automatic.facets.map((f,n)=><option key={f.id} value={f.id}>Facet {n+1} — RB{n+1}</option>)}
  </select></label>
  {f&&<RafterPositionEditor key={facet} admin widthMM={f.internalLengthMM}
   positions={positions} automaticPositions={automaticPositions} facetLabel={`Victorian facet ${i+1}`}
   boundaryStartMM={side?31.5:24} boundaryEndMM={f.internalLengthMM-24}
   boundaryStartLabel={side?'Wall truss — locked':'Hip — locked'} boundaryEndLabel="Hip — locked"
   lockedCentresMM={side?[automatic.terminalTrussCentreMM,...locked]:locked} lockedMemberLabel="Truss or vent support — locked"
   memberLabel={side?'Member':'Rafter'} showFacetSelector={false} onApply={apply}/>}
  {!five&&!side&&positions?.length>0&&<fieldset style={{marginTop:10}}>
  <legend>Rafter connections</legend>
  {positions.map(position=>{
   const lockedSupport=locked.some(centre=>Math.abs(centre-position)<0.01);
   const automaticLabel=active.intermediateBars.some(r=>r.facetId===facet&&Math.abs(r.positionMM-position)<0.001)?'Boss':'Jack';
   return <label key={position} style={{display:'block',margin:'4px 0'}}>
    {Number(position.toFixed(3))} mm {' '}
    <select aria-label={`Connection at ${Number(position.toFixed(3))} mm`} disabled={lockedSupport}
     value={victorianConnectionAt(connections,position)??'automatic'} onChange={e=>setConnection(position,e.target.value)}>
     <option value="automatic">{victorianConnectionAt(connections,position)?'Automatic':`Automatic (${automaticLabel})`}</option>
     <option value="boss">Boss rafter</option><option value="jack">Jack rafter</option>
    </select>
   </label>;
  })}
 </fieldset>}
 {message&&<p role="alert">{message}</p>}
 </section>;
}
