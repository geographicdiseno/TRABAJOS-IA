<template>
  <section class="ciclo-view" aria-labelledby="ciclo-phase-title">
    <!-- Tarjeta superior degradado índigo (#4B0082 -> #7B1FA2) -->
    <article class="ciclo-banner stagger-item mb-3" style="--stagger-i: 0">
      <div class="d-flex flex-wrap align-items-start justify-content-between gap-3">
        <div>
          <p class="ciclo-stage-label tabular-nums">Etapa {{ faseActual }} de 6</p>
          <h1 id="ciclo-phase-title" class="ciclo-banner-title mt-1">
            {{ faseActualNombre }}
          </h1>
          <p class="ciclo-banner-meta mt-2 tabular-nums">
            {{ totalItems }} {{ totalItems === 1 ? 'ítem registrado' : 'ítems registrados' }} · {{ completadosCount }} completados · {{ enCursoCount }} en curso
          </p>
        </div>

        <div class="ciclo-pct-block text-sm-end">
          <span class="ciclo-pct-number tabular-nums">{{ store.ciclo.porcentajeTotal }}%</span>
          <p class="ciclo-pct-caption">Avance del ciclo</p>
        </div>
      </div>

      <div
        class="ciclo-banner-track mt-3"
        role="progressbar"
        :aria-valuenow="store.ciclo.porcentajeTotal"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Porcentaje total del ciclo"
      >
        <div
          class="ciclo-banner-fill"
          :style="{ width: `${store.ciclo.porcentajeTotal}%` }"
        ></div>
      </div>
    </article>

    <!-- Línea de tiempo horizontal interactiva de 6 pasos -->
    <article class="app-card stagger-item p-3 p-md-4 mb-3" style="--stagger-i: 1">
      <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
        <h2 class="section-heading">Línea de tiempo del ciclo</h2>
        <span class="text-sm-app text-muted-app">
          {{ store.isStaff ? 'Toca una fase para activarla' : 'Fase actual del ciclo' }}
        </span>
      </div>

      <div class="timeline-wrap" role="list" aria-label="Fases del ciclo de programa">
        <div class="timeline-line-bg" aria-hidden="true"></div>
        <div
          class="timeline-line-active"
          aria-hidden="true"
          :style="{ width: `${((faseActual - 1) / 6) * 100}%` }"
        ></div>

        <button
          v-for="(fase, idx) in FASES_OFICIALES"
          :key="fase"
          type="button"
          class="timeline-step"
          :class="{
            'is-completed': idx + 1 < faseActual,
            'is-current': idx + 1 === faseActual,
            'is-readonly': !store.isStaff,
          }"
          :disabled="!store.isStaff"
          :aria-current="idx + 1 === faseActual ? 'step' : undefined"
          :aria-label="`Fase ${idx + 1}: ${fase}`"
          @click="selectFase(idx + 1)"
        >
          <span class="timeline-dot tabular-nums">
            <i v-if="idx + 1 < faseActual" class="fa-solid fa-check" aria-hidden="true"></i>
            <span v-else>{{ idx + 1 }}</span>
          </span>
          <span class="timeline-label-short">{{ FASES_CORTAS[idx] }}</span>
          <span class="timeline-label-full">{{ fase }}</span>
        </button>
      </div>
    </article>

    <!-- Tarjeta de Énfasis del ciclo -->
    <article class="app-card enfasis-card stagger-item p-3 p-md-4 mb-4" style="--stagger-i: 2">
      <div class="d-flex align-items-start justify-content-between gap-3">
        <div class="d-flex align-items-start gap-3 min-w-0">
          <div class="enfasis-icon" aria-hidden="true">
            <i class="fa-solid fa-star"></i>
          </div>
          <div class="min-w-0">
            <h2 class="section-heading">Énfasis del ciclo</h2>
            <p class="enfasis-text mt-1">
              {{ store.ciclo.enfasis || 'Sin énfasis' }}
            </p>
          </div>
        </div>

        <button
          v-if="store.isStaff"
          type="button"
          class="btn-app btn-app-soft btn-app-sm flex-shrink-0"
          @click="openEnfasisModal"
        >
          <i class="fa-solid fa-pen" aria-hidden="true"></i>
          <span>Editar</span>
        </button>
      </div>
    </article>

    <!-- Encabezado de secciones + CTA principal -->
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <div>
        <h2 class="section-heading">Planificación del ciclo</h2>
        <p class="text-sm-app text-muted-app mt-1">
          {{
            store.isStaff
              ? 'Toca el estado para actualizarlo rápido o abre un ítem para editarlo.'
              : 'Abre cualquier ítem para colaborar en Desarrollo y agregar tu Evaluación.'
          }}
        </p>
      </div>

      <div v-if="store.isStaff" class="d-flex flex-wrap align-items-center gap-2">
        <button
          v-if="totalItems > 0"
          type="button"
          class="btn-app btn-app-sm"
          :class="selectionMode ? 'btn-app-soft' : 'btn-app-ghost'"
          @click="toggleSelectionMode"
        >
          <i
            class="fa-solid"
            :class="selectionMode ? 'fa-xmark' : 'fa-list-check'"
            aria-hidden="true"
          ></i>
          <span>{{ selectionMode ? 'Salir de selección' : 'Seleccionar' }}</span>
        </button>

        <button
          type="button"
          class="btn-app btn-app-primary"
          @click="openCreateModal('actividades')"
        >
          <i class="fa-solid fa-plus" aria-hidden="true"></i>
          <span>Nuevo ítem</span>
        </button>
      </div>

      <div
        v-else-if="store.isBeneficiario && totalItems > 0"
        class="ciclo-filter-chips"
        role="group"
        aria-label="Filtrar ítems del ciclo"
      >
        <button
          type="button"
          class="ciclo-filter-chip tabular-nums"
          :class="{ 'is-active': !onlyMyResponsibilities }"
          @click="toggleMyResponsibilitiesFilter(false)"
        >
          Todos ({{ totalItems }})
        </button>
        <button
          type="button"
          class="ciclo-filter-chip tabular-nums"
          :class="{ 'is-active': onlyMyResponsibilities }"
          @click="toggleMyResponsibilitiesFilter(true)"
        >
          <i class="fa-solid fa-star" aria-hidden="true"></i>
          <span>Mis responsabilidades ({{ myResponsibilitiesCount }})</span>
        </button>
      </div>
    </div>

    <!-- Barra de acciones rápidas cuando el modo selección está activo -->
    <Transition name="bar-slide">
      <div v-if="store.isStaff && selectionMode" class="selection-bar app-card-soft mb-3">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="selection-count tabular-nums">
              {{ selectedCount }} {{ selectedCount === 1 ? 'seleccionado' : 'seleccionados' }}
            </span>
            <button
              v-if="selectedCount < totalItems"
              type="button"
              class="selection-link"
              :disabled="isDeletingBulk"
              @click="selectAllCicloItems"
            >
              Seleccionar todo ({{ totalItems }})
            </button>
            <button
              v-if="selectedCount > 0"
              type="button"
              class="selection-link"
              :disabled="isDeletingBulk"
              @click="clearSelection"
            >
              Limpiar
            </button>
          </div>

          <div v-if="!confirmBulkDelete" class="d-flex align-items-center gap-2">
            <button
              type="button"
              class="btn-app btn-app-danger btn-app-sm"
              :disabled="selectedCount === 0 || isDeletingBulk"
              @click="confirmBulkDelete = true"
            >
              <i class="fa-solid fa-trash" aria-hidden="true"></i>
              <span class="tabular-nums">
                Eliminar{{ selectedCount > 0 ? ` (${selectedCount})` : '' }}
              </span>
            </button>
          </div>

          <div
            v-else
            class="delete-confirm-bar d-flex flex-wrap align-items-center gap-2 px-3 py-2"
            role="alert"
          >
            <span class="text-sm-app fw-semibold tabular-nums">
              ¿Eliminar {{ selectedCount }} {{ selectedCount === 1 ? 'ítem' : 'ítems' }}?
            </span>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-sm"
              :disabled="isDeletingBulk"
              @click="confirmBulkDelete = false"
            >
              Cancelar
            </button>
            <button
              type="button"
              class="btn-app btn-app-danger btn-app-sm"
              :disabled="isDeletingBulk"
              @click="deleteSelectedItems"
            >
              <i
                class="fa-solid"
                :class="isDeletingBulk ? 'fa-spinner fa-spin' : 'fa-trash'"
                aria-hidden="true"
              ></i>
              <span>{{ isDeletingBulk ? 'Eliminando...' : 'Sí, eliminar' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 3 secciones desplegables / acordeones: Actividades, Proyectos, Servicios -->
    <div class="d-flex flex-column gap-3">
      <article
        v-for="(sec, secIdx) in SECCIONES"
        :key="sec.key"
        class="app-card section-accordion stagger-item"
        :style="{ '--stagger-i': secIdx + 3 }"
      >
        <div class="accordion-header-bar">
          <button
            type="button"
            class="accordion-trigger"
            :aria-expanded="openSections[sec.key]"
            @click="toggleSection(sec.key)"
          >
            <span class="accordion-icon" :class="sec.iconClass" aria-hidden="true">
              <i class="fa-solid" :class="sec.icon"></i>
            </span>
            <span class="accordion-title-group">
              <span class="accordion-title">{{ sec.label }}</span>
              <span class="text-sm-app text-muted-app tabular-nums">
                {{ getVisibleItems(sec.key).length }}
                {{ getVisibleItems(sec.key).length === 1 ? 'ítem' : 'ítems' }}
              </span>
            </span>
            <i
              class="fa-solid fa-chevron-down accordion-chevron"
              :class="{ 'is-rotated': openSections[sec.key] }"
              aria-hidden="true"
            ></i>
          </button>

          <button
            v-if="store.isStaff"
            type="button"
            class="btn-app btn-app-ghost btn-app-icon ms-2 flex-shrink-0"
            :aria-label="`Agregar ítem en ${sec.label}`"
            :title="`Agregar en ${sec.label}`"
            @click="openCreateModal(sec.key)"
          >
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </div>

        <div
          class="accordion-collapse"
          :class="{ 'is-open': openSections[sec.key] }"
          :aria-hidden="!openSections[sec.key]"
        >
          <div class="accordion-collapse-inner">
            <div class="accordion-body">
              <div
                v-if="store.isStaff && selectionMode && getItems(sec.key).length > 0"
                class="ciclo-section-select-bar"
              >
                <span class="text-sm-app text-muted-app tabular-nums">
                  {{ getSectionSelectedCount(sec.key) }} de {{ getItems(sec.key).length }} seleccionados en {{ sec.label }}
                </span>
                <button
                  type="button"
                  class="selection-link"
                  :disabled="isDeletingBulk"
                  :tabindex="openSections[sec.key] ? 0 : -1"
                  @click="toggleSectionSelectAll(sec.key)"
                >
                  {{ isSectionAllSelected(sec.key) ? 'Desmarcar sección' : 'Seleccionar sección' }}
                </button>
              </div>

              <p v-if="getVisibleItems(sec.key).length === 0" class="text-sm-app text-muted-app py-3 px-3">
                {{
                  onlyMyResponsibilities && store.isBeneficiario
                    ? `No tienes responsabilidades asignadas en ${sec.label.toLowerCase()}.`
                    : `Aún no hay elementos en ${sec.label.toLowerCase()}.`
                }}
              </p>

              <ul v-else class="ciclo-item-list">
                <li
                  v-for="item in getVisibleItems(sec.key)"
                  :key="item.id"
                  class="ciclo-item-row"
                  :class="{
                    'is-selecting': store.isStaff && selectionMode,
                    'is-selected': store.isStaff && selectionMode && isItemSelected(sec.key, item.id),
                    'is-my-responsibility': store.isBeneficiario && Boolean(getResponsibilityMatch(item)),
                  }"
                >
                  <button
                    v-if="store.isStaff && selectionMode"
                    type="button"
                    class="ciclo-check-btn"
                    :class="{ 'is-checked': isItemSelected(sec.key, item.id) }"
                    :aria-pressed="isItemSelected(sec.key, item.id)"
                    :aria-label="
                      isItemSelected(sec.key, item.id)
                        ? `Quitar selección de ${item.titulo || item.nombre || 'ítem'}`
                        : `Seleccionar ${item.titulo || item.nombre || 'ítem'}`
                    "
                    :tabindex="openSections[sec.key] ? 0 : -1"
                    @click.stop="toggleItemSelection(sec.key, item.id)"
                  >
                    <i
                      v-if="isItemSelected(sec.key, item.id)"
                      class="fa-solid fa-check"
                      aria-hidden="true"
                    ></i>
                  </button>

                  <button
                    type="button"
                    class="ciclo-item-main"
                    :tabindex="openSections[sec.key] ? 0 : -1"
                    @click="handleRowMainClick(sec.key, item)"
                  >
                    <span class="ciclo-item-title">
                      {{ item.titulo || item.nombre || 'Sin título' }}
                    </span>

                    <span v-if="item.descripcion" class="ciclo-item-desc">
                      {{ item.descripcion }}
                    </span>

                    <span
                      v-if="item.fecha || item.responsable"
                      class="ciclo-item-meta"
                    >
                      <span v-if="item.fecha" class="tabular-nums">
                        <i class="fa-solid fa-calendar me-1" aria-hidden="true"></i>
                        {{ formatDateLabel(item.fecha) }}
                      </span>
                      <span v-if="item.responsable">
                        <i class="fa-solid fa-user me-1" aria-hidden="true"></i>
                        {{ item.responsable }}
                      </span>
                    </span>

                    <span
                      v-if="
                        (store.isBeneficiario && getResponsibilityMatch(item)) ||
                        item.desarrollo ||
                        item.evaluacion
                      "
                      class="ciclo-item-badges"
                    >
                      <span
                        v-if="store.isBeneficiario && getResponsibilityMatch(item) === 'personal'"
                        class="ciclo-badge is-gold"
                      >
                        <i class="fa-solid fa-star" aria-hidden="true"></i>
                        <span>Tu responsabilidad</span>
                      </span>
                      <span
                        v-else-if="store.isBeneficiario && getResponsibilityMatch(item) === 'comunidad'"
                        class="ciclo-badge is-indigo"
                      >
                        <i class="fa-solid fa-campground" aria-hidden="true"></i>
                        <span>Tu comunidad</span>
                      </span>
                      <span v-if="item.desarrollo" class="ciclo-badge is-neutral">
                        <i class="fa-solid fa-align-left" aria-hidden="true"></i>
                        <span>Con desarrollo</span>
                      </span>
                      <span v-if="item.evaluacion" class="ciclo-badge is-neutral tabular-nums">
                        <i class="fa-solid fa-comments" aria-hidden="true"></i>
                        <span>Evaluación ({{ parseEvaluacionEntries(item.evaluacion).length }})</span>
                      </span>
                    </span>
                  </button>

                  <div class="ciclo-item-actions">
                    <button
                      v-if="store.isStaff"
                      type="button"
                      class="status-semantic status-btn"
                      :class="getStatusMeta(item.estado).className"
                      :disabled="selectionMode"
                      :title="selectionMode ? undefined : 'Tocar para cambiar estado'"
                      :aria-label="`Estado actual: ${getStatusMeta(item.estado).label}. Toca para cambiar.`"
                      :tabindex="openSections[sec.key] && !selectionMode ? 0 : -1"
                      @click.stop="cycleEstado(sec.key, item)"
                    >
                      <i class="fa-solid" :class="getStatusMeta(item.estado).icon" aria-hidden="true"></i>
                      <span>{{ getStatusMeta(item.estado).label }}</span>
                    </button>
                    <span
                      v-else
                      class="status-semantic"
                      :class="getStatusMeta(item.estado).className"
                    >
                      <i class="fa-solid" :class="getStatusMeta(item.estado).icon" aria-hidden="true"></i>
                      <span>{{ getStatusMeta(item.estado).label }}</span>
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Modal de edición de Énfasis (exclusivo Staff) -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="store.isStaff && showEnfasisModal"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-enfasis-title"
          @click.self="closeEnfasisModal"
        >
        <div class="app-modal-panel">
          <div class="app-modal-header">
            <h2 id="modal-enfasis-title" class="text-heading-app">Editar énfasis del ciclo</h2>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar modal de énfasis"
              @click="closeEnfasisModal"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <form class="modal-form" @submit.prevent="saveEnfasis">
            <div class="app-modal-body">
              <label for="enfasis-input" class="label-app">
                Énfasis o foco principal del ciclo
              </label>
              <textarea
                id="enfasis-input"
                v-model="enfasisDraft"
                class="textarea-app"
                rows="3"
                placeholder="Ej. Fortalecer la vida en naturaleza y el servicio comunitario."
                required
              ></textarea>
            </div>

            <div class="app-modal-footer">
              <button
                type="button"
                class="btn-app btn-app-ghost"
                @click="closeEnfasisModal"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="btn-app btn-app-primary"
                :disabled="isSubmitting"
              >
                <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                <span>{{ isSubmitting ? 'Guardando...' : 'Guardar énfasis' }}</span>
              </button>
            </div>
          </form>
        </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal de crear / editar / eliminar ítem del ciclo (exclusivo Staff) -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="store.isStaff && showItemModal"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-item-title"
          @click.self="closeItemModal"
        >
        <div class="app-modal-panel">
          <div class="app-modal-header">
            <h2 id="modal-item-title" class="text-heading-app">
              {{ itemModalMode === 'edit' ? 'Detalle del ítem' : 'Nuevo ítem del ciclo' }}
            </h2>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar modal de ítem"
              @click="closeItemModal"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <form class="modal-form" @submit.prevent="saveItem">
            <div class="app-modal-body d-flex flex-column gap-3">
              <div>
                <label for="item-seccion" class="label-app">Sección</label>
                <select
                  id="item-seccion"
                  v-model="itemForm.seccion"
                  class="select-app"
                  :disabled="itemModalMode === 'edit'"
                >
                  <option v-for="sec in SECCIONES" :key="sec.key" :value="sec.key">
                    {{ sec.label }}
                  </option>
                </select>
              </div>

              <div>
                <label for="item-titulo" class="label-app">Título</label>
                <input
                  id="item-titulo"
                  v-model="itemForm.titulo"
                  type="text"
                  class="input-app"
                  placeholder="Ej. Campamento de otoño"
                  required
                />
              </div>

              <div>
                <span class="label-app">Estado</span>
                <div class="app-segmented w-100 status-segmented" role="radiogroup" aria-label="Estado del ítem">
                  <button
                    v-for="est in ESTADOS"
                    :key="est.key"
                    type="button"
                    role="radio"
                    :aria-checked="itemForm.estado === est.key"
                    class="app-segmented-btn flex-grow-1"
                    :class="{ 'is-active': itemForm.estado === est.key }"
                    @click="itemForm.estado = est.key"
                  >
                    {{ est.label }}
                  </button>
                </div>
              </div>

              <div class="row g-3">
                <div class="col-12 col-sm-6">
                  <label for="item-fecha" class="label-app">Fecha</label>
                  <input
                    id="item-fecha"
                    v-model="itemForm.fecha"
                    type="date"
                    class="input-app tabular-nums"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <label for="item-responsable" class="label-app">Responsable</label>
                  <input
                    id="item-responsable"
                    v-model="itemForm.responsable"
                    type="text"
                    class="input-app"
                    placeholder="Nombre o comunidad"
                  />
                </div>
              </div>

              <div>
                <label for="item-descripcion" class="label-app">Descripción</label>
                <textarea
                  id="item-descripcion"
                  v-model="itemForm.descripcion"
                  class="textarea-app"
                  rows="3"
                  placeholder="Detalles, objetivos o acuerdos importantes"
                ></textarea>
              </div>

              <div>
                <label for="item-desarrollo" class="label-app">Desarrollo (colaborativo)</label>
                <textarea
                  id="item-desarrollo"
                  v-model="itemForm.desarrollo"
                  class="textarea-app"
                  rows="3"
                  maxlength="8000"
                  placeholder="Cómo se realizará, materiales, cronograma o avances..."
                ></textarea>
                <p v-if="itemForm.desarrolloAutor" class="field-hint mt-1">
                  Última edición: {{ itemForm.desarrolloAutor }}
                </p>
              </div>

              <div>
                <label for="item-evaluacion" class="label-app">Evaluación</label>
                <textarea
                  id="item-evaluacion"
                  v-model="itemForm.evaluacion"
                  class="textarea-app"
                  rows="4"
                  placeholder="Aportes y evaluaciones de la unidad..."
                ></textarea>
                <p class="field-hint mt-1">
                  Como Staff puedes editar o depurar cualquier aporte de evaluación.
                </p>
              </div>

              <div
                v-if="itemModalMode === 'edit' && confirmDelete"
                class="delete-confirm-bar d-flex flex-wrap align-items-center justify-content-between gap-2 p-3"
              >
                <span class="text-sm-app fw-semibold">
                  ¿Eliminar este ítem del ciclo?
                </span>
                <div class="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    class="btn-app btn-app-ghost btn-app-sm"
                    @click="confirmDelete = false"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    class="btn-app btn-app-danger btn-app-sm"
                    :disabled="isSubmitting"
                    @click="deleteCurrentItem"
                  >
                    Sí, eliminar
                  </button>
                </div>
              </div>
            </div>

            <div class="app-modal-footer justify-content-between">
              <div>
                <button
                  v-if="itemModalMode === 'edit' && !confirmDelete"
                  type="button"
                  class="btn-app btn-app-danger btn-app-sm"
                  @click="confirmDelete = true"
                >
                  <i class="fa-solid fa-trash" aria-hidden="true"></i>
                  <span>Eliminar</span>
                </button>
              </div>

              <div class="d-flex align-items-center gap-2">
                <button
                  type="button"
                  class="btn-app btn-app-ghost"
                  @click="closeItemModal"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  class="btn-app btn-app-primary"
                  :disabled="isSubmitting"
                >
                  <i class="fa-solid fa-check" aria-hidden="true"></i>
                  <span>{{ isSubmitting ? 'Guardando...' : 'Guardar' }}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
        </div>
      </Transition>
    </Teleport>
    <!-- Modal colaborativo de Beneficiario (solo Desarrollo y Evaluación) -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="store.isBeneficiario && beneficiarioItem"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-ben-item-title"
          @click.self="closeBeneficiarioModal"
        >
          <div class="app-modal-panel">
            <div class="app-modal-header">
              <div class="min-w-0">
                <p class="ben-item-kicker">
                  {{ getSectionLabel(beneficiarioTarget?.seccion) }}
                </p>
                <h2 id="modal-ben-item-title" class="text-heading-app mb-0">
                  {{ beneficiarioItem.titulo || beneficiarioItem.nombre || 'Sin título' }}
                </h2>
              </div>
              <button
                type="button"
                class="btn-app btn-app-ghost btn-app-icon flex-shrink-0"
                aria-label="Cerrar detalle del ítem"
                @click="closeBeneficiarioModal"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>

            <form class="modal-form" @submit.prevent="saveBeneficiarioContribution">
              <div class="app-modal-body d-flex flex-column gap-3">
                <!-- Ficha informativa solo lectura -->
                <div class="ben-item-summary">
                  <div class="d-flex flex-wrap align-items-center gap-2">
                    <span class="status-semantic" :class="getStatusMeta(beneficiarioItem.estado).className">
                      <i class="fa-solid" :class="getStatusMeta(beneficiarioItem.estado).icon" aria-hidden="true"></i>
                      <span>{{ getStatusMeta(beneficiarioItem.estado).label }}</span>
                    </span>
                    <span
                      v-if="getResponsibilityMatch(beneficiarioItem) === 'personal'"
                      class="ciclo-badge is-gold"
                    >
                      <i class="fa-solid fa-star" aria-hidden="true"></i>
                      <span>Tu responsabilidad</span>
                    </span>
                    <span
                      v-else-if="getResponsibilityMatch(beneficiarioItem) === 'comunidad'"
                      class="ciclo-badge is-indigo"
                    >
                      <i class="fa-solid fa-campground" aria-hidden="true"></i>
                      <span>Tu comunidad</span>
                    </span>
                  </div>

                  <div
                    v-if="beneficiarioItem.fecha || beneficiarioItem.responsable"
                    class="ciclo-item-meta mt-2"
                  >
                    <span v-if="beneficiarioItem.fecha" class="tabular-nums">
                      <i class="fa-solid fa-calendar me-1" aria-hidden="true"></i>
                      {{ formatDateLabel(beneficiarioItem.fecha) }}
                    </span>
                    <span v-if="beneficiarioItem.responsable">
                      <i class="fa-solid fa-user me-1" aria-hidden="true"></i>
                      {{ beneficiarioItem.responsable }}
                    </span>
                  </div>

                  <p v-if="beneficiarioItem.descripcion" class="ben-item-desc mt-2 mb-0">
                    {{ beneficiarioItem.descripcion }}
                  </p>
                </div>

                <!-- Desarrollo colaborativo editable -->
                <div>
                  <label for="ben-desarrollo" class="label-app">Desarrollo</label>
                  <textarea
                    id="ben-desarrollo"
                    v-model="benForm.desarrollo"
                    class="textarea-app"
                    rows="4"
                    maxlength="8000"
                    placeholder="Comparte cómo se desarrollará esta actividad, ideas, materiales o avances..."
                    :disabled="isSubmitting"
                  ></textarea>
                  <p v-if="beneficiarioItem.desarrolloAutor" class="field-hint mt-1">
                    Última edición: {{ beneficiarioItem.desarrolloAutor }}
                  </p>
                </div>

                <!-- Evaluaciones registradas (solo lectura) -->
                <div class="ben-eval-section">
                  <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span class="label-app mb-0">Evaluaciones registradas</span>
                    <span class="text-sm-app text-muted-app tabular-nums">
                      {{ beneficiarioEvaluacionEntries.length }}
                      {{ beneficiarioEvaluacionEntries.length === 1 ? 'aporte' : 'aportes' }}
                    </span>
                  </div>

                  <div v-if="beneficiarioEvaluacionEntries.length > 0" class="eval-entries-list">
                    <article
                      v-for="(entry, idx) in beneficiarioEvaluacionEntries"
                      :key="`eval-${beneficiarioItem.id}-${idx}`"
                      class="eval-entry-card"
                    >
                      <p v-if="entry.autor || entry.fecha" class="eval-entry-meta tabular-nums">
                        <span v-if="entry.autor" class="eval-entry-author">{{ entry.autor }}</span>
                        <span v-if="entry.autor && entry.fecha"> · </span>
                        <span v-if="entry.fecha">{{ entry.fecha }}</span>
                      </p>
                      <p class="eval-entry-text">{{ entry.texto }}</p>
                    </article>
                  </div>
                  <p v-else class="text-sm-app text-muted-app mb-0">
                    Aún no hay evaluaciones para este ítem. ¡Sé el primero en aportar!
                  </p>
                </div>

                <!-- Nuevo aporte de evaluación -->
                <div>
                  <label for="ben-nueva-eval" class="label-app">Agregar mi evaluación</label>
                  <textarea
                    id="ben-nueva-eval"
                    v-model="benForm.nuevaEvaluacion"
                    class="textarea-app"
                    rows="3"
                    maxlength="4000"
                    placeholder="Se agregará con tu nombre y fecha sin borrar los comentarios anteriores..."
                    :disabled="isSubmitting"
                  ></textarea>
                </div>
              </div>

              <div class="app-modal-footer">
                <button
                  type="button"
                  class="btn-app btn-app-ghost"
                  :disabled="isSubmitting"
                  @click="closeBeneficiarioModal"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  class="btn-app btn-app-primary"
                  :disabled="isSubmitting || !isBenFormDirty"
                >
                  <i
                    class="fa-solid"
                    :class="isSubmitting ? 'fa-spinner fa-spin' : 'fa-check'"
                    aria-hidden="true"
                  ></i>
                  <span>{{ isSubmitting ? 'Guardando...' : 'Guardar aporte' }}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { useBackLayer } from '../utils/backNavigation';
import { normalizarComunidad } from '../utils/helpers';

const store = useAppStore();

const FASES_OFICIALES = [
  'Diagnóstico',
  'Énfasis',
  'Elección',
  'Planificación',
  'Ejecución',
  'Evaluación',
];

const FASES_CORTAS = ['Diag.', 'Énf.', 'Elecc.', 'Planif.', 'Ejec.', 'Eval.'];

const SECCIONES = [
  { key: 'actividades', label: 'Actividades', icon: 'fa-calendar-check', iconClass: 'icon-indigo' },
  { key: 'proyectos', label: 'Proyectos', icon: 'fa-rocket', iconClass: 'icon-gold' },
  { key: 'servicios', label: 'Servicios', icon: 'fa-hand-holding-heart', iconClass: 'icon-purple' },
];

const ESTADOS = [
  { key: 'pendiente', label: 'Pendiente', className: 'status-semantic-neutral', icon: 'fa-clock' },
  { key: 'en_curso', label: 'En curso', className: 'status-semantic-gold', icon: 'fa-hourglass-half' },
  { key: 'completado', label: 'Completado', className: 'status-semantic-success', icon: 'fa-circle-check' },
];

const openSections = reactive({
  actividades: false,
  proyectos: false,
  servicios: false,
});

const showEnfasisModal = ref(false);
const enfasisDraft = ref('');

const showItemModal = ref(false);
const itemModalMode = ref('create');
const confirmDelete = ref(false);
const isSubmitting = ref(false);

const selectionMode = ref(false);
const selectedKeys = ref(new Set());
const confirmBulkDelete = ref(false);
const isDeletingBulk = ref(false);

const onlyMyResponsibilities = ref(false);
const beneficiarioTarget = ref(null);
const benForm = reactive({
  desarrollo: '',
  nuevaEvaluacion: '',
});

const itemForm = reactive({
  id: null,
  seccion: 'actividades',
  titulo: '',
  descripcion: '',
  fecha: '',
  responsable: '',
  estado: 'pendiente',
  desarrollo: '',
  desarrolloAutor: '',
  originalDesarrollo: '',
  evaluacion: '',
});

const faseActual = computed(() => {
  const n = Number(store.ciclo?.faseActual) || 1;
  return Math.min(6, Math.max(1, n));
});

const faseActualNombre = computed(() => FASES_OFICIALES[faseActual.value - 1] || FASES_OFICIALES[0]);

const allItems = computed(() => [
  ...(store.ciclo?.actividades || []),
  ...(store.ciclo?.proyectos || []),
  ...(store.ciclo?.servicios || []),
]);

const totalItems = computed(() => allItems.value.length);

const selectedCount = computed(() => selectedKeys.value.size);

const completadosCount = computed(
  () => allItems.value.filter((item) => normalizeEstado(item.estado) === 'completado').length
);

const enCursoCount = computed(
  () => allItems.value.filter((item) => normalizeEstado(item.estado) === 'en_curso').length
);

function getItems(seccion) {
  return Array.isArray(store.ciclo?.[seccion]) ? store.ciclo[seccion] : [];
}

function getSectionLabel(seccionKey) {
  return SECCIONES.find((s) => s.key === seccionKey)?.label || 'Ciclo';
}

function normalizeAccents(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getResponsibilityMatch(item) {
  if (!store.isBeneficiario || !item?.responsable) return null;
  const resp = normalizeAccents(item.responsable);
  if (!resp) return null;

  const myName = normalizeAccents(store.myPionero?.name || store.beneficiarioName || '');
  if (myName && resp.includes(myName)) return 'personal';

  const firstName = myName.split(/\s+/).filter(Boolean)[0] || '';
  if (firstName.length >= 3) {
    const wordRegex = new RegExp(`(^|[\\s,;./&()-])${escapeRegex(firstName)}($|[\\s,;./&()-])`);
    if (wordRegex.test(resp)) return 'personal';
  }

  const rawCom = store.myPionero?.comunidad || store.beneficiarioComunidad || '';
  const myCom = normalizeAccents(normalizarComunidad(rawCom));
  if (myCom && myCom !== 'sin comunidad' && resp.includes(myCom)) return 'comunidad';

  return null;
}

const myResponsibilitiesCount = computed(() =>
  allItems.value.filter((item) => Boolean(getResponsibilityMatch(item))).length
);

function getVisibleItems(seccion) {
  const list = getItems(seccion);
  if (!store.isBeneficiario || !onlyMyResponsibilities.value) return list;
  return list.filter((item) => Boolean(getResponsibilityMatch(item)));
}

function toggleMyResponsibilitiesFilter(nextVal) {
  onlyMyResponsibilities.value = Boolean(nextVal);
  if (onlyMyResponsibilities.value) {
    SECCIONES.forEach((sec) => {
      if (getVisibleItems(sec.key).length > 0) {
        openSections[sec.key] = true;
      }
    });
  }
}

function parseEvaluacionEntries(raw) {
  const clean = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const blocks = clean
    .split(/\n(?=\[\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}\s*·)/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const m = block.match(/^\[([^\]]+)\]\s*\n?([\s\S]*)$/);
      if (m) {
        const meta = m[1].trim();
        const parts = meta.split('·').map((s) => s.trim());
        const fecha = parts[0] || meta;
        const autor = parts.slice(1).join(' · ') || '';
        return {
          meta,
          fecha,
          autor,
          texto: (m[2] || '').trim(),
        };
      }
      return {
        meta: 'Registro',
        fecha: '',
        autor: '',
        texto: block,
      };
    })
    .filter((entry) => entry.texto || entry.meta);
}

const beneficiarioItem = computed(() => {
  if (!beneficiarioTarget.value) return null;
  const list = getItems(beneficiarioTarget.value.seccion);
  return list.find((it) => String(it.id) === String(beneficiarioTarget.value.id)) || null;
});

const beneficiarioEvaluacionEntries = computed(() =>
  parseEvaluacionEntries(beneficiarioItem.value?.evaluacion)
);

const isBenFormDirty = computed(() => {
  if (!beneficiarioItem.value) return false;
  const origDes = String(beneficiarioItem.value.desarrollo || '').trim();
  return benForm.desarrollo.trim() !== origDes || Boolean(benForm.nuevaEvaluacion.trim());
});

function openBeneficiarioModal(seccion, item) {
  if (!store.isBeneficiario || !item) return;
  beneficiarioTarget.value = { seccion, id: item.id };
  benForm.desarrollo = item.desarrollo || '';
  benForm.nuevaEvaluacion = '';
}

function closeBeneficiarioModal() {
  beneficiarioTarget.value = null;
  benForm.desarrollo = '';
  benForm.nuevaEvaluacion = '';
}

async function saveBeneficiarioContribution() {
  if (!store.isBeneficiario || !beneficiarioItem.value || !isBenFormDirty.value) return;
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const updated = await store.updateCicloAsBeneficiario(
      beneficiarioTarget.value.seccion,
      beneficiarioItem.value.id,
      {
        desarrollo: benForm.desarrollo.trim(),
        nuevaEvaluacion: benForm.nuevaEvaluacion.trim(),
      }
    );
    if (updated) {
      benForm.nuevaEvaluacion = '';
      closeBeneficiarioModal();
    }
  } finally {
    isSubmitting.value = false;
  }
}

function normalizeEstado(raw) {
  const val = String(raw || '').toLowerCase().trim();
  if (val === 'completado' || val === 'completada') return 'completado';
  if (val === 'en_curso' || val === 'en curso' || val === 'en proceso') return 'en_curso';
  return 'pendiente';
}

function getStatusMeta(rawEstado) {
  const key = normalizeEstado(rawEstado);
  return ESTADOS.find((e) => e.key === key) || ESTADOS[0];
}

function formatDateLabel(rawDate) {
  if (!rawDate) return '';
  const text = String(rawDate).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return text;
}

function selectFase(numero) {
  if (!store.isStaff || numero === faseActual.value) return;
  store.setCicloFase(numero);
}

function toggleSection(key) {
  openSections[key] = !openSections[key];
}

function makeItemKey(seccion, id) {
  return `${seccion}::${String(id)}`;
}

function isItemSelected(seccion, id) {
  return selectedKeys.value.has(makeItemKey(seccion, id));
}

function clearSelection() {
  selectedKeys.value = new Set();
  confirmBulkDelete.value = false;
}

function toggleSelectionMode() {
  if (!store.isStaff) return;
  const next = !selectionMode.value;
  selectionMode.value = next;
  clearSelection();

  if (next) {
    const anyOpen = SECCIONES.some((sec) => openSections[sec.key]);
    if (!anyOpen) {
      SECCIONES.forEach((sec) => {
        if (getItems(sec.key).length > 0) {
          openSections[sec.key] = true;
        }
      });
    }
  }
}

function toggleItemSelection(seccion, id) {
  const key = makeItemKey(seccion, id);
  const next = new Set(selectedKeys.value);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  selectedKeys.value = next;
  confirmBulkDelete.value = false;
}

function getSectionSelectedCount(seccion) {
  return getItems(seccion).filter((item) => isItemSelected(seccion, item.id)).length;
}

function isSectionAllSelected(seccion) {
  const items = getItems(seccion);
  return items.length > 0 && getSectionSelectedCount(seccion) === items.length;
}

function toggleSectionSelectAll(seccion) {
  const items = getItems(seccion);
  if (items.length === 0) return;

  const next = new Set(selectedKeys.value);
  const allMarked = isSectionAllSelected(seccion);
  items.forEach((item) => {
    const key = makeItemKey(seccion, item.id);
    if (allMarked) {
      next.delete(key);
    } else {
      next.add(key);
    }
  });
  selectedKeys.value = next;
  confirmBulkDelete.value = false;
}

function selectAllCicloItems() {
  const next = new Set();
  SECCIONES.forEach((sec) => {
    getItems(sec.key).forEach((item) => {
      next.add(makeItemKey(sec.key, item.id));
    });
  });
  selectedKeys.value = next;
  confirmBulkDelete.value = false;
}

function handleRowMainClick(seccion, item) {
  if (store.isBeneficiario) {
    openBeneficiarioModal(seccion, item);
    return;
  }
  if (selectionMode.value) {
    toggleItemSelection(seccion, item.id);
    return;
  }
  openEditModal(seccion, item);
}

async function deleteSelectedItems() {
  if (!store.isStaff || selectedKeys.value.size === 0 || isDeletingBulk.value) return;

  const entries = [];
  SECCIONES.forEach((sec) => {
    getItems(sec.key).forEach((item) => {
      if (isItemSelected(sec.key, item.id)) {
        entries.push({ seccion: sec.key, id: item.id });
      }
    });
  });

  if (entries.length === 0) {
    clearSelection();
    return;
  }

  isDeletingBulk.value = true;
  try {
    const { failed } = await store.deleteCicloItems(entries);
    if (failed === 0) {
      selectionMode.value = false;
      clearSelection();
    } else {
      const remaining = new Set();
      SECCIONES.forEach((sec) => {
        getItems(sec.key).forEach((item) => {
          const key = makeItemKey(sec.key, item.id);
          if (selectedKeys.value.has(key)) {
            remaining.add(key);
          }
        });
      });
      selectedKeys.value = remaining;
      confirmBulkDelete.value = false;
    }
  } finally {
    isDeletingBulk.value = false;
  }
}

watch(totalItems, (count) => {
  if (count === 0 && selectionMode.value) {
    selectionMode.value = false;
    clearSelection();
  }
});

async function cycleEstado(seccion, item) {
  if (!store.isStaff) return;
  const current = normalizeEstado(item.estado);
  const idx = ESTADOS.findIndex((e) => e.key === current);
  const next = ESTADOS[(idx + 1) % ESTADOS.length].key;
  await store.updateCicloItem(seccion, item.id, { estado: next });
}

function openEnfasisModal() {
  if (!store.isStaff) return;
  enfasisDraft.value = store.ciclo?.enfasis === 'Sin énfasis' ? '' : (store.ciclo?.enfasis || '');
  showEnfasisModal.value = true;
}

function closeEnfasisModal() {
  showEnfasisModal.value = false;
}

async function saveEnfasis() {
  if (!store.isStaff) return;
  isSubmitting.value = true;
  try {
    const ok = await store.setEnfasis(enfasisDraft.value);
    if (ok) {
      showEnfasisModal.value = false;
    }
  } finally {
    isSubmitting.value = false;
  }
}

function openCreateModal(seccion = 'actividades') {
  if (!store.isStaff) return;
  itemModalMode.value = 'create';
  confirmDelete.value = false;
  itemForm.id = null;
  itemForm.seccion = seccion;
  itemForm.titulo = '';
  itemForm.descripcion = '';
  itemForm.fecha = '';
  itemForm.responsable = '';
  itemForm.estado = 'pendiente';
  itemForm.desarrollo = '';
  itemForm.desarrolloAutor = '';
  itemForm.originalDesarrollo = '';
  itemForm.evaluacion = '';
  showItemModal.value = true;
}

function openEditModal(seccion, item) {
  if (!store.isStaff) return;
  itemModalMode.value = 'edit';
  confirmDelete.value = false;
  itemForm.id = item.id;
  itemForm.seccion = seccion;
  itemForm.titulo = item.titulo || item.nombre || '';
  itemForm.descripcion = item.descripcion || '';
  itemForm.fecha = item.fecha ? String(item.fecha).slice(0, 10) : '';
  itemForm.responsable = item.responsable || '';
  itemForm.estado = normalizeEstado(item.estado);
  itemForm.desarrollo = item.desarrollo || '';
  itemForm.desarrolloAutor = item.desarrolloAutor || '';
  itemForm.originalDesarrollo = String(item.desarrollo || '').trim();
  itemForm.evaluacion = item.evaluacion || '';
  showItemModal.value = true;
}

function closeItemModal() {
  showItemModal.value = false;
  confirmDelete.value = false;
}

async function saveItem() {
  if (!store.isStaff) return;
  const tituloLimpio = itemForm.titulo.trim();
  if (!tituloLimpio) return;

  isSubmitting.value = true;
  try {
    const cleanDesarrollo = itemForm.desarrollo.trim();
    const nextDesarrolloAutor =
      cleanDesarrollo !== itemForm.originalDesarrollo
        ? (cleanDesarrollo ? 'Equipo Staff' : '')
        : itemForm.desarrolloAutor;

    const payload = {
      nombre: tituloLimpio,
      titulo: tituloLimpio,
      descripcion: itemForm.descripcion.trim(),
      fecha: itemForm.fecha.trim(),
      responsable: itemForm.responsable.trim(),
      estado: itemForm.estado,
      desarrollo: cleanDesarrollo,
      desarrolloAutor: nextDesarrolloAutor,
      evaluacion: itemForm.evaluacion.trim(),
    };

    if (itemModalMode.value === 'edit' && itemForm.id !== null) {
      const updated = await store.updateCicloItem(itemForm.seccion, itemForm.id, payload);
      if (updated) {
        store.showToast('Ítem actualizado.', 'success', 2000);
        closeItemModal();
      }
    } else {
      const created = await store.addCicloItem(itemForm.seccion, payload);
      if (created) {
        openSections[itemForm.seccion] = true;
        closeItemModal();
      }
    }
  } finally {
    isSubmitting.value = false;
  }
}

async function deleteCurrentItem() {
  if (!store.isStaff || itemForm.id === null) return;
  isSubmitting.value = true;
  try {
    const ok = await store.deleteCicloItem(itemForm.seccion, itemForm.id);
    if (ok) {
      closeItemModal();
    }
  } finally {
    isSubmitting.value = false;
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return;
  if (beneficiarioTarget.value) {
    closeBeneficiarioModal();
  } else if (showItemModal.value) {
    closeItemModal();
  } else if (showEnfasisModal.value) {
    closeEnfasisModal();
  } else if (confirmBulkDelete.value) {
    confirmBulkDelete.value = false;
  } else if (selectionMode.value) {
    toggleSelectionMode();
  }
}

function exitSelectionMode() {
  if (isDeletingBulk.value || !selectionMode.value) return;
  selectionMode.value = false;
  clearSelection();
  confirmBulkDelete.value = false;
}

useBackLayer(() => Boolean(beneficiarioTarget.value), closeBeneficiarioModal);
useBackLayer(selectionMode, exitSelectionMode);
useBackLayer(confirmBulkDelete, () => {
  if (!isDeletingBulk.value) confirmBulkDelete.value = false;
});
useBackLayer(showEnfasisModal, closeEnfasisModal);
useBackLayer(showItemModal, closeItemModal);
useBackLayer(confirmDelete, () => {
  if (!isSubmitting.value) confirmDelete.value = false;
});

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.modal-form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.ciclo-banner {
  background: linear-gradient(135deg, #4B0082 0%, #7B1FA2 100%);
  color: #FFFFFF;
  border: 1px solid rgba(255, 215, 0, 0.28);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 1.35rem;
}

@media (min-width: 768px) {
  .ciclo-banner {
    padding: 1.65rem 1.75rem;
  }
}

.ciclo-stage-label {
  font-size: var(--text-sm);
  font-weight: 600;
  color: rgba(255, 248, 220, 0.9);
}

.ciclo-banner-title {
  color: #FFFFFF;
  font-size: clamp(1.55rem, 1.3rem + 1vw, 2.15rem);
  font-weight: 800;
}

.ciclo-banner-meta {
  font-size: var(--text-sm);
  color: rgba(255, 255, 255, 0.86);
}

.ciclo-pct-number {
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 1.75rem + 1.2vw, 2.75rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
  color: #FFD700;
}

.ciclo-pct-caption {
  font-size: var(--text-sm);
  color: rgba(255, 248, 220, 0.84);
  margin-top: 0.2rem;
}

.ciclo-banner-track {
  width: 100%;
  height: 10px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.2);
  overflow: hidden;
}

.ciclo-banner-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, #FFD700 0%, #FFF2A6 100%);
  transition: width 360ms var(--ease-out);
}

.section-heading {
  font-size: var(--text-heading);
  font-weight: 700;
  color: var(--text-main);
}

/* Línea de tiempo de 6 pasos */
.timeline-wrap {
  position: relative;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.25rem;
  padding-top: 0.25rem;
}

.timeline-line-bg,
.timeline-line-active {
  position: absolute;
  top: 23px;
  left: calc(100% / 12);
  height: 3px;
  border-radius: var(--radius-pill);
  pointer-events: none;
}

.timeline-line-bg {
  right: calc(100% / 12);
  background: var(--border);
}

.timeline-line-active {
  max-width: calc(100% - (100% / 6));
  background: linear-gradient(90deg, var(--indigo-main) 0%, var(--gold-main) 100%);
  transition: width 320ms var(--ease-out);
}

.timeline-step {
  position: relative;
  z-index: 1;
  border: 0;
  background: transparent;
  padding: 0.2rem 0.1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
  cursor: pointer;
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.timeline-step:active {
  transform: scale(0.96);
}

.timeline-step:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
  border-radius: 8px;
}

.timeline-dot {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--surface);
  border: 2px solid var(--border-strong);
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 700;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out);
}

.timeline-step.is-completed .timeline-dot {
  background: var(--indigo-accent);
  border-color: var(--indigo-accent);
  color: #FFFFFF;
}

.timeline-step.is-current .timeline-dot {
  background: var(--gold-bright);
  border-color: var(--indigo-main);
  color: var(--indigo-deep);
  box-shadow: 0 0 0 4px rgba(230, 184, 0, 0.26);
}

.timeline-step.is-current {
  color: var(--indigo-deep);
}

.timeline-label-short,
.timeline-label-full {
  font-size: var(--text-sm);
  font-weight: 600;
  text-align: center;
  line-height: 1.2;
}

.timeline-label-full {
  display: none;
}

@media (min-width: 768px) {
  .timeline-label-short {
    display: none;
  }

  .timeline-label-full {
    display: inline;
  }
}

/* Tarjeta Énfasis */
.enfasis-card {
  border-left: 4px solid var(--gold-main);
}

.enfasis-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--gold-soft);
  color: var(--gold-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  flex-shrink: 0;
}

.enfasis-text {
  color: var(--text-main);
  font-size: var(--text-body);
  word-break: break-word;
}

/* Acordeones de secciones */
.section-accordion {
  overflow: hidden;
}

.accordion-header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
}

.accordion-trigger {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0.25rem 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-align: left;
  cursor: pointer;
}

.accordion-trigger:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
  border-radius: 8px;
}

.accordion-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}

.icon-indigo {
  background: var(--surface-soft);
  color: var(--indigo-main);
}

.icon-gold {
  background: var(--gold-soft);
  color: var(--gold-dark);
}

.icon-purple {
  background: #F3ECFA;
  color: var(--indigo-light);
}

.accordion-title-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.accordion-title {
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-main);
}

.accordion-chevron {
  color: var(--text-muted);
  font-size: 0.85rem;
  transition: transform var(--dur-base) var(--ease-out);
}

.accordion-chevron.is-rotated {
  transform: rotate(180deg);
}

.accordion-body {
  border-top: 1px solid var(--border);
}

.ciclo-item-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.ciclo-item-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  border-top: 1px solid var(--border);
  transition: background-color var(--dur-fast) var(--ease-out);
}

.ciclo-item-row:first-child {
  border-top: 0;
}

@media (hover: hover) {
  .ciclo-item-row:hover {
    background: var(--bg-app);
  }
}

.ciclo-item-main {
  flex: 1 1 220px;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  cursor: pointer;
}

.ciclo-item-main:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
  border-radius: 6px;
}

.ciclo-item-title {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-main);
  word-break: break-word;
}

.ciclo-item-desc {
  font-size: var(--text-sm);
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ciclo-item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  font-size: var(--text-sm);
  color: var(--text-muted);
  margin-top: 0.15rem;
}

.ciclo-item-actions {
  flex-shrink: 0;
}

.status-btn {
  border: 1px solid transparent;
  min-height: 36px;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out);
}

.status-btn:hover {
  border-color: currentColor;
}

.status-btn:active {
  transform: scale(0.97);
}

.status-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.status-segmented {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.delete-confirm-bar {
  background: var(--danger-soft);
  color: var(--danger);
  border: 1px solid rgba(180, 35, 24, 0.24);
  border-radius: var(--radius-sm);
}

/* Selección múltiple en Ciclo */
.selection-bar {
  padding: 0.75rem 0.95rem;
}

.selection-count {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--indigo-deep);
}

.selection-link {
  border: 0;
  background: transparent;
  padding: 0.2rem 0.35rem;
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--indigo-accent);
  cursor: pointer;
  border-radius: 6px;
}

.selection-link:hover:not(:disabled) {
  text-decoration: underline;
}

.selection-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.selection-link:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.ciclo-section-select-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.55rem 1rem;
  background: var(--bg-app);
  border-bottom: 1px solid var(--border);
}

.ciclo-check-btn {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid var(--border-strong);
  background: var(--surface);
  color: var(--indigo-deep);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8125rem;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.ciclo-check-btn.is-checked {
  background: var(--gold-bright);
  border-color: var(--gold-main);
  color: var(--indigo-deep);
}

.ciclo-check-btn:active {
  transform: scale(0.94);
}

.ciclo-check-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.ciclo-item-row.is-selected {
  background: rgba(241, 236, 248, 0.72);
}

.ciclo-item-row.is-selecting .status-btn {
  opacity: 0.65;
  cursor: default;
}

.bar-slide-enter-active,
.bar-slide-leave-active {
  transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out);
}

.bar-slide-enter-from,
.bar-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.timeline-step.is-readonly {
  cursor: default;
}

.timeline-step.is-readonly:active {
  transform: none;
}

.ciclo-filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.ciclo-filter-chip {
  min-height: 36px;
  padding: 0.3rem 0.8rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.ciclo-filter-chip:hover {
  border-color: var(--border-strong);
  color: var(--indigo-deep);
}

.ciclo-filter-chip.is-active {
  background: var(--indigo-deep);
  border-color: var(--indigo-deep);
  color: var(--gold-bright);
}

.ciclo-filter-chip:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.ciclo-filter-chip:active {
  transform: scale(0.98);
}

.ciclo-item-row.is-my-responsibility {
  border-left: 3px solid var(--gold-main);
  background: linear-gradient(90deg, rgba(255, 248, 220, 0.42) 0%, transparent 65%);
}

.ciclo-item-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.4rem;
}

.ciclo-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.12rem 0.5rem;
  border-radius: var(--radius-pill);
  font-size: 0.72rem;
  font-weight: 700;
}

.ciclo-badge.is-gold {
  background: var(--gold-soft);
  border: 1px solid rgba(230, 184, 0, 0.55);
  color: var(--gold-dark);
}

.ciclo-badge.is-indigo {
  background: var(--surface-soft);
  border: 1px solid var(--border-strong);
  color: var(--indigo-accent);
}

.ciclo-badge.is-neutral {
  background: var(--bg-app);
  border: 1px solid var(--border);
  color: var(--text-muted);
}

.field-hint {
  margin: 0;
  font-size: 0.76rem;
  color: var(--text-muted);
}

.ben-item-kicker {
  margin: 0 0 0.2rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--indigo-light);
}

.ben-item-summary {
  padding: 0.85rem 0.95rem;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.ben-item-desc {
  font-size: var(--text-sm);
  color: var(--text-main);
  line-height: 1.5;
  white-space: pre-wrap;
}

.ben-eval-section {
  padding: 0.85rem 0.95rem;
  border-radius: var(--radius-md);
  background: var(--bg-app);
  border: 1px solid var(--border);
}

.eval-entries-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.eval-entry-card {
  padding: 0.65rem 0.8rem;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
}

.eval-entry-meta {
  margin: 0 0 0.2rem;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.eval-entry-author {
  font-weight: 700;
  color: var(--indigo-accent);
}

.eval-entry-text {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--text-main);
  line-height: 1.48;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
