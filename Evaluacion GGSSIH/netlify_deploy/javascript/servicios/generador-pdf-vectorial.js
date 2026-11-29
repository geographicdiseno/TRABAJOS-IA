/**
 * generador-pdf-vectorial.js
 * Servicio de generación PDF vectorial puro (100% local, sin html2canvas ni CDN).
 * Diseñado para máxima compatibilidad en iOS Safari, iPadOS, Android y Escritorio.
 *
 * Contrato público:
 *   window.GeneradorPDFVectorial = {
 *     sanitizarNombreArchivo(nombre),
 *     async generarInformePDF(datos) // -> { blob, dataUri, base64, filename, pageCount, sizeBytes }
 *   };
 */

(function (globalScope) {
  'use strict';

  // Logo institucional real (activos/logo/LOGO_SANTA.png) optimizado a 220x220 px PNG
  // Embebido localmente para evitar fallos CORS, offline o SVG roto en WebKit/iOS.
  const LOGO_INSTITUCIONAL_DATA_URI = 'data:image/png;base64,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';

  // Geometría de página: Carta (Letter) en milímetros, márgenes simétricos de 15 mm
  const PAGINA = Object.freeze({
    ANCHO: 215.9,
    ALTO: 279.4,
    MARGEN_X: 15.0,
    MARGEN_SUPERIOR: 15.0,
    INICIO_CONTINUACION_Y: 21.0,
    ANCHO_UTIL: 185.9, // 215.9 - (15 * 2)
    LIMITE_CONTENIDO_Y: 261.0,
    LINEA_PIE_Y: 266.0,
    TEXTO_PIE_Y: 270.2
  });

  // Paleta institucional (sincronizada con _variables-colores-institucionales.scss)
  const COLORES = Object.freeze({
    AZUL_INSTITUCIONAL: [0, 43, 92],     // #002b5c
    AZUL_MEDIO:         [0, 61, 122],    // #003d7a
    AZUL_CLARO_FONDO:   [239, 246, 255], // #eff6ff
    AZUL_BORDE:         [191, 219, 254], // #bfdbfe
    AMARILLO_SCOUT:     [255, 204, 0],   // #ffcc00
    AMARILLO_ACENTO:    [180, 122, 0],   // tono legible para texto/borde dorado
    AMARILLO_FONDO:     [254, 252, 232], // #fefce8
    AMARILLO_BORDE:     [253, 230, 138], // #fde68a
    VERDE_ESPERANZA:    [0, 133, 63],    // #00853f
    VERDE_FONDO:        [240, 250, 244], // #f0faf4
    VERDE_BORDE:        [187, 247, 208], // #bbf7d0
    TERRACOTA_CALIDO:   [204, 74, 20],   // #cc4a14
    TERRACOTA_FONDO:    [254, 242, 242], // #fef2f2
    TERRACOTA_BORDE:    [254, 202, 202], // #fecaca
    GRIS_FONDO:         [249, 250, 251], // #f9fafb
    GRIS_BARRA_FONDO:   [229, 231, 235], // #e5e7eb
    GRIS_BORDE:         [229, 231, 235], // #e5e7eb
    GRIS_BORDE_MEDIO:   [209, 213, 219], // #d1d5db
    TEXTO_PRIMARIO:     [17, 24, 39],    // #111827
    TEXTO_SECUNDARIO:   [55, 65, 81],    // #374151
    TEXTO_TERCIARIO:    [107, 114, 128], // #6b7280
    BLANCO:             [255, 255, 255]  // #ffffff
  });

  // Catálogo oficial de dimensiones AGSCh (orden y máximos fijos)
  const DIMENSIONES_EVALUACION = Object.freeze([
    { etiqueta: 'Cumplimiento de Funciones del Cargo', maximo: 15 },
    { etiqueta: 'Competencias Esenciales AGSCh', maximo: 40 },
    { etiqueta: 'Competencias Específicas del Rol', maximo: 15 },
    { etiqueta: 'Contribución a los Objetivos del Grupo', maximo: 10 },
    { etiqueta: 'Proactividad e Iniciativa', maximo: 10 },
    { etiqueta: 'Cumplimiento del Código de Conducta', maximo: 10 }
  ]);

  // Niveles de gestión asertiva (idénticos a especificación institucional)
  const RANGOS_NIVEL_GESTION = Object.freeze([
    {
      coincide: function (p) { return p >= 81; },
      rango: '81% - 100%',
      descripcion: 'Colaboración de Excelencia / Liderazgo Inspirador',
      colorAcento: COLORES.VERDE_ESPERANZA,
      colorFondo: COLORES.VERDE_FONDO,
      colorBorde: COLORES.VERDE_BORDE
    },
    {
      coincide: function (p) { return p >= 61 && p <= 80; },
      rango: '61% - 80%',
      descripcion: 'Colaboración Sólida / Gestión Consolidada',
      colorAcento: COLORES.AZUL_INSTITUCIONAL,
      colorFondo: COLORES.AZUL_CLARO_FONDO,
      colorBorde: COLORES.AZUL_BORDE
    },
    {
      coincide: function (p) { return p >= 41 && p <= 60; },
      rango: '41% - 60%',
      descripcion: 'Gestión con Potencial (Plan de Fortalecimiento)',
      colorAcento: COLORES.AMARILLO_ACENTO,
      colorFondo: COLORES.AMARILLO_FONDO,
      colorBorde: COLORES.AMARILLO_BORDE
    },
    {
      coincide: function (p) { return p >= 1 && p <= 40; },
      rango: '20% - 40%',
      descripcion: 'Etapa de Iniciación (Acompañamiento y Nivelación Cercana)',
      colorAcento: COLORES.TERRACOTA_CALIDO,
      colorFondo: COLORES.TERRACOTA_FONDO,
      colorBorde: COLORES.TERRACOTA_BORDE
    }
  ]);

  // Tabla exacta de puntos de código Unicode en rango 0x80..0x9F de WinAnsiEncoding (Windows-1252)
  const WINANSI_EXTRA_CODES = new Set([
    0x20AC, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6,
    0x2030, 0x0160, 0x2039, 0x0152, 0x017D, 0x2018, 0x2019, 0x201C,
    0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A,
    0x0153, 0x017E, 0x0178
  ]);

  /**
   * Obtiene el constructor jsPDF soportando UMD (window.jspdf.jsPDF) y global directo (window.jsPDF).
   * @returns {Function}
   */
  function obtenerConstructorJsPDF() {
    if (globalScope && globalScope.jspdf && typeof globalScope.jspdf.jsPDF === 'function') {
      return globalScope.jspdf.jsPDF;
    }
    if (globalScope && typeof globalScope.jsPDF === 'function') {
      return globalScope.jsPDF;
    }
    throw new Error('No se encontró la librería jsPDF (window.jspdf.jsPDF). Verifica la carga de javascript/vendor/jspdf.umd.min.js.');
  }

  /**
   * Sanitiza un nombre para conformar un nombre de archivo seguro multiplataforma.
   * Remueve tildes/diacríticos, caracteres ilegales (/ \ : * ? " < > |) y colapsa espacios a "_".
   * @param {string} nombre
   * @returns {string}
   */
  function sanitizarNombreArchivo(nombre) {
    const crudo = String(nombre == null ? '' : nombre).trim();
    if (!crudo) return 'Sin_Nombre';

    const sinTildes = typeof crudo.normalize === 'function'
      ? crudo.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      : crudo;

    const limpio = sinTildes
      .replace(/[\x00-\x1f\x7f]/g, '')
      .replace(/[\/\\:*?"<>|]/g, ' ')
      .replace(/[^A-Za-z0-9 _-]/g, ' ')
      .replace(/[\s_]+/g, '_')
      .replace(/^[_.-]+|[_.-]+$/g, '')
      .slice(0, 60)
      .replace(/[_-]+$/g, '');

    return limpio || 'Sin_Nombre';
  }

  /**
   * Normaliza texto arbitrario al repertorio soportado nativamente por Helvetica/WinAnsi en jsPDF.
   * Preserva tildes, ñ/Ñ, ü/Ü, °, ¿, ¡, •, comillas tipográficas y guiones; evita caracteres corruptos.
   * @param {string} texto
   * @returns {string}
   */
  function normalizarTextoPDF(texto) {
    if (texto == null) return '';
    let s = String(texto);
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFC');
    }

    s = s
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\t/g, '    ')
      .replace(/[\u00A0\u2007\u2009\u202F]/g, ' ')
      .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
      .replace(/[→➔➜⇒]/g, '->')
      .replace(/[←⇐]/g, '<-')
      .replace(/[↔⇔]/g, '<->')
      .replace(/≥/g, '>=')
      .replace(/≤/g, '<=')
      .replace(/≠/g, '!=')
      .replace(/[✓✔☑]/g, '[X]')
      .replace(/[✗✘]/g, '[ ]')
      .replace(/[●▪▫▸▹‣◦⁃★☆]/g, '•')
      .replace(/[\u2212\u2010\u2011\u2012]/g, '-')
      .replace(/′/g, '\'')
      .replace(/″/g, '"')
      .replace(/№/g, 'N°');

    // Filtrar únicamente caracteres soportados por WinAnsiEncoding (elimina emojis/símbolos astrales)
    let resultado = '';
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code === 0x0A || (code >= 0x20 && code <= 0x7E) || (code >= 0xA0 && code <= 0xFF) || WINANSI_EXTRA_CODES.has(code)) {
        resultado += s[i];
      }
    }
    return resultado;
  }

  /**
   * Convierte ArrayBuffer a Base64 puro usando bloques de 8 KB (seguro contra desbordamiento de pila en Safari iOS).
   * @param {ArrayBuffer} arrayBuffer
   * @returns {string}
   */
  function arrayBufferABase64(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const tamanoBloque = 8192;
    const partes = [];

    for (let offset = 0; offset < bytes.length; offset += tamanoBloque) {
      const fin = Math.min(offset + tamanoBloque, bytes.length);
      let cadena = '';
      for (let i = offset; i < fin; i++) {
        cadena += String.fromCharCode(bytes[i]);
      }
      partes.push(cadena);
    }

    const binario = partes.join('');
    if (typeof globalScope.btoa === 'function') {
      return globalScope.btoa(binario);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }
    throw new Error('Entorno sin soporte para codificación Base64.');
  }

  /**
   * Formatea la fecha de emisión como DD/MM/AAAA sin depender de configuraciones regionales del SO.
   * @param {Date} fecha
   * @returns {string}
   */
  function formatearFechaEmision(fecha) {
    const dd = String(fecha.getDate()).padStart(2, '0');
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const aaaa = String(fecha.getFullYear());
    return dd + '/' + mm + '/' + aaaa;
  }

  /**
   * Convierte texto multilínea en arreglo de líneas envueltas respetando saltos de párrafo intencionales.
   * Las líneas vacías intencionales se representan como '' para mantener separación editorial.
   * @param {Object} doc
   * @param {string} texto
   * @param {number} anchoMaximo
   * @returns {string[]}
   */
  function envolverTextoConParrafos(doc, texto, anchoMaximo) {
    const normalizado = normalizarTextoPDF(texto).trim();
    if (!normalizado) return [];

    const parrafos = normalizado.split('\n');
    const lineasFinales = [];

    for (let i = 0; i < parrafos.length; i++) {
      const parrafo = parrafos[i].replace(/\s+$/g, '');
      if (!parrafo.trim()) {
        // Evitar múltiples líneas en blanco consecutivas
        if (lineasFinales.length > 0 && lineasFinales[lineasFinales.length - 1] !== '') {
          lineasFinales.push('');
        }
        continue;
      }
      const envueltas = doc.splitTextToSize(parrafo, anchoMaximo);
      for (let j = 0; j < envueltas.length; j++) {
        lineasFinales.push(envueltas[j]);
      }
    }

    // Quitar posible línea vacía final
    while (lineasFinales.length > 0 && lineasFinales[lineasFinales.length - 1] === '') {
      lineasFinales.pop();
    }

    return lineasFinales;
  }

  /**
   * Genera el informe individual de evaluación en formato PDF vectorial.
   * @param {Object} datos
   * @returns {Promise<{ blob: Blob, dataUri: string, base64: string, filename: string, pageCount: number, sizeBytes: number }>}
   */
  async function generarInformePDF(datos) {
    const JsPDF = obtenerConstructorJsPDF();
    const entrada = datos && typeof datos === 'object' ? datos : {};
    const id = entrada.datosIdentificacion && typeof entrada.datosIdentificacion === 'object'
      ? entrada.datosIdentificacion
      : {};
    const cualitativos = entrada.datosCualitativos && typeof entrada.datosCualitativos === 'object'
      ? entrada.datosCualitativos
      : {};
    const puntajesEntrada = Array.isArray(entrada.puntajesPorDimension)
      ? entrada.puntajesPorDimension
      : [];

    const nombreEvaluado = normalizarTextoPDF(id.nombreEvaluado || '').trim() || 'Sin especificar';
    const cargoEvaluado = normalizarTextoPDF(id.cargoEvaluado || '').trim() || 'Sin especificar';
    const unidadEvaluada = normalizarTextoPDF(id.unidadEvaluada || '').trim();
    const cargoUnidadTexto = unidadEvaluada ? (cargoEvaluado + ' - ' + unidadEvaluada) : cargoEvaluado;
    const equipoEvaluador = normalizarTextoPDF(id.equipoEvaluador || '').trim() || 'No especificado';
    const mesEvaluacion = normalizarTextoPDF(id.mesEvaluacion || '').trim();
    const anioEvaluacion = normalizarTextoPDF(id.anioEvaluacion != null ? String(id.anioEvaluacion) : '').trim();
    const periodoTexto = (mesEvaluacion || anioEvaluacion)
      ? ('Mes: ' + (mesEvaluacion || '-') + ' - Año: ' + (anioEvaluacion || '-'))
      : 'No especificado';

    const puntajes = DIMENSIONES_EVALUACION.map(function (_, idx) {
      const val = Number(puntajesEntrada[idx]);
      return Number.isFinite(val) ? val : 0;
    });

    const puntajeTotalNumerico = Number(entrada.puntajeTotalObtenido);
    const puntajeTotal = Number.isFinite(puntajeTotalNumerico)
      ? Math.round(puntajeTotalNumerico * 100) / 100
      : puntajes.reduce(function (acc, n) { return acc + n; }, 0);

    const nivelGestion = entrada.nivelGestionCalculado && typeof entrada.nivelGestionCalculado === 'object'
      ? entrada.nivelGestionCalculado
      : null;

    const textoRecomendacion = normalizarTextoPDF(entrada.textoRecomendacionInstitucional || '').trim();
    const textoFortalezas = normalizarTextoPDF(cualitativos.fortalezasDestacadas || '').trim() || 'Sin observaciones registradas.';
    const textoOportunidades = normalizarTextoPDF(cualitativos.oportunidadesMejora || '').trim() || 'Sin observaciones registradas.';
    const textoCompromisos = normalizarTextoPDF(cualitativos.acuerdosCompromisos || '').trim() || 'Sin observaciones registradas.';

    const nombreSanitizado = sanitizarNombreArchivo(id.nombreEvaluado || '');
    const filename = 'Evaluacion_2Trim_AGSCh_' + nombreSanitizado + '.pdf';
    const fechaEmision = formatearFechaEmision(new Date());

    // Inicializar documento Carta vectorial comprimido
    const doc = new JsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'letter',
      compress: true
    });

    doc.setProperties({
      title: 'Informe Individual de Evaluación Trimestral (2° Trimestre) - ' + nombreEvaluado,
      subject: 'Evaluación de Desempeño de Dirigentes AGSCh',
      author: 'Grupo Guías y Scouts Santa Isabel de Hungría - Distrito Pila del Ganso',
      creator: 'Sistema de Evaluación GGSSIH (PDF Vectorial)'
    });

    let cursorY = PAGINA.MARGEN_SUPERIOR;

    // Helpers de color seguros (evitan pasar arrays directos si una versión espera 3 argumentos)
    function setColorTexto(rgb) { doc.setTextColor(rgb[0], rgb[1], rgb[2]); }
    function setColorRelleno(rgb) { doc.setFillColor(rgb[0], rgb[1], rgb[2]); }
    function setColorTrazo(rgb) { doc.setDrawColor(rgb[0], rgb[1], rgb[2]); }

    /**
     * Dibuja un encabezado compacto de continuidad en páginas 2 en adelante.
     */
    function dibujarEncabezadoContinuacion() {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      setColorTexto(COLORES.AZUL_INSTITUCIONAL);
      doc.text('GRUPO GUÍAS Y SCOUTS SANTA ISABEL DE HUNGRÍA · INFORME 2° TRIMESTRE', PAGINA.MARGEN_X, 12.8);

      doc.setFont('helvetica', 'normal');
      setColorTexto(COLORES.TEXTO_TERCIARIO);
      const etiquetaNombre = nombreEvaluado.length > 42 ? (nombreEvaluado.slice(0, 39) + '...') : nombreEvaluado;
      doc.text(etiquetaNombre, PAGINA.ANCHO - PAGINA.MARGEN_X, 12.8, { align: 'right' });

      setColorTrazo(COLORES.GRIS_BORDE);
      doc.setLineWidth(0.25);
      doc.line(PAGINA.MARGEN_X, 15.2, PAGINA.ANCHO - PAGINA.MARGEN_X, 15.2);
    }

    /**
     * Agrega una nueva página manteniendo márgenes simétricos y encabezado de continuidad.
     */
    function nuevaPagina() {
      doc.addPage('letter', 'portrait');
      dibujarEncabezadoContinuacion();
      cursorY = PAGINA.INICIO_CONTINUACION_Y;
    }

    /**
     * Garantiza que el bloque solicitado quepa en la página actual; si no, salta primero.
     * @param {number} alturaRequeridaMm
     */
    function asegurarEspacio(alturaRequeridaMm) {
      if (cursorY + alturaRequeridaMm > PAGINA.LIMITE_CONTENIDO_Y) {
        nuevaPagina();
      }
    }

    /**
     * Dibuja el encabezado institucional de la página 1 con logo real embebido.
     */
    function dibujarEncabezadoPrincipal() {
      const logoSize = 20.5;
      const logoX = PAGINA.MARGEN_X;
      const logoY = cursorY;

      // Logo institucional optimizado (sin dependencia externa)
      if (LOGO_INSTITUCIONAL_DATA_URI && LOGO_INSTITUCIONAL_DATA_URI.indexOf('data:image/png;base64,') === 0) {
        doc.addImage(LOGO_INSTITUCIONAL_DATA_URI, 'PNG', logoX, logoY, logoSize, logoSize, 'logo_santa_isabel', 'FAST');
      }

      const textoX = logoX + logoSize + 4.5;
      const anchoTextoEncabezado = PAGINA.ANCHO_UTIL - logoSize - 4.5;

      // Subtítulo institucional superior
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      setColorTexto(COLORES.AZUL_MEDIO);
      const lineasEntidad = doc.splitTextToSize(
        'GRUPO GUÍAS Y SCOUTS SANTA ISABEL DE HUNGRÍA - DISTRITO PILA DEL GANSO',
        anchoTextoEncabezado
      );
      let yTexto = logoY + 4.6;
      for (let i = 0; i < lineasEntidad.length; i++) {
        doc.text(lineasEntidad[i], textoX, yTexto);
        yTexto += 3.8;
      }

      // Título principal del informe
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.0);
      setColorTexto(COLORES.AZUL_INSTITUCIONAL);
      const lineasTitulo = doc.splitTextToSize(
        'INFORME INDIVIDUAL DE EVALUACIÓN TRIMESTRAL (2° TRIMESTRE)',
        anchoTextoEncabezado
      );
      yTexto += 1.4;
      for (let j = 0; j < lineasTitulo.length; j++) {
        doc.text(lineasTitulo[j], textoX, yTexto);
        yTexto += 5.0;
      }

      // Línea descriptiva discreta
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.0);
      setColorTexto(COLORES.TEXTO_TERCIARIO);
      doc.text('Evaluación de Desempeño y Acompañamiento Asertivo · AGSCh', textoX, Math.max(yTexto + 0.2, logoY + logoSize - 1.2));

      // Línea divisoria institucional elegante (barra azul + detalle dorado scout)
      const dividerY = Math.max(logoY + logoSize + 2.5, yTexto + 2.8);
      setColorTrazo(COLORES.AZUL_INSTITUCIONAL);
      doc.setLineWidth(0.75);
      doc.line(PAGINA.MARGEN_X, dividerY, PAGINA.ANCHO - PAGINA.MARGEN_X, dividerY);

      setColorRelleno(COLORES.AMARILLO_SCOUT);
      doc.rect(PAGINA.MARGEN_X, dividerY - 0.35, 34.0, 1.15, 'F');

      cursorY = dividerY + 5.5;
    }

    /**
     * Dibuja un encabezado de sección blindado contra encabezados huérfanos.
     * @param {string} titulo
     * @param {number} alturaMinimaContenidoMm
     */
    function dibujarTituloSeccion(titulo, alturaMinimaContenidoMm) {
      const alturaTitulo = 7.5;
      const minimoTotal = alturaTitulo + (alturaMinimaContenidoMm || 16);
      asegurarEspacio(minimoTotal);

      // Barra de acento institucional a la izquierda
      setColorRelleno(COLORES.AZUL_INSTITUCIONAL);
      doc.rect(PAGINA.MARGEN_X, cursorY, 2.0, 4.8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      setColorTexto(COLORES.AZUL_INSTITUCIONAL);
      doc.text(titulo, PAGINA.MARGEN_X + 3.8, cursorY + 3.7);

      // Línea sutil bajo el título
      setColorTrazo(COLORES.GRIS_BORDE);
      doc.setLineWidth(0.3);
      doc.line(PAGINA.MARGEN_X, cursorY + 6.0, PAGINA.ANCHO - PAGINA.MARGEN_X, cursorY + 6.0);

      cursorY += 8.2;
    }

    /**
     * Sección 1: Identificación de la Guiadora, Dirigente o Miembro Evaluado.
     */
    function dibujarSeccionIdentificacion() {
      const filas = [
        { etiqueta: '• Nombre Completo:', valor: nombreEvaluado },
        { etiqueta: '• Cargo / Unidad o Función:', valor: cargoUnidadTexto },
        { etiqueta: '• Equipo Evaluador:', valor: equipoEvaluador },
        { etiqueta: '• Período de Evaluación:', valor: periodoTexto }
      ];

      const anchoEtiqueta = 54.0;
      const anchoValor = PAGINA.ANCHO_UTIL - anchoEtiqueta - 6.0;
      const interlineado = 4.3;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);

      // Precalcular alturas exactas de cada fila
      let alturaTabla = 0;
      const filasPreparadas = filas.map(function (f) {
        const lineasValor = doc.splitTextToSize(f.valor, anchoValor);
        const altoFila = Math.max(6.8, lineasValor.length * interlineado + 2.6);
        alturaTabla += altoFila;
        return { etiqueta: f.etiqueta, lineasValor: lineasValor, altoFila: altoFila };
      });

      dibujarTituloSeccion('1. IDENTIFICACIÓN DE LA GUIADORA, DIRIGENTE O MIEMBRO EVALUADO', alturaTabla + 2);

      const inicioY = cursorY;

      // Fondo sutil de columna de etiquetas
      setColorRelleno(COLORES.GRIS_FONDO);
      doc.rect(PAGINA.MARGEN_X, inicioY, anchoEtiqueta, alturaTabla, 'F');

      // Dibujar contenido y divisores horizontales
      let yActual = inicioY;
      for (let i = 0; i < filasPreparadas.length; i++) {
        const fila = filasPreparadas[i];
        if (i > 0) {
          setColorTrazo(COLORES.GRIS_BORDE);
          doc.setLineWidth(0.22);
          doc.line(PAGINA.MARGEN_X, yActual, PAGINA.ANCHO - PAGINA.MARGEN_X, yActual);
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        setColorTexto(COLORES.AZUL_INSTITUCIONAL);
        doc.text(fila.etiqueta, PAGINA.MARGEN_X + 2.8, yActual + 4.6);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        setColorTexto(COLORES.TEXTO_PRIMARIO);
        for (let k = 0; k < fila.lineasValor.length; k++) {
          doc.text(fila.lineasValor[k], PAGINA.MARGEN_X + anchoEtiqueta + 3.2, yActual + 4.6 + (k * interlineado));
        }

        yActual += fila.altoFila;
      }

      // Divisor vertical entre etiqueta y valor + marco exterior limpio
      setColorTrazo(COLORES.GRIS_BORDE);
      doc.setLineWidth(0.25);
      doc.line(PAGINA.MARGEN_X + anchoEtiqueta, inicioY, PAGINA.MARGEN_X + anchoEtiqueta, inicioY + alturaTabla);
      doc.rect(PAGINA.MARGEN_X, inicioY, PAGINA.ANCHO_UTIL, alturaTabla, 'S');

      cursorY = inicioY + alturaTabla + 5.5;
    }

    /**
     * Sección 2: Resumen de Puntajes por Dimensión de Competencias (AGSCh) + Totales.
     */
    function dibujarSeccionPuntajes() {
      const altoEncabezadoTabla = 6.8;
      const altoFila = 6.7;
      const altoCajaTotales = 13.0;
      const alturaBloqueTotal = altoEncabezadoTabla + (DIMENSIONES_EVALUACION.length * altoFila) + 2.5 + altoCajaTotales;

      dibujarTituloSeccion('2. RESUMEN DE PUNTAJES POR DIMENSIÓN DE COMPETENCIAS (AGSCh)', alturaBloqueTotal);

      const xInicio = PAGINA.MARGEN_X;
      const xDerecha = PAGINA.ANCHO - PAGINA.MARGEN_X;
      const anchoBarra = 34.0;
      const xBarra = xDerecha - 28.0 - anchoBarra - 4.0;

      // Encabezado de tabla
      setColorRelleno(COLORES.AZUL_INSTITUCIONAL);
      doc.rect(xInicio, cursorY, PAGINA.ANCHO_UTIL, altoEncabezadoTabla, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      setColorTexto(COLORES.BLANCO);
      doc.text('DIMENSIÓN EVALUADA', xInicio + 3.0, cursorY + 4.6);
      doc.text('LOGRO', xBarra + (anchoBarra / 2), cursorY + 4.6, { align: 'center' });
      doc.text('PUNTAJE', xDerecha - 3.0, cursorY + 4.6, { align: 'right' });

      const inicioFilasY = cursorY + altoEncabezadoTabla;
      let yFila = inicioFilasY;

      for (let i = 0; i < DIMENSIONES_EVALUACION.length; i++) {
        const dim = DIMENSIONES_EVALUACION[i];
        const valor = puntajes[i];
        const proporcion = dim.maximo > 0 ? Math.max(0, Math.min(1, valor / dim.maximo)) : 0;
        const porcentaje = proporcion * 100;

        // Fondo alternado sutil
        if (i % 2 === 1) {
          setColorRelleno(COLORES.GRIS_FONDO);
          doc.rect(xInicio, yFila, PAGINA.ANCHO_UTIL, altoFila, 'F');
        }

        // Borde inferior de fila
        setColorTrazo(COLORES.GRIS_BORDE);
        doc.setLineWidth(0.2);
        doc.line(xInicio, yFila + altoFila, xDerecha, yFila + altoFila);

        // Nombre de dimensión
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.0);
        setColorTexto(COLORES.TEXTO_PRIMARIO);
        doc.text('• ' + dim.etiqueta, xInicio + 3.0, yFila + 4.5);

        // Barra vectorial de logro proporcional
        const yBarra = yFila + 2.3;
        setColorRelleno(COLORES.GRIS_BARRA_FONDO);
        doc.roundedRect(xBarra, yBarra, anchoBarra, 2.2, 0.8, 0.8, 'F');

        if (proporcion > 0) {
          const colorBarra = porcentaje >= 80
            ? COLORES.VERDE_ESPERANZA
            : (porcentaje < 50 ? COLORES.TERRACOTA_CALIDO : COLORES.AZUL_MEDIO);
          setColorRelleno(colorBarra);
          const anchoRelleno = Math.max(1.8, anchoBarra * proporcion);
          doc.roundedRect(xBarra, yBarra, anchoRelleno, 2.2, 0.8, 0.8, 'F');
        }

        // Puntaje numérico alineado a la derecha
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.0);
        setColorTexto(COLORES.AZUL_INSTITUCIONAL);
        doc.text(valor + ' / ' + dim.maximo + ' pts', xDerecha - 3.0, yFila + 4.5, { align: 'right' });

        yFila += altoFila;
      }

      // Marco exterior de la tabla de puntajes
      setColorTrazo(COLORES.GRIS_BORDE);
      doc.setLineWidth(0.25);
      doc.rect(xInicio, cursorY, PAGINA.ANCHO_UTIL, altoEncabezadoTabla + (DIMENSIONES_EVALUACION.length * altoFila), 'S');

      cursorY = yFila + 2.5;

      // Caja destacada de Puntaje Total y Porcentaje Final de Logro
      setColorRelleno(COLORES.AZUL_CLARO_FONDO);
      setColorTrazo(COLORES.AZUL_BORDE);
      doc.setLineWidth(0.35);
      doc.rect(xInicio, cursorY, PAGINA.ANCHO_UTIL, altoCajaTotales, 'FD');

      // Barra lateral azul institucional
      setColorRelleno(COLORES.AZUL_INSTITUCIONAL);
      doc.rect(xInicio, cursorY, 2.0, altoCajaTotales, 'F');

      // Mitad izquierda: Puntaje Total
      const centroVertical = cursorY + 7.9;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      setColorTexto(COLORES.AZUL_INSTITUCIONAL);
      doc.text('PUNTAJE TOTAL ALCANZADO:', xInicio + 6.0, centroVertical);

      doc.setFontSize(11.5);
      doc.text(puntajeTotal + ' / 100 pts', xInicio + 60.0, centroVertical);

      // Separador central sutil
      const mitadX = xInicio + (PAGINA.ANCHO_UTIL * 0.54);
      setColorTrazo(COLORES.AZUL_BORDE);
      doc.setLineWidth(0.3);
      doc.line(mitadX, cursorY + 2.5, mitadX, cursorY + altoCajaTotales - 2.5);

      // Mitad derecha: Porcentaje Final de Logro
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      setColorTexto(COLORES.AZUL_INSTITUCIONAL);
      doc.text('PORCENTAJE FINAL DE LOGRO:', mitadX + 5.0, centroVertical);

      const colorLogro = puntajeTotal >= 81
        ? COLORES.VERDE_ESPERANZA
        : (puntajeTotal >= 61 ? COLORES.AZUL_INSTITUCIONAL : (puntajeTotal >= 41 ? COLORES.AMARILLO_ACENTO : COLORES.TERRACOTA_CALIDO));
      setColorTexto(colorLogro);
      doc.setFontSize(12.0);
      doc.text(puntajeTotal + '%', xDerecha - 5.0, centroVertical, { align: 'right' });

      cursorY += altoCajaTotales + 5.5;
    }

    /**
     * Sección 3: Nivel de Gestión y Visión de Crecimiento Asertivo.
     */
    function dibujarSeccionNivelGestion() {
      const altoFilaNivel = 6.8;
      const descripcionNivel = nivelGestion && nivelGestion.descripcionNivel
        ? normalizarTextoPDF(nivelGestion.descripcionNivel).trim()
        : '';

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.4);
      const lineasDesc = descripcionNivel
        ? doc.splitTextToSize('Síntesis del nivel alcanzado: ' + descripcionNivel, PAGINA.ANCHO_UTIL - 6.0)
        : [];
      const altoDesc = lineasDesc.length > 0 ? (lineasDesc.length * 3.9 + 3.2) : 0;
      const alturaBloque = (RANGOS_NIVEL_GESTION.length * altoFilaNivel) + altoDesc + 2.0;

      dibujarTituloSeccion('3. NIVEL DE GESTIÓN Y VISIÓN DE CRECIMIENTO ASERTIVO', alturaBloque);

      for (let i = 0; i < RANGOS_NIVEL_GESTION.length; i++) {
        const item = RANGOS_NIVEL_GESTION[i];
        const activo = item.coincide(puntajeTotal);

        if (activo) {
          setColorRelleno(item.colorFondo);
          setColorTrazo(item.colorBorde);
          doc.setLineWidth(0.35);
          doc.rect(PAGINA.MARGEN_X, cursorY, PAGINA.ANCHO_UTIL, altoFilaNivel, 'FD');

          // Acento lateral en el rango activo
          setColorRelleno(item.colorAcento);
          doc.rect(PAGINA.MARGEN_X, cursorY, 1.8, altoFilaNivel, 'F');
        } else {
          setColorTrazo(COLORES.GRIS_BORDE);
          doc.setLineWidth(0.18);
          doc.line(PAGINA.MARGEN_X + 2.0, cursorY + altoFilaNivel, PAGINA.ANCHO - PAGINA.MARGEN_X - 2.0, cursorY + altoFilaNivel);
        }

        const textoY = cursorY + 4.6;
        doc.setFont('helvetica', activo ? 'bold' : 'normal');
        doc.setFontSize(8.9);
        setColorTexto(activo ? item.colorAcento : COLORES.TEXTO_TERCIARIO);
        doc.text(activo ? '[ X ]' : '[   ]', PAGINA.MARGEN_X + 4.2, textoY);

        doc.setFont('helvetica', activo ? 'bold' : 'normal');
        setColorTexto(activo ? COLORES.TEXTO_PRIMARIO : COLORES.TEXTO_SECUNDARIO);
        doc.text(item.rango + ':', PAGINA.MARGEN_X + 14.5, textoY);

        doc.setFont('helvetica', activo ? 'bold' : 'normal');
        setColorTexto(activo ? COLORES.TEXTO_PRIMARIO : COLORES.TEXTO_TERCIARIO);
        doc.text(item.descripcion, PAGINA.MARGEN_X + 36.0, textoY);

        cursorY += altoFilaNivel + (activo ? 0.6 : 0.2);
      }

      if (lineasDesc.length > 0) {
        cursorY += 1.6;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.4);
        setColorTexto(COLORES.TEXTO_SECUNDARIO);
        for (let k = 0; k < lineasDesc.length; k++) {
          doc.text(lineasDesc[k], PAGINA.MARGEN_X + 3.0, cursorY + 3.2);
          cursorY += 3.9;
        }
      }

      cursorY += 4.5;
    }

    /**
     * Dibuja un bloque de texto largo línea por línea con caja de lectura y paginación sin cortes.
     * @param {Object} opciones
     */
    function dibujarBloqueTextoPaginado(opciones) {
      const lineas = opciones.lineas;
      const estiloFuente = opciones.estiloFuente || 'normal';
      const tamanoFuente = opciones.tamanoFuente || 9.2;
      const interlineado = opciones.interlineado || 4.5;
      const padX = 4.2;
      const padTop = 3.2;
      const padBottom = 3.0;
      const colorFondo = opciones.colorFondo || COLORES.GRIS_FONDO;
      const colorBorde = opciones.colorBorde || COLORES.GRIS_BORDE;
      const colorAcento = opciones.colorAcento || COLORES.AZUL_BORDE;
      const colorTexto = opciones.colorTexto || COLORES.TEXTO_PRIMARIO;
      const tituloContinuacion = opciones.tituloContinuacion || '';

      let indice = 0;
      let segmentoNumero = 0;

      while (indice < lineas.length) {
        if (segmentoNumero > 0) {
          nuevaPagina();
          if (tituloContinuacion) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(8.2);
            setColorTexto(COLORES.TEXTO_TERCIARIO);
            doc.text(tituloContinuacion, PAGINA.MARGEN_X, cursorY + 3.2);
            cursorY += 5.2;
          }
        }

        const espacioDisponible = PAGINA.LIMITE_CONTENIDO_Y - cursorY - padTop - padBottom;
        let lineasQueCaben = Math.floor(espacioDisponible / interlineado);

        if (lineasQueCaben < 1) {
          nuevaPagina();
          if (segmentoNumero > 0 && tituloContinuacion) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(8.2);
            setColorTexto(COLORES.TEXTO_TERCIARIO);
            doc.text(tituloContinuacion, PAGINA.MARGEN_X, cursorY + 3.2);
            cursorY += 5.2;
          }
          lineasQueCaben = Math.max(1, Math.floor((PAGINA.LIMITE_CONTENIDO_Y - cursorY - padTop - padBottom) / interlineado));
        }

        // Saltar línea en blanco si cae justo al inicio de una nueva página
        if (segmentoNumero > 0 && lineas[indice] === '' && indice + 1 < lineas.length) {
          indice++;
        }

        const finIndice = Math.min(lineas.length, indice + lineasQueCaben);
        const cantidadSegmento = finIndice - indice;
        const altoSegmento = padTop + (cantidadSegmento * interlineado) + padBottom - 0.8;

        // Fondo + marco limpio del segmento
        setColorRelleno(colorFondo);
        setColorTrazo(colorBorde);
        doc.setLineWidth(0.25);
        doc.rect(PAGINA.MARGEN_X, cursorY, PAGINA.ANCHO_UTIL, altoSegmento, 'FD');

        // Acento vertical izquierdo
        setColorRelleno(colorAcento);
        doc.rect(PAGINA.MARGEN_X, cursorY, 1.4, altoSegmento, 'F');

        // Renderizar línea por línea con baseline exacto
        doc.setFont('helvetica', estiloFuente);
        doc.setFontSize(tamanoFuente);
        setColorTexto(colorTexto);

        let yLinea = cursorY + padTop + (tamanoFuente * 0.32);
        for (let i = indice; i < finIndice; i++) {
          if (lineas[i] !== '') {
            doc.text(lineas[i], PAGINA.MARGEN_X + padX + 1.0, yLinea);
          }
          yLinea += interlineado;
        }

        cursorY += altoSegmento;
        indice = finIndice;
        segmentoNumero++;
      }
    }

    /**
     * Sección 4: Sugerencias de Apoyo para la Unidad/Grupo (solo si textoRecomendacion no está vacío).
     */
    function dibujarSeccionSugerencias() {
      if (!textoRecomendacion) return;

      const tamanoFuente = 9.0;
      const interlineado = 4.4;
      const anchoTexto = PAGINA.ANCHO_UTIL - 9.4;

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(tamanoFuente);
      const lineas = envolverTextoConParrafos(doc, textoRecomendacion, anchoTexto);
      if (lineas.length === 0) return;

      const lineasMinimas = Math.min(3, lineas.length);
      const alturaMinima = (lineasMinimas * interlineado) + 6.5;

      dibujarTituloSeccion('4. SUGERENCIAS DE APOYO PARA LA UNIDAD/GRUPO', alturaMinima);

      dibujarBloqueTextoPaginado({
        lineas: lineas,
        estiloFuente: 'italic',
        tamanoFuente: tamanoFuente,
        interlineado: interlineado,
        colorFondo: COLORES.AMARILLO_FONDO,
        colorBorde: COLORES.AMARILLO_BORDE,
        colorAcento: COLORES.AMARILLO_SCOUT,
        colorTexto: COLORES.TEXTO_SECUNDARIO,
        tituloContinuacion: 'Sugerencias de Apoyo (continuación):'
      });

      cursorY += 5.5;
    }

    /**
     * Sección 5: Retroalimentación Cualitativa (paginación línea por línea y cero encabezados huérfanos).
     */
    function dibujarSeccionCualitativa() {
      const tamanoFuente = 9.2;
      const interlineado = 4.5;
      const anchoTexto = PAGINA.ANCHO_UTIL - 9.4;

      const subsecciones = [
        {
          titulo: '• Fortalezas Destacadas en el Servicio:',
          continuacion: '• Fortalezas Destacadas en el Servicio (continuación):',
          texto: textoFortalezas
        },
        {
          titulo: '• Áreas de Oportunidad y Crecimiento Personal/Técnico:',
          continuacion: '• Áreas de Oportunidad y Crecimiento Personal/Técnico (continuación):',
          texto: textoOportunidades
        },
        {
          titulo: '• Acuerdos y Compromisos para el Tercer Trimestre:',
          continuacion: '• Acuerdos y Compromisos para el Tercer Trimestre (continuación):',
          texto: textoCompromisos
        }
      ];

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tamanoFuente);

      const preparadas = subsecciones.map(function (sub) {
        const lineas = envolverTextoConParrafos(doc, sub.texto, anchoTexto);
        return {
          titulo: sub.titulo,
          continuacion: sub.continuacion,
          lineas: lineas.length > 0 ? lineas : ['Sin observaciones registradas.']
        };
      });

      // Garantizar que el título de Sección 5 nunca quede huérfano: exige título + subtítulo 1 + al menos 3 líneas
      const lineasMinPrimera = Math.min(3, preparadas[0].lineas.length);
      const alturaMinimaSeccion5 = 5.6 + (lineasMinPrimera * interlineado) + 6.5;
      dibujarTituloSeccion('5. RETROALIMENTACIÓN CUALITATIVA', alturaMinimaSeccion5);

      for (let s = 0; s < preparadas.length; s++) {
        const sub = preparadas[s];
        const lineasMinSub = Math.min(3, sub.lineas.length);
        const alturaMinimaSub = 5.6 + (lineasMinSub * interlineado) + 6.5;

        // Verificar espacio antes del subtítulo (cero subtítulos huérfanos)
        if (s > 0) {
          asegurarEspacio(alturaMinimaSub);
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.0);
        setColorTexto(COLORES.AZUL_INSTITUCIONAL);
        doc.text(sub.titulo, PAGINA.MARGEN_X, cursorY + 3.4);
        cursorY += 5.4;

        dibujarBloqueTextoPaginado({
          lineas: sub.lineas,
          estiloFuente: 'normal',
          tamanoFuente: tamanoFuente,
          interlineado: interlineado,
          colorFondo: COLORES.GRIS_FONDO,
          colorBorde: COLORES.GRIS_BORDE,
          colorAcento: COLORES.AZUL_MEDIO,
          colorTexto: COLORES.TEXTO_PRIMARIO,
          tituloContinuacion: sub.continuacion
        });

        cursorY += 4.8;
      }
    }

    /**
     * Bloque atómico de firmas: nunca se divide entre dos páginas.
     */
    function dibujarBloqueFirmas() {
      const alturaBloqueFirmas = 31.0;
      asegurarEspacio(alturaBloqueFirmas);

      // Separación superior elegante (solo cuando sigue a contenido en la misma página)
      const iniciaEnPaginaNueva = cursorY <= PAGINA.INICIO_CONTINUACION_Y + 1.0;
      cursorY += iniciaEnPaginaNueva ? 2.0 : 4.0;
      if (!iniciaEnPaginaNueva) {
        setColorTrazo(COLORES.GRIS_BORDE);
        doc.setLineWidth(0.25);
        doc.line(PAGINA.MARGEN_X, cursorY, PAGINA.ANCHO - PAGINA.MARGEN_X, cursorY);
      }

      const yLineaFirma = cursorY + 18.0;
      const anchoColumna = 55.0;
      const espacioEntre = (PAGINA.ANCHO_UTIL - (anchoColumna * 3)) / 2;

      const etiquetasFirmas = [
        'Firma Evaluada/o',
        'Firma Evaluador/a',
        'V°B° Responsable de Grupo'
      ];

      setColorTrazo(COLORES.TEXTO_SECUNDARIO);
      doc.setLineWidth(0.35);

      for (let i = 0; i < etiquetasFirmas.length; i++) {
        const colX = PAGINA.MARGEN_X + i * (anchoColumna + espacioEntre);
        const centroX = colX + (anchoColumna / 2);

        doc.line(colX + 2.0, yLineaFirma, colX + anchoColumna - 2.0, yLineaFirma);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        setColorTexto(COLORES.AZUL_INSTITUCIONAL);
        doc.text(etiquetasFirmas[i], centroX, yLineaFirma + 4.4, { align: 'center' });
      }

      cursorY = yLineaFirma + 8.5;
    }

    /**
     * Dibuja el pie de página en TODAS las páginas con numeración exacta "Página X de Y" y fecha de emisión.
     */
    function dibujarPiesDePagina() {
      const totalPaginas = doc.getNumberOfPages();
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p);

        setColorTrazo(COLORES.GRIS_BORDE);
        doc.setLineWidth(0.25);
        doc.line(PAGINA.MARGEN_X, PAGINA.LINEA_PIE_Y, PAGINA.ANCHO - PAGINA.MARGEN_X, PAGINA.LINEA_PIE_Y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        setColorTexto(COLORES.TEXTO_TERCIARIO);
        doc.text(
          'Emitido el ' + fechaEmision + ' · Grupo Guías y Scouts Santa Isabel de Hungría (AGSCh)',
          PAGINA.MARGEN_X,
          PAGINA.TEXTO_PIE_Y
        );
        doc.text(
          'Página ' + p + ' de ' + totalPaginas,
          PAGINA.ANCHO - PAGINA.MARGEN_X,
          PAGINA.TEXTO_PIE_Y,
          { align: 'right' }
        );
      }
    }

    // Secuencia de composición editorial
    dibujarEncabezadoPrincipal();
    dibujarSeccionIdentificacion();
    dibujarSeccionPuntajes();
    dibujarSeccionNivelGestion();
    dibujarSeccionSugerencias();
    dibujarSeccionCualitativa();
    dibujarBloqueFirmas();
    dibujarPiesDePagina();

    const pageCount = doc.getNumberOfPages();
    const arrayBuffer = doc.output('arraybuffer');
    const base64 = arrayBufferABase64(arrayBuffer);
    const dataUri = 'data:application/pdf;base64,' + base64;
    const blob = new Blob([arrayBuffer], { type: 'application/pdf' });

    return {
      blob: blob,
      dataUri: dataUri,
      base64: base64,
      filename: filename,
      pageCount: pageCount,
      sizeBytes: blob.size
    };
  }

  globalScope.GeneradorPDFVectorial = Object.freeze({
    sanitizarNombreArchivo: sanitizarNombreArchivo,
    generarInformePDF: generarInformePDF
  });
})(typeof window !== 'undefined' ? window : globalThis);
