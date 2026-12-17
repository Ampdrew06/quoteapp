import React,{useState} from 'react';
import {roofVentOptions} from '../lib/glazingOptions';
import {roofVentLabel} from '../lib/Calculations/roofVentPricing';
import {facetedVentBays,placeFacetedVent} from '../lib/geometry/facetedGlazingPlacement';

export function FacetedVentPicker({Plan,context,inputStyle,onPlace}){
 const [selection,setSelection]=useState(null);
 const [code,setCode]=useState('');
 const {geometry}=context;
 const bays=facetedVentBays(geometry);
 const bay=bays.find(item=>item.facetId===selection?.facetId&&item.centreMM===selection.centreMM);
 const patch=placeFacetedVent(context,bay,code);
 return <>
  {geometry.valid&&<Plan geometry={geometry} showSurvey={false} pickerId="vent" pickerBays={bays}
   selectedGlassBay={bay?.bayNumber} onSelectGlassBay={number=>setSelection(bays.find(item=>item.bayNumber===number))}/>}
  <p>{bay?`Selected bay B${bay.bayNumber}`:geometry.valid?'Select a numbered bay on the plan.':'Enter the roof dimensions to show the plan.'}</p>
  <label>Size and finish<select value={code} onChange={event=>setCode(event.target.value)} style={inputStyle}>
   <option value="">Select a roof vent</option>
   {roofVentOptions.map(option=><option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
  </select></label>
  <button type="button" disabled={!patch} onClick={()=>{onPlace(bay,code);setSelection(null);}}>Add vent</button>
  {bay&&code&&!patch&&<p role="status">This vent cannot be placed in the selected bay with the current framing.</p>}
 </>;
}

export function facetDirection(dx,dy){
 if(Math.abs(dx)>=Math.abs(dy))return dx<0?['‹','left']:['›','right'];
 return dy<0?['↑','up']:['↓','down'];
}

export function FacetedGlassArrows({geometry,unit,x,y,onMove,canMove}){
 const index=geometry.facets.findIndex(facet=>facet.id===unit.facetId);
 const facet=geometry.facets[index];
 const sign=index===geometry.facets.length-1?-1:1;
 const dx=sign*(facet.end.xMM-facet.start.xMM)/facet.internalLengthMM;
 const dy=sign*(facet.end.yMM-facet.start.yMM)/facet.internalLengthMM;
 const size=22;
 return [-1,1].map(direction=>{
  const disabled=!canMove(unit,direction);
  const [arrow,label]=facetDirection(dx*direction,dy*direction);
  return <foreignObject key={direction} x={x(unit.point.xMM)+dx*13*direction-size/2}
   y={y(unit.point.yMM)+dy*13*direction-size/2} width={size} height={size}>
   <button type="button" disabled={disabled} aria-label={`Fixed glazing in bay B${unit.bayNumber}: move ${label}`}
    onClick={()=>onMove(unit,direction)}
    style={{display:'block',width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,
     color:disabled?'#475569':'#fff',background:disabled?'#e2e8f0':'#0284c7'}}>{arrow}</button>
  </foreignObject>;
 });
}
