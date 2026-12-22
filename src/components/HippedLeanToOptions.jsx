// src/components/HippedLeanToOptions.jsx
import React from "react";
import RoofOptionsPanel from "./RoofOptionsPanel";

export default function HippedLeanToOptions({
  bossArrangement, centralBossPositionMM, frameInput,
  leftHip, setLeftHip, rightHip, setRightHip,
  leftHipWidthMM, rightHipWidthMM, leftBossPosition, rightBossPosition,
  onLeftBossPosition, onRightBossPosition,
  requestedLeftSidePitchDeg, setRequestedLeftSidePitchDeg,
  requestedRightSidePitchDeg, setRequestedRightSidePitchDeg,
  leftWall, onLeftWallChange, rightWall, onRightWallChange,
  tileSystem, minTilePitchDeg, leftSidePitchDeg, rightSidePitchDeg,
  leftHipPitchTooLow, rightHipPitchTooLow, inputStyle,
}) {
  const central = bossArrangement === "central";
  return (
  <>
    <RoofOptionsPanel title="Configuration">
    {frameInput}
    {central && <p>Both hips meet one boss at {Number(centralBossPositionMM).toFixed(1)}mm from the internal left frame. Side pitches are calculated automatically. Gusset / closure bottom width: 595mm.</p>}

    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(185px,1fr))",gap:12,alignItems:"start"}}>
      {[
        {side:"Left",enabled:leftHip,wall:leftWall,setEnabled:setLeftHip,pitch:leftSidePitchDeg,requested:requestedLeftSidePitchDeg,
          setPitch:setRequestedLeftSidePitchDeg,position:leftBossPosition,setPosition:onLeftBossPosition,width:leftHipWidthMM},
        {side:"Right",enabled:rightHip,wall:rightWall,setEnabled:setRightHip,pitch:rightSidePitchDeg,requested:requestedRightSidePitchDeg,
          setPitch:setRequestedRightSidePitchDeg,position:rightBossPosition,setPosition:onRightBossPosition,width:rightHipWidthMM},
      ].map(({side,enabled,wall,setEnabled,pitch,requested,setPitch,position,setPosition,width})=><div key={side}>
        <label><input type="checkbox" disabled={central||wall} checked={enabled}
          onChange={event=>setEnabled(event.target.checked)}/> {side} Hip</label>
        {enabled&&<>
          <label style={{display:"block",marginTop:6}}>{side} side pitch (°)
            <input type="number" min="0.1" max="89.9" step="0.1" disabled={central}
              value={central?Number(pitch).toFixed(1):requested}
              placeholder={pitch>0?Number(pitch).toFixed(1):"Automatic"}
              onChange={event=>setPitch(event.target.value)} style={inputStyle}/>
          </label>
          {!central&&<label style={{display:"block",marginTop:6}}>{side} boss from {side.toLowerCase()} frame (mm)
            <input type="number" min="1" step="any" value={position} placeholder={String(Math.round(width))}
              onChange={event=>setPosition(event.target.value)} style={inputStyle}/>
          </label>}
        </>}
      </div>)}

  <label>
    <input
      type="checkbox"
      checked={leftWall}
      onChange={event=>onLeftWallChange(event.target.checked)}
    />{" "}
    Left Wall Present
  </label>

  <label>
    <input
      type="checkbox"
      checked={rightWall}
      onChange={event=>onRightWallChange(event.target.checked)}
    />{" "}
    Right Wall Present
  </label>
</div>
    </RoofOptionsPanel>
{(leftHipPitchTooLow || rightHipPitchTooLow) && (
  <div
    style={{
      marginTop: 10,
      padding: 10,
      border: "1px solid #fca5a5",
      borderRadius: 6,
      background: "#fef2f2",
      color: "#991b1b",
      fontSize: 13,
    }}
  >
    {leftHipPitchTooLow && (
      <div>
        ⚠ Left side pitch is {leftSidePitchDeg.toFixed(1)}°, below the minimum{" "}
        {minTilePitchDeg}° for {tileSystem === "liteslate" ? "LiteSlate" : "Britmet"}.
        {central ? 'Raise the front pitch or review the roof dimensions.' : 'Reduce the left hip width or raise the front pitch.'}
      </div>
    )}

    {rightHipPitchTooLow && (
      <div>
        ⚠ Right side pitch is {rightSidePitchDeg.toFixed(1)}°, below the minimum{" "}
        {minTilePitchDeg}° for {tileSystem === "liteslate" ? "LiteSlate" : "Britmet"}.
        {central ? 'Raise the front pitch or review the roof dimensions.' : 'Reduce the right hip width or raise the front pitch.'}
      </div>
    )}
  </div>
)}
    {!leftHip && !rightHip && (
      <p style={{ color: "#b91c1c", margin: "10px 0 0" }}>
        With both hips removed, use the Lean-To template.
      </p>
    )}
  </>
);
}
