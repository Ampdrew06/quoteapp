export const victorianPShapeDraftKey='victorianPShapeDesignDraft';
export const victorianPShapeQuoteKey=victorianPShapeDraftKey+'Quote';

export function victorianQuoteSignature(inputs,units){
 const entries=Object.entries(inputs).filter(([key,value])=>
  !(key==='tailHipPitchOverrideDeg'&&(value==null||value===''))&&
  !(['victorianCornerAngles','victorianFacetGeometry'].includes(key)&&value==null)&&!(key==='rafterPositions'&&!Object.keys(value??{}).length));
 return JSON.stringify([entries.sort(([a],[b])=>a.localeCompare(b)),units]);
}

export function restoreVictorianPShapeDraft(record,storage){
 const {roofStyle,quoteRef,glazingUnits:units=[],...inputs}=record.inputs_json??{};
 storage.setItem(victorianPShapeDraftKey,JSON.stringify(inputs));
 storage.setItem(victorianPShapeDraftKey+'Glazing',JSON.stringify({design:JSON.stringify(inputs),units}));
 storage.setItem(victorianPShapeQuoteKey,JSON.stringify({
  id:record.id,number:record.quote_number,price:record.pricing_json,
  signature:victorianQuoteSignature(inputs,units),
 }));
}

export function buildVictorianPShapeQuoteRecord({quoteNumber,roof,inputs,units,customer,price,materials}){
 const reference=String(inputs.customerReference??'').trim();
 const customerId=customer?.id;
 return {
  quote_number:quoteNumber,manual_reference:reference,
  customer_id:/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(customerId??'')?customerId:null,
  customer_name:customer?.name||'Retail',roof_style:'victorian-p',status:'quote',
  inputs_json:{...inputs,roofStyle:'victorian-p',quoteRef:reference,glazingUnits:units},
  pricing_json:{...price,summary:{
   internalWidthMM:roof.widthMM,internalProjectionMM:roof.projectionMM,
   pitchDeg:roof.mainPitchDeg,externalFinishedHeightMM:roof.finishedHeightMM,net:price.net,gross:price.gross,
  }},
  materials_snapshot_json:materials,
 };
}
