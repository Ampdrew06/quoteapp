import {buildVictorianHippedMemberSchedule} from '../lib/Manufacturing/victorianHippedMemberSchedule';
import {buildVictorianHippedRingBeamProfiles} from '../lib/Manufacturing/victorianHippedRingBeamProfiles';
import React,{useState} from 'react';
import RafterPositionEditor from './RafterPositionEditor';
import {buildVictorianHippedGeometry} from '../lib/geometry/victorianHippedGeometry';

export default function VictorianHippedRafterEditor({inputs,materials,admin,onChange}) {
 const [facet,setFacet]=useState(''),[message,setMessage]=useState(''),[alignment,setAlignment]=useState('automatic');
 const auto=buildVictorianHippedGeometry({inputs:{...inputs,victorianHippedFacetPositionsMM:undefined},materials});
 const current=buildVictorianHippedGeometry({inputs,materials});
 if(!admin)return null;
 const facets=auto.valid?auto.facets:[];
 const i=facets.findIndex(f=>f.id===facet),f=facets[i],side=f?.id==='F1'||f?.id==='F5';
 const currentFacet=current.rafterLayout?.facets.find(row=>row.facetId===facet);
 const locked=currentFacet?.lockedVentCentresMM??[];
 const apply=(value,chosenAlignment=alignment)=>{
  if(locked.length&&value!=null){
   const openings=[...current.rafterLayout.ventOpenings,...(current.rafterLayout.glass?.openings??[])].filter(opening=>opening.facetId===facet);
   const intact=openings.every(({left,right})=>value.some(p=>Math.abs(p-left)<0.01)&&
    value.some(p=>Math.abs(p-right)<0.01)&&!value.some(p=>p>left+0.01&&p<right-0.01));
   if(!intact){setMessage('Keep the two supporting rafters and leave the glazing or vent bay clear.');return false;}
  }
  const positions={...inputs.victorianHippedFacetPositionsMM,[facet]:value};
  const modes={...inputs.victorianHippedRafterAlignment,...((facet==='F2'||facet==='F4')?{[facet]:chosenAlignment}:{})};
  const checked=buildVictorianHippedGeometry({inputs:{...inputs,victorianHippedFacetPositionsMM:positions,victorianHippedRafterAlignment:modes},materials});
  if(!checked.valid){setMessage(checked.errors.join(' '));return false;}
  if(checked.rafterLayout.glass?.errors.length){setMessage(checked.rafterLayout.glass.errors.join(' '));return false;}
  if(value!=null){
   const applied=checked.rafterLayout.facets.find(row=>row.facetId===facet)?.positionsMM??[];
   if(applied.length!==value.length||applied.some((p,i)=>Math.abs(p-value[i])>=0.01)){
    setMessage('These positions conflict with an opening layout. Check the support positions before applying.');
    return false;
   }
  }
  const beams=buildVictorianHippedRingBeamProfiles({geometry:checked,inputs});
  if(!beams.valid){setMessage(beams.errors.join(' '));return false;}
  const members=buildVictorianHippedMemberSchedule({geometry:checked,inputs,materials});
  if(!members.valid){setMessage(members.errors.join(' '));return false;}
  onChange({victorianHippedFacetPositionsMM:positions,victorianHippedRafterAlignment:modes});setAlignment(chosenAlignment);setMessage('');return true;
 };
 return <section style={{margin:'14px 0'}}>
  <label style={{fontWeight:700}}>Edit Rafter Position <select aria-label="Edit Rafter Position" disabled={!auto.valid} value={auto.valid?facet:''} onChange={e=>{setFacet(e.target.value);setAlignment(inputs.victorianHippedRafterAlignment?.[e.target.value]||'automatic');setMessage('');}} style={{padding:7,marginLeft:8}}>
   <option value="">Select facet…</option>{facets.map((f,n)=><option key={f.id} value={f.id}>Facet {f.id.slice(1)} — {current.manufactureNumbering?.byId[`ring:${f.id}`]||`RB${n+1}`}</option>)}
  </select></label>
  {!auto.valid&&<p>Enter valid roof dimensions to edit rafter positions.</p>}
  {f&&<RafterPositionEditor key={facet} admin widthMM={f.internalLengthMM}
   lockedCentresMM={locked} lockedMemberLabel="Opening support rafter — locked"
   positions={currentFacet?.positionsMM??inputs.victorianHippedFacetPositionsMM?.[facet]??null}
   automaticPositions={auto.rafterLayout.facets.find(r=>r.facetId===facet)?.positionsMM??[]}
   boundaryStartMM={24} boundaryEndMM={f.internalLengthMM-24}
   boundaryStartLabel={side||auto.leftEndType==='wall'&&f.id==='F3'?'Wall slot — locked':'Hip seat — locked'} boundaryEndLabel={auto.rightEndType==='wall'&&f.id==='F3'?'Wall slot — locked':'Hip seat — locked'}
   facetLabel={`Victorian hipped facet ${f.id.slice(1)}`} showFacetSelector={false} onApply={apply} onRestoreAutomatic={()=>apply(null,'automatic')}
   extraControls={(facet==='F2'||facet==='F4')?<div style={{marginBottom:12}}><label>Rafter alignment <select aria-label={`Facet ${facet.slice(1)} rafter alignment`} value={alignment} onChange={e=>{setAlignment(e.target.value);setMessage('');}} style={{padding:7,marginLeft:8}}><option value="automatic">Automatic — existing arrangement</option><option value="perpendicular">Perpendicular to ringbeam — snap</option></select></label><p style={{fontSize:12,margin:'6px 0'}}>Alignment and centres take effect when you press Apply changes.</p></div>:null}/>}
  {message&&<p role="alert">{message}</p>}
 </section>;
}
