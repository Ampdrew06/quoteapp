export function victorianLeanToFrontWidthInputs(geometry,inputs,frontMM){
  const active=['left','right'].filter(side=>(inputs[side+'EndType']??'victorian')==='victorian');
  const run=(geometry.widthMM-frontMM)/active.length;
  const sideLength=geometry.projectionMM-run;
  if(!active.length||!(frontMM>0&&run>0&&sideLength>0))return null;
  const specification={mode:'angles',fromStandardFrontWidth:true};
  for(const side of active){
    specification[side+'SideMM']=sideLength;
    specification[side+'CornerDeg']=135;
  }
  return {...inputs,facetGeometry:specification,frontWidthReviewedMM:frontMM,quoteDisplayed:false,
    victorianHippedFacetPositionsMM:undefined,victorianHippedVentCentres:undefined,summaryPricingState:undefined};
}
