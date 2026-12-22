import {buildGableGeometry} from '../../lib/geometry/gableGeometry';
import { GableCustomerPlan } from './GableQuoteResults';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import RoofVentOptions from '../../components/RoofVentOptions';
import {roofVentOptions} from '../../lib/glazingOptions';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import MetrotileCarriageField from '../../components/MetrotileCarriageField';
import CustomerPicker from '../../components/CustomerPicker';
import {resolveGableSoffitInputs} from '../../lib/geometry/gableSoffitInputs';
import {tileColoursFor} from '../../lib/tileColours';
import React,{useState} from 'react';
import GablePricingPanel from './GablePricingPanel';
const inputStyle={width:'100%',height:34,padding:'5px 8px',fontSize:13,border:'1px solid #d1d5db',borderRadius:8,boxSizing:'border-box'};
export default function GableDesignForm({inputs,update,materials,customers,admin,onChange,onQuote,onReset,showQuote,geometry,validDesign=true}){
 const shown=resolveGableSoffitInputs(inputs),controlled=['specified','none'].includes(inputs.sideSoffitMode);
 const [quoteInputsExpanded,setQuoteInputsExpanded]=useState(false);
 const [glassBay,setGlassBay]=useState('');
 const [glassKey,setGlassKey]=useState('glazing_fixed_ambi_neutral_12');
 const glass=geometry?.fixedGlazing;
 const units=inputs.gableFixedGlazing??[];
 const bay=glass?.candidates.find(item=>String(item.bayNumber)===glassBay);
 const [ventSlope,setVentSlope]=useState('');
 const [ventBay,setVentBay]=useState(null);
 const [ventCode,setVentCode]=useState('');
 const vents = inputs.gableVentQuantities ?? {};
 const selection = vents[ventSlope] ?? {};
 const slopes = [['left','Left slope'],['right','Right slope']];
 const ventSummary = slopes.flatMap(([side,label]) => {
  const rows = roofVentOptions.filter(option => vents[side]?.[option.code] > 0)
   .map(option => `${vents[side][option.code]} × ${roofVentLabel(option)}`);
  return rows.length ? [`${label} — ${rows.join(', ')}`] : [];
 });
 const ventPlacement=bay=>{
  if(!geometry?.valid||!bay||!ventCode)return null;
  const side=bay.facetId;
  const count=Number(vents[side]?.[ventCode]??0);
  const id=`${side}-${ventCode}-${count}`;
  const existing=geometry.roofVentPreview?.openings??[];
  const positions=Object.fromEntries(existing.map(vent=>[vent.id,vent.bay]));
  positions[id]={rear:bay.centreMM,front:bay.centreMM};
  const patch={gableVentQuantities:{...vents,[side]:{...vents[side],[ventCode]:count+1}},
   gableVentBayPositions:positions,gableTrussPositionsMM:null};
  const result=buildGableGeometry({inputs:{...inputs,...patch},materials});
  const atCentre=(opening,centre)=>Math.abs((opening.bay.rear+opening.bay.front)/2-centre)<0.01;
  const openings=result.roofVentPreview?.openings??[];
  if(!result.valid||result.fixedGlazing?.errors.length||result.roofVentPreview?.unplaced.length||
   !openings.some(vent=>vent.id===id&&atCentre(vent,bay.centreMM))||
   !existing.every(vent=>openings.some(opening=>opening.id===vent.id&&atCentre(opening,(vent.bay.rear+vent.bay.front)/2))))return null;
  positions[id]=openings.find(vent=>vent.id===id).bay;
  return patch;
 };
 const ventBays=geometry?.valid?glass?.bays??[]:[];
 const ventPlacements=new Map(ventCode?ventBays.flatMap(bay=>{
  const patch=ventPlacement(bay);
  return patch?[[bay.bayNumber,patch]]:[];
 }):[]);
 const pickedVentBay=ventBays.find(bay=>bay.bayNumber===ventBay);
 const hasPostcode=!!String(inputs.deliveryPostcode||'').trim();
 const collapsed=showQuote&&validDesign&&(hasPostcode||admin)&&!quoteInputsExpanded;
 const quote=()=>{setQuoteInputsExpanded(false);onQuote();if(validDesign)setTimeout(()=>document.getElementById('gable-quote-edit-toggle')?.scrollIntoView({behavior:'smooth',block:'start'}),0);};
 const field=(label,key,placeholder)=><label>{label}<input type="number" min="0" step="0.1" placeholder={placeholder} disabled={controlled&&['leftSoffitMM','rightSoffitMM'].includes(key)} value={shown[key]} onChange={e=>update(key,e.target.value)} style={inputStyle}/></label>;
 const select=(label,key,options)=><label>{label}<select value={inputs[key]} onChange={e=>update(key,e.target.value)} style={inputStyle}>{options.map(o=><option key={Array.isArray(o)?o[0]:o} value={Array.isArray(o)?o[0]:o}>{Array.isArray(o)?o[1]:o}</option>)}</select></label>;
 return <div className="gd-card">{showQuote&&validDesign&&(hasPostcode||admin)&&<button id="gable-quote-edit-toggle" type="button" aria-expanded={quoteInputsExpanded} aria-controls="gable-quote-input-fields" onClick={()=>setQuoteInputsExpanded(open=>!open)} style={{width:'100%',background:'#0f766e',border:'1px solid #0f766e',borderRadius:10,color:'#fff',padding:'10px 14px',fontWeight:600,cursor:'pointer',marginBottom:quoteInputsExpanded?14:0}}>Edit {quoteInputsExpanded?'▴':'▾'}</button>}
 <div id="gable-quote-input-fields" hidden={collapsed}><div className="gd-grid">
 {field('Width (internal, mm)','widthMM','e.g. 3500')}{field('Projection (internal, mm)','projMM','e.g. 2500')}
 {select('Tile system','tileProductId',[['britmetShingle','Britmet'],['metrotileShingle','Metrotile'],['liteSlate','LiteSlate']].filter(([id])=>admin||!['metrotileShingle','tapcoSlate'].includes(id)||id===inputs.tileProductId))}
 {select('Tile colour','tileColour',tileColoursFor(inputs.tileProductId,inputs.tileColour))}
 <MetrotileCarriageField admin={admin} inputs={inputs} update={update}/>
 {select('Fascia / Soffit colour','fasciaColour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'])}
 <div>
  <label>Soffit to Sides (mm)
   <select value={inputs.sideSoffitMode||'automatic'} onChange={event=>update('sideSoffitMode',event.target.value)} style={inputStyle}>
    <option value="automatic">{admin&&inputs.separateSideSoffits?'Separate side sizes':`${inputs.leftSoffitMM??150} - Automatic`}</option>
    <option value="none">No soffit</option>
    <option value="specified">Side Soffit restriction</option>
   </select>
  </label>
  {inputs.sideSoffitMode==='specified'&&field('Required side soffit (mm)','specifiedSideSoffitMM','e.g. 80')}
 </div>
 {select('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']])}{select('Gutter colour','gutterColour',['White','Black','Anthracite','Brown'])}
 {field('Pitch (degrees)','pitchDeg')}{field('Max Finished Height (mm)','maxFinishedHeightMM','Optional')}
 <div className="gd-full-row"><RoofOptionsPanel title="Gable Configuration">
  <div className="gd-grid">
   {field('Front Overhang (mm)','frontOverhangMM')}
   {!controlled&&admin&&inputs.separateSideSoffits&&<>
    {field('Soffit to Left (mm)','leftSoffitMM')}
    {field('Soffit to Right (mm)','rightSoffitMM')}
   </>}
  </div>
  <label style={{display:'flex',gap:8,marginTop:10}}>
   <input type="checkbox" checked={inputs.gableAboveDoorway===true} onChange={event=>update('gableAboveDoorway',event.target.checked)}/>
   Front Gable is above a doorway
  </label>
  <p>The stability bar is included above a doorway or when the internal width exceeds 3,800 mm.</p>
 </RoofOptionsPanel></div>
 <div style={{gridColumn:'1 / -1'}}><RoofOptionsPanel title="Glazing Options">
 <div className="gd-grid">
 <fieldset style={{margin:0,minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12}}>
  <legend>Fixed glazing</legend>
  {geometry?.valid&&!!glass?.candidates.length&&<>
 <p>Choose a numbered bay on the plan or from the list.</p>
 <GableCustomerPlan geometry={geometry} selectedGlassBay={bay?.bayNumber} onSelectGlassBay={number=>setGlassBay(String(number))}/>
 </>}
 <label>Bay<select style={inputStyle} value={bay?glassBay:''} onChange={e=>setGlassBay(e.target.value)}>
   <option value="">{geometry?.valid?'Select a bay':'Enter roof dimensions to select a bay'}</option>
   {slopes.map(([side,label])=><optgroup key={side} label={label}>
    {glass?.candidates.filter(item=>item.facetId===side).map(item=><option key={item.bayNumber} value={item.bayNumber}>B{item.bayNumber}</option>)}
   </optgroup>)}
  </select></label>
  <label>Glass specification<select style={inputStyle} value={glassKey} onChange={e=>setGlassKey(e.target.value)}>
   {fixedGlassOptions.map(option=><option key={option.key} value={option.key}>600 mm · {option.label}</option>)}
  </select></label>
  <button type="button" disabled={!bay} onClick={()=>{
   update('gableFixedGlazing',[...units,{facetId:bay.facetId,centreMM:bay.centreMM,glassKey}]);setGlassBay('');
  }}>Add unit</button>
  {units.map((unit,index)=>{
   const fitted=glass?.openings.find(item=>item.facetId===unit.facetId&&item.centreMM===unit.centreMM);
   return <p key={`${unit.facetId}:${unit.centreMM}`}>{fitted?`B${fitted.bayNumber} · ${fitted.finish}`:`Unit ${index+1}`}{' '}
    <button type="button" onClick={()=>update('gableFixedGlazing',units.filter((_,i)=>i!==index))}>Remove unit</button></p>;
  })}
  {glass?.errors.length>0&&<p role="alert">{glass.errors.join(' ')}</p>}
 </fieldset>
 <fieldset style={{margin:0,minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,background:'#fff'}}>
  <legend>Roof vents</legend>
  {geometry?.valid&&<GableCustomerPlan geometry={geometry} pickerId="roof-vents"
   pickerBays={ventCode?ventBays.filter(bay=>ventPlacements.has(bay.bayNumber)):ventBays}
   selectedGlassBay={ventBay} onSelectGlassBay={setVentBay}/>}
  <p role="status">{pickedVentBay?`B${pickedVentBay.bayNumber} · ${pickedVentBay.facetId==='left'?'Left':'Right'} slope`:
   ventCode&&!ventPlacements.size?'No suitable bay for this vent.':'Select a numbered bay on the plan.'}</p>
  <label>Size and finish<select style={inputStyle} value={ventCode} onChange={event=>setVentCode(event.target.value)}>
   <option value="">Select a roof vent</option>
   {roofVentOptions.filter(option=>!option.legacy).map(option=>
    <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
  </select></label>
  <button type="button" disabled={!ventPlacements.has(ventBay)} onClick={()=>{
   const patch=ventPlacement(pickedVentBay);
   if(!patch)return;
   onChange(patch);
   setVentBay(null);
  }}>Add vent</button>
  <details><summary>Vent settings and removal</summary>
  <label style={{display:'block',maxWidth:280}}>Slope
   <select value={ventSlope} onChange={e=>setVentSlope(e.target.value)} style={inputStyle}>
    <option value="">Select a slope</option>
    {slopes.map(([side,label])=><option key={side} value={side}>{label}</option>)}
   </select>
  </label>
  {ventSlope&&<div style={{marginTop:10}}>
   <RoofVentOptions
    key={ventSlope}
    legend={ventSlope==='left'?'Left slope':'Right slope'}
    quantities={selection}
    pricing={{count:Object.values(selection).reduce((sum,count)=>sum+Number(count),0)}}
    showPrice={false}
    inputStyle={inputStyle}
    buttonStyle={{padding:'8px 14px',border:'1px solid #0284c7',borderRadius:8,background:'#0284c7',color:'#fff',fontWeight:600}}
    onChange={quantities=>update('gableVentQuantities',{...vents,[ventSlope]:quantities})}
   />
  </div>}
  </details>
  {ventSummary.length>0&&<p>{ventSummary.join('; ')}</p>}
 </fieldset></div></RoofOptionsPanel></div>
 <div className={`gd-contact-row${admin?' gd-contact-admin':''}`}>
  <label>Delivery postcode<input type="text" value={inputs.deliveryPostcode??''} placeholder={admin?undefined:'Required'}
   aria-required={!admin} onChange={event=>update('deliveryPostcode',event.target.value)} style={inputStyle}/></label>
  <label>Customer Reference<input type="text" value={inputs.customerReference??''} placeholder="e.g. SMITH"
   onChange={event=>update('customerReference',event.target.value)} style={inputStyle}/></label>
  {admin&&<label>Customer <CustomerPicker customers={customers} value={inputs.selectedCustomerId}
   onChange={event=>update('selectedCustomerId',event.target.value)} style={{display:'block',width:'100%'}}/></label>}
 </div>
 </div>
 </div>{inputs.sideSoffitMode==='none'&&<p>No side soffit requested; the compulsory fascia lip remains. Front overhang is independent and can still be changed.</p>}<GablePricingPanel inputs={inputs} materials={materials} customers={customers} onChange={onChange} compact actionsOnly showQuote={showQuote} onQuote={quote} onReset={()=>{setVentSlope('');setVentBay(null);setVentCode('');setQuoteInputsExpanded(false);onReset();}}/>
 <style>{`.gd-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px}.gd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.gd-grid label{min-width:0}.gd-grid input,.gd-grid select{display:block}.gd-full-row{grid-column:1/-1}.gd-contact-row{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:inherit}.gd-contact-admin{grid-template-columns:repeat(3,minmax(0,1fr))}.gd-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.gd-actions button{padding:10px 14px;border-radius:10px;border:1px solid #0ea5e9;background:#0284c7;color:#fff;font-weight:600;width:100%;cursor:pointer}.gd-actions button:disabled{opacity:.5;cursor:default}.gd-actions button:nth-child(2){background:#10b981;border-color:#10b981}.gd-actions button:nth-child(3){background:#64748b;border-color:#64748b}@media(max-width:600px){.gd-grid{grid-template-columns:1fr 1fr;gap:8px}.gd-contact-admin{grid-template-columns:1fr}}`}</style>
 </div>;
}
