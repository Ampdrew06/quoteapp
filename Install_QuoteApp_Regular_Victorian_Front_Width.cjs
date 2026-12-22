const fs=require('node:fs');
const path=require('node:path');
const files=['pages/victorian/VictorianDesign.jsx','pages/victorian/VictorianCustomerPlan.jsx','lib/geometry/victorianGeometry.js']
  .map(file=>path.join(__dirname,'src',file));
const replace=(source,anchor,value)=>{
  if(source.split(anchor).length!==2)throw new Error('Could not locate the expected Victorian form, plan or geometry section.');
  return source.replace(anchor,value);
};
try{
  const originals=files.map(file=>fs.readFileSync(file,'utf8'));
  let [design,plan,geometry]=originals;
  if(!design.includes('VictorianFrontWidthReview')){
    const anchor=' <section className="vd-card"><fieldset';
    design="import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';\n"+replace(design,anchor,` {!five&&g.valid&&<VictorianFrontWidthReview
  key={\`\${g.widthMM}:\${g.projectionMM}:\${g.frontLengthMM}\`}
  widthMM={g.frontLengthMM} collapseOnReview
  reviewed={Math.abs((inputs.frontWidthReviewedMM??0)-g.frontLengthMM)<0.01}
  onAccept={()=>setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}))}
  onApply={frontMM=>{
    if(!(frontMM<g.widthMM))return 'The front facet must be shorter than the overall roof width.';
    if(Math.abs(frontMM-g.frontLengthMM)<0.01){
      setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}));
      return null;
    }
    const corner=90+2*Math.atan(frontMM/g.widthMM)*180/Math.PI;
    const next=updateInputs(inputs,'victorianFacetGeometry',
      {mode:'angles',leftCornerDeg:corner,rightCornerDeg:corner,fromFrontWidth:true});
    const candidate={...next,victorianRearTrussPositionsMM:null,victorianSideJackPositionsMM:null,victorianFacetPositionsMM:null};
    const revised=geometryBuilder({inputs:candidate,materials});
    if(!revised.valid)return revised.errors.join(' ');
    setInputs({...candidate,frontWidthReviewedMM:frontMM,quoteDisplayed:false,summaryPricingState:undefined});
    return null;
  }}/>}
`+anchor);
  }
  if(!geometry.includes('frontWidthSurveyAdjusted:')){
    geometry=replace(geometry,'cornerAnglesDeg:angles.map(Number),',`frontWidthSurveyAdjusted:frontFacetCount===3&&Boolean(inputs.victorianFacetGeometry?.fromFrontWidth)&&
      fitted?.mode==='angles'&&Math.abs(fitted.frontMM-Number(inputs.frontWidthReviewedMM))<0.01,
    cornerAnglesDeg:angles.map(Number),`);
  }
  if(!plan.includes('Check the red facet')){
    plan=replace(plan,' {g.customFacetGeometry&&g.facets.map((f,n)=><text',' {g.customFacetGeometry&&g.facets.map((f,n)=><text fill={g.frontWidthSurveyAdjusted&&n!==2?"#b91c1c":undefined}');
    plan=replace(plan,' {g.customFacetGeometry&&g.internalOutline.slice(1,-1).map((p,n)=><text',' {g.customFacetGeometry&&g.internalOutline.slice(1,-1).map((p,n)=><text fill={g.frontWidthSurveyAdjusted?"#b91c1c":undefined}');
    plan=replace(plan,' </svg>{showSurvey',` {g.frontWidthSurveyAdjusted&&<text x="410" y="650" textAnchor="middle" fontSize="14" fontWeight="600" fill="#b91c1c">Check the red facet dimensions and corner angles on site before ordering.</text>}
 </svg>{showSurvey`);
  }
  [design,plan,geometry].forEach((source,index)=>{
    if(source!==originals[index])fs.writeFileSync(files[index],source);
  });
  console.log('Regular three-facet Victorian front-width review is installed.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
