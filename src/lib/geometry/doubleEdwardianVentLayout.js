import {resolveVictorianHippedFacetVents} from './victorianHippedVentLayout';

export const doubleEdwardianVentFacets=[
 {id:'left',label:'Left slope'},
 {id:'front',label:'Front slope'},
 {id:'right',label:'Right slope'},
 {id:'rear',label:'Rear / valley slope'},
];

export function resolveDoubleEdwardianFacetVents({geometry:g,group,quantities,ventCentres,positions,middle}){
 const {id,length,point}=group;
 const depth=Math.min(g.widthMM,g.projectionMM)/2;
 const backwards=id==='right'||id==='rear';
 const xy=({x,y})=>({xMM:x,yMM:y});
 const start=xy(point(backwards?length:0)),end=xy(point(backwards?0:length));
 const placed=resolveVictorianHippedFacetVents({
  facet:{id,start,end,internalLengthMM:length,pitchDeg:g.pitchDeg},quantities,
  centres:ventCentres,positions:positions.map(p=>backwards?length-p:p),
  protectedCentres:middle.map(p=>backwards?length-p:p),spacing:665,
  lowerRunMM:id==='rear'?g.plateThicknessMM:0,
  hitBoundary:(_,p)=>{
   const along=id==='left'||id==='right'?p.yMM:p.xMM;
   return {run:Math.min(along,length-along,depth)};
  },
  // A new vent support must remain a jack. Through-trusses run in pairs.
  clearOpening:({left,right})=>right<depth||left>length-depth,
 });
 const openings=placed.openings.map(vent=>({
  ...vent,facetId:id,label:doubleEdwardianVentFacets.find(f=>f.id===id).label,
  supportCentresMM:[vent.left,vent.right].map(p=>backwards?length-p:p),
 }));
 return {...placed,positions:placed.positions.map(p=>backwards?length-p:p).sort((a,b)=>a-b),openings};
}
