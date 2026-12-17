import {fixedGlassOptions} from '../lib/fixedGlazingOptions';
import React from 'react';
import {fixedGlazingDefaults} from '../lib/geometry/leanToFixedGlazing';

export default function LeanToFixedGlazingOptions({value,result,pricingError,onChange,canSetQuantity,bayPicker,addInBay}){
 const settings=value??fixedGlazingDefaults;
 const set=(key,next)=>onChange({...settings,[key]:next});
 const count=settings.quantity??(settings.bay?1:0);
 const setQuantity=quantity=>({...settings,bay:undefined,quantity,centresMM:undefined,rafters:undefined});
 return <fieldset style={{margin:0,minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:10}}>
  <legend>Fixed glazing</legend>
  {bayPicker}
   <label> Glass specification {' '}<select value={settings.finish} onChange={event=>set('finish',event.target.value)}>
    {!fixedGlassOptions.some(option=>option.label===settings.finish)&&<option value={settings.finish}>{settings.finish}</option>}
    {fixedGlassOptions.map(({label})=><option key={label}>{label}</option>)}
   </select></label>{' '}
  <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,marginTop:8}}>
  {addInBay}
  <span>{count} {count===1?'unit':'units'}</span>{' '}
  <button type="button" disabled={!count} onClick={()=>onChange(setQuantity(count-1))}>Remove fixed unit</button>{' '}
  </div>
  <details style={{marginTop:8}}>
   <summary>Fixed glazing settings</summary>
  <button type="button" disabled={!!canSetQuantity&&!canSetQuantity(setQuantity(count+1))}
    onClick={()=>onChange(setQuantity(count+1))}>{bayPicker?'Add automatically':'Add fixed unit'}</button>{' '}
  {count>0&&<button type="button" onClick={()=>onChange(setQuantity(count))}>Reset automatic placement</button>}
  {count>0&&<>
   <p>Use the arrows on the plan to move each unit left or right.</p>
   <label>Capping colour {' '}
    <input value={settings.cappingColour??fixedGlazingDefaults.cappingColour}
      onChange={event=>set('cappingColour',event.target.value)} placeholder={fixedGlazingDefaults.cappingColour}/>
   </label>
   <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:8}}>
    {[['wallplateMM','Wallplate allowance'],['eavesMM','Eaves allowance'],['stepMM','Pane step']].map(([key,label])=>
     <label key={key}>{label} (mm) <input type="number" min="0" step="any" value={settings[key]} onChange={event=>set(key,event.target.value)} style={{width:90}}/></label>)}
   </div>
   {pricingError&&<p role="alert">{pricingError}</p>}
   {result.note&&<p>{result.note}</p>}
   <p>Confirm the pane lengths before ordering. Review the glazing costs in Summary.</p>
  </>}
  </details>
 </fieldset>;
}
