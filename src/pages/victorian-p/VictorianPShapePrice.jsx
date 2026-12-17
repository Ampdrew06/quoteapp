import {SummaryPricingOverview} from '../../components/SummaryTemplate';
import {createPortal} from 'react-dom';
import {designRecordPatch,rememberActiveDesignRecord} from '../../lib/activeDesignRecord';
import {getNextQuoteNumber,saveQuote,updateQuote} from '../../lib/quotes';
import {buildVictorianPShapeQuoteRecord} from './victorianPShapeQuoteRecord';
import React,{useEffect,useRef,useState} from 'react';
import {getDeliveryPricingConfig,getLabourPricingConfig,getMarkupPricingConfig,saveDeliveryPricingConfig,saveLabourPricingConfig,saveMarkupPricingConfig} from '../../lib/pricing';
import {lookupDeliveryDistance} from '../../lib/deliveryDistance';
import {calculateVictorianPShapeSellingPrice} from '../../lib/Calculations/victorianPShapeSellingPrice';
import {resolvePShapeDelivery} from '../edwardian-p/EdwardianPShapeBetaEstimate';

const pounds=value=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(value);

export default function VictorianPShapePrice({roof,review,materials,materialSubtotal,postcode,customer,customerReady,inputs,units,savedQuote,savedPrice,quoteSignature,onSaved,saveButtonSlot,showCostBreakdown=false,onReprice,onOverride}){
 const saving=useRef(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [delivery,setDelivery]=useState({});
 const [lookupAttempt,setLookupAttempt]=useState(0);
 const [deliveryConfig,setDeliveryConfig]=useState(getDeliveryPricingConfig);
 const [labourConfig,setLabourConfig]=useState(getLabourPricingConfig);
 const [markupConfig,setMarkupConfig]=useState(getMarkupPricingConfig);
 const deliveryDetails=resolvePShapeDelivery(delivery,deliveryConfig,postcode,customer);
 const {deliveryCost}=deliveryDetails;
 const needsLookup=!savedPrice&&Boolean(postcode)&&deliveryCost==null;
 useEffect(()=>{
  if(!needsLookup||materialSubtotal==null||!customerReady)return;
  let active=true;
  lookupDeliveryDistance(postcode).then(result=>{
   if(active)setDelivery({deliveryMiles:result.deliveryDistanceMiles,deliveryDistancePostcode:result.deliveryDistancePostcode});
  }).catch(error=>{
   if(active)setDelivery({errorPostcode:postcode,error:error.message||'Delivery distance could not be calculated.'});
  });
  return()=>{active=false;};
 },[postcode,needsLookup,materialSubtotal,customerReady,lookupAttempt]);
 const deliveryError=delivery.errorPostcode===postcode?delivery.error:null;
 const price=savedPrice??(customerReady?calculateVictorianPShapeSellingPrice({
  roof,review,materials,materialSubtotal,deliveryCost,discountPct:Number(customer?.discountPct??customer?.discount_pct??0),
  labourConfig,profitPct:Number(markupConfig.profitPct),overrideDays:inputs?.labourDaysOverride,
 }):null);
 const save=async()=>{
  if(!price||savedPrice||saving.current)return;
  saving.current=true;
  setBusy(true);
  setMessage('');
  try{
   const quoteNumber=savedQuote?.number??await getNextQuoteNumber();
   if(!quoteNumber)throw new Error('Could not allocate a quote number.');
   const record=buildVictorianPShapeQuoteRecord({quoteNumber,roof,inputs,units,customer,price:{...price,deliveryDetails},materials});
   const result=savedQuote?.id?await updateQuote(savedQuote.id,designRecordPatch(record)):await saveQuote(record);
   if(!result?.id)throw new Error('Could not save the quote. Check the connection and try again.');
   rememberActiveDesignRecord({...record,...result});
   onSaved({id:result.id,number:quoteNumber,price:record.pricing_json,signature:quoteSignature});
   setMessage(`Quote ${quoteNumber} ${savedQuote?.id?'updated':'saved'}.`);
  }catch(error){
   setMessage(error.message||'Could not save the quote.');
  }finally{
   saving.current=false;
   setBusy(false);
  }
 };
 if(showCostBreakdown)return <SummaryPricingOverview showWeightDetails={false}
  labourConfig={labourConfig} markupConfig={markupConfig} deliveryConfig={deliveryConfig}
  overrideDays={inputs?.labourDaysOverride??''} onOverride={onOverride}
  onLabourConfig={patch=>{const next={...labourConfig,...patch};saveLabourPricingConfig(next);setLabourConfig(next);onReprice();}}
  onMarkupConfig={patch=>{const next={...markupConfig,...patch};saveMarkupPricingConfig(next);setMarkupConfig(next);onReprice();}}
  onDeliveryConfig={patch=>{const next={...deliveryConfig,...patch};saveDeliveryPricingConfig(next);setDeliveryConfig(next);onReprice();}}
  deliveryFields={<p className="sfo-muted">{savedPrice&&!savedPrice.deliveryDetails?'Run Quote to refresh the delivery breakdown.':
   postcode?`Delivery uses the route to ${postcode}.`:'Delivery uses the customer’s saved distance or the standard zero-mile calculation.'}</p>}
  baseCost={price?.materialSubtotal??materialSubtotal} materialsCost={price?.materialSubtotal??materialSubtotal}
  labour={{roofStyle:'victorian-p',days:price?.labourDays,labourCost:price?.labourCost}}
  delivery={savedPrice?(savedPrice.deliveryDetails??{deliveryCost:savedPrice.delivery}):deliveryDetails}
  pricing={price??{}} sellingPriceReady={Boolean(price)}
  sellingPriceMessage={materialSubtotal==null?'Check the material quantities and rates above.':
   !customerReady?'Select an available customer on Design/Options.':
   deliveryError??(needsLookup?'Calculating delivery distance…':'Check the pricing settings.')}>
  {deliveryError&&<button type="button" onClick={()=>{setDelivery({});setLookupAttempt(attempt=>attempt+1);}}>Retry delivery lookup</button>}
 </SummaryPricingOverview>;
 return <section className="vps-card">
  <h2>{savedPrice?`Saved price · Quote ${savedQuote.number}`:"Your price"}</h2>
  {price?<>
   <p>Subtotal <strong>{pounds(price.net)}</strong><br/>
    VAT ({Number((price.vatRate*100).toFixed(2))}%) <strong>{pounds(price.vat)}</strong><br/>
    Total <strong>{pounds(price.gross)}</strong></p>
  </>:<p role="status">{materialSubtotal==null?'Review pending quantities and rates in Summary.':
   !customerReady?'Select an available customer.':
   deliveryError??(needsLookup?'Calculating delivery distance…':'Check the pricing settings.')}</p>}
  {saveButtonSlot&&createPortal(
   <button type="button" disabled={busy||!price||Boolean(savedPrice)} onClick={save}
    title={savedPrice?'Run Quote to recalculate the saved price.':!price?'Resolve the pricing messages below.':undefined}>
    {busy?'Saving…':savedQuote?.id?'Update Quote':'Save Quote'}
   </button>,saveButtonSlot)}
  {message&&<p role="status">{message}</p>}
  {deliveryError&&<button type="button" onClick={()=>{setDelivery({});setLookupAttempt(attempt=>attempt+1);}}>Retry delivery lookup</button>}
 </section>;
}
