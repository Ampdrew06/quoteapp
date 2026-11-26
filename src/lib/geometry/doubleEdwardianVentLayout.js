import {resolveVictorianHippedFacetVents} from './victorianHippedVentLayout';

export const doubleEdwardianVentFacets=[
 {id:'left',label:'Left slope'},
 {id:'front',label:'Front slope'},
 {id:'right',label:'Right slope'},
 {id:'rear',label:'Rear / valley slope'},
];

export function resolveDoubleEdwardianFacetVents({geometry:g,group,quantities,ventCentres,positions,middle,pairedFront=false,runAt,low,high,editableBoss=false}){
 const {id,length,point}=group;

 const backwards=id==='right'||id==='rear';
 const xy=({x,y})=>({xMM:x,yMM:y});
 const start=xy(point(backwards?length:0)),end=xy(point(backwards?0:length));
 const placed=resolveVictorianHippedFacetVents({
  facet:{id,start,end,internalLengthMM:length,pitchDeg:g.facetPitches[id]},quantities,
  centres:ventCentres,positions:positions.map(p=>backwards?length-p:p),
  protectedCentres:middle.map(p=>backwards?length-p:p),spacing:665,
  minimumOpeningGapMM:100,
  lowerRunMM:id==='rear'?g.plateThicknessMM:0,
  hitBoundary:(_,p)=>{
   const along=id==='left'||id==='right'?p.yMM:p.xMM;
   return {run:runAt(along)};
  },
  ...(pairedFront?{preferredAlongMM:low,shareProtectedSupports:true,preferProtectedSupports:true}:{}),
  clearOpening:({left,right})=>editableBoss||(pairedFront?left>low&&right<high:right<low||left>high),
 });
 const openings=placed.openings.map(vent=>({
  ...vent,facetId:id,label:doubleEdwardianVentFacets.find(f=>f.id===id).label,
  supportCentresMM:[vent.left,vent.right].map(p=>backwards?length-p:p),
 }));
 return {...placed,positions:placed.positions.map(p=>backwards?length-p:p).sort((a,b)=>a-b),openings};
}
