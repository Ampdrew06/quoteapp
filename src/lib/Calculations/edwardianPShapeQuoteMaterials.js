import {buildEdwardianPShapeInstallationMaterials} from './edwardianPShapeInstallationMaterials';
import {buildEdwardianPShapeCoveringMaterials} from './edwardianPShapeCoveringMaterials';
import {buildPShapePerimeter} from './edwardianPShapePerimeter';
import {buildEdwardianPShapeInternal} from './edwardianPShapeInternal';
import {buildEdwardianPShapeTiling} from './edwardianPShapeTiling';

const validCost=cost=>Number.isFinite(cost)&&cost>=0;
export function buildEdwardianPShapeQuoteMaterials({roof,inputs,materials}){
 const perimeter=buildPShapePerimeter({...inputs,roof,materials,colour:inputs.fasciaColour,profile:inputs.gutterProfile});
 const internal=buildEdwardianPShapeInternal({roof,inputs,materials});
 const tiling=buildEdwardianPShapeTiling({roof,inputs});
 const covering=buildEdwardianPShapeCoveringMaterials({roof,inputs,materials,tiling});
 const installationLines=buildEdwardianPShapeInstallationMaterials({roof,inputs,materials,perimeter,internal,tiling,covering});
 const fieldLines=covering.valid?[covering.fieldTiles,covering.fieldLaths]:[];
 const groups=[
  {label:'Edge finishes, hardware and installation',valid:true,rows:installationLines},
  {label:'Covering accessories and membrane',valid:covering.valid,rows:covering.lines},
  {label:'Perimeter materials',valid:perimeter.valid,rows:perimeter.lines??[]},
  {label:'Internal materials',valid:internal.valid,rows:internal.valid?[
   {label:'50 mm PIR',cost:internal.pir50.cost},
   {label:'100 mm PIR',cost:internal.pir100.cost},
   {label:'SuperQuilt',cost:internal.quilt.cost},
   {label:'Internal fixing laths',cost:internal.laths.cost},
  ]:[]},
  {label:'Field tiles and external laths',valid:covering.valid,rows:fieldLines},
 ];
 const parts=groups.map(group=>{
  if(!group.valid)return {label:group.label,cost:0,manual:[group.label]};
  return {label:group.label,cost:group.rows.reduce((sum,row)=>sum+(validCost(row.cost)?row.cost:0),0),
   manual:group.rows.filter(row=>!validCost(row.cost)).map(row=>row.label)};
 });
 return {parts,covering:{...covering,lines:[...fieldLines,...covering.lines]},installationLines,total:parts.reduce((sum,part)=>sum+part.cost,0),manual:parts.flatMap(part=>part.manual)};
}
