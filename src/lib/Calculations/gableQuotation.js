import {computeFixedGlazingPricing,readFixedGlazingPrice} from './manualFixedGlazing';
import {priceGableFixedGlazing} from './gableFixedGlazingPricing';
import {fixedGlazingCustomerNote} from '../geometry/leanToFixedGlazing';
import {addRoofVentPricing,calculateRoofVentPricing,roofVentLabel} from './roofVentPricing';
import {roofVentOptions} from '../glazingOptions';
import {computeRoofLabour,isSlateCovering,britmetBenchmarkInputs} from './roofLabourPricing';
import {isAdminUser} from '../userRole';
import {buildGableSummaryMaterialsModel} from './gableSummaryMaterialsModel';
import {computeDeliveryPricing} from '../pricing';
import {resolveCustomerDeliveryMiles} from '../customerRecords';
const postcode=value=>String(value||'').toUpperCase().replace(/\s/g,'');
export function buildGableQuotation({inputs={},materials={},customer=null,labourConfig={},deliveryConfig={},markupConfig={},modelBuilder=buildGableSummaryMaterialsModel,roofFamily='gable',requirePostcode=!isAdminUser()}={}) {
 const model=modelBuilder({inputs,materials});
 if(!model.valid)return {valid:false,ready:false,model,errors:model.errors};
 const labour=computeRoofLabour({widthMM:inputs.widthMM,projectionMM:inputs.projMM,roofStyle:roofFamily,config:labourConfig,overrideDays:inputs.labourDaysOverride});
 const benchmark=isSlateCovering(inputs.tileProductId)?modelBuilder({inputs:britmetBenchmarkInputs(inputs),materials}):null;
 if(benchmark&&(!benchmark.valid||!benchmark.pricingReady))return {valid:false,ready:false,model,errors:['Complete Britmet benchmark material prices before quoting slate.',...(benchmark.errors||[])]};
 const selected=inputs.selectedCustomerId||'retail';
 const customerReady=selected==='retail'||customer?.id===selected;
 const hasPostcode=!!postcode(inputs.deliveryPostcode);
 const distanceReady=!hasPostcode?!requirePostcode:(postcode(inputs.deliveryDistancePostcode)===postcode(inputs.deliveryPostcode)&&Number.isFinite(Number(inputs.deliveryDistanceMiles))&&Number(inputs.deliveryDistanceMiles)>=0&&inputs.deliveryDistanceMiles!==''&&inputs.deliveryDistanceMiles!=null);
 const distanceMiles=hasPostcode&&distanceReady?Number(inputs.deliveryDistanceMiles):resolveCustomerDeliveryMiles(null,customer);
 const delivery=computeDeliveryPricing(distanceMiles,deliveryConfig);
 const pricing=computeFixedGlazingPricing(model.materialsCostForPricing,{...materials,profit_pct:markupConfig.profitPct??materials.profit_pct??50},{labourCost:labour.labourCost,deliveryCost:delivery.deliveryCost,...(benchmark?{britmetMaterialsCost:benchmark.materialsCostForPricing}:{}),discountPct:selected==='retail'?0:Number(customer?.discountPct??customer?.discount_pct??0)},inputs.manualFixedGlazingNet);
 let quotation = {valid:true,ready:model.pricingReady&&customerReady&&distanceReady,model,labour,delivery,pricing,customerReady,distanceReady,postcodeReady:hasPostcode||!requirePostcode,errors:[]};
 if(roofFamily!=='gable')return quotation;
 const fixedPricing=priceGableFixedGlazing(model.audits.geometry.fixedGlazing,materials,inputs.plasticsColour);
 if(fixedPricing&&readFixedGlazingPrice(inputs.manualFixedGlazingNet))return {...quotation,valid:false,ready:false,errors:['Clear the manual fixed glazing charge before quoting the fitted units.']};
 if(fixedPricing?.error)return {...quotation,valid:false,ready:false,fixedPricing,errors:[fixedPricing.error]};
 if(fixedPricing)quotation={...quotation,fixedPricing,pricing:addRoofVentPricing(pricing,fixedPricing)};
 if(!inputs.gableVentQuantities)return quotation;
 const {left,right} = inputs.gableVentQuantities;
 const quantities = {};
 const specification = [];
 for (const [label, selection] of [['Left slope',left],['Right slope',right]]) {
  const descriptions = [];
  for (const option of roofVentOptions) {
   const quantity = Number(selection?.[option.code]);
   if (!Number.isSafeInteger(quantity) || quantity <= 0) continue;
   quantities[option.code] = (quantities[option.code] ?? 0) + quantity;
   descriptions.push(`${quantity} × ${roofVentLabel(option)}`);
  }
  if (descriptions.length) specification.push(`${label} — ${descriptions.join(', ')}`);
 }
 const vents = calculateRoofVentPricing(quantities, materials, model.audits.geometry.pitchDeg, inputs.customerSuppliesVents);
 if (!vents.count) return quotation;
 const ventPricing = {...vents,specification:specification.join('; ')};
 if (vents.error) return {...quotation,valid:false,ready:false,ventPricing,errors:[vents.error]};
 return {...quotation,ventPricing,pricing:addRoofVentPricing(quotation.pricing,vents)};
}
export function buildGableQuoteRecord({inputs,materials,quotation:q,customer,quoteNumber,family='gable'}) {
 if(!q?.ready)throw new Error('Complete material prices, customer and delivery distance are required before saving.');
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const rounded=Object.fromEntries(Object.entries(q.pricing).map(([k,v])=>[k,typeof v==='number'?Number(v.toFixed(2)):v]));
 const record = {quote_number:quoteNumber,manual_reference:inputs.customerReference||'',customer_id:uuid.test(customer?.id||'')?customer.id:null,customer_name:customer?.name||'Retail',roof_style:family,status:'quote',
  inputs_json:{...inputs,roofStyle:family,quoteRef:inputs.customerReference||'',[family+'PricingSnapshot']:{labourDays:q.labour.days,discountPct:q.pricing.discountPct,deliveryMiles:q.delivery.oneWayMiles}},
  pricing_json:{...rounded,materialSections:{...q.model.pricingSections,...(rounded.manualFixedGlazingCost?{fixedGlazing:rounded.manualFixedGlazingCost}:{})},labourDays:q.labour.days,deliveryDistanceMiles:q.delivery.oneWayMiles,
   summary:{internalWidthMM:Number(inputs.widthMM),internalProjectionMM:Number(inputs.projMM),pitchDeg:q.model.audits.geometry.pitchDeg,extWidthMM:q.model.audits.geometry.externalWidthMM,extProjectionMM:q.model.audits.geometry.externalProjectionMM,installedWeightKg:q.model.installedWeightKg,net:rounded.net,gross:rounded.gross}},
  materials_snapshot_json:materials};
 if (family === 'gable') {
  const vents = q.ventPricing;
  if (vents?.count) {
   record.inputs_json.roofWindowVents = vents.count;
   record.inputs_json.ventSpec = vents.specification;
   record.pricing_json.roofVents = vents;
   record.pricing_json.materialSections = {...record.pricing_json.materialSections,glazing:vents.cost};
  } else if (inputs.gableVentQuantities) {
   delete record.inputs_json.roofWindowVents;
   delete record.inputs_json.ventSpec;
  }
  if(q.fixedPricing){
   record.pricing_json.fixedGlazing=q.fixedPricing;
   record.pricing_json.fixedGlazingNote=q.model.audits.geometry.fixedGlazing.openings.map(fixedGlazingCustomerNote).join(' ');
   record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:(vents?.cost??0)+q.fixedPricing.cost};
  }
 }
 return record;
}
export const isGableQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='gable';
