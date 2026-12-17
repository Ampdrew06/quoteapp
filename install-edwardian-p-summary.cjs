const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'src/components/SummaryTemplate.jsx');
const marker='// Edwardian P-Shape read-only Summary support';
function replace(source,before,after){
 if(!source.includes(before))throw new Error('Could not find the shared Summary integration point: '+before);
 return source.replace(before,after);
}
try{
 let source=fs.readFileSync(file,'utf8');
 if(!source.includes(marker)){
  source=replace(source,'showAddItem=true})','showAddItem=true,readOnly=false})');
  source=replace(source,":[30,8,9,9,12,18,14]).map",":readOnly?[40,10,12,14,10,14]:[30,8,9,9,12,18,14]).map");
  source=replace(source,",\x27Exclude\x27].map",",...(readOnly?[]:['Exclude'])].map");
  source=replace(source,'<td style={right}>{money(row.cost)}</td>',"<td style={right}>{readOnly&&row.cost==null?'—':money(row.cost)}</td>");
  source=replace(source,'<td style={cell}><div style={{display:\'flex\',alignItems:\'center\',gap:6}}><input type="checkbox"',"{!readOnly&&<td style={cell}><div style={{display:'flex',alignItems:'center',gap:6}}><input type=\"checkbox\"");
  source=replace(source,'/>}</div></td></tr>)}','/>}</div></td>}</tr>)}');
  source=replace(source,'{showAddItem&&<tr>','{showAddItem&&!readOnly&&<tr>');
  source=replace(source,'<b>{kg(totals.weight)}</b>',"<b>{readOnly&&totals.weight==null?'—':kg(totals.weight)}</b>");
  source=replace(source,'<td style={cell}>—</td></tr></tbody>', '{!readOnly&&<td style={cell}>—</td>}</tr></tbody>');
  source=replace(source,'sellingPriceMessage,children})','sellingPriceMessage,showWeightDetails=true,children})');
  source=replace(source,'<b>{money(delivery.deliveryCost)}</b></div><div','<b>{!showWeightDetails&&delivery.deliveryCost==null?\'—\':money(delivery.deliveryCost)}</b></div><div');
  source=replace(source,'<p>Total Weight (all items):','{showWeightDetails&&<p>Total Weight (all items):');
  source=replace(source,'{plasterboardQty} boards</p>','{plasterboardQty} boards</p>}');
  fs.writeFileSync(file,marker+'\n'+source);
 }
 console.log('Edwardian P-Shape Summary layout is ready.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
