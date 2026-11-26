import {roofVentOptions} from '../glazingOptions';
import {addRoofVentPricing,calculateRoofVentPricing} from './roofVentPricing';

export function includeVictorianVentPricing(quotation,inputs,materials,{selections=inputs?.victorianVentQuantities,facets=quotation.model?.audits?.geometry?.facets}={}){
 if(!quotation.valid||!selections)return quotation;
 const quantities={},specifications=[],errors=[];
 for(const [id,selection] of Object.entries(selections)){
  const facet=facets.find(item=>item.id===id);
  const pitch=facet?Math.round(facet.pitchDeg*1e8)/1e8:15;
  const result=calculateRoofVentPricing(selection,materials,pitch,inputs.customerSuppliesVents);
  if(!result.count)continue;
  const label=facet?.label??id;
  specifications.push(`${label} — ${result.specification}`);
  if(!facet)errors.push(`${label} is unavailable. Remove its vents before quoting.`);
  else if(result.error)errors.push(`${label}: ${result.error}`);
  for(const {code} of roofVentOptions){
   const quantity=Number(selection?.[code]);
   if(Number.isSafeInteger(quantity)&&quantity>0)quantities[code]=(quantities[code]??0)+quantity;
  }
 }
 if(!specifications.length)return quotation;
 const vents={...calculateRoofVentPricing(quantities,materials,15,inputs.customerSuppliesVents),specification:specifications.join('; ')};
 if(errors.length||vents.error)return {...quotation,valid:false,ready:false,ventPricing:vents,errors:errors.length?errors:[vents.error]};
 return {...quotation,ventPricing:vents,pricing:addRoofVentPricing(quotation.pricing,vents)};
}

export function recordVictorianVents(record,inputs,vents,selectionKey='victorianVentQuantities'){
 if(vents?.count){
  record.inputs_json.roofWindowVents=vents.count;
  record.inputs_json.ventSpec=vents.specification;
  record.pricing_json.roofVents=vents;
  record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:vents.cost};
 }else if(inputs[selectionKey]){
  delete record.inputs_json.roofWindowVents;
  delete record.inputs_json.ventSpec;
 }
 return record;
}
