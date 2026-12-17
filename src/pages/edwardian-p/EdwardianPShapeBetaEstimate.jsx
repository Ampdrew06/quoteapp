// Unified roof header integration
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {computePricing,computeDeliveryPricing,getDeliveryPricingConfig,getLabourPricingConfig,getMarkupPricingConfig} from '../../lib/pricing';
import {buildEdwardianPShapeQuoteMaterials} from '../../lib/Calculations/edwardianPShapeQuoteMaterials';
import {estimatePShapeWallplate} from '../../lib/Calculations/edwardianPShapePerimeter';
import {computeRoofLabour} from '../../lib/Calculations/roofLabourPricing';

import {resolveCustomerDeliveryMiles} from '../../lib/customerRecords';
import {lookupDeliveryDistance} from '../../lib/deliveryDistance';
import {designRecordPatch,readActiveDesignRecord,rememberActiveDesignRecord} from '../../lib/activeDesignRecord';
import {getNextQuoteNumber,saveQuote,updateQuote} from '../../lib/quotes';

const pounds=value=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(value);
const suppliedNumber=value=>value!==''&&value!=null&&Number.isFinite(Number(value))&&Number(value)>=0;

export function getBetaEstimate({roof,materials,labourConfig,markup,remainingMaterials,delivery,discount,tailHipDays=0,labourDaysOverride,automaticMaterialsCost=0}){
 const areaM2=roof.facets.reduce((total,facet)=>total+facet.planAreaMM2,0)/1e6;
 const slopeAreaM2=roof.facets.reduce((total,facet)=>total+facet.slopeAreaM2,0);
 const baseLabour=computeRoofLabour({widthMM:areaM2*1000,projectionMM:1000,roofStyle:'edwardian-p',config:labourConfig});
 const hipped=roof.hips.length>2;
 const hipDays=hipped&&suppliedNumber(tailHipDays)?Number(tailHipDays):0;
 const override=Number(labourDaysOverride);
 const days=Number.isFinite(override)&&override>0?override:baseLabour.days+hipDays;
 const labour={...baseLabour,days,labourDays:days,
  baseDays:baseLabour.days,hipDays,hipCost:hipDays*baseLabour.dayRate,
  labourCost:days*baseLabour.dayRate};
 const takeoff=roof.materialsTakeoff;
 const hipLengthMM=roof.valley.hip.valid?roof.valley.hip.externalSlopeLengthMM:null;
 const rate=materials.steico?.price_per_m;
 const waste=materials.steico?.waste_percent??0;
 const hipM=roof.hips.reduce((sum,{start,end})=>sum+Math.hypot(end.xMM-start.xMM,end.yMM-start.yMM,end.zMM-start.zMM),0)/1000;
 const wallplateM=estimatePShapeWallplate(roof,roof.hips.length>2).steico.manufacture;
 const timberM=hipLengthMM===null?null:(takeoff.rafters.centrelineLengthMM+hipLengthMM)/1000+hipM+wallplateM;
 const timberCost=timberM!==null&&suppliedNumber(rate)&&Number(rate)>0&&suppliedNumber(waste)
  ? timberM*(1+Number(waste)/100)*Number(rate):null;
 const dryValleyCost=takeoff.dryValley.costGBP;
 const priceReady=timberCost!==null&&[remainingMaterials,delivery,discount,labour.labourCost,dryValleyCost,markup,automaticMaterialsCost].every(suppliedNumber)&&Number(discount)<100&&(!hipped||suppliedNumber(tailHipDays));
 const calculated=priceReady?computePricing(timberCost+dryValleyCost+automaticMaterialsCost+Number(remainingMaterials),
  {...materials,profit_pct:Number(markup)},
  {labourCost:labour.labourCost,deliveryCost:Number(delivery),discountPct:Number(discount)}):null;
 const net=calculated?Number(calculated.net.toFixed(2)):null;
 const vat=calculated?Number((net*calculated.vatRate).toFixed(2)):null;
 const price=calculated?{...calculated,net,vat,gross:Number((net+vat).toFixed(2))}:null;
 return {areaM2,slopeAreaM2,labour,timberM,hipM,wallplateM,timberCost,dryValleyCost,price};
}

const estimateDraftKey='edwardianPShapeItemisedEstimateDraft';
export function readEstimateDraft(signature,fallback){
 try{
  const draft=JSON.parse(sessionStorage.getItem(estimateDraftKey));
  if(draft?.signature===signature) return draft.fields;
  const previous=JSON.parse(draft?.signature??'null');
  if(Array.isArray(previous)&&previous.length===3&&JSON.stringify(previous.slice(0,2))===signature)return draft.fields;
 }catch{
  // Browser storage can be unavailable.
 }
 return fallback??{};
}

export function writeEstimateDraft(signature,fields){
 try{sessionStorage.setItem(estimateDraftKey,JSON.stringify({signature,fields}));}catch{}
}

const postcodeKey=value=>String(value??'').trim().toUpperCase().replace(/\s+/g,'');

export function resolvePShapeDelivery(fields,config,postcode,customer){
 const key=postcodeKey(postcode);
 // This screen is admin-only. Match the regular D/O fallback for a blank postcode.
 if(!key){
  const oneWay=resolveCustomerDeliveryMiles(0,customer);
  const returnMiles=Number(customer?.defaultDeliveryReturnMiles);
  return computeDeliveryPricing(oneWay||(Number.isFinite(returnMiles)&&returnMiles>0?returnMiles/2:0),config);
 }
 if(key&&key===postcodeKey(fields.deliveryDistancePostcode)&&suppliedNumber(fields.deliveryMiles)){
  return computeDeliveryPricing(Number(fields.deliveryMiles),config);
 }
 return {deliveryCost:null};
}

const savedBetaKey='edwardianPShapeSavedBetaQuotes';
function readSavedBeta(){
 try{
  const records=JSON.parse(localStorage.getItem(savedBetaKey));
  return Array.isArray(records)?records:[];
 }catch{return [];}
}

export default function EdwardianPShapeBetaEstimate({roof,materials,draftSignature,designInputs,quantityInputs,removedRafterIds,customer,customerReady=true,loadedFields,onLoad,saveRequested=null,onSaveHandled,onSaved}){
 const [fields,setFields]=useState(()=>readEstimateDraft(draftSignature,loadedFields));
 const {remainingMaterials,tailHipDays='0',labourDaysOverride}=fields;
 const postcode=designInputs.deliveryPostcode?.trim()??'';
 const delivery=resolvePShapeDelivery(fields,getDeliveryPricingConfig(),postcode,customer).deliveryCost;
 const discount=Number(customer?.discountPct??customer?.discount_pct??0);
 const [saved]=useState(readSavedBeta);
 const saving=useRef(false);
 const mounted=useRef(false);
 useEffect(()=>{
  mounted.current=true;
  return ()=>{mounted.current=false;};
 },[]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [deliveryError,setDeliveryError]=useState('');
 const [lookupAttempt,setLookupAttempt]=useState(0);
 const needsDelivery=Boolean(postcode)&&delivery==null;
 useEffect(()=>{
  if(!needsDelivery)return;
  let current=true;
  lookupDeliveryDistance(postcode).then(result=>{
   if(current)setFields(previous=>({...previous,deliveryMiles:result.deliveryDistanceMiles,
    deliveryDistancePostcode:result.deliveryDistancePostcode}));
  }).catch(error=>{
   if(current)setDeliveryError(error.message||'Delivery distance could not be calculated.');
  });
  return ()=>{current=false;};
 },[needsDelivery,postcode,lookupAttempt]);
 useEffect(()=>{
  writeEstimateDraft(draftSignature,fields);
 },[draftSignature,fields]);
 const automatic=buildEdwardianPShapeQuoteMaterials({roof,inputs:quantityInputs,materials});
 const estimate=getBetaEstimate({roof,materials,remainingMaterials:suppliedNumber(remainingMaterials)?remainingMaterials:0,delivery,discount,tailHipDays,labourDaysOverride,
  automaticMaterialsCost:automatic.total,
  labourConfig:getLabourPricingConfig(),markup:getMarkupPricingConfig().profitPct});
 const {timberCost,labour}=estimate;
 const price=customerReady&&automatic.manual.length===0?estimate.price:null;
 const save=useCallback(async(asNew=false)=>{
  if(saving.current)return;
  const reference=String(designInputs.customerReference??'').trim();
  if(!price){setMessage('Quote was not saved. Resolve the pricing messages above and try again.');return;}
  saving.current=true;
  setBusy(true);
  try{
   const current=asNew?null:readActiveDesignRecord('edwardian-p');
   const quoteNumber=current?.quote_number??await getNextQuoteNumber();
   if(!quoteNumber)throw new Error('Could not allocate a quote number.');
   const customerId=customer?.id;
   const record={
    quote_number:quoteNumber,manual_reference:reference,customer_id:/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(customerId??'')?customerId:null,
    customer_name:customer?.name||'Retail',roof_style:'edwardian-p',status:'quote',
    inputs_json:{...quantityInputs,roofStyle:'edwardian-p',quoteRef:reference,removedRafterIds,deliveryDistanceMiles:fields.deliveryMiles,deliveryDistancePostcode:fields.deliveryDistancePostcode,estimateFields:fields},
    pricing_json:{...price,labourDays:labour.days,tailHipLabourDays:labour.hipDays,summary:{
     internalWidthMM:roof.widthMM,internalProjectionMM:roof.projectionMM,
     pitchDeg:roof.edwardianPitchDeg,externalFinishedHeightMM:roof.finishedHeightMM,
     net:price.net,gross:price.gross,
    }},
    materials_snapshot_json:materials,
   };
   const savedRecord=current?await updateQuote(current.id,designRecordPatch(record)):await saveQuote(record);
   if(!savedRecord?.id)throw new Error('Could not save the quotation. Check the connection and try again.');
   if(!mounted.current)return;
   const next={...record,...savedRecord};
   rememberActiveDesignRecord(next);
   onSaved?.();
   setMessage(`Quote ${quoteNumber} ${current?'updated':'saved'}.`);
  }catch(error){if(mounted.current)setMessage(error.message||'Could not save the quotation.');}
  finally{saving.current=false;if(mounted.current)setBusy(false);}
 },[price,designInputs.customerReference,customer,quantityInputs,removedRafterIds,fields,labour.days,labour.hipDays,roof,materials,onSaved]);
 useEffect(()=>{
  if(!saveRequested||(!price&&((needsDelivery&&!deliveryError)||!customerReady)))return;
  onSaveHandled();
  void save(saveRequested==='copy');
 },[saveRequested,price,needsDelivery,deliveryError,customerReady,onSaveHandled,save]);

 return <section aria-label="Your price">
  <h2>Your price</h2>
  {price?<div aria-live="polite" style={{display:'grid',gap:6}}>
   <div>Subtotal: <b>{pounds(price.net)}</b></div>
   <div>VAT ({Number((price.vatRate*100).toFixed(2))}%): {pounds(price.vat)}</div>
   <div style={{fontSize:18}}>Total (gross): <b>{pounds(price.gross)}</b></div>
   <p className="p-help">Quotations are valid for 31 days.</p>
  </div>:<>
   {needsDelivery&&!deliveryError&&<p role="status">Checking delivery distance…</p>}
   {needsDelivery&&deliveryError&&<>
    <p role="status">{deliveryError}</p>
    <button type="button" onClick={()=>{setDeliveryError('');setLookupAttempt(attempt=>attempt+1);}}>Retry delivery lookup</button>
   </>}
   {!customerReady&&<p role="status">Customer details are loading or unavailable.</p>}
   {timberCost===null&&<p role="status">Timber cost is unavailable. Check the valley geometry and I-joist rate.</p>}
   {automatic.manual.length>0&&<p role="status">Check these quantities or rates in Summary before quoting: {automatic.manual.join(', ')}.</p>}
   {delivery!=null&&customerReady&&timberCost!==null&&automatic.manual.length===0&&
    <p role="status">Check the pricing settings in Summary.</p>}
  </>}
  {busy&&<p role="status">Saving quotation…</p>}
  {message&&<p role="status">{message}</p>}
  {saved.length>0&&<label>Open saved beta quote
   <select value="" onChange={event=>{
    const item=saved.find(record=>record.id===event.target.value);
    if(item)onLoad(item.costBasis==='itemised'?item:{...item,fields:{...item.fields,remainingMaterials:''}});
   }}>
    <option value="">Select a saved quote</option>
    {saved.map(item=><option key={item.id} value={item.id}>{item.reference} · {pounds(item.price.gross)}</option>)}
   </select>
  </label>}
 </section>;
}
