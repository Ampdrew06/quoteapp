import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';
import {FacetedVentPicker} from '../../components/FacetedGlazingControls';
import {moveFacetedGlass,moveFacetedVent,placeFacetedGlass,placeFacetedVent} from '../../lib/geometry/facetedGlazingPlacement';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import RoofVentOptions from '../../components/RoofVentOptions';
import MetrotileCarriageField from '../../components/MetrotileCarriageField';
import CustomerPicker from '../../components/CustomerPicker';
import FrameThicknessEditor from '../../components/FrameThicknessEditor';
import VictorianFacetGeometryEditor from '../../components/VictorianFacetGeometryEditor';
import VictorianRafterPositionEditor from '../../components/VictorianRafterPositionEditor';
import {buildVictorianFiveGeometry} from '../../lib/geometry/victorianFiveGeometry';
import {VICTORIAN_FIVE_DESIGN_KEY,normalizeVictorianFiveDesignInputs,updateVictorianFiveDesignInputs} from '../../lib/geometry/victorianFiveDesignInputs';
import {buildVictorianFiveQuotation,buildVictorianFiveQuoteRecord} from '../../lib/Calculations/victorianFiveQuotation';
import {getNextQuoteNumber,saveQuote,updateQuote} from '../../lib/quotes';
import {readActiveDesignRecord,activateDesignRecord,restoreActiveDesignRecord,clearActiveDesignRecord,designRecordPatch} from '../../lib/activeDesignRecord';
import {readVictorianBookDraft} from '../../lib/victorianBookDraft';
import React,{useState,useEffect,useRef} from 'react';
import {Navigate,useLocation,useNavigate} from 'react-router-dom';
import {isAdminUser,isTradeUser} from '../../lib/userRole';
import {getMaterials} from '../../lib/materials';
import {getCustomers,getCurrentCustomer} from '../../lib/customers';
import {getLabourPricingConfig,getDeliveryPricingConfig,getMarkupPricingConfig} from '../../lib/pricing';
import {buildVictorianGeometry} from '../../lib/geometry/victorianGeometry';
import {VICTORIAN_DESIGN_KEY as KEY,normalizeVictorianDesignInputs,updateVictorianDesignInputs} from '../../lib/geometry/victorianDesignInputs';
import {buildVictorianQuotation,buildVictorianQuoteRecord} from '../../lib/Calculations/victorianQuotation';
import {tileColoursFor} from '../../lib/tileColours';
import GableQuoteResults from '../gable/GableQuoteResults';
import VictorianCustomerPlan from './VictorianCustomerPlan';
import VictorianNavigation from './VictorianNavigation';
const bindCustomer=inputs=>isAdminUser()?inputs:{...inputs,selectedCustomerId:getCurrentCustomer()?.id||'retail',customerName:getCurrentCustomer()?.name||'Retail'};
const restore=(key=KEY,normalize=normalizeVictorianDesignInputs)=>{try{const saved=JSON.parse(localStorage.getItem(key)||'{}');if(!isAdminUser()&&saved.selectedCustomerId&&saved.selectedCustomerId!==(getCurrentCustomer()?.id||'retail'))clearActiveDesignRecord();return bindCustomer(normalize(saved,getCurrentCustomer()?.id||'retail'));}catch{return bindCustomer(normalize());}};
const fieldStyle={width:'100%',height:34,padding:'5px 8px',fontSize:13,border:'1px solid #d1d5db',borderRadius:8,boxSizing:'border-box'};
export default function VictorianDesign({five=false}={}){return isAdminUser()||isTradeUser()?<VictorianDesignContent five={five} key={five?'five':'three'}/>:<Navigate to="/quote" replace/>;}
export function VictorianDesignContent({five=false}={}){
 const family=five?'victorian-five':'victorian',KEY=five?VICTORIAN_FIVE_DESIGN_KEY:'victorianPlanPreviewInputs',normalize=five?normalizeVictorianFiveDesignInputs:normalizeVictorianDesignInputs,updateInputs=five?updateVictorianFiveDesignInputs:updateVictorianDesignInputs,geometryBuilder=five?buildVictorianFiveGeometry:buildVictorianGeometry,quotationBuilder=five?buildVictorianFiveQuotation:buildVictorianQuotation,recordBuilder=five?buildVictorianFiveQuoteRecord:buildVictorianQuoteRecord;
 const restoreInputs=()=>restore(KEY,normalize);
 const location=useLocation(),navigate=useNavigate(),admin=isAdminUser();
 const [inputs,setInputs]=useState(()=>{if(location.state?.fresh){clearActiveDesignRecord();return bindCustomer(normalize({},getCurrentCustomer()?.id||'retail'));}return restoreInputs();}),[materials,setMaterials]=useState(getMaterials),[customers,setCustomers]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[quoteInputsExpanded,setQuoteInputsExpanded]=useState(false);
 useEffect(()=>{if(location.state?.fresh)navigate(location.pathname,{replace:true,state:{...location.state,fresh:false}});},[location.pathname,location.state,navigate]);
 const latest=useRef(inputs),request=useRef(0),result=useRef(null);latest.current=inputs;
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(inputs));},[inputs]);
 useEffect(()=>{let alive=true;const load=async()=>{const rows=await getCustomers();if(alive)setCustomers(Array.isArray(rows)?rows:[]);};const refresh=()=>setMaterials(getMaterials());load();window.addEventListener('materials_updated',refresh);window.addEventListener('quoteapp_customers_updated',load);return()=>{alive=false;request.current++;window.removeEventListener('materials_updated',refresh);window.removeEventListener('quoteapp_customers_updated',load);};},[]);
 const update=(name,value)=>{if(name==='deliveryPostcode'){request.current++;setBusy(false);setMessage('');}setInputs(old=>updateInputs(old,name,value));};
 const g=geometryBuilder({inputs,materials}),customer=customers.find(c=>c.id===inputs.selectedCustomerId)||(!admin&&getCurrentCustomer()?.id===inputs.selectedCustomerId?getCurrentCustomer():null);
 const [ventFacet,setVentFacet]=useState('');
 const [glassBay,setGlassBay]=useState('');
 const [glassKey,setGlassKey]=useState('glazing_fixed_ambi_neutral_12');
 const glass=g.fixedGlazing;
 const units=Array.isArray(inputs.victorianFixedGlazing)?inputs.victorianFixedGlazing:[];

 const ventQuantities=inputs.victorianVentQuantities??{};
 const facetOptions=new Map((g.facets??[]).map(facet=>[facet.id,facet.label]));
 for(const id of Object.keys(ventQuantities))if(!facetOptions.has(id))facetOptions.set(id,id);
 const activeVentFacet=facetOptions.has(ventFacet)?ventFacet:'';
 const ventSelection=ventQuantities[activeVentFacet]??{};
 const rebuild=next=>geometryBuilder({inputs:next,materials});
 const glazingContext=(next,built)=>({inputs:next,geometry:built,rebuild,prefix:'victorian'});
 const currentGlazing=glazingContext(inputs,g);
 const glassBays=glass?.bays.filter(item=>placeFacetedGlass(currentGlazing,item,glassKey))??[];
 const bay=glassBays.find(item=>String(item.bayNumber)===glassBay);
 const commitGlazing=apply=>setInputs(old=>{
  const built=rebuild(old);
  if(!built.valid)return old;
  const changes=apply(glazingContext(old,built));
  return changes?{...old,...changes}:old;
 });
 const planControls={
  onMoveFixedGlazing:(unit,direction)=>commitGlazing(context=>moveFacetedGlass(context,unit,direction)),
  canMoveFixedGlazing:(unit,direction)=>Boolean(moveFacetedGlass(currentGlazing,unit,direction)),
 };
 const moveVent=(id,centre)=>commitGlazing(context=>moveFacetedVent(context,id,centre));
 const q=quotationBuilder({inputs,materials,customer,labourConfig:getLabourPricingConfig(),deliveryConfig:getDeliveryPricingConfig(),markupConfig:getMarkupPricingConfig()});
 const lookup=async()=>{
  const code=String(inputs.deliveryPostcode||'').trim();if(!code){setMessage('Enter a delivery postcode first.');return;}
  const id=++request.current;setBusy(true);setMessage('Checking delivery distance…');
  try{
   const response=await fetch('/api/delivery-distance',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({destinationPostcode:code})});
   const data=await response.json(),miles=Number(data.distanceMiles);
   if(!response.ok||data.distanceMiles==null||data.distanceMiles===''||!Number.isFinite(miles)||miles<0)throw new Error(data.error||'Delivery distance could not be calculated.');
   if(id!==request.current||String(latest.current.deliveryPostcode||'').trim()!==code)return;
   setInputs(old=>String(old.deliveryPostcode||'').trim()===code?{...old,deliveryDistanceMiles:miles,deliveryDistancePostcode:code}:old);setMessage('Delivery distance updated.');
  }catch(error){if(id===request.current)setMessage(error.message||'Delivery lookup failed.');}
  finally{if(id===request.current)setBusy(false);}
 };
 const quote=()=>{if(!admin&&!String(inputs.deliveryPostcode||'').trim()){setQuoteInputsExpanded(true);setMessage('Enter a delivery postcode before quoting.');return;}setQuoteInputsExpanded(!(g.valid&&q.valid));setInputs(old=>({...old,quoteDisplayed:true}));if(q.valid&&!q.distanceReady&&String(inputs.deliveryPostcode||'').trim())lookup();if(g.valid&&q.valid)setTimeout(()=>document.getElementById('victorian-quote-edit-toggle')?.scrollIntoView({behavior:'smooth',block:'start'}),0);};
 const newQuote=()=>{setGlassBay('');setGlassKey('glazing_fixed_ambi_neutral_12');setQuoteInputsExpanded(false);request.current++;setBusy(false);setMessage('');clearActiveDesignRecord();setInputs(bindCustomer(normalize({},getCurrentCustomer()?.id||'retail')));};
 const reset=()=>{setGlassBay('');setGlassKey('glazing_fixed_ambi_neutral_12');setQuoteInputsExpanded(false);request.current++;setBusy(false);setMessage('');if(restoreActiveDesignRecord(family))setInputs(bindCustomer(normalize(readActiveDesignRecord(family).inputs_json)));else newQuote();};
 const save=async(asNew=false)=>{
  asNew=asNew===true;
  if(!q.ready||busy)return;
  if(!String(inputs.customerReference||'').trim()){setMessage('Enter a customer reference before saving.');return;}
  setBusy(true);setMessage('Saving quotation…');
  try{
   const current=readActiveDesignRecord(family);
   if(!admin&&current&&current.customer_id!==getCurrentCustomer()?.id)throw new Error('Reopen your quote from My Quotes before saving.');
   const updating=current&&!asNew;
   const quoteNumber=updating?current.quote_number:await getNextQuoteNumber();
   const record=recordBuilder({inputs,materials,quotation:q,customer,quoteNumber,bookDetails:readVictorianBookDraft(inputs)});
   const saved=updating?await updateQuote(current.id,designRecordPatch(record)):await saveQuote(record);
   if(!saved?.id)throw new Error('Quote was not saved. Please check the connection and try again.');
   activateDesignRecord({...updating&&current,...record,...saved,inputs_json:record.inputs_json,status:updating?(current.status||saved.status||'quote'):'quote'});
   setInputs(record.inputs_json);setMessage(`Quote ${quoteNumber} ${updating?'updated':'saved'}.`);
  }catch(error){setMessage(error.message||'Quote was not saved.');}
  finally{setBusy(false);}
 };

 const collapsed=inputs.quoteDisplayed&&g.valid&&q.valid&&(admin||!!String(inputs.deliveryPostcode||'').trim())&&!quoteInputsExpanded;
 const field=(label,name,type='number',placeholder)=><label>{label}<input aria-label={label} placeholder={placeholder} type={type} min={type==='number'?0:undefined} step={type==='number'?'0.1':undefined} value={name==='pitchDeg'&&g.valid&&inputs.maxFinishedHeightMM?Number(g.pitchDeg.toFixed(3)):inputs[name]??''} onChange={e=>update(name,e.target.value)} style={fieldStyle}/></label>;
 const select=(label,name,options)=><label>{label}<select aria-label={label} value={inputs[name]} onChange={e=>update(name,e.target.value)} style={fieldStyle}>{options.map(o=><option key={Array.isArray(o)?o[0]:o} value={Array.isArray(o)?o[0]:o}>{Array.isArray(o)?o[1]:o}</option>)}</select></label>;
 const sideRestricted=inputs.sideSoffitMode==='specified';
 const soffitChoice=inputs.sideSoffitMode==='none'?'none':
  sideRestricted||inputs.soffitMode==='specified'||Number(inputs.soffitMM??150)!==150?'custom':'automatic';
 const changeSoffitChoice=choice=>setInputs(old=>({...old,
  sideSoffitMode:choice==='none'?'none':'automatic',
  soffitMode:choice==='custom'?'specified':'standard',
  soffitMM:choice==='none'?0:choice==='custom'&&soffitChoice!=='none'?old.soffitMM??150:150,
 }));
 const ventPanel=<fieldset style={{margin:'14px 0 0',minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,background:'#fff'}}>
  <legend>Roof vents</legend>
  <FacetedVentPicker Plan={VictorianCustomerPlan} context={currentGlazing} inputStyle={fieldStyle}
   onPlace={(bay,code)=>commitGlazing(context=>placeFacetedVent(context,bay,code))}/>
  <details><summary>Vent settings and removal</summary>
  <label style={{display:'block',maxWidth:280}}>Facet
   <select value={activeVentFacet} onChange={e=>setVentFacet(e.target.value)} style={fieldStyle}>
    <option value="">{g.valid?'Select a facet':'Enter the roof dimensions to select a facet'}</option>
    {[...facetOptions].map(([id,label])=><option key={id} value={id}>{label}</option>)}
   </select>
  </label>
  {activeVentFacet&&<div style={{marginTop:10}}>
   <RoofVentOptions key={activeVentFacet} legend={facetOptions.get(activeVentFacet)}
    quantities={ventSelection} pricing={{count:Object.values(ventSelection).reduce((sum,n)=>sum+Number(n),0)}} showPrice={false}
    allowAdd={g.valid&&g.facets.some(f=>f.id===activeVentFacet)}
    inputStyle={fieldStyle} buttonStyle={{padding:'8px 14px',border:'1px solid #0284c7',borderRadius:8,background:'#0284c7',color:'#fff',fontWeight:600}}
    onChange={quantities=>setInputs(old=>{
     const next={...old.victorianVentQuantities};
     if(Object.keys(quantities).length)next[activeVentFacet]=quantities;
     else delete next[activeVentFacet];
     return {...old,victorianVentQuantities:next};
    })}/>
  </div>}
  </details>
  {q.ventPricing?.count>0&&<p>{q.ventPricing.specification} · £{q.ventPricing.net.toFixed(2)} ex VAT</p>}
 </fieldset>;
 return <><VictorianNavigation five={five}/><main className="vd"><h1>Timberlite {five?'5 Facet Victorian':'Victorian'}</h1><p style={{color:'#555',marginTop:0,marginBottom:14}}>Enter your sizes and options below. We’ll show a plan preview and your price. Frame thickness is defaulted to 70mm, please confirm this when ordering.</p>
  <div data-victorian-front-width>
  {g.valid&&Number.isFinite(g.frontLengthMM)?<VictorianFrontWidthReview
  key={`${g.widthMM}:${g.projectionMM}:${g.frontLengthMM}`}
  widthMM={g.frontLengthMM} collapseOnReview standardAngle={five?150:135}
  assumed={g.customFacetGeometry?.assumedStandardCorners}
  reviewed={Math.abs((inputs.frontWidthReviewedMM??0)-g.frontLengthMM)<0.01}
  onAccept={()=>setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}))}
  onApply={frontMM=>{
    if(!(frontMM<g.widthMM))return 'The front facet must be shorter than the overall roof width.';
    if(Math.abs(frontMM-g.frontLengthMM)<0.01){
      setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}));
      return null;
    }
    const next=updateInputs(inputs,'victorianFacetGeometry',{mode:'standard-front-width',frontMM});
    const candidate={...next,victorianRearTrussPositionsMM:null,victorianSideJackPositionsMM:null,victorianFacetPositionsMM:null};
    const revised=geometryBuilder({inputs:candidate,materials});
    if(!revised.valid)return revised.errors.join(' ');
    setInputs({...candidate,frontWidthReviewedMM:frontMM,quoteDisplayed:false,summaryPricingState:undefined});
    return null;
  }}/>:<p role="status">Front facet width · {Number(inputs.widthMM)>0&&Number(inputs.projMM)>0
    ?g.errors?.join(' ')||'Check the roof dimensions to calculate the front facet width.'
    :'Enter the internal width and projection to calculate the front facet width.'}</p>}
 </div>
<section className="vd-card"><fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>{inputs.quoteDisplayed&&g.valid&&q.valid&&(admin||!!String(inputs.deliveryPostcode||'').trim())&&<button id="victorian-quote-edit-toggle" type="button" aria-expanded={quoteInputsExpanded} aria-controls="victorian-quote-input-fields" onClick={()=>setQuoteInputsExpanded(open=>!open)} style={{width:'100%',background:'#0f766e',border:'1px solid #0f766e',borderRadius:10,color:'#fff',padding:'10px 14px',fontWeight:600,cursor:'pointer',marginBottom:quoteInputsExpanded?14:0}}>Edit {quoteInputsExpanded?'▴':'▾'}</button>}
 <div id="victorian-quote-input-fields" hidden={collapsed}><div className="vd-grid">
 {field('Width (internal, mm)','widthMM','number','e.g. 3800')}{field('Projection (internal, mm)','projMM','number','e.g. 4200')}
 {select('Tile system','tileProductId',[['britmetShingle','Britmet'],['metrotileShingle','Metrotile'],['liteSlate','LiteSlate'],['tapcoSlate','TapcoSlate']].filter(([id])=>admin||!['metrotileShingle','tapcoSlate'].includes(id)||id===inputs.tileProductId))}
 {select('Tile colour','tileColour',tileColoursFor(inputs.tileProductId,inputs.tileColour))}
 <MetrotileCarriageField admin={admin} inputs={inputs} update={update}/>
 {select('Fascia / Soffit colour','fasciaColour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'])}
 <div>
  <label>Soffit<select style={fieldStyle} value={soffitChoice} onChange={event=>changeSoffitChoice(event.target.value)}>
   <option value="automatic">150 - Automatic</option>
   <option value="none">No Soffit</option>
   <option value="custom">Custom</option>
  </select></label>
  {soffitChoice==='custom'&&<>
   <label>Custom soffit measured at<select style={fieldStyle} value={sideRestricted?'side':'front'}
    onChange={event=>{
     const side=event.target.value==='side';
     setInputs(old=>({...old,sideSoffitMode:side?'specified':'automatic',soffitMode:'specified',
      ...(side?{specifiedSideSoffitMM:old.specifiedSideSoffitMM||old.soffitMM||150}:{})}));
    }}>
    <option value="front">Front</option><option value="side">Side limit</option>
   </select></label>
   {sideRestricted?field('Required side soffit (mm)','specifiedSideSoffitMM','number','e.g. 80'):
    <label>Custom front soffit (mm)<input type="number" min="0" step="0.1" style={fieldStyle} value={inputs.soffitMM}
     onChange={event=>{const soffitMM=event.target.value;setInputs(old=>({...old,soffitMM,soffitMode:'specified'}));}}/></label>}
  </>}
 </div>
 {select('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']])}{select('Gutter colour','gutterColour',['White','Black','Anthracite','Brown'])}
 {field('Pitch (degrees)','pitchDeg')}{field('Max Finished Height (mm)','maxFinishedHeightMM','number','Optional')}
 <div style={{gridColumn:'1 / -1'}}><RoofOptionsPanel title="Glazing Options">
  <div className="vd-glazing">
   <fieldset style={{minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,margin:'14px 0 0'}}>
    <legend>Fixed glazing</legend>
    {!!glassBays.length&&<VictorianCustomerPlan geometry={g} showSurvey={false}
      pickerBays={glassBays} selectedGlassBay={bay?.bayNumber} onSelectGlassBay={number=>setGlassBay(String(number))}/>}
    <label>Bay<select style={fieldStyle} value={bay?glassBay:''} onChange={event=>setGlassBay(event.target.value)}>
     <option value="">{!g.valid?'Enter roof dimensions':glassBays.length?'Select a bay':'No suitable bay'}</option>
     {(g.facets??[]).filter(f=>glassBays.some(c=>c.facetId===f.id)).map(f=><optgroup key={f.id} label={f.label}>
      {glassBays.filter(item=>item.facetId===f.id).map(item=><option key={item.bayNumber} value={item.bayNumber}>B{item.bayNumber}</option>)}
     </optgroup>)}
    </select></label>
    <label>Glass specification<select style={fieldStyle} value={glassKey} onChange={event=>setGlassKey(event.target.value)}>
     {fixedGlassOptions.map(item=><option key={item.key} value={item.key}>600 mm · {item.label}</option>)}
    </select></label>
    <button type="button" disabled={!bay} onClick={()=>{
     commitGlazing(context=>placeFacetedGlass(context,bay,glassKey));
     setGlassBay('');
    }}>Add unit</button>
    {units.map((unit,index)=>{
     const opening=glass?.openings.find(item=>item.facetId===unit.facetId&&Math.abs(item.centreMM-unit.centreMM)<0.01);
     return <p key={index}>{opening?`B${opening.bayNumber} · ${opening.finish}`:`Unit ${index+1}`}{' '}
      <button type="button" onClick={()=>update('victorianFixedGlazing',units.filter((_,i)=>i!==index))}>Remove unit</button></p>;
    })}
    {!!glass?.errors.length&&<p role="alert">{glass.errors.join(' ')}</p>}
   </fieldset>
   {ventPanel}
  </div>
 </RoofOptionsPanel></div>
 <div className="vd-contact">
 {field('Delivery postcode','deliveryPostcode','text')}{field('Customer reference','customerReference','text','e.g. SMITH')}
 </div>
 </div><div style={{marginTop:12}}>

 {admin&&<label>Customer<CustomerPicker customers={customers} value={inputs.selectedCustomerId} onChange={e=>{const selected=customers.find(c=>c.id===e.target.value);setInputs(old=>({...old,selectedCustomerId:e.target.value,customerName:selected?.name||'Retail'}));}}/></label>}
 </div>
 </div><div className="vd-actions"><button type="button" disabled={busy} onClick={quote}>Quote</button><button type="button" disabled={busy||!q.ready} onClick={save}>{readActiveDesignRecord(family)?'Update Quote':'Save Quote'}</button><button type="button" disabled={busy} onClick={reset}>Reset</button></div>{readActiveDesignRecord(family)&&<button type="button" disabled={busy||!q.ready} onClick={()=>save(true)} style={{marginTop:10,padding:'10px 18px',border:'1px solid #0f766e',borderRadius:6,color:'#0f766e',background:'white'}} title="Create a new quote number and keep the original quotation">Save as New Quote</button>}{message&&<p role="status">{message}</p>}<div hidden={collapsed}><details style={{marginTop:12}}><summary>Delivery and quote tools</summary><button type="button" disabled={busy||!String(inputs.deliveryPostcode||'').trim()} onClick={lookup}>Calculate delivery distance</button><button type="button" disabled={busy} onClick={newQuote}>New Quote</button>
 {admin&&String(inputs.deliveryPostcode||'').trim()&&<label>One-way delivery miles (admin override)<input aria-label="One-way delivery miles (admin override)" type="number" min="0" step="0.1" value={q.distanceReady?inputs.deliveryDistanceMiles??'':''} onChange={e=>{request.current++;setBusy(false);setMessage('');setInputs(old=>({...old,deliveryDistanceMiles:e.target.value,deliveryDistancePostcode:old.deliveryPostcode}));}} style={{...fieldStyle,maxWidth:180,display:'block'}}/></label>}
 <p>Reset restores the opened quote; New Quote starts a separate design.{admin&&' Advanced geometry controls are on Technical.'}</p></details></div></fieldset></section>
 <FrameThicknessEditor admin={admin} value={inputs.frameThicknessMM??70} onApply={value=>setInputs(old=>({...old,frameThicknessMM:value}))}/>
 {admin&&<VictorianFacetGeometryEditor five={five} key={JSON.stringify([inputs.widthMM,inputs.projMM,inputs.victorianFacetGeometry])} inputs={inputs} materials={materials} onChange={patch=>setInputs(old=>({...old,...patch}))}/>}
 {admin&&<VictorianRafterPositionEditor five={five} inputs={inputs} materials={materials} admin={admin} onChange={patch=>setInputs(old=>({...old,...patch}))}/>}
 {g.valid&&g.soffitNote&&<p role="status">{g.soffitNote}</p>}
 {!inputs.quoteDisplayed&&g.valid&&(glass?.openings.length>0||g.vents.openings.length>0||g.vents.unplaced.length>0)&&
  <section className="vd-card" style={{marginTop:16}}><h2>Plan preview</h2>
   <VictorianCustomerPlan geometry={g} onMoveVent={moveVent} {...planControls}/>
  </section>}
 {inputs.quoteDisplayed&&<div ref={result}>{g.valid?<GableQuoteResults inputs={inputs} geometry={g} materials={materials} customers={customer?[customer]:[]} quotationBuilder={quotationBuilder} Plan={props=><VictorianCustomerPlan {...props} {...planControls}/>} onMoveVent={moveVent} outletText="one outlet"/>:<p role="alert">{g.errors.join(' ')}</p>}</div>}
 <style>{`.vd-contact,.vd-glazing{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(max-width:600px){.vd-glazing{grid-template-columns:1fr}}.vd{max-width:1100px;margin:0 auto;padding:16px;font:14px Inter,system-ui,Arial;color:#111827}.vd h1{font-size:24px;font-weight:700;margin:12px 0 8px}.vd h2{font-size:18px}.vd-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px}.vd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.vd-grid label{min-width:0}.vd-grid input,.vd-grid select{display:block}.vd-specific{grid-column:1/-1;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin:16px 0 0}.vd-specific h2{font-size:18px;font-weight:600;margin:0 0 8px}.vd-specific p{margin-bottom:0}.vd-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.vd-actions button{padding:10px 14px;border-radius:10px;border:1px solid #0ea5e9;background:#0284c7;color:white;font-weight:600;width:100%;cursor:pointer}.vd-actions button:nth-child(2){background:#10b981;border-color:#10b981}.vd-actions button:nth-child(3){background:#64748b;border-color:#64748b}.vd-actions button:disabled{opacity:.5;cursor:default}.vd svg{display:block;width:100%;max-height:800px}.vd details button{margin:8px 8px 8px 0;padding:7px 10px}@media(max-width:600px){.vd-grid{grid-template-columns:1fr 1fr;gap:8px}}`}</style>
 </main></>;
}
