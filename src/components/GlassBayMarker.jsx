import React from 'react';

export default function GlassBayMarker({ x, y, number, selected, onSelect }) {
  return (
    <g role="button" tabIndex={0} aria-label={`Select bay B${number}`} aria-pressed={selected}
      style={{ cursor: 'pointer' }} onClick={() => onSelect(number)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(number);
        }
      }}>
      <rect x={x - 18} y={y - 12} width={36} height={24} rx={5}
        fill={selected ? '#1d4ed8' : '#fff'} stroke="#2563eb" />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="14"
        fontWeight="700" fill={selected ? '#fff' : '#1e3a8a'}>B{number}</text>
    </g>
  );
}
