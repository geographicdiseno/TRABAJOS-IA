import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft, MapPin, Navigation2, Crosshair, Users } from 'lucide-react';
import usePionerosStore from '../store/usePionerosStore';
import { Browser } from '@capacitor/browser';

// ── Ícono rojo custom (SVG pin estilo Google) ──
const redIcon = L.divIcon({
  html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="42">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24S24 21 24 12C24 5.4 18.6 0 12 0z"
      fill="#690975ff" stroke="white" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="5" fill="white"/>
  </svg>`,
  className: '',
  iconSize: [28, 42],
  iconAnchor: [14, 42],
  popupAnchor: [0, -46],
});

// ── Ícono azul para posición del usuario ──
const userIcon = L.divIcon({
  html: `<div style="width:18px;height:18px;background:#3B82F6;border:3px solid white;border-radius:50%;box-shadow:0 0 0 5px rgba(59,130,246,0.25)"></div>`,
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// Centra el mapa cuando cambia la posición del usuario
function UserLocationMarker({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 13, { animate: true });
  }, [position, map]);
  if (!position) return null;
  return (
    <Marker position={position} icon={userIcon}>
      <Popup><span className="font-bold text-blue-600">📍 Tu ubicación</span></Popup>
    </Marker>
  );
}

// ─────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────
export default function MapaUnidad({ onClose }) {
  const { pioneros } = usePionerosStore();
  const [userPos, setUserPos] = useState(null);
  const [geoError, setGeoError] = useState(null);
  const [isGettingPos, setIsGettingPos] = useState(true);

  // Obtener posición del dispositivo
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGeoError('Geolocalización no disponible');
      setIsGettingPos(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // CORRECCIÓN 1: Usamos la variable correcta y detenemos el spinner
        setUserPos([latitude, longitude]);
        setIsGettingPos(false);
      },
      (error) => {
        console.error("Error de GPS:", error);
        setGeoError("No se pudo obtener tu ubicación");
        setIsGettingPos(false); // Detenemos el spinner si hay error
      },
      {
        enableHighAccuracy: true,
        timeout: 8000, // Le damos 8 segundos al celular para conectar con los satélites
        maximumAge: 0
      }
    );
  }, []);

  // Abre Google Maps nativo con ruta desde posición actual → destino
  const handleNavigate = async (destCoords) => {
    const dest = `${destCoords[0]},${destCoords[1]}`;
    
    // URL Oficial de Google Maps (reconocida mundialmente por celulares)
    const url = userPos
      ? `https://www.google.com/maps/dir/?api=1&origin=${userPos[0]},${userPos[1]}&destination=${dest}&travelmode=driving`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
    
    try {
      // 1. Intenta abrirlo con Capacitor (ideal para celulares Android/iOS)
      await Browser.open({ url });
    } catch (error) {
      console.error("Error al abrir con Browser de Capacitor:", error);
      // 2. Si falla (ej: estás probando en el navegador del PC), usa el plan B
      window.open(url, '_system');
    }
  };

  const mappedPioneros = pioneros.filter((p) => p.coords);
  const defaultCenter = userPos || [-33.4569, -70.6482];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-white flex flex-col">

      {/* Header */}
      <header className="bg-[#4B0082] text-white px-4 py-4 flex items-center gap-4 shadow-md flex-shrink-0">
        <button onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors active:scale-90">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="flex-1">
          <h1 className="text-base font-black">Mapa de Integrantes</h1>
          <p className="text-xs text-[#FFD700] font-bold">{mappedPioneros.length} pioneros mapeados</p>
        </div>
        {isGettingPos && (
          <div className="flex items-center gap-2 text-[#FFD700]">
            <Crosshair className="w-5 h-5 animate-spin" />
            <span className="text-xs font-bold">GPS...</span>
          </div>
        )}
      </header>

      {/* Mapa */}
      <div className="flex-1 relative">
        <MapContainer center={defaultCenter} zoom={12} className="w-full h-full" zoomControl={false}>
          <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            attribution="© OpenStreetMap / CartoDB" />

          {/* Posición usuario */}
          <UserLocationMarker position={userPos} />

          {/* Marcadores rojo por pionero */}
          {mappedPioneros.map((p) => (
            <Marker key={p.id} position={p.coords} icon={redIcon}>
              <Popup maxWidth={230}>
                <div className="flex flex-col items-center gap-2 p-1 text-center">
                  {p.photoUrl ? (
                    <img src={p.photoUrl} alt={p.name}
                      className="w-14 h-14 rounded-full object-cover border-2 border-[#4B0082]" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-[#4B0082]/10 flex items-center justify-center">
                      <Users className="w-7 h-7 text-[#4B0082]/40" />
                    </div>
                  )}
                  <div>
                    <p className="font-black text-gray-900 text-sm leading-tight">{p.name}</p>
                    {/* CORRECCIÓN 3: Eliminamos la etiqueta {p.etapa} */}
                    {p.direccion && <p className="text-[10px] text-gray-500 font-bold mt-1 leading-tight">{p.direccion}</p>}
                    {p.comuna && !p.direccion && <p className="text-[10px] text-gray-500 font-bold mt-1 leading-tight">{p.comuna}</p>}
                  </div>

                  {/* Botón grande Cómo llegar */}
                  <button onClick={() => handleNavigate(p.coords)}
                    className="w-full bg-[#4B0082] text-white px-4 py-2.5 rounded-xl text-xs font-black
                      flex items-center justify-center gap-2 active:scale-95 shadow-md mt-1">
                    <Navigation2 className="w-4 h-4" /> Cómo llegar
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Pill inferior */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur px-5 py-3
          rounded-full shadow-lg flex items-center gap-3 z-[400] whitespace-nowrap">
          <MapPin className="w-5 h-5 text-red-500" />
          <span className="font-black text-[#4B0082] text-sm">{mappedPioneros.length} Pioneros</span>
          {userPos && (
            <>
              <div className="w-px h-5 bg-gray-200" />
              <div className="w-3 h-3 rounded-full bg-blue-400 ring-2 ring-blue-200" />
              <span className="text-xs font-bold text-gray-500">Tú aquí</span>
            </>
          )}
        </div>

        {/* Banner de error de geolocalizacion */}
        {geoError && (
          <div className="absolute top-3 left-3 right-3 bg-amber-50 border border-amber-200
            text-amber-700 text-xs font-bold p-3 rounded-xl z-[400] flex items-center gap-2">
            <Navigation2 className="w-4 h-4 flex-shrink-0" />
            {geoError}. Mostrando Santiago.
          </div>
        )}
      </div>
    </motion.div>
  );
}