const fs=require('node:fs');
const path=require('node:path');

const files=[
  'src/pages/victorian/VictorianDesign.jsx',
  'src/pages/victorian/VictorianCustomerPlan.jsx',
  'src/lib/geometry/victorianGeometry.js',
  'src/pages/victorian-hipped/VictorianHippedPreview.jsx',
].map(file=>path.join(__dirname,file));
const replace=(source,anchor,value)=>{
  if(source.split(anchor).length!==2)throw new Error(`Could not locate the expected section near ${anchor.slice(0,65)}. Source files were left unchanged.`);
  return source.replace(anchor,value);
};
const panel=` {g.valid&&<VictorianFrontWidthReview
  key={\`\${g.widthMM}:\${g.projectionMM}:\${g.frontLengthMM}\`}
  widthMM={g.frontLengthMM} collapseOnReview standardAngle={five?150:135}
  assumed={g.customFacetGeometry?.assumedStandardCorners}
  reviewed={Math.abs((inputs.frontWidthReviewedMM??0)-g.frontLengthMM)<0.01}
  onAccept={()=>setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}))}
  onApply={frontMM=>{
    if(!(frontMM<g.widthMM))return 'The front facet must be shorter than the overall roof width.';
    if(Math.abs(frontMM-g.frontLengthMM)<0.01){
      setInputs(old=>({...old,frontWidthReviewedMM:g.frontLengthMM}));
      return null;
    }
    const next=updateInputs(inputs,'victorianFacetGeometry',{mode:'standard-front-width',frontMM});
    const candidate={...next,victorianRearTrussPositionsMM:null,victorianSideJackPositionsMM:null,victorianFacetPositionsMM:null};
    const revised=geometryBuilder({inputs:candidate,materials});
    if(!revised.valid)return revised.errors.join(' ');
    setInputs({...candidate,frontWidthReviewedMM:frontMM,quoteDisplayed:false,summaryPricingState:undefined});
    return null;
  }}/>}
`;
try{
  const originals=files.map(file=>fs.readFileSync(file,'utf8'));
  let [design,plan,geometry,leanTo]=originals;
  if(!design.includes('assumedStandardCorners')){
    const oldStart=design.indexOf(' {!five&&g.valid&&<VictorianFrontWidthReview');
    const anchor=' <section className="vd-card"><fieldset';
    if(oldStart>=0){
      const end=design.indexOf(anchor,oldStart);
      if(end<0)throw new Error('Could not locate the end of the earlier front-width panel.');
      design=design.slice(0,oldStart)+design.slice(end);
    }
    if(!design.includes('import VictorianFrontWidthReview')){
      design="import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';\n"+design;
    }
    design=replace(design,anchor,panel+anchor);
  }
  if(!geometry.includes('import {standardVictorianFrontWidth}')){
    geometry="import {standardVictorianFrontWidth} from './standardVictorianFrontWidth';\n"+
      replace(geometry,'const fitted=custom?',`const fitted=inputs.victorianFacetGeometry?.mode==='standard-front-width'
    ?standardVictorianFrontWidth(w,p,Number(inputs.victorianFacetGeometry.frontMM),frontFacetCount)
    :custom?`);
  }
  if(!plan.includes('assumedStandardCorners')){
    const anchor=' </svg>{showSurvey&&<VictorianSurveyFit geometry={g}/>}';
    plan=replace(plan,anchor,` </svg>
 {g.customFacetGeometry?.assumedStandardCorners&&<p role="status">Check the calculated facet dimensions against your survey or contact the office for assistance.</p>}
 {showSurvey&&!g.customFacetGeometry?.assumedStandardCorners&&<VictorianSurveyFit geometry={g}/>}
 `);
  }
  if(!leanTo.includes('facetGeometry?.fromStandardFrontWidth')){
    leanTo=replace(leanTo,'widthMM={front.internalLengthMM}', 'widthMM={front.internalLengthMM} assumed={inputs.facetGeometry?.fromStandardFrontWidth}');
  }
  [design,plan,geometry,leanTo].forEach((source,index)=>{
    if(source!==originals[index])fs.writeFileSync(files[index],source);
  });
  console.log('Standard-angle front-width edits are installed for the Victorian Design/Options pages.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
