import {includeVictorianVentPricing,recordVictorianVents} from './victorianVentQuotation';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildVictorianSummaryMaterialsModel} from './victorianSummaryMaterialsModel';
// Retain established rectangular width/projection labour allowance used by Edwardian.
export const buildVictorianQuotation=args=>includeVictorianVentPricing(buildGableQuotation({...args,roofFamily:'victorian',modelBuilder:buildVictorianSummaryMaterialsModel}),args.inputs,args.materials);

export function buildVictorianQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'victorian'});
 record.inputs_json={...record.inputs_json,quoteDisplayed:true,...(args.bookDetails?{victorianBookDetails:args.bookDetails}:{})};
 record.pricing_json.weights_provisional=!args.quotation.model.weightComplete;
 return recordVictorianVents(record,args.inputs,args.quotation.ventPricing);
}
export const isVictorianQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='victorian';
