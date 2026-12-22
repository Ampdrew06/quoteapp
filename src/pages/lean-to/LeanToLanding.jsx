import {calculateHippedLeanToFixedGlazing} from '../../lib/Calculations/hippedLeanToFixedGlazingPricing';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import LeanToTradeGlazingOptions from '../../components/LeanToTradeGlazingOptions';
import LeanToFixedGlazingOptions from '../../components/LeanToFixedGlazingOptions';
import {fixedGlazingDefaults,buildLeanToFixedGlazing} from '../../lib/geometry/leanToFixedGlazing';
import {calculateLeanToFixedGlazing, priceLeanToRoof} from '../../lib/Calculations/leanToFixedGlazingPricing';
import HippedLeanToVentOptions from '../../components/HippedLeanToVentOptions';
import {buildHippedLeanToVentLayout,hippedVentQuantitiesByProduct} from '../../lib/geometry/hippedLeanToVentLayout';
import {resolveLeanToRafterLayout} from '../../lib/geometry/leanToRafterLayout';
import { buildLeanToVentLayout } from '../../lib/geometry/leanToVentLayout';
import {roofVentOptions} from '../../lib/glazingOptions';
import {calculateRoofVentPricing,roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import MetrotileCarriageField from "../../components/MetrotileCarriageField";
import { tileColoursFor } from "../../lib/tileColours";
import CustomerPicker from '../../components/CustomerPicker';
import FrameThicknessEditor from '../../components/FrameThicknessEditor';
import {withRoofFrameMaterials} from '../../lib/roofFrameThickness';
import HippedRafterPositionEditor from '../../components/HippedRafterPositionEditor';
import RafterPositionEditor from '../../components/RafterPositionEditor';
import {computeRoofLabour,isSlateCovering,britmetBenchmarkInputs} from '../../lib/Calculations/roofLabourPricing';
import {validateTradeHippedDesign} from '../../lib/geometry/tradeHippedDesignValidation';
import {readActiveDesignRecord,clearActiveDesignRecord,activateDesignRecord,restoreActiveDesignRecord,designRecordPatch} from '../../lib/activeDesignRecord';
import {buildCentralBossDesign,normalizeBossArrangementInputs} from '../../lib/geometry/centralBossDesign';
import { readSummaryPricingState } from "../../lib/Calculations/summaryPricingState";
import { buildSummaryMaterialsModel } from "../../lib/Calculations/summaryMaterialsModel";
import { readSummaryAddedItems } from "../../lib/Calculations/summaryAddedItems";
// src/pages/lean-to/LeanToLanding.jsx
import PlanDiagramHippedLeanTo from "../../components/PlanDiagramHippedLeanTo";
import { calculateHippedLeanToGeometry } from "../../lib/geometry/hippedLeanToGeometry";
import HippedLeanToOptions from "../../components/HippedLeanToOptions";
import RoofOptionsPanel from "../../components/RoofOptionsPanel";
import { isAdminUser, isTradeUser } from "../../lib/userRole";
import { getCustomers } from "../../lib/customers";
import React, { useMemo, useState, useEffect } from "react";
import { getMaterials } from "../../lib/materials";
import { computeTilesLathsBOM } from "../../lib/Calculations/tilesLathsCalc";
import { computeLiteSlateLeanTo } from "../../lib/Calculations/liteslateCalc";
//import { computeFasciaSoffitLeanTo } from "../../lib/fasciaSoffitCalc";
//import { computeEdgeTrimsLeanTo } from "../../lib/edgeTrimsCalc";
//import { computeGuttersLeanTo } from "../../lib/guttersCalc";
import PlanDiagramLeanTo from "../../components/PlanDiagramLeanTo";
//import { computeMiscLeanTo } from "../../lib/miscCalc"; 
import { useLocation, useNavigate } from "react-router-dom";
import NavTabs from "../../components/NavTabs";
import { getCurrentCustomer } from "../../lib/customers";
import { computeDeliveryPricing, getLabourPricingConfig, getDeliveryPricingConfig, getMarkupPricingConfig } from "../../lib/pricing";
import { getNextQuoteNumber, updateQuote, saveQuote as saveQuoteToCloud } from "../../lib/quotes";
import TemplateGeometryVisualizer from "../../components/TemplateGeometryVisualizer";
import WallplateGeometryVisualizer from "../../components/WallplateGeometryVisualizer";
import HippedWallplateFrontVisualizer from "../../components/HippedWallplateFrontVisualizer";
import { resolveEdgeSupport, resolveTwoSidedExternalWidth } from "../../lib/geometry/supportGeometry";
import { computeLeanToManufactureGeometry, solveLeanToPitchForMaximumFinishedHeight } from "../../lib/leanToManufactureGeometry";

// adjust path if file structure differs

//const LEAN_TO_STORAGE_KEY = "leanToInputs";

/* ——— styles ——— */
const card = {
  background: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: 12,
  padding: 12,
};
const grid2 = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
  gap: 10,
};
const inputStyle = {
  width: "100%",
  height: 34,
  padding: "5px 8px",
  fontSize: 13,
  border: "1px solid #d1d5db",
  borderRadius: 8,
  boxSizing: "border-box",
};
const h2 = { fontSize: 18, fontWeight: 600, margin: "0 0 8px" };
const primaryBtn = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid #0ea5e9",
  background: "#0284c7",
  color: "#fff",
  fontWeight: 600,
};
/*
  const linkBtn = {
  color: "#fff",
  textDecoration: "none",
  padding: "6px 10px",
  borderRadius: 8,
  border: "1px solid rgba(255,255,255,0.15)",
};
*/
// small helpers
const num = (v, f = 0) => (Number.isFinite(Number(v)) ? Number(v) : f);
const round = (v, dp = 0) => {
  const p = 10 ** dp;
  return Math.round((Number(v) || 0) * p) / p;
};

const LEAN_TO_TRADE_SIZE_RANGE = "Width must be 1,000–15,000 mm and projection must be 1,000–4,000 mm.";
const LEAN_TO_TRADE_SIZE_MESSAGE = `${LEAN_TO_TRADE_SIZE_RANGE} Please contact the Timberlite office on 01482 609310 for a quote outside these limits.`;

function outsideSizeRange(value, minimum, maximum) {
  return String(value ?? "").trim() !== "" &&
    (!Number.isFinite(Number(value)) || Number(value) < minimum || Number(value) > maximum);
}

function readCustomerVentSupply() {
 try {return JSON.parse(localStorage.getItem('leanToInputs')||'{}')?.customerSuppliesVents===true;}
 catch {return false;}
}
export default function LeanToLanding() {
  const [editingRecord,setEditingRecord]=useState(()=>readActiveDesignRecord('lean-to')); 
const isMobile = window.innerWidth < 600;

const grid2Responsive = {
  display: "grid",
  gridTemplateColumns: isMobile
    ? "1fr 1fr"
    : "repeat(auto-fit, minmax(180px, 1fr))",
  gap: isMobile ? 8 : 10,
};

 // console.log("LEAN_TO_LANDING: RENDERED");

  // Router hooks must be inside the component
  const location = useLocation();
  const navigate = useNavigate();

  // ——— Simple customer inputs ———
  const [widthMM, setWidth]   = useState("");
  const [leanToRafterPositionsMM,setLeanToRafterPositionsMM]=useState(null);
  const [hippedRafterPositionsMM,setHippedRafterPositionsMM]=useState(null);   // internal width
  const [frameThicknessMM,setFrameThicknessMM]=useState(70);
  const [projMM, setProj]     = useState("");   // internal projection
  const [pitchDeg, setPitch]  = useState(15);   // default 15°
  const [
  maximumFinishedHeightMM,
  setMaximumFinishedHeightMM,
] = useState("");
  const [inputsRestored, setInputsRestored] = useState(false);
  const [leftWall, setLeftWall] = useState(false);
  const [rightWall, setRightWall] = useState(false);
  const [leftSupportDepthMM, setLeftSupportDepthMM] = useState(70);
  const [rightSupportDepthMM, setRightSupportDepthMM] = useState(70);
  const [roofVentOffsetsMM,setRoofVentOffsetsMM]=useState({});
  const [hippedLeanToFixedGlazing,setHippedFixedGlazing]=useState([]);
  const [hippedGlassBay,setHippedGlassBay]=useState('');
  const [hippedGlassMessage,setHippedGlassMessage]=useState('');
  const [hippedGlassSpec,setHippedGlassSpec]=useState('glazing_fixed_ambi_neutral_12');
  const [hippedVentQuantities,setHippedVentQuantities]=useState({});
  const [leanToFixedGlazing,setLeanToFixedGlazing]=useState(null);
  const [leanToGlassBay,setLeanToGlassBay]=useState('');
  const [leanToVentBay,setLeanToVentBay]=useState('');
  const [leanToVentCode,setLeanToVentCode]=useState('');
  const [roofVentQuantities,setRoofVentQuantities]=useState({});
  const [roofStyle, setRoofStyle] = useState(location.state?.roofStyle || "leanTo");
  const [bossArrangement, setBossArrangement] = useState("offset");
  const isCentralBoss = roofStyle === "hippedLeanTo" && bossArrangement === "central";
  const [hippedSides, setHippedSides] = useState(location.state?.hippedSides || "both");
  const [leftHip, setLeftHip] = useState(true);
  const [rightHip, setRightHip] = useState(true);
  const [leftHipWidthMM, setLeftHipWidthMM] = useState("1000");
  const [rightHipWidthMM, setRightHipWidthMM] = useState("1000");
  const [leftHipWidthManual, setLeftHipWidthManual] = useState(false);
  const [rightHipWidthManual, setRightHipWidthManual] = useState(false);
  const [requestedLeftSidePitchDeg, setRequestedLeftSidePitchDeg] = useState("");
  const [requestedRightSidePitchDeg, setRequestedRightSidePitchDeg] = useState("");
  const [sideSoffitMode, setSideSoffitMode] = useState("automatic");
  const [sideSoffitControlSide, setSideSoffitControlSide] = useState("left");
  const [specifiedSideSoffitMM, setSpecifiedSideSoffitMM] = useState("");
  const activeHippedSides = isCentralBoss ? "both" : leftHip && rightHip ? "both" : leftHip ? "left" : rightHip ? "right" : "none";
  const getDefaultHipWidth = (projection) => {
  const p = Number(projection) || 0;
  if (!p) return 1000;
  return p * 0.5;
};


        // ---- react to Materials changes ----
/*const [materialsTick, setMaterialsTick] = useState(0);

useEffect(() => {
  const bump = () => setMaterialsTick((t) => t + 1);

  window.addEventListener("materials_updated", bump);
  window.addEventListener("storage", bump); // cross-tab safety

  return () => {
    window.removeEventListener("materials_updated", bump);
    window.removeEventListener("storage", bump);
  };
}, []);
*/
const [materialsVersion, setMaterialsVersion] = useState(0);

useEffect(() => {
  const handleMaterialsUpdated = () => {
    setMaterialsVersion((v) => v + 1);
  };

  window.addEventListener("materials_updated", handleMaterialsUpdated);

  return () => {
    window.removeEventListener("materials_updated", handleMaterialsUpdated);
  };
}, []);

const m = useMemo(() => withRoofFrameMaterials({frameThicknessMM},getMaterials()), [materialsVersion,frameThicknessMM]);


    // Restore saved Lean-To inputs (if any) when landing on this page
useEffect(() => {
  try {
    const raw = localStorage.getItem("leanToInputs");
    if (!raw) {
  setInputsRestored(true);
  return;
}

    const stored = JSON.parse(raw) || {};
    setLeanToFixedGlazing(stored.leanToFixedGlazing??null);
    setRoofVentQuantities(stored.roofVentQuantities??{});
    setHippedVentQuantities(stored.hippedVentQuantities??{});
    setHippedFixedGlazing(stored.hippedLeanToFixedGlazing??[]);
    setRoofVentOffsetsMM(stored.roofVentOffsetsMM??{});
    setFrameThicknessMM(Number(stored.frameThicknessMM??stored.side_frame_thickness_mm??70));
    setLeanToRafterPositionsMM(stored.leanToRafterPositionsMM??null);
    setHippedRafterPositionsMM(stored.hippedRafterPositionsMM??null);
    const saved = {...stored,...(stored.bossArrangement === 'central' ? stored.offsetBossConfiguration : {})};
    setBossArrangement(stored.bossArrangement === 'central' ? 'central' : 'offset');
    if (saved.leftHipWidthManual !== undefined) setLeftHipWidthManual(Boolean(saved.leftHipWidthManual));
    if (saved.rightHipWidthManual !== undefined) setRightHipWidthManual(Boolean(saved.rightHipWidthManual));

    // Width: prefer internalWidthMM, fall back to widthMM
    const savedWidth =
      saved.internalWidthMM ?? saved.widthMM;
    if (savedWidth !== undefined) {
      setWidth(savedWidth);
    }

    // Projection: prefer internalProjectionMM, fall back to projMM
    const savedProj =
      saved.internalProjectionMM ?? saved.projMM;
    if (savedProj !== undefined) {
      setProj(savedProj);
    }

    // Pitch
    if (saved.pitchDeg !== undefined) {
      setPitch(saved.pitchDeg);
    }

    if (
  saved.maximumFinishedHeightMM !== undefined &&
  saved.maximumFinishedHeightMM !== null
) {
  setMaximumFinishedHeightMM(
    String(saved.maximumFinishedHeightMM)
  );
}

if (saved.roofStyle) {
  setRoofStyle(saved.roofStyle);
}

if (saved.hippedSides) {
  setHippedSides(saved.hippedSides);
}

if (typeof saved.leftHip === "boolean") {
  setLeftHip(saved.leftHip);
}

if (typeof saved.rightHip === "boolean") {
  setRightHip(saved.rightHip);
}

if (saved.leftHipWidthMM !== undefined) {
  setLeftHipWidthMM(saved.leftHipWidthMM);
}

if (saved.rightHipWidthMM !== undefined) {
  setRightHipWidthMM(saved.rightHipWidthMM);
}
if (saved.requestedLeftSidePitchDeg !== undefined) {
  setRequestedLeftSidePitchDeg(
    saved.requestedLeftSidePitchDeg == null ? "" : String(saved.requestedLeftSidePitchDeg)
  );
}

if (saved.requestedRightSidePitchDeg !== undefined) {
  setRequestedRightSidePitchDeg(
    saved.requestedRightSidePitchDeg == null ? "" : String(saved.requestedRightSidePitchDeg)
  );
}
if (saved.sideSoffitMode) {
  setSideSoffitMode(saved.sideSoffitMode);
}
if (saved.sideSoffitControlSide) {
  setSideSoffitControlSide(saved.sideSoffitControlSide);
}
if (
  saved.specifiedSideSoffitMM !== undefined &&
  saved.specifiedSideSoffitMM !== null
) {
  setSpecifiedSideSoffitMM(String(saved.specifiedSideSoffitMM));
}
    // Walls: your stored shape uses left_exposed/right_exposed
if (typeof saved.left_exposed === "boolean") {
  setLeftWall(!saved.left_exposed);
} else if (typeof saved.leftWall === "boolean") {
  setLeftWall(saved.leftWall);
}

if (typeof saved.right_exposed === "boolean") {
  setRightWall(!saved.right_exposed);
} else if (typeof saved.rightWall === "boolean") {
  setRightWall(saved.rightWall);
}

if (!saved.roofStyle || saved.roofStyle === "leanTo") {
  setLeftOverhang(saved.left_overhang_mm == null ? "" : String(saved.left_overhang_mm));
  setRightOverhang(saved.right_overhang_mm == null ? "" : String(saved.right_overhang_mm));
}

// Restore per-side support depths
if (saved.leftSupportDepthMM !== undefined) {
  setLeftSupportDepthMM(
    Number(saved.leftSupportDepthMM) || 70
  );
}

if (saved.rightSupportDepthMM !== undefined) {
  setRightSupportDepthMM(
    Number(saved.rightSupportDepthMM) || 70
  );
}

if (saved.showQuote) {
  setShowQuote(true);
}
  } catch (e) {
    console.warn("Failed to restore leanToInputs", e);
  } finally {
    setInputsRestored(true);
  }
}, []);


  // Persist current Lean-To inputs, merging into any existing leanToInputs object
useEffect(() => {
  if (!inputsRestored) return;

  try {
    const raw = localStorage.getItem("leanToInputs");
    const existing = raw ? JSON.parse(raw) : {};

    const merged = {
  frameThicknessMM,side_frame_thickness_mm:frameThicknessMM,frame_on_mm:frameThicknessMM,
  ...existing,
  leanToRafterPositionsMM,
  hippedRafterPositionsMM,
  internalWidthMM:
    widthMM === "" ? undefined : Number(widthMM),
  internalProjectionMM:
    projMM === "" ? undefined : Number(projMM),

  pitchDeg,

  maximumFinishedHeightMM:
  maximumFinishedHeightMM === ""
    ? null
    : Number(maximumFinishedHeightMM),

  roofStyle,
  bossArrangement,
  offsetBossConfiguration: {leftHip,rightHip,leftHipWidthMM,rightHipWidthMM,leftHipWidthManual,rightHipWidthManual,requestedLeftSidePitchDeg,requestedRightSidePitchDeg},
  hippedSides: activeHippedSides,

  leftHip,
  rightHip,
  leftHipWidthMM,
  rightHipWidthMM,

    requestedLeftSidePitchDeg:
    requestedLeftSidePitchDeg === ""
      ? null
      : Number(requestedLeftSidePitchDeg),

  requestedRightSidePitchDeg:
    requestedRightSidePitchDeg === ""
      ? null
      : Number(requestedRightSidePitchDeg),

  sideSoffitMode,
  sideSoffitControlSide,
  specifiedSideSoffitMM:
    specifiedSideSoffitMM === ""
      ? null
      : Number(specifiedSideSoffitMM),

  left_exposed: !leftWall,
  right_exposed: !rightWall,

  leftSupportDepthMM,
  rightSupportDepthMM,
};

    localStorage.setItem("leanToInputs", JSON.stringify(normalizeBossArrangementInputs(merged)));
    window.dispatchEvent(new Event("leanToInputs_updated"));
  } catch (e) {
    console.warn("Failed to save leanToInputs", e);
  }
}, [
  inputsRestored,
  frameThicknessMM,
  leanToRafterPositionsMM,
  hippedRafterPositionsMM,
  widthMM,
  projMM,
  pitchDeg,
  maximumFinishedHeightMM,
  leftWall,
  rightWall,
  roofStyle,
  activeHippedSides,
  leftHip,
  rightHip,
  leftHipWidthMM,
  rightHipWidthMM,
  leftHipWidthManual,
  rightHipWidthManual,
  bossArrangement,
  requestedLeftSidePitchDeg,
  requestedRightSidePitchDeg,
  sideSoffitMode,
  sideSoffitControlSide,
  specifiedSideSoffitMM,
  leftSupportDepthMM,
  rightSupportDepthMM,
]);
useEffect(() => {
  const defaultHip = getDefaultHipWidth(projMM);

  if (!leftHipWidthManual) {
    setLeftHipWidthMM(String(defaultHip));
  }

  if (!rightHipWidthManual) {
    setRightHipWidthMM(String(defaultHip));
  }
}, [
  projMM,
  leftHipWidthManual,
  rightHipWidthManual,
]);

  // Reset Lean-To inputs when arriving from Welcome page with { state: { fresh: true } }
  useEffect(() => {
    if (location.state?.fresh) {
    clearActiveDesignRecord();setEditingRecord(null);
  try {
    // Clear saved inputs so the page starts at defaults
    localStorage.removeItem("leanToInputs");

localStorage.removeItem("summary_exclusions");
window.dispatchEvent(new Event("summary_exclusions_updated"));

localStorage.removeItem("summary_adjustments");
window.dispatchEvent(new Event("summary_adjustments_updated"));

        // Reset local state (blank/default form)
        setWidth("");setFrameThicknessMM(70);
        if (!location.state.roofStyle || location.state.roofStyle === "leanTo") {
          setLeftSupportDepthMM(70);
          setRightSupportDepthMM(70);
          setLeftOverhang("");
          setRightOverhang("");
        }
        setLeanToRafterPositionsMM(null);setHippedRafterPositionsMM(null);setRoofVentQuantities({});setLeanToFixedGlazing(null);setRoofVentOffsetsMM({});setHippedVentQuantities({});setHippedFixedGlazing([]);setHippedGlassBay('');
        setProj("");
        setPitch(15);
        setLeftWall(false);
        setRightWall(false);
        setRoofStyle(location.state?.roofStyle || "leanTo");
        setHippedSides(location.state?.hippedSides || "both");
        setBossArrangement("offset");
        setLeftHipWidthManual(false);
        setRightHipWidthManual(false);
        setLeftHip(true);
        setRightHip(true);
      } catch (err) {
        console.warn("Could not reset Lean-To inputs:", err);
      }

      // Clear the flag so Back/Forward doesn’t retrigger
      navigate(".", { replace: true, state: {} });
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

// ---- clear summary adjustments ----
const clearSummaryAdjustments = () => {
  localStorage.removeItem("summary_adjustments");
  window.dispatchEvent(new Event("summary_adjustments_updated"));
};

  // ---- persist helper ----
const persist = (patch) => {
  let cur = {};
  try {
    cur = JSON.parse(localStorage.getItem("leanToInputs")) || {};
  } catch {}

  const hasChanged = Object.keys(patch || {}).some(
    (key) => cur[key] !== patch[key]
  );

  const next = { ...cur, ...patch };
  localStorage.setItem("leanToInputs", JSON.stringify(normalizeBossArrangementInputs(next)));

  if (hasChanged) clearSummaryAdjustments();
};

  const [eavesOverhangMM, setEavesOverhang] = useState(150);
  const [editingCustomSoffit, setEditingCustomSoffit] = useState(false);
  const frontSoffitMode = editingCustomSoffit ? "custom" :
    eavesOverhangMM === 0 ? "none" : eavesOverhangMM === 150 ? "automatic" : "custom";
  const changeFrontSoffit = value => {
    setEavesOverhang(value === "" ? "" : Number(value));
    if (value !== "") persist({ soffit_mm: Number(value) });
  };
  const [leftOverhangMM, setLeftOverhang] = useState("");    // optional side overhangs
  const [rightOverhangMM, setRightOverhang] = useState("");
const [summaryAdjustmentTick, setSummaryAdjustmentTick] = useState(0);
  // Gutters
  const [gutterProfile, setGutterProfile] = useState("square"); // 'square' | 'round' | 'ogee'
  const [gutterOutlet,  setGutterOutlet]  = useState("left");   // 'left' | 'right' | 'center' | 'both' | 'none'
  const [gutterColor,   setGutterColor]   = useState("black");  // 'black' | 'white' | 'anthracite' | 'brown'

  // Tiles & plastics (cosmetic choices here)
  // ✅ Persist selected tile system across pages (init from localStorage)
  const [storedTileSystem, setTileSystem] = useState(() => {
    const remembered = localStorage.getItem("tl_tile_system") ?? "britmet";
    return !isAdminUser() && ['metrotile','tapco'].includes(remembered) ? 'britmet' : remembered;
  });
  const advancedTile = ['metrotile','tapco'].includes(storedTileSystem);
  const tileSystem = advancedTile && roofStyle !== 'hippedLeanTo' ? 'britmet' : storedTileSystem;
  const tileProductId = {metrotile:'metrotileShingle',tapco:'tapcoSlate'}[tileSystem] ?? tileSystem;
  const tileLabel = {britmet:'Britmet',liteslate:'LiteSlate',metrotile:'Metrotile',tapco:'Tapco'}[tileSystem];
  const [metrotileCarriageGBP, setMetrotileCarriageGBP] = useState(() => {
    try { return JSON.parse(localStorage.getItem('leanToInputs'))?.metrotileCarriageGBP ?? ''; }
    catch { return ''; }
  });
  const minTilePitchDeg = isSlateCovering(tileSystem) ? 12 : 15;
  const maximumHeightIsActive =
  maximumFinishedHeightMM !== "";

const maximumHeightPitchSolutionDeg = useMemo(() => {
  if (!maximumHeightIsActive) {
    return null;
  }

  return solveLeanToPitchForMaximumFinishedHeight({
    internalProjectionMM: num(projMM),
    maximumFinishedHeightMM:
      num(maximumFinishedHeightMM),
    ...(roofStyle === 'hippedLeanTo' ? {
      ringBeamHeightMM: Number(m.ring_beam_height_mm ?? 40),
      rafterDepthMM: Number(m.wallplate_height_mm ?? 220),
    } : {}),
  });
}, [
  maximumHeightIsActive,
  projMM,
  maximumFinishedHeightMM,
  roofStyle,
  m,
]);

const maximumHeightIsImpossible =
  maximumHeightIsActive &&
  maximumHeightPitchSolutionDeg === null;

useEffect(() => {
  if (
    !maximumHeightIsActive ||
    maximumHeightPitchSolutionDeg === null
  ) {
    return;
  }

  // Round downward so the finished roof cannot
  // accidentally exceed the entered restriction.
  const restrictedPitchDeg =
    Math.floor(
      (maximumHeightPitchSolutionDeg + 0.000001) * 10
    ) / 10;

  if (
    Number(pitchDeg) !== restrictedPitchDeg
  ) {
    setPitch(restrictedPitchDeg);

    persist({
      pitchDeg: restrictedPitchDeg,
      pitch: restrictedPitchDeg,
      maximumFinishedHeightMM:
        Number(maximumFinishedHeightMM),
    });
  }
}, [
  maximumHeightIsActive,
  maximumHeightPitchSolutionDeg,
  maximumFinishedHeightMM,
  pitchDeg,
]);


const centralDesignInputs = {roofStyle,bossArrangement,widthMM:num(widthMM),projMM:num(projMM),pitchDeg:num(pitchDeg,15),
  soffit_mm:num(eavesOverhangMM,150),sideSoffitMode,sideSoffitControlSide,specifiedSideSoffitMM};
const centralDesign = isCentralBoss ? buildCentralBossDesign({inputs:centralDesignInputs,materials:m}) : null;
const hippedGeometryInputs = {
        hippedRafterPositionsMM,
        hippedVentQuantities,
        widthMM: num(widthMM),
        projectionMM: num(projMM),
        pitchDeg: num(pitchDeg, 15),
        soffitDepthMM: num(eavesOverhangMM),
        materials: m,

        bossArrangement,
        hippedSides: activeHippedSides,
        leftHipWidthMM: num(leftHipWidthMM, 1000),
        rightHipWidthMM: num(rightHipWidthMM, 1000),

        requestedLeftSidePitchDeg:
  requestedLeftSidePitchDeg === ""
    ? null
    : Number(requestedLeftSidePitchDeg),

        requestedRightSidePitchDeg:
  requestedRightSidePitchDeg === ""
    ? null
    : Number(requestedRightSidePitchDeg),

        sideSoffitMode,
        sideSoffitControlSide,
        specifiedSideSoffitMM:
          specifiedSideSoffitMM === ""
            ? null
            : Number(specifiedSideSoffitMM),

        requestedLeftSidePitchDeg:
  requestedLeftSidePitchDeg === ""
    ? null
    : Number(requestedLeftSidePitchDeg),

requestedRightSidePitchDeg:
  requestedRightSidePitchDeg === ""
    ? null
    : Number(requestedRightSidePitchDeg),

        leftWall,
        rightWall,
        leftOverhangMM: num(leftOverhangMM, 0),
        rightOverhangMM: num(rightOverhangMM, 0),
};
const hippedGeom = roofStyle === "hippedLeanTo"
  ? calculateHippedLeanToGeometry({...hippedGeometryInputs,hippedLeanToFixedGlazing})
  : null;

const leftSidePitchDeg =
  (isCentralBoss ? centralDesign?.sidePitchDeg : hippedGeom?.leftSidePitchDeg) ?? 0;

const rightSidePitchDeg =
  (isCentralBoss ? centralDesign?.sidePitchDeg : hippedGeom?.rightSidePitchDeg) ?? 0;

const leftHipPitchTooLow =
  roofStyle === "hippedLeanTo" &&
  leftHip &&
  leftSidePitchDeg > 0 &&
  leftSidePitchDeg < minTilePitchDeg;

const rightHipPitchTooLow =
  roofStyle === "hippedLeanTo" &&
  rightHip &&
  rightSidePitchDeg > 0 &&
  rightSidePitchDeg < minTilePitchDeg;

  const [tileColor, setTileColor] = useState(() => {
    try { return JSON.parse(localStorage.getItem('leanToInputs'))?.tile_color ?? 'Titanium'; }
    catch { return 'Titanium'; }
  });
  const [plasticsColor, setPlasticsColor] = useState("White");

  // Exposed sides (persisted via leanToInputs; also synced with wall checkboxes)
  const [leftSideExposed, setLeftSideExposed] = useState(() => {
    const stored = localStorage.getItem("leanToInputs");
    if (!stored) return true;
    try {
      const parsed = JSON.parse(stored);
      return parsed.left_exposed ?? true;   // legacy key
    } catch {
      return true;
    }
  });
  const [rightSideExposed, setRightSideExposed] = useState(() => {
    const stored = localStorage.getItem("leanToInputs");
    if (!stored) return true;
    try {
      const parsed = JSON.parse(stored);
      return parsed.right_exposed ?? true;  // legacy key
    } catch {
      return true;
    }
  });

  // Quote UI
  const [showQuote, setShowQuote] = useState(false);
  const [quoteInputsExpanded, setQuoteInputsExpanded] = useState(false);
  const [quoteRef, setQuoteRef] = useState("");
  const [deliveryPostcode, setDeliveryPostcode] = useState("");
  const [deliveryDistanceMiles, setDeliveryDistanceMiles] = useState(0);
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliveryError, setDeliveryError] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(() => {
  const current = getCurrentCustomer();
  return current?.id || "retail";
});

const [customers, setCustomers] = useState([]);

useEffect(() => {
  let alive = true;

  async function loadCustomers() {
    const loadedCustomers = await getCustomers();

    if (alive) {
      setCustomers(Array.isArray(loadedCustomers) ? loadedCustomers : []);
    }
  }

  loadCustomers();

  window.addEventListener("quoteapp_customers_updated", loadCustomers);

  return () => {
    alive = false;
    window.removeEventListener("quoteapp_customers_updated", loadCustomers);
  };
}, []);
const isAdmin = isAdminUser();
const tradeGlazing = isTradeUser() && roofStyle === "leanTo";
const widthOutsideTradeRange = roofStyle === "leanTo" && outsideSizeRange(widthMM, 1000, 15000);
const projectionOutsideTradeRange = roofStyle === "leanTo" && outsideSizeRange(projMM, 1000, 4000);
const outsideTradeRange = widthOutsideTradeRange || projectionOutsideTradeRange;
const tradeSizeBlocked = !isAdmin && outsideTradeRange;
const selectedCustomer =
  selectedCustomerId !== "retail"
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null;
    const discountPct = selectedCustomer
  ? Number(selectedCustomer.discountPct || 0)
  : 0;
  const tileColours = tileColoursFor(tileProductId, tileSystem === 'britmet' && tileColor === 'Smoked Oak' ? tileColor : undefined);
  useEffect(() => {
    if (!tileColours.includes(tileColor)) setTileColor(tileColours[0]);
  }, [tileSystem, tileColor]);

  // ✅ Save tile system whenever it changes
  useEffect(() => {
    localStorage.setItem("tl_tile_system", String(tileSystem).toLowerCase());
  }, [tileSystem]);

  const loadSummaryExclusions = () => {
  try {
    return JSON.parse(localStorage.getItem("summary_exclusions") || "{}");
  } catch {
    return {};
  }
};
const loadSummaryExclusionValues = () => {
  try {
    return JSON.parse(localStorage.getItem("summary_exclusion_values") || "{}");
  } catch {
    return {};
  }
};

const loadSummaryAdjustmentValues = () => {
  try {
    return JSON.parse(localStorage.getItem("summary_adjustment_values") || "{}");
  } catch {
    return {};
  }
};
useEffect(() => {
  const handleSummaryAdjustmentsUpdated = () => {
    setSummaryAdjustmentTick((v) => v + 1);
  };

  window.addEventListener(
    "summary_adjustments_updated",
    handleSummaryAdjustmentsUpdated
  );

  return () => {
    window.removeEventListener(
      "summary_adjustments_updated",
      handleSummaryAdjustmentsUpdated
    );
  };
}, []);

  // ——— Persist to match the rest of the app ———
const persistInputs = (opts = {}) => {
  let manualFixedGlazingNet;
  try { manualFixedGlazingNet=JSON.parse(localStorage.getItem('leanToInputs')||'{}')?.manualFixedGlazingNet; } catch {}

  const payload = {
  leanToFixedGlazing:roofStyle==='leanTo'?leanToFixedGlazing:null,
  roofVentQuantities:roofStyle==='leanTo'?roofVentQuantities:null,
  hippedVentQuantities:roofStyle==='hippedLeanTo'?hippedVentQuantities:null,
  hippedLeanToFixedGlazing:roofStyle==='hippedLeanTo'?hippedLeanToFixedGlazing:null,
  roofVentOffsetsMM:roofStyle==='leanTo'?roofVentOffsetsMM:null,
  roofWindowVents:ventPricing.count||null,
  ventSpec:ventPricing.specification||null,
  customerSuppliesVents,
  frameThicknessMM,side_frame_thickness_mm:frameThicknessMM,frame_on_mm:frameThicknessMM,
  summaryAddedItems: readSummaryAddedItems(),
  summaryPricingState: readSummaryPricingState(),
  leanToRafterPositionsMM,
  hippedRafterPositionsMM,

    // core sizes
    internalWidthMM: widthMM === "" ? null : Number(widthMM),
    internalProjectionMM: projMM === "" ? null : Number(projMM),
    pitchDeg: Number(pitchDeg),
    maximumFinishedHeightMM:
  maximumFinishedHeightMM === ""
    ? null
    : Number(maximumFinishedHeightMM),
    selectedCustomerId,
    roofStyle,
    bossArrangement,
  offsetBossConfiguration: {leftHip,rightHip,leftHipWidthMM,rightHipWidthMM,leftHipWidthManual,rightHipWidthManual,requestedLeftSidePitchDeg,requestedRightSidePitchDeg},
    hippedSides: activeHippedSides,
    leftHip,
    rightHip,

    leftHipWidthMM: Number(leftHipWidthMM || 0),
    rightHipWidthMM: Number(rightHipWidthMM || 0),

    requestedLeftSidePitchDeg:
  requestedLeftSidePitchDeg === ""
    ? null
    : Number(requestedLeftSidePitchDeg),

requestedRightSidePitchDeg:
  requestedRightSidePitchDeg === ""
    ? null
    : Number(requestedRightSidePitchDeg),

    sideSoffitMode,
    sideSoffitControlSide,
    specifiedSideSoffitMM:
      specifiedSideSoffitMM === ""
        ? null
        : Number(specifiedSideSoffitMM),


    // customer / reference
    quoteRef,
    customerName: selectedCustomerId === "retail" ? "Retail" : selectedCustomer?.name || "",
    discountPct,

    // fascia/soffit + overhangs
    soffit_mm: Number(eavesOverhangMM),
    left_overhang_mm: Number(leftOverhangMM || 0),
    right_overhang_mm: Number(rightOverhangMM || 0),

    // exposed/wall flags — store with legacy keys for compatibility
    left_exposed: leftSideExposed,
    right_exposed: rightSideExposed,

    // per-side support depths
    leftSupportDepthMM: Number(leftSupportDepthMM || 70),

    rightSupportDepthMM: Number(rightSupportDepthMM || 70),

    // defaults other pages expect
    gauge_mm: 250,
    tile_cover_w_mm: m.tile_britmet_cover_w_mm ?? 1231,
    eaves_overhang_mm: 50,
    plastics_finish:
      String(plasticsColor).toLowerCase() === "white" ? "white" : "foiled",
    vent_method: "factory",
    fascia_lip_mm: m.fascia_lip_mm ?? 25,

   

    // gutters
    gutter_profile: gutterProfile,
    gutter_outlet: gutterOutlet,
    gutter_color: gutterColor,

    // cosmetic choices
tile_system: tileSystem,
tile_color: tileColor,
metrotileCarriageGBP,
plastics_color: plasticsColor,

// delivery
deliveryPostcode: opts.deliveryPostcode ?? deliveryPostcode,
deliveryDistanceMiles:
  opts.deliveryDistanceMiles ?? Number(deliveryDistanceMiles || 0),

// NEW: whether the quote/plan panel is currently shown
showQuote: opts.overrideShowQuote ?? showQuote,
manualFixedGlazingNet,
  };

  localStorage.setItem("leanToInputs", JSON.stringify(normalizeBossArrangementInputs(payload)));
  window.dispatchEvent(new Event("leanToInputs_updated"));
};


  // LOAD once on mount
  useEffect(() => {
    try {
      const s = localStorage.getItem("leanToInputs");
      if (s) {
        const q = JSON.parse(s);
        setFrameThicknessMM(Number(q.frameThicknessMM??q.side_frame_thickness_mm??70));
        setLeanToRafterPositionsMM(q.leanToRafterPositionsMM??null);
        setHippedRafterPositionsMM(q.hippedRafterPositionsMM??null);

        // core sizes
        if (q.internalWidthMM != null)      setWidth(String(Number(q.internalWidthMM)));
        if (q.internalProjectionMM != null) setProj(String(Number(q.internalProjectionMM)));
        if (q.pitchDeg != null)             setPitch(Number(q.pitchDeg));
        if (q.maximumFinishedHeightMM != null) {
  setMaximumFinishedHeightMM(
    String(q.maximumFinishedHeightMM)
  );
}
        if (q.soffit_mm != null) setEavesOverhang(Number(q.soffit_mm));
        setEditingCustomSoffit(false);
        if (q.left_overhang_mm != null)     setLeftOverhang(String(q.left_overhang_mm));
        if (q.right_overhang_mm != null)    setRightOverhang(String(q.right_overhang_mm));

// walls — prefer new keys, fall back to legacy exposed flags
if ("left_wall_present" in q) {
  setLeftWall(!!q.left_wall_present);
} else if ("left_exposed" in q) {
  setLeftWall(!q.left_exposed);
}

if ("right_wall_present" in q) {
  setRightWall(!!q.right_wall_present);
} else if ("right_exposed" in q) {
  setRightWall(!q.right_exposed);
}

if (q.leftSupportDepthMM != null) {
  setLeftSupportDepthMM(
    Number(q.leftSupportDepthMM) || 70
  );
}

if (q.rightSupportDepthMM != null) {
  setRightSupportDepthMM(
    Number(q.rightSupportDepthMM) || 70
  );
}

// gutters
if (q.gutter_profile) setGutterProfile(String(q.gutter_profile));
if (q.gutter_outlet) setGutterOutlet(String(q.gutter_outlet));
if (q.gutter_color) setGutterColor(String(q.gutter_color));

// cosmetics
if (q.tile_system ?? q.tileSystem) setTileSystem(String(q.tile_system ?? q.tileSystem));
setMetrotileCarriageGBP(q.metrotileCarriageGBP ?? '');
if (q.tile_color ?? q.tileColor) setTileColor(String(q.tile_color ?? q.tileColor));
if (q.plastics_color) setPlasticsColor(String(q.plastics_color));

// customer
if (q.selectedCustomerId) {
  setSelectedCustomerId(String(q.selectedCustomerId));
}
if (q.quoteRef) setQuoteRef(String(q.quoteRef));

// delivery
if (q.deliveryPostcode) {
  setDeliveryPostcode(String(q.deliveryPostcode));
}

if (q.deliveryDistanceMiles != null) {
  setDeliveryDistanceMiles(Number(q.deliveryDistanceMiles || 0));
}
      }
    } catch (e) {
      console.warn("Failed to load leanToInputs", e);
    }

    // If a subpage asked us to show the quote on return
    if (localStorage.getItem("auto_show_quote") === "1") {
      setShowQuote(true);
      localStorage.removeItem("auto_show_quote");
    }
  }, []);

  // Keep exposed-side flags in sync with the “wall present?” checkboxes
  useEffect(() => {
    setLeftSideExposed(!leftWall);
    setRightSideExposed(!rightWall);
  }, [leftWall, rightWall]);

// ===============================
// SINGLE SOURCE OF TRUTH TOTALS
// (same pipeline as Summary)
// ===============================

const exclusions = useMemo(() => ({}), []); // Landing = no exclusions (customer-facing)

const ventLayoutInputs={roofStyle,roofVentQuantities,roofVentOffsetsMM,widthMM,projMM,pitchDeg,leanToRafterPositionsMM,leanToFixedGlazing};
const ventLayout=buildLeanToVentLayout(ventLayoutInputs,m);
const hippedVentLayout=buildHippedLeanToVentLayout(hippedGeom,roofStyle==='hippedLeanTo'?hippedVentQuantities:null);
const storeHippedVents = quantities => {
  const design=calculateHippedLeanToGeometry({...hippedGeometryInputs,
    hippedVentQuantities:quantities,hippedLeanToFixedGlazing}).fixedGlazing;
  if(design?.error){
    const message='That vent layout conflicts with a fixed unit.';
    setHippedGlassMessage(message);
    return message;
  }
  setHippedGlassMessage('');
  setHippedVentQuantities(quantities);
  const stored = JSON.parse(localStorage.getItem('leanToInputs') || '{}');
  localStorage.setItem('leanToInputs', JSON.stringify({ ...stored, hippedVentQuantities: quantities }));
};
const positionHippedFrontVent = (index, centre) => {
  const next = {
    ...hippedVentQuantities,
    frontCentresMM: { ...hippedVentQuantities.frontCentresMM, [index]: centre },
  };
  const { errors } = buildHippedLeanToVentLayout(hippedGeom, next);
  return errors.length ? errors.join(' ') : storeHippedVents(next) ?? '';
};
const positionHippedSideVent = (facet,index,centre) => {
  const centres=hippedVentLayout.openings.filter(vent=>vent.facet===facet)
    .map((vent,i)=>i===index?centre:vent.centreMM);
  const next={...hippedVentQuantities,sideCentresMM:{...hippedVentQuantities.sideCentresMM,[facet]:centres}};
  const {errors}=buildHippedLeanToVentLayout(hippedGeom,next);
  if(!errors.length)storeHippedVents(next);
};
const proposedVentCentre=(id,centre)=>{
  const {rafters,...settings}=roofVentOffsetsMM;
  return {...settings,centres:{...settings.centres,[id]:centre}};
};
const layoutWithVentSettings=settings=>buildLeanToVentLayout({...ventLayoutInputs,roofVentOffsetsMM:settings},m);
const canMoveVent=(id,delta)=>{
  const vent=ventLayout.openings.find(item=>item.id===id);
  const candidate=layoutWithVentSettings(proposedVentCentre(id,vent.centreMM+delta));
  return !candidate.error&&!candidate.fixedGlazingError;
};
const storeRoofVents=(quantities,offsets)=>{
  setRoofVentQuantities(quantities);
  setRoofVentOffsetsMM(offsets);
  const stored=JSON.parse(localStorage.getItem('leanToInputs')||'{}');
  localStorage.setItem('leanToInputs',JSON.stringify({...stored,roofVentQuantities:quantities,roofVentOffsetsMM:offsets}));
};
const positionVent = (id, centre) => {
  const settings = proposedVentCentre(id, centre);
  const candidate = layoutWithVentSettings(settings);
  const error = candidate.error ?? candidate.fixedGlazingError;
  if (!error) storeRoofVents(roofVentQuantities, settings);
  return error;
};
const totalsInput = useMemo(
  () => ({
    frameThicknessMM,side_frame_thickness_mm:frameThicknessMM,frame_on_mm:frameThicknessMM,
    roofVentQuantities,
    hippedVentQuantities,
    hippedLeanToFixedGlazing,
    roofVentOffsetsMM,
    leanToRafterPositionsMM,
  hippedRafterPositionsMM,
    roofStyle,
    bossArrangement,
  offsetBossConfiguration: {leftHip,rightHip,leftHipWidthMM,rightHipWidthMM,leftHipWidthManual,rightHipWidthManual,requestedLeftSidePitchDeg,requestedRightSidePitchDeg},
    hippedSides: activeHippedSides,
    leftHip,
    rightHip,
    leftHipWidthMM: num(leftHipWidthMM, 0),
    rightHipWidthMM: num(rightHipWidthMM, 0),
    requestedLeftSidePitchDeg:
      requestedLeftSidePitchDeg === ""
        ? null
        : num(requestedLeftSidePitchDeg, 0),
    requestedRightSidePitchDeg:
      requestedRightSidePitchDeg === ""
        ? null
        : num(requestedRightSidePitchDeg, 0),

    sideSoffitMode,
    sideSoffitControlSide,
    specifiedSideSoffitMM:
      specifiedSideSoffitMM === ""
        ? null
        : num(specifiedSideSoffitMM, 0),

    leanToFixedGlazing: roofStyle === "leanTo" ? leanToFixedGlazing : null,
    widthMM: num(widthMM, 0),
    projMM: num(projMM, 0),
    pitchDeg: num(pitchDeg, 15),

    leftWall,
    rightWall,

    eavesOverhangMM: num(eavesOverhangMM, 150),
    soffit_mm: num(eavesOverhangMM, 150),
    leftOverhangMM: num(leftOverhangMM, 0),
    rightOverhangMM: num(rightOverhangMM, 0),

    tileSystem,
    tile_system: tileSystem,
    metrotileCarriageGBP,
    plasticsColor,
    gutterProfile,
    gutterOutlet,
    gutterColor,
  }),
  [frameThicknessMM, hippedLeanToFixedGlazing, leanToFixedGlazing, roofVentQuantities, roofVentOffsetsMM, hippedVentQuantities,
    leanToRafterPositionsMM,
  hippedRafterPositionsMM,
    roofStyle,
    activeHippedSides,
    leftHip,
    rightHip,
    leftHipWidthMM,
    rightHipWidthMM,
    leftHipWidthManual,
    rightHipWidthManual,
    bossArrangement,
    requestedLeftSidePitchDeg,
    requestedRightSidePitchDeg,
    sideSoffitMode,
    sideSoffitControlSide,
    specifiedSideSoffitMM,
    widthMM,
    projMM,
    pitchDeg,
    leftWall,
    rightWall,
    eavesOverhangMM,
    leftOverhangMM,
    rightOverhangMM,
    tileSystem,
    metrotileCarriageGBP,
    plasticsColor,
    gutterProfile,
    gutterOutlet,
    gutterColor,
  ]
);

/*const t = useMemo(
  () => buildLeanToTotals(totalsInput, exclusions),
  [totalsInput, exclusions]
);
*/
const summaryExclusions = loadSummaryExclusions();
let summaryQuantityAdjustments = {};
try { summaryQuantityAdjustments = JSON.parse(localStorage.getItem("summary_adjustments") || "{}"); } catch (_) { /* use base quantities */ }
let savedSummaryInputs = {};
try { savedSummaryInputs = JSON.parse(localStorage.getItem("leanToInputs") || "{}"); } catch (_) { /* use current design */ }
const summaryMaterials = buildSummaryMaterialsModel({
  inputs: { ...savedSummaryInputs, ...totalsInput }, materials: m, exclusions: summaryExclusions,
  adjustments: summaryQuantityAdjustments, addedItems: readSummaryAddedItems(),
});
const centralPricingReady = !isCentralBoss || (Boolean(summaryMaterials.centralTrussCosts?.pricingReady) && Boolean(centralDesign?.valid) && Boolean(summaryMaterials.tileOrderIntegration?.applied || !['britmet','metrotile'].includes(tileSystem)));
const coveringPricingError = ventLayout.error || hippedVentLayout.errors.join(" ") || summaryMaterials.coveringPricingErrors?.join(" ");
const universalMaterialsCostForPricing = summaryMaterials.materialsCostForPricing;

const activeRoofVents=roofStyle==='leanTo'?roofVentQuantities:hippedVentQuantitiesByProduct(hippedVentQuantities);
const customerSuppliesVents=readCustomerVentSupply();
const ventPricing=useMemo(()=>calculateRoofVentPricing(activeRoofVents,m,pitchDeg,customerSuppliesVents),[activeRoofVents,m,pitchDeg,customerSuppliesVents]);
const leanToManufactureGeom = useMemo(
  () =>
    computeLeanToManufactureGeometry({
      internalProjectionMM: num(projMM),
      pitchDeg: num(pitchDeg, 15),
      soffitDepthMM: num(eavesOverhangMM, 150),
      frameThicknessMM:
        num(m.side_frame_thickness_mm, 70),
    }),
  [
    projMM,
    pitchDeg,
    eavesOverhangMM,
    m,
  ]
);

const fixedGlazing=roofStyle==='leanTo'?buildLeanToFixedGlazing({
 inputs:{widthMM,projMM,leanToRafterPositionsMM,leanToFixedGlazing},materials:m,geometry:leanToManufactureGeom,vents:ventLayout,
}):summaryMaterials.hippedFixedGlazing??{};
const fixedGlazingPricing = roofStyle==='hippedLeanTo'?calculateHippedLeanToFixedGlazing(fixedGlazing,m,savedSummaryInputs.manualFixedGlazingNet,plasticsColor):calculateLeanToFixedGlazing(
  fixedGlazing, leanToManufactureGeom, m, savedSummaryInputs.manualFixedGlazingNet, plasticsColor
);
const pricing = useMemo(() => {
  const labourConfig = getLabourPricingConfig();

  const labour=computeRoofLabour({widthMM,projectionMM:projMM,roofStyle:totalsInput.roofStyle||roofStyle,config:labourConfig,overrideDays:savedSummaryInputs.labourDaysOverride});
  const deliveryConfig = getDeliveryPricingConfig();

const deliveryMilesForPricing =
  Number(deliveryDistanceMiles || 0) ||
  Number(selectedCustomer?.defaultDeliveryMilesOneWay || 0);

const deliveryResult = computeDeliveryPricing(
  deliveryMilesForPricing,
  deliveryConfig
);

const markupConfig = getMarkupPricingConfig();
console.log("DO_PRICE_DEBUG", {
  selectedCustomerId,
  selectedCustomer,
  discountPct,
  materialsCostForPricing: universalMaterialsCostForPricing,
  deliveryDistanceMiles,
});
const benchmark=isSlateCovering(tileSystem)?buildSummaryMaterialsModel({inputs:britmetBenchmarkInputs({...savedSummaryInputs,...totalsInput}),materials:m,exclusions:summaryExclusions,adjustments:summaryQuantityAdjustments,addedItems:readSummaryAddedItems()}):null;
return priceLeanToRoof(
  universalMaterialsCostForPricing,
  {
    ...m,
    profit_pct: markupConfig.profitPct,
  },
  {
  ...(benchmark?{britmetMaterialsCost:benchmark.materialsCostForPricing}:{}),
  labourCost: labour.labourCost,
  deliveryCost: deliveryResult.deliveryCost,
  discountPct,
}
,savedSummaryInputs.manualFixedGlazingNet,ventPricing,fixedGlazingPricing);
}, [
  ventPricing,
  fixedGlazingPricing,
  universalMaterialsCostForPricing,
  summaryAdjustmentTick,
  savedSummaryInputs.manualFixedGlazingNet,
  m,
  widthMM,
  projMM,
  tileSystem,
  deliveryDistanceMiles,
  discountPct,
  selectedCustomer,
]);
/*console.log("PRICING_COMPARE", {
  page: "LeanToLanding",
  materialsCostForPricing: quoteBase?.materialsCostForPricing,
  delivery_flat: m?.delivery_flat,
  profit_pct: m?.profit_pct,
  vat_rate: m?.vat_rate,
  net: pricing?.net,
  vat: pricing?.vat,
  gross: pricing?.gross,

  // geometry + options that MUST match Summary
  widthMM: totalsInput?.widthMM,
  projMM: totalsInput?.projMM,
  pitchDeg: totalsInput?.pitchDeg,
  leftWall: totalsInput?.leftWall,
  rightWall: totalsInput?.rightWall,
  eavesOverhangMM: totalsInput?.eavesOverhangMM,
  leftOverhangMM: totalsInput?.leftOverhangMM,
  rightOverhangMM: totalsInput?.rightOverhangMM,
  tileSystem: totalsInput?.tileSystem,
  gutterProfile: totalsInput?.gutterProfile,
  gutterOutlet: totalsInput?.gutterOutlet,
  gutterColor: totalsInput?.gutterColor,
});
*/

  // ❌ Do NOT auto-save on every input change – it wipes leanToInputs when revisiting the page
/*
useEffect(() => {
  persistInputs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [
  widthMM, projMM, pitchDeg,
  leftWall, rightWall,
  eavesOverhangMM, leftOverhangMM, rightOverhangMM,
  gutterProfile, gutterOutlet, gutterColor,
  tileSystem, tileColor, plasticsColor,
]);
*/


// ——— Derived external sizes ———
const extWidthMM = useMemo(() => {
  const iw = num(widthMM);

  const defaultSupportDepthMM =
    num(m.side_frame_thickness_mm ?? 70);

  const fasciaLipMM =
    num(m.fascia_lip_mm ?? 25);

  const leftSupport =
    resolveEdgeSupport({
      type: leftWall ? "wall" : "frame",
      depthMM: leftSupportDepthMM,
      defaultDepthMM: defaultSupportDepthMM,
    });

  const rightSupport =
    resolveEdgeSupport({
      type: rightWall ? "wall" : "frame",
      depthMM: rightSupportDepthMM,
      defaultDepthMM: defaultSupportDepthMM,
    });

  const resolved =
    resolveTwoSidedExternalWidth({
      internalWidthMM: iw,

      leftSupport,
      rightSupport,

      leftOverhangMM:
        num(leftOverhangMM, 0),

      rightOverhangMM:
        num(rightOverhangMM, 0),

      fasciaLipMM,
    });

  return resolved.externalWidthMM;
}, [
  widthMM,
  leftWall,
  rightWall,
  leftOverhangMM,
  rightOverhangMM,
  leftSupportDepthMM,
  rightSupportDepthMM,
  m,
]);



  const extProjectionMM = useMemo(() => {
    const ip      = num(projMM);
    const soff    = num(eavesOverhangMM);
    const frameOn = num(m.frame_on_mm ?? 70);
    return ip + soff + frameOn;
  }, [projMM, eavesOverhangMM, m]);

  const theta = (num(pitchDeg) * Math.PI) / 180;
  const slopeMM = extProjectionMM / Math.cos(theta);
  const riseMM = extProjectionMM * Math.tan(theta);

const externalFinishedHeightMM = roofStyle === 'hippedLeanTo'
  ? hippedGeom?.finishedRoofHeightMM ?? 0
  : leanToManufactureGeom.calculatedMaximumFinishedHeightMM;

  // ——— Minimal BOMs ———

  const tilesBom = useMemo(() => {
    // If LiteSlate selected, use the LiteSlate calculator
    if (String(tileSystem).toLowerCase() === "liteslate" && typeof computeLiteSlateLeanTo === "function") {
      return computeLiteSlateLeanTo(
        {
          run_mm: extWidthMM,
          projection_mm: extProjectionMM,
          pitch_deg: pitchDeg,
        },
        m
      );
    }

    // Default: Britmet tiles & laths calculator
    return computeTilesLathsBOM(
      {
        run_mm: extWidthMM,
        // projection_mm: extProjectionMM, // ❌ keep omitted to avoid double-deriving
        slope_mm: slopeMM,                 // ✅ use single slope basis
        pitch_deg: pitchDeg,
        eaves_overhang_mm: 50,
        leftSide: leftSideExposed ? "exposed" : "wall",
        rightSide: rightSideExposed ? "exposed" : "wall",
        waste_pct: 5,
        gauge_mm: m.tile_britmet_gauge_mm ?? 250,
        cover_width_mm: m.tile_britmet_cover_w_mm ?? 1231,
      },
      m
    );
  }, [
    tileSystem,
    extWidthMM,
    extProjectionMM,
    slopeMM,
    pitchDeg,
    leftSideExposed,
    rightSideExposed,
    m,
  ]);

  /*const plastics = useMemo(
  () =>
    computeFasciaSoffitLeanTo(
      {
        run_mm: extWidthMM,
        pitch_deg: pitchDeg,
        soffit_requested_mm: eavesOverhangMM,
        slope_mm: slopeMM,
        projection_mm: extProjectionMM,

        // old names (if fasciaSoffitCalc ever used them)
        leftSideExposed,
        rightSideExposed,

        // 👇 names fasciaSoffitCalc *does* read
        left_exposed: leftSideExposed,
        right_exposed: rightSideExposed,

        // pricing band: white vs foiled
        finish:
          String(plasticsColor).toLowerCase() === "white"
            ? "white"
            : "foiled",

        // NEW: actual visible colour name for labels
        plastics_color: plasticsColor,

        vent_method: "factory",
      },
      m
    ),
  [
    extWidthMM,
    pitchDeg,
    eavesOverhangMM,
    leftSideExposed,
    rightSideExposed,
    slopeMM,
    extProjectionMM,
    plasticsColor,
    m,
  ]
);

  const gutters = useMemo(
    () =>
      computeGuttersLeanTo(
        {
          run_mm: extWidthMM,
          profile: gutterProfile,
          outlet: gutterOutlet,
          color: gutterColor,
        },
        m
      ),
    [extWidthMM, gutterProfile, gutterOutlet, gutterColor, m]
  );

  // ✅ Edge trims (dry verge etc.) — works for Britmet & LiteSlate
  const edgeTrims = useMemo(() => {
    return computeEdgeTrimsLeanTo(
      {
        ext_width_mm: extWidthMM,
        ext_projection_mm: extProjectionMM,
        pitch_deg: pitchDeg,
        // slope_mm: slopeMM, // optional

        leftSide: leftSideExposed ? "exposed" : "wall",
        rightSide: rightSideExposed ? "exposed" : "wall",
        tileSystem: String(tileSystem).toLowerCase(),
        finish: String(plasticsColor).toLowerCase() === "white" ? "white" : "foiled",
      },
      m
    );
  }, [extWidthMM, extProjectionMM, pitchDeg, leftSideExposed, rightSideExposed, tileSystem, plasticsColor, m]);
*/
// --- Build a tile total hint for misc (so tile screws use real tile count) ---
const tilesLineForHint =
  (tilesBom?.lines || []).find(r =>
    /tiles/i.test(String(r.key || r.label || ""))) || null;

const tilesTotalHintRaw =
  tilesBom?.derived?.tiles_total ??
  tilesLineForHint?.qty ??
  tilesLineForHint?.qtyDisplay;

const tilesTotalHint = Number(tilesTotalHintRaw);

// --- Compute Misc (breather, slab, SuperQuilt, fixings etc.) ---
/*
const misc = React.useMemo(() => {
  return computeMiscLeanTo(
    {
      tile_system: tileSystem,          // "britmet" or "liteslate"
      pitchDeg,                         // lets misc pick LiteSlate density bands
      internalWidthMM: Number(widthMM) || 0,
      internalProjectionMM: Number(projMM) || 0,
      tiles_total_hint: Number.isFinite(tilesTotalHint) ? tilesTotalHint : undefined,
    },
    m
  );
  
}, [tileSystem, pitchDeg, widthMM, projMM, tilesTotalHint, m]);
*/

// Can we generate a quote yet?

const changeFixedGlazing=value=>{
 setLeanToFixedGlazing(value);
 persist({leanToFixedGlazing:value});
};
const fixedGlazingLayoutWith=settings=>buildLeanToVentLayout({...ventLayoutInputs,leanToFixedGlazing:settings},m);
const nextLeanToGlassInBay=centreMM=>{
 const centresMM=[...(fixedGlazing.openings??[]).map(opening=>opening.centreMM),centreMM];
 return {...fixedGlazingDefaults,...leanToFixedGlazing,bay:undefined,rafters:undefined,quantity:centresMM.length,centresMM};
};
const canPickLeanToGlassBay=centreMM=>{
 const layout=fixedGlazingLayoutWith(nextLeanToGlassInBay(centreMM));
 return !layout.error&&!layout.fixedGlazingError;
};
const movedFixedGlazing=(index,delta)=>({
 ...leanToFixedGlazing,bay:undefined,rafters:undefined,quantity:fixedGlazing.openings.length,
 centresMM:fixedGlazing.openings.map((opening,i)=>opening.centreMM+(i===index?delta:0)),
});
const canMoveFixedGlazing=(index,delta)=>{
 const candidate=fixedGlazingLayoutWith(movedFixedGlazing(index,delta));
 return !candidate.error&&!candidate.fixedGlazingError;
};
const moveFixedGlazing=(index,delta)=>{
 if(canMoveFixedGlazing(index,delta))changeFixedGlazing(movedFixedGlazing(index,delta));
};
const hasLeanToPlan = Number(widthMM)>0&&Number(projMM)>0;
const availableLeanToGlassBays = roofStyle==='leanTo'&&hasLeanToPlan
 ? fixedGlazing.bays.filter(bay=>canPickLeanToGlassBay((bay.left+bay.right)/2)) : [];
const selectedLeanToGlassBay = availableLeanToGlassBays.find(bay=>String((bay.left+bay.right)/2)===leanToGlassBay);
const missingWidth = !Number(widthMM);
const missingProjection = !Number(projMM);
const missingPostcode = !isAdmin && !String(deliveryPostcode || "").trim();

const hasDeliveryPostcode = !missingPostcode;

const hippedDesignErrors = validateTradeHippedDesign({
  roofStyle,widthMM,projMM,bossArrangement,leftHip,rightHip,leftHipWidthMM,rightHipWidthMM,
  requestedLeftSidePitchDeg,requestedRightSidePitchDeg,
  resolvedLeftHipWidthMM:hippedGeom?.leftPitchDerivedHipWidthMM,
  resolvedRightHipWidthMM:hippedGeom?.rightPitchDerivedHipWidthMM,
});
const showDesignError = hippedDesignErrors.length > 0 && (showQuote || quoteError || (widthMM !== "" && projMM !== ""));
const showQuoteResult = showQuote && !tradeSizeBlocked && !ventPricing.error && !fixedGlazingPricing.error && !coveringPricingError && summaryMaterials.leanToRafterLayout?.valid!==false&&hippedGeom?.manualRafterLayout?.valid!==false && hippedDesignErrors.length === 0 && (!isCentralBoss || centralPricingReady);
const leanToPlan = (
  <PlanDiagramLeanTo
    roofVentLayout={ventLayout}
    fixedGlazingOpenings={fixedGlazing.openings}
    onMoveFixedGlazing={isAdmin||tradeGlazing?moveFixedGlazing:undefined}
    canMoveFixedGlazing={canMoveFixedGlazing}
    canMoveVent={canMoveVent}
    onMoveVent={positionVent}
    rafterPositionsMM={leanToRafterPositionsMM}
    iw={num(widthMM)}
    ip={num(projMM)}
    sft={num(m.side_frame_thickness_mm ?? 70)}
    leftSupportDepthMM={num(leftSupportDepthMM, 70)}
    rightSupportDepthMM={num(rightSupportDepthMM, 70)}
    lip={num(m.fascia_lip_mm ?? 25)}
    soffit={num(eavesOverhangMM)}
    frameOn={num(m.frame_on_mm ?? 70)}
    leftOH={num(leftOverhangMM, 0)}
    rightOH={num(rightOverhangMM, 0)}
    leftWall={leftWall}
    rightWall={rightWall}
    rafterSpacing={num(m.rafter_spacing_mm ?? 665)}
    firstCentre={num(m.rafter_first_center_mm ?? 690)}
    pitchDeg={num(pitchDeg, 15)}
    outlet={gutterOutlet}
    gutterColor={gutterColor}
  />
);
const leanToFixedBayPicker = roofStyle==='leanTo' && <>
 {hasLeanToPlan ? React.cloneElement(leanToPlan,{
   onMoveVent:undefined,onMoveFixedGlazing:undefined,pickerId:'fixed-glazing',
   glassBays:availableLeanToGlassBays,selectedGlassBay:leanToGlassBay,
   onSelectGlassBay:centre=>setLeanToGlassBay(String(centre)),
 }) : <p>Enter the roof width and projection to see the bays.</p>}
 <p role="status">{selectedLeanToGlassBay?`Bay B${selectedLeanToGlassBay.index} selected`:
  hasLeanToPlan&&!availableLeanToGlassBays.length?'No suitable bay available':'Select a bay on the plan.'}</p>
</>;
const leanToAddFixedInBay = <button type="button" style={primaryBtn} disabled={!selectedLeanToGlassBay} onClick={()=>{
   const centre=Number(leanToGlassBay);
   if(!selectedLeanToGlassBay||!canPickLeanToGlassBay(centre))return;
   changeFixedGlazing(nextLeanToGlassInBay(centre));
   setLeanToGlassBay('');
 }}>Add unit</button>;

const leanToVentSelection=(openings)=>{
 const quantities={},centres={};
 let index=0;
 for(const option of roofVentOptions){
  const matching=openings.filter(vent=>vent.code===option.code).sort((a,b)=>a.centreMM-b.centreMM);
  if(matching.length)quantities[option.code]=matching.length;
  for(const vent of matching)centres[`roof-vent-${++index}`]=vent.centreMM;
 }
 return {quantities,offsets:{centres}};
};
const ventPlacement=(centreMM)=>{
 if(!leanToVentCode||!hasLeanToPlan||ventLayout.error)return null;
 const proposal=leanToVentSelection([...ventLayout.openings,{code:leanToVentCode,centreMM}]);
 const candidate=buildLeanToVentLayout({...ventLayoutInputs,roofVentQuantities:proposal.quantities,
  roofVentOffsetsMM:proposal.offsets},m);
 if(candidate.error||candidate.fixedGlazingError)return null;
 if(fixedGlazing.openings?.length){
  const proposedGlass=buildLeanToFixedGlazing({
   inputs:{widthMM,projMM,leanToRafterPositionsMM,leanToFixedGlazing},
   materials:m,geometry:leanToManufactureGeom,vents:candidate,
  });
  if(proposedGlass.error||fixedGlazing.openings.some(unit=>
   !proposedGlass.openings?.some(opening=>Math.abs(opening.centreMM-unit.centreMM)<0.001)))return null;
 }
 return proposal;
};
const ventPlanStations=roofStyle==='leanTo'&&hasLeanToPlan?resolveLeanToRafterLayout({
 widthMM,positions:ventLayout.positions??leanToRafterPositionsMM,
 firstCentreMM:m.rafter_first_center_mm??690,spacingMM:m.rafter_spacing_mm??665,
}).centresMM??[]:[];
const availableLeanToVentBays=ventPlanStations.slice(1).map((right,index)=>({
 left:ventPlanStations[index],right,index:index+1,
})).filter(bay=>!leanToVentCode||ventPlacement((bay.left+bay.right)/2));
const selectedLeanToVentBay=availableLeanToVentBays.find(bay=>String((bay.left+bay.right)/2)===leanToVentBay);
const roofVentPanel=<fieldset style={{margin:0,minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:10}}>
 <legend>Roof vents</legend>
 {hasLeanToPlan&&React.cloneElement(leanToPlan,{onMoveVent:undefined,onMoveFixedGlazing:undefined,pickerId:'roof-vents',
  glassBays:availableLeanToVentBays,selectedGlassBay:leanToVentBay,
  onSelectGlassBay:centre=>setLeanToVentBay(String(centre))})}
 <p role="status">{selectedLeanToVentBay?`Bay B${selectedLeanToVentBay.index} selected`:
  hasLeanToPlan&&leanToVentCode&&!availableLeanToVentBays.length?'No suitable bay for this vent.':'Select a bay on the plan.'}</p>
 <label>Size and finish<select style={inputStyle} value={leanToVentCode} onChange={event=>setLeanToVentCode(event.target.value)}>
  <option value="">Select a roof vent</option>
  {roofVentOptions.filter(option=>!option.legacy||roofVentQuantities[option.code]>0).map(option=>
   <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
 </select></label>
 <button type="button" style={primaryBtn} disabled={!leanToVentCode||!selectedLeanToVentBay} onClick={()=>{
  const proposal=ventPlacement(Number(leanToVentBay));
  if(!selectedLeanToVentBay||!proposal)return;
  storeRoofVents(proposal.quantities,proposal.offsets);
  setLeanToVentBay('');
 }}>Add vent</button>
 {ventLayout.openings.map(vent=><p key={vent.id}>{roofVentLabel(vent)}{' '}
  <button type="button" onClick={()=>{
   const proposal=leanToVentSelection(ventLayout.openings.filter(item=>item.id!==vent.id));
   storeRoofVents(proposal.quantities,proposal.offsets);
  }}>Remove vent</button>
 </p>)}
 {(ventLayout.error||ventPricing.error)&&<p role="status">{ventLayout.error||ventPricing.error}{' '}
  <button type="button" onClick={()=>storeRoofVents(roofVentQuantities,{})}>Reset vent positions</button>{' '}
  <button type="button" onClick={()=>storeRoofVents({},{})}>Remove vents</button>
 </p>}
</fieldset>;

const collapseQuoteInputs = showQuote && !tradeSizeBlocked && !quoteInputsExpanded && hippedDesignErrors.length === 0;

const canQuote =
  !tradeSizeBlocked &&
  hippedDesignErrors.length === 0 &&
  centralPricingReady && !coveringPricingError && !ventPricing.error && !fixedGlazingPricing.error &&
  summaryMaterials.leanToRafterLayout?.valid!==false&&hippedGeom?.manualRafterLayout?.valid!==false &&
  !missingWidth &&
  !missingProjection &&
  hasDeliveryPostcode;

const requiredInputStyle = {
  borderColor: "#b91c1c",
  background: "#fef2f2",
};

const lookupDeliveryDistance = async () => {
  const postcode = String(deliveryPostcode || "").trim(); 

  if (!postcode) {
    setDeliveryDistanceMiles(0);
    setDeliveryError("");
    return;
  }

  setDeliveryLoading(true);
  setDeliveryError("");

  try {
    const res = await fetch("/api/delivery-distance", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        destinationPostcode: postcode,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.error || "Could not calculate delivery distance");
    }

    const miles = Number(data.distanceMiles || 0);
setDeliveryDistanceMiles(miles);

persistInputs({
  deliveryPostcode: postcode,
  deliveryDistanceMiles: miles,
});
return miles;
  } catch (err) {
    setDeliveryDistanceMiles(0);
    setDeliveryError(err.message || "Delivery lookup failed");
  } finally {
    setDeliveryLoading(false);
  }
};

  const onGetQuote = async () => {
  if(fixedGlazingPricing.error){setQuoteError(fixedGlazingPricing.error);return;}
  if (tradeSizeBlocked) return;
  if (hippedDesignErrors.length) { setQuoteError(missingWidth || missingProjection ? hippedDesignErrors.join(" ") : "");setQuoteInputsExpanded(true);setShowQuote(false);return; }
  if (ventPricing.error) { setQuoteError(ventPricing.error); return; }
  if (coveringPricingError) { setQuoteError(coveringPricingError); return; }
  if (isCentralBoss && !centralPricingReady) { setQuoteError(summaryMaterials.centralTrussCosts?.errors?.join(" ") || "Complete the central-boss design and its material rates before quoting."); return; }
  setQuoteError("");

  if (!Number(widthMM) || !Number(projMM)) {
    setQuoteError("Please enter both width and projection before getting a quote.");
    return;
  }

  let miles = Number(deliveryDistanceMiles || 0);

const customerDefaultMiles = Number(
  selectedCustomer?.defaultDeliveryMilesOneWay || 0
);

if (!isAdmin && !String(deliveryPostcode || "").trim() && !customerDefaultMiles) {
  setQuoteError("Please enter a delivery postcode before getting a quote.");
  return;
}

if (String(deliveryPostcode || "").trim()) {
  miles = await lookupDeliveryDistance();
} else if (customerDefaultMiles) {
  miles = customerDefaultMiles;
}

// Save inputs AND the fact that the quote/diagram is visible
persistInputs({
  overrideShowQuote: true,
  deliveryPostcode: String(deliveryPostcode || "").trim(),
  deliveryDistanceMiles: miles,
});

setShowQuote(true);
setQuoteInputsExpanded(false);

  setTimeout(() => {
    const el = document.getElementById("quote-edit-toggle") || document.getElementById("quote-result");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 0);
};


  const resetAll = () => {
    if(restoreActiveDesignRecord('lean-to')){window.location.reload();return;}
    clearActiveDesignRecord();
    // clear UI
    setWidth("");setFrameThicknessMM(70);
        setLeanToRafterPositionsMM(null);setHippedRafterPositionsMM(null);setRoofVentQuantities({});setLeanToFixedGlazing(null);setRoofVentOffsetsMM({});setHippedVentQuantities({});setHippedFixedGlazing([]);setHippedGlassBay('');
    setProj("");
    setPitch(15);
    setLeftWall(false);
    setRightWall(false);

    setLeftSupportDepthMM(70);
    setRightSupportDepthMM(70);

    setRoofStyle(location.state?.roofStyle || roofStyle || "leanTo");
    setHippedSides(location.state?.hippedSides || "both");

    setBossArrangement("offset");
    setLeftHip(true);
    setRightHip(true);
    setLeftHipWidthManual(false);
    setRightHipWidthManual(false);
    setLeftHipWidthMM("1000");
    setRightHipWidthMM("1000");
    setRequestedLeftSidePitchDeg("");
    setRequestedRightSidePitchDeg("");
    setSideSoffitMode("automatic");
    setSideSoffitControlSide("left");
    setSpecifiedSideSoffitMM("");
    setEavesOverhang(150);
    setEditingCustomSoffit(false);
    setLeftOverhang("");
    setRightOverhang("");

    // gutters
    setGutterProfile("square");
    setGutterOutlet("left");
    setGutterColor("black");

    // tiles/plastics
    setTileSystem("britmet");
    setMetrotileCarriageGBP("");
    setTileColor("charcoal");
    setPlasticsColor("white");

    setQuoteRef("");
    setShowQuote(false);
    setSelectedCustomerId("retail");

    setDeliveryPostcode("");
    setDeliveryDistanceMiles(0);
    setDeliveryError("");

    // clear stored in-progress quote
    localStorage.removeItem("leanToInputs");
    localStorage.removeItem("summary_exclusions");
    window.dispatchEvent(new Event("summary_exclusions_updated"));
    localStorage.removeItem("summary_adjustments");
    window.dispatchEvent(new Event("summary_adjustments_updated"));
  };

  const handleSaveQuote = async (asNew = false) => {
  if(fixedGlazingPricing.error){alert(fixedGlazingPricing.error);return;}
  if (tradeSizeBlocked) return;
  if(summaryMaterials.leanToRafterLayout?.valid===false||summaryMaterials.manufactureGeometry?.manualRafterLayout?.valid===false){alert((summaryMaterials.leanToRafterLayout?.errors??summaryMaterials.manufactureGeometry?.manualRafterLayout?.errors??[]).join(' '));return;}
  asNew = asNew === true;
  if (hippedDesignErrors.length) { setQuoteInputsExpanded(true);alert(hippedDesignErrors.join(" "));return; }
  if (ventPricing.error) { alert(ventPricing.error); return; }
  if (coveringPricingError) { alert(coveringPricingError); return; }
  if (isCentralBoss && !centralPricingReady) { alert(summaryMaterials.centralTrussCosts?.errors?.join(" ") || "Complete the central-boss design and its material rates before saving."); return; }
  const manualReference = (quoteRef || "").trim();
if (!isAdmin && !manualReference) {
  setQuoteInputsExpanded(true);
  alert("Please enter a customer reference before saving.");
  return;
}

  if (!canQuote) {
    setQuoteInputsExpanded(true);
    alert(missingPostcode ? "Please enter a delivery postcode before saving." : "Please enter width and projection before saving.");
    return;
  }

  try {
  const currentRecord=readActiveDesignRecord('lean-to');
  const updating = currentRecord && !asNew;
  const nextQuoteNumber = updating ? currentRecord.quote_number : await getNextQuoteNumber();
  const payload = {
  leanToFixedGlazing:roofStyle==='leanTo'?leanToFixedGlazing:null,
  roofVentQuantities:roofStyle==='leanTo'?roofVentQuantities:null,
  hippedVentQuantities:roofStyle==='hippedLeanTo'?hippedVentQuantities:null,
  hippedLeanToFixedGlazing:roofStyle==='hippedLeanTo'?hippedLeanToFixedGlazing:null,
  roofVentOffsetsMM:roofStyle==='leanTo'?roofVentOffsetsMM:null,
  roofWindowVents:ventPricing.count||null,
  ventSpec:ventPricing.specification||null,
  customerSuppliesVents,
  frameThicknessMM,side_frame_thickness_mm:frameThicknessMM,frame_on_mm:frameThicknessMM,
  summaryAddedItems: readSummaryAddedItems(),
  summaryPricingState: readSummaryPricingState(),
  leanToRafterPositionsMM,
  hippedRafterPositionsMM,
  widthMM,
  projMM,
  pitchDeg,

  maximumFinishedHeightMM: maximumFinishedHeightMM === '' ? null : Number(maximumFinishedHeightMM),

  roofStyle,
  bossArrangement,
  offsetBossConfiguration: {leftHip,rightHip,leftHipWidthMM,rightHipWidthMM,leftHipWidthManual,rightHipWidthManual,requestedLeftSidePitchDeg,requestedRightSidePitchDeg},
  hippedSides: activeHippedSides,
  leftHip,
  rightHip,
  leftHipWidthMM: Number(leftHipWidthMM || 0),
  rightHipWidthMM: Number(rightHipWidthMM || 0),

  requestedLeftSidePitchDeg:
    requestedLeftSidePitchDeg === ""
      ? null
      : Number(requestedLeftSidePitchDeg),

  requestedRightSidePitchDeg:
    requestedRightSidePitchDeg === ""
      ? null
      : Number(requestedRightSidePitchDeg),

  sideSoffitMode,
  sideSoffitControlSide,
  specifiedSideSoffitMM:
    specifiedSideSoffitMM === ""
      ? null
      : Number(specifiedSideSoffitMM),

  leftWall,
  rightWall,

  eavesOverhangMM,
  leftOverhangMM,
  rightOverhangMM,

  tileSystem,
  tileColor,
  metrotileCarriageGBP,

  plasticsColor,

  gutterProfile,
  gutterColor,
  gutterOutlet,

  selectedCustomerId,

  deliveryPostcode,
  deliveryDistanceMiles,

  quoteRef: manualReference,
};

  const customerForQuote = isAdmin ? selectedCustomer || getCurrentCustomer() : getCurrentCustomer();
  if (!isAdmin && !customerForQuote?.id) { alert("Please log in to your trade account before saving.");return; }
  if (!isAdmin && currentRecord && currentRecord.customer_id !== customerForQuote.id) { alert("Please reopen a quote from My Quotes or start a new design before saving.");return; }
  if (!isAdmin) payload.selectedCustomerId = customerForQuote.id;

  const isUuid = (value) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      String(value || "")
    );

  const summary = {
    internalWidthMM: Number(widthMM),
    internalProjectionMM: Number(projMM),
    pitchDeg,
    leftWall,
    rightWall,
    eavesOverhangMM: Number(eavesOverhangMM),
    leftOverhangMM: Number(leftOverhangMM || 0),
    rightOverhangMM: Number(rightOverhangMM || 0),
    tileSystem,
    tileColor,
    plasticsColor,
    gutterProfile,
    gutterColor,
    gutterOutlet,
    extWidthMM: Math.round(extWidthMM),
    extProjectionMM: Math.round(extProjectionMM),
    riseMM: Math.round(riseMM),
    net: Number((pricing.net ?? 0).toFixed(2)),
    gross: Number((pricing.gross ?? 0).toFixed(2)),
  };

  const materialsCost = Number((pricing.materialsCost + (ventPricing.cost ?? 0) + (fixedGlazingPricing.cost ?? 0)).toFixed(2));
  const labourCost = Number(pricing.labourCost.toFixed(2));
  const delivery = Number(pricing.delivery.toFixed(2));

  const record = {
    quote_number: nextQuoteNumber,
manual_reference: manualReference,
    customer_id:
      customerForQuote && isUuid(customerForQuote.id)
        ? customerForQuote.id
        : null,
    customer_name: customerForQuote?.name || "",
    roof_style: "lean-to",
    status: "quote",
    inputs_json: normalizeBossArrangementInputs({...JSON.parse(localStorage.getItem('leanToInputs')||'{}'),...payload}),
    pricing_json: {
      materialsCost,
      labourCost,
      delivery,
      netCost: Number((materialsCost + labourCost + delivery).toFixed(2)),
      materialSections: {...summaryMaterials.pricingSections,...((ventPricing.count||pricing.manualFixedGlazingCost||fixedGlazingPricing.rows)?{glazing:(ventPricing.cost??0)+(pricing.manualFixedGlazingCost??0)+(fixedGlazingPricing.cost??0)}:{})},
      ...(ventPricing.count?{roofVents:ventPricing}:{}),
      vatRate: pricing.vatRate,
      ...(fixedGlazingPricing.rows ? { fixedGlazing: fixedGlazingPricing } : {}),
      ...(fixedGlazing.note?{fixedGlazingNote:fixedGlazing.note}:{}),
      ...(pricing.manualFixedGlazingCost?{manualFixedGlazingCost:pricing.manualFixedGlazingCost}:{}),
      net: Number((pricing.net ?? 0).toFixed(2)),
      vat: Number((pricing.vat ?? 0).toFixed(2)),
      gross: Number((pricing.gross ?? 0).toFixed(2)),
      summary,
    },
    materials_snapshot_json: getMaterials(),
  };

  const saved = updating ? await updateQuote(currentRecord.id,designRecordPatch(record)) : await saveQuoteToCloud(record);

  if (!saved?.id) {
    alert("Quote was not saved. Check the console for details.");
    return;
  }

  const active={...updating&&currentRecord,...record,...saved,inputs_json:record.inputs_json,status:updating?(currentRecord.status||saved.status||'quote'):'quote'};
  activateDesignRecord(active);setEditingRecord(active);
  alert(`Quote ${nextQuoteNumber} ${updating?'updated':'saved'}.`);
  } catch (error) {
    console.error("SAVE QUOTE FROM DESIGN/OPTIONS FAILED", error);
    alert("Quote was not saved. Please try again. If it still fails, check the console for details.");
  }
};
  /*
const manufactureGeom = useMemo(
  () =>
    computeLeanToManufactureGeometry({
      internalProjectionMM: Number(projMM || 0),
      pitchDeg: Number(pitchDeg || 15),
      soffitDepthMM: Number(eavesOverhangMM ?? 150),

      frameThicknessMM: 70,
      soffitBoardThicknessMM: 10,
      plyThicknessMM: 9,
      lathThicknessMM: 25,

      fasciaStockSizesMM: [200, 225, 250, 300, 400],
    }),
  [projMM, pitchDeg, eavesOverhangMM]
);
*/
const demoBase = tileSystem === "liteslate" ? 450 : 110;
const demoPct = tileSystem === "liteslate" ? 0.235 : 0.525;

const demoProfit = demoBase + (pricing.net ?? 0) * demoPct;
const demoNet = (pricing.net ?? 0) + demoProfit;
const demoVat = demoNet * (pricing.vatRate ?? 0);
const demoGross = demoNet + demoVat;

const displayExtWidthMM =
  isCentralBoss && centralDesign?.valid ? centralDesign.externalWidthMM : roofStyle === "hippedLeanTo" && hippedGeom
    ? hippedGeom.externalWidthMM
    : extWidthMM;

const displayExtProjectionMM =
  isCentralBoss && centralDesign?.valid ? centralDesign.externalProjectionMM : roofStyle === "hippedLeanTo" && hippedGeom
    ? hippedGeom.externalProjectionMM
    : extProjectionMM;

const hippedBayKey = bay => `${bay.facetId}:${bay.centreMM}`;
const selectedHippedBay = fixedGlazing.candidates?.find(bay=>hippedBayKey(bay)===hippedGlassBay);
const updateHippedGlass = next => {
  setHippedGlassMessage('');
  setHippedFixedGlazing(next);
  persist({hippedLeanToFixedGlazing:next});
  setHippedGlassBay('');
};
const moveHippedGlass = (unit,direction) => {
  const index=hippedLeanToFixedGlazing.findIndex(row=>(row.facetId??'front')===unit.facetId&&row.centreMM===unit.centreMM);
  if(index<0)return;
  const edge=direction>0?unit.rightSupportMM:unit.leftSupportMM;
  const locks=unit.facetId==='front'?[hippedGeom.frontRafterLayoutV2.leftBossXMM,hippedGeom.frontRafterLayoutV2.rightBossXMM]:[];
  const lock=locks.find(u=>direction*(u-edge)>=-0.01&&direction*(u-edge)<=99);
  const limit=(unit.facetId==='front'?hippedGeom.widthMM:hippedGeom.projectionMM)/2;
  const stepped=unit.centreMM+50*direction;
  const centreMM=Number.isFinite(lock)
    ? lock+direction*(Math.abs(lock-edge)<0.01?332.5:-332.5)
    :
    (unit.centreMM-limit)*(stepped-limit)<0?limit:stepped;
  const next=hippedLeanToFixedGlazing.map((row,i)=>i===index?{...row,centreMM}:row);
  const design=calculateHippedLeanToGeometry({...hippedGeometryInputs,hippedLeanToFixedGlazing:next}).fixedGlazing;
  if(design?.error)setHippedGlassMessage('The unit cannot move farther in that direction.');
  else updateHippedGlass(next);
};
const changeHippedWall=(side,checked)=>{
  const left=side==="left";
  (left?setLeftWall:setRightWall)(checked);
  const patch={[`${side}_wall_present`]:checked,[`${side}_exposed`]:!checked};
  if(checked){
    (left?setLeftHip:setRightHip)(false);
    patch[left?"leftHip":"rightHip"]=false;
    if(isCentralBoss){
      setBossArrangement("offset");
      setLeftHip(!left&&!leftWall);
      setRightHip(left&&!rightWall);
      Object.assign(patch,{bossArrangement:"offset",leftHip:!left&&!leftWall,rightHip:left&&!rightWall});
    }
  }
  setQuoteError("");
  persist(patch);
};
const deliveryFields = (
  <>
<label>Delivery postcode
  <input
    type="text"
    value={deliveryPostcode}
    placeholder={isAdmin ? undefined : "Required"}
    aria-required={!isAdmin}
    onChange={(e) => {
  const v = e.target.value.toUpperCase();

  setDeliveryPostcode(v);

  persist({
    deliveryPostcode: v,
  });
}}
    onBlur={lookupDeliveryDistance}
onKeyDown={(e) => {
  if (e.key === "Enter") {
    lookupDeliveryDistance();
  }
}}
    style={{ ...inputStyle, ...(missingPostcode && quoteError ? requiredInputStyle : {}) }}
  />
  {deliveryLoading && (
    <div style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>
      Checking delivery distance...
    </div>
  )}
  
  {deliveryError && (
    <div style={{ color: "#b91c1c", fontSize: 12, marginTop: 4 }}>
      {deliveryError}
    </div>
  )}
</label>
{/* Save with reference */}
            <label>
  Customer Reference
  <input
    type="text"
    value={quoteRef}
    onChange={(e) => {
  const v = e.target.value;
  setQuoteRef(v);
  persist({ quoteRef: v });
}}
    placeholder="e.g. SMITH"
    style={inputStyle}
  />
</label>
  </>
);
const designPlan = roofStyle === "hippedLeanTo" ? (
  <PlanDiagramHippedLeanTo
  showRunningOutlet={gutterOutlet!=="none"}
  fixedGlazingOpenings={fixedGlazing.openings}
  glazingBays={fixedGlazing.bays}
  onMoveFixedGlazing={moveHippedGlass}
  roofVentOpenings={hippedVentLayout.openings}
  onMoveFrontVent={positionHippedFrontVent}
  onMoveSideVent={positionHippedSideVent}
  isAdmin={isAdmin}
  bossArrangement={bossArrangement}
  iw={num(widthMM)}
  ip={num(projMM)}

  leftHipWidth={
  isCentralBoss ? num(widthMM)/2 : hippedGeom?.leftPitchDerivedHipWidthMM ??
  num(leftHipWidthMM, 1000)
}

rightHipWidth={
  isCentralBoss ? num(widthMM)/2 : hippedGeom?.rightPitchDerivedHipWidthMM ??
  num(rightHipWidthMM, 1000)
}

frontRafterLayout={
  hippedGeom?.frontRafterLayoutV2
}

  hippedSides={activeHippedSides}
  pitchDeg={num(pitchDeg, 15)}

  leftSidePitchDeg={isCentralBoss ? centralDesign?.sidePitchDeg : hippedGeom?.leftSidePitchDeg}
  rightSidePitchDeg={isCentralBoss ? centralDesign?.sidePitchDeg : hippedGeom?.rightSidePitchDeg}
  soffitDepthMM={num(eavesOverhangMM)}
  rafterSpacing={num(m.rafter_spacing_mm ?? 665)}
  firstCentre={num(m.rafter_first_center_mm ?? 690)}
  tileSystem={tileSystem}

  externalWidthMM={displayExtWidthMM}
  externalProjectionMM={displayExtProjectionMM}

  leftExternalAllowanceMM={isCentralBoss ? (displayExtWidthMM-num(widthMM))/2 : hippedGeom?.leftExternalAllowanceMM}
  rightExternalAllowanceMM={isCentralBoss ? (displayExtWidthMM-num(widthMM))/2 : hippedGeom?.rightExternalAllowanceMM}

  leftSideRingBeamLayout={hippedGeom?.leftSideRingBeamLayout}
  rightSideRingBeamLayout={hippedGeom?.rightSideRingBeamLayout}

  leftBoundaryType={hippedGeom?.leftBoundaryType}
  rightBoundaryType={hippedGeom?.rightBoundaryType}

  leftWall={leftWall}
  rightWall={rightWall}
/>
) : leanToPlan;
const hasVentPreview = roofStyle === "hippedLeanTo"
  ? hippedDesignErrors.length === 0 && (hippedVentLayout.openings.length > 0 || fixedGlazing.openings?.length > 0)
  : roofStyle === "leanTo" && (ventLayout.openings.length > 0||!!fixedGlazing.opening);
    
  return (
    <div className="min-h-screen" style={{ fontFamily: "Inter, system-ui, Arial" }}>
<NavTabs />

      {/* Page body */}
      <div className="app-page-content" style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "12px 0 8px" }}>
          <img src="/logo.png" alt="Timberlite" style={{ height: 38 }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>
  Timberlite {roofStyle === "hippedLeanTo" ? "Hipped Lean-To" : "Lean-To"}
</h1>
        </div>
        {roofStyle !== "leanTo" && roofStyle !== "hippedLeanTo" && <p className="lean-to-design-intro" style={{ color: "#555", marginTop: 0, marginBottom: 14 }}>
          Enter your sizes and options below. We’ll show a plan preview and your price. 
          Frame thickness is defaulted to 70mm, please confirm this when ordering.
        </p>}

        <style>{`
          @media (max-width: 700px) {
            .lean-to-design-intro,
            .lean-to-design-card label {
              font-size: 13px;
            }
            .lean-to-design-card select {
              background-color: #fff;
            }
          }
        `}</style>

        {/* Inputs card */}
        <div className="lean-to-design-card" style={card}>
          {showQuote && hippedDesignErrors.length === 0 && <button
            id="quote-edit-toggle"
            type="button"
            aria-expanded={!collapseQuoteInputs}
            aria-controls="quote-input-fields"
            onClick={() => setQuoteInputsExpanded(open => !open)}
            style={{ ...primaryBtn, width: "100%", background: "#0f766e", borderColor: "#0f766e", marginBottom: quoteInputsExpanded ? 14 : 0 }}
          >Edit {quoteInputsExpanded ? '▴' : '▾'}</button>}
          <div id="quote-input-fields" hidden={collapseQuoteInputs}>
          <div style={grid2Responsive}>
            <label>Width (internal, mm)
              <input
                type="number"
                value={widthMM}
                aria-invalid={tradeSizeBlocked && widthOutsideTradeRange}
                aria-describedby={widthOutsideTradeRange ? "lean-to-size-message" : undefined}
                placeholder="e.g. 3500"
                onChange={(e) => {
  setWidth(e.target.value);
  persist({ width: e.target.value });
}}
                style={{
  ...inputStyle,
  ...((missingWidth && quoteError) || (tradeSizeBlocked && widthOutsideTradeRange) ? requiredInputStyle : {}),
}}
              />
            </label>

            <label>Projection (internal, mm)
              <input
                type="number"
                value={projMM}
                aria-invalid={tradeSizeBlocked && projectionOutsideTradeRange}
                aria-describedby={projectionOutsideTradeRange ? "lean-to-size-message" : undefined}
                placeholder="e.g. 2500"
                onChange={(e) => {setProj(e.target.value);
  persist({ projectionMM: e.target.value });
}}
                style={{
  ...inputStyle,
  ...((missingProjection && quoteError) || (tradeSizeBlocked && projectionOutsideTradeRange) ? requiredInputStyle : {}),
}}
              />

            </label>
            {outsideTradeRange && (
              <p id="lean-to-size-message" role={tradeSizeBlocked ? "alert" : "status"}
                style={{ gridColumn: "1 / -1", margin: 0, color: tradeSizeBlocked ? "#b91c1c" : "#92400e" }}>
                {tradeSizeBlocked ? LEAN_TO_TRADE_SIZE_MESSAGE : "Outside the standard trade size range. Check the dimensions before quoting."}
              </p>
            )}
{/* Tile system + colour */}
            <label>Tile system
              <select
                value={tileSystem}
                onChange={(e) => {
                  const system = e.target.value;
                  const colour = tileColoursFor({metrotile:'metrotileShingle',tapco:'tapcoSlate'}[system] ?? system)[0];
                  setTileSystem(system);
                  setTileColor(colour);
                  persist({tileSystem:system,tile_system:system,tile_color:colour});
                }}
                style={inputStyle}
              >
                <option value="britmet">Britmet</option>
                <option value="liteslate">LiteSlate</option>
                {roofStyle === 'hippedLeanTo' && (isAdmin || tileSystem === 'metrotile') && <option disabled={!isAdmin} value="metrotile">Metrotile</option>}
                {roofStyle === 'hippedLeanTo' && (isAdmin || tileSystem === 'tapco') && <option disabled={!isAdmin} value="tapco">Tapco</option>}
              </select>
            </label>

            <label>Tile colour
              <select
                value={tileColor}
                onChange={(e) => {setTileColor(e.target.value);
  persist({tile_color:e.target.value});
}}
                style={inputStyle}
              >
                {tileColours.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <MetrotileCarriageField admin={isAdmin} inputs={{tileProductId,metrotileCarriageGBP}}
              update={(key,value)=>{setMetrotileCarriageGBP(value);persist({[key]:value});}}/>
            {/* Fascia/Soffit colour (cosmetic) */}
            <label>Fascia / Soffit colour
              <select
                value={plasticsColor}
                onChange={(e) => {setPlasticsColor(e.target.value);
  persist({ projectionMM: e.target.value });
}}
                style={inputStyle}
              >
                <option value="White">White</option>
                <option value="Rosewood">Rosewood</option>
                <option value="Black">Black</option>
                <option value="Anthracite">Anthracite</option>
                <option value="Light Oak">Light Oak</option>
                <option value="Cream">Cream</option>
              </select>
              {plasticsColor === "Cream" && (
                <div style={{ color: "#b45309", fontSize: 12, marginTop: 4 }}>
                  Cream: Priced on request
                </div>
              )}
            </label>
            {roofStyle === "leanTo" ? (
              <div>
                <label>
                  Soffit to Front (mm)
                  <select value={frontSoffitMode} style={inputStyle} onChange={event => {
                    const mode = event.target.value;
                    setEditingCustomSoffit(mode === "custom");
                    if (mode !== "custom") changeFrontSoffit(mode === "none" ? 0 : 150);
                  }}>
                    <option value="automatic">150 - Automatic</option>
                    <option value="none">No Soffit</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
                {frontSoffitMode === "custom" && (
                  <label style={{ display: "block", marginTop: 6 }}>
                    Custom front soffit (mm)
                    <input type="number" min="0" value={eavesOverhangMM}
                      onChange={event => changeFrontSoffit(event.target.value)} style={inputStyle} />
                  </label>
                )}
              </div>
            ) : (
              roofStyle === "hippedLeanTo" ? <div>
                <label>Soffit to Front (mm)
                  <select value={sideSoffitMode} style={inputStyle} onChange={event=>{
                    const mode=event.target.value;
                    setSideSoffitMode(mode);
                    setSideSoffitControlSide("both");
                    if(mode==="automatic")changeFrontSoffit(150);
                    persist({sideSoffitMode:mode,sideSoffitControlSide:"both"});
                  }}>
                    <option value="automatic">{eavesOverhangMM || 150} - Automatic</option>
                    <option value="none">No soffit</option>
                    <option value="specified">Side Soffit restriction</option>
                  </select>
                </label>
                {sideSoffitMode==="specified"&&<label style={{display:"block",marginTop:6}}>Required side soffit (mm)
                  <input type="number" min="0" value={specifiedSideSoffitMM} placeholder="e.g. 80" style={inputStyle}
                    onChange={event=>{
                      const value=event.target.value;
                      setSpecifiedSideSoffitMM(value);
                      setSideSoffitControlSide("both");
                      persist({specifiedSideSoffitMM:value===""?null:Number(value),sideSoffitControlSide:"both"});
                    }}/>
                </label>}
              </div> : (
              <label>
                Soffit to Front (mm)
                <input type="number" disabled={sideSoffitMode !== "automatic"}
                  value={sideSoffitMode !== "automatic" ? Number(hippedGeom?.effectiveFrontSoffitMM ?? eavesOverhangMM).toFixed(1) : eavesOverhangMM}
                  onChange={event => changeFrontSoffit(event.target.value)} style={inputStyle} />
              </label>
              )
            )}
 {/* Gutter style + colour */}
            <label>Gutter profile
              <select
                value={gutterProfile}
                onChange={(e) => {setGutterProfile(e.target.value);
  persist({ projectionMM: e.target.value });
}}
                style={inputStyle}
              >
                <option value="square">Square</option>
                <option value="round">Round</option>
                <option value="ogee">Ogee</option>
              </select>
            </label>

            <label>Gutter colour
              <select
                value={gutterColor}
                onChange={(e) => {setGutterColor(e.target.value);
  persist({ projectionMM: e.target.value });
}}
                style={inputStyle}
              >
                <option value="black">Black</option>
                <option value="white">White</option>
                <option value="anthracite">Anthracite</option>
                <option value="brown">Brown</option>
              </select>
            </label>
 
            <label>Pitch (degrees)
              <input
                type="number"
                step="0.1"
                value={pitchDeg}
                disabled={maximumHeightIsActive}
onChange={(e) => {
  const v = e.target.value;

  if (v === "") {
    setPitch("");
    return;
  }

  const numVal = Number(v);
  if (!Number.isNaN(numVal)) {
    setPitch(numVal);
    persist({ pitch: numVal });
  }
}}
                style={{
  ...inputStyle,
  background: maximumHeightIsActive
    ? "#f3f4f6"
    : "#fff",
}}
              />
              {Number(pitchDeg) < minTilePitchDeg && (
  <div
    style={{
      color: "#b45309",
      fontSize: 12,
      marginTop: 4,
    }}
  >
    Recommended minimum for{" "}
    {tileLabel}{" "}
    is {minTilePitchDeg}°. Please confirm suitability
    if you go lower.
  </div>
)}
            </label>
  <label>
    Max Finished Height (mm)

    <input
      type="number"
      min="0"
      step="1"
      value={maximumFinishedHeightMM}
      placeholder="Optional"
      onChange={(e) => {
        const value = e.target.value;

        setMaximumFinishedHeightMM(value);

        persist({
          maximumFinishedHeightMM:
            value === ""
              ? null
              : Number(value),
        });
      }}
      style={inputStyle}
    />

    {maximumHeightIsActive &&
      !maximumHeightIsImpossible && (
        <div
          style={{
            color: "#047857",
            fontSize: 12,
            marginTop: 4,
          }}
        >
          Pitch calculated from height restriction:{" "}
          {Number(pitchDeg).toFixed(1)}°
        </div>
      )}

    {maximumHeightIsImpossible && (
      <div
        style={{
          color: "#b91c1c",
          fontSize: 12,
          marginTop: 4,
        }}
      >
        This height is below the minimum physical roof
        build-up.
      </div>
    )}
  </label>


{roofStyle === "hippedLeanTo" && !leftHip && !leftWall && (
  <label>Left Overhang? (mm)
    <input
      type="number"
      placeholder="e.g. 150"
      value={leftOverhangMM}
      onChange={(e) => {
        const v = e.target.value;
        setLeftOverhang(v);
        persist({ left_overhang_mm: Number(v || 0) });
      }}
      style={inputStyle}
    />
  </label>
)}

            {roofStyle === "hippedLeanTo" && !rightHip && !rightWall && (
  <label>Right Overhang? (mm)
    <input
      type="number"
      placeholder="e.g. 150"
      value={rightOverhangMM}
      onChange={(e) => {
        const v = e.target.value;
        setRightOverhang(v);
        persist({ right_overhang_mm: Number(v || 0) });
      }}
      style={inputStyle}
    />
  </label>
)}

    {/* TEMP HIDDEN – Gutter outlet not needed for now */}
{false && (
         <label>Gutter outlet position
  <select
    value={gutterOutlet}
    onChange={(e) => {
      const v = e.target.value;
      setGutterOutlet(v);
      persist({ gutter_outlet: v });
    }}
    style={inputStyle}
  >
                <option value="left">Left</option>
                <option value="right">Right</option>
                <option value="center">Center</option>
                <option value="both">Both ends</option>
                <option value="none">None</option>
              </select>
            </label>
)}
          </div>
          
{isAdmin && roofStyle !== "leanTo" && roofStyle !== "hippedLeanTo" && (
  <div style={{ marginTop: 12 }}>
    <label>
      Customer
      <CustomerPicker customers={customers} value={selectedCustomerId} onChange={e=>{const id=e.target.value;setSelectedCustomerId(id);const selected=customers.find(c=>c.id===id);persist({selectedCustomerId:id,customerName:id==='retail'?'Retail':selected?.name||'',discountPct:id==='retail'?0:Number(selected?.discountPct||0)});}} style={{marginLeft:10}}/>
    </label>
  </div>
)}
{roofStyle === "leanTo" && (
  <RoofOptionsPanel title="Frame Options">
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ maxWidth: isMobile ? undefined : "33%" }}>
        <label>Front frame thickness (mm)
          <input key={frameThicknessMM} type="number" min="0.1" step="any"
            defaultValue={frameThicknessMM} style={inputStyle}
            onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}
            onBlur={event => {
              const value = Number(event.currentTarget.value);
              if (!Number.isFinite(value) || value <= 0) {
                event.currentTarget.value = frameThicknessMM;
                return;
              }
              if (value === frameThicknessMM) return;
              setFrameThicknessMM(value);
              persist({ frameThicknessMM: value, side_frame_thickness_mm: value, frame_on_mm: value });
            }}/>
        </label>
      </div>
      {[
        { side: "Left", wall: leftWall, setWall: setLeftWall, depth: leftSupportDepthMM, setDepth: setLeftSupportDepthMM, overhang: leftOverhangMM, setOverhang: setLeftOverhang },
        { side: "Right", wall: rightWall, setWall: setRightWall, depth: rightSupportDepthMM, setDepth: setRightSupportDepthMM, overhang: rightOverhangMM, setOverhang: setRightOverhang },
      ].map(({ side, wall, setWall, depth, setDepth, overhang, setOverhang }) => {
        const key = side.toLowerCase();
        return (
          <fieldset key={side} style={{ margin: 0, minWidth: 0, border: "1px solid #d1d5db", borderRadius: 8, padding: 10 }}>
            <legend>{side} side</legend>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))", alignItems: "end", gap: 10 }}>
              <label>
                <input type="checkbox" aria-label={`${side} side against a wall`} checked={wall} onChange={event => {
                  const checked = event.target.checked;
                  setWall(checked);
                  persist({ [`${key}_wall_present`]: checked, [`${key}_exposed`]: !checked });
                }}/> Against a wall
              </label>
              {!wall && <>
                <label>{side} frame thickness (mm)
                  <input type="number" min="0.1" step="any" value={depth} onChange={event => {
                    const value = event.target.value;
                    if (value === "" || Number(value) > 0) {
                      setDepth(value === "" ? "" : Number(value));
                      if (value !== "") persist({ [`${key}SupportDepthMM`]: Number(value) });
                    }
                  }} onBlur={() => {
                    if (depth === "") {
                      setDepth(70);
                      persist({ [`${key}SupportDepthMM`]: 70 });
                    }
                  }} style={inputStyle}/>
                </label>
                <label>{side} overhang (mm)
                  <input type="number" min="0" step="any" placeholder="e.g. 150 (optional)" value={overhang} onChange={event => {
                    const value = event.target.value;
                    if (Number(value) < 0) return;
                    setOverhang(value);
                    persist({ [`${key}_overhang_mm`]: Number(value || 0) });
                  }} style={inputStyle}/>
                </label>
              </>}
            </div>
          </fieldset>
        );
      })}
    </div>
  </RoofOptionsPanel>
)}
{roofStyle === "leanTo" && (
  <RoofOptionsPanel title="Glazing Options">
    <div style={{
      display: "grid",
      gridTemplateColumns: isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
      gap: 10,
    }}>
    {isAdmin&&!tradeGlazing&&<LeanToFixedGlazingOptions bayPicker={leanToFixedBayPicker} addInBay={leanToAddFixedInBay} value={leanToFixedGlazing} result={fixedGlazing} pricingError={fixedGlazingPricing.error} onChange={changeFixedGlazing} canSetQuantity={settings=>{const layout=fixedGlazingLayoutWith(settings);return !layout.error&&!layout.fixedGlazingError;}}/>}
    {tradeGlazing && <LeanToTradeGlazingOptions roofVentPanel={roofVentPanel} bayPicker={leanToFixedBayPicker} addInBay={leanToAddFixedInBay} fixed={leanToFixedGlazing}
      onFixedChange={changeFixedGlazing}
      canAddFixed={settings=>{
        const layout=fixedGlazingLayoutWith(settings);
        return !layout.error&&!layout.fixedGlazingError;
      }}
      fixedError={fixedGlazingPricing.error} vents={roofVentQuantities} ventError={ventPricing.error||ventLayout.error}
      onVentsChange={quantities=>{
        const layout=buildLeanToVentLayout({...ventLayoutInputs,roofVentQuantities:quantities,roofVentOffsetsMM:{}},m);
        const reducing=Object.values(quantities).reduce((sum,value)=>sum+Number(value),0) <
          Object.values(roofVentQuantities).reduce((sum,value)=>sum+Number(value),0);
        if(!reducing&&(layout.error||layout.fixedGlazingError))return layout.error??layout.fixedGlazingError;
        storeRoofVents(quantities,{});
      }}
      inputStyle={inputStyle} buttonStyle={primaryBtn}/>}
    {!isAdmin&&!tradeGlazing&&<fieldset style={{margin:0,minWidth:0}}>
      <legend>Fixed glazing</legend>
      {leanToFixedBayPicker}
      {leanToAddFixedInBay}
    </fieldset>}
    {!tradeGlazing&&roofVentPanel}
    </div>
  </RoofOptionsPanel>
)}
{roofStyle === "hippedLeanTo" && (
    <HippedLeanToOptions
      inputStyle={inputStyle}
      frameInput={<label>Front frame thickness (mm)
          <input key={frameThicknessMM} type="number" min="0.1" step="any"
            defaultValue={frameThicknessMM} style={inputStyle}
            onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}
            onBlur={event => {
              const value = Number(event.currentTarget.value);
              if (!Number.isFinite(value) || value <= 0) {
                event.currentTarget.value = frameThicknessMM;
                return;
              }
              if (value === frameThicknessMM) return;
              setFrameThicknessMM(value);
              persist({ frameThicknessMM: value, side_frame_thickness_mm: value, frame_on_mm: value });
            }}/>
        </label>}
      bossArrangement={bossArrangement} centralBossPositionMM={num(widthMM)/2}
      leftHip={isCentralBoss||leftHip} setLeftHip={setLeftHip}
      rightHip={isCentralBoss||rightHip} setRightHip={setRightHip}
      leftHipWidthMM={isCentralBoss?num(widthMM)/2:hippedGeom?.leftPitchDerivedHipWidthMM??num(leftHipWidthMM)}
      rightHipWidthMM={isCentralBoss?num(widthMM)/2:hippedGeom?.rightPitchDerivedHipWidthMM??num(rightHipWidthMM)}
      leftBossPosition={leftHipWidthManual&&!requestedLeftSidePitchDeg?leftHipWidthMM:""}
      rightBossPosition={rightHipWidthManual&&!requestedRightSidePitchDeg?rightHipWidthMM:""}
      onLeftBossPosition={value=>{
        setRequestedLeftSidePitchDeg("");
        setLeftHipWidthManual(value!=="");
        setLeftHipWidthMM(value===""?String(getDefaultHipWidth(projMM)):value);
      }}
      onRightBossPosition={value=>{
        setRequestedRightSidePitchDeg("");
        setRightHipWidthManual(value!=="");
        setRightHipWidthMM(value===""?String(getDefaultHipWidth(projMM)):value);
      }}
      requestedLeftSidePitchDeg={requestedLeftSidePitchDeg}
      setRequestedLeftSidePitchDeg={value=>{setLeftHipWidthManual(false);setRequestedLeftSidePitchDeg(value);}}
      requestedRightSidePitchDeg={requestedRightSidePitchDeg}
      setRequestedRightSidePitchDeg={value=>{setRightHipWidthManual(false);setRequestedRightSidePitchDeg(value);}}
      leftWall={leftWall} rightWall={rightWall}
      onLeftWallChange={checked=>changeHippedWall("left",checked)}
      onRightWallChange={checked=>changeHippedWall("right",checked)}
      tileSystem={tileSystem} minTilePitchDeg={minTilePitchDeg}
      leftSidePitchDeg={leftSidePitchDeg} rightSidePitchDeg={rightSidePitchDeg}
      leftHipPitchTooLow={leftHipPitchTooLow} rightHipPitchTooLow={rightHipPitchTooLow}
    />
)}
{roofStyle === "hippedLeanTo" && (
 <RoofOptionsPanel title="Glazing Options">
  <div style={{display:'grid',gridTemplateColumns:isMobile?'1fr':'repeat(2,minmax(0,1fr))',gap:10}}>
   <fieldset style={{margin:0,minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:10}}>
    <legend>Fixed glazing</legend>
    {!!fixedGlazing.candidates?.length&&hippedDesignErrors.length===0&&<>
      <p>Choose a numbered bay on the plan or from the list.</p>
      {React.cloneElement(designPlan,{
        glazingBays:fixedGlazing.bays.filter(bay=>fixedGlazing.candidates.some(candidate=>candidate.bayNumber===bay.bayNumber)),
        onMoveFixedGlazing:undefined,onMoveFrontVent:undefined,onMoveSideVent:undefined,
        selectedGlassBay:selectedHippedBay?.bayNumber,
        onSelectGlassBay:number=>setHippedGlassBay(hippedBayKey(fixedGlazing.candidates.find(bay=>bay.bayNumber===number))),
      })}
    </>}
    <label>Bay
     <select style={inputStyle} value={selectedHippedBay?hippedGlassBay:''} onChange={event=>setHippedGlassBay(event.target.value)}>
      <option value="">Select a bay</option>
      {[['left','Left facet'],['front','Front facet'],['right','Right facet']].filter(([facet])=>fixedGlazing.bays?.some(bay=>bay.facetId===facet)).map(([facet,label])=>
        <optgroup key={facet} label={label}>
          {fixedGlazing.candidates?.filter(bay=>bay.facetId===facet).map(bay=>
            <option key={hippedBayKey(bay)} value={hippedBayKey(bay)}>B{bay.bayNumber}</option>)}
        </optgroup>)}
     </select>
    </label>
    <label>Glass specification
     <select style={inputStyle} value={hippedGlassSpec} onChange={event=>setHippedGlassSpec(event.target.value)}>
      {fixedGlassOptions.map(option=><option key={option.key} value={option.key}>600 mm · {option.label}</option>)}
     </select>
    </label>
    <button type="button" style={primaryBtn} disabled={!selectedHippedBay} onClick={()=>{
     const {facetId,centreMM}=selectedHippedBay;
     updateHippedGlass([...hippedLeanToFixedGlazing,{facetId,centreMM,glassKey:hippedGlassSpec}]);
    }}>Add unit</button>
    {hippedLeanToFixedGlazing.map((unit,index)=>{
     const facetId=unit.facetId??'front';
     const opening=fixedGlazing.openings?.find(bay=>bay.facetId===facetId&&bay.centreMM===unit.centreMM);
     return <p key={hippedBayKey({facetId,centreMM:unit.centreMM})}>{opening?`B${opening.bayNumber} · ${opening.finish}`:`Unit ${index+1}`}{' '}
      <button type="button" onClick={()=>updateHippedGlass(hippedLeanToFixedGlazing.filter((_,i)=>i!==index))}>Remove unit</button>
     </p>;
    })}
    {!fixedGlazing.candidates?.length&&<p>No suitable bay is available.</p>}
    {hippedGlassMessage&&<p role="status">{hippedGlassMessage}</p>}
    {fixedGlazingPricing.error&&<p role="status">{fixedGlazingPricing.error}</p>}
   </fieldset>
      <HippedLeanToVentOptions
        geometry={hippedGeom}
        byFacet={hippedVentQuantities}
        layout={hippedVentLayout}
        pricing={ventPricing}
        inputStyle={inputStyle}
        buttonStyle={primaryBtn}
        onChange={storeHippedVents}
        onPosition={positionHippedFrontVent}
        bays={fixedGlazing.bays}
        renderBayPlan={(bays,selected,onSelect)=>React.cloneElement(designPlan,{
          glazingBays:bays,selectedGlassBay:selected,onSelectGlassBay:onSelect,
          onMoveFixedGlazing:undefined,onMoveFrontVent:undefined,onMoveSideVent:undefined,
        })}
        checkPlacement={quantities=>!hippedLeanToFixedGlazing.length||
          !calculateHippedLeanToGeometry({...hippedGeometryInputs,
            hippedVentQuantities:quantities,hippedLeanToFixedGlazing}).fixedGlazing?.error}
      />
  </div>
 </RoofOptionsPanel>
)}
<div style={{ ...grid2Responsive, gridTemplateColumns: (roofStyle === "leanTo" || roofStyle === "hippedLeanTo") && isAdmin
  ? (isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))") : "repeat(2, minmax(0, 1fr))", marginTop: 14 }}>
  {deliveryFields}
  {(roofStyle === "leanTo" || roofStyle === "hippedLeanTo") && isAdmin && <label>Customer
    <CustomerPicker customers={customers} value={selectedCustomerId} onChange={e=>{const id=e.target.value;setSelectedCustomerId(id);const selected=customers.find(c=>c.id===id);persist({selectedCustomerId:id,customerName:id==='retail'?'Retail':selected?.name||'',discountPct:id==='retail'?0:Number(selected?.discountPct||0)});}} style={{display:"block",width:"100%"}}/>
  </label>}
</div>
          </div>
          <div
  style={{
    marginTop: 14,
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 10,
  }}
>
            <button
              onClick={onGetQuote}
              disabled={tradeSizeBlocked || (isCentralBoss && !centralPricingReady)}
              style={{ ...primaryBtn, width: "100%" }}
              title={
  isCentralBoss && !centralPricingReady
    ? "Complete the central-boss design and Materials closure price"
    : !Number(widthMM) || !Number(projMM)
    ? "Enter width & projection first"
    : !hasDeliveryPostcode
    ? "Enter delivery postcode first"
    : "Generate price & plan"
}
        
        >
              Quote
            </button>
            <button
              onClick={handleSaveQuote}
              disabled={tradeSizeBlocked}
              style={{ ...primaryBtn, width: "100%", background: "#10b981", borderColor: "#10b981" }}
title={
  isCentralBoss && !centralPricingReady
    ? "Complete the central-boss design and Materials closure price"
    : !canQuote
    ? "Enter the required roof details first"
    : !isAdmin && !quoteRef.trim()
    ? "Please enter a customer reference"
    : "Save this quotation"
}
            >
              {editingRecord ? 'Update Quote' : 'Save Quote'}
            </button>

            {editingRecord && <button type="button" disabled={tradeSizeBlocked} onClick={() => handleSaveQuote(true)}
              style={{ ...primaryBtn, width: "100%", background: "#0f766e", borderColor: "#0f766e" }}
              title="Create a new quote number and keep the original quotation">Save as New Quote</button>}

            <button
              onClick={resetAll}
              style={{ ...primaryBtn, width: "100%", background: "#64748b", borderColor: "#64748b" }}
              title={editingRecord ? 'Restore the last saved quotation' : 'Clear the current design'}
            >
              Reset
            </button>
            {quoteError && !showDesignError && (
              <div role="alert" style={{ gridColumn: "1 / -1", color: "#b91c1c", fontSize: 13 }}>
                {quoteError}
              </div>
            )}
          </div>
        </div>

        {roofStyle !== "leanTo" && roofStyle !== "hippedLeanTo" && <FrameThicknessEditor admin={isAdmin} value={frameThicknessMM} onApply={value=>{setFrameThicknessMM(value);if(!leftWall)setLeftSupportDepthMM(value);if(!rightWall)setRightSupportDepthMM(value);persist({frameThicknessMM:value,side_frame_thickness_mm:value,frame_on_mm:value,...(!leftWall?{leftSupportDepthMM:value}:{}),...(!rightWall?{rightSupportDepthMM:value}:{})});}}/>}
        {isAdmin&&roofStyle==='hippedLeanTo'&&<RoofOptionsPanel title="Boss arrangement — admin">
          <label>Boss arrangement
            <select value={bossArrangement} style={inputStyle} onChange={event=>{
              const value=event.target.value;
              setBossArrangement(value);
              setQuoteError("");
              persist({bossArrangement:value});
            }}>
              <option value="offset">Offset bosses</option>
              <option value="central" disabled={leftWall||rightWall}>Single central boss</option>
            </select>
          </label>
        </RoofOptionsPanel>}
        {isAdmin&&roofStyle==='hippedLeanTo'&&<HippedRafterPositionEditor geometry={hippedGeom} ventOpenings={hippedVentLayout.openings} widthMM={num(widthMM)} projectionMM={num(projMM)} positions={hippedRafterPositionsMM} admin={isAdmin} onApply={positions=>{setHippedRafterPositionsMM(positions);persist({hippedRafterPositionsMM:positions});}}/>}
        {hippedGeom?.manualRafterLayout?.valid===false&&<p role="alert">{hippedGeom.manualRafterLayout.errors.join(' ')}</p>}
        {isAdmin&&roofStyle==='leanTo'&&(!ventLayout.active||!ventLayout.error)&&<RafterPositionEditor
          widthMM={num(widthMM)} positions={ventLayout.positions} materials={m} admin={isAdmin}
          showFacetSelector={false} collapsed
          lockedCentresMM={ventLayout.lockedCentresMM} lockedMemberLabel="Opening support — move using the plan arrows"
          automaticPositions={ventLayout.automaticPositions}
          extraControls={<p>Rafter centres from the left internal edge. Moving a vent recalculates the other rafters.</p>}
          onApply={positions=>{
            if(leanToFixedGlazing?.quantity){
              const settings={...leanToFixedGlazing,rafters:positions};
              const result=fixedGlazingLayoutWith(settings);
              const error=result.error??result.fixedGlazingError;
              if(error)return error;
              changeFixedGlazing(settings);
            }else if(ventLayout.active){
              const settings={...roofVentOffsetsMM,rafters:positions};
              const {error}=layoutWithVentSettings(settings);
              if(error)return error;
              storeRoofVents(roofVentQuantities,settings);
            }else{
              setLeanToRafterPositionsMM(positions);persist({leanToRafterPositionsMM:positions});
            }
          }}/>}
        {(roofStyle !== "leanTo" || widthMM !== "")&&summaryMaterials.leanToRafterLayout?.valid===false&&<p role="alert" style={{color:'#b91c1c'}}>{(summaryMaterials.leanToRafterLayout?.errors??summaryMaterials.manufactureGeometry?.manualRafterLayout?.errors??[]).join(' ')}</p>}
        {/* Results */}
        {coveringPricingError && <p role="status">{coveringPricingError}</p>}
        {isCentralBoss && !centralPricingReady && <p role="status">{summaryMaterials.centralTrussCosts?.errors?.join(' ') || 'Complete the central-boss design before quoting.'}</p>}
        {showDesignError && <p role="alert" style={{color:"#b91c1c"}}>{hippedDesignErrors.join(" ")}</p>}
        {!tradeSizeBlocked && !showQuoteResult && hasVentPreview && (
          <div style={{ ...card, marginTop: 16 }}>
            <h2 style={h2}>Plan preview</h2>
            {designPlan}
          </div>
        )}
        {showQuoteResult && (
          <div id="quote-result" style={{ marginTop: 16, display: "grid", gap: 14 }}>
            {/* Plan preview */}
            <div style={card}>
              <h2 style={h2}>Plan preview</h2>
              <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
                {designPlan}
              </div>

              <div style={{ marginTop: 10, color: "#444", display: "grid", gap: 4 }}>
                <div>
                  <b>Internal width</b>: {round(widthMM)} mm · <b>External width</b>: {round(displayExtWidthMM)} mm
                </div>
                <div>
                  <b>Internal projection</b>: {round(projMM)} mm · <b>External projection</b>: {round(displayExtProjectionMM)} mm
                </div>
                <div>
  <b>External Finished Height</b>: {round(externalFinishedHeightMM)} mm
</div>
<div>
  <b>Front Pitch</b>: {Number(pitchDeg || 0).toFixed(1)}°
</div>
{false && (
<>
{roofStyle === "hippedLeanTo" && hippedGeom && (
  <div
    style={{
      marginTop: 16,
      padding: 12,
      border: "2px solid #f59e0b",
      borderRadius: 8,
      background: "#fffbeb",
      fontSize: 13,
      lineHeight: 1.6,
    }}
    
  >
    <h3>
  HIP GEOMETRY / MANUFACTURE DEBUG
</h3>

<div>
  <b>Left Hip Width:</b>{" "}
  {Math.round(hippedGeom.leftHipWidthMM ?? 0)} mm
</div>

<div>
  <b>Pitch-Derived Left HP:</b>{" "}
  {Number(
    hippedGeom.leftPitchDerivedHipWidthMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Pitch-Derived Right HP:</b>{" "}
  {Number(
    hippedGeom.rightPitchDerivedHipWidthMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Input Projection:</b>{" "}
  {Math.round(hippedGeom.projectionMM ?? 0)} mm
</div>

<div>
  <b>Effective Pitch Run:</b>{" "}
  {Math.round(hippedGeom.effectivePitchRunMM ?? 0)} mm
</div>

<div>
  <b>Design Rise:</b>{" "}
  {Math.round(
    hippedGeom.designRiseMM ?? 0
  )} mm
</div>

<div>
  <b>Front-Rafter Face Rise:</b>{" "}
  {Math.round(
    hippedGeom.frontRafterFaceRiseMM ?? 0
  )} mm
</div>

<div>
  <b>Required Internal Wallplate Height:</b>{" "}
  {Math.round(
    hippedGeom.designInternalWallplateHeightMM ?? 0
  )} mm
</div>

<div>
  <b>Required External Wallplate Height:</b>{" "}
  {Math.round(
    hippedGeom.designExternalWallplateHeightMM ?? 0
  )} mm
</div>

<hr style={{ margin: "10px 0" }} />

<div style={{ marginTop: 6 }}>
  <b>FACET GEOMETRY:</b>
</div>

<div>
  Intersection offset:{" "}
  {Number(
    hippedGeom
      ?.rightFacetGeometry
      ?.intersectionOffsetMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>

<div>
  Resolved HP:{" "}
  {Number(
    hippedGeom?.leftPitchDerivedHipWidthMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>


<div>
  EWBS:{" "}
  {Number(
    hippedGeom
      ?.rightFacetGeometry
      ?.externalWallBarSlopeMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>

<div>
  IWBS:{" "}
  {Number(
    hippedGeom
      ?.rightFacetGeometry
      ?.internalWallBarSlopeMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>

<div>
  <b>EWPL:</b>{" "}
  {Number(
    hippedGeom?.horizontalWallplateExternalLengthMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>

<div>
  <b>IWPL:</b>{" "}
  {Number(
    hippedGeom?.horizontalWallplateInternalLengthMM ?? 0
  ).toFixed(1)}{" "}
  mm
</div>

<div>
  <b>Hip Plan Length:</b>{" "}
  {Math.round(hippedGeom.leftHipPlanLengthMM ?? 0)} mm
</div>

<div>
  <b>Hip Pitch:</b>{" "}
  {Number(
    hippedGeom.leftHipPitchDeg ?? 0
  ).toFixed(2)}°
</div>

<div>
  <b>Structural Hip Length:</b>{" "}
  {Math.round(
    hippedGeom.leftHipStructuralLengthMM ?? 0
  )} mm
</div>

<div>
  <b>Spar-Hook Extension:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufacture
      ?.sparHookAllowanceMM ?? 0
  )} mm
</div>

<div>
  <b>Finished Workshop Cut:</b>{" "}
  {Math.round(
    hippedGeom.leftHipFinishedCutLengthMM ?? 0
  )} mm
</div>
<hr style={{ margin: "10px 0" }} />

<div style={{ fontWeight: 800 }}>
  V2 GEOMETRY
</div>

<div>
  <b>V2 Internal Edge B–C:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufactureV2
      ?.internalSlopeLengthMM ?? 0
  )} mm
</div>

<div>
  <b>V2 External Edge A–D:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufactureV2
      ?.externalSlopeLengthMM ?? 0
  )} mm
</div>

<div>
  <b>V2 Horizontal Foot C–E:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufactureV2
      ?.horizontalFootCutMM ?? 0
  )} mm
</div>

<div>
  <b>V2 Vertical Foot D–E:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufactureV2
      ?.verticalFootCutMM ?? 0
  )} mm
</div>

<div>
  <b>V2 Top Vertical Cut A–B:</b>{" "}
  {Math.round(
    hippedGeom.leftHipManufactureV2
      ?.topVerticalCutMM ?? 0
  )} mm
</div>

<div style={{ marginTop: 8 }}>
  <b>Front Horizontal Allowance:</b>{" "}
  {Math.round(
    hippedGeom.frontHipHorizontalAllowanceMM ?? 0
  )} mm
</div>

<div>
  <b>Left Horizontal Allowance:</b>{" "}
  {Math.round(
    hippedGeom.leftHipHorizontalAllowanceMM ?? 0
  )} mm
</div>

<hr style={{ margin: "10px 0" }} />

<div style={{ fontWeight: 800 }}>
  FACET EAVES / SIDE SOFFIT DEBUG
</div>

<hr style={{ margin: "10px 0" }} />

<div style={{ fontWeight: 800 }}>
  FRONT RAFTER TEMPLATE
</div>

<div>
  <b>Pitch:</b>{" "}
  {Number(
    hippedGeom.frontTemplateDebug?.pitchDeg ?? 0
  ).toFixed(2)}°
</div>

<div>
  <b>Entered Soffit:</b>{" "}
  {Number(
    hippedGeom.frontTemplateDebug?.soffitDepthMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Frame + Soffit Foot Run:</b>{" "}
  {Number(
    hippedGeom.frontTemplateDebug
      ?.horizontalFootRunMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Fall Across Foot:</b>{" "}
  {Number(
    hippedGeom.frontTemplateDebug
      ?.verticalFallAcrossFootMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Vertical Plumb Cut:</b>{" "}
  {Number(
    hippedGeom.frontTemplateDebug
      ?.plumbCutHeightMM ?? 0
  ).toFixed(1)} mm
</div>

<hr style={{ margin: "10px 0" }} />

<div style={{ fontWeight: 800 }}>
  LEFT SIDE RAFTER TEMPLATE
</div>

<div>
  <b>Pitch:</b>{" "}
  {Number(
    hippedGeom.leftTemplateDebug?.pitchDeg ?? 0
  ).toFixed(2)}°
</div>

<div>
  <b>Matched Soffit:</b>{" "}
  {Number(
    hippedGeom.leftTemplateDebug?.soffitDepthMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Frame + Soffit Foot Run:</b>{" "}
  {Number(
    hippedGeom.leftTemplateDebug
      ?.horizontalFootRunMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Fall Across Foot:</b>{" "}
  {Number(
    hippedGeom.leftTemplateDebug
      ?.verticalFallAcrossFootMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Vertical Plumb Cut:</b>{" "}
  {Number(
    hippedGeom.leftTemplateDebug
      ?.plumbCutHeightMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Side Soffit — Plumb-Cut Match:</b>{" "}
  {Number(
    hippedGeom.leftPlumbCutMatchedSoffitMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Side Mitre Trim:</b>{" "}
  {Number(
    hippedGeom.leftMitreTrimAllowanceMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Side Soffit — Raw Manufactured:</b>{" "}
  {Number(
    hippedGeom.leftRawManufacturedSoffitMM ?? 0
  ).toFixed(1)} mm
</div>

<div>
  <b>Side Soffit — Rounded Manufactured:</b>{" "}
  {Number(
    hippedGeom.leftRoundedManufacturedSoffitMM ?? 0
  ).toFixed(1)} mm
</div>

<div
  style={{
    marginTop: 10,
    paddingTop: 8,
    borderTop: "2px solid #f59e0b",
    fontWeight: 800,
  }}
>
  Physical finished hip cut target: 4125 mm
</div>
  </div>
)}
{roofStyle === "hippedLeanTo" && hippedGeom && (
  <div>
    {hippedGeom.leftSideRingBeam?.exists && (
      <>
        <b>Left Side Pitch</b>:{" "}
        {Number(leftSidePitchDeg || 0).toFixed(1)}°
      </>
    )}

    {hippedGeom.leftSideRingBeam?.exists &&
      hippedGeom.rightSideRingBeam?.exists && (
        <> · </>
      )}

    {hippedGeom.rightSideRingBeam?.exists && (
      <>
        <b>Right Side Pitch</b>:{" "}
        {Number(rightSidePitchDeg || 0).toFixed(1)}°
      </>
    )}
  </div>
)}
   {roofStyle === "hippedLeanTo" &&
  hippedGeom &&
  hippedGeom.frontTemplateDebug &&
  hippedGeom.leftTemplateDebug && (
    <TemplateGeometryVisualizer
      frontTemplate={
        hippedGeom.frontTemplateDebug
      }
      sideTemplate={
        hippedGeom.leftTemplateDebug
      }
      matchedSideSoffitMM={
        hippedGeom.leftPlumbCutMatchedSoffitMM
      }
      mitreTrimAllowanceMM={
        hippedGeom.leftMitreTrimAllowanceMM
      }
      manufacturedSideSoffitMM={
        hippedGeom.leftRoundedManufacturedSoffitMM
      }
    />
  )}             
{roofStyle === "hippedLeanTo" && hippedGeom && (
  <WallplateGeometryVisualizer
    projectionMM={hippedGeom.projectionMM}
    frontPitchDeg={hippedGeom.frontPitchDeg}

    designRiseMM={hippedGeom.designRiseMM}
    frontRafterFaceRiseMM={
      hippedGeom.frontRafterFaceRiseMM
    }

    effectivePitchRunMM={
      hippedGeom.effectivePitchRunMM
    }

    internalWallplateHeightMM={
      hippedGeom.designInternalWallplateHeightMM
    }

    externalWallplateHeightMM={
      hippedGeom.designExternalWallplateHeightMM
    }

    wallplateThicknessMM={
      hippedGeom.raw?.wallplateThicknessMM ?? 63
    }

    wallplateHeightMM={
      hippedGeom.wallplateHeightMM ?? 220
    }

    ringBeamHeightMM={
      hippedGeom.ringBeamHeightMM ?? 40
    }
  />
)}
{roofStyle === "hippedLeanTo" && hippedGeom && (
  <HippedWallplateFrontVisualizer geometry={hippedGeom} />
)}
</>
)}
                <div>
                  <b>Tile</b>: {tileLabel} — <b>{tileColor}</b>
                </div>
                <div>
                  <b>Fascia/Soffit</b>: <b>{plasticsColor}</b> · <b>Gutter</b>: {gutterProfile} / {gutterColor}, outlet {gutterOutlet}
                </div>
                {tradeGlazing && ventPricing.count > 0 && <div><b>Roof vents</b>: {ventPricing.openingNote ?? ventPricing.specification}</div>}
                {(tradeGlazing||roofStyle==='hippedLeanTo') && fixedGlazing.openings?.length > 0 && <div>
                  <b>Fixed glazing</b>: {roofStyle==='hippedLeanTo'?fixedGlazing.note:<>{fixedGlazing.openings.length} × {fixedGlazing.opening.widthMM} mm · {fixedGlazing.opening.finish} · {fixedGlazing.opening.cappingColour} cappings</>}
                </div>}
              </div>
              
            </div>

            {/* Price summary */}
<div style={card}>
  <h2 style={h2}>Your price</h2>
  <div style={{ display: "grid", gap: 6, fontSize: 16 }}>
    <div>
      Subtotal: <b>£{(pricing.net ?? 0).toFixed(2)}</b>
    </div>
    {ventPricing.count>0&&<div>{ventPricing.openingNote??`Roof vents included: £${(ventPricing.net??0).toFixed(2)} ex VAT`}</div>}
    {(tradeGlazing||roofStyle==='hippedLeanTo') && fixedGlazing.openings?.length > 0 && !pricing.manualFixedGlazingCost &&
      <div>Fixed glazing included: £{(fixedGlazingPricing.net ?? 0).toFixed(2)} ex VAT</div>}
    <div>
      VAT ({((pricing.vatRate ?? 0) * 100).toFixed(0)}%): £{(pricing.vat ?? 0).toFixed(2)}
    </div>
    <div style={{ fontSize: 18 }}>
      Total (gross): <b>£{(pricing.gross ?? 0).toFixed(2)}</b>
    </div>
  </div>
  <div style={{ color: "#6b7280", fontSize: 12, marginTop: 8 }}>
    Quotations are valid for 31 days.
  </div>
</div>
          </div>
        )}
        {roofStyle !== "leanTo" && roofStyle !== "hippedLeanTo" && <div style={{marginTop:16,padding:12,border:"1px solid #d1d5db",borderRadius:8,background:"#f9fafb"}}/>}
      </div>
    </div>
  );
}
