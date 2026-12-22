const fs=require('node:fs');
const path=require('node:path');

const file=path.join(__dirname,'src/pages/victorian-hipped/VictorianHippedPreview.jsx');
const anchor='<VictorianHippedDesignForm ';
const addition=`{g.valid&&g.facets.some(facet=>facet.id==='F2'||facet.id==='F4')&&(()=>{
  const front=g.facets.find(facet=>facet.id==='F3');
  if(!front)return null;
  return <VictorianFrontWidthReview key={\`\${g.widthMM}:\${g.projectionMM}:\${front.internalLengthMM}\`}
    widthMM={front.internalLengthMM}
    reviewed={Math.abs((inputs.frontWidthReviewedMM??0)-front.internalLengthMM)<0.01}
    onAccept={()=>setInputs(old=>({...old,frontWidthReviewedMM:front.internalLengthMM}))}
    onApply={frontMM=>{
      const next=victorianLeanToFrontWidthInputs(g,inputs,frontMM);
      if(!next)return 'This width does not leave room for the chamfers at the current overall dimensions.';
      const revised=buildVictorianHippedGeometry({inputs:next,materials});
      if(!revised.valid)return revised.errors.join(' ');
      setInputs(next);
      return null;
    }}/>;
})()}`;
try{
  const source=fs.readFileSync(file,'utf8');
  if(!source.includes('VictorianFrontWidthReview')){
    if(source.split(anchor).length!==2||
        !source.includes("view==='design'&&<>"+anchor)){
      throw new Error('Could not locate the Victorian Hipped Lean-To Design/Options form. No route files were changed.');
    }
    const imports="import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';\n"+
      "import {victorianLeanToFrontWidthInputs} from '../../lib/geometry/victorianFrontWidthInputs';\n";
    fs.writeFileSync(file,imports+source.replace(anchor,addition+anchor));
  }
  console.log('Victorian Hipped Lean-To front facet width review is installed.');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
