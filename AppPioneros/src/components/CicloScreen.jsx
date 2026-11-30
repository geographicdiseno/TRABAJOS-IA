import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown, Plus, X, Check, Tent,
  Edit2, Trash2, Calendar, FileText, AlertCircle,
} from 'lucide-react';
import useCicloStore, { STATUS_WEIGHT } from '../store/useCicloStore';

const ETAPAS = ['Diagnóstico', 'Énfasis', 'Elección', 'Planificación', 'Ejecución', 'Evaluación'];
const ETAPAS_SHORT = ['Diag.', 'Énf.', 'Elecc.', 'Planif.', 'Ejec.', 'Eval.'];

const STATUS_META = {
  pendiente: { label: 'Pendiente', cls: 'bg-gray-100 text-gray-500' },
  en_curso: { label: 'En Curso', cls: 'bg-amber-100 text-amber-600' },
  completado: { label: 'Completado', cls: 'bg-emerald-100 text-emerald-600' },
};

// ─────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────
export default function CicloScreen({ isAddOpen, onCloseAdd, setOcultarBotonCiclo }) {
  const ciclo = useCicloStore(state => state.ciclo);
  const setCicloFase = useCicloStore(state => state.setCicloFase);
  const setEnfasis = useCicloStore(state => state.setEnfasis);
  const addItem = useCicloStore(state => state.addItem);
  const deleteItem = useCicloStore(state => state.deleteItem);

  const [accords, setAccords] = useState({ actividades: false, proyectos: false, servicios: false });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEnfasisModal, setShowEnfasisModal] = useState(false);
  const [enfasisDraft, setEnfasisDraft] = useState('');

  // 1. EL VERDADERO ARREGLO: Guardamos SOLO los "IDs", no el objeto completo.
  // Esto libera a la pantalla de quedarse atascada esperando al modal.
  const [viewingLocator, setViewingLocator] = useState(null); // { seccion, id }
  const [editingLocator, setEditingLocator] = useState(null); // { seccion, id }

  useEffect(() => {
    if (setOcultarBotonCiclo) {
      if (viewingLocator || showAddModal || editingLocator || showEnfasisModal || isAddOpen) {
        setOcultarBotonCiclo(true);
      } else {
        setOcultarBotonCiclo(false);
      }
    }
  }, [viewingLocator, showAddModal, editingLocator, showEnfasisModal, isAddOpen, setOcultarBotonCiclo]);

  const toggleAccord = (key) => setAccords((p) => ({ ...p, [key]: !p[key] }));

  const handleEditEnfasis = () => {
    setEnfasisDraft(ciclo.enfasis || '');
    setShowEnfasisModal(true);
  };

  const sections = [
    { key: 'actividades', title: 'ACTIVIDADES', data: ciclo.actividades || [] },
    { key: 'proyectos', title: 'PROYECTOS', data: ciclo.proyectos || [] },
    { key: 'servicios', title: 'SERVICIOS', data: ciclo.servicios || [] },
  ];

  // ── VARIANTES DE ANIMACIÓN (Efecto Cascada Suave) ──
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.12 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    show: {
      opacity: 1,
      y: 0,
      transition: { type: 'tween', ease: 'easeOut', duration: 0.4 }
    }
  };

  return (
    <motion.div
      key="ciclo"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="p-4 pb-36 font-['Lexend']"
    >
      {/* 👇 AQUÍ ENVOLVEMOS TODO EN EL CONTENEDOR CASCADA 👇 */}
      <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-4">

        {/* ── Estado Card ── */}
        <motion.div variants={itemVariants} className="bg-gradient-to-br from-[#4B0082] to-[#7B1FA2] text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 opacity-10"><Tent className="w-52 h-52" /></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="inline-block px-3 py-1 bg-white/20 rounded-full text-[10px] font-black tracking-widest mb-2">CICLO ACTUAL</div>
              <h2 className="text-2xl font-black">{ETAPAS[(ciclo.faseActual || 1) - 1]}</h2>
              <p className="text-white/60 text-xs mt-1">Etapa {ciclo.faseActual || 1} de 6</p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-black text-[#FFD700] flex justify-end">
                <NumeroPorcentajeVivo />%
              </div>
              <div className="text-[10px] text-white/60">Cumplimiento</div>
            </div>
          </div>
          <div className="h-2 bg-black/20 rounded-full overflow-hidden">
            <BarraPorcentajeViva />
          </div>
          <div className="flex justify-between text-[10px] text-white/50 mt-1">
            <span>0%</span>
            <span className="text-[#FFD700] font-bold">
              {(ciclo.actividades?.length || 0) + (ciclo.proyectos?.length || 0) + (ciclo.servicios?.length || 0)} ítems
            </span>
            <span>100%</span>
          </div>
        </motion.div>

        {/* ── Línea de Tiempo ── */}
        <motion.div variants={itemVariants} className="bg-white rounded-3xl p-5 shadow-sm relative overflow-hidden">
          <div className="absolute top-[4.3rem] left-10 right-10 h-0.5 bg-gray-100 z-0" />
          <div className="absolute top-[4.3rem] left-10 h-0.5 bg-[#4B0082] z-0 transition-all duration-500 rounded-full"
            style={{ width: `calc((100% - 5rem) * ${(ciclo.faseActual - 1) / 5})` }} />

          <div className="flex justify-between relative z-10">
            {ETAPAS_SHORT.map((label, i) => {
              const n = i + 1;
              const isCurrent = n === ciclo.faseActual;
              const isPast = n < ciclo.faseActual;
              return (
                <div key={i} className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => setCicloFase(n)}>
                  <motion.div whileTap={{ scale: 0.82 }}
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-sm shadow transition-all
                      ${isCurrent ? 'bg-[#FFD700] text-[#4B0082] ring-4 ring-[#FFD700]/30 shadow-yellow-200' : isPast ? 'bg-[#4B0082] text-white' : 'bg-white border-2 border-gray-200 text-gray-400'}`}>
                    {isPast ? <Check className="w-5 h-5" /> : n}
                  </motion.div>
                  <span className={`text-[9px] font-bold text-center leading-tight max-w-[40px]
                    ${isCurrent ? 'text-[#4B0082]' : isPast ? 'text-[#4B0082]/50' : 'text-gray-400'}`}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* ── Tarjeta de Énfasis ── */}
        <motion.div variants={itemVariants} className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 shadow-sm flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-black text-yellow-800 uppercase tracking-widest">Énfasis del Ciclo</h3>
            <button onClick={handleEditEnfasis} className="text-[10px] font-bold text-blue-600 uppercase flex items-center gap-1">
              <Edit2 className="w-3 h-3" /> Editar
            </button>
          </div>
          <p className="text-sm font-bold text-gray-700 italic">
            {ciclo.enfasis ? `"${ciclo.enfasis}"` : "Aún no se define el énfasis."}
          </p>
        </motion.div>

        {/* ── Acordeones ── */}
        {sections.map((section) => (
          <motion.div variants={itemVariants} key={section.key} className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <button onClick={() => toggleAccord(section.key)}
              className="w-full flex items-center justify-between p-4 active:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#4B0082]" />
                <span className="text-xs font-black text-[#4B0082] uppercase tracking-wider">{section.title}</span>
                <span className="w-5 h-5 rounded-full bg-[#4B0082]/10 text-[#4B0082] text-[9px] font-black flex items-center justify-center">
                  {section.data.length}
                </span>
              </div>
              <motion.div animate={{ rotate: accords[section.key] ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDown className="w-5 h-5 text-gray-400" />
              </motion.div>
            </button>

            <AnimatePresence initial={false}>
              {accords[section.key] && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: 'easeInOut' }} className="overflow-hidden">

                  {/* 👇 VOLVEMOS AL DIV NORMAL SIN VARIANTES ADENTRO 👇 */}
                  <div className="px-4 pb-4 space-y-2 border-t border-gray-50 pt-3">
                    {section.data.length === 0 && (
                      <p className="text-xs text-gray-400 italic py-4 text-center">
                        Sin {section.title.toLowerCase()} aún.
                      </p>
                    )}

                    {section.data.map((item) => (
                      <motion.div
                        key={item.id}
                        layoutId={`ci-${item.id}`}
                        onClick={() => setViewingLocator({ seccion: section.key, id: item.id })}
                        className="bg-gray-50 rounded-xl p-3 border border-gray-100 cursor-pointer active:scale-[0.98] transition-transform">

                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-gray-800 leading-tight truncate">{item.nombre}</h4>
                            {item.fecha && (
                              <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(item.fecha.split('T')[0] + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </p>
                            )}
                          </div>
                          <span className={`text-[9px] px-2 py-1 rounded-full font-bold flex-shrink-0 ${STATUS_META[item.estado]?.cls ?? 'bg-gray-100 text-gray-500'}`}>
                            {STATUS_META[item.estado]?.label ?? item.estado}
                          </span>
                        </div>

                      </motion.div>
                    ))}
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}

      </motion.div>

      {/* ── Detalle de ítem (MODAL TOTALMENTE INDEPENDIENTE) ── */}
      <AnimatePresence>
        {viewingLocator && (
          <CicloItemDetail
            seccion={viewingLocator.seccion}
            itemId={viewingLocator.id}
            onClose={() => setViewingLocator(null)}
            onEdit={() => { setEditingLocator(viewingLocator); setViewingLocator(null); }}
            onDelete={() => {
              if (window.confirm('¿Estás seguro de eliminar esto permanentemente?')) {
                deleteItem(viewingLocator.seccion, viewingLocator.id);
                setViewingLocator(null);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Modal Agregar / Editar ── */}
      <AnimatePresence>
        {(showAddModal || isAddOpen || editingLocator) && (() => {
          let theItem = null;
          if (editingLocator) {
            theItem = ciclo[editingLocator.seccion]?.find(i => String(i.id) === String(editingLocator.id));
          }
          return (
            <CicloFormModal
              seccion={editingLocator?.seccion} item={theItem}
              onSave={async (sec, data) => {
                if (editingLocator) {
                  // Necesitas traer updateItem usando destructuring aquí si lo usas
                  useCicloStore.getState().updateItem(sec, editingLocator.id, data);
                } else {
                  await addItem(sec, data);
                }
                setShowAddModal(false);
                if (onCloseAdd) onCloseAdd();
                setEditingLocator(null);
              }}
              onClose={() => {
                setShowAddModal(false);
                if (onCloseAdd) onCloseAdd();
                setEditingLocator(null);
              }}
            />
          );
        })()}
      </AnimatePresence>

      {/* ── Modal Énfasis ── */}
      <AnimatePresence>
        {showEnfasisModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowEnfasisModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-[#4B0082]">Editar Énfasis</h2>
                <button onClick={() => setShowEnfasisModal(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5 text-gray-500" /></button>
              </div>
              <input className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800 border-2 border-[#4B0082]/20 focus:border-[#4B0082]" value={enfasisDraft} onChange={(e) => setEnfasisDraft(e.target.value)} autoFocus />
              <div className="flex gap-3">
                <button onClick={() => setShowEnfasisModal(false)} className="flex-1 py-3 bg-gray-100 rounded-xl font-bold text-sm text-gray-500">Cancelar</button>
                <button onClick={() => { if (enfasisDraft.trim()) { useCicloStore.getState().setEnfasis(enfasisDraft.trim()); } setShowEnfasisModal(false); }} className="flex-1 py-3 bg-[#4B0082] text-[#FFD700] rounded-xl font-black text-sm">Guardar</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─────────────────────────────────────────────
// DETALLE (MODAL REESCRITO PARA LEER DE LA BDD)
// ─────────────────────────────────────────────
function CicloItemDetail({ seccion, itemId, onClose, onEdit, onDelete }) {
  const titles = { actividades: 'Actividad', proyectos: 'Proyecto', servicios: 'Servicio' };

  // 3. LA MAGIA REAL: El modal se suscribe directamente a Zustand.
  // Cuando presionas el botón, él mismo lee de la base de datos el nuevo color,
  // y a la vez, la pantalla de atrás lee el nuevo porcentaje, SIN CHOCAR.
  const updateItem = useCicloStore(state => state.updateItem);
  const cicloFresco = useCicloStore(state => state.ciclo);
  const item = (cicloFresco[seccion] || []).find(i => String(i.id) === String(itemId));

  if (!item) return null;

  return (
    <motion.div
      key="ciclo"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end" onClick={onClose}>
      <motion.div layoutId={`ci-${item.id}`}
        initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full rounded-t-3xl p-6 max-w-md mx-auto shadow-2xl overflow-y-auto"
        style={{ maxHeight: '75vh' }}>

        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <span className="text-[10px] font-bold text-[#4B0082] uppercase tracking-wider">{titles[seccion]}</span>
            <h2 className="text-xl font-black text-gray-900 mt-1 pr-2">{item.nombre}</h2>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-100 rounded-full flex-shrink-0"><X className="w-5 h-5 text-gray-500" /></button>
        </div>

        <div className="flex gap-2 mb-4">
          {Object.entries(STATUS_META).map(([key, val]) => (
            <button
              key={key}
              onClick={() => updateItem(seccion, itemId, { estado: key })} // Va directo a Zustand
              className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase transition-all
                ${item.estado === key ? val.cls + ' ring-2 ring-offset-1 ring-current scale-95 shadow-inner' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
              {val.label}
            </button>
          ))}
        </div>

        {item.fecha && (
          <div className="flex items-center gap-2 mb-3 text-sm text-gray-600">
            <Calendar className="w-4 h-4 text-[#4B0082] flex-shrink-0" />
            <span className="font-bold">
              {new Date(item.fecha.split('T')[0] + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
          </div>
        )}

        {item.descripcion && (
          <div className="bg-gray-50 rounded-xl p-4 mb-4 flex items-start gap-2">
            <FileText className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-600">{item.descripcion}</p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={onDelete} className="p-3 bg-red-50 text-red-500 rounded-xl active:scale-95 transition-transform"><Trash2 className="w-5 h-5" /></button>
          <button onClick={onEdit} className="flex-1 py-3 bg-[#FFD700] text-[#4B0082] rounded-xl font-black text-sm active:scale-95 transition-transform flex items-center justify-center gap-2"><Edit2 className="w-4 h-4" /> Editar</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────
// FORMULARIO
// ─────────────────────────────────────────────
function CicloFormModal({ seccion: initSec, item, onSave, onClose }) {
  const isEditing = !!item;
  const [seccion, setSeccion] = useState(initSec || 'actividades');
  const [formData, setFormData] = useState({
    nombre: item?.nombre || '', fecha: item?.fecha || '', descripcion: item?.descripcion || '', estado: item?.estado || 'pendiente', documento: item?.documento || null
  });
  const set = (k, v) => setFormData((p) => ({ ...p, [k]: v }));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end" onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 250 }} onClick={(e) => e.stopPropagation()} className="bg-white w-full rounded-t-3xl p-6 max-w-md mx-auto shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#4B0082]">{isEditing ? 'Editar' : 'Nueva'} Actividad</h2>
          <button onClick={onClose} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        {!isEditing && (
          <div>
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tipo</label>
            <div className="flex gap-2 mt-1">
              {[['actividades', 'Actividad'], ['proyectos', 'Proyecto'], ['servicios', 'Servicio']].map(([k, l]) => (
                <button key={k} onClick={() => setSeccion(k)} className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${seccion === k ? 'bg-[#4B0082] text-[#FFD700]' : 'bg-gray-100 text-gray-500'}`}>{l}</button>
              ))}
            </div>
          </div>
        )}
        <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Nombre</label><input className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800 mt-1" value={formData.nombre} onChange={(e) => set('nombre', e.target.value)} autoFocus /></div>
        <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Fecha</label><input type="date" className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800 mt-1" value={formData.fecha ? formData.fecha.split('T')[0] : ''} onChange={(e) => set('fecha', e.target.value)} /></div>
        <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Descripción</label><textarea className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800 mt-1 h-20 resize-none" value={formData.descripcion} onChange={(e) => set('descripcion', e.target.value)} /></div>
        <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Estado</label><select className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800 mt-1" value={formData.estado} onChange={(e) => set('estado', e.target.value)}><option value="pendiente">⏳ Pendiente</option><option value="en_curso">🔄 En Curso</option><option value="completado">✅ Completado</option><option value="no_completado">❌ No Completado</option></select></div>
        <button onClick={() => formData.nombre.trim() && onSave(seccion, formData)} disabled={!formData.nombre.trim()} className="w-full py-4 bg-[#4B0082] text-[#FFD700] rounded-xl font-black text-sm uppercase shadow-md mt-4 active:scale-95 transition-transform disabled:opacity-40">Guardar</button>
      </motion.div>
    </motion.div>
  );
}

// ── MICRO-COMPONENTES REACTIVOS AL INSTANTE ──

export function NumeroPorcentajeVivo() {
  const porcentaje = useCicloStore(state => state.ciclo.porcentajeTotal || 0);
  return <>{porcentaje}</>; // El % se lo pegué en el HTML arriba para que no salte
}

export function BarraPorcentajeViva() {
  const porcentaje = useCicloStore(state => state.ciclo.porcentajeTotal || 0);
  return (
    <motion.div initial={{ width: 0 }} animate={{ width: `${porcentaje}%` }} transition={{ duration: 0.3, ease: 'easeOut' }} className="h-full bg-[#FFD700] rounded-full" />
  );
}