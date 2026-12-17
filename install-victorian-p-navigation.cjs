const fs=require('node:fs');
const path=require('node:path');

try{
 const routesPath=path.join(__dirname,'src/app/routes.js');
 const navigationPath=path.join(__dirname,'src/lib/roofNavigation.js');
 const page=path.join(__dirname,'src/pages/victorian-p/VictorianPShapeDesign.jsx');
 if(!fs.existsSync(page))throw new Error('Extract the Victorian P-Shape navigation update into the QuoteApp folder first.');
 let routes=fs.readFileSync(routesPath,'utf8');
 let navigation=fs.readFileSync(navigationPath,'utf8');
 const routeAnchor=/^[ \t]*<Route\s+path=["']\/quote["']/m;
 if(!routeAnchor.test(routes))throw new Error('Could not find the Home route.');
 if(!/\bimport\s+VictorianPShapeDesign\s+from\b/.test(routes)){
  routes="import VictorianPShapeDesign from '../pages/victorian-p/VictorianPShapeDesign';\n"+routes;
 }
 const paths=['','/plan-manufacture','/technical','/tiles-laths','/idiot-list','/summary','/quotation'];
 const missing=paths.map(suffix=>`/quote/victorian-p${suffix}`).filter(url=>
  !routes.includes(`path="${url}"`)&&!routes.includes(`path='${url}'`));
 routes=routes.replace(routeAnchor,match=>missing.map(url=>
  `        <Route path="${url}" element={<VictorianPShapeDesign />} />\n`).join('')+match);
 const families=/\bconst families\s*=\s*\[([^\]]*)\]/;
 if(!families.test(navigation))throw new Error('Could not find the roof family list.');
 navigation=navigation.replace(families,(match,list)=>
  /['"]victorian-p['"]/.test(list)?match:match.replace(/\]$/, `${list.trimEnd().endsWith(',')?'':','}'victorian-p']`));
 fs.writeFileSync(routesPath,routes);
 fs.writeFileSync(navigationPath,navigation);
 console.log('Victorian P-Shape tabs and shared navigation are installed.');
}catch(error){
 console.error(error.message);
 process.exitCode=1;
}
