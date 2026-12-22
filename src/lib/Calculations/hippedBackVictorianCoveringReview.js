import {buildDoubleEdwardianValleyOrder} from './doubleEdwardianValleyOrder';
import {buildHipRidgeLathIntegrationAudit} from './hipRidgeLathIntegrationAudit';

export function hippedBackVictorianRidgeEndRow(tileSystem) {
  return tileSystem === 'britmetShingle'
    ? ['Universal ridge/hip adaptor',2,'each','One at each ridge end']
    : ['Site-fabricated ridge-end cover',2,'locations','Fitter to form both covers on site. Use the normal ridge tile quantity.'];
}

export function buildHippedBackVictorianCoveringReview({tiling,ringBeams,valleyPlate,valleySurface,valleyFinish='epdm'}) {
  if (!tiling.valid) return null;
  const starterM=ringBeams.reduce((total,beam)=>total+beam.layers[2].outerMM,0)/1000;
  const rearStarterM=valleyPlate.plateLengthMM/1000;
  const valley=valleyFinish&&buildDoubleEdwardianValleyOrder({
    valid:true,externalWidthMM:valleyPlate.plateLengthMM,
  },{valleySurface,valleyFinish});
  const {quantities:support}=buildHipRidgeLathIntegrationAudit({
    edgeModel:{valid:true,edges:tiling.edges.map(edge=>({...edge,kind:edge.id==='Ridge'?'ridge':'hip'}))},
    tileSystem:tiling.product.id,
  });
  const ridge=tiling.edges.find(edge=>edge.id==='Ridge');
  const rows=[
    ['Standard tile starter',Math.ceil(starterM/3),'3 m lengths',`${starterM.toFixed(2)} m across five open eaves`],
    ['150 mm rear valley starter',Math.ceil(rearStarterM/3),'3 m lengths',`${rearStarterM.toFixed(2)} m across the valley`],
    ['Rear valley ventilation strip',Math.ceil(rearStarterM/3),'3 m strips','6 mm polycarbonate'],
    ...(tiling.steel?[['90° rear hip end caps',2,'each','H1 and H2'],
    ['135° front hip end caps',4,'each','H3–H6'],
    hippedBackVictorianRidgeEndRow(tiling.product.id),
    ['Ridge ventilation strips',Math.ceil(2*ridge.lengthMM/500),'500 mm strips','Both sides of the ridge'],
    ['25 × 50 hip and ridge support laths',support.additionalLathM,'m','Installed length, two per run'],
    ['Expanding foam tape',support.tapeRollQty,'5.6 m rolls',`${support.tapeLengthM.toFixed(2)} m installed under hip laths`],
    ['Steel tile touch-up kit',1,'kit','One per roof']]:[hippedBackVictorianRidgeEndRow(tiling.product.id)]),
    ...(tiling.product.id==='metrotileShingle'?[['Metrotile supplier carriage',1,'order','One allowance per roof']]:[]),
  ];
  if(valley){
    rows.push(['18 mm valley OSB',valley.sheets,'sheets',`${valley.stripCount} strips on ${valley.runsMM.length} ${valley.runsMM.length===1?"run":"runs"}`]);
    if(!valley.error){
      for(const strip of valley.epdm)rows.push(['Valley EPDM',strip.qty,`1 m × ${strip.length/1000} m strips`,'Includes the existing stock allowance']);
      if(valley.epdm.length)rows.push(['EPDM deck adhesive',1,'2.5 L tub','Standard kit allowance'],['EPDM bond adhesive',1,'can','Standard kit allowance']);
    }
  }
  return {rows,valley,starterM,rearStarterM,tapeM:support.tapeLengthM};
}
