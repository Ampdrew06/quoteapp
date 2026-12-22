// Symmetric estimate with standard corner bearings. On five-facet fronts,
// the four sloping-in-plan facets share a common length.
export function standardVictorianFrontWidth(widthMM,projectionMM,frontMM,facetCount){
  const fail=message=>({valid:false,errors:[message]});
  if(!(Number.isFinite(frontMM)&&frontMM>0&&frontMM<widthMM)){
    return fail('Enter a front facet width between zero and the overall width.');
  }
  const turn=180/(facetCount+1);
  const half=(facetCount-1)/2;
  const headings=Array.from({length:half},(_,index)=>(90-turn*(index+1))*Math.PI/180);
  const facetLength=(widthMM-frontMM)/(2*headings.reduce((sum,heading)=>sum+Math.cos(heading),0));
  const depth=facetLength*headings.reduce((sum,heading)=>sum+Math.sin(heading),0);
  if(!(projectionMM>depth))return fail('The front width leaves no straight side within the projection. Contact the office for assistance.');
  const left=[{xMM:0,yMM:projectionMM-depth}];
  for(const heading of headings){
    const previous=left.at(-1);
    left.push({xMM:previous.xMM+facetLength*Math.cos(heading),yMM:previous.yMM+facetLength*Math.sin(heading)});
  }
  left.at(-1).yMM=projectionMM;
  const corners=[...left,...left.slice().reverse().map(point=>({xMM:widthMM-point.xMM,yMM:point.yMM}))];
  const side=projectionMM-depth;
  return {valid:true,errors:[],mode:'standard-front-width',corners,frontMM,
    lengthsMM:[side,...Array(half).fill(facetLength),frontMM,...Array(half).fill(facetLength),side],
    cornerAnglesDeg:Array(facetCount+1).fill(180-turn),
    requiresManufactureReview:true,assumedStandardCorners:true};
}
