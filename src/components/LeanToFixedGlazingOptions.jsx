import {fixedGlassOptions} from '../lib/fixedGlazingOptions';
import React from 'react';
import {fixedGlazingDefaults} from '../lib/geometry/leanToFixedGlazing';

export default function LeanToFixedGlazingOptions({value,result,pricingError,onChange}){
 const settings=value??fixedGlazingDefaults;
 const set=(key,next)=>onChange({...settings,[key]:next});
 const invalidBay=settings.bay&&!result.bays.some(bay=>bay.id===settings.bay);
 return <fieldset>
  <legend>Fixed glazing</legend>
  <label>Rafter bay {' '}<select value={settings.bay??''} onChange={event=>set('bay',event.target.value)}>
   <option value="">No fixed glazed unit</option>
   {invalidBay&&<option value={settings.bay}>Previously selected bay unavailable</option>}
   {result.bays.map(bay=><option key={bay.id} value={bay.id}>Bay {bay.index} ({Number(bay.left.toFixed(1))}–{Number(bay.right.toFixed(1))} mm)</option>)}
  </select></label>
  {settings.bay&&<>
   <label> Glass specification {' '}<select value={settings.finish} onChange={event=>set('finish',event.target.value)}>
    {!fixedGlassOptions.some(option=>option.label===settings.finish)&&<option value={settings.finish}>{settings.finish}</option>}
    {fixedGlassOptions.map(({label})=><option key={label}>{label}</option>)}
   </select></label>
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
