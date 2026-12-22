const fs=require('node:fs');
const path=require('node:path');

const files=[
  'src/pages/victorian/VictorianDesign.jsx',
  'src/pages/victorian/VictorianCustomerPlan.jsx',
  'src/lib/geometry/victorianGeometry.js',
].map(file=>path.join(__dirname,file));
const replace=(source,anchor,value)=>{
  if(source.split(anchor).length!==2)throw new Error(`Could not locate the expected section near ${anchor.slice(0,65)}. Source files were left unchanged.`);
  return source.replace(anchor,value);
};
const panel=` <div data-victorian-front-width>
  {g.valid&&Number.isFinite(g.frontLengthMM)?<VictorianFrontWidthReview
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
  }}/>:<p role="status">Front facet width · {Number(inputs.widthMM)>0&&Number(inputs.projMM)>0
    ?g.errors?.join(' ')||'Check the roof dimensions to calculate the front facet width.'
    :'Enter the internal width and projection to calculate the front facet width.'}</p>}
 </div>
`;
try{
  const originals=files.map(file=>fs.readFileSync(file,'utf8'));
  let [design,plan,geometry]=originals;
  if(!design.includes('data-victorian-front-width')){
    const existingPanel=/[ \t]*\{(?:!five&&)?g\.valid&&<VictorianFrontWidthReview[\s\S]*?\}\}\/>\}/g;
    const matches=design.match(existingPanel)??[];
    if(matches.length>1||(!matches.length&&design.includes('<VictorianFrontWidthReview'))){
      throw new Error('Could not identify the previous front-width panel. Source files were left unchanged.');
    }
    design=design.replace(existingPanel,'');
    if(!design.includes('import VictorianFrontWidthReview')){
      design="import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';\n"+design;
    }
    const anchor=design.match(/<section\s+className=["']vd-card["'][^>]*>\s*<fieldset\b/)?.[0];
    if(!anchor)throw new Error('Could not locate the regular Victorian Design/Options fields. Source files were left unchanged.');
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
  [design,plan,geometry].forEach((source,index)=>{
    if(source!==originals[index])fs.writeFileSync(files[index],source);
  });
  console.log('Front-width controls are installed for regular 3- and 5-facet Victorian Design/Options.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
