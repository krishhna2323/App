import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, LayersControl } from "react-leaflet";
import L from "leaflet";

const { BaseLayer } = LayersControl;

// Fix default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const STORAGE_KEY = "vayu_map_style";

function busIcon(status) {
  return L.divIcon({
    className: "",
    html: `<div class="bus-marker ${status}">🚌</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

export default function BusMap({ buses = [], routes = [], height = "100%", focusBusId = null }) {
  const [center, setCenter] = useState([12.9716, 77.5946]);
  const [defaultStyle] = useState(() => localStorage.getItem(STORAGE_KEY) || "Streets");

  useEffect(() => {
    if (focusBusId) {
      const b = buses.find((x) => x.id === focusBusId);
      if (b?.current_lat) setCenter([b.current_lat, b.current_lng]);
    } else if (buses.length && buses[0].current_lat) {
      setCenter([buses[0].current_lat, buses[0].current_lng]);
    }
    // eslint-disable-next-line
  }, [focusBusId, buses.length]);

  const onBaseChange = (e) => { try { localStorage.setItem(STORAGE_KEY, e.name); } catch {} };

  return (
    <div style={{ height }} className="rounded-2xl overflow-hidden border" data-testid="bus-map">
      <MapContainer center={center} zoom={12} scrollWheelZoom={true} key={`${center[0]}-${center[1]}`}
        whenReady={(m) => m.target.on("baselayerchange", onBaseChange)}>
        <LayersControl position="topright">
          <BaseLayer checked={defaultStyle === "Streets"} name="Streets">
            <TileLayer attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          </BaseLayer>
          <BaseLayer checked={defaultStyle === "Satellite"} name="Satellite">
            <TileLayer attribution="Tiles &copy; Esri"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
          </BaseLayer>
          <BaseLayer checked={defaultStyle === "Topographic"} name="Topographic">
            <TileLayer attribution="&copy; OpenTopoMap (CC-BY-SA)"
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" />
          </BaseLayer>
          <BaseLayer checked={defaultStyle === "Dark"} name="Dark">
            <TileLayer attribution="&copy; CARTO"
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
          </BaseLayer>
          <BaseLayer checked={defaultStyle === "Light"} name="Light">
            <TileLayer attribution="&copy; CARTO"
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
          </BaseLayer>
        </LayersControl>
        {routes.map((r) => (
          <Polyline
            key={r.id}
            positions={r.stops.map((s) => [s.lat, s.lng])}
            pathOptions={{ color: "#0EA5E9", weight: 4, opacity: 0.55, dashArray: "8 6" }}
          />
        ))}
        {routes.flatMap((r) => r.stops.map((s) => (
          <CircleMarker key={`${r.id}-${s.id}`} center={[s.lat, s.lng]} radius={6}
            pathOptions={{ color: "white", fillColor: "#0EA5E9", fillOpacity: 1, weight: 3 }}>
            <Popup>{s.name}</Popup>
          </CircleMarker>
        )))}
        {buses.filter((b) => b.current_lat != null).map((b) => (
          <Marker key={b.id} position={[b.current_lat, b.current_lng]} icon={busIcon(b.status)}>
            <Popup>
              <div className="font-semibold">{b.bus_number}</div>
              <div className="text-xs">Status: {b.status}</div>
              <div className="text-xs">Speed: {Math.round(b.speed || 0)} km/h</div>
              {b.eta_minutes != null && <div className="text-xs">ETA next stop: <b>{b.eta_minutes} min</b></div>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
