import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenTool, ArrowLeft, Star, MessageSquare, Users, ChevronDown, Search } from 'lucide-react';
import usePionerosStore from '../store/usePionerosStore';
import { calcularEdad } from '../utils/helpers';

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('data:image')) return url;
  if (url.includes('drive.google.com')) {
    const match = url.match(/id=([^&]+)/) || url.match(/\/d\/([^/]+)/);
    if (match && match[1]) return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w500`;
  }
  return url;
};

const COMPETENCIAS_PIONEROS = [
  "Medio Ambiente", "Cultura", "Comunicación",
  "Actividad Física", "Innovación", "Ciudadanía", "Trabajo en Equipo"
];

const ESTADOS_PROMESA = ["No promesado", "Solicita promesa", "Promesado"];

// 🟢 MICRO-COMPONENTE: Para el "Leer más"
const ComentarioExpandible = ({ texto }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const text = texto || 'Sin observaciones registradas en este periodo.';
  const maxLength = 150;

  if (text.length <= maxLength) {
    return <p className="text-sm text-[#4b444f] leading-relaxed">{text}</p>;
  }

  return (
    <div className="flex flex-col relative text-sm text-[#4b444f] leading-relaxed">
      <p className={`transition-all duration-300 ease-in-out ${!isExpanded ? "line-clamp-3" : ""}`}>
        {text}
      </p>

      {!isExpanded && (
        <div className="absolute bottom-6 left-0 right-0 h-8 bg-gradient-to-t from-[#f7f2fc] to-transparent pointer-events-none" />
      )}

      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="self-end mt-1 text-xs font-bold text-[#7b41b3] hover:text-[#2E0854] transition-colors flex items-center gap-1 z-10"
      >
        {isExpanded ? 'Ver menos' : 'Leer más...'}
      </button>
    </div>
  );
};

export default function ProgresionScreen() {
  const pioneros = usePionerosStore(state => state.pioneros);
  const updateProgression = usePionerosStore(state => state.updateProgression);

  const [showProgressionEdit, setShowProgressionEdit] = useState(false);
  const [pioneroViendoId, setPioneroViendoId] = useState(null);
  const [accords, setAccords] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const pioneroViendo = pioneros.find(p => p.id === pioneroViendoId);

  const toggleAccord = (comunidad) => {
    setAccords(prev => ({ ...prev, [comunidad]: !prev[comunidad] }));
  };

  // ── VARIANTES DE ANIMACIÓN PARA LAS TARJETAS (Estilo Dashboard) ──
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  // 🟢 MODAL DE EDICIÓN
  const ProgressionEditModal = ({ preselectedId }) => {
    const [selectedIdsLocal, setSelectedIdsLocal] = useState(preselectedId || '');
    const [competenciasActivas, setCompetenciasActivas] = useState([]);
    const [comentario, setComentario] = useState('');
    const [promesa, setPromesa] = useState('No promesado');
    const [lugarPromesa, setLugarPromesa] = useState('');

    const pioneroSeleccionado = pioneros.find(p => p.id === selectedIdsLocal);

    useEffect(() => {
      if (selectedIdsLocal) {
        const pExistente = pioneros.find(p => p.id === selectedIdsLocal) || {};
        setCompetenciasActivas(pExistente.competencia ? pExistente.competencia.split(',').map(c => c.trim()).filter(Boolean) : []);
        setComentario(pExistente.comentario || '');

        let estadoInicialPromesa = pExistente.promesa;
        if (!estadoInicialPromesa || estadoInicialPromesa === 'No') estadoInicialPromesa = 'No promesado';
        setPromesa(estadoInicialPromesa);

        setLugarPromesa(pExistente.lugarPromesa || '');
      } else {
        setCompetenciasActivas([]);
        setComentario('');
        setPromesa('No promesado');
        setLugarPromesa('');
      }
    }, [selectedIdsLocal, pioneros]);

    const toggleCompetencia = (comp) => {
      setCompetenciasActivas(prev => prev.includes(comp) ? prev.filter(c => c !== comp) : [...prev, comp]);
    };

    return (
      <div className="fixed inset-0 z-[70] bg-[#2E0854]/40 backdrop-blur-md flex items-center justify-center p-6 font-['Lexend']">
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#fdf8ff] rounded-xl p-8 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">

          <h3 className="font-bold text-[#2E0854] mb-1 text-xl">Actualizar Progresión</h3>

          {preselectedId ? (
            <div className="mb-6">
              <span className="text-[15px] font-bold text-[#7b41b3] block pb-3 border-b border-[#e5e1ea]">
                {pioneroSeleccionado?.name}
              </span>
            </div>
          ) : (
            <select className="w-full p-4 mt-5 bg-white rounded-xl outline-none text-sm font-medium text-[#1c1b22] mb-6 border border-[#cdc3d1] focus:border-[#7b41b3] transition-colors" value={selectedIdsLocal} onChange={e => setSelectedIdsLocal(e.target.value)}>
              <option value="">Selecciona Pionero...</option>
              {pioneros.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}

          <div className="mb-6">
            <span className="text-xs font-medium text-[#7c7480] uppercase tracking-widest mb-3 block">Estado de la Promesa</span>
            <div className="flex flex-wrap gap-2">
              {ESTADOS_PROMESA.map(est => (
                <button
                  key={est}
                  onClick={() => setPromesa(est)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${promesa === est
                    ? 'bg-[#E6B800] text-[#2E0854] shadow-sm'
                    : 'bg-white text-[#7c7480] border border-[#cdc3d1] hover:bg-[#f7f2fc]'
                    }`}
                >
                  {est}
                </button>
              ))}
            </div>
          </div>

          <input
            placeholder="Lugar de la promesa (Ej: Picarquín)"
            className="w-full p-4 bg-white rounded-xl border border-[#cdc3d1] outline-none text-sm font-medium text-[#1c1b22] mb-6 focus:border-[#7b41b3] transition-colors"
            value={lugarPromesa}
            onChange={e => setLugarPromesa(e.target.value)}
          />

          <div className="mb-8">
            <span className="text-xs font-medium text-[#7c7480] uppercase tracking-widest mb-3 block">Competencias</span>
            <div className="flex flex-wrap gap-2">
              {COMPETENCIAS_PIONEROS.map(c => (
                <button
                  key={c}
                  onClick={() => toggleCompetencia(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${competenciasActivas.includes(c)
                    ? 'bg-[#E8D5F5] text-[#2E0854] border border-[#c588fe]'
                    : 'bg-white text-[#7c7480] border border-[#cdc3d1] hover:bg-[#f7f2fc]'
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <textarea placeholder="Comentarios y observaciones..." className="w-full p-4 bg-white rounded-xl border border-[#cdc3d1] outline-none text-sm font-medium text-[#1c1b22] mb-8 h-28 resize-none focus:border-[#7b41b3] transition-colors" value={comentario} onChange={e => setComentario(e.target.value)} />

          <div className="flex gap-4">
            <button onClick={() => setShowProgressionEdit(false)} className="flex-1 p-4 rounded-xl text-[#4b444f] font-bold text-sm bg-[#e5e1ea] hover:bg-[#ddd8e2] transition-colors">Cancelar</button>
            <button
              onClick={() => {
                if (!selectedIdsLocal) return;
                setShowProgressionEdit(false);
                updateProgression(selectedIdsLocal, competenciasActivas.join(', '), comentario, promesa, lugarPromesa);
              }}
              className="flex-1 p-4 rounded-xl font-bold text-white bg-[#2E0854] hover:bg-[#1A0432] transition-colors shadow-md"
            >
              Guardar
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  // 🟢 FICHA DE DETALLE
  const ProgresionDetailView = ({ p, onClose }) => {
    const pionerosFrescos = usePionerosStore(state => state.pioneros);
    const pioneroActualizado = pionerosFrescos.find(pio => pio.id === p?.id) || p;

    if (!pioneroActualizado) return null;

    const edad = calcularEdad(pioneroActualizado.fechaNacimiento?.split('T')[0]);
    const soloNombre = pioneroActualizado.name ? pioneroActualizado.name.split(' ')[0] : 'Pionero';
    const listaComp = pioneroActualizado.competencia ? pioneroActualizado.competencia.split(',').map(c => c.trim()).filter(Boolean) : [];

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-[#fdf8ff] flex flex-col font-['Lexend']">

        <div className="relative flex-shrink-0 shadow-md overflow-hidden h-[280px] bg-[#f1ecf6]">
          <div className="absolute inset-0">
            {pioneroActualizado.photoUrl ? (
              <img src={getImageUrl(pioneroActualizado.photoUrl)} className="w-full h-full object-cover" alt="" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#e5e1ea]">
                <Users className="w-16 h-16 text-[#cdc3d1]" />
              </div>
            )}
          </div>

          <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/50 to-transparent z-0"></div>
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black/80 via-black/30 to-transparent z-0"></div>

          <button onClick={onClose} className="absolute top-6 left-6 p-2 bg-black/20 hover:bg-black/40 backdrop-blur-md text-white rounded-full z-10 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="absolute bottom-6 left-6 right-6 z-10">
            <h2 className="text-4xl font-black text-white tracking-tight drop-shadow-lg leading-none">{soloNombre}</h2>
            {edad >= 0 && <p className="text-white/90 font-medium mt-1 drop-shadow-md">{edad} Años</p>}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-8 flex flex-col gap-5 pb-32">

          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#7b41b3]" />
            <span className="text-xs font-black text-[#7c7480] uppercase tracking-widest leading-none">Perfil de Progresión</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#f7f2fc] p-5 rounded-xl flex flex-col justify-between border-l-4 border-[#E6B800] shadow-sm">
              <div>
                <span className="text-[10px] font-black text-[#7c7480] uppercase tracking-widest block mb-1">Etapa Actual</span>
                <p className="text-sm font-medium text-[#2E0854] uppercase">{pioneroActualizado.etapa || 'SENDERO'}</p>
              </div>
            </div>
            <div className="bg-[#f7f2fc] p-5 rounded-xl flex flex-col justify-between border-l-4 border-[#4B0082] shadow-sm">
              <div>
                <span className="text-[10px] font-black text-[#7c7480] uppercase tracking-widest block mb-1">Comunidad</span>
                <p className="text-sm font-medium text-[#2E0854] uppercase">{pioneroActualizado.comunidad || 'SIN ASIGNAR'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-[#7b41b3] flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black text-[#7c7480] uppercase tracking-widest block mb-1">Promesa</span>
              <p className={`text-base font-medium uppercase ${pioneroActualizado.promesa === 'Promesado' ? 'text-[#7b41b3]' : pioneroActualizado.promesa === 'Solicita promesa' ? 'text-[#d0a600]' : 'text-[#4b444f]'}`}>
                {pioneroActualizado.promesa || 'No promesado'}
              </p>
              {pioneroActualizado.lugarPromesa && (
                <div className="flex items-center gap-1 mt-2 text-[#7c7480]">
                  <span className="text-xs font-medium italic">{pioneroActualizado.lugarPromesa}</span>
                </div>
              )}
            </div>
            <div className={`p-3 rounded-xl ${pioneroActualizado.promesa === 'Promesado' ? 'bg-[#E8D5F5] text-[#2E0854]' : 'bg-[#e5e1ea] text-[#7c7480]'}`}>
              <Star className="w-6 h-6" fill={pioneroActualizado.promesa === 'Promesado' ? "currentColor" : "none"} />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-[#e5e1ea] space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-5 h-5 text-[#E6B800]" fill="currentColor" />
                <span className="text-xs font-bold text-[#2E0854] uppercase tracking-widest">Competencias</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {listaComp.length > 0 ? listaComp.map(c => (
                  <span key={c} className="bg-[#efdbff] text-[#2E0854] border border-[#dab9ff] px-3 py-1.5 rounded-full text-xs font-medium">
                    {c}
                  </span>
                )) : <p className="text-xs text-[#7c7480] italic">Aún no hay competencias registradas.</p>}
              </div>
            </div>
            <div className="h-[1px] w-full bg-[#e5e1ea]"></div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-5 h-5 text-[#7b41b3]" />
                <span className="text-xs font-bold text-[#2E0854] uppercase tracking-widest">Registro del Pioner@</span>
              </div>
              <div className="bg-[#f7f2fc] p-4 rounded-xl min-h-[80px]">
                <ComentarioExpandible texto={pioneroActualizado.comentario} />
              </div>
            </div>

          </div>

          <button onClick={() => setShowProgressionEdit(true)} className="w-full py-4 bg-[#E6B800] text-[#2E0854] rounded-xl font-black tracking-wide text-sm shadow-md flex items-center justify-center gap-2 hover:bg-[#d0a600] transition-colors uppercase">
            <PenTool className="w-5 h-5" /> Actualizar Registro
          </button>
        </div>
      </motion.div>
    );
  };

  const allSearchTerms = useMemo(() => {
    const terms = new Set();
    COMPETENCIAS_PIONEROS.forEach(c => terms.add(c));
    ESTADOS_PROMESA.forEach(e => terms.add(e));
    pioneros.forEach(p => {
      if (p.name) terms.add(p.name);
      if (p.comunidad) terms.add(p.comunidad);
    });
    return Array.from(terms);
  }, [pioneros]);

  const suggestions = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const lowerSearch = searchTerm.toLowerCase();
    return allSearchTerms
      .filter(term => term.toLowerCase().includes(lowerSearch) && term.toLowerCase() !== lowerSearch)
      .slice(0, 5);
  }, [searchTerm, allSearchTerms]);

  const pionerosFiltrados = useMemo(() => {
    if (!searchTerm.trim()) return pioneros;
    const term = searchTerm.toLowerCase();

    return pioneros.filter(p => {
      const matchName = p.name?.toLowerCase().includes(term);
      const matchComunidad = p.comunidad?.toLowerCase().includes(term);
      const matchPromesa = p.promesa?.toLowerCase().includes(term);
      const matchCompetencia = p.competencia?.toLowerCase().includes(term);

      return matchName || matchComunidad || matchPromesa || matchCompetencia;
    });
  }, [pioneros, searchTerm]);

  const pionerosAgrupados = useMemo(() => {
    return pionerosFiltrados.reduce((acc, p) => {
      const com = p.comunidad || 'Sin Comunidad';
      if (!acc[com]) acc[com] = [];
      acc[com].push(p);
      return acc;
    }, {});
  }, [pionerosFiltrados]);

  return (
    <motion.div key="progresion" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-['Lexend'] pb-32">

      <div className="px-4 mt-6 mb-3 relative z-10">
        <div className="relative">

          <input
            type="search"
            placeholder="Buscar comunidad, promesa, competencia..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
            className="w-full px-4 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 text-sm font-bold text-gray-700 outline-none placeholder:text-gray-300 focus:border-[#4B0082]/30 transition-all relative z-10"
          />

          <AnimatePresence>
            {isSearchFocused && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="absolute top-[110%] left-0 right-0 bg-white border border-gray-100 shadow-lg rounded-2xl overflow-hidden z-50"
              >
                {suggestions.map((sug, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSearchTerm(sug);
                      setIsSearchFocused(false);
                    }}
                    className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 hover:text-[#4B0082] transition-colors border-b border-gray-100 last:border-0"
                  >
                    {sug}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 👇 AQUÍ APLICAMOS LA MAGIA DE LA ANIMACIÓN EN CASCADA */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-4 px-4 mt-4 relative z-0"
      >
        {Object.keys(pionerosAgrupados).length === 0 && searchTerm && (
          <motion.div variants={itemVariants} className="text-center py-10 bg-white rounded-2xl border border-[#e5e1ea] shadow-sm">
            <p className="text-[#7c7480] font-medium text-sm">No se encontraron pioneros con "{searchTerm}"</p>
          </motion.div>
        )}

        {Object.entries(pionerosAgrupados).map(([nombreComunidad, miembros]) => {

          const totalCompetenciasComunidad = miembros.reduce((total, m) => {
            const num = m.competencia ? m.competencia.split(',').filter(c => c.trim() !== '').length : 0;
            return total + num;
          }, 0);

          const totalPromesasComunidad = miembros.filter(m => m.promesa === 'Promesado').length;

          const isExpanded = accords[nombreComunidad] || searchTerm.trim().length > 0;

          return (
            <motion.div
              variants={itemVariants} /* 👈 CADA TARJETA RECIBE LA ANIMACIÓN */
              key={nombreComunidad}
              className="bg-white rounded-2xl shadow-sm overflow-hidden border border-[#e5e1ea]"
            >

              <button
                onClick={() => toggleAccord(nombreComunidad)}
                className="w-full flex flex-col p-4 bg-white hover:bg-[#fdf8ff] transition-colors"
              >
                <div className="flex items-center justify-between w-full">

                  <div className="flex items-center gap-2 overflow-hidden pr-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#E6B800] flex-shrink-0" />
                    <h3 className="text-sm font-black text-[#2E0854] uppercase tracking-widest truncate">
                      {nombreComunidad}
                    </h3>
                    <span className="text-[10px] font-bold bg-[#f1ecf6] text-[#7c7480] px-2 py-1 rounded-full flex-shrink-0">
                      {miembros.length} Miembros
                    </span>
                  </div>

                  <motion.div animate={{ rotate: isExpanded ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex-shrink-0">
                    <ChevronDown className="w-5 h-5 text-[#7c7480]" />
                  </motion.div>
                </div>

                {(totalPromesasComunidad > 0 || totalCompetenciasComunidad > 0) && (
                  <div className="flex items-center flex-wrap gap-2 mt-3 pl-4 w-full">

                    {totalPromesasComunidad > 0 && (
                      <span className="text-[10px] font-bold bg-[#fff7d6] text-[#8a6800] border border-[#ffe08a] px-2 py-1 rounded-full flex items-center gap-1 shadow-sm whitespace-nowrap flex-shrink-0">
                        <Star className="w-3 h-3 text-[#E6B800]" fill="currentColor" />
                        {totalPromesasComunidad} {totalPromesasComunidad === 1 ? 'Promesa' : 'Promesas'}
                      </span>
                    )}

                    {totalCompetenciasComunidad > 0 && (
                      <span className="text-[10px] font-bold bg-[#efdbff] text-[#7b41b3] px-2 py-1 rounded-full flex items-center gap-1 border border-[#dab9ff] shadow-sm whitespace-nowrap flex-shrink-0">
                        <Star className="w-3 h-3" fill="currentColor" />
                        {totalCompetenciasComunidad} {totalCompetenciasComunidad === 1 ? 'Competencia' : 'Competencias'}
                      </span>
                    )}

                  </div>
                )}
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-4 border-t border-[#f1ecf6] pt-4">
                      {miembros.map((p) => {
                        let colorPill = 'bg-[#e5e1ea] text-[#4b444f]';
                        let borderCard = 'border-[#e5e1ea]';
                        let textoPromesa = 'NO PROMESADO';

                        if (p.promesa === 'Solicita promesa') {
                          colorPill = 'bg-[#ffe08a] text-[#241a00]';
                          borderCard = 'border-[#E6B800]';
                          textoPromesa = 'SOLICITA PROMESA';
                        } else if (p.promesa === 'Promesado') {
                          colorPill = 'bg-[#2E0854] text-white';
                          borderCard = 'border-[#4B0082]';
                          textoPromesa = 'PROMESADO';
                        }

                        const numCompetencias = p.competencia ? p.competencia.split(',').filter(c => c.trim() !== '').length : 0;

                        return (
                          <div
                            key={`${p.id}-${p.competencia}-${p.promesa}`}
                            onClick={() => setPioneroViendoId(p.id)}
                            className={`bg-white rounded-xl p-4 shadow-sm border-l-4 ${borderCard} flex items-center justify-between hover:translate-x-1 transition-transform cursor-pointer`}
                          >
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                {p.photoUrl ? (
                                  <img src={getImageUrl(p.photoUrl)} alt="Member" className="w-12 h-12 rounded-full object-cover border border-[#e5e1ea]" />
                                ) : (
                                  <div className="w-12 h-12 rounded-full bg-[#f1ecf6] flex items-center justify-center">
                                    <Users className="w-5 h-5 text-[#7c7480]" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <h4 className="font-bold text-[#2E0854]">
                                  {p.name ? p.name.split(' ')[0] : 'Sin Nombre'}
                                </h4>
                                <p className="text-xs text-[#4b444f] font-medium uppercase mt-0.5">{p.etapa || 'SENDERO'}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <div className={`px-3 py-1 ${colorPill} text-[10px] font-bold rounded-full tracking-wider uppercase`}>
                                {textoPromesa}
                              </div>

                              {numCompetencias > 0 && (
                                <span className="text-[11px] font-medium text-[#7c7480] flex items-center gap-1">
                                  <Star className="w-3 h-3" fill="currentColor" />
                                  {numCompetencias} {numCompetencias === 1 ? 'Competencia' : 'Competencias'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      <AnimatePresence>
        {!pioneroViendo && !showProgressionEdit && (
          <motion.button
            key="btn-progresion"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={() => setShowProgressionEdit(true)}
            className="fixed right-5 bottom-24 w-14 h-14 bg-[#E6B800] text-[#2E0854] rounded-full flex items-center justify-center z-[100] active:scale-95"
          >
            <PenTool className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pioneroViendo && <ProgresionDetailView key="modal-detalle" p={pioneroViendo} onClose={() => setPioneroViendoId(null)} />}
        {showProgressionEdit && <ProgressionEditModal key="modal-edicion" preselectedId={pioneroViendo?.id} />}
      </AnimatePresence>
    </motion.div>
  );
}