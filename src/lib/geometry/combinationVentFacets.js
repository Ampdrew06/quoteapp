export const combinationVentLabels={
 left:'Left side','front-left':'Front left chamfer',front:'Front','front-right':'Front right chamfer',right:'Right side',
};

export function combinationVentFacets(geometry){
 const keys=['left',...(geometry.leftSide==='victorian'?['front-left']:[]),'front',
  ...(geometry.rightSide==='victorian'?['front-right']:[]),'right'];
 return geometry.facets.map((facet,index)=>({...facet,key:keys[index],label:combinationVentLabels[keys[index]]}));
}
