import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users, Camera as CameraIcon, Image as ImageIcon,
    Trash2, Edit2, MessageSquare, MapPin, Plus, X, ArrowLeft,
    Navigation2, Mail, Phone
} from 'lucide-react';
import { Browser } from '@capacitor/browser';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import usePionerosStore from '../store/usePionerosStore';
import { PioneroCard } from './PioneroCard';
import { calcularEdad } from '../utils/helpers';

// --- FUNCIONES GLOBALES DE PIONEROS ---
// Ahora recibe un segundo parámetro "size" (por defecto 500)
const getImageUrl = (url, size = 500) => {
    if (!url) return null;
    if (url.startsWith('data:image')) return url;
    if (url.includes('drive.google.com')) {
        const match = url.match(/id=([^&]+)/) || url.match(/\/d\/([^/]+)/);
        // Usamos el tamaño dinámico aquí 👇
        if (match && match[1]) return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w${size}`;
    }
    return url;
};

async function subirFotoSincronizada(base64Image, nombrePionero) {
    const MI_URL_DE_GOOGLE = "https://script.google.com/macros/s/AKfycbz7Rtgj3bb7IZtYMuF_x76aniwkjAnP4ZFHLBH91e_1gUuywJDd-RjGeM4BBkHFpIiL/exec";
    try {
        const response = await fetch(MI_URL_DE_GOOGLE, {
            method: 'POST',
            body: JSON.stringify({ action: 'uploadPhoto', image: base64Image, name: nombrePionero })
        });
        const textoRespuesta = await response.text();
        const res = JSON.parse(textoRespuesta);
        if (res.status === "error") throw new Error(res.message);
        return res.url;
    } catch (error) {
        console.error("❌ Error subiendo foto:", error);
        return null;
    }
}

export default function PionerosScreen({ isSelectionMode, setIsSelectionMode }) {
    const { pioneros, savePionero, deletePionero, error: storeError } = usePionerosStore();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPionero, setSelectedPionero] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);
    const [editingPionero, setEditingPionero] = useState(null);
    const [editQueue, setEditQueue] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [botonDespierto, setBotonDespierto] = useState(false);

    // Limpiar seleccionados si se apaga el modo desde el Header
    useEffect(() => {
        if (!isSelectionMode) setSelectedIds([]);
    }, [isSelectionMode]);

    const filteredPioneros = useMemo(() => {
        const q = searchQuery.toLowerCase();
        return pioneros.filter(p =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.rut || '').includes(searchQuery) ||
            (p.comunidad || '').toLowerCase().includes(q)
        ).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }, [pioneros, searchQuery]);

    // Acciones
    const handleCall = (phone) => { window.open(`tel:${phone}`, '_system'); };
    const handleEmail = (email) => { window.open(`mailto:${email}`, '_system'); };
    const handleNavMap = async (coords) => {
        if (!coords) return;
        await Browser.open({ url: `https://www.google.com/maps/dir/?api=1&destination=${coords[0]},${coords[1]}` });
    };

    const toggleSelectPionero = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

    const handleBulkDelete = () => {
        if (window.confirm(`¿Eliminar ${selectedIds.length} pioneros permanentemente?`)) {
            selectedIds.forEach(id => deletePionero(id));
            setIsSelectionMode(false);
        }
    };

    const handleSequentialEdit = () => {
        if (selectedIds.length === 0) return;
        const toEdit = pioneros.filter(p => selectedIds.includes(p.id));
        setEditingPionero(toEdit[0]);
        setEditQueue(toEdit.slice(1));
        setIsSelectionMode(false);
    };

    const handleNextSequential = (savedData) => {
        if (savedData) savePionero(savedData);
        setEditingPionero(null);
        if (editQueue.length > 0) {
            const nextUser = editQueue[0];
            setEditQueue(editQueue.slice(1));
            setTimeout(() => setEditingPionero(nextUser), 300);
        }
    };

    // ── VARIANTES DE ANIMACIÓN PARA LAS TARJETAS (Efecto Cascada Suave) ──
    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.12 } // 👈 Un poco más de pausa entre cada tarjeta
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 }, // 👈 Empieza un poquito más abajo para que el recorrido se note
        show: {
            opacity: 1,
            y: 0,
            transition: {
                type: 'tween', // 👈 Quitamos el efecto "resorte"
                ease: 'easeOut', // 👈 Frena suavemente al llegar a su posición
                duration: 0.4 // 👈 Dura casi medio segundo, haciéndolo muy fluido
            }
        }
    };

    // --- SUB-COMPONENTES (Vistas Internas) ---
    const DetailView = ({ p, onClose }) => {
        if (!p) return null;
        const fechaLimpia = p.fechaNacimiento ? p.fechaNacimiento.split('T')[0] : '';
        const fechaFormateada = fechaLimpia ? fechaLimpia.split('-').reverse().join('-') : 'No registrada';

        return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-[#F5F0FA] flex flex-col font-['Lexend']">

                {/* --- HEADER CON IMAGEN HD --- */}
                <div className="relative h-72 bg-gray-200 shadow-sm border-b border-gray-100 flex-shrink-0">
                    <div className="w-full h-full">
                        {p.photoUrl ? (
                            <img
                                src={getImageUrl(p.photoUrl, 800)}
                                alt=""
                                className="w-full h-full object-cover" /* 👈 Corregido el typo aquí */
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center">
                                <Users className="w-16 h-16 text-gray-400" />
                            </div>
                        )}
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                    <button onClick={onClose} className="absolute top-6 left-4 p-2 bg-black/40 backdrop-blur-md text-white rounded-full active:scale-90 z-20"><ArrowLeft className="w-6 h-6" /></button>
                    <div className="absolute bottom-6 left-6 right-6">
                        <h2 className="text-3xl font-bold text-white shadow-sm leading-tight mb-1">{p.name}</h2>
                        <div className="flex items-center gap-3 text-white/90 text-sm font-bold">
                            <span className="bg-white/20 px-2 py-1 rounded backdrop-blur-md">{p.rut}</span><span>•</span><span>{calcularEdad(fechaLimpia)} Años</span>
                        </div>
                    </div>
                </div>

                {/* --- CONTENIDO --- */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-24">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-xl shadow-sm">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Nacimiento</span>
                            <p className="text-sm font-bold text-gray-800">{fechaFormateada}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl shadow-sm">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Etapa Actual</span>
                            <p className="text-sm font-bold text-[#4B0082]">{p.etapa || 'SENDERO'}</p>
                        </div>
                        <div className="bg-white p-4 rounded-xl shadow-sm col-span-2">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Comunidad</span>
                            <p className="text-sm font-bold text-gray-800">{p.comunidad || 'Sin asignar'}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm p-4 space-y-4">

                        {/* 📍 DIRECCIÓN Y BOTÓN DE RUTA */}
                        <div className="flex items-center gap-3">
                            <div className="bg-emerald-100 p-2 rounded-full text-emerald-600"><MapPin className="w-4 h-4" /></div>
                            <div className="flex-1">
                                <p className="text-[10px] font-bold text-gray-400 uppercase">Dirección / Comuna</p>
                                <p className="text-sm font-bold text-gray-800">{p.comuna || 'No registrada'}</p>
                            </div>

                            {/* 👈 Botón de "Cómo llegar" actualizado para que se vea claro y trace la ruta */}
                            {p.coords && (
                                <button
                                    onClick={() => handleNavMap(p.coords)}
                                    className="flex flex-col items-center gap-1 bg-[#4B0082]/5 p-2 rounded-xl active:scale-95 transition-transform"
                                >
                                    <Navigation2 className="w-5 h-5 text-[#4B0082]" />
                                    <span className="text-[9px] font-black text-[#4B0082] uppercase">Cómo llegar</span>
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-3 border-t border-gray-50 pt-4">
                            <div className="bg-blue-100 p-2 rounded-full text-blue-600"><Mail className="w-4 h-4" /></div>
                            <div className="flex-1 overflow-hidden">
                                <p className="text-[10px] font-bold text-gray-400 uppercase">Correo Electrónico</p>
                                <p className="text-sm font-bold text-gray-800 truncate">{p.email || 'No registrado'}</p>
                            </div>
                            {p.email && <button onClick={() => handleEmail(p.email)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 active:scale-95"><Mail className="w-4 h-4 text-gray-600" /></button>}
                        </div>
                    </div>

                    {p.telefono && (
                        <div className="flex gap-3">
                            <button onClick={() => handleCall(p.telefono)} className="flex-1 py-3 bg-green-100 text-green-700 rounded-xl font-bold text-sm active:scale-95 transition-transform flex items-center justify-center gap-2 shadow-sm">
                                <Phone className="w-4 h-4" /> Llamar
                            </button>
                            <button
                                onClick={async () => {
                                    const telLimpio = p.telefono.replace(/\D/g, '');
                                    await Browser.open({ url: `https://wa.me/${telLimpio}` });
                                }}
                                className="flex-1 py-3 bg-[#25D366] text-white rounded-xl font-bold text-base active:scale-95 transition-transform flex items-center justify-center gap-2 shadow-sm"
                            >
                                <MessageSquare className="w-4 h-4 inline-block -mt-1 mr-1" /> Whatsapp
                            </button>
                        </div>
                    )}

                    <div className="flex gap-4">
                        <button onClick={() => { setEditingPionero(p); setSelectedPionero(null); }} className="flex-1 py-4 bg-[#FFD700] text-[#4B0082] rounded-xl font-bold text-sm active:scale-95 transition-transform flex items-center justify-center gap-2 shadow-sm uppercase">
                            <Edit2 className="w-4 h-4" /> Editar Datos
                        </button>
                    </div>
                </div>
            </motion.div>
        );
    };

    const PioneroFormModal = ({ pionero, onSave, onClose }) => {
        const isEditing = !!pionero;
        const [formData, setFormData] = useState(pionero || { name: '', rut: '', fechaNacimiento: '', comunidad: '', comuna: '', email: '', telefono: '', etapa: '', photoUrl: null, coords: null });
        const [addressQuery, setAddressQuery] = useState(pionero ? pionero.comuna : '');
        const [suggs, setSuggs] = useState([]);
        const [searching, setSearching] = useState(false);
        const [showPhotoOpts, setShowPhotoOpts] = useState(false);
        const [isUploading, setIsUploading] = useState(false);

        const autocompleteRef = React.useRef(null);
        const inputRef = React.useRef(null);

        // ── Google Places Autocomplete ──
        useEffect(() => {
            const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
            if (!MAPS_KEY) return;
            const cargarSDK = () => new Promise((resolve) => {
                if (window.google?.maps?.places) { resolve(); return; }
                if (document.getElementById('gmaps-sdk')) {
                    const iv = setInterval(() => { if (window.google?.maps?.places) { clearInterval(iv); resolve(); } }, 100);
                    return;
                }
                const s = document.createElement('script');
                s.id = 'gmaps-sdk';
                s.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places&language=es`;
                s.async = true;
                s.onload = resolve;
                document.head.appendChild(s);
            });
            cargarSDK().then(() => {
                if (!inputRef.current || autocompleteRef.current) return;
                const ac = new window.google.maps.places.Autocomplete(inputRef.current, {
                    componentRestrictions: { country: 'cl' },
                    fields: ['geometry', 'formatted_address'],
                    types: ['address'],
                });
                ac.addListener('place_changed', () => {
                    const place = ac.getPlace();
                    if (!place.geometry) return;
                    const lat = place.geometry.location.lat();
                    const lon = place.geometry.location.lng();
                    const label = place.formatted_address || '';
                    setAddressQuery(label);
                    setFormData(prev => ({ ...prev, comuna: label, coords: [lat, lon] }));
                });
                autocompleteRef.current = ac;
            });
            return () => {
                if (autocompleteRef.current && window.google?.maps?.event) {
                    window.google.maps.event.clearInstanceListeners(autocompleteRef.current);
                    autocompleteRef.current = null;
                }
            };
        // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []);


        const manejarFoto = async (origen) => {
            try {
                const image = await Camera.getPhoto({ quality: 70, resultType: CameraResultType.Base64, source: origen === 'CAMARA' ? CameraSource.Camera : CameraSource.Photos });
                const base64 = `data:image/jpeg;base64,${image.base64String}`;
                setFormData({ ...formData, photoUrl: base64 });
                setIsUploading(true);
                const urlDrive = await subirFotoSincronizada(base64, formData.name || 'Pionero');
                if (urlDrive) {
                    setFormData(prev => ({ ...prev, photoUrl: urlDrive }));
                } else {
                    alert("Hubo un error al guardar en Drive.");
                    setFormData(prev => ({ ...prev, photoUrl: pionero ? pionero.photoUrl : null }));
                }
                setShowPhotoOpts(false);
                setIsUploading(false);
            } catch (error) {
                setShowPhotoOpts(false);
                setIsUploading(false);
            }
        };

        return (
            <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex flex-col justify-end p-2 sm:p-4 font-['Lexend']">
                <div className="bg-white w-full rounded-3xl p-6 h-[90vh] flex flex-col animate-in slide-in-from-bottom-full duration-300 shadow-2xl relative max-w-md mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-[#4B0082]">{isEditing ? 'Editar Pionero' : 'Nuevo Pionero'}</h2>
                        <button onClick={onClose} className="p-2 bg-gray-100 rounded-full active:scale-90"><X className="w-5 h-5 text-gray-500" /></button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-4 pb-20 px-1">
                        <div className="flex justify-center mb-4">
                            <button onClick={() => setShowPhotoOpts(true)} className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#4B0082]/20 shadow-sm flex items-center justify-center bg-gray-100">
                                {formData.photoUrl ? <img src={getImageUrl(formData.photoUrl)} className="w-full h-full object-cover" alt="" /> : <CameraIcon className="w-8 h-8 text-gray-400" />}
                            </button>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Nombre Completo</label>
                            <input className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" placeholder="Ej: Juan Pérez" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Comunidad</label>
                            <select className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" value={formData.comunidad} onChange={e => setFormData({ ...formData, comunidad: e.target.value })}>
                                <option value="" disabled hidden>Comunidad</option>
                                <option value="KUYENQUITRAL">KUYENQUITRAL</option>
                                <option value="ANTUMAWIDA">ANTUMAWIDA</option>
                                <option value="KAYISAYA">KAYISAYA</option>
                                <option value="QURIQALA">QURIQALA</option>
                            </select>
                        </div>

                        <div className="flex gap-4">
                            <div className="space-y-1 flex-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">RUT</label>
                                <input maxLength={10} className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" placeholder="Ej: 15556366-K" value={formData.rut} onChange={e => {
                                    let limpio = e.target.value.replace(/[^0-9kK]/g, '').toUpperCase();
                                    if (limpio.length > 1) limpio = limpio.slice(0, -1) + '-' + limpio.slice(-1);
                                    setFormData({ ...formData, rut: limpio });
                                }} />
                            </div>
                            <div className="space-y-1 flex-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Cumpleaños</label>
                                <input type="date" className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" value={formData.fechaNacimiento ? formData.fechaNacimiento.split('T')[0] : ''} onChange={e => setFormData({ ...formData, fechaNacimiento: e.target.value })} />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Teléfono</label>
                            <input type="tel" inputMode="numeric" className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" placeholder="Ej: 56911111111" value={formData.telefono || ''} onChange={e => setFormData({ ...formData, telefono: e.target.value.replace(/\D/g, '') })} />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Correo Electrónico</label>
                            <input type="email" className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" placeholder="Ej: correo@gmail.com" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                        </div>

                        <div className="space-y-1 relative">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Dirección / Comuna</label>
                            <input
                                ref={inputRef}
                                className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800"
                                value={addressQuery}
                                onChange={e => { setAddressQuery(e.target.value); if (formData.coords) setFormData(prev => ({ ...prev, coords: null })); }}
                                placeholder="Ej: Gladys Marín Millie 6291, La Granja"
                                autoComplete="off"
                            />
                            {formData.coords && (
                                <span className="text-[9px] font-bold text-emerald-600 ml-2">✓ Ubicación guardada</span>
                            )}
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Etapa</label>
                            <select className="w-full p-4 bg-gray-50 rounded-xl outline-none text-sm font-bold text-gray-800" value={formData.etapa} onChange={e => setFormData({ ...formData, etapa: e.target.value })}>
                                <option value="" disabled hidden>Etapa de Progresión</option>
                                <option>SENDERO</option><option>CUMBRE</option><option>ENTREGA CRUZ DEL SUR</option><option>CRUZ DEL SUR</option>
                            </select>
                        </div>

                        <button disabled={isUploading} onClick={() => onSave(formData)} className={`w-full py-4 rounded-xl font-bold shadow-sm transition-all ${isUploading ? 'bg-gray-400 text-white cursor-not-allowed animate-pulse' : 'bg-[#4B0082] text-white active:scale-95'}`}>
                            {isUploading ? 'Subiendo foto a Drive...' : 'Guardar'}
                        </button>
                    </div>

                    <AnimatePresence>
                        {showPhotoOpts && (
                            <>
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-[70]" onClick={() => setShowPhotoOpts(false)} />
                                <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-[80] shadow-2xl border-t border-gray-100">
                                    <h3 className="text-center font-bold text-[#4B0082] mb-4 text-sm">Cambiar Fotografía</h3>
                                    <div className="space-y-2">
                                        <button onClick={() => manejarFoto('CAMARA')} className="w-full flex items-center justify-center gap-3 p-4 bg-gray-50 hover:bg-gray-100 rounded-xl font-bold text-gray-800 active:scale-95"><CameraIcon className="w-5 h-5 text-[#4B0082]" /> Abrir Cámara</button>
                                        <button onClick={() => manejarFoto('GALERIA')} className="w-full flex items-center justify-center gap-3 p-4 bg-gray-50 hover:bg-gray-100 rounded-xl font-bold text-gray-800 active:scale-95"><ImageIcon className="w-5 h-5 text-[#4B0082]" /> Desde Galería</button>
                                    </div>
                                </motion.div>
                            </>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        );
    };

    return (
        <motion.div key="datos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pb-32 pt-4 relative font-['Lexend']">

            <AnimatePresence>
                {isSelectionMode && selectedIds.length > 0 && (
                    <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} className="fixed bottom-24 left-4 right-4 bg-white shadow-xl border border-gray-100 rounded-2xl p-4 z-40 flex items-center justify-between">
                        <span className="font-bold text-[#4B0082]">{selectedIds.length} Seleccionados</span>
                        <div className="flex gap-3">
                            <button onClick={handleSequentialEdit} className="flex items-center gap-1 bg-[#FFD700] text-[#4B0082] px-3 py-2 rounded-lg font-bold text-xs shadow-sm active:scale-95"><Edit2 className="w-4 h-4" /> Editar</button>
                            <button onClick={handleBulkDelete} className="flex items-center gap-1 bg-red-100 text-red-600 px-3 py-2 rounded-lg font-bold text-xs shadow-sm active:scale-95"><Trash2 className="w-4 h-4" /> Borrar</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="px-4 mb-3">
                <input type="search" placeholder="Buscar por nombre, RUT o comunidad..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full px-4 py-3 bg-white rounded-2xl shadow-sm border border-gray-100 text-sm font-bold text-gray-700 outline-none placeholder:text-gray-300 focus:border-[#4B0082]/30" />
            </div>

            {storeError && (
                <div className="mx-4 mb-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-600">⚠️ {storeError}</div>
            )}

            {/* 👇 AQUÍ APLICAMOS LA ANIMACIÓN EN CASCADA A LAS TARJETAS 👇 */}
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="px-4 space-y-4"
            >
                {filteredPioneros.map(p => (
                    <motion.div variants={itemVariants} key={p.id}>
                        <PioneroCard
                            pionero={p}
                            onClick={() => { if (isSelectionMode) toggleSelectPionero(p.id); else setSelectedPionero(p); }}
                            isSelectionMode={isSelectionMode}
                            isSelected={selectedIds.includes(p.id)}
                        />
                    </motion.div>
                ))}

                {filteredPioneros.length === 0 && (
                    <motion.p variants={itemVariants} className="text-center text-gray-400 text-sm font-bold py-10 italic">
                        {searchQuery ? 'Sin resultados para esa búsqueda.' : 'Sin pioneros registrados.'}
                    </motion.p>
                )}
            </motion.div>

            <AnimatePresence>
                {!showAddModal && !editingPionero && !selectedPionero && (
                    <motion.button
                        key="btn-datos"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1, opacity: botonDespierto ? 1 : 0.4, filter: botonDespierto ? 'blur(0px)' : 'blur(2px) grayscale(50%)' }}
                        exit={{ scale: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={() => {
                            if (!botonDespierto) {
                                setBotonDespierto(true);
                                setTimeout(() => setBotonDespierto(false), 2000);
                            } else {
                                setShowAddModal(true);
                                setBotonDespierto(false);
                            }
                        }}
                        className="fixed bottom-24 right-5 w-14 h-14 bg-[#4B0082] text-white rounded-full shadow-xl flex items-center justify-center z-[100] active:scale-95"
                    >
                        <Plus className="w-7 h-7" />
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedPionero && <DetailView p={selectedPionero} onClose={() => setSelectedPionero(null)} />}
                {editingPionero && <PioneroFormModal pionero={editingPionero} onSave={handleNextSequential} onClose={() => handleNextSequential(null)} />}
                {showAddModal && <PioneroFormModal onSave={(n) => { const exists = pioneros.find(p => p.rut === n.rut); if (exists) { alert("Ya existe"); return; }; savePionero(n); setShowAddModal(false); }} onClose={() => setShowAddModal(false)} />}
            </AnimatePresence>
        </motion.div>
    );
}