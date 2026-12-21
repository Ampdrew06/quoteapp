import HippedBackVictorianPreview from '../pages/hipped-back-victorian/HippedBackVictorianPreview';
import FreestyleBeta from '../pages/freestyle/FreestyleBeta';
import SnapGridDesign from '../pages/SnapGridDesign';
import VictorianPShapeDesign from '../pages/victorian-p/VictorianPShapeDesign';
import CustomerRoofDocument from '../pages/documents/CustomerRoofDocument';
import DoubleEdwardianWorkshop from '../pages/double-edwardian/DoubleEdwardianWorkshop';
import {workshopTabs} from '../pages/double-edwardian/workshopTabs';
import Schedule from '../pages/Schedule';
import DoubleEdwardianSummary from '../pages/double-edwardian/DoubleEdwardianSummary';
import DoubleEdwardianDesign from '../pages/double-edwardian/DoubleEdwardianDesign';
import CombinationManufacture from '../pages/combination/CombinationManufacture';
import CombinationSummary from '../pages/combination/CombinationSummary';
import CombinationTechnical from '../pages/combination/CombinationTechnical';
import CombinationDesign from '../pages/combination/CombinationDesign';
import VictorianHippedTilesLaths from '../pages/victorian-hipped/VictorianHippedTilesLaths';
import VictorianHippedIdiotList from '../pages/victorian-hipped/VictorianHippedIdiotList';
import VictorianHippedSummary from '../pages/victorian-hipped/VictorianHippedSummary';
import VictorianHippedPreview from '../pages/victorian-hipped/VictorianHippedPreview';
import DesignedRoofTilesLaths from '../pages/shared/DesignedRoofTilesLaths';
import VictorianFivePlanPreview from '../pages/victorian/VictorianFivePlanPreview';
import MyQuotes from '../pages/MyQuotes';
import VictorianIdiotList from '../pages/victorian/VictorianIdiotList';
import VictorianDesign from '../pages/victorian/VictorianDesign';
import VictorianSummary from '../pages/victorian/VictorianSummary';
import VictorianManufacture from '../pages/victorian/VictorianManufacture';
import VictorianPlanPreview from '../pages/victorian/VictorianPlanPreview';
import EdwardianManufacture from '../pages/edwardian/EdwardianManufacture';
import EdwardianDesign from '../pages/edwardian/EdwardianDesign';
import EdwardianSummary from '../pages/edwardian/EdwardianSummary';
import EdwardianIdiotList from '../pages/edwardian/EdwardianIdiotList';
import EdwardianGeometryAudit from '../pages/edwardian/EdwardianGeometryAudit';
import GableManufacture from '../pages/gable/GableManufacture';
import GableAFrame from '../pages/gable/GableAFrame';
import GablePage from '../pages/gable/GablePage';
import GableDesignPreview from '../pages/gable/GableDesignPreview';
import CentralBossIntegrationGate from '../components/CentralBossIntegrationGate';
import EdwardianPShapeDesign from '../pages/edwardian-p/EdwardianPShapeDesign';
// src/app/routes.js

import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import QuoteWizard from "../pages/QuoteWizard";
import LeanToLanding from "../pages/lean-to/LeanToLanding";
import LeanToPlanManufacture from "../pages/lean-to/LeanToPlanManufacture";
import LeanToTechnical from "../pages/lean-to/LeanToTechnical";
//import GeometryPage from "../GeometryPage";
import Materials from "../pages/Materials";
//import LeanToPlan from "../styles/LeanToPlan"; // (optional) simple plan page
import TilesLaths from "../pages/TilesLaths"; // ✅ NEW: Tiles & Laths manual calculator
import IdiotList from "../pages/IdiotList";
import Quotes from "../pages/Quotes";
import Summary from "../pages/Summary";
import Customers from "../pages/Customers";
import Jobs from "../pages/Jobs";
//import { Link } from "react-router-dom";

// Simple inline placeholder so /design/:design won't 404 while we build pages
function DesignPlaceholder() {
  const { design } = useParams();
  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 20 }}>
      <h2>{(design || "").replace(/-/g, " ")} — coming soon</h2>
      <p>For now, only Lean-To has its own dedicated page.</p>
      <a href="/quote">← Back to Styles</a>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default redirect to /quote */}
        <Route path="/" element={<Navigate to="/quote" replace />} />

        <Route path="/summary" element={<CentralBossIntegrationGate allowCentralCosting><Summary /></CentralBossIntegrationGate>} />

        <Route path="/quote/:family/quotation" element={<CustomerRoofDocument />} />
        <Route path="/quote/:family/order-form" element={<CustomerRoofDocument order />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/customers" element={<Customers />} />

        <Route path="/quote/combination/idiot-list" element={<CombinationManufacture checklistOnly />} />
        <Route path="/quote/combination/plan-manufacture" element={<CombinationManufacture />} />
        <Route path="/quote/combination/summary" element={<CombinationSummary />} />
        <Route path="/quote/combination/tiles-laths" element={<DesignedRoofTilesLaths family="combination" />} />
        <Route path="/quote/combination/technical" element={<CombinationTechnical />} />
        <Route path="/quote/combination" element={<CombinationDesign />} />

        {workshopTabs.map(([page])=><Route key={page} path={`/quote/double-edwardian/${page}`} element={<DoubleEdwardianWorkshop page={page}/>}/>)}
        <Route path="/quote/double-edwardian/summary" element={<DoubleEdwardianSummary />} />
        <Route path="/quote/double-edwardian" element={<DoubleEdwardianDesign />} />
        <Route path="/quote/hipped-back-victorian" element={<HippedBackVictorianPreview />} />

        {/* Quote style grid */}
        <Route path="/quote/edwardian-p/technical" element={<EdwardianPShapeDesign technical />} />
        <Route path="/quote/edwardian-p/summary" element={<EdwardianPShapeDesign summary />} />
        <Route path="/quote/edwardian-p/tiles-laths" element={<EdwardianPShapeDesign tilesLaths />} />
        <Route path="/quote/victorian-p" element={<VictorianPShapeDesign />} />
        <Route path="/quote" element={<QuoteWizard />} />

        {/* Lean-To main configurator */}
        <Route path="/quote/lean-to" element={<LeanToLanding />} />

        {/* Technical visualisers and read-only calculation audits */}
        <Route path="/quote/lean-to/technical" element={<CentralBossIntegrationGate><LeanToTechnical /></CentralBossIntegrationGate>} />

        {/* Combined Plan + Manufacture (print-ready) */}
        <Route path="/quote/lean-to/plan-manufacture" element={<CentralBossIntegrationGate allowCentralCosting><LeanToPlanManufacture /></CentralBossIntegrationGate>} />

        {/* (Optional) keep the simple plan page if you still link to it */}
        {/* <Route path="/quote/lean-to/plan" element={<LeanToPlan />} /> */}

        {/* Geometry scratch page */}
      {/* <Route path="/geometry" element={<GeometryPage />} /> */}

        {/* Materials (localStorage-backed) */}
        <Route path="/materials" element={<Materials />} />

        {/* Tiles & Laths manual calculator */}
        <Route path="/tiles-laths" element={<CentralBossIntegrationGate automaticTilesOnly allowCentralCosting><TilesLaths /></CentralBossIntegrationGate>} />

        <Route path="/quote/edwardian/plan-manufacture" element={<EdwardianManufacture />} />
        <Route path="/quote/edwardian/tiles-laths" element={<DesignedRoofTilesLaths family="edwardian" />} />
        <Route path="/quote/edwardian/technical" element={<EdwardianGeometryAudit />} />
        <Route path="/quote/edwardian/summary" element={<EdwardianSummary />} />
        <Route path="/quote/edwardian/idiot-list" element={<EdwardianIdiotList />} />
        <Route path="/quote/edwardian" element={<EdwardianDesign />} />
        <Route path="/quote/edwardian-p" element={<EdwardianPShapeDesign />} />
        <Route path="/quote/edwardian-p/plan-manufacture" element={<EdwardianPShapeDesign manufacture />} />
        <Route path="/quote/edwardian-p/idiot-list" element={<EdwardianPShapeDesign checklist />} />
        <Route path="/quote/gable" element={<GablePage />} />
        <Route path="/quote/gable/a-frame" element={<GableAFrame />} />
        <Route path="/quote/gable/idiot-list" element={<GablePage idiotList />} />
        <Route path="/quote/gable/summary" element={<GablePage summary />} />
        <Route path="/quote/gable/plan-manufacture" element={<GableManufacture />} />
        <Route path="/quote/gable/tiles-laths" element={<DesignedRoofTilesLaths family="gable" />} />
        <Route path="/quote/gable/technical" element={<GablePage technical />} />
        <Route path="/design/gable" element={<GableDesignPreview />} />

        <Route path="/quote/victorian/idiot-list" element={<VictorianIdiotList />} />
        <Route path="/quote/victorian/summary" element={<VictorianSummary />} />
        <Route path="/quote/victorian/plan-manufacture" element={<VictorianManufacture />} />
        <Route path="/quote/snap-grid" element={<SnapGridDesign />} />
        <Route path="/quote/freestyle-beta" element={<FreestyleBeta />} />
        <Route path="/quote/victorian" element={<VictorianDesign />} />
        <Route path="/quote/victorian-five" element={<VictorianDesign five />} />
        <Route path="/quote/victorian-five/plan-manufacture" element={<VictorianManufacture five />} />
        <Route path="/quote/victorian-five/idiot-list" element={<VictorianIdiotList five />} />
        <Route path="/quote/victorian-five/summary" element={<VictorianSummary five />} />
        <Route path="/quote/victorian-five/tiles-laths" element={<DesignedRoofTilesLaths family="victorian-five" />} />
        <Route path="/quote/victorian-five/technical" element={<VictorianFivePlanPreview />} />
        <Route path="/quote/victorian/tiles-laths" element={<DesignedRoofTilesLaths family="victorian" />} />
        <Route path="/quote/victorian/technical" element={<VictorianPlanPreview />} />

        <Route path="/quote/victorian-hipped/tiles-laths" element={<VictorianHippedTilesLaths />} />
        <Route path="/quote/victorian-hipped/idiot-list" element={<VictorianHippedIdiotList />} />
        <Route path="/quote/victorian-hipped/summary" element={<VictorianHippedSummary />} />
        <Route path="/quote/victorian-hipped" element={<VictorianHippedPreview />} />
        <Route path="/quote/victorian-hipped/plan-manufacture" element={<VictorianHippedPreview view="manufacture" />} />
        <Route path="/quote/victorian-hipped/technical" element={<VictorianHippedPreview view="technical" />} />

        {/* Placeholder for other designs */}
        <Route path="/design/:design" element={<DesignPlaceholder />} />
        <Route path="/idiot-list" element={<CentralBossIntegrationGate allowCentralCosting><IdiotList /></CentralBossIntegrationGate>} />
        {/* Catch-all → /quote */}
        <Route path="*" element={<Navigate to="/quote" replace />} />
        <Route path="/my-quotes" element={<MyQuotes />} />
        <Route path="/quotes" element={<Quotes />} />

        <Route path="/jobs" element={<Jobs />} />
        
      </Routes>
    </BrowserRouter>
  );
}
