import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Tent, Map, Menu, RefreshCw, Star, LayoutDashboard,
  CheckSquare, Plus, X, Users, Calendar, Shield
} from 'lucide-react';
import usePionerosStore from './store/usePionerosStore';
import useCicloStore from './store/useCicloStore';

import PionerosScreen from './components/PionerosScreen';
import CicloScreen from './components/CicloScreen';
import ProgresionScreen from './components/ProgresionScreen';
import DashboardScreen from './components/DashboardScreen';
import MapaUnidad from './components/MapaUnidad';
import { defineCustomElements } from '@ionic/pwa-elements/loader';

// Activamos los elementos web de la cámara
defineCustomElements(window);

const App = () => {
  const { fetchPioneros, isLoading } = usePionerosStore();
  const { fetchCiclo } = useCicloStore();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [showDrawer, setShowDrawer] = useState(false);
  const [showMap, setShowMap] = useState(false);

  // Mantenemos el estado de selección aquí para que el Header lo controle
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Estado para el modal de Ciclo
  const [showCicloAddModal, setShowCicloAddModal] = useState(false);
  const [ocultarBotonCiclo, setOcultarBotonCiclo] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F0FA] text-gray-900 font-['Lexend'] selection:bg-indigo-100 flex flex-col relative w-full lg:max-w-md mx-auto shadow-2xl">

      {/* --- DRAWER (Menú Lateral) --- */}
      <AnimatePresence>
        {showDrawer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/50" onClick={() => setShowDrawer(false)}>
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="bg-white w-3/4 max-w-sm h-full flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="bg-[#4B0082] p-6 pb-8 text-white relative">
                <button onClick={() => setShowDrawer(false)} className="absolute top-6 right-4"><X className="w-6 h-6" /></button>
                <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4 bg-white/10 overflow-hidden backdrop-blur">
                  <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }} />
                  <Tent className="w-10 h-10 text-[#FFD700] absolute hidden" />
                </div>
                <h2 className="text-xl font-bold">Alegre Juventud</h2>
                <p className="text-sm font-bold text-[#FFD700] tracking-wider mt-1 opacity-90">MENÚ PRINCIPAL</p>
              </div>
              <div className="flex-1 py-4">
                <button onClick={() => { setShowDrawer(false); setShowMap(true); }} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors text-left text-gray-700 font-bold text-sm">
                  <Map className="w-5 h-5 text-[#4B0082]" /> Mapa de Integrantes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- HEADER ADAPTABLE --- */}
      <header className="bg-[#4B0082] text-white px-3 sm:px-4 py-3 flex items-center justify-between shadow-md z-20 sticky top-0 transition-colors gap-2">

        {/* LADO IZQUIERDO: Menú, Logo y Texto */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">

          <button onClick={() => setShowDrawer(true)} className="p-1 active:scale-90 transition-transform flex-shrink-0">
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/10 overflow-hidden flex items-center justify-center shadow-inner flex-shrink-0">
              <img src="/logo.png" className="w-full h-full object-cover" onError={(e) => e.target.style.display = 'none'} alt="" />
              <Tent className="w-4 h-4 text-[#FFD700] absolute -z-10" />
            </div>

            <span
              className="text-[22px] sm:text-[27px] text-[#FFD700] truncate"
              style={{
                fontFamily: "'Rastanty Cortez', cursive",
                lineHeight: '1.15',
                fontWeight: 'normal',
                display: 'block',
                marginTop: '2px',
              }}
            >
              Alegre Juventud
            </span>
          </div>
        </div>

        {/* LADO DERECHO: Botones */}
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          <AnimatePresence>
            {activeTab === 'datos' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <button
                  onClick={() => setIsSelectionMode(!isSelectionMode)}
                  className={`p-2 rounded-full transition-all active:scale-90 ${isSelectionMode ? 'bg-[#FFD700] text-[#4B0082]' : ''}`}
                >
                  <CheckSquare className="w-5 h-5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => { fetchPioneros(); fetchCiclo(); }}
            aria-label="Sincronizar"
            className={`p-2 active:scale-90 transition-transform ${isLoading ? 'animate-spin text-[#FFD700]' : ''}`}
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* --- CONTENIDO PRINCIPAL (El Switcher de Pantallas) --- */}
      <main className="flex-1 overflow-x-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && <DashboardScreen key="dashboard" />}
          {activeTab === 'datos' && <PionerosScreen key="datos" isSelectionMode={isSelectionMode} setIsSelectionMode={setIsSelectionMode} />}
          {activeTab === 'ciclo' && <CicloScreen key="ciclo" isAddOpen={showCicloAddModal} onCloseAdd={() => setShowCicloAddModal(false)} setOcultarBotonCiclo={setOcultarBotonCiclo} />}
          {activeTab === 'progresion' && <ProgresionScreen key="progresion" />}
        </AnimatePresence>
      </main>

      {/* --- BOTÓN FLOTANTE DEL CICLO --- */}
      <AnimatePresence mode="wait">
        {activeTab === 'ciclo' && !ocultarBotonCiclo && (
          <motion.button
            key="btn-ciclo"
            initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ duration: 0.2 }}
            onClick={() => setShowCicloAddModal(true)}
            className="fixed bottom-24 right-5 w-14 h-14 bg-[#4B0082] text-white rounded-full shadow-xl flex items-center justify-center z-[100] active:scale-95"
          >
            <Plus className="w-7 h-7" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* --- BARRA DE NAVEGACIÓN INFERIOR (Los 4 Tabs Ordenados) --- */}
      <nav className="fixed bottom-0 w-full lg:max-w-md bg-[#4B0082] text-white z-40 flex justify-around items-center px-1 sm:px-2 pt-2 pb-5 shadow-[0_-4px_10px_rgba(0,0,0,0.1)]">

        {/* BOTÓN 1: INICIO */}
        <button
          onClick={() => { setActiveTab('dashboard'); setIsSelectionMode(false); }}
          className={`flex flex-col items-center justify-center w-full space-y-1 transition-colors ${activeTab === 'dashboard' ? 'text-[#FFD700]' : 'text-white/60 hover:text-white/80'}`}
        >
          <LayoutDashboard className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${activeTab === 'dashboard' ? 'scale-110' : ''}`} />
          <span className="text-[9px] sm:text-[10px] font-bold tracking-wide uppercase">Inicio</span>
        </button>

        {/* BOTÓN 2: PIONER@S */}
        <button
          onClick={() => setActiveTab('datos')}
          className={`flex flex-col items-center justify-center w-full space-y-1 transition-colors ${activeTab === 'datos' ? 'text-[#FFD700]' : 'text-white/60 hover:text-white/80'}`}
        >
          <Users className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${activeTab === 'datos' ? 'scale-110' : ''}`} />
          <span className="text-[9px] sm:text-[10px] font-bold tracking-wide uppercase">Pioner@s</span>
        </button>

        {/* BOTÓN 3: CICLO */}
        <button
          onClick={() => { setActiveTab('ciclo'); setIsSelectionMode(false); }}
          className={`flex flex-col items-center justify-center w-full space-y-1 transition-colors ${activeTab === 'ciclo' ? 'text-[#FFD700]' : 'text-white/60 hover:text-white/80'}`}
        >
          <Calendar className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${activeTab === 'ciclo' ? 'scale-110' : ''}`} />
          <span className="text-[9px] sm:text-[10px] font-bold tracking-wide uppercase">Ciclo</span>
        </button>

        {/* BOTÓN 4: PROGRESIÓN */}
        <button
          onClick={() => { setActiveTab('progresion'); setIsSelectionMode(false); }}
          className={`flex flex-col items-center justify-center w-full space-y-1 transition-colors ${activeTab === 'progresion' ? 'text-[#FFD700]' : 'text-white/60 hover:text-white/80'}`}
        >
          <Star
            className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform ${activeTab === 'progresion' ? 'scale-110' : ''}`}
            fill={activeTab === 'progresion' ? 'currentColor' : 'none'}
          />
          <span className="text-[9px] sm:text-[10px] font-bold tracking-wide uppercase">Progresión</span>
        </button>

      </nav>

      {/* --- MAPA DE LA UNIDAD --- */}
      <AnimatePresence>
        {showMap && <MapaUnidad key="mapa" onClose={() => setShowMap(false)} />}
      </AnimatePresence>

    </div>
  );
};

export default App;