import VictorianHippedFacetSizes from './VictorianHippedFacetSizes';
import RoofOptionsPanel from "./RoofOptionsPanel";
import {resolveVictorianHippedFinishes} from '../lib/victorianHippedFinishes';
import {fixedGlassOptions} from '../lib/fixedGlazingOptions';
import {canSaveTradeRoof,ownsTradeQuote} from '../lib/myQuotes';
import MetrotileCarriageField from './MetrotileCarriageField';
import CustomerPicker from './CustomerPicker';
import {saveVictorianHippedDesign} from '../lib/victorianHippedQuotePersistence';
import {readActiveDesignRecord,activateDesignRecord,restoreActiveDesignRecord,clearActiveDesignRecord} from '../lib/activeDesignRecord';
import {getLabourPricingConfig,getDeliveryPricingConfig,getMarkupPricingConfig} from '../lib/pricing';
import {lookupDeliveryDistance} from '../lib/deliveryDistance';
import React,{useState,useEffect,useRef} from 'react';
import GableQuoteResults from '../pages/gable/GableQuoteResults';
import {roofVentOptions} from '../lib/glazingOptions';
import {roofVentLabel} from '../lib/Calculations/roofVentPricing';
import RoofVentOptions from './RoofVentOptions';
import {buildVictorianHippedQuotation,victorianVentFacetLabel} from '../lib/Calculations/victorianHippedQuotation';
import {getCustomers} from '../lib/customers';
import {sortCustomerList} from '../lib/customerListOrder';
import {tileColoursFor} from '../lib/tileColours';
import {buildVictorianHippedGeometry,victorianHippedDesignDefaults as victorianHippedDefaults} from '../lib/geometry/victorianHippedGeometry';
export default function VictorianHippedDesignForm({inputs,g,materials,Plan,tools,onChange,onMoveVent,onMoveFixedGlazing,tradeCustomer=null}){
 const [customers,setCustomers]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const finishes=resolveVictorianHippedFinishes(inputs);
 const [ventFacet,setVentFacet]=useState('');
 const [ventBay,setVentBay]=useState(null);
 const [ventCode,setVentCode]=useState('');
 const [glassBay,setGlassBay]=useState('');
 const [glassKey,setGlassKey]=useState('glazing_fixed_ambi_neutral_12');
 const glass=g.rafterLayout?.glass;
 const glassUnits=inputs.victorianHippedFixedGlazing??[];
 const selectedBay=glass?.candidates.find(bay=>String(bay.bayNumber)===glassBay);

 const [expanded,setExpanded]=useState(false);
 const collapsed=!!inputs.quoteDisplayed&&g.valid&&!expanded;
 const saving=useRef(false);
 const request=useRef(0),latest=useRef(inputs);latest.current=inputs;
 const currentRecord=readActiveDesignRecord('victorian-hipped');
 const customer=tradeCustomer??(inputs.selectedCustomerId==='retail'?null:customers.find(c=>String(c.id)===String(inputs.selectedCustomerId))||null);
 const quotation=buildVictorianHippedQuotation({inputs,materials,customer,labourConfig:getLabourPricingConfig(),deliveryConfig:getDeliveryPricingConfig(),markupConfig:getMarkupPricingConfig()});
 const glazingInvalid=glassUnits.length>0&&!quotation.valid;
 const ventQuantities = inputs.victorianHippedVentQuantities ?? {};
 const ventFacetIds = [...new Set([...(g.facets ?? []).map(facet => facet.id), ...Object.keys(ventQuantities)])];
 const activeVentFacet = ventFacetIds.includes(ventFacet) ? ventFacet : '';
 const facetQuantities = ventQuantities[activeVentFacet] ?? {};
 const ventInputStyle = {width:'100%', minHeight:34, padding:'6px 8px', boxSizing:'border-box', border:'1px solid #cbd5e1', borderRadius:8, background:'#fff'};
 const ventButtonStyle = {padding:'8px 14px', border:'1px solid #008dc2', borderRadius:8, background:'#008dc2', color:'#fff', fontWeight:600};
 const ventPlacement=bay=>{
  const facet=g.facets?.find(item=>item.id===bay?.facetId);
  if(!g.valid||!ventCode||!facet)return null;
  const length=facet.internalLengthMM;
  const {start,end,id}=facet;
  const along=((bay.point.xMM-start.xMM)*(end.xMM-start.xMM)+
    (bay.point.yMM-start.yMM)*(end.yMM-start.yMM))/length;
  const centre=id==='F5'?length-along:along;
  const quantities={...ventQuantities[id]};
  const index=Number(quantities[ventCode]??0);
  quantities[ventCode]=index+1;
  const ventId=`${id}-${ventCode}-${index}`;
  const existing=g.rafterLayout.ventOpenings??[];
  const centres=Object.fromEntries(existing.map(vent=>[vent.id,vent.centre]));
  centres[ventId]=centre;
  const positions={...inputs.victorianHippedFacetPositionsMM};
  delete positions[id];
  const patch={victorianHippedVentQuantities:{...ventQuantities,[id]:quantities},
   victorianHippedVentCentres:centres,victorianHippedFacetPositionsMM:positions};
  const candidate=buildVictorianHippedGeometry({inputs:{...inputs,...patch},materials});
  const openings=candidate.rafterLayout?.ventOpenings??[];
  if(!candidate.valid||candidate.rafterLayout?.glass?.errors?.length||
      ![...existing,{id:ventId,centre}].every(vent=>openings.some(item=>
       item.id===vent.id&&Math.abs(item.centre-vent.centre)<0.001)))return null;
  return patch;
 };
 const ventBays=g.valid?glass?.bays??[]:[];
 const ventPlacements=new Map(ventCode?ventBays.flatMap(bay=>{
  const patch=ventPlacement(bay);
  return patch?[[bay.bayNumber,patch]]:[];
 }):[]);
 const pickedVentBay=ventBays.find(bay=>bay.bayNumber===ventBay);
 const save=async(asNew=false)=>{
  if(busy||saving.current||!quotation.ready)return;
  if(tradeCustomer&&!canSaveTradeRoof(readActiveDesignRecord('victorian-hipped'),customer)){setMessage('Open a quote from My Quotes or start a new design before saving.');return;}
  if(!String(inputs.customerReference||'').trim()){setExpanded(true);setMessage('Enter a customer reference before saving.');return;}
  saving.current=true;const id=++request.current;setBusy(true);setMessage('Saving quotation…');
  try{
   const result=await saveVictorianHippedDesign({inputs,materials,quotation,customer,asNew});
   if(id!==request.current)return;
   activateDesignRecord(result.record);onChange(result.record.inputs_json);setExpanded(false);
   setMessage(`Quote ${result.quoteNumber} ${result.updating?'updated':'saved'}.`);
  }catch(error){if(id===request.current)setMessage(error.message||'Quote was not saved.');}
  finally{saving.current=false;if(id===request.current)setBusy(false);}
 };
 const newQuote=()=>{setVentFacet('');setVentBay(null);setVentCode('');setGlassBay('');request.current++;setBusy(false);setMessage('');setExpanded(false);clearActiveDesignRecord();onChange({...victorianHippedDefaults,...(tradeCustomer?{selectedCustomerId:tradeCustomer.id}:{})});};
 const reset=()=>{request.current++;setBusy(false);setMessage('');setExpanded(false);if((!tradeCustomer||ownsTradeQuote(currentRecord,tradeCustomer))&&restoreActiveDesignRecord('victorian-hipped'))onChange({...victorianHippedDefaults,...readActiveDesignRecord('victorian-hipped').inputs_json});else newQuote();};
 const postcode=value=>String(value||'').toUpperCase().replace(/\s/g,'');
 const sideMode=inputs.sideSoffitMode||'automatic',preferredSide=inputs.sideSoffitControlSide||'left',controlSide=inputs[preferredSide+'EndType']==='wall'?(preferredSide==='left'?'right':'left'):preferredSide;
 useEffect(()=>()=>{request.current++;},[]);
 const showQuote=snapshot=>{setExpanded(false);const next={...snapshot,quoteDisplayed:true};localStorage.setItem('victorianHippedPreviewInputs',JSON.stringify(next));onChange(next);};
 const quote=async()=>{
  if(busy||!g.valid||(quotation.ventPricing&&!quotation.valid)||glazingInvalid)return;
  const code=String(inputs.deliveryPostcode||'').trim(),raw=inputs.deliveryDistanceMiles;
  if(!code&&tradeCustomer){setMessage('Enter a delivery postcode before quoting.');return;}
  if(!code||postcode(inputs.deliveryDistancePostcode)===postcode(code)&&raw!=null&&raw!==''&&Number.isFinite(Number(raw))&&Number(raw)>=0){showQuote(inputs);return;}
  const id=++request.current;setBusy(true);setMessage('Calculating delivery distance…');
  try{const result=await lookupDeliveryDistance(code);if(id!==request.current||postcode(latest.current.deliveryPostcode)!==postcode(code))return;showQuote({...latest.current,...result});}
  catch(error){if(id===request.current)setMessage(error.message||'Delivery lookup failed. Please try again.');}
  finally{if(id===request.current)setBusy(false);}
 };
 useEffect(()=>{if(tradeCustomer)return;let alive=true;getCustomers().then(rows=>{if(alive)setCustomers(sortCustomerList(Array.isArray(rows)?rows:[]));}).catch(()=>{});return()=>{alive=false;};},[tradeCustomer?.id]);
 const setEnd=(side,value)=>onChange(old=>{
  const key=side+'EndType';
  const prior=old[key]??'victorian';
  const next={...old,[key]:value,victorianHippedFacetPositionsMM:undefined,summaryPricingState:undefined};
  if(value==='wall'&&prior!=='wall')next[side+'OpenEndType']=prior;
  if(next.leftEndType==='wall'&&next.rightEndType==='wall'&&next.sideSoffitMode==='specified')next.sideSoffitMode='automatic';
  else if(value==='wall'&&(old.sideSoffitControlSide||'left')===side)next.sideSoffitControlSide=side==='left'?'right':'left';
  return next;
 });
 const changeSide=patch=>onChange(old=>({...old,...patch,victorianHippedFacetPositionsMM:undefined,summaryPricingState:undefined}));
 const bothWalls=inputs.leftEndType==='wall'&&inputs.rightEndType==='wall';
 const update=(key,value)=>{if(key==='deliveryPostcode'){request.current++;setBusy(false);setMessage('');}onChange(old=>({...old,[key]:value,...(key==='pitchDeg'?{maxFinishedHeightMM:''}:{}),...(key==='bossInsetMM'?{requestedSidePitchDeg:null}:{}),...(key==='deliveryPostcode'?{deliveryDistanceMiles:'',deliveryDistancePostcode:''}:{})}));};
 const number=(label,key,aria=label)=> <label>{label}<input aria-label={aria} type="number" min="0" step="0.1" placeholder={key==='specifiedSideSoffitMM'?'e.g. 80':key==='maxFinishedHeightMM'?'Optional':key==='widthMM'?'e.g. 4000':key==='projMM'?'e.g. 3000':undefined} disabled={key==='soffitMM'&&sideMode!=='automatic'} value={key==='pitchDeg'&&inputs.maxFinishedHeightMM&&g.valid?Number(g.pitchDeg.toFixed(4)):key==='soffitMM'&&sideMode!=='automatic'&&g.valid?Number(g.soffitMM.toFixed(1)):inputs[key]??''} onChange={e=>update(key,e.target.value)}/></label>;
 const select=(label,key,options,fallback)=> <label>{label}<select aria-label={label} value={inputs[key]??fallback??options[0]} onChange={e=>update(key,e.target.value)}>{options.map(v=><option key={v}>{v}</option>)}</select></label>;

 return <><section className="vh-design-card">
 {inputs.quoteDisplayed&&g.valid&&<button className="vh-edit-bar" type="button" disabled={busy} aria-expanded={!collapsed} aria-controls="vh-design-fields" onClick={()=>setExpanded(open=>!open)}>Edit {collapsed?'▾':'▴'}</button>}
 <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}><div id="vh-design-fields" hidden={collapsed}><div className="vh-design-grid">
 {number('Width (internal, mm)','widthMM','Internal width (mm)')}{number('Projection (internal, mm)','projMM','Internal projection (mm)')}
 <label>Tile system<select aria-label="Tile system" value={finishes.tileProductId} onChange={e=>onChange(old=>({...old,tileProductId:e.target.value,tileColour:tileColoursFor(e.target.value)[0]}))}><option value="britmetShingle">Britmet</option><option value="liteSlate">LiteSlate</option><option value="metrotileShingle">Metrotile</option><option value="tapcoSlate">Tapco</option></select></label>
 <MetrotileCarriageField admin={!tradeCustomer} inputs={inputs} update={(key,value)=>onChange(old=>({...old,[key]:value}))}/>
 {select('Tile colour','tileColour',tileColoursFor(finishes.tileProductId,finishes.tileColour),finishes.tileColour)}{select('Fascia / Soffit colour','fasciaColour',['White','Black','Anthracite','Rosewood','Golden Oak'],finishes.fasciaColour)}
 <div><label>Soffit to Front (mm)<select value={sideMode} onChange={event=>{
  const value=event.target.value;
  onChange(old=>({...old,sideSoffitMode:value,sideSoffitControlSide:controlSide,
    ...(value==='automatic'?{soffitMode:'standard',soffitMM:150}:{})}));
 }}><option value="automatic">{inputs.soffitMM??150} - Automatic</option><option value="none">No soffit</option>
 <option value="specified" disabled={bothWalls}>Side Soffit restriction</option></select></label>
 {sideMode==='specified'&&number('Required side soffit (mm)','specifiedSideSoffitMM')}
 </div>{select('Gutter profile','gutterProfile',['Square','Round','Ogee'])}{select('Gutter colour','gutterColour',['Black','White','Brown','Anthracite'])}{number('Pitch (degrees)','pitchDeg','Front pitch (°)')}{number('Max Finished Height (mm)','maxFinishedHeightMM')}
 </div>
 <RoofOptionsPanel title="Configuration">
  <div className="vh-frame-input"><label>Front frame thickness (mm)
   <input key={inputs.frameThicknessMM??70} type="number" min="0.1" step="any" defaultValue={inputs.frameThicknessMM??70}
    onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}
    onBlur={event=>{
     const thickness=Number(event.currentTarget.value);
     const current=inputs.frameThicknessMM??70;
     if(!(thickness>0)||!Number.isFinite(thickness)){event.currentTarget.value=current;return;}
     if(thickness!==Number(current))update('frameThicknessMM',thickness);
    }}/>
  </label></div>
  {['left','right'].map(side=>{
   const title=side==='left'?'Left':'Right';
   const type=inputs[side+'EndType']??'victorian';
   const requested=inputs[side+'RequestedSidePitchDeg'];
   const pitch=g.facets?.find(facet=>facet.id===(side==='left'?'F1':'F5'))?.pitchDeg;
   const boss=g.bosses?.find(item=>item.id===(side==='left'?'BL':'BR'));
   const inset=boss?(side==='left'?boss.xMM:g.widthMM-boss.xMM):undefined;
   return <fieldset className="vh-glazing-box vh-side-configuration" key={side}><legend>{title} side</legend>
    <label><input type="checkbox" checked={type==='wall'} onChange={event=>setEnd(side,event.target.checked?'wall':inputs[side+'OpenEndType']??'victorian')}/> {title} wall present</label>
    {type==='wall'&&<p>Wall runs the full projection on this side.</p>}
    {type!=='wall'&&<div className="vh-design-grid vh-hip-grid">
     <label>{title} configuration<select value={type} onChange={event=>setEnd(side,event.target.value)}>
      <option value="victorian">Victorian — faceted side (135° template)</option>
      <option value="edwardian">Edwardian — 90° corner</option>
     </select></label>
     <label>{title} side pitch (°)<input type="number" min="0.1" max="59.9" step="0.1"
      placeholder={pitch>0?pitch.toFixed(1):'Automatic'}
      value={requested===undefined?inputs.requestedSidePitchDeg??'':requested??''}
      onChange={event=>changeSide({[side+'BossInsetMM']:null,[side+'RequestedSidePitchDeg']:event.target.value})}/></label>
     <label>{title} boss from {side} frame (mm)<input type="number" min="1" step="any"
      placeholder={inset==null?'Automatic':inset.toFixed(1)}
      value={inputs[side+'BossInsetMM']??''}
      onChange={event=>changeSide({[side+'RequestedSidePitchDeg']:null,[side+'BossInsetMM']:event.target.value||null})}/></label>
    </div>}
   </fieldset>;
  })}
 <VictorianHippedFacetSizes key={JSON.stringify([inputs.widthMM,inputs.projMM,inputs.leftEndType,inputs.rightEndType,inputs.facetGeometry])}
  inputs={inputs} geometry={g} materials={materials} Plan={Plan} onAccept={next=>{onChange(next);setMessage('Surveyed facet sizes accepted.');}}/>
 </RoofOptionsPanel>
 <RoofOptionsPanel title="Glazing Options"><div className="vh-glazing-grid">
 <fieldset className="vh-glazing-box">
 <legend>Fixed glazing</legend>
 {g.valid&&<Plan geometry={g} pickerId="fixed-glazing" selectedGlassBay={selectedBay?.bayNumber}
  onSelectGlassBay={number=>setGlassBay(String(number))}/>}
 {g.valid&&!!glass?.candidates.length&&<p>Choose a numbered bay on the plan or from the list.</p>}
 <div className="vh-glass-fields">
 <label>Bay<select value={selectedBay?glassBay:''} onChange={event=>setGlassBay(event.target.value)}>
   <option value="">{g.valid?'Select a bay':'Enter roof dimensions to select a bay'}</option>
   {g.facets?.filter(facet=>glass?.candidates.some(bay=>bay.facetId===facet.id)).map(facet=>
    <optgroup key={facet.id} label={victorianVentFacetLabel(facet.id)}>
     {glass.candidates.filter(bay=>bay.facetId===facet.id).map(bay=>
      <option key={bay.bayNumber} value={bay.bayNumber}>B{bay.bayNumber}</option>)}
    </optgroup>)}
  </select></label>
  <label>Glass specification<select value={glassKey} onChange={event=>setGlassKey(event.target.value)}>
   {fixedGlassOptions.map(option=><option key={option.key} value={option.key}>600 mm · {option.label}</option>)}
  </select></label>
 </div>
 <button type="button" style={ventButtonStyle} disabled={!selectedBay} onClick={()=>{
  const {facetId,centreMM}=selectedBay;
  update('victorianHippedFixedGlazing',[...glassUnits,{facetId,centreMM,glassKey}]);
  setGlassBay('');
 }}>Add unit</button>
 {glassUnits.map((unit,index)=>{
  const opening=glass?.openings.find(item=>item.facetId===unit.facetId&&item.centreMM===unit.centreMM);
  return <p key={`${unit.facetId}-${unit.centreMM}`}>{opening?`B${opening.bayNumber} · ${opening.finish}`:`Unit ${index+1} · ${victorianVentFacetLabel(unit.facetId)}`}{' '}
   <button type="button" onClick={()=>update('victorianHippedFixedGlazing',glassUnits.filter((_,i)=>i!==index))}>Remove unit</button>
  </p>;
 })}
 {g.valid&&!glass?.candidates.length&&!glassUnits.length&&<p>No suitable fixed glazing bays are available.</p>}
 {glazingInvalid&&<p role="alert">{quotation.errors.join(' ')}</p>}
 {quotation.fixedPricing?.net>0&&<p>Fixed glazing included: £{quotation.fixedPricing.net.toFixed(2)} ex VAT</p>}
 </fieldset><fieldset className="vh-glazing-box">
 <legend>Roof vents</legend>
 {g.valid&&<Plan geometry={g} pickerId="roof-vents"
  pickerBays={ventCode?ventBays.filter(bay=>ventPlacements.has(bay.bayNumber)):ventBays}
  selectedGlassBay={ventBay} onSelectGlassBay={setVentBay}/>}
 <p role="status">{pickedVentBay?`B${pickedVentBay.bayNumber} · ${victorianVentFacetLabel(pickedVentBay.facetId)}`:
  !g.valid?'Enter the roof dimensions to see the bays.':
  ventCode&&!ventPlacements.size?'No suitable bay for this vent.':'Select a numbered bay on the plan.'}</p>
 <label>Size and finish<select style={ventInputStyle} value={ventCode} onChange={event=>setVentCode(event.target.value)}>
  <option value="">Select a roof vent</option>
  {roofVentOptions.filter(option=>!option.legacy).map(option=>
   <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
 </select></label>
 <button type="button" style={ventButtonStyle} disabled={!ventPlacements.has(ventBay)} onClick={()=>{
  const patch=ventPlacement(pickedVentBay);
  if(!patch)return;
  onChange(old=>({...old,...patch}));
  setVentBay(null);
 }}>Add vent</button>
 <details><summary>Vent settings and removal</summary>
 <label style={{display:'block',maxWidth:280}}>Facet
  <select style={ventInputStyle} value={activeVentFacet} onChange={e=>setVentFacet(e.target.value)}>
   <option value="">{g.valid ? 'Select a facet' : 'Enter the roof dimensions to select a facet'}</option>
   {ventFacetIds.map(id=><option key={id} value={id}>{victorianVentFacetLabel(id)}</option>)}
  </select>
 </label>
 {activeVentFacet&&<div style={{marginTop:10}}>
  <RoofVentOptions
   key={activeVentFacet}
   legend={victorianVentFacetLabel(activeVentFacet)}
   quantities={facetQuantities}
   pricing={{count:Object.values(facetQuantities).reduce((sum,count)=>sum+Number(count),0)}}
   showPrice={false}
   allowAdd={g.valid && g.facets.some(facet=>facet.id===activeVentFacet)}
   inputStyle={ventInputStyle}
   buttonStyle={ventButtonStyle}
   onChange={quantities=>onChange(old=>{
    const next = {...old.victorianHippedVentQuantities};
    if (Object.keys(quantities).length) next[activeVentFacet] = quantities;
    else delete next[activeVentFacet];
    return {...old,victorianHippedVentQuantities:next};
   })}
  />
 </div>}
 </details>
 {quotation.ventPricing?.count>0&&<p>{quotation.ventPricing.specification}</p>}
 {quotation.ventPricing?.count>0&&!quotation.valid&&<p role="alert">{quotation.errors.join(' ')}</p>}
 {quotation.valid&&quotation.ventPricing?.count>0&&<p>Roof vents: £{quotation.ventPricing.net.toFixed(2)} ex VAT, including slate flashing, one pole and carriage.</p>}
 </fieldset></div></RoofOptionsPanel>
 <div className={`vh-design-grid vh-contact-grid${tradeCustomer?"":" vh-contact-admin"}`}><label>Delivery postcode<input aria-label="Delivery postcode" placeholder={tradeCustomer?'Required':undefined} aria-required={!!tradeCustomer} value={inputs.deliveryPostcode??''} onChange={e=>update('deliveryPostcode',e.target.value)}/></label><label>Customer Reference<input aria-label="Customer Reference" placeholder="e.g. SMITH" value={inputs.customerReference??''} onChange={e=>update('customerReference',e.target.value)}/></label>
 {!tradeCustomer&&<label className="vh-customer">Customer <CustomerPicker customers={customers} value={inputs.selectedCustomerId??'retail'} onChange={e=>{const c=customers.find(row=>String(row.id)===e.target.value);onChange(old=>({...old,selectedCustomerId:e.target.value,customerName:c?.name||'Retail'}));}} style={{display:'block',width:'100%'}}/></label>}
 </div>
 </div>
 <div className="vh-design-buttons"><button type="button" disabled={busy||!g.valid||(quotation.ventPricing&&!quotation.valid)||glazingInvalid} onClick={quote}>{busy?'Calculating…':'Quote'}</button><button type="button" disabled={busy||!quotation.ready} onClick={()=>save(false)}>{currentRecord?'Update Quote':'Save Quote'}</button><button type="button" disabled={busy} onClick={reset}>Reset</button></div>
 {currentRecord&&<p><button type="button" disabled={busy||!quotation.ready} onClick={()=>save(true)}>Save as New Quote</button>{' '}<button type="button" disabled={busy} onClick={newQuote}>New Quote</button></p>}
 </fieldset>
 {message&&<p role="status">{message}</p>}
 </section>
 <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>{tools}</fieldset>
 {inputs.quoteDisplayed&&g.valid&&<GableQuoteResults inputs={inputs} geometry={g} materials={materials} customers={tradeCustomer?[tradeCustomer]:customers} quotationBuilder={buildVictorianHippedQuotation} Plan={Plan} onMoveVent={onMoveVent} onMoveFixedGlazing={onMoveFixedGlazing} outletText="one outlet"/>}
 <style>{`
 .vh-design-card{border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin:12px 0;background:#fff}
 .vh-design-card fieldset{min-width:0}
 .vh-edit-bar{display:block;width:100%;padding:10px 14px;margin-bottom:12px;border:1px solid #0f766e;border-radius:10px;background:#0f766e;color:white;font-weight:600;cursor:pointer}
 .vh-design-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
 .vh-design-card label{font-size:13px;min-width:0}
 .vh-design-card input,.vh-design-card select{display:block;box-sizing:border-box;width:100%;height:34px;padding:5px 8px;font:inherit;border:1px solid #cbd5e1;border-radius:8px;background:white;margin-top:3px}
 .vh-design-card input[type=checkbox],.vh-design-card input[type=radio]{display:inline-block;width:auto;height:auto;margin:0 4px 0 0}
 .vh-hip-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 .vh-glazing-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .vh-glazing-box{margin:0;border:1px solid #d1d5db;border-radius:8px;padding:10px;background:#fff}
 .vh-glass-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px}
 .vh-contact-grid{grid-template-columns:repeat(2,minmax(0,1fr));margin:14px 0}
 .vh-contact-admin{grid-template-columns:repeat(3,minmax(0,1fr))}
 .vh-frame-input{max-width:280px;margin-bottom:10px}
 .vh-side-configuration{margin-top:8px}
 .vh-side-configuration .vh-hip-grid{margin-top:8px}
 .vh-customer select{width:auto;max-width:100%;margin:0}
 .vh-design-buttons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
 .vh-design-buttons button{padding:9px;border:0;border-radius:8px;color:white;background:#008dc2;font-weight:700}
 .vh-design-buttons button:nth-child(2){background:#10b981}
 .vh-design-buttons button:last-child{background:#64748b}
 .vh-design-card button:disabled{opacity:.55;cursor:not-allowed}
 @media(max-width:700px){.vh-design-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.vh-glazing-grid,.vh-contact-admin,.vh-side-configuration .vh-hip-grid{grid-template-columns:1fr}}
 @media(max-width:380px){.vh-design-grid:not(.vh-contact-grid),.vh-glass-fields{grid-template-columns:1fr}}
 @media print{.vh-design-card{display:none}}
 `}</style></>;
}
