const fs=require('node:fs');
const path=require('node:path');

const modulePath='../pages/hipped-back-victorian/HippedBackVictorianPreview';
const routePath='/quote/hipped-back-victorian';
const oldLink='{isAdminUser()&&<Link to="/quote/hipped-back-victorian">Hipped Back Victorian (Preview)</Link>}';
const card='{isAdminUser()&&<HippedBackVictorianHomeCard/>}';
const homeImport="import {HippedBackVictorianHomeCard} from './hipped-back-victorian/HippedBackVictorianPreview';\n";
const routeImport=`import HippedBackVictorianPreview from '${modulePath}';\n`;
const route=pathname=>`<Route path="${pathname}" element={<HippedBackVictorianPreview />} />`;
const gallery=/<div[^>]*\baria-label="Roof shapes"[^>]*>/;
const edwardianRoute=/<Route\s+path="\/quote\/double-edwardian"[^\n]*\/>/;

try {
  const homePath=path.join(__dirname,'src/pages/QuoteWizard.js');
  const routesPath=path.join(__dirname,'src/app/routes.js');
  const previewPath=path.join(__dirname,'src/pages/hipped-back-victorian/HippedBackVictorianPreview.jsx');
  const home=fs.readFileSync(homePath,'utf8');
  const routes=fs.readFileSync(routesPath,'utf8');
  if(!gallery.test(home)||!home.includes('isAdminUser')||
      (!routes.includes(route(routePath))&&!edwardianRoute.test(routes))||
      !fs.readFileSync(previewPath,'utf8').includes('export function HippedBackVictorianHomeCard')){
    throw new Error('Could not find the expected Home gallery, roof routes or Hipped Back Victorian workflow files.');
  }
  let nextHome=home.replace(oldLink,'');
  if(!nextHome.includes(card))nextHome=nextHome.replace(gallery,match=>match+card);
  if(!nextHome.includes(homeImport))nextHome=homeImport+nextHome;

  let nextRoutes=routes;
  if(!routes.includes(route(routePath))){
    if(routes.includes(routePath))throw new Error('A different Hipped Back Victorian route already exists.');
    nextRoutes=routes.replace(edwardianRoute,match=>match+'\n        '+route(routePath));
  }
  for(const page of ['/summary','/manufacture']){
    if(nextRoutes.includes(route(routePath+page)))continue;
    if(nextRoutes.includes(routePath+page))throw new Error(`A different Hipped Back Victorian ${page} route already exists.`);
    nextRoutes=nextRoutes.replace(route(routePath),match=>match+'\n        '+route(routePath+page));
  }
  if(!nextRoutes.includes(routeImport))nextRoutes=routeImport+nextRoutes;
  if(nextRoutes!==routes)fs.writeFileSync(routesPath,nextRoutes);
  try {
    if(nextHome!==home)fs.writeFileSync(homePath,nextHome);
  } catch(error){
    if(nextRoutes!==routes)fs.writeFileSync(routesPath,routes);
    throw error;
  }
  console.log('Hipped Back Victorian Design/Options, Summary and Manufacture are available from Home for administrators.');
} catch(error){
  console.error(error.message);
  process.exitCode=1;
}
