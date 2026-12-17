const fs = require('node:fs');
const path = require('node:path');

const homeLink = '{isAdminUser()&&<Link to="/quote/snap-grid">Snap-grid roof designer</Link>}';
const route = '<Route path="/quote/snap-grid" element={<SnapGridDesign />} />';
const importLine = "import SnapGridDesign from '../pages/SnapGridDesign';";

try {
  const homePath = path.join(__dirname, 'src/pages/QuoteWizard.js');
  const routesPath = path.join(__dirname, 'src/app/routes.js');
  const home = fs.readFileSync(homePath, 'utf8');
  const routes = fs.readFileSync(routesPath, 'utf8');
  const gallery = /<div[^>]+aria-label="Roof shapes"[^>]*>/;
  const victorianRoute = /<Route\s+path="\/quote\/victorian"[^\n]*\/>/;
  if ((!home.includes(homeLink) && (!gallery.test(home) || !home.includes('isAdminUser'))) ||
      (!routes.includes(route) && !victorianRoute.test(routes)) ||
      !fs.existsSync(path.join(__dirname, 'src/pages/SnapGridDesign.jsx'))) {
    throw new Error('Could not locate the Home gallery, Victorian route or snap-grid files. No files were changed.');
  }
  if (!routes.includes(route)) {
    fs.writeFileSync(routesPath, importLine + '\n' + routes.replace(victorianRoute, match => route + '\n        ' + match));
  }
  if (!home.includes(homeLink)) {
    fs.writeFileSync(homePath, home.replace(gallery, match => homeLink + '\n ' + match));
  }
  console.log('The snap-grid designer is available from Home for administrators.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
