import {priceGableFixedGlazing} from './gableFixedGlazingPricing';
import {readFixedGlazingPrice} from './manualFixedGlazing';
import {addRoofVentPricing} from './roofVentPricing';
import {fixedGlazingCustomerNote} from '../geometry/leanToFixedGlazing';
import {includeVictorianVentPricing,recordVictorianVents} from './victorianVentQuotation';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildVictorianSummaryMaterialsModel} from './victorianSummaryMaterialsModel';
export function buildVictorianQuotation(args){
 const quotation=includeVictorianVentPricing(buildGableQuotation({...args,roofFamily:'victorian',modelBuilder:buildVictorianSummaryMaterialsModel}),args.inputs,args.materials);
 if(!quotation.valid)return quotation;
 const fixedPricing=priceGableFixedGlazing(quotation.model.audits.geometry.fixedGlazing,args.materials,args.inputs?.plasticsColour);
 if(fixedPricing&&readFixedGlazingPrice(args.inputs?.manualFixedGlazingNet))return {...quotation,valid:false,ready:false,errors:['Clear the manual fixed glazing charge before quoting fitted units.']};
 if(fixedPricing?.error)return {...quotation,valid:false,ready:false,errors:[fixedPricing.error]};
 return fixedPricing?{...quotation,fixedPricing,pricing:addRoofVentPricing(quotation.pricing,fixedPricing)}:quotation;
}

export function buildVictorianQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'victorian'});
 record.inputs_json={...record.inputs_json,quoteDisplayed:true,...(args.bookDetails?{victorianBookDetails:args.bookDetails}:{})};
 record.pricing_json.weights_provisional=!args.quotation.model.weightComplete;
 recordVictorianVents(record,args.inputs,args.quotation.ventPricing);
 const fixed=args.quotation.fixedPricing;
 if(fixed){
  record.pricing_json.fixedGlazing=fixed;
  record.pricing_json.fixedGlazingNote=args.quotation.model.audits.geometry.fixedGlazing.openings.map(fixedGlazingCustomerNote).join(' ');
  record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:(args.quotation.ventPricing?.cost??0)+fixed.cost};
 }
 return record;
}
export const isVictorianQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='victorian';
