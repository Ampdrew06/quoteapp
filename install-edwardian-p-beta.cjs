const fs = require('node:fs');
const path = require('node:path');

const homePath = path.join(__dirname, 'src/pages/QuoteWizard.js');
const routesPath = path.join(__dirname, 'src/app/routes.js');
const designPath = path.join(__dirname, 'src/pages/edwardian-p/EdwardianPShapeDesign.jsx');

try {
  let home = fs.readFileSync(homePath, 'utf8');
  let routes = fs.readFileSync(routesPath, 'utf8');
  if (!fs.existsSync(designPath)) throw new Error('The P-Shape page files are missing.');

  if (!home.includes('Edwardian P-Shape beta tile')) {
    const gallery = /\broofStyles\.map\(r\s*=>/;
    const existingLaunch = /onClick=\{\(\)\s*=>/;
    const galleryMatch = gallery.exec(home);
    if (!galleryMatch) throw new Error('Could not identify the Home roof gallery.');
    const beforeGallery = home.slice(0, galleryMatch.index);
    const afterGallery = home.slice(galleryMatch.index);
    if (!existingLaunch.test(afterGallery)) throw new Error('Could not identify the Home tile action.');
    home = beforeGallery + afterGallery
      .replace(gallery, "roofStyles.map(roof=>roof.id==='edwardian-p'&&admin?{...roof,ready:true}:roof).map(r=>")
      .replace(existingLaunch, "onClick={()=>/* Edwardian P-Shape beta tile */ admin&&r.id==='edwardian-p'?navigate('/quote/edwardian-p'):");
    const label = '<strong>{r.name}</strong>';
    if (!home.includes(label)) throw new Error('Could not identify the roof tile label.');
    home = home.replace(label, label + "{admin&&r.id==='edwardian-p'&&<span className=\"th-coming-badge\">Beta</span>}");
  }

  const homeRoute = /[ \t]*<Route\s+path=["']\/quote["']/;
  if (!homeRoute.test(routes)) throw new Error('Could not identify the Home route.');
  if (!/\bimport\s+EdwardianPShapeDesign\s+from\b/.test(routes)) {
    routes = "import EdwardianPShapeDesign from '../pages/edwardian-p/EdwardianPShapeDesign';\n" + routes;
  }
  const missingRoutes = [
    ['/quote/edwardian-p', '<EdwardianPShapeDesign />'],
    ['/quote/edwardian-p/technical', '<EdwardianPShapeDesign technical />'],
    ['/quote/edwardian-p/summary', '<EdwardianPShapeDesign summary />'],
    ['/quote/edwardian-p/tiles-laths', '<EdwardianPShapeDesign tilesLaths />'],
  ].filter(([url]) => !routes.includes('"' + url + '"') && !routes.includes("'" + url + "'"));
  routes = routes.replace(homeRoute, match =>
    missingRoutes.map(([url, page]) => `        <Route path="${url}" element={${page}} />\n`).join('') + match);

  fs.writeFileSync(homePath, home);
  fs.writeFileSync(routesPath, routes);
  console.log('Edwardian P-Shape Beta is available from Home for administrators.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
