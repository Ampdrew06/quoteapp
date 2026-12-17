const fs=require('node:fs');
const path=require('node:path');
const marker='// Unified roof header integration';

function replace(text,pattern,make,file){
 if(!pattern.test(text))throw new Error('Could not find the integration point in '+file);
 return text.replace(pattern,make);
}

const changes={
 'src/pages/documents/CustomerRoofDocument.jsx':(source,file)=>{
  let next=replace(source,/export default function CustomerRoofDocument\(\{order=false\}(?:=\{\})?\)\{\s*const \{family\}=useParams\(\);/,()=>`export default function CustomerRoofDocument({order=false}={}){
 const {family}=useParams();
 return <QuotationDocuments key={family+':'+order} family={family} order={order}/>;
}

function QuotationDocuments({family,order}){`,file);
  next=replace(next,/const \[includeOrder,setIncludeOrder\]=useState\(true\);/,match=>
   'const [includeCAD,setIncludeCAD]=useState(!order);\n '+match,file);
  next=replace(next,/const label=order\?'Order Form':includeOrder\?'Quotation & Order Form':'Quotation';/,
   ()=>"const label=includeCAD?(includeOrder?'Quotation & Order Form':'Quotation'):'Order Form';",file);
  next=replace(next,/separateOutlineStrokes:!order/,()=>'separateOutlineStrokes:true',file);
  next=replace(next,/includeOrder:order\|\|includeOrder/,()=>'includeOrder',file);
  next=replace(next,/rd-screen \$\{order\?'rd-portrait':'rd-landscape'\}/,
   ()=>"rd-screen ${includeCAD?'rd-landscape':'rd-portrait'}",file);
  next=replace(next,/^([ \t]*)(?:\{family!=='edwardian-p'&&)?<NavTabs\s*\/>(?:\})?/m,
   (_,indent)=>indent+'<NavTabs family={family} onPrint={print} printDisabled={!ready}/>',file);
  next=replace(next,/<h1>\{label\}<\/h1>/,()=>'<h1>Quotation</h1>',file);
  next=replace(next,/^[ \t]*<Link to=\{`\/quote\/\$\{family\}`\}>Design\/Options<\/Link>[^\n]*\n/m,()=>'',file);
  next=replace(next,/\{ready&&!order&&<label>[^\n]+Include order form in PDF<\/label>\}/,()=>`{ready&&<fieldset className="rd-print-choices">
     <legend>Include in PDF</legend>
     <label><input type="checkbox" checked={includeCAD} disabled={includeCAD&&!includeOrder} onChange={e=>setIncludeCAD(e.target.checked)}/> CAD quotation</label>
     <label><input type="checkbox" checked={includeOrder} disabled={includeOrder&&!includeCAD} onChange={e=>setIncludeOrder(e.target.checked)}/> Order Form</label>
    </fieldset>}`,file);
  next=replace(next,/\{ready&&\(order\?<ModernOrderForm key=\{record.id\} data=\{d\}\/>:<>\s*(<Quotation [^\n]+)\s*\{includeOrder&&<ModernOrderForm key=\{record.id\} data=\{d\}\/>\}\s*<\/>\)\}/,
   (_,quotation)=>`{ready&&<>
    {includeCAD&&${quotation}}
    <div style={{display:includeOrder?'contents':'none'}}><ModernOrderForm key={record.id} data={d}/></div>
   </>}`,file);
  next=next.replace('<button type="button" onClick={print}>Print / Save as PDF</button>','')
   .replace('Choose Save as PDF, then attach it to your email.','Use Print in the header and choose Save as PDF.');
  if(!/\bLink\b/.test(next.replace(/import [^\n]*from 'react-router-dom';/,'')))next=next.replace(/\{Link,Navigate,useParams\}/,'{Navigate,useParams}');
  return next;
 },
 'src/pages/edwardian-p/EdwardianPShapeDesign.jsx':(source,file)=>{
  const next=replace(source,/<nav className="p-shape-nav nav-strip print:hidden"[\s\S]*?<\/nav>/,()=>'<NavTabs family="edwardian-p"/>',file)
   .replace(/^const navClass=.*\n/m,'')
   .replace(/^\s*\.p-shape-nav\{display:none!important\}\n/m,'\n');
  return "import NavTabs from '../../components/NavTabs';\n"+next;
 },
 'src/pages/edwardian-p/EdwardianPShapeBetaEstimate.jsx':(source,file)=>
  replace(source,/ · <NavLink to="\/quote\/edwardian-p\/order-form">Order Form<\/NavLink>/,()=>'',file),
};

try{
 const pending=Object.entries(changes).flatMap(([file,edit])=>{
  const target=path.join(__dirname,file);
  if(file.includes('/edwardian-p/')&&!fs.existsSync(target))return [];
  const source=fs.readFileSync(target,'utf8');
  return source.includes(marker)?[]:[[target,marker+'\n'+edit(source,file)]];
 });
 for(const [target,contents] of pending)fs.writeFileSync(target,contents);
 console.log('The unified roof header and Quotation print choices are installed.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
