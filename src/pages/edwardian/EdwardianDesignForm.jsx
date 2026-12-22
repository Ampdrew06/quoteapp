import {roofVentOptions} from '../../lib/glazingOptions';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import {moveEdwardianFixedGlass,placeEdwardianVent} from '../../lib/geometry/edwardianGlazingPlacement';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import EdwardianCustomerPlan from './EdwardianCustomerPlan';
import RoofVentOptions from '../../components/RoofVentOptions';
import MetrotileCarriageField from '../../components/MetrotileCarriageField';
import CustomerPicker from '../../components/CustomerPicker';
import {tileColoursFor} from '../../lib/tileColours';
import React,{useState} from 'react';
import GablePricingPanel from '../gable/GablePricingPanel';
import {buildEdwardianQuotation,buildEdwardianQuoteRecord} from '../../lib/Calculations/edwardianQuotation';
const inputStyle={width:'100%',height:34,padding:'5px 8px',fontSize:13,border:'1px solid #d1d5db',borderRadius:8,boxSizing:'border-box'};
export default function EdwardianDesignForm({inputs,update,materials,customers,admin,onChange,onQuote,onReset,showQuote,geometry,validDesign=true}){
 const [glassBay,setGlassBay]=useState('');
 const [glassKey,setGlassKey]=useState('glazing_fixed_ambi_neutral_12');
 const glass=geometry?.fixedGlazing;
 const units=Array.isArray(inputs.edwardianFixedGlazing)?inputs.edwardianFixedGlazing:[];
 const bay=glass?.candidates.find(item=>String(item.bayNumber)===glassBay);
 const [ventBay,setVentBay]=useState(null);
 const [ventCode,setVentCode]=useState('');
 const pickedVentBay=glass?.bays.find(item=>item.facetId===ventBay?.facetId&&item.centreMM===ventBay?.centreMM);
 const ventPatch=placeEdwardianVent(inputs,materials,geometry,pickedVentBay,ventCode);
 const [ventFacet,setVentFacet]=useState('');
 const selections=inputs.edwardianVentQuantities??{};
 const selection=selections[ventFacet]??{};
 const facets=[['left','Left slope · Facet 1'],['front','Front slope · Facet 2'],['right','Right slope · Facet 3']];
 const [quoteInputsExpanded,setQuoteInputsExpanded]=useState(false);
 const hasPostcode=!!String(inputs.deliveryPostcode||'').trim();
 const collapsed=showQuote&&validDesign&&(hasPostcode||admin)&&!quoteInputsExpanded;
 const quote=()=>{setQuoteInputsExpanded(false);onQuote();if(validDesign)setTimeout(()=>document.getElementById('edwardian-quote-edit-toggle')?.scrollIntoView({behavior:'smooth',block:'start'}),0);};
 const field=(label,key,placeholder)=><label>{label}<input type="number" min="0" step="0.1" placeholder={placeholder} value={inputs[key]} onChange={e=>update(key,e.target.value)} style={inputStyle}/></label>;
 const select=(label,key,options)=><label>{label}<select value={inputs[key]} onChange={e=>update(key,e.target.value)} style={inputStyle}>{options.map(o=><option key={Array.isArray(o)?o[0]:o} value={Array.isArray(o)?o[0]:o}>{Array.isArray(o)?o[1]:o}</option>)}</select></label>;
 return <div className="gd-card">{showQuote&&validDesign&&(hasPostcode||admin)&&<button id="edwardian-quote-edit-toggle" type="button" aria-expanded={quoteInputsExpanded} aria-controls="edwardian-quote-input-fields" onClick={()=>setQuoteInputsExpanded(open=>!open)} style={{width:'100%',background:'#0f766e',border:'1px solid #0f766e',borderRadius:10,color:'#fff',padding:'10px 14px',fontWeight:600,cursor:'pointer',marginBottom:quoteInputsExpanded?14:0}}>Edit {quoteInputsExpanded?'▴':'▾'}</button>}
 <div id="edwardian-quote-input-fields" hidden={collapsed}><div className="gd-grid">
 {field('Width (internal, mm)','widthMM','e.g. 3800')}{field('Projection (internal, mm)','projMM','e.g. 4200')}
 {select('Tile system','tileProductId',[['britmetShingle','Britmet'],['metrotileShingle','Metrotile'],['liteSlate','LiteSlate']].filter(([id])=>admin||!['metrotileShingle','tapcoSlate'].includes(id)||id===inputs.tileProductId))}
 {select('Tile colour','tileColour',tileColoursFor(inputs.tileProductId,inputs.tileColour))}
 <MetrotileCarriageField admin={admin} inputs={inputs} update={update}/>
 {select('Fascia / Soffit colour','fasciaColour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'])}
 <div>
  <label>Soffit to Front (mm)
   <select value={inputs.sideSoffitMode||'automatic'} onChange={event=>update('sideSoffitMode',event.target.value)} style={inputStyle}>
    <option value="automatic">{inputs.soffitMM??150} - Automatic</option>
    <option value="none">No soffit</option>
    <option value="specified">Side Soffit restriction</option>
   </select>
  </label>
  {inputs.sideSoffitMode==='specified'&&field('Required side soffit (mm)','specifiedSideSoffitMM','e.g. 80')}
  {['specified','none'].includes(inputs.sideSoffitMode)&&inputs.resolvedFrontSoffitMM!=null&&
    <small>Calculated front soffit {inputs.resolvedFrontSoffitMM} mm</small>}
 </div>
 {select('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']])}{select('Gutter colour','gutterColour',['White','Black','Anthracite','Brown'])}
 {field('Pitch (degrees)','pitchDeg')}{field('Max Finished Height (mm)','maxFinishedHeightMM','Optional')}
 <div style={{gridColumn:'1 / -1'}}><RoofOptionsPanel title="Frames">
  <div className="gd-grid">
   {['Left','Front','Right'].map(side=><div key={side}><strong>{side}</strong> {inputs.frameThicknessMM??70} mm</div>)}
  </div>
 </RoofOptionsPanel></div>
 <div style={{gridColumn:'1 / -1'}}><RoofOptionsPanel title="Glazing Options">
 <div className="ed-glazing-grid">
 <fieldset>
  <legend>Fixed glazing</legend>
  {!!glass?.candidates.length&&<EdwardianCustomerPlan geometry={geometry} selectedGlassBay={bay?.bayNumber} onSelectGlassBay={number=>setGlassBay(String(number))}/>}
  <label>Bay<select style={inputStyle} value={bay?glassBay:''} onChange={event=>setGlassBay(event.target.value)}>
   <option value="">{!geometry?.valid?'Enter roof dimensions':glass?.candidates.length?'Select a bay':'No matching 665 mm bay'}</option>
   {facets.filter(([side])=>glass?.candidates.some(item=>item.facetId===side)).map(([side,label])=><optgroup key={side} label={label}>
    {glass.candidates.filter(item=>item.facetId===side).map(item=><option key={item.bayNumber} value={item.bayNumber}>B{item.bayNumber}</option>)}
   </optgroup>)}
  </select></label>
  <label>Glass specification<select style={inputStyle} value={glassKey} onChange={event=>setGlassKey(event.target.value)}>
   {fixedGlassOptions.map(item=><option key={item.key} value={item.key}>600 mm · {item.label}</option>)}
  </select></label>
  <button type="button" disabled={!bay} onClick={()=>{
   const edwardianFixedGlazing=[...units,{facetId:bay.facetId,centreMM:bay.centreMM,glassKey}];
   if(bay.facetId!=='front'&&bay.centreMM<500){
    const patch=moveEdwardianFixedGlass({...inputs,edwardianFixedGlazing},materials,geometry,bay,1);
    if(patch){onChange(patch);setGlassBay('');return;}
   }
   update('edwardianFixedGlazing',edwardianFixedGlazing);
   setGlassBay('');
  }}>Add unit</button>
  {units.map((unit,index)=>{
   const opening=glass?.openings.find(item=>item.facetId===unit.facetId&&Math.abs(item.centreMM-unit.centreMM)<0.01);
   return <p key={index}>{opening?`B${opening.bayNumber} · ${opening.finish}`:`Unit ${index+1}`}{' '}
    <button type="button" onClick={()=>update('edwardianFixedGlazing',units.filter((_,i)=>i!==index))}>Remove unit</button></p>;
  })}
  {!!glass?.errors.length&&<p role="alert">{glass.errors.join(' ')}</p>}
 </fieldset>
 <fieldset style={{margin:'14px 0 0',minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,background:'#fff'}}>
  <legend>Roof vents</legend>
  {geometry?.valid&&<EdwardianCustomerPlan geometry={geometry} pickerId="vent" pickerBays={glass.bays.filter(item=>item.facetId==='front'||item.centreMM<geometry.terminalTrussCentreMM)}
   selectedGlassBay={pickedVentBay?.bayNumber} onSelectGlassBay={number=>setVentBay(glass.bays.find(item=>item.bayNumber===number))}/>}
  <p>{pickedVentBay?`Selected bay B${pickedVentBay.bayNumber}`:'Select a numbered bay on the plan.'}</p>
  <label>Size and finish<select style={inputStyle} value={ventCode} onChange={event=>setVentCode(event.target.value)}>
   <option value="">Select a roof vent</option>
   {roofVentOptions.map(option=><option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
  </select></label>
  <button type="button" disabled={!ventPatch} onClick={()=>{onChange(ventPatch);setVentBay(null);}}>Add vent</button>
  {pickedVentBay&&ventCode&&!ventPatch&&<p role="status">This vent cannot be placed in the selected bay with the current framing.</p>}
  <details><summary>Vent settings and removal</summary>
  <label style={{display:'block',maxWidth:280}}>Facet
   <select value={ventFacet} onChange={e=>setVentFacet(e.target.value)} style={inputStyle}>
    <option value="">Select a facet</option>
    {facets.map(([key,label])=><option key={key} value={key}>{label}</option>)}
   </select>
  </label>
  {ventFacet&&<div style={{marginTop:10}}>
   <RoofVentOptions key={ventFacet} legend={facets.find(([key])=>key===ventFacet)[1]}
    quantities={selection} pricing={{count:Object.values(selection).reduce((sum,n)=>sum+Number(n),0)}} showPrice={false}
    inputStyle={inputStyle} buttonStyle={{padding:'8px 14px',border:'1px solid #0284c7',borderRadius:8,background:'#0284c7',color:'#fff',fontWeight:600}}
    onChange={quantities=>update('edwardianVentQuantities',{...selections,[ventFacet]:quantities})}/>
  </div>}
  </details>
 </fieldset></div></RoofOptionsPanel></div>
 <div className={`ed-contact-row${admin?" ed-contact-admin":""}`}>
 <label>Delivery postcode<input type="text" value={inputs.deliveryPostcode??''} placeholder={admin?undefined:'Required'}
   aria-required={!admin} onChange={event=>update('deliveryPostcode',event.target.value)} style={inputStyle}/></label>
 <label>Customer Reference<input type="text" value={inputs.customerReference??''} placeholder="e.g. SMITH"
   onChange={event=>update('customerReference',event.target.value)} style={inputStyle}/></label>
 {admin&&<label>Customer <CustomerPicker customers={customers} value={inputs.selectedCustomerId}
   onChange={event=>update('selectedCustomerId',event.target.value)} style={{display:'block',width:'100%'}}/></label>}
 </div></div>
 </div>{inputs.sideSoffitMode==='none'&&<p>No soffit requested. The compulsory fascia lip remains; any front strip needed for alignment is included.</p>}<GablePricingPanel family="edwardian" quotationBuilder={buildEdwardianQuotation} recordBuilder={buildEdwardianQuoteRecord} inputs={inputs} materials={materials} customers={customers} onChange={onChange} compact actionsOnly showQuote={showQuote} onQuote={quote} onReset={()=>{setVentFacet('');setVentBay(null);setVentCode('');setGlassBay('');setGlassKey('glazing_fixed_ambi_neutral_12');setQuoteInputsExpanded(false);onReset();}}/>
 <style>{`.gd-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px}.gd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.ed-contact-row,.ed-glazing-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ed-glazing-grid>fieldset{min-width:0;margin:0;border:1px solid #d1d5db;border-radius:8px;padding:12px}.gd-grid label{min-width:0}.gd-grid input,.gd-grid select{display:block}.ed-contact-admin{grid-template-columns:repeat(3,minmax(0,1fr))}.gd-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.gd-actions button{padding:10px 14px;border-radius:10px;border:1px solid #0ea5e9;background:#0284c7;color:#fff;font-weight:600;width:100%;cursor:pointer}.gd-actions button:disabled{opacity:.5;cursor:default}.gd-actions button:nth-child(2){background:#10b981;border-color:#10b981}.gd-actions button:nth-child(3){background:#64748b;border-color:#64748b}@media(max-width:600px){.ed-glazing-grid,.ed-contact-admin{grid-template-columns:1fr}.gd-grid{grid-template-columns:1fr 1fr;gap:8px}}`}</style>
 </div>;
}
