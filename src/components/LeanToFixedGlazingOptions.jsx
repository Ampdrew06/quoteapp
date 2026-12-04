import {fixedGlassOptions} from '../lib/fixedGlazingOptions';
import React from 'react';
import {fixedGlazingDefaults} from '../lib/geometry/leanToFixedGlazing';

export default function LeanToFixedGlazingOptions({value,result,pricingError,onChange,canSetQuantity}){
 const settings=value??fixedGlazingDefaults;
 const set=(key,next)=>onChange({...settings,[key]:next});
 const count=settings.quantity??(settings.bay?1:0);
 const setQuantity=quantity=>({...settings,bay:undefined,quantity,centresMM:undefined,rafters:undefined});
 return <fieldset>
  <legend>Fixed glazing</legend>
  <span>{count} {count===1?'unit':'units'}</span>{' '}
  <button type="button" disabled={!!canSetQuantity&&!canSetQuantity(setQuantity(count+1))}
    onClick={()=>onChange(setQuantity(count+1))}>Add fixed unit</button>{' '}
  <button type="button" disabled={!count} onClick={()=>onChange(setQuantity(count-1))}>Remove fixed unit</button>{' '}
  {count>0&&<button type="button" onClick={()=>onChange(setQuantity(count))}>Reset automatic placement</button>}
  {count>0&&<>
   <p>Use the arrows on the plan to move each unit left or right.</p>
   <label> Glass specification {' '}<select value={settings.finish} onChange={event=>set('finish',event.target.value)}>
    {!fixedGlassOptions.some(option=>option.label===settings.finish)&&<option value={settings.finish}>{settings.finish}</option>}
    {fixedGlassOptions.map(({label})=><option key={label}>{label}</option>)}
   </select></label>{' '}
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
 </fieldset>;
}
