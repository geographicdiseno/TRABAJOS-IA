/**
 * aplicacion-principal.js
 * Capa VIEWMODEL — Punto de entrada de la aplicación Vue 3
 * Orquesta los componentes, el generador PDF vectorial local, privacidad de correo
 * en servidor, transporte text/plain con reintento automático y borrador resiliente.
 */

'use strict';

const { createApp, ref, reactive, computed, watch, onMounted, onUnmounted } = Vue;

const CLAVE_BORRADOR_EVALUACION = 'borradorEvaluacionGGSSIH_v2';
const TTL_BORRADOR_MS = 24 * 60 * 60 * 1000;
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyTG-UoFEsmJNBTrdXSrIc2cT2hQYyrUVlm6tws6rlAfYhUGbMDMCvtdCfYruj38fa3Jg/exec';

const AplicacionEvaluacionScout = {
  components: {
    'encabezado-institucional': window.ComponenteEncabezadoInstitucional,
    'formulario-identificacion': window.ComponenteFormularioIdentificacion,
    'pauta-evaluacion-conductual': window.ComponentePautaEvaluacionConductual,
    'retroalimentacion-cualitativa': window.ComponenteRetroalimentacionCualitativa,
    'resumen-evaluacion': window.ComponenteResumenEvaluacion,
  },
  setup() {
    const mesPorDefecto = window.ModeloRolesEvaluadores.obtenerMesesDisponibles().find(m => m.seleccionadoPorDefecto).valorMes;
    const anioPorDefecto = window.ModeloRolesEvaluadores.obtenerAnioActual();

    // Detección táctil universal (incluye tablets Android en modo escritorio X11/Linux + touch, iPads y iPhones)
    const detectarDispositivoMovilOTactil = () => {
      const uaMovil = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
      const tieneTouch = (typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0);
      const punteroGrueso = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      return uaMovil || tieneTouch || punteroGrueso;
    };

    // 1. Estado Global Reactivo (sin correos reales)
    const datosIdentificacion = reactive({
      nombreEvaluado: '',
      tieneCorreoRegistrado: false,
      correoEnmascarado: '',
      cargoEvaluado: '',
      unidadEvaluada: '',
      equipoEvaluador: '',
      mesEvaluacion: mesPorDefecto,
      anioEvaluacion: anioPorDefecto
    });

    const datosCualitativos = reactive({
      fortalezasDestacadas: '',
      oportunidadesMejora: '',
      acuerdosCompromisos: ''
    });

    const estadoFormulario = reactive({
      estaGenerandoIA: false,
      estaConfirmandoReinicio: false,
      estaGenerandoPDF: false,
      estaEnviandoCorreo: false,
      mensajeProgresoEnvio: '',
      errorEnvioCorreo: '',
      esDispositivoMovilOTactil: detectarDispositivoMovilOTactil(),
      temporizadorReinicio: null,
      intentoExportarIncompleto: false,
      mostrarBarraFlotanteMovil: true,
      mostrarVistaPrevia: false,
      mostrarBotonVolverArriba: false
    });

    const urlVistaPrevia = ref('');
    const nombreArchivoPDF = ref('Evaluacion.pdf');
    const blobPdfPreparado = ref(null);
    const paginasPdf = ref(0);
    const tamanoPdfTexto = ref('');
    const payloadPreparado = ref(null);

    // Inicializar mapa de respuestas con nulos
    const mapaRespuestasEvaluacion = reactive(window.ModeloDimensionesEvaluacion.generarEstructuraRespuestasVacias());

    const preguntasRespondidas = computed(() => {
      return Object.values(mapaRespuestasEvaluacion).filter(val => val !== null).length;
    });

    // Variables reactivas para el cálculo
    const puntajesPorDimension = ref(new Array(6).fill(0));
    const puntajeTotalObtenido = ref(0);
    const nivelGestionCalculado = ref(null);
    const textoRecomendacionInstitucional = ref('');
    const listaItemsDebilesActual = ref([]);
    const listaItemsFuertesActual = ref([]);

    let temporizadorToast = null;
    let temporizadorBorrador = null;

    // 2. Autoguardado de borrador (resiliente en móvil, cero correos reales)
    const guardarBorradorSeguro = () => {
      const borrador = {
        version: 2,
        timestamp: Date.now(),
        datosIdentificacion: {
          nombreEvaluado: datosIdentificacion.nombreEvaluado,
          tieneCorreoRegistrado: Boolean(datosIdentificacion.tieneCorreoRegistrado),
          correoEnmascarado: datosIdentificacion.tieneCorreoRegistrado ? datosIdentificacion.correoEnmascarado : '',
          cargoEvaluado: datosIdentificacion.cargoEvaluado,
          unidadEvaluada: datosIdentificacion.unidadEvaluada,
          equipoEvaluador: datosIdentificacion.equipoEvaluador,
          mesEvaluacion: datosIdentificacion.mesEvaluacion,
          anioEvaluacion: datosIdentificacion.anioEvaluacion
        },
        mapaRespuestasEvaluacion: Object.assign({}, mapaRespuestasEvaluacion),
        datosCualitativos: {
          fortalezasDestacadas: datosCualitativos.fortalezasDestacadas,
          oportunidadesMejora: datosCualitativos.oportunidadesMejora,
          acuerdosCompromisos: datosCualitativos.acuerdosCompromisos
        }
      };

      const serializado = JSON.stringify(borrador);
      try {
        sessionStorage.setItem(CLAVE_BORRADOR_EVALUACION, serializado);
      } catch (_) {
        // Ignorar si sessionStorage no está disponible
      }
      try {
        localStorage.setItem(CLAVE_BORRADOR_EVALUACION, serializado);
      } catch (_) {
        // Ignorar si localStorage está restringido o sin cuota
      }
    };

    const programarGuardadoBorrador = () => {
      if (temporizadorBorrador) clearTimeout(temporizadorBorrador);
      temporizadorBorrador = setTimeout(guardarBorradorSeguro, 300);
    };

    const limpiarBorradorSeguro = () => {
      if (temporizadorBorrador) {
        clearTimeout(temporizadorBorrador);
        temporizadorBorrador = null;
      }
      try {
        sessionStorage.removeItem(CLAVE_BORRADOR_EVALUACION);
      } catch (_) {
        // Ignorar
      }
      try {
        localStorage.removeItem(CLAVE_BORRADOR_EVALUACION);
      } catch (_) {
        // Ignorar
      }
    };

    const restaurarBorradorSeguro = () => {
      let textoCrudo = null;
      try {
        textoCrudo = sessionStorage.getItem(CLAVE_BORRADOR_EVALUACION);
      } catch (_) {
        // Ignorar
      }
      if (!textoCrudo) {
        try {
          textoCrudo = localStorage.getItem(CLAVE_BORRADOR_EVALUACION);
        } catch (_) {
          // Ignorar
        }
      }
      if (!textoCrudo) return false;

      try {
        const borrador = JSON.parse(textoCrudo);
        if (!borrador || borrador.version !== 2) return false;
        if (typeof borrador.timestamp === 'number' && (Date.now() - borrador.timestamp) > TTL_BORRADOR_MS) {
          limpiarBorradorSeguro();
          return false;
        }

        if (borrador.datosIdentificacion && typeof borrador.datosIdentificacion === 'object') {
          const id = borrador.datosIdentificacion;
          if (typeof id.nombreEvaluado === 'string') datosIdentificacion.nombreEvaluado = id.nombreEvaluado;
          datosIdentificacion.tieneCorreoRegistrado = Boolean(id.tieneCorreoRegistrado && id.correoEnmascarado);
          datosIdentificacion.correoEnmascarado = datosIdentificacion.tieneCorreoRegistrado ? String(id.correoEnmascarado) : '';
          if (typeof id.cargoEvaluado === 'string') datosIdentificacion.cargoEvaluado = id.cargoEvaluado;
          if (typeof id.unidadEvaluada === 'string') datosIdentificacion.unidadEvaluada = id.unidadEvaluada;
          if (typeof id.equipoEvaluador === 'string') datosIdentificacion.equipoEvaluador = id.equipoEvaluador;
          if (typeof id.mesEvaluacion === 'string' && id.mesEvaluacion) datosIdentificacion.mesEvaluacion = id.mesEvaluacion;
          if (typeof id.anioEvaluacion === 'number' && !Number.isNaN(id.anioEvaluacion)) datosIdentificacion.anioEvaluacion = id.anioEvaluacion;
        }

        if (borrador.mapaRespuestasEvaluacion && typeof borrador.mapaRespuestasEvaluacion === 'object') {
          Object.keys(mapaRespuestasEvaluacion).forEach(clave => {
            const val = borrador.mapaRespuestasEvaluacion[clave];
            if (val === null || (typeof val === 'number' && val >= 1 && val <= 5)) {
              mapaRespuestasEvaluacion[clave] = val;
            }
          });
        }

        if (borrador.datosCualitativos && typeof borrador.datosCualitativos === 'object') {
          const cual = borrador.datosCualitativos;
          if (typeof cual.fortalezasDestacadas === 'string') datosCualitativos.fortalezasDestacadas = cual.fortalezasDestacadas;
          if (typeof cual.oportunidadesMejora === 'string') datosCualitativos.oportunidadesMejora = cual.oportunidadesMejora;
          if (typeof cual.acuerdosCompromisos === 'string') datosCualitativos.acuerdosCompromisos = cual.acuerdosCompromisos;
        }
        return true;
      } catch (_) {
        limpiarBorradorSeguro();
        return false;
      }
    };

    // 3. Lógica de negocio y cálculo
    const sugerirTextosBasicosSiEstanVacios = () => {
      if (puntajeTotalObtenido.value === 0) return;

      const { listaItemsBajos } = window.ModeloDimensionesEvaluacion.calcularPuntajesDesdeRespuestas(mapaRespuestasEvaluacion);

      if (listaItemsBajos.length > 0) {
        const sugerenciaOportunidades = listaItemsBajos.map(item => `• Desarrollar y fortalecer habilidades en: ${item}`).join('\n');
        if (datosCualitativos.oportunidadesMejora.length < 15) datosCualitativos.oportunidadesMejora = sugerenciaOportunidades;
      } else if (listaItemsBajos.length === 0) {
        if (datosCualitativos.oportunidadesMejora.length < 15) datosCualitativos.oportunidadesMejora = '• Consolidar el nivel actual y potenciar el liderazgo en la Unidad/Grupo.';
      }
    };

    const recalcularPuntajes = () => {
      const resultadoCalculo = window.ModeloDimensionesEvaluacion.calcularPuntajesDesdeRespuestas(mapaRespuestasEvaluacion);

      puntajesPorDimension.value = resultadoCalculo.puntajesPorDimension;
      puntajeTotalObtenido.value = resultadoCalculo.puntajeTotalObtenido;
      listaItemsDebilesActual.value = resultadoCalculo.listaItemsBajos;

      const itemsFuertes = [];
      const dims = window.ModeloDimensionesEvaluacion.obtenerTodasLasDimensiones();
      dims.forEach((dimension, iDim) => {
        dimension.listaPreguntas.forEach((texto, iPreg) => {
          const val = mapaRespuestasEvaluacion[`q_${iDim}_${iPreg}`];
          if (val >= 4) {
            const match = texto.match(/\((.*?)\)/);
            itemsFuertes.push(match ? match[1] : dimension.tituloDimension);
          }
        });
      });
      listaItemsFuertesActual.value = itemsFuertes;

      nivelGestionCalculado.value = window.ModeloNivelesGestionRecomendaciones.determinarNivelGestion(puntajeTotalObtenido.value);

      const nombreDimensionDebil = resultadoCalculo.indiceDimensionMasDebil !== null
        ? window.repositorioDimensionesEvaluacion[resultadoCalculo.indiceDimensionMasDebil].tituloDimension
        : null;

      textoRecomendacionInstitucional.value = window.ModeloNivelesGestionRecomendaciones.generarTextoRecomendacionInstitucional(
        puntajeTotalObtenido.value,
        nombreDimensionDebil,
        resultadoCalculo.porcentajeMinimoObservado
      );

      sugerirTextosBasicosSiEstanVacios();
    };

    // Restaurar borrador si existía y recalcular
    if (restaurarBorradorSeguro()) {
      recalcularPuntajes();
    }

    // Observar cambios del formulario para autoguardado continuo
    watch(
      [datosIdentificacion, mapaRespuestasEvaluacion, datosCualitativos],
      programarGuardadoBorrador,
      { deep: true }
    );

    // Bloqueo de scroll del body mientras el modal está abierto
    watch(
      () => estadoFormulario.mostrarVistaPrevia,
      (estaAbierto) => {
        if (typeof document !== 'undefined' && document.body) {
          document.body.classList.toggle('modal-abierto-bloqueo-scroll', Boolean(estaAbierto));
        }
      }
    );

    // 4. Sistema de notificaciones (Toast seguro con cancelación de timer previo)
    const mostrarNotificacionSistema = (mensaje, esExito = false) => {
      let toast = document.getElementById('toast-notificacion-global');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast-notificacion-global';
        toast.className = 'toast-notificacion-sistema';
        toast.setAttribute('aria-live', 'polite');
        toast.setAttribute('role', 'status');
        document.body.appendChild(toast);
      }

      if (temporizadorToast) {
        clearTimeout(temporizadorToast);
        temporizadorToast = null;
      }

      toast.classList.toggle('toast-tipo-exito', Boolean(esExito));

      const icon = esExito ? 'fa-check-circle' : 'fa-circle-exclamation';
      toast.textContent = '';
      const iconoEl = document.createElement('i');
      iconoEl.className = `fa-solid ${icon}`;
      iconoEl.setAttribute('aria-hidden', 'true');
      const textoEl = document.createElement('span');
      textoEl.textContent = String(mensaje || '');
      toast.appendChild(iconoEl);
      toast.appendChild(textoEl);

      toast.classList.add('toast-visible');

      temporizadorToast = setTimeout(() => {
        toast.classList.remove('toast-visible');
        temporizadorToast = null;
      }, 4500);
    };

    // 5. IA Simulada
    const ejecutarGeneracionIA = () => {
      if (puntajeTotalObtenido.value === 0) {
        mostrarNotificacionSistema('Debes evaluar al menos una competencia para redactar sugerencias.', false);
        return;
      }

      estadoFormulario.estaGenerandoIA = true;

      const nombre = (datosIdentificacion.nombreEvaluado || '').trim() || 'la Guiadora / el Dirigente';
      const cargo = datosIdentificacion.cargoEvaluado || 'su rol';

      setTimeout(() => {
        const respuestaIA = window.ModeloNivelesGestionRecomendaciones.generarRetroalimentacionSimuladaIA(
          nombre,
          cargo,
          listaItemsFuertesActual.value,
          listaItemsDebilesActual.value
        );

        datosCualitativos.fortalezasDestacadas = respuestaIA.textoFortalezas;
        datosCualitativos.oportunidadesMejora = respuestaIA.textoOportunidades;

        estadoFormulario.estaGenerandoIA = false;
        mostrarNotificacionSistema('✨ Retroalimentación generada con éxito', true);
      }, 600);
    };

    // 6. Reinicio de formulario
    const solicitarReinicioFormulario = () => {
      if (estadoFormulario.estaConfirmandoReinicio) {
        Object.assign(datosIdentificacion, {
          nombreEvaluado: '',
          tieneCorreoRegistrado: false,
          correoEnmascarado: '',
          cargoEvaluado: '',
          unidadEvaluada: '',
          equipoEvaluador: '',
          mesEvaluacion: mesPorDefecto,
          anioEvaluacion: anioPorDefecto
        });
        Object.assign(datosCualitativos, {
          fortalezasDestacadas: '',
          oportunidadesMejora: '',
          acuerdosCompromisos: ''
        });

        Object.keys(mapaRespuestasEvaluacion).forEach(key => {
          mapaRespuestasEvaluacion[key] = null;
        });

        recalcularPuntajes();
        limpiarBorradorSeguro();

        estadoFormulario.intentoExportarIncompleto = false;
        estadoFormulario.estaConfirmandoReinicio = false;
        clearTimeout(estadoFormulario.temporizadorReinicio);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        mostrarNotificacionSistema('✨ Formulario reiniciado. Listo para una nueva evaluación.', true);
      } else {
        estadoFormulario.estaConfirmandoReinicio = true;
        estadoFormulario.temporizadorReinicio = setTimeout(() => {
          estadoFormulario.estaConfirmandoReinicio = false;
        }, 3000);
      }
    };

    // 7. Generación de PDF Vectorial y Preparación de Envío
    const generarClientRequestId = () => {
      const aleatorio = Math.random().toString(36).slice(2, 10);
      return `eval_${Date.now()}_${aleatorio}`;
    };

    const enviarPDFPorCorreo = async () => {
      // Guard anti doble-toque antes del siguiente tick de Vue
      if (estadoFormulario.estaGenerandoPDF || estadoFormulario.estaEnviandoCorreo) return;

      const nombreLimpio = (datosIdentificacion.nombreEvaluado || '').trim();
      if (!nombreLimpio || !datosIdentificacion.cargoEvaluado) {
        mostrarNotificacionSistema('Falta ingresar el Nombre o seleccionar el Cargo.', false);
        return;
      }
      datosIdentificacion.nombreEvaluado = nombreLimpio;

      if (preguntasRespondidas.value < 20) {
        estadoFormulario.intentoExportarIncompleto = true;
        mostrarNotificacionSistema('Aún faltan preguntas por responder en la pauta.', false);
        return;
      }

      estadoFormulario.intentoExportarIncompleto = false;
      estadoFormulario.estaGenerandoPDF = true;
      estadoFormulario.errorEnvioCorreo = '';

      try {
        // Ceder un cuadro para renderizar el spinner "Preparando PDF..." en móvil
        await new Promise(resolve => {
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => resolve());
          } else {
            setTimeout(resolve, 16);
          }
        });

        if (!window.GeneradorPDFVectorial || typeof window.GeneradorPDFVectorial.generarInformePDF !== 'function') {
          throw new Error('El motor local de generación PDF no se cargó correctamente. Recarga la página e intenta nuevamente.');
        }

        const resultadoPdf = await window.GeneradorPDFVectorial.generarInformePDF({
          datosIdentificacion: {
            nombreEvaluado: datosIdentificacion.nombreEvaluado,
            cargoEvaluado: datosIdentificacion.cargoEvaluado,
            unidadEvaluada: datosIdentificacion.unidadEvaluada,
            equipoEvaluador: datosIdentificacion.equipoEvaluador,
            mesEvaluacion: datosIdentificacion.mesEvaluacion,
            anioEvaluacion: datosIdentificacion.anioEvaluacion
          },
          puntajesPorDimension: [...puntajesPorDimension.value],
          puntajeTotalObtenido: puntajeTotalObtenido.value,
          nivelGestionCalculado: nivelGestionCalculado.value,
          textoRecomendacionInstitucional: textoRecomendacionInstitucional.value,
          datosCualitativos: {
            fortalezasDestacadas: datosCualitativos.fortalezasDestacadas,
            oportunidadesMejora: datosCualitativos.oportunidadesMejora,
            acuerdosCompromisos: datosCualitativos.acuerdosCompromisos
          }
        });

        if (!resultadoPdf || !resultadoPdf.blob || !resultadoPdf.dataUri || !resultadoPdf.filename) {
          throw new Error('El informe PDF generado resultó incompleto.');
        }

        // Payload sin correos reales: el servidor resuelve el destinatario 100% en Apps Script
        payloadPreparado.value = {
          clientRequestId: generarClientRequestId(),
          pdfBase64: resultadoPdf.dataUri,
          nombrePDF: resultadoPdf.filename,
          nombreEvaluado: datosIdentificacion.nombreEvaluado,
          cargo: datosIdentificacion.cargoEvaluado,
          unidad: datosIdentificacion.unidadEvaluada || '',
          equipoEvaluador: datosIdentificacion.equipoEvaluador || '',
          puntajeTotal: puntajeTotalObtenido.value,
          nivelGestion: nivelGestionCalculado.value ? nivelGestionCalculado.value.etiquetaNivel : ''
        };

        if (urlVistaPrevia.value) {
          URL.revokeObjectURL(urlVistaPrevia.value);
        }

        blobPdfPreparado.value = resultadoPdf.blob;
        nombreArchivoPDF.value = resultadoPdf.filename;
        paginasPdf.value = resultadoPdf.pageCount || 1;
        const sizeBytes = typeof resultadoPdf.sizeBytes === 'number' ? resultadoPdf.sizeBytes : resultadoPdf.blob.size;
        tamanoPdfTexto.value = `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
        urlVistaPrevia.value = URL.createObjectURL(resultadoPdf.blob);

        estadoFormulario.errorEnvioCorreo = '';
        estadoFormulario.mostrarVistaPrevia = true;
      } catch (err) {
        console.error('Error al generar PDF vectorial:', err);
        const detalle = err && err.message ? err.message : 'Intenta nuevamente.';
        mostrarNotificacionSistema(`Hubo un error al preparar el PDF: ${detalle}`, false);
      } finally {
        estadoFormulario.estaGenerandoPDF = false;
      }
    };

    // Descarga o compartir PDF sin navegar jamás la pestaña actual
    const descargarCopiaPDF = async (evento) => {
      if (!urlVistaPrevia.value && !blobPdfPreparado.value) {
        if (evento) evento.preventDefault();
        return;
      }

      if (
        estadoFormulario.esDispositivoMovilOTactil &&
        blobPdfPreparado.value &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        typeof File === 'function'
      ) {
        try {
          const archivoPdf = new File([blobPdfPreparado.value], nombreArchivoPDF.value, { type: 'application/pdf' });
          if (navigator.canShare({ files: [archivoPdf] })) {
            if (evento) evento.preventDefault();
            await navigator.share({
              files: [archivoPdf],
              title: nombreArchivoPDF.value
            });
            return;
          }
        } catch (shareErr) {
          if (shareErr && shareErr.name === 'AbortError') {
            return;
          }
          console.warn('Web Share no disponible o rechazado, usando descarga directa:', shareErr);
          if (urlVistaPrevia.value) {
            window.open(urlVistaPrevia.value, '_blank', 'noopener,noreferrer');
          }
        }
      }
    };

    const cerrarVistaPrevia = () => {
      if (estadoFormulario.estaEnviandoCorreo) return;
      estadoFormulario.mostrarVistaPrevia = false;
      estadoFormulario.errorEnvioCorreo = '';
      estadoFormulario.mensajeProgresoEnvio = '';
      if (urlVistaPrevia.value) {
        URL.revokeObjectURL(urlVistaPrevia.value);
      }
      urlVistaPrevia.value = '';
      blobPdfPreparado.value = null;
      paginasPdf.value = 0;
      tamanoPdfTexto.value = '';
      nombreArchivoPDF.value = 'Evaluacion.pdf';
      payloadPreparado.value = null;
    };

    // 8. Envío por correo con transporte text/plain + reintento automático idempotente
    const esperarMs = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const ejecutarIntentoEnvio = async (cuerpoJson) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);

      try {
        const respuesta = await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8'
          },
          body: cuerpoJson,
          credentials: 'omit',
          redirect: 'follow',
          signal: controller.signal
        });

        const textoRespuesta = (await respuesta.text()).trim();
        if (!respuesta.ok) {
          const errHttp = new Error(`Error HTTP ${respuesta.status} al comunicarse con el servidor.`);
          errHttp.esHttp = true;
          errHttp.status = respuesta.status;
          errHttp.retryable = [429, 502, 503, 504].includes(respuesta.status);
          throw errHttp;
        }

        let resultado;
        try {
          resultado = JSON.parse(textoRespuesta);
        } catch (_) {
          if (textoRespuesta.toLowerCase().includes('correo enviado exitosamente')) {
            resultado = {
              ok: true,
              enviadoSoloACorreoBase: !datosIdentificacion.tieneCorreoRegistrado,
              destinatarioEnmascarado: datosIdentificacion.correoEnmascarado || 'santaisabeldehungria2020@gmail.com'
            };
          } else if (textoRespuesta.startsWith('<')) {
            resultado = {
              ok: false,
              retryable: false,
              error: 'Google Apps Script devolvió una respuesta HTML inesperada. Verifica la publicación y permisos del script.'
            };
          } else {
            resultado = {
              ok: false,
              retryable: false,
              error: textoRespuesta || 'El servidor devolvió una respuesta vacía.'
            };
          }
        }

        return resultado;
      } finally {
        clearTimeout(timeoutId);
      }
    };

    const confirmarEnvioCorreo = async () => {
      if (!payloadPreparado.value || estadoFormulario.estaEnviandoCorreo) return;
      estadoFormulario.estaEnviandoCorreo = true;
      estadoFormulario.errorEnvioCorreo = '';
      estadoFormulario.mensajeProgresoEnvio = 'Enviando...';

      const cuerpoJson = JSON.stringify(payloadPreparado.value);
      const MAX_REINTENTOS = 2; // hasta 2 reintentos automáticos con el MISMO clientRequestId
      const BACKOFF_MS = 2000;

      try {
        let resultadoFinal = null;

        for (let intento = 0; intento <= MAX_REINTENTOS; intento++) {
          if (intento > 0) {
            estadoFormulario.mensajeProgresoEnvio = `Reintentando (${intento}/${MAX_REINTENTOS})...`;
            await esperarMs(BACKOFF_MS);
            estadoFormulario.mensajeProgresoEnvio = `Enviando (intento ${intento + 1})...`;
          }

          try {
            const resultado = await ejecutarIntentoEnvio(cuerpoJson);
            if (resultado && resultado.ok) {
              resultadoFinal = resultado;
              break;
            }

            const puedeReintentar = Boolean(resultado && resultado.retryable) && intento < MAX_REINTENTOS;
            if (puedeReintentar) {
              console.warn(`Intento ${intento + 1} devolvió error reintentable:`, resultado.error);
              continue;
            }

            const errServidor = new Error(
              (resultado && resultado.error) ? resultado.error : 'No se pudo confirmar el envío del correo.'
            );
            errServidor.esRespuestaServidor = true;
            throw errServidor;
          } catch (error) {
            const esAbort = Boolean(error && error.name === 'AbortError');
            const esRedTransitoria = Boolean(error && !esAbort && !error.esHttp && !error.esRespuestaServidor);
            const esHttpReintentable = Boolean(error && error.esHttp && error.retryable);

            if ((esRedTransitoria || esHttpReintentable) && intento < MAX_REINTENTOS) {
              console.warn(`Intento ${intento + 1} falló con error transitorio, reintentando:`, error);
              continue;
            }
            throw error;
          }
        }

        if (resultadoFinal && resultadoFinal.ok) {
          if (resultadoFinal.driveGuardado === false) {
            console.warn('Correo enviado, pero falló respaldo en Google Drive:', resultadoFinal.driveError);
          }

          const destinoVisible = resultadoFinal.enviadoSoloACorreoBase
            ? 'correo base institucional (santaisabeldehungria2020@gmail.com)'
            : (resultadoFinal.destinatarioEnmascarado || datosIdentificacion.correoEnmascarado || 'el evaluado');

          let mensajeExito = `Correo enviado a ${destinoVisible}.`;
          if (resultadoFinal.duplicadoEvitado) {
            mensajeExito += ' (Envío ya registrado previamente).';
          }
          if (resultadoFinal.driveGuardado === false) {
            mensajeExito += ' Aviso: el correo se envió, pero falló el respaldo en Drive.';
          }

          limpiarBorradorSeguro();
          estadoFormulario.estaEnviandoCorreo = false;
          cerrarVistaPrevia();
          mostrarNotificacionSistema(mensajeExito, true);
        }
      } catch (error) {
        console.error('Error definitivo al enviar correo:', error);

        if (error && error.name === 'AbortError') {
          estadoFormulario.errorEnvioCorreo = 'El envío tardó demasiado en responder (tiempo agotado tras 45 s). Verifica tu conexión e intenta nuevamente.';
        } else if (error && (error.esHttp || error.esRespuestaServidor)) {
          estadoFormulario.errorEnvioCorreo = error.message;
        } else {
          const detalleTecnico = error && error.message ? ` (${error.message})` : '';
          estadoFormulario.errorEnvioCorreo = `Error de red o bloqueo CORS al comunicarse con el servidor${detalleTecnico}. Verifica tu conexión a internet e intenta nuevamente.`;
        }
        mostrarNotificacionSistema(estadoFormulario.errorEnvioCorreo, false);
      } finally {
        estadoFormulario.estaEnviandoCorreo = false;
        estadoFormulario.mensajeProgresoEnvio = '';
      }
    };

    // 9. Asistente Móvil (Barra Flotante) y Navegación
    const irAPrimeraPreguntaIncompleta = () => {
      let idIncompleta = null;
      let dimensionIncompleta = -1;
      const dims = window.ModeloDimensionesEvaluacion.obtenerTodasLasDimensiones();
      for (let i = 0; i < dims.length; i++) {
        for (let j = 0; j < dims[i].listaPreguntas.length; j++) {
          if (mapaRespuestasEvaluacion[`q_${i}_${j}`] === null) {
            idIncompleta = `radio_${i}_${j}_1`;
            dimensionIncompleta = i;
            break;
          }
        }
        if (idIncompleta) break;
      }

      if (idIncompleta) {
        estadoFormulario.intentoExportarIncompleto = true;
        // Abrir la dimensión pendiente en el acordeón antes de desplazarse a ella
        window.dispatchEvent(new CustomEvent('abrir-dimension-pauta', { detail: { indice: dimensionIncompleta } }));
        Vue.nextTick(() => {
          const elemento = document.getElementById(idIncompleta);
          if (!elemento) return;
          const liElement = elemento.closest('.item-pregunta-evaluacion-individual');
          if (liElement) {
            liElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            liElement.style.transition = 'background-color 0.3s ease';
            const colorOriginal = liElement.style.backgroundColor;
            liElement.style.backgroundColor = 'rgba(204,74,20, 0.1)';
            setTimeout(() => {
              liElement.style.backgroundColor = colorOriginal;
            }, 800);
          }
        });
      }
    };

    const volverArriba = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const manejarScroll = () => {
      const scrollActual = window.scrollY;
      const alturaVentana = window.innerHeight;
      const alturaDocumento = document.documentElement.scrollHeight;
      const estaCercaDelFinal = (scrollActual + alturaVentana) >= (alturaDocumento - 350);
      estadoFormulario.mostrarBotonVolverArriba = scrollActual > 300 && !estaCercaDelFinal;
    };

    const manejarTeclaEscape = (evento) => {
      if (evento.key === 'Escape' && estadoFormulario.mostrarVistaPrevia && !estadoFormulario.estaEnviandoCorreo) {
        cerrarVistaPrevia();
      }
    };

    let observadorResumen = null;

    onMounted(() => {
      window.addEventListener('scroll', manejarScroll, { passive: true });
      window.addEventListener('keydown', manejarTeclaEscape);

      if (typeof IntersectionObserver === 'function') {
        const opciones = { root: null, threshold: 0.1 };
        observadorResumen = new IntersectionObserver((entradas) => {
          entradas.forEach(entrada => {
            estadoFormulario.mostrarBarraFlotanteMovil = !entrada.isIntersecting;
          });
        }, opciones);

        const panelResumen = document.querySelector('.columna-lateral-resumen');
        if (panelResumen) {
          observadorResumen.observe(panelResumen);
        }
      }
    });

    onUnmounted(() => {
      window.removeEventListener('scroll', manejarScroll);
      window.removeEventListener('keydown', manejarTeclaEscape);
      if (observadorResumen) observadorResumen.disconnect();
      if (temporizadorToast) clearTimeout(temporizadorToast);
      if (temporizadorBorrador) clearTimeout(temporizadorBorrador);
      if (urlVistaPrevia.value) URL.revokeObjectURL(urlVistaPrevia.value);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('modal-abierto-bloqueo-scroll');
      }
    });

    return {
      datosIdentificacion,
      mapaRespuestasEvaluacion,
      datosCualitativos,
      estadoFormulario,
      puntajesPorDimension,
      puntajeTotalObtenido,
      nivelGestionCalculado,
      textoRecomendacionInstitucional,
      preguntasRespondidas,
      urlVistaPrevia,
      nombreArchivoPDF,
      paginasPdf,
      tamanoPdfTexto,

      recalcularPuntajes,
      ejecutarGeneracionIA,
      solicitarReinicioFormulario,
      enviarPDFPorCorreo,
      descargarCopiaPDF,
      irAPrimeraPreguntaIncompleta,
      cerrarVistaPrevia,
      confirmarEnvioCorreo,
      volverArriba
    };
  }
};

// Montaje de la aplicación
document.addEventListener('DOMContentLoaded', () => {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  const app = createApp(AplicacionEvaluacionScout);
  app.mount('#aplicacion-evaluacion-raiz');

  setTimeout(() => {
    const pantallaCarga = document.getElementById('pantalla-carga-inicial');
    if (pantallaCarga) {
      pantallaCarga.classList.add('pantalla-carga-oculta');
      setTimeout(() => {
        pantallaCarga.style.display = 'none';
      }, 800);
    }
  }, 700);
});
