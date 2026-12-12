import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import ChilePhoneInput from '../components/controls/ChilePhoneInput.vue';
import RutInput from '../components/controls/RutInput.vue';
import SignatureField from '../components/controls/SignatureField.vue';
import BookPreview from '../components/preview/BookPreview.vue';
import AuthorizationForm from '../components/forms/AuthorizationForm.vue';
import { OFFICIAL_UNITS } from '../domain/constants';
import { createEmptyBundle, createSampleBundle } from '../domain/sampleBundle';
import * as signatureProcessor from '../domain/signatureProcessor';
import { ApiError } from '../services/apiClient';
import { DuplicateSubmissionError } from '../services/contracts';
import type { SubmissionReceipt, SubmissionService } from '../services/contracts';
import {
  LocalStorageDocumentRepository,
  STORAGE_KEY_V2,
} from '../services/localStorageRepository';
import * as pdfService from '../services/pdf';
import { useDocumentStore } from '../stores/useDocumentStore';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('useDocumentStore: limpieza granular, sincronización y modo ?demo=1 aislado', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('limpia errores de forma granular por campo y sincroniza Autorización hacia Ficha Médica', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageDocumentRepository(storage);
    const store = useDocumentStore();
    store.initialize({ search: '', repository: repo });

    const validation = store.validateStep('authorization');
    expect(validation.valid).toBe(false);
    expect(store.hasFieldIssue('nombreApoderado')).toBe(true);
    expect(store.hasFieldIssue('rutApoderado')).toBe(true);
    expect(store.hasFieldIssue('correoApoderado')).toBe(true);
    expect(store.hasFieldIssue('unidadBeneficiario')).toBe(true);
    expect(store.hasFieldIssue('contactoUrgencia1Nombre')).toBe(true);
    expect(store.hasFieldIssue('contactoUrgencia1Telefono')).toBe(true);
    expect(store.hasFieldIssue('firmaApoderado')).toBe(true);

    // Corregir solo nombreApoderado limpia únicamente ese error
    store.updateAuthorization('nombreApoderado', 'Carolina Fuentes Morales');
    expect(store.hasFieldIssue('nombreApoderado')).toBe(false);
    expect(store.hasFieldIssue('rutApoderado')).toBe(true);
    expect(store.hasFieldIssue('firmaApoderado')).toBe(true);

    // Corregir solo el teléfono del contacto 1 limpia únicamente contactoUrgencia1Telefono
    store.updateEmergencyContact(0, 'telefono', '+56 9 8765 4321');
    expect(store.hasFieldIssue('contactoUrgencia1Telefono')).toBe(false);
    expect(store.hasFieldIssue('contactoUrgencia1Nombre')).toBe(true);

    // Sincronización automática hacia Ficha Médica
    store.updateAuthorization('nombreBeneficiario', 'Matías Rojas');
    store.updateAuthorization('rutBeneficiario', '24.618.305-8');
    store.updateAuthorization('rutApoderado', '15.432.891-2');
    store.updateAuthorization('fechaTexto', '');
    store.updateEmergencyContact(0, 'nombre', 'Carolina Fuentes');
    store.updateEmergencyContact(0, 'parentesco', 'Madre');
    store.updateCamp('anio', '2027');

    expect(store.bundle.medical.nombreCompleto).toBe('Matías Rojas');
    expect(store.bundle.medical.rut).toBe('24.618.305-8');
    expect(store.bundle.medical.apoderadoFirmaNombreRut).toContain('Carolina Fuentes Morales');
    expect(store.bundle.medical.apoderadoFirmaNombreRut).toContain('15.432.891-2');
    expect(store.bundle.medical.emergencia1NombreParentesco).toBe('Carolina Fuentes (Madre)');
    expect(store.bundle.medical.emergencia1Telefono).toBe('+56 9 8765 4321');
    expect(store.bundle.medical.fechaFirmaAnio).toBe('2027');
  });

  it('mantiene ?demo=1 completamente aislado en memoria sin sobrescribir un borrador real guardado', async () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageDocumentRepository(storage);

    const realDraft = createEmptyBundle(2026);
    realDraft.authorization.nombreBeneficiario = 'Borrador Real Protegido';
    repo.saveDraftSync(realDraft);

    const store = useDocumentStore();
    store.initialize({ search: '?demo=1&autostart=preview', repository: repo });

    expect(store.isDemoMode).toBe(true);
    expect(store.saveStatus).toBe('demo_mode');
    expect(store.step).toBe('preview');
    expect(store.bundle.authorization.nombreBeneficiario).not.toBe('Borrador Real Protegido');

    // Incluso editando y forzando flushSave en modo ?demo=1, el storage real no cambia
    store.updateAuthorization('nombreBeneficiario', 'Edición Temporal en Demo');
    await store.flushSave();

    const persistedRaw = storage.getItem(STORAGE_KEY_V2);
    expect(persistedRaw).toBeTruthy();
    const persisted = JSON.parse(persistedRaw as string);
    expect(persisted.authorization.nombreBeneficiario).toBe('Borrador Real Protegido');
  });
});

describe('RutInput (Módulo 11)', () => {
  it('formatea al perder el foco y valida correctamente un RUT Módulo 11 válido e inválido', async () => {
    const wrapper = mount(RutInput, {
      props: {
        modelValue: '154328912',
        label: 'RUT del apoderado',
        required: true,
        'onUpdate:modelValue': (val: string) => wrapper.setProps({ modelValue: val }),
      },
    });

    const input = wrapper.get('input');
    await input.trigger('blur');
    await nextTick();

    expect(wrapper.props('modelValue')).toBe('15.432.891-2');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(input.attributes('aria-invalid')).toBeUndefined();

    // Ahora ingresamos un RUT con dígito verificador incorrecto (9 en vez de 2)
    await input.setValue('154328919');
    await input.trigger('blur');
    await nextTick();

    expect(wrapper.props('modelValue')).toBe('15.432.891-9');
    const alert = wrapper.find('[role="alert"]');
    expect(alert.exists()).toBe(true);
    expect(alert.text()).toContain('RUT no válido');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(input.classes()).toContain('is-invalid');
  });
});

describe('ChilePhoneInput (9 dígitos con prefijo +56)', () => {
  it('formatea 9 dígitos chilenos, emite +56 X XXXX XXXX y limita el excedente', async () => {
    const wrapper = mount(ChilePhoneInput, {
      props: {
        modelValue: '',
        label: 'Teléfono de emergencia',
        required: true,
        'onUpdate:modelValue': (val: string) => wrapper.setProps({ modelValue: val }),
      },
    });

    expect(wrapper.text()).toContain('+56');
    const input = wrapper.get('input[type="tel"]');

    await input.setValue('987654321999');
    await nextTick();

    expect(wrapper.props('modelValue')).toBe('+56 9 8765 4321');
    expect((input.element as HTMLInputElement).value).toBe('9 8765 4321');

    // Verifica que muestre el error cuando el formulario valida menos de 9 dígitos
    await wrapper.setProps({
      modelValue: '+56 9 8765',
      errorMessage: 'Ingrese los 9 dígitos del teléfono chileno.',
    });
    const alert = wrapper.find('[role="alert"]');
    expect(alert.exists()).toBe(true);
    expect(alert.text()).toContain('9 dígitos');
  });
});

describe('SignatureField (slider de sensibilidad extremo sin desmontar imagen)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('conserva la imagen subida y mantiene el deslizador montado cuando sensibilidad extrema borra los trazos', async () => {
    const mockDataUrl = (s: number) =>
      `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk_${s}`;
    const fakeImg = { naturalWidth: 400, naturalHeight: 160 } as HTMLImageElement;
    vi.spyOn(signatureProcessor, 'loadImageElementFromFile').mockResolvedValue(fakeImg);

    const processSpy = vi
      .spyOn(signatureProcessor, 'processSignatureImageElement')
      .mockImplementation((_img, sensitivity = 55) => {
        if (sensitivity >= 80) {
          return null;
        }
        return {
          dataUrl: mockDataUrl(sensitivity),
          hadOpaqueBackground: true,
          width: 300,
          height: 100,
        };
      });

    const wrapper = mount(SignatureField, {
      props: {
        modelValue: '',
        apoderadoNombre: 'Carolina Fuentes',
        apoderadoRut: '15.432.891-2',
        'onUpdate:modelValue': (val: string) => wrapper.setProps({ modelValue: val }),
      },
    });

    // Cambiar a la pestaña "Subir imagen"
    const uploadTab = wrapper
      .findAll('button[role="tab"]')
      .find((btn) => btn.text().includes('Subir imagen'));
    expect(uploadTab).toBeDefined();
    await uploadTab!.trigger('click');

    // Simular carga de fotografía de firma
    const fileInput = wrapper.get('input[type="file"]');
    const file = new File(['fake-image'], 'firma.jpg', { type: 'image/jpeg' });
    Object.defineProperty(fileInput.element, 'files', {
      value: [file],
      configurable: true,
    });
    await fileInput.trigger('change');
    await flushPromises();
    await nextTick();

    // Imagen procesada y slider visible
    expect(wrapper.props('modelValue')).toBe(mockDataUrl(55));
    expect(wrapper.find('img[alt="Vista previa de firma procesada"]').exists()).toBe(true);
    const slider = wrapper.find('input[type="range"]');
    expect(slider.exists()).toBe(true);

    // Llevar slider al extremo (85): devuelve null (0 trazos visibles)
    await slider.setValue('85');
    vi.advanceTimersByTime(200);
    await flushPromises();
    await nextTick();

    // modelValue se vacía, PERO el slider y el panel de ajuste siguen montados (no vuelve al dropzone)
    expect(wrapper.props('modelValue')).toBe('');
    expect(wrapper.find('input[type="range"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Sin trazos visibles en este nivel');
    expect(wrapper.text()).not.toContain('Seleccionar imagen');

    // Bajar sensibilidad de vuelta a 45 recupera la firma desde la imagen retenida sin resubir
    await wrapper.get('input[type="range"]').setValue('45');
    vi.advanceTimersByTime(200);
    await flushPromises();
    await nextTick();

    expect(processSpy).toHaveBeenCalledWith(fakeImg, 45);
    expect(wrapper.props('modelValue')).toBe(mockDataUrl(45));
    expect(wrapper.find('img[alt="Vista previa de firma procesada"]').exists()).toBe(true);
  });
});

describe('AuthorizationForm (correo del apoderado y desplegable de unidad)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('incluye campo correo del apoderado y desplegable con las 6 unidades oficiales', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.initialize({ search: '', repository: new LocalStorageDocumentRepository(new MemoryStorage()) });

    const wrapper = mount(AuthorizationForm, {
      global: { plugins: [pinia] },
    });

    const emailInput = wrapper.find('input[type="email"]');
    expect(emailInput.exists()).toBe(true);
    await emailInput.setValue('familia@correo.cl');
    expect(store.bundle.authorization.correoApoderado).toBe('familia@correo.cl');

    const unitSelect = wrapper.get('select');
    const optionValues = unitSelect
      .findAll('option')
      .map((opt) => opt.attributes('value'))
      .filter((val): val is string => Boolean(val));
    expect(optionValues).toEqual([...OFFICIAL_UNITS]);

    await unitSelect.setValue('AVANZADA');
    expect(store.bundle.authorization.unidadBeneficiario).toBe('AVANZADA');
    expect(store.bundle.medical.unidad).toBe('AVANZADA');
  });
});

describe('BookPreview (Hoja simple navegación ida/vuelta y gate + envío PDF)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('navega ida y vuelta entre las 5 hojas en vista de hoja simple', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.bundle = createSampleBundle(2026);
    store.setStep('preview');

    const wrapper = mount(BookPreview, {
      global: { plugins: [pinia] },
    });

    const indicator = () => wrapper.get('[data-testid="book-page-indicator"]').text();
    const prevBtn = () =>
      wrapper
        .findAll('button.preview-nav-btn')
        .find((b) => b.text().includes('Anterior'))!;
    const nextBtn = () =>
      wrapper
        .findAll('button.preview-nav-btn')
        .find((b) => b.text().includes('Siguiente'))!;

    expect(indicator()).toContain('Página 1 de 5');
    expect(prevBtn().attributes('disabled')).toBeDefined();
    expect(nextBtn().attributes('disabled')).toBeUndefined();

    // Avanza a página 2 y página 3
    await nextBtn().trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 2 de 5');
    expect(prevBtn().attributes('disabled')).toBeUndefined();

    await nextBtn().trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 3 de 5');

    // Retrocede a página 2
    await prevBtn().trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 2 de 5');

    // Salta directo a página 5 vía pestaña de páginas
    const tabs = wrapper.findAll('button.page-tab-btn');
    expect(tabs.length).toBe(5);
    await tabs[4]!.trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 5 de 5');
    expect(nextBtn().attributes('disabled')).toBeDefined();
  });

  it('bloquea el envío si el expediente está incompleto, omite botón Imprimir y permite saltar al campo faltante', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.bundle = createEmptyBundle(2026);
    store.setStep('preview');

    const buildSpy = vi.spyOn(pdfService, 'buildBundlePdfDocument');

    const wrapper = mount(BookPreview, {
      global: { plugins: [pinia] },
    });

    // El botón Imprimir y su texto no deben existir
    expect(wrapper.findAll('button').some((b) => b.text().includes('Imprimir'))).toBe(false);

    const sendBtn = wrapper.findAll('button').find((b) => b.text().includes('Enviar PDF'));
    expect(sendBtn).toBeDefined();

    await sendBtn!.trigger('click');
    await flushPromises();
    await nextTick();

    // El gate debe bloquear por completo la generación y envío
    expect(buildSpy).not.toHaveBeenCalled();

    const alert = wrapper.find('[role="alert"]');
    expect(alert.exists()).toBe(true);
    expect(alert.text()).toContain('Faltan datos obligatorios');
    expect(store.issues.length).toBeGreaterThan(0);

    // Pulsar "Completar" en el primer pendiente navega al paso correspondiente
    const jumpBtn = alert.find('button');
    expect(jumpBtn.exists()).toBe(true);
    await jumpBtn.trigger('click');
    expect(store.step).not.toBe('preview');
    expect(store.focusedIssueField).toBeTruthy();
  });

  it('envía el PDF, descarga copia de respaldo con nombre oficial, muestra confirmación sin folio y limpia el borrador', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const storage = new MemoryStorage();
    const repo = new LocalStorageDocumentRepository(storage);
    const store = useDocumentStore();
    store.initialize({ search: '', repository: repo });
    store.bundle = createSampleBundle(2026);
    await store.flushSave();
    expect(storage.getItem(STORAGE_KEY_V2)).not.toBeNull();
    store.setStep('preview');

    vi.spyOn(pdfService, 'buildBundlePdfDocument').mockResolvedValue({
      doc: {} as never,
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
      pageCount: 5,
      overflowWarnings: [],
    });
    const downloadSpy = vi.spyOn(pdfService, 'triggerPdfBytesDownload').mockImplementation(() => {});

    const submitMock = vi.fn<SubmissionService['submitPdfBundle']>().mockResolvedValue({
      ok: true,
      submissionId: 'sub-123',
      code: 'GSIH-0001',
      filename: 'GSIH-0001_Matias_Ignacio_Rojas_Fuentes.pdf',
      confirmationMessage: 'Recibidos los documentos GSIH-Matías Ignacio Rojas Fuentes',
      actionApplied: 'created',
      version: 1,
      submittedAt: '2026-12-10T22:00:00.000Z',
      emailSentToGuardian: true,
      unitCcCount: 2,
    } satisfies SubmissionReceipt);

    const fakeService: SubmissionService = {
      enabled: true,
      submitPdfBundle: submitMock,
    };

    const wrapper = mount(BookPreview, {
      props: { submissionClient: fakeService },
      global: { plugins: [pinia] },
    });

    const sendBtn = wrapper.findAll('button').find((b) => b.text().includes('Enviar PDF'));
    await sendBtn!.trigger('click');
    await flushPromises();
    await nextTick();

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(downloadSpy).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      'GSIH-0001_Matias_Ignacio_Rojas_Fuentes.pdf',
    );
    const headingText = wrapper.get('h1').text();
    expect(headingText).toBe('Recibidos los documentos GSIH-Matías Ignacio Rojas Fuentes');
    expect(headingText).not.toContain('0001');
    expect(wrapper.text().toLowerCase()).not.toContain('folio');
    expect(wrapper.text()).toContain('GSIH-0001_Matias_Ignacio_Rojas_Fuentes.pdf');
    expect(storage.getItem(STORAGE_KEY_V2)).toBeNull();
  });

  it('muestra confirmación Reemplazar vs Nueva versión cuando backend responde duplicado 409', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.bundle = createSampleBundle(2026);
    store.setStep('preview');

    vi.spyOn(pdfService, 'buildBundlePdfDocument').mockResolvedValue({
      doc: {} as never,
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
      pageCount: 5,
      overflowWarnings: [],
    });
    vi.spyOn(pdfService, 'triggerPdfBytesDownload').mockImplementation(() => {});

    const submitMock = vi
      .fn<SubmissionService['submitPdfBundle']>()
      .mockRejectedValueOnce(
        new DuplicateSubmissionError({
          message: 'Ya existe un expediente registrado.',
          beneficiaryName: 'Matías Ignacio Rojas Fuentes',
          beneficiaryRut: '24.618.305-8',
          previousSubmittedAt: '2026-12-09',
        }),
      )
      .mockResolvedValueOnce({
        ok: true,
        submissionId: 'sub-456',
        code: 'GSIH-0002',
        filename: 'GSIH-0001_Matias_Ignacio_Rojas_Fuentes-v2.pdf',
        confirmationMessage: 'Recibidos los documentos GSIH-Matías Ignacio Rojas Fuentes',
        actionApplied: 'new_version',
        version: 2,
        submittedAt: '2026-12-10T22:05:00.000Z',
        emailSentToGuardian: true,
      });

    const wrapper = mount(BookPreview, {
      props: { submissionClient: { enabled: true, submitPdfBundle: submitMock } },
      global: { plugins: [pinia] },
    });

    await wrapper.findAll('button').find((b) => b.text().includes('Enviar PDF'))!.trigger('click');
    await flushPromises();
    await nextTick();

    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain('Reemplazar archivo anterior');
    expect(dialog.text()).toContain('Guardar como nueva versión');

    await dialog
      .findAll('button')
      .find((b) => b.text().includes('Guardar como nueva versión'))!
      .trigger('click');
    await flushPromises();
    await nextTick();

    expect(submitMock).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ duplicateAction: 'new_version' }),
    );
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Recibidos los documentos GSIH-Matías Ignacio Rojas Fuentes');
  });

  it('ofrece respaldo local si el servidor aún no está configurado (API_NOT_CONFIGURED)', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.bundle = createSampleBundle(2026);
    store.setStep('preview');

    vi.spyOn(pdfService, 'buildBundlePdfDocument').mockResolvedValue({
      doc: {} as never,
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
      pageCount: 5,
      overflowWarnings: [],
    });
    const downloadSpy = vi.spyOn(pdfService, 'triggerPdfBytesDownload').mockImplementation(() => {});

    const wrapper = mount(BookPreview, {
      props: {
        submissionClient: {
          enabled: false,
          submitPdfBundle: vi
            .fn()
            .mockRejectedValue(new ApiError('Sin backend', 0, 'API_NOT_CONFIGURED')),
        },
      },
      global: { plugins: [pinia] },
    });

    await wrapper.findAll('button').find((b) => b.text().includes('Enviar PDF'))!.trigger('click');
    await flushPromises();
    await nextTick();

    const backupBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Descargar respaldo local'));
    expect(backupBtn).toBeDefined();
    await backupBtn!.trigger('click');
    expect(downloadSpy).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
    );
  });

  it('muestra miniaturas referenciales en Hoja 5 y agrega páginas anexas navegables (Página 6, 7...)', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const store = useDocumentStore();
    store.bundle = createSampleBundle(2026);
    store.addMedicalAttachments([
      {
        id: 'att-1',
        name: 'Receta_Inhalador.jpg',
        mimeType: 'image/jpeg',
        source: 'scan',
        createdAt: '2026-08-02T12:00:00.000Z',
        pageCount: 1,
        thumbnailDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        pageDataUrls: ['data:image/jpeg;base64,/9j/4AAQSkZJRg=='],
      },
      {
        id: 'att-2',
        name: 'Indicaciones.pdf',
        mimeType: 'application/pdf',
        source: 'upload',
        createdAt: '2026-08-02T12:05:00.000Z',
        pageCount: 2,
        thumbnailDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        pageDataUrls: [
          'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        ],
      },
    ]);
    store.setStep('preview');

    const wrapper = mount(BookPreview, {
      global: { plugins: [pinia] },
    });

    const indicator = () => wrapper.get('[data-testid="book-page-indicator"]').text();
    const tabs = wrapper.findAll('button.page-tab-btn');

    // 5 hojas base + 1 imagen + 2 páginas de PDF = 8 hojas navegables
    expect(tabs.length).toBe(8);
    expect(indicator()).toContain('Página 1 de 8');

    // Hoja 5 debe mostrar la miniatura referencial al costado de las instrucciones
    await tabs[4]!.trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 5 de 8');
    expect(wrapper.find('.closing-instructions-box--with-attachments').exists()).toBe(true);
    expect(wrapper.text()).toContain('2 anexos (Págs. 6–8)');

    // Página 6 corresponde al primer anexo médico
    await tabs[5]!.trigger('click');
    await nextTick();
    expect(indicator()).toContain('Página 6 de 8');
    expect(wrapper.text()).toContain('Receta_Inhalador.jpg');
  });
});
