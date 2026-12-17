import React from 'react';
import {buildEdwardianPShapeGeometry} from '../../lib/geometry/edwardianPShapeGeometry';
import {tilePreviewColour} from '../documents/tilePreviewColours';

import EdwardianPShapeQuotationCAD from './EdwardianPShapeQuotationCAD';

function CustomerIsometric({roof,inputs}){
 const faces=roof.facets.map(facet=>({id:facet.id,points:facet.outline.map(p=>({
  x:.86*p.xMM-.65*p.yMM,y:.28*p.xMM+.4*p.yMM-p.zMM,
 }))}));
 const points=faces.flatMap(face=>face.points);
 const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x));
 const top=Math.min(...points.map(p=>p.y)),bottom=Math.max(...points.map(p=>p.y));
 const scale=Math.min(440/(right-left),225/(bottom-top));
 const fill=tilePreviewColour(inputs,'#676b70');
 return <figure className="rd-isometric"><svg viewBox="0 0 480 260" role="img" aria-label="Illustrative Edwardian P-Shape roof">
  {faces.sort((a,b)=>Math.max(...a.points.map(p=>p.y))-Math.max(...b.points.map(p=>p.y))).map(face=>
   <polygon key={face.id} fill={fill} stroke="#252932" strokeWidth="1"
    points={face.points.map(p=>`${240+(p.x-(left+right)/2)*scale},${130+(p.y-(top+bottom)/2)*scale}`).join(' ')}/>)}
 </svg><figcaption>Illustrative roof view · colours approximate</figcaption></figure>;
}

export function edwardianPShapeDocumentPlan(inputs,materials){
 const geometry=buildEdwardianPShapeGeometry({...inputs,materials});
 return geometry.valid?{
  geometry,drawing:<EdwardianPShapeQuotationCAD roof={geometry} inputs={inputs}/>,preview:<CustomerIsometric roof={geometry} inputs={inputs}/>,
 }:{geometry,drawing:null};
}
