const fs = require('node:fs');
const path = require('node:path');

const solverLink = '{isAdminUser()&&<Link to="/quote/snap-grid">Snap-grid roof designer</Link>}';
const betaLink = '{isAdminUser()&&<Link to="/quote/freestyle-beta" style={{marginInlineStart:12}}>Freestyle (Beta)</Link>}';
const importLine = "import FreestyleBeta from '../pages/freestyle/FreestyleBeta';\n";
const betaRoute = '\n        <Route path="/quote/freestyle-beta" element={<FreestyleBeta />} />';
const solverRoute = /<Route\s+path="\/quote\/snap-grid"[^\n]*\/>/;

try {
  const homePath = path.join(__dirname, 'src/pages/QuoteWizard.js');
  const routesPath = path.join(__dirname, 'src/app/routes.js');
  const home = fs.readFileSync(homePath, 'utf8');
  const routes = fs.readFileSync(routesPath, 'utf8');
  const remove = process.argv[2] === '--remove';
  if (process.argv.length > 2 && (!remove || process.argv.length !== 3)) {
    throw new Error('Run without arguments to install, or use --remove to remove the beta links.');
  }
  if (!remove && (!home.includes(solverLink) || !solverRoute.test(routes) ||
      !['FreestyleBeta.jsx', 'footprintPrototype.json'].every(file =>
        fs.existsSync(path.join(__dirname, 'src/pages/freestyle', file))))) {
    throw new Error('Could not find the existing snap-grid Home link, route or beta files. No files were changed.');
  }
  const nextHome = remove ? home.replace(betaLink, '') :
    home.includes(betaLink) ? home : home.replace(solverLink, link => link + betaLink);
  let nextRoutes = remove ? routes.replace(betaRoute, '').replace(importLine, '') : routes;
  if (!remove && !nextRoutes.includes(betaRoute)) {
    nextRoutes = nextRoutes.replace(solverRoute, route => route + betaRoute);
  }
  if (!remove && !nextRoutes.includes(importLine)) nextRoutes = importLine + nextRoutes;
  if (nextRoutes !== routes) fs.writeFileSync(routesPath, nextRoutes);
  try {
    if (nextHome !== home) fs.writeFileSync(homePath, nextHome);
  } catch (error) {
    if (nextRoutes !== routes) fs.writeFileSync(routesPath, routes);
    throw error;
  }
  console.log(remove ? 'Freestyle beta removed from Home.' : 'Freestyle (Beta) is available on Home for administrators.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
