const fs=require('node:fs');
const path=require('node:path');
const marker='// Edwardian P-Shape document integration';

function replace(text,pattern,make,file){
 if(!pattern.test(text))throw new Error('Could not find the integration point in '+file);
 return text.replace(pattern,make);
}

const changes={
 'src/pages/documents/DocumentPlan.jsx':(source,file)=>{
  const updated=replace(source,/export function documentPlan\([^\n]*\)\s*\{/,match=>match+
   "\n if(family==='edwardian-p')return edwardianPShapeDocumentPlan(inputs,materials);",file);
  return "import {edwardianPShapeDocumentPlan} from '../edwardian-p/EdwardianPShapeDocumentPlan';\n"+updated;
 },
 'src/pages/documents/CustomerRoofDocument.jsx':(source,file)=>{
  let updated=replace(source,/const titles\s*=\s*\{/,match=>match+"'edwardian-p':'Edwardian P-Shape',",file);
  updated=replace(updated,/^([ \t]*const supply=documentSupplyNotes\([^\n]+\);)/m,match=>match+
   "\n if(family==='edwardian-p')supply.notes.push(`Tail ${mm(i.tailWidthMM)} × ${mm(i.tailProjectionMM)}, ${i.tailSide==='left'?'left-hand':'right-hand'}, ${i.tailHip?'hipped':'open-ended'}. Lean-to pitch ${(geometry.tailPitchDeg??i.tailPitchDeg)?.toFixed(1)??'—'}°.`);",file);
  updated=replace(updated,/preview=\{(<RoofIsometric[^\n]*?\/>)[ \t]*\}/,(_,preview)=>'preview={plan.preview??'+preview+'}',file);
  updated=replace(updated,/^([ 	]*)<NavTabs\/>/m,(_,indent)=>indent+"{family!=='edwardian-p'&&<NavTabs/>}",file);
  return replace(updated,/<Link to=\{`\/quote\/\$\{family\}`\}>Design\/Options<\/Link>/,
   match=>match+"{family==='edwardian-p'&&<> · <Link to={order?'/quote/edwardian-p/quotation':'/quote/edwardian-p/order-form'}>{order?'Quotation':'Order Form'}</Link></>}",file);
 },
 ...Object.fromEntries(['Quotes','Jobs'].map(page=>['src/pages/'+page+'.jsx',(source,file)=>{
  let updated=replace(source,/activateDesignRecord\(item\);/,match=>match+
   "\n    if(openEdwardianPShape(item,nav))return;",file);
  updated=replace(updated,/alert\(`Quote \$\{quote\.quote_number\} converted to Job \$\{jobNumber\}\.`\);/,match=>match+
   "\n  if(openEdwardianPShape(quote,nav))return;",file);
  return "import {openEdwardianPShape} from './edwardian-p/openEdwardianPShape';\n"+updated;
 }])),
};

try{
 const root=__dirname;
 const routeFile=fs.readFileSync(path.join(root,'src/app/routes.js'),'utf8');
 if(!routeFile.includes('/quote/edwardian-p'))throw new Error('Install the Edwardian P-Shape app integration first.');
 const pending=Object.entries(changes).flatMap(([file,edit])=>{
  const target=path.join(root,file);
  const source=fs.readFileSync(target,'utf8');
  return source.includes(marker)?[]:[[target,marker+'\n'+edit(source,file)]];
 });
 for(const [target,contents] of pending)fs.writeFileSync(target,contents);
 console.log('Edwardian P-Shape Quotation, Order Form and saved quote links are ready.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
