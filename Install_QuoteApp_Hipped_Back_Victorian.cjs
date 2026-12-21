const fs = require('node:fs');
const path = require('node:path');

const homeLink = '{isAdminUser()&&<Link to="/quote/hipped-back-victorian">Hipped Back Victorian (Preview)</Link>}';
const importLine = "import HippedBackVictorianPreview from '../pages/hipped-back-victorian/HippedBackVictorianPreview';\n";
const route = '<Route path="/quote/hipped-back-victorian" element={<HippedBackVictorianPreview />} />';
const existingRoute = /<Route\s+path="\/quote\/double-edwardian"[^\n]*\/>/;
const gallery = /<div[^>]+aria-label="Roof shapes"[^>]*>/;

try {
  const homePath = path.join(__dirname, 'src/pages/QuoteWizard.js');
  const routesPath = path.join(__dirname, 'src/app/routes.js');
  const home = fs.readFileSync(homePath, 'utf8');
  const routes = fs.readFileSync(routesPath, 'utf8');
  if ((!home.includes(homeLink) && (!gallery.test(home) || !home.includes('isAdminUser'))) ||
      (!routes.includes(route) && !existingRoute.test(routes)) ||
      !fs.existsSync(path.join(__dirname, 'src/pages/hipped-back-victorian/HippedBackVictorianPreview.jsx'))) {
    throw new Error('Could not find the Home gallery, Double Hipped Edwardian route or preview files. No files were changed.');
  }
  const nextHome = home.includes(homeLink) ? home : home.replace(gallery, match => homeLink + '\n ' + match);
  let nextRoutes = routes.includes(route) ? routes : routes.replace(existingRoute, match => match + '\n        ' + route);
  if (!nextRoutes.includes(importLine)) nextRoutes = importLine + nextRoutes;
  if (nextRoutes !== routes) fs.writeFileSync(routesPath, nextRoutes);
  try {
    if (nextHome !== home) fs.writeFileSync(homePath, nextHome);
  } catch (error) {
    if (nextRoutes !== routes) fs.writeFileSync(routesPath, routes);
    throw error;
  }
  console.log('Hipped Back Victorian (Preview) is available from Home for administrators.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
