export function buildHippedBackVictorianQuoteRecord({
  quoteNumber,inputs,customer,materials,estimate,price,deliveryMiles,usingFallback,deliveryBasis=usingFallback?'customer-allowance':'postcode',labourDays,dayRate,
}){
  const {savedTrial,quoteId,quoteNumber:priorNumber,...draft}=inputs;
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const rounded=Object.fromEntries(Object.entries(price).map(([key,value])=>
    [key,typeof value==='number'?Number(value.toFixed(2)):value]));
  return {
    quote_number:quoteNumber,
    manual_reference:draft.customerReference??'',
    customer_id:uuid.test(customer?.id??'')?customer.id:null,
    customer_name:customer?.name??'Retail',
    roof_style:'hipped-back-victorian',
    status:'quote',
    inputs_json:{...draft,roofStyle:'hipped-back-victorian',previewReady:true,customerName:customer?.name??'Retail'},
    pricing_json:{...rounded,provisional:true,manufacture_ready:false,labourDays,dayRate,
      deliveryDistanceMiles:deliveryMiles,deliveryBasis,
      materialSections:estimate.sections,
      summary:{internalWidthMM:Number(draft.widthMM),internalProjectionMM:Number(draft.projMM),
        pitchDeg:Number(draft.pitchDeg),net:rounded.net,gross:rounded.gross}},
    materials_snapshot_json:materials,
  };
}
