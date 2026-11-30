import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Navigation2, Users, Check, Phone } from 'lucide-react';
import { calcularEdad } from '../utils/helpers';
import { Browser } from '@capacitor/browser';

// --- FUNCIÓN PARA GENERAR IMÁGENES OPTIMIZADAS ---
const getImageUrl = (url, size = 500) => {
  if (!url) return null;
  if (url.startsWith('data:image')) return url;
  if (url.includes('drive.google.com')) {
    const match = url.match(/id=([^&]+)/) || url.match(/\/d\/([^/]+)/);
    if (match && match[1]) return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w${size}`;
  }
  return url;
};

// --- NUEVO: Colores por Etapa (Paleta Monocromática Dorada/Amarilla) ---
const ETAPA_STYLES = {
  'SENDERO': 'bg-[#FFFBE6] text-[#A68A00] ring-1 ring-[#FFE866]',
  'CUMBRE': 'bg-[#FFF2A8] text-[#8C7400] ring-1 ring-[#FFD700]',
  'ENTREGA CRUZ DEL SUR': 'bg-[#FFE866] text-[#735F00] ring-1 ring-[#E6C200]',
  'CRUZ DEL SUR': 'bg-[#FFD700] text-[#4D4000] ring-1 ring-[#CCA800] font-black shadow-sm',
};

// --- NUEVO: Colores por comunidad ---
const COMUNIDAD_COLORS = {
  'KUYENQUITRAL': '#7F00FF',
  'ANTUMAWIDA': '#9932CC',
  'KAYISAYA': '#BA55D3',
  'QURIQALA': '#DDA0DD',
  'DEFAULT': '#4B0082'
};

export function PioneroCard({ pionero, onClick, isSelectionMode, isSelected }) {
  const fechaLimpia = pionero.fechaNacimiento ? pionero.fechaNacimiento.split('T')[0] : '';
  const edad = calcularEdad(fechaLimpia);
  const etapaStyle = ETAPA_STYLES[pionero.etapa] ?? 'bg-[#4B0082]/10 text-[#4B0082]';

  const abrirWhatsApp = async (telefono) => {
    if (!telefono) return;
    const telLimpio = telefono.replace(/\D/g, '');
    await Browser.open({ url: `https://wa.me/${telLimpio}` });
  };

  const abrirMaps = async (lat, lng) => {
    await Browser.open({ url: `https://maps.google.com/?q=${lat},${lng}` });
  };

  const llamarTelefono = (telefono) => {
    if (!telefono) return;
    window.open(`tel:${telefono}`, '_system');
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      onClick={onClick}
      className={`bg-white rounded-[1.5rem] shadow-sm active:scale-[0.98] transition-all flex flex-col overflow-hidden cursor-pointer border-2 ${isSelectionMode && isSelected ? 'border-[#FFD700]' : 'border-transparent'
        }`}
    >
      {/* ── Foto con Animación ── */}
      <motion.div
        layoutId={`photo-${pionero.id}`}
        className="w-full h-44 bg-gray-100 flex items-center justify-center relative overflow-hidden"
      >
        {/* 👇 AQUÍ ESTABA EL ERROR: Faltaba abrir el condicional con {pionero.photoUrl ? ... 👇 */}
        {pionero.photoUrl ? (
          <img
            src={getImageUrl(pionero.photoUrl, 300)}  /* 👈 Versión de 300px para la tarjeta */
            alt=""
            className="w-full h-full object-cover"
            loading="lazy" /* 👈 Lazy loading para que cargue ultra rápido */
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#4B0082]/5 to-[#4B0082]/15">
            <Users className="w-20 h-20 text-[#4B0082]/25" />
          </div>
        )}

        <motion.div
          layoutId={`age-${pionero.id}`}
          className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-[#4B0082] shadow-sm"
        >
          {edad >= 0 ? `${edad} años` : '—'}
        </motion.div>

        <AnimatePresence>
          {isSelectionMode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#4B0082]/10 backdrop-blur-[1px] flex items-center justify-center"
            >
              <div
                className={`w-10 h-10 rounded-full border-4 flex items-center justify-center transition-all ${isSelected ? 'bg-[#FFD700] border-[#FFD700]' : 'border-white/80 bg-white/20'
                  }`}
              >
                {isSelected && <Check className="w-6 h-6 text-[#4B0082]" />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ── Contenido ── */}
      <div className="p-4 flex-1">
        <h3 className="text-base font-bold text-gray-800 leading-tight mb-0.5">{pionero.name}</h3>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
          {pionero.rut}
        </p>

        <div className="flex items-center justify-between border-t border-gray-50 pt-3">

          <div className="flex flex-col gap-1.5">
            <span className={`text-[10px] w-max px-2 py-1 rounded-md font-bold uppercase tracking-wider ${etapaStyle}`}>
              {pionero.etapa}
            </span>

            {pionero.comunidad && (
              <span
                className="text-[10px] w-max px-2 py-1 rounded-md font-bold uppercase tracking-wider text-white shadow-sm"
                style={{ backgroundColor: COMUNIDAD_COLORS[pionero.comunidad] || COMUNIDAD_COLORS.DEFAULT }}
              >
                {pionero.comunidad}
              </span>
            )}
          </div>

          <div className="flex gap-2">
            {/* Botón de Llamada Tradicional */}
            {pionero.telefono && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  llamarTelefono(pionero.telefono);
                }}
                className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-[#4B0082] transition-colors hover:bg-purple-100"
                title="Llamar"
              >
                <Phone className="w-4 h-4" />
              </button>
            )}

            {/* WhatsApp */}
            {pionero.telefono && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  abrirWhatsApp(pionero.telefono);
                }}
                className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600 transition-colors hover:bg-green-100"
                title="Abrir WhatsApp"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            )}

            {/* Google Maps */}
            {pionero.coords && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  abrirMaps(pionero.coords[0], pionero.coords[1]);
                }}
                className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 transition-colors hover:bg-blue-100"
                title="Ver en mapa"
              >
                <Navigation2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}