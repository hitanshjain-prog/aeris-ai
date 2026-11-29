import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { StationPoint } from '../types/aeris';
import { getAqiHexColor } from '../utils/api';

interface PollutionMapProps {
  center: { latitude: number; longitude: number; city: string; neighbourhood: string };
  stations: StationPoint[];
}

export function PollutionMap({ center, stations }: PollutionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, {
        center: [center.latitude, center.longitude],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    map.setView([center.latitude, center.longitude], 12);

    // Clear existing circle markers
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker || layer instanceof L.Circle) {
        map.removeLayer(layer);
      }
    });

    stations.forEach((st) => {
      const color = getAqiHexColor(st.aqi);
      L.circle([st.latitude, st.longitude], {
        color,
        fillColor: color,
        fillOpacity: 0.18,
        radius: 1300,
        weight: 1.5,
      }).addTo(map);

      const marker = L.circleMarker([st.latitude, st.longitude], {
        radius: 9,
        fillColor: color,
        color: '#0B2B22',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.95,
      }).addTo(map);

      marker.bindPopup(
        `<div style="font-family: Inter, sans-serif; min-width: 170px;">
          <div style="font-weight: 700; color: #0B2B22; margin-bottom: 4px;">${st.name}</div>
          <div style="font-size: 13px;">AQI: <strong>${st.aqi}</strong> (${st.category})</div>
          <div style="font-size: 12px; color: #475569;">PM2.5: ${st.pm25} µg/m³</div>
          <div style="font-size: 11px; color: #64748b; margin-top: 4px;">Origin: ${st.dataOrigin.replace('_', ' ')}</div>
        </div>`
      );
    });
  }, [center.latitude, center.longitude, stations]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full rounded-xl overflow-hidden border border-[#DCE8E2] z-0 relative"
    />
  );
}
