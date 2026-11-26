import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildEdwardianSummaryMaterialsModel} from './edwardianSummaryMaterialsModel';
import {addRoofVentPricing,calculateRoofVentPricing} from './roofVentPricing';
import {roofVentOptions} from '../glazingOptions';

export function buildEdwardianQuotation(args){
 const q=buildGableQuotation({...args,roofFamily:'edwardian',modelBuilder:buildEdwardianSummaryMaterialsModel});
 if(!q.valid||!args.inputs?.edwardianVentQuantities)return q;
 const geometry=q.model.audits.geometry,quantities={},specifications=[],errors=[];
 for(const side of ['left','front','right']){
  const selection=args.inputs.edwardianVentQuantities[side];
  const pitch=side==='front'?geometry.frontPitchDeg:geometry.pitchDeg;
  const result=calculateRoofVentPricing(selection,args.materials,Math.round(pitch*1e8)/1e8,args.inputs.customerSuppliesVents);
  if(!result.count)continue;
  const label=side[0].toUpperCase()+side.slice(1)+' slope';
  specifications.push(`${label} — ${result.specification}`);
  if(result.error)errors.push(`${label}: ${result.error}`);
  for(const {code} of roofVentOptions){
   const quantity=Number(selection?.[code]);
   if(Number.isSafeInteger(quantity)&&quantity>0)quantities[code]=(quantities[code]??0)+quantity;
  }
 }
 if(!specifications.length)return q;
 const vents={...calculateRoofVentPricing(quantities,args.materials,15,args.inputs.customerSuppliesVents),specification:specifications.join('; ')};
 if(errors.length||vents.error)return {...q,valid:false,ready:false,ventPricing:vents,errors:errors.length?errors:[vents.error]};
 return {...q,ventPricing:vents,pricing:addRoofVentPricing(q.pricing,vents)};
}

export function buildEdwardianQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'edwardian'});
 const vents=args.quotation.ventPricing;
 if(vents?.count){
  record.inputs_json.roofWindowVents=vents.count;
  record.inputs_json.ventSpec=vents.specification;
  record.pricing_json.roofVents=vents;
  record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:vents.cost};
 }else if(args.inputs.edwardianVentQuantities){
  delete record.inputs_json.roofWindowVents;
  delete record.inputs_json.ventSpec;
 }
 return record;
}

export const isEdwardianQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='edwardian';
