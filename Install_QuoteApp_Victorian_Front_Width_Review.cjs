const fs=require('node:fs');
const path=require('node:path');

const paths=[
  'src/pages/victorian-hipped/VictorianHippedPreview.jsx',
  'src/pages/victorian-hipped/VictorianHippedCustomerPlan.jsx',
  'src/lib/geometry/victorianHippedGeometry.js',
].map(file=>path.join(__dirname,file));
const replace=(source,anchor,value)=>{
  if(source.split(anchor).length!==2)throw new Error('Could not locate the expected front-width or plan section.');
  return source.replace(anchor,value);
};
try{
  const originals=paths.map(file=>fs.readFileSync(file,'utf8'));
  let [preview,plan,geometry]=originals;
  if(!preview.includes('collapseOnReview')){
    preview=replace(preview,'widthMM={front.internalLengthMM}','widthMM={front.internalLengthMM} collapseOnReview');
  }
  if(!geometry.includes('frontWidthSurveyAdjusted')){
    geometry=replace(geometry,' return {...g,requestedPitchDeg:',` const frontFacet=g.facets.find(facet=>facet.id==='F3');
 const frontWidthSurveyAdjusted=inputs.facetGeometry?.mode==='angles'&&
  Math.abs((inputs.frontWidthReviewedMM??0)-(frontFacet?.internalLengthMM??Infinity))<0.01&&
  g.cornerAnglesDeg.some(angle=>Math.abs(angle-135)>0.01);
 return {...g,frontWidthSurveyAdjusted,requestedPitchDeg:`);
  }
  if(!plan.includes('frontWidthSurveyAdjusted')){
    plan=replace(plan,' if(!g?.valid)return null;',` if(!g?.valid)return null;
 const edited=g.frontWidthSurveyAdjusted&&!separateOutlineStrokes;
 const reviewRed='#b91c1c';
 const chamfer=id=>id==='F2'||id==='F4';`);
    plan=replace(plan,'fill="#111827">{f.id} · {pitch.toFixed(1)}°','fill={edited&&chamfer(f.id)?reviewRed:"#111827"}>{f.id} · {pitch.toFixed(1)}°');
    plan=replace(plan,'fontSize="12" fill="#111827" stroke="white"','fontSize="12" fill={edited&&chamfer(f.id)?reviewRed:"#111827"} stroke="white"');
    plan=replace(plan,'fontSize="12" fill="#334155" stroke="white"','fontSize="12" fill={edited&&(chamfer(f.id)||chamfer(g.facets[i+1]?.id))?reviewRed:"#334155"} stroke="white"');
    plan=replace(plan,' </svg>',` {edited&&<text x="410" y="650" textAnchor="middle" fill={reviewRed} fontSize="14" fontWeight="600">Check the red chamfer dimensions and corner angles on site before ordering.</text>}
 </svg>`);
  }
  [preview,plan,geometry].forEach((source,index)=>{
    if(source!==originals[index])fs.writeFileSync(paths[index],source);
  });
  console.log('Victorian Hipped Lean-To front-width review and plan highlighting are installed.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
