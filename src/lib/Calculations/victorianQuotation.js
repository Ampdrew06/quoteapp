import {includeVictorianFixedGlazing,recordVictorianFixedGlazing} from './victorianFixedGlazingPricing';
import {includeVictorianVentPricing,recordVictorianVents} from './victorianVentQuotation';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildVictorianSummaryMaterialsModel} from './victorianSummaryMaterialsModel';
export function buildVictorianQuotation(args){
 const quotation=includeVictorianVentPricing(buildGableQuotation({...args,roofFamily:'victorian',modelBuilder:buildVictorianSummaryMaterialsModel}),args.inputs,args.materials);
 return includeVictorianFixedGlazing(quotation,args.inputs,args.materials);
}

export function buildVictorianQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'victorian'});
 record.inputs_json={...record.inputs_json,quoteDisplayed:true,...(args.bookDetails?{victorianBookDetails:args.bookDetails}:{})};
 record.pricing_json.weights_provisional=!args.quotation.model.weightComplete;
 recordVictorianVents(record,args.inputs,args.quotation.ventPricing);
 return recordVictorianFixedGlazing(record,args.quotation);
}
export const isVictorianQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='victorian';
