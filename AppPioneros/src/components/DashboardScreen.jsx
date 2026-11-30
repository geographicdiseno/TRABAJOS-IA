import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Star, TrendingUp, Tent, Award } from 'lucide-react';
import usePionerosStore from '../store/usePionerosStore';

export default function DashboardScreen() {
    // 1. Blindaje inicial
    const pioneros = usePionerosStore(state => state.pioneros) || [];

    const [expandedEtapa, setExpandedEtapa] = useState(null);

    // ── CÁLCULO DE MÉTRICAS ──
    const metricas = useMemo(() => {
        const listaSegura = Array.isArray(pioneros) ? pioneros : [];

        const total = listaSegura.length;

        const promesados = listaSegura.filter(
            p => String(p?.promesa || '').trim().toLowerCase() === 'promesado'
        ).length;

        const enProceso = listaSegura.filter(
            p => String(p?.promesa || '').trim().toLowerCase() === 'solicita promesa'
        ).length;

        const totalCompetencias = listaSegura.reduce((acc, p) => {
            if (!p?.competencia) return acc;
            return acc + String(p.competencia).split(',').filter(c => c.trim() !== '').length;
        }, 0);

        // 💡 AQUÍ INCORPORAMOS "ENTREGA CRUZ DEL SUR" A LA LÓGICA OFICIAL
        const validEtapas = ['SENDERO', 'CUMBRE', 'ENTREGA CRUZ DEL SUR', 'CRUZ DEL SUR'];

        const etapasCount = { 'SENDERO': 0, 'CUMBRE': 0, 'ENTREGA CRUZ DEL SUR': 0, 'CRUZ DEL SUR': 0 };
        const etapasList = { 'SENDERO': [], 'CUMBRE': [], 'ENTREGA CRUZ DEL SUR': [], 'CRUZ DEL SUR': [] };

        listaSegura.forEach((p) => {
            let etapaRaw = String(p?.etapa || '').trim().toUpperCase();
            // Si la etapa no existe o es "Rumbo", la pasamos a Sendero
            if (!validEtapas.includes(etapaRaw)) etapaRaw = 'SENDERO';
            etapasCount[etapaRaw]++;
            etapasList[etapaRaw].push(p);
        });

        return { total, promesados, enProceso, totalCompetencias, etapas: etapasCount, pionerosPorEtapa: etapasList };
    }, [pioneros]);

    // ── VARIANTES DE ANIMACIÓN ──
    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        show: {
            opacity: 1,
            y: 0,
            transition: { type: 'spring', stiffness: 300, damping: 24 }
        }
    };

    return (
        <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="font-['Lexend'] px-4 pt-6 pb-32 space-y-5"
        >

            {/* ── ENCABEZADO ── */}
            <div className="mb-4">
                <h2 className="text-[22px] sm:text-2xl font-black text-[#2E0854] tracking-tight leading-none">
                    Resumen de Unidad
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#7c7480] mt-1.5">
                    Estado general de la Avanzada.
                </p>
            </div>

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="space-y-4"
            >

                {/* ── TARJETA PRINCIPAL: POBLACIÓN ── */}
                <motion.div
                    variants={itemVariants}
                    className="bg-gradient-to-br from-[#4B0082] to-[#2E0854] rounded-[1.5rem] sm:rounded-3xl p-5 sm:p-6 shadow-md text-white relative overflow-hidden"
                >
                    <Tent className="absolute -bottom-4 -right-4 w-28 h-28 sm:w-32 sm:h-32 text-white/10" />

                    <div className="relative z-10 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <span className="text-white/80 text-[10px] sm:text-xs font-bold uppercase tracking-widest block mb-0.5 truncate">
                                Total Pioneras y Pioneros
                            </span>
                            <div className="text-4xl sm:text-5xl font-black">
                                {metricas.total}
                            </div>
                        </div>

                        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/20 rounded-full flex flex-shrink-0 items-center justify-center backdrop-blur-sm">
                            <Users className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                        </div>
                    </div>
                </motion.div>

                {/* ── TARJETAS SECUNDARIAS: DOS COLUMNAS ── */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">

                    {/* Promesas (Diseño Centrado Premium) */}
                    <motion.div
                        variants={itemVariants}
                        className="bg-white rounded-[1.25rem] sm:rounded-3xl p-5 shadow-sm border border-[#e5e1ea] flex flex-col items-center justify-center min-w-0"
                    >
                        {/* Encabezado (Alineado arriba a la izquierda para coherencia) */}
                        <div className="flex items-center gap-2 mb-4 min-w-0 self-start">
                            <div className="p-1.5 sm:p-2 bg-[#fff7d6] rounded-xl text-[#d0a600] flex-shrink-0">
                                <Star className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" />
                            </div>
                            <span className="text-[9px] sm:text-[10px] font-black text-[#7c7480] uppercase tracking-widest leading-tight truncate">
                                Promesas
                            </span>
                        </div>

                        {/* Contenedor Central Grande (Círculo + Número Central + Pill) */}
                        <div className="flex flex-col items-center gap-3.5 w-full mt-auto mb-auto">
                            {(() => {
                                const porcentaje = metricas.total > 0 ? Math.round((metricas.promesados / metricas.total) * 100) : 0;
                                return (
                                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0">
                                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                            <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-[#f1ecf6]" strokeWidth="3" />
                                            <motion.circle
                                                cx="18" cy="18" r="15.915"
                                                fill="none"
                                                className="stroke-[#E6B800]"
                                                strokeWidth="3.5"
                                                strokeDasharray="100"
                                                initial={{ strokeDashoffset: 100 }}
                                                animate={{ strokeDashoffset: 100 - porcentaje }}
                                                transition={{ duration: 1.5, ease: "easeOut" }}
                                                strokeLinecap="round"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            {/* Número central Grande */}
                                            <span className="text-3xl sm:text-4xl font-black text-[#2E0854] leading-none">
                                                {metricas.promesados}
                                            </span>
                                            {/* Porcentaje debajo en pequeño */}
                                            <span className="text-[10px] sm:text-xs font-bold text-[#d0a600]">
                                                ({porcentaje}%)
                                            </span>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Detalles Centrados debajo del círculo */}
                            <div className="flex flex-col items-center gap-1.5">
                                <div className="text-[10px] sm:text-xs font-bold text-[#7c7480]">
                                    Pioner@s: <span className="font-black text-[#2E0854]">{metricas.total}</span>
                                </div>

                                {metricas.enProceso > 0 && (
                                    <div className="text-[9px] sm:text-[10px] font-bold text-[#d0a600] bg-[#fff7d6] px-2.5 py-1 rounded-md">
                                        {metricas.enProceso} en proceso
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>

                    {/* Competencias */}
                    <motion.div
                        variants={itemVariants}
                        className="bg-white rounded-[1.25rem] sm:rounded-3xl p-4 sm:p-5 shadow-sm border border-[#e5e1ea] flex flex-col justify-between min-w-0"
                    >
                        {/* Encabezado */}
                        <div className="flex items-center gap-2 mb-4 min-w-0">
                            <div className="p-1.5 sm:p-2 bg-[#efdbff] rounded-xl text-[#7b41b3] flex-shrink-0">
                                <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                            </div>
                            <span className="text-[9px] sm:text-[10px] font-black text-[#7c7480] uppercase tracking-widest leading-tight truncate">
                                Competencias
                            </span>
                        </div>

                        {/* Contenedor central: Números | Gráfico */}
                        <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 mt-auto">
                            {/* Lado izquierdo */}
                            <div className="flex flex-col flex-1 pr-2 sm:pr-4 border-r border-[#e5e1ea] min-w-0">
                                <span className="text-3xl sm:text-4xl font-black text-[#2E0854] leading-none mb-1">
                                    {metricas.totalCompetencias}
                                </span>
                                <span className="text-[10px] sm:text-[11px] font-bold text-[#2E0854] leading-tight truncate">
                                    Competencias
                                </span>
                                <span className="text-[9px] sm:text-[10px] text-[#7c7480] leading-tight truncate">
                                    Logros del curso
                                </span>
                            </div>

                            {/* Lado derecho: Gráfico circular */}
                            {(() => {
                                const maxPotenciales = metricas.total * 7;
                                const porcentaje = maxPotenciales > 0
                                    ? Math.min(Math.round((metricas.totalCompetencias / maxPotenciales) * 100), 100)
                                    : 0;
                                return (
                                    <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 ml-1">
                                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                            <circle cx="18" cy="18" r="15.915" fill="none" className="stroke-[#f1ecf6]" strokeWidth="4" />
                                            <motion.circle
                                                cx="18" cy="18" r="15.915"
                                                fill="none"
                                                className="stroke-[#7b41b3]"
                                                strokeWidth="4"
                                                strokeDasharray="100"
                                                initial={{ strokeDashoffset: 100 }}
                                                animate={{ strokeDashoffset: 100 - porcentaje }}
                                                transition={{ duration: 1.5, ease: 'easeOut' }}
                                                strokeLinecap="round"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <span className="text-[10px] sm:text-xs font-black text-[#2E0854]">{porcentaje}%</span>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Pill inferior */}
                        <div className="mt-auto text-[9px] sm:text-[10px] font-bold text-[#7b41b3] bg-[#efdbff] px-3 py-1.5 rounded-lg w-full text-center truncate">
                            Obtenidas en total
                        </div>
                    </motion.div>

                </div>

                {/* ── TARJETA DE ETAPAS ── */}
                <motion.div
                    variants={itemVariants}
                    className="bg-white rounded-[1.25rem] sm:rounded-3xl p-4 sm:p-5 shadow-sm border border-[#e5e1ea]"
                >
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-[#4B0082]" />
                        <h3 className="text-[11px] sm:text-sm font-black text-[#2E0854] uppercase tracking-widest truncate">
                            Distribución por Etapa
                        </h3>
                    </div>

                    <div className="space-y-3.5">
                        {/* 💡 AQUÍ RENDERIZAMOS LAS 4 ETAPAS */}
                        {['CUMBRE', 'SENDERO', 'CRUZ DEL SUR', 'ENTREGA CRUZ DEL SUR'].map((etapa) => {
                            const cantidad = metricas.etapas[etapa] || 0;
                            const porcentaje = metricas.total > 0 ? Math.round((cantidad / metricas.total) * 100) : 0;

                            // Colores de la paleta asignados a cada una
                            const barColors = {
                                'CUMBRE': 'bg-[#4b0079]',
                                'SENDERO': 'bg-[#e6b800]',
                                'CRUZ DEL SUR': 'bg-[#4b0082]',
                                'ENTREGA CRUZ DEL SUR': 'bg-[#b38f00]'
                            };

                            return (
                                <div key={etapa} className="flex flex-col">
                                    {/* Contenedor clickeable */}
                                    <div
                                        onClick={() => setExpandedEtapa(prev => prev === etapa ? null : etapa)}
                                        className="cursor-pointer group"
                                    >
                                        <div className="flex justify-between items-end gap-2 text-[10px] sm:text-xs font-bold mb-1.5 transition-opacity group-hover:opacity-70">
                                            <span className="text-[#4b444f] truncate">{etapa}</span>
                                            <span className="text-[#7c7480] flex-shrink-0">
                                                {cantidad} <span className="font-medium">({porcentaje}%)</span>
                                            </span>
                                        </div>
                                        <div className="h-1.5 sm:h-2 w-full bg-[#f1ecf6] rounded-full overflow-hidden">
                                            <motion.div
                                                key={`${etapa}-${porcentaje}`}
                                                initial={{ width: 0 }}
                                                animate={{ width: `${porcentaje}%` }}
                                                transition={{ duration: 1, ease: 'easeOut' }}
                                                className={`h-full ${barColors[etapa] || 'bg-gray-400'}`}
                                            />
                                        </div>
                                    </div>

                                    {/* Acordeón de Nombres */}
                                    <AnimatePresence>
                                        {expandedEtapa === etapa && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.2, ease: 'easeInOut' }}
                                                className="overflow-hidden"
                                            >
                                                <div className="pt-3 pb-1 pl-2 space-y-1.5">
                                                    {metricas.pionerosPorEtapa[etapa].length > 0 ? (
                                                        metricas.pionerosPorEtapa[etapa].map(p => (
                                                            <div key={p.id} className="flex items-center gap-2 text-[10px] sm:text-xs text-[#7c7480]">
                                                                <div className={`w-1.5 h-1.5 rounded-full ${barColors[etapa] || 'bg-gray-400'}`} />
                                                                <span className="font-medium truncate">
                                                                    {(() => {
                                                                        if (!p.name) return 'Sin nombre';
                                                                        const parts = p.name.trim().split(/\s+/);
                                                                        return parts.length >= 4
                                                                            ? `${parts[0]} ${parts[2]}`
                                                                            : parts.slice(0, 2).join(' ');
                                                                    })()}
                                                                </span>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="text-[10px] sm:text-xs text-gray-400 italic">Sin pioneros en esta etapa.</div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>

            </motion.div>
        </motion.div>
    );
}