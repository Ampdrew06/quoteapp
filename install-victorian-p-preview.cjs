const fs=require('node:fs');
const path=require('node:path');

try{
 const homePath=path.join(__dirname,'src/pages/QuoteWizard.js');
 const routesPath=path.join(__dirname,'src/app/routes.js');
 const page=path.join(__dirname,'src/pages/victorian-p/VictorianPShapeDesign.jsx');
 if(!fs.existsSync(page))throw new Error('Extract the Victorian P-Shape page into the QuoteApp folder first.');
 let home=fs.readFileSync(homePath,'utf8');
 let routes=fs.readFileSync(routesPath,'utf8');
 const marker='Victorian P-Shape preview tile';
 if(!home.includes(marker)){
  const gallery=/\broofStyles\.map\((?:roof\s*=>|r\s*=>)/;
  const match=gallery.exec(home);
  if(!match)throw new Error('Could not locate the Home roof gallery.');
  const before=home.slice(0,match.index);
  let tiles=home.slice(match.index);
  const action=/onClick=\{\(\)\s*=>/;
  const label='<strong>{r.name}</strong>';
  if(!action.test(tiles)||!tiles.includes(label))throw new Error('Could not locate the roof tile controls.');
  tiles=tiles.replace(/^roofStyles/,"roofStyles.map(roof=>roof.id==='victorian-p'&&admin?{...roof,ready:true}:roof)")
   .replace(action, "onClick={()=>/* Victorian P-Shape preview tile */ admin&&r.id==='victorian-p'?navigate('/quote/victorian-p'):")
   .replace(label,label+"{admin&&r.id==='victorian-p'&&<span className=\"th-coming-badge\">Preview</span>}");
  home=before+tiles;
 }
 if(!/\bimport\s+VictorianPShapeDesign\s+from\b/.test(routes)){
  routes="import VictorianPShapeDesign from '../pages/victorian-p/VictorianPShapeDesign';\n"+routes;
 }
 if(!/\bpath=["']\/quote\/victorian-p["']/.test(routes)){
  const homeRoute=/^[ \t]*<Route\s+path=["']\/quote["']/m;
  if(!homeRoute.test(routes))throw new Error('Could not locate the Home route.');
  routes=routes.replace(homeRoute,match=>'        <Route path="/quote/victorian-p" element={<VictorianPShapeDesign />} />\n'+match);
 }
 fs.writeFileSync(homePath,home);
 fs.writeFileSync(routesPath,routes);
 console.log('Victorian P-Shape preview is available from Home for administrators.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
