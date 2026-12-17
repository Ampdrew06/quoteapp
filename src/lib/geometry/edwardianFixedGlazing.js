import { fixedGlassOptions } from '../fixedGlazingOptions';

const glassWidthMM = 600;
const spacingMM = 665;
const distance = (a,b) => Math.hypot(a.xMM-b.xMM,a.yMM-b.yMM);

export function buildEdwardianFixedGlazing(g, selections = []) {
  const {widthMM:width,projectionMM:projection,ridgeEndYMM:ridge,frontRafters,layout,sideLayouts,vents}=g;
  const half=width/2;
  const facets=[
    {id:'left',positions:[...layout.centresMM,...sideLayouts.left.centresMM.slice(1,-1)],
      pitch:g.pitchDeg,breakPoint:ridge,eaves:t=>({xMM:0,yMM:t}),run:t=>half*Math.min(1,(projection-t)/(projection-ridge)),
      end:(t,run)=>({xMM:run,yMM:t})},
    {id:'front',positions:frontRafters.map(r=>r.centreMM),
      pitch:g.frontPitchDeg,breakPoint:half,eaves:t=>({xMM:t,yMM:projection}),
      run:t=>(projection-ridge)*Math.min(t,width-t)/half,end:(t,run)=>({xMM:t,yMM:projection-run})},
    {id:'right',positions:[...layout.centresMM,...sideLayouts.right.centresMM.slice(1,-1)],
      pitch:g.pitchDeg,breakPoint:ridge,eaves:t=>({xMM:width,yMM:t}),run:t=>half*Math.min(1,(projection-t)/(projection-ridge)),
      end:(t,run)=>({xMM:width-run,yMM:t})},
  ];
  const bays=[],candidates=[],openings=[],errors=[];
  let bayNumber=0;
  for(const facet of facets){
    const positions=[...facet.positions].sort((a,b)=>a-b);
    for(let i=1;i<positions.length;i++){
      const left=positions[i-1],right=positions[i];
      bayNumber++;
      const centreMM=(left+right)/2;
      bays.push({facetId:facet.id,bayNumber,centreMM,
        point:facet.end(centreMM,facet.run(centreMM)*0.22)});
      if(Math.abs(right-left-spacingMM)>0.5)continue;
      if(vents.openings.some(vent=>vent.side===facet.id&&vent.left<right-0.01&&vent.right>left+0.01))continue;
      const a=centreMM-glassWidthMM/2,b=centreMM+glassWidthMM/2;
      const stations=facet.breakPoint>a&&facet.breakPoint<b?[a,facet.breakPoint,b]:[a,b];
      const slope=1/Math.cos(facet.pitch*Math.PI/180);
      const heads=stations.map(t=>facet.end(t,facet.run(t)));
      const headRun=heads.slice(1).reduce((sum,p,n)=>sum+Math.hypot(distance(p,heads[n]),(facet.run(stations[n+1])-facet.run(stations[n]))*Math.tan(facet.pitch*Math.PI/180)),0);
      const areaMM2=stations.slice(1).reduce((sum,t,n)=>sum+(t-stations[n])*(facet.run(t)+facet.run(stations[n]))/2,0);
      candidates.push({facetId:facet.id,centreMM,bayNumber,widthMM:glassWidthMM,
        corners:[facet.eaves(a),facet.eaves(b),...heads.reverse()],
        point:facet.end(centreMM,facet.run(centreMM)*0.22),
        areaM2:areaMM2*slope/1e6,leftCapMM:facet.run(a)*slope,rightCapMM:facet.run(b)*slope,
        supportRun:(facet.run(left)+facet.run(right))*slope+headRun,
        perimeterMM:(facet.run(a)+facet.run(b))*slope+headRun+glassWidthMM,cappingColour:'Grey'});
    }
  }
  for(const selection of selections){
    const index=candidates.findIndex(bay=>bay.facetId===selection?.facetId&&Math.abs(bay.centreMM-selection.centreMM)<0.01);
    const specification=fixedGlassOptions.find(item=>item.key===selection?.glassKey);
    if(index<0||!specification){
      errors.push('A fixed unit no longer fits its Edwardian bay. Remove it or restore the framing.');
      continue;
    }
    const [bay]=candidates.splice(index,1);
    openings.push({...bay,specification,finish:specification.label});
  }
  return {bays,candidates,openings,errors};
}
