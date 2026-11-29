/**
 * FormularioIdentificacion.js
 * Capa VIEWMODEL — Componente Vue
 * Maneja los datos de identificación del evaluado con privacidad de correo en servidor
 * y soporte táctil blindado para iOS, iPadOS y tablets Android.
 */

'use strict';

const ComponenteFormularioIdentificacion = {
  name: 'FormularioIdentificacion',
  props: {
    datosIdentificacion: {
      type: Object,
      required: true
    }
  },
  template: `
    <section class="tarjeta-seccion-formulario-evaluacion" aria-labelledby="titulo-seccion-identificacion">
      <header class="encabezado-seccion-formulario">
        <h3 id="titulo-seccion-identificacion" class="titulo-numero-seccion-formulario">Identificación</h3>
      </header>

      <div class="grilla-campos-identificacion">

        <!-- Nombre Evaluado -->
        <div class="campo-formulario-identificacion">
          <label for="input-nombre-evaluado" class="etiqueta-campo-formulario-evaluacion">Nombre de la guiadora, dirigente o adulto evaluado</label>
          <div class="contenedor-input-con-acciones">
            <input
              type="text"
              id="input-nombre-evaluado"
              class="input-texto-formulario-evaluacion input-con-icono-derecho"
              placeholder="Ej. Juan Pérez"
              v-model="datosIdentificacion.nombreEvaluado"
              autocomplete="off"
              autocapitalize="words"
              enterkeyhint="search"
              @focus="manejarFoco"
              @blur="ocultarSugerencias"
              @input="handleInputNombre"
            >
            <button
              v-show="datosIdentificacion.nombreEvaluado"
              type="button"
              class="boton-icono-campo boton-icono-limpiar"
              @pointerdown.prevent="ejecutarUnaVez('limpiar-nombre', limpiarNombre)"
              @click.prevent="ejecutarUnaVez('limpiar-nombre', limpiarNombre)"
              title="Borrar nombre y buscar otro"
              aria-label="Borrar nombre y buscar otro"
            >
              <i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>
            </button>
            <button
              v-show="!datosIdentificacion.nombreEvaluado"
              type="button"
              class="boton-icono-campo boton-icono-chevron"
              @pointerdown.prevent="ejecutarUnaVez('toggle-nombre', toggleSugerencias)"
              @click.prevent="ejecutarUnaVez('toggle-nombre', toggleSugerencias)"
              :aria-expanded="mostrarSugerencias ? 'true' : 'false'"
              aria-label="Mostrar lista de integrantes"
            >
              <i class="fa-solid" :class="mostrarSugerencias ? 'fa-chevron-up' : 'fa-chevron-down'" aria-hidden="true"></i>
            </button>

            <!-- Dropdown táctil blindado -->
            <ul
              v-show="mostrarSugerencias && nombresFiltrados.length > 0"
              class="lista-sugerencias-dropdown"
              role="listbox"
              @pointerdown="marcarInteraccionLista('nombre')"
            >
              <li
                v-for="item in nombresFiltrados"
                :key="item.nombre"
                role="option"
                class="item-sugerencia-dropdown"
                @pointerdown.prevent="manejarPointerDownItem($event, 'nombre', item)"
                @pointerup="manejarPointerUpItem($event, 'nombre', item)"
                @click.prevent="ejecutarUnaVez('sel-nombre:' + item.nombre, () => seleccionarNombre(item))"
              >
                {{ item.nombre }}
              </li>
            </ul>
          </div>
          <p v-if="avisoDirectorio" class="aviso-directorio-suave" role="status">
            <i class="fa-solid fa-circle-info" aria-hidden="true"></i> {{ avisoDirectorio }}
          </p>
        </div>

        <!-- Estado de Correo Protegido en Servidor (Sin exponer correos reales) -->
        <div class="campo-formulario-identificacion">
          <span class="etiqueta-campo-formulario-evaluacion">Correo electrónico (protegido en servidor)</span>
          <div
            :class="[
              'badge-privacidad-correo',
              datosIdentificacion.tieneCorreoRegistrado ? 'badge-privacidad-verificado' : 'badge-privacidad-base'
            ]"
            role="status"
            aria-live="polite"
          >
            <i
              :class="[
                'fa-solid badge-privacidad-icono',
                datosIdentificacion.tieneCorreoRegistrado ? 'fa-shield-halved' : 'fa-circle-info'
              ]"
              aria-hidden="true"
            ></i>
            <span class="badge-privacidad-texto">
              <template v-if="datosIdentificacion.tieneCorreoRegistrado">
                Protegido en servidor ({{ datosIdentificacion.correoEnmascarado }})
              </template>
              <template v-else>
                Sin correo en planilla: el PDF se enviará al correo base institucional y a Drive
              </template>
            </span>
          </div>
        </div>

        <!-- Cargo -->
        <div class="campo-formulario-identificacion">
          <label for="select-cargo-evaluado" class="etiqueta-campo-formulario-evaluacion">Cargo / función principal</label>
          <select
            id="select-cargo-evaluado"
            class="select-cargo-formulario-evaluacion"
            v-model="datosIdentificacion.cargoEvaluado"
          >
            <option
              v-for="opcionCargo in catalogoCargosDisponibles"
              :key="opcionCargo.valorCargo"
              :value="opcionCargo.valorCargo"
            >
              {{ opcionCargo.etiquetaCargo }}
            </option>
          </select>
        </div>

        <!-- Unidad -->
        <div class="campo-formulario-identificacion">
          <label for="select-unidad-evaluada" class="etiqueta-campo-formulario-evaluacion">Unidad</label>
          <select
            id="select-unidad-evaluada"
            class="select-cargo-formulario-evaluacion"
            v-model="datosIdentificacion.unidadEvaluada"
          >
            <option value="">Seleccione una unidad...</option>
            <option value="Golondrinas">Golondrinas</option>
            <option value="Manada">Manada</option>
            <option value="Tropa">Tropa</option>
            <option value="Compañía">Compañía</option>
            <option value="Avanzada">Avanzada</option>
            <option value="Clan">Clan</option>
            <option value="Comité de Grupo">Comité de Grupo</option>
            <option value="Representante de la Institución patrocinante">Representante de la Institución patrocinante</option>
          </select>
        </div>

        <!-- Equipo Evaluador -->
        <div class="campo-formulario-identificacion campo-formulario-identificacion-doble">
          <label for="input-equipo-evaluador" class="etiqueta-campo-formulario-evaluacion">Integrantes del equipo evaluador</label>
          <div class="contenedor-input-con-acciones">
            <!-- Contenedor de tags + input -->
            <div class="contenedor-tags-equipo" @click="enfocarInputEquipo">
              <span
                v-for="(tag, idx) in tagsEquipo"
                :key="tag + '_' + idx"
                class="etiqueta-tag-equipo"
              >
                {{ tag }}
                <button
                  type="button"
                  class="chip-quitar-tag"
                  @pointerdown.prevent="ejecutarUnaVez('quitar-tag:' + idx, () => removerTagEquipo(idx))"
                  @click.prevent.stop="ejecutarUnaVez('quitar-tag:' + idx, () => removerTagEquipo(idx))"
                  title="Quitar integrante"
                  :aria-label="'Quitar a ' + tag"
                >
                  <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
              </span>

              <input
                type="text"
                id="input-equipo-evaluador"
                class="input-busqueda-equipo"
                v-model="busquedaEquipo"
                :placeholder="tagsEquipo.length === 0 ? 'Buscar y seleccionar integrantes...' : 'Agregar otro...'"
                autocomplete="off"
                autocapitalize="words"
                @focus="manejarFocoEquipo"
                @blur="ocultarSugerenciasEquipo"
                @input="mostrarSugerenciasEquipo = true"
                @keydown.backspace="borrarUltimoTag"
              >
            </div>

            <button
              v-show="tagsEquipo.length > 0"
              type="button"
              class="boton-icono-campo boton-icono-limpiar"
              @pointerdown.prevent="ejecutarUnaVez('limpiar-equipo', limpiarEquipo)"
              @click.prevent="ejecutarUnaVez('limpiar-equipo', limpiarEquipo)"
              title="Borrar todos"
              aria-label="Borrar todos los integrantes del equipo evaluador"
            >
              <i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>
            </button>
            <button
              v-show="tagsEquipo.length === 0 && !busquedaEquipo"
              type="button"
              class="boton-icono-campo boton-icono-chevron"
              @pointerdown.prevent="ejecutarUnaVez('toggle-equipo', toggleSugerenciasEquipo)"
              @click.prevent="ejecutarUnaVez('toggle-equipo', toggleSugerenciasEquipo)"
              :aria-expanded="mostrarSugerenciasEquipo ? 'true' : 'false'"
              aria-label="Mostrar lista para equipo evaluador"
            >
              <i class="fa-solid" :class="mostrarSugerenciasEquipo ? 'fa-chevron-up' : 'fa-chevron-down'" aria-hidden="true"></i>
            </button>

            <!-- Dropdown Equipo Evaluador -->
            <ul
              v-show="mostrarSugerenciasEquipo && nombresFiltradosEquipo.length > 0"
              class="lista-sugerencias-dropdown"
              role="listbox"
              @pointerdown="marcarInteraccionLista('equipo')"
            >
              <li
                v-for="item in nombresFiltradosEquipo"
                :key="item.nombre"
                role="option"
                class="item-sugerencia-dropdown"
                @pointerdown.prevent="manejarPointerDownItem($event, 'equipo', item)"
                @pointerup="manejarPointerUpItem($event, 'equipo', item)"
                @click.prevent="ejecutarUnaVez('sel-equipo:' + item.nombre, () => seleccionarNombreEquipo(item))"
              >
                {{ item.nombre }}
              </li>
            </ul>
          </div>
        </div>

        <!-- Contexto Evaluador (Dinámico) -->
        <div v-if="contextoEvaluadorActual" class="panel-informativo-contexto-evaluador animacion-entrada-elemento">
          <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
          <div>
            <strong>Contexto de evaluación:</strong> {{ contextoEvaluadorActual }}
          </div>
        </div>

        <!-- Mes y Año -->
        <div class="grilla-mes-anio-evaluacion">
          <div class="campo-formulario-identificacion">
            <label for="select-mes-evaluacion" class="etiqueta-campo-formulario-evaluacion">Mes</label>
            <select
              id="select-mes-evaluacion"
              class="select-mes-evaluacion-formulario"
              v-model="datosIdentificacion.mesEvaluacion"
            >
              <option
                v-for="mes in catalogoMeses"
                :key="mes.valorMes"
                :value="mes.valorMes"
              >
                {{ mes.etiquetaMes }}
              </option>
            </select>
          </div>
          <div class="campo-formulario-identificacion">
            <label for="input-anio-evaluacion" class="etiqueta-campo-formulario-evaluacion">Año</label>
            <input
              type="number"
              id="input-anio-evaluacion"
              class="input-texto-formulario-evaluacion"
              inputmode="numeric"
              v-model.number="datosIdentificacion.anioEvaluacion"
            >
          </div>
        </div>

      </div>
    </section>
  `,
  data() {
    return {
      catalogoCargosDisponibles: window.ModeloRolesEvaluadores.obtenerCatalogoCargos(),
      catalogoMeses: window.ModeloRolesEvaluadores.obtenerMesesDisponibles(),
      listaNombresAutocompletado: [],
      mostrarSugerencias: false,
      mostrarSugerenciasEquipo: false,
      busquedaEquipo: '',
      tagsEquipo: [],
      avisoDirectorio: '',
      timerOcultarNombre: null,
      timerOcultarEquipo: null,
      registroAccionesTactiles: {},
      toqueInicioLista: null
    };
  },
  async mounted() {
    // 1. Purgar caché legado que contenía correos reales sin enmascarar
    try {
      localStorage.removeItem('listaNombresGS');
    } catch (_) {
      // Ignorar si el almacenamiento está restringido
    }

    // 2. Leer caché sanitizado v2 en try/catch aislado (nunca bloquea el fetch)
    try {
      const cached = localStorage.getItem('listaNombresGS_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        const saneadoCache = this.sanitizarDirectorio(parsed);
        if (saneadoCache.length > 0) {
          this.listaNombresAutocompletado = saneadoCache;
          this.sincronizarCorreoSegunNombreActual();
        }
      }
    } catch (_) {
      try {
        localStorage.removeItem('listaNombresGS_v2');
      } catch (__) {
        // Ignorar
      }
    }

    // 3. Sincronizar tags iniciales si vienen de un borrador restaurado
    if (this.datosIdentificacion.equipoEvaluador) {
      this.tagsEquipo = this.datosIdentificacion.equipoEvaluador
        .split(' - ')
        .map(t => t.trim())
        .filter(Boolean);
    }

    // 4. Cargar directorio actualizado desde Apps Script con timeout de 12 s
    const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyTG-UoFEsmJNBTrdXSrIc2cT2hQYyrUVlm6tws6rlAfYhUGbMDMCvtdCfYruj38fa3Jg/exec";
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;

    try {
      const respuesta = await fetch(APPS_SCRIPT_URL, {
        method: 'GET',
        credentials: 'omit',
        redirect: 'follow',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      });

      if (!respuesta.ok) {
        throw new Error(`HTTP ${respuesta.status}`);
      }

      const data = await respuesta.json();
      if (data && !Array.isArray(data) && data.ok === false) {
        throw new Error(data.error || 'Respuesta inválida del directorio.');
      }

      const listaSaneada = this.sanitizarDirectorio(data);
      if (listaSaneada.length > 0) {
        this.listaNombresAutocompletado = listaSaneada;
        this.avisoDirectorio = '';
        this.sincronizarCorreoSegunNombreActual();

        // Guardar en caché sanitizado v2 en try/catch independiente
        try {
          localStorage.setItem('listaNombresGS_v2', JSON.stringify(listaSaneada));
        } catch (_) {
          // Ignorar QuotaExceededError o restricciones de modo privado
        }
      } else if (this.listaNombresAutocompletado.length === 0) {
        this.avisoDirectorio = 'Directorio no disponible temporalmente; puedes escribir el nombre manualmente.';
      }
    } catch (error) {
      console.warn("Aviso al cargar directorio de autocompletado:", error);
      if (this.listaNombresAutocompletado.length === 0) {
        this.avisoDirectorio = 'No se pudo cargar la lista sugerida; puedes escribir el nombre manualmente sin problema.';
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  },
  beforeUnmount() {
    if (this.timerOcultarNombre) clearTimeout(this.timerOcultarNombre);
    if (this.timerOcultarEquipo) clearTimeout(this.timerOcultarEquipo);
  },
  watch: {
    'datosIdentificacion.equipoEvaluador'(nuevoValor) {
      const tagsDesdeString = nuevoValor ? nuevoValor.split(' - ').map(t => t.trim()).filter(Boolean) : [];
      const tagsActuales = this.tagsEquipo.join(' - ');
      if (nuevoValor !== tagsActuales) {
        this.tagsEquipo = tagsDesdeString;
      }
    }
  },
  computed: {
    nombresFiltrados() {
      if (!Array.isArray(this.listaNombresAutocompletado)) return [];
      const query = (this.datosIdentificacion.nombreEvaluado || '').trim();
      if (!query) return this.listaNombresAutocompletado;

      const queryNormalizado = this.normalizarTexto(query);
      return this.listaNombresAutocompletado.filter(item =>
        this.normalizarTexto(item.nombre).includes(queryNormalizado)
      );
    },
    nombresFiltradosEquipo() {
      if (!Array.isArray(this.listaNombresAutocompletado)) return [];
      const busqueda = this.normalizarTexto(this.busquedaEquipo || '');
      return this.listaNombresAutocompletado.filter(item => {
        const nombreNorm = this.normalizarTexto(item.nombre);
        if (this.tagsEquipo.some(tag => nombreNorm.includes(this.normalizarTexto(tag)))) return false;
        if (!busqueda) return true;
        return nombreNorm.includes(busqueda);
      });
    },
    contextoEvaluadorActual() {
      return window.ModeloRolesEvaluadores.obtenerContextoEvaluadorParaCargo(this.datosIdentificacion.cargoEvaluado);
    }
  },
  methods: {
    normalizarTexto(texto) {
      return String(texto || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    },
    enmascararCorreoLocal(correo) {
      const limpio = String(correo || '').trim();
      const partes = limpio.split('@');
      if (partes.length !== 2 || !partes[0] || !partes[1]) return '';
      const local = partes[0];
      const dominio = partes[1];
      if (local.length <= 3) {
        return `${local.charAt(0)}***@${dominio}`;
      }
      return `${local.slice(0, 2)}***${local.slice(-1)}@${dominio}`;
    },
    sanitizarDirectorio(raw) {
      const listaOrigen = Array.isArray(raw)
        ? raw
        : (raw && Array.isArray(raw.personas) ? raw.personas : []);

      const resultado = [];
      for (let i = 0; i < listaOrigen.length; i++) {
        const item = listaOrigen[i];
        if (!item) continue;

        if (typeof item === 'string') {
          const nombreStr = item.trim();
          if (nombreStr) {
            resultado.push({
              nombre: nombreStr,
              cargo: '',
              unidad: '',
              tieneCorreo: false,
              correoEnmascarado: ''
            });
          }
          continue;
        }

        const nombre = String(item.nombre || '').trim();
        if (!nombre) continue;

        // Descartar siempre cualquier correo crudo (fallback seguro si backend aún envía formato antiguo)
        let tieneCorreo = Boolean(item.tieneCorreo);
        let correoEnmascarado = String(item.correoEnmascarado || '').trim();

        if (!correoEnmascarado && typeof item.correo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.correo.trim())) {
          tieneCorreo = true;
          correoEnmascarado = this.enmascararCorreoLocal(item.correo);
        }

        resultado.push({
          nombre: nombre,
          cargo: String(item.cargo || '').trim(),
          unidad: String(item.unidad || '').trim(),
          tieneCorreo: tieneCorreo && Boolean(correoEnmascarado),
          correoEnmascarado: tieneCorreo ? correoEnmascarado : ''
        });
      }
      return resultado;
    },
    ejecutarUnaVez(clave, fn) {
      const ahora = Date.now();
      const ultimo = this.registroAccionesTactiles[clave] || 0;
      if (ahora - ultimo < 350) return;
      this.registroAccionesTactiles[clave] = ahora;
      fn();
    },
    marcarInteraccionLista(tipo) {
      if (tipo === 'nombre' && this.timerOcultarNombre) {
        clearTimeout(this.timerOcultarNombre);
        this.timerOcultarNombre = null;
      }
      if (tipo === 'equipo' && this.timerOcultarEquipo) {
        clearTimeout(this.timerOcultarEquipo);
        this.timerOcultarEquipo = null;
      }
    },
    manejarPointerDownItem(evento, tipo, item) {
      this.marcarInteraccionLista(tipo);
      if (evento && evento.pointerType === 'touch') {
        this.toqueInicioLista = {
          tipo: tipo,
          nombre: item.nombre,
          x: evento.clientX,
          y: evento.clientY
        };
        return;
      }
      if (tipo === 'nombre') {
        this.ejecutarUnaVez('sel-nombre:' + item.nombre, () => this.seleccionarNombre(item));
      } else {
        this.ejecutarUnaVez('sel-equipo:' + item.nombre, () => this.seleccionarNombreEquipo(item));
      }
    },
    manejarPointerUpItem(evento, tipo, item) {
      if (!evento || evento.pointerType !== 'touch' || !this.toqueInicioLista) return;
      const inicio = this.toqueInicioLista;
      this.toqueInicioLista = null;
      if (inicio.tipo !== tipo || inicio.nombre !== item.nombre) return;

      const dx = Math.abs(evento.clientX - inicio.x);
      const dy = Math.abs(evento.clientY - inicio.y);
      if (dx <= 10 && dy <= 10) {
        if (tipo === 'nombre') {
          this.ejecutarUnaVez('sel-nombre:' + item.nombre, () => this.seleccionarNombre(item));
        } else {
          this.ejecutarUnaVez('sel-equipo:' + item.nombre, () => this.seleccionarNombreEquipo(item));
        }
      }
    },
    sincronizarCorreoSegunNombreActual() {
      const nombreNorm = this.normalizarTexto(this.datosIdentificacion.nombreEvaluado);
      if (!nombreNorm) {
        this.datosIdentificacion.tieneCorreoRegistrado = false;
        this.datosIdentificacion.correoEnmascarado = '';
        return;
      }
      const coincidencia = this.listaNombresAutocompletado.find(
        p => this.normalizarTexto(p.nombre) === nombreNorm
      );
      if (coincidencia) {
        this.datosIdentificacion.tieneCorreoRegistrado = Boolean(coincidencia.tieneCorreo);
        this.datosIdentificacion.correoEnmascarado = coincidencia.tieneCorreo ? coincidencia.correoEnmascarado : '';
      } else {
        this.datosIdentificacion.tieneCorreoRegistrado = false;
        this.datosIdentificacion.correoEnmascarado = '';
      }
    },
    manejarFoco() {
      if (this.timerOcultarNombre) {
        clearTimeout(this.timerOcultarNombre);
        this.timerOcultarNombre = null;
      }
      if (this.datosIdentificacion.nombreEvaluado && this.datosIdentificacion.nombreEvaluado.trim().length > 0) {
        this.mostrarSugerencias = true;
      }
    },
    toggleSugerencias() {
      this.mostrarSugerencias = !this.mostrarSugerencias;
      if (this.mostrarSugerencias) {
        const input = document.getElementById('input-nombre-evaluado');
        if (input) input.focus();
      }
    },
    ocultarSugerencias() {
      if (this.timerOcultarNombre) clearTimeout(this.timerOcultarNombre);
      this.timerOcultarNombre = setTimeout(() => {
        this.mostrarSugerencias = false;
      }, 220);
    },
    handleInputNombre() {
      this.mostrarSugerencias = true;
      // Siempre resetear estado de correo al editar manualmente para evitar fugas entre evaluados
      this.datosIdentificacion.tieneCorreoRegistrado = false;
      this.datosIdentificacion.correoEnmascarado = '';

      const nombreElegido = (this.datosIdentificacion.nombreEvaluado || '').trim();
      if (!nombreElegido) {
        this.datosIdentificacion.cargoEvaluado = '';
        this.datosIdentificacion.unidadEvaluada = '';
        return;
      }
      this.sincronizarCorreoSegunNombreActual();
    },
    manejarFocoEquipo() {
      if (this.timerOcultarEquipo) {
        clearTimeout(this.timerOcultarEquipo);
        this.timerOcultarEquipo = null;
      }
      this.mostrarSugerenciasEquipo = true;
    },
    toggleSugerenciasEquipo() {
      this.mostrarSugerenciasEquipo = !this.mostrarSugerenciasEquipo;
      if (this.mostrarSugerenciasEquipo) {
        const input = document.getElementById('input-equipo-evaluador');
        if (input) input.focus();
      }
    },
    enfocarInputEquipo() {
      const input = document.getElementById('input-equipo-evaluador');
      if (input) input.focus();
    },
    limpiarEquipo() {
      this.tagsEquipo = [];
      this.busquedaEquipo = '';
      this.mostrarSugerenciasEquipo = false;
      this.sincronizarEquipoConTags();
    },
    removerTagEquipo(idx) {
      this.tagsEquipo.splice(idx, 1);
      this.sincronizarEquipoConTags();
    },
    borrarUltimoTag() {
      if (!this.busquedaEquipo && this.tagsEquipo.length > 0) {
        this.tagsEquipo.pop();
        this.sincronizarEquipoConTags();
      }
    },
    sincronizarEquipoConTags() {
      this.datosIdentificacion.equipoEvaluador = this.tagsEquipo.join(' - ');
    },
    extraerNombreFormateado(nombreCompleto) {
      const partes = String(nombreCompleto || '').trim().split(/\s+/);
      if (partes.length >= 3) {
        const primerNombre = partes[0];
        const inicioApellidos = Math.ceil(partes.length / 2);
        const particulas = ['de', 'del', 'la', 'las', 'los', 'el'];
        let desde = inicioApellidos;
        while (desde > 1 && particulas.includes(partes[desde - 1].toLowerCase())) {
          desde--;
        }
        let hasta = desde;
        while (hasta < partes.length - 1 && particulas.includes(partes[hasta].toLowerCase())) {
          hasta++;
        }
        const primerApellido = partes.slice(desde, hasta + 1).join(' ');
        return primerNombre + ' ' + primerApellido;
      } else if (partes.length === 2) {
        return partes[0] + ' ' + partes[1];
      }
      return nombreCompleto;
    },
    seleccionarNombreEquipo(item) {
      const nombreCompleto = item.nombre || item;
      const nombreFormateado = this.extraerNombreFormateado(nombreCompleto);
      this.tagsEquipo.push(nombreFormateado);
      this.busquedaEquipo = '';
      this.mostrarSugerenciasEquipo = false;
      this.sincronizarEquipoConTags();
      this.$nextTick(() => {
        const input = document.getElementById('input-equipo-evaluador');
        if (input) input.focus();
      });
    },
    ocultarSugerenciasEquipo() {
      if (this.timerOcultarEquipo) clearTimeout(this.timerOcultarEquipo);
      this.timerOcultarEquipo = setTimeout(() => {
        this.mostrarSugerenciasEquipo = false;
      }, 220);
    },
    seleccionarNombre(item) {
      const nombre = item.nombre || item;
      this.datosIdentificacion.nombreEvaluado = nombre;
      // Reset previo obligatorio para cero fuga de datos entre evaluados
      this.datosIdentificacion.tieneCorreoRegistrado = false;
      this.datosIdentificacion.correoEnmascarado = '';
      this.datosIdentificacion.cargoEvaluado = '';
      this.datosIdentificacion.unidadEvaluada = '';
      this.mostrarSugerencias = false;
      this.aplicarMapeos(item);
    },
    aplicarMapeos(personaEncontrada) {
      if (!personaEncontrada) return;

      this.datosIdentificacion.tieneCorreoRegistrado = Boolean(personaEncontrada.tieneCorreo);
      this.datosIdentificacion.correoEnmascarado = personaEncontrada.tieneCorreo
        ? String(personaEncontrada.correoEnmascarado || '')
        : '';

      if (personaEncontrada.cargo) {
        const cargo = personaEncontrada.cargo.toLowerCase().trim();
        if (cargo.includes('responsable')) {
          if (cargo.includes('grupo')) this.datosIdentificacion.cargoEvaluado = 'Responsable de Grupo';
          else this.datosIdentificacion.cargoEvaluado = 'Responsable de Unidad';
        } else if (cargo.includes('asistente')) {
          if (cargo.includes('grupo')) this.datosIdentificacion.cargoEvaluado = 'Asistente de Grupo';
          else this.datosIdentificacion.cargoEvaluado = 'Asistente de Unidad';
        } else if (cargo.includes('presidente')) {
          this.datosIdentificacion.cargoEvaluado = 'Presidente del Comité de Grupo';
        } else if (cargo.includes('apoderado') || (cargo.includes('representante') && (cargo.includes('rama') || cargo.includes('unidad')))) {
          this.datosIdentificacion.cargoEvaluado = 'Apoderado Representante de Rama';
        } else if (cargo.includes('patrocinante') || cargo.includes('patrocinio') || cargo.includes('patrocinador') || cargo.includes('representante')) {
          this.datosIdentificacion.cargoEvaluado = 'Representante de la Institución Patrocinante';
        } else if (cargo.includes('secretari')) {
          this.datosIdentificacion.cargoEvaluado = 'Secretaria/o de Comité';
        } else if (cargo.includes('tesorer')) {
          this.datosIdentificacion.cargoEvaluado = 'Tesorera/o de Comité';
        } else {
          this.datosIdentificacion.cargoEvaluado = personaEncontrada.cargo;
        }
      }

      if (personaEncontrada.unidad) {
        const unidad = personaEncontrada.unidad.toLowerCase().trim();
        if (unidad.includes('bandada') || unidad.includes('golondrina')) this.datosIdentificacion.unidadEvaluada = 'Golondrinas';
        else if (unidad.includes('manada') || unidad.includes('lobato')) this.datosIdentificacion.unidadEvaluada = 'Manada';
        else if (unidad.includes('tropa') || unidad.includes('scout')) this.datosIdentificacion.unidadEvaluada = 'Tropa';
        else if (unidad.includes('compañía') || unidad.includes('compania') || unidad.includes('guia') || unidad.includes('guía')) this.datosIdentificacion.unidadEvaluada = 'Compañía';
        else if (unidad.includes('avanzada') || unidad.includes('pionero')) this.datosIdentificacion.unidadEvaluada = 'Avanzada';
        else if (unidad.includes('clan') || unidad.includes('caminante')) this.datosIdentificacion.unidadEvaluada = 'Clan';
        else if (unidad.includes('comite') || unidad.includes('comité') || unidad.includes('comitè')) this.datosIdentificacion.unidadEvaluada = 'Comité de Grupo';
        else if (unidad.includes('patrocinio') || unidad.includes('patrocinador') || unidad.includes('patrocinante') || unidad.includes('representante')) this.datosIdentificacion.unidadEvaluada = 'Representante de la Institución patrocinante';
        else this.datosIdentificacion.unidadEvaluada = personaEncontrada.unidad;
      }
    },
    limpiarNombre() {
      this.datosIdentificacion.nombreEvaluado = '';
      this.datosIdentificacion.tieneCorreoRegistrado = false;
      this.datosIdentificacion.correoEnmascarado = '';
      this.datosIdentificacion.cargoEvaluado = '';
      this.datosIdentificacion.unidadEvaluada = '';
      this.mostrarSugerencias = false;
    }
  }
};

window.ComponenteFormularioIdentificacion = ComponenteFormularioIdentificacion;
