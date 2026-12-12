import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSampleBundle } from '../domain/sampleBundle';
import {
  LEGACY_STORAGE_KEY_V1,
  LocalStorageDocumentRepository,
  STORAGE_KEY_V2,
  normalizeAndMigrateBundle,
} from '../services/localStorageRepository';
import { useDocumentStore } from '../stores/useDocumentStore';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  throwQuotaOnSet = false;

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
    if (this.throwQuotaOnSet) {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    }
    this.map.set(key, value);
  }
}

describe('LocalStorageDocumentRepository', () => {
  let memoryStorage: MemoryStorage;
  let repo: LocalStorageDocumentRepository;

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    repo = new LocalStorageDocumentRepository(memoryStorage);
  });

  it('migrates legacy v1 draft to v2, strips dead fields, re-syncs medical, and preserves v1 backup', () => {
    const legacyV1 = {
      camp: {
        nombreCampamento: 'Campamento Invierno 2026',
        anio: '2026',
        confirmado: true,
      },
      authorization: {
        ciudad: 'Santiago',
        fechaTexto: '2026-08-05',
        nombreApoderado: 'María Paz Vega',
        rutApoderado: '15.432.891-2',
        nombreBeneficiario: 'Tomás Vega',
        rutBeneficiario: '24.618.305-8',
        contactosUrgencia: [
          { nombre: 'María Paz Vega', parentesco: 'Madre', telefono: '+56 9 8412 3390' },
          { nombre: '', parentesco: '', telefono: '' },
        ],
        firmaApoderadoDataUrl: 'data:image/png;base64,' + 'B'.repeat(60),
      },
      medical: {
        unidad: 'Manada',
        prevision: 'Fonasa',
        enfermedades: { asma: true },
        declaracionFidelidad: true,
        dirigenteResponsable: 'Campo muerto heredado',
      },
      authorizationSaved: true,
      medicalSaved: true,
    };

    memoryStorage.setItem(LEGACY_STORAGE_KEY_V1, JSON.stringify(legacyV1));

    const migrated = repo.loadDraftSync();
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.campId).toBeNull();
    expect(migrated.submissionId).toBeNull();
    expect(migrated.camp.confirmado).toBe(true);
    expect(migrated.medical.nombreCompleto).toBe('Tomás Vega');
    expect(migrated.medical.rut).toBe('24.618.305-8');
    expect(migrated.authorization.unidadBeneficiario).toBe('MANADA');
    expect(migrated.medical.unidad).toBe('MANADA');
    expect(migrated.medical.emergencia1NombreParentesco).toBe('María Paz Vega (Madre)');
    expect(migrated.medical.fechaFirmaDia).toBe('05');
    expect(migrated.medical.fechaFirmaMes).toBe('08');
    expect(migrated.medical.enfermedades.asma).toBe(true);
    expect(migrated.medical.enfermedades.diabetes).toBe(false);
    expect('dirigenteResponsable' in migrated.medical).toBe(false);
    expect('authorizationSaved' in migrated).toBe(false);
    expect('medicalSaved' in migrated).toBe(false);

    // Persisted into v2 while preserving v1 untouched for backup app
    expect(memoryStorage.getItem(STORAGE_KEY_V2)).not.toBeNull();
    expect(memoryStorage.getItem(LEGACY_STORAGE_KEY_V1)).not.toBeNull();
  });

  it('recovers gracefully from corrupt JSON without throwing', () => {
    memoryStorage.setItem(STORAGE_KEY_V2, '{corrupt json!!!');
    const recovered = repo.loadDraftSync();
    expect(recovered.schemaVersion).toBe(2);
    expect(recovered.authorization.nombreApoderado).toBe('');
    expect(recovered.medical.enfermedades.asma).toBe(false);
  });

  it('detects QuotaExceededError on saveDraft', () => {
    memoryStorage.throwQuotaOnSet = true;
    const result = repo.saveDraftSync(createSampleBundle());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('quota_exceeded');
    }
  });

  it('normalizes non-object raw payloads safely', () => {
    const normalized = normalizeAndMigrateBundle(null);
    expect(normalized.schemaVersion).toBe(2);
  });
});

describe('useDocumentStore (Pinia)', () => {
  let memoryStorage: MemoryStorage;
  let repo: LocalStorageDocumentRepository;

  beforeEach(() => {
    setActivePinia(createPinia());
    memoryStorage = new MemoryStorage();
    repo = new LocalStorageDocumentRepository(memoryStorage);
  });

  it('isolates ?demo=1 in memory without overwriting an existing saved localStorage draft', async () => {
    const realDraft = createSampleBundle(2026);
    realDraft.authorization.nombreApoderado = 'Apoderado Real Guardado';
    repo.saveDraftSync(realDraft);

    const store = useDocumentStore();
    store.initialize({ search: '?demo=1&autostart=preview', repository: repo });

    expect(store.isDemoMode).toBe(true);
    expect(store.saveStatus).toBe('demo_mode');
    expect(store.step).toBe('preview');
    expect(store.bundle.authorization.nombreApoderado).toBe('Carolina Andrea Fuentes Soto');

    // Editing in demo mode must NOT overwrite localStorage
    store.updateAuthorization('nombreApoderado', 'Cambio temporal en demo');
    await store.flushSave();

    const persisted = repo.loadDraftSync();
    expect(persisted.authorization.nombreApoderado).toBe('Apoderado Real Guardado');
  });

  it('supports ?autostart=medical and granular error clearing per field', () => {
    const store = useDocumentStore();
    store.initialize({ search: '?autostart=medical', repository: repo });
    expect(store.step).toBe('medical');

    const res = store.validateAll();
    expect(res.valid).toBe(false);
    const initialCount = store.issues.length;
    expect(store.hasFieldIssue('nombreApoderado')).toBe(true);
    expect(store.hasFieldIssue('rutApoderado')).toBe(true);
    expect(store.hasFieldIssue('correoApoderado')).toBe(true);
    expect(store.hasFieldIssue('unidadBeneficiario')).toBe(true);

    // Editing ONLY nombreApoderado clears ONLY nombreApoderado
    store.updateAuthorization('nombreApoderado', 'Ana Pérez');
    expect(store.hasFieldIssue('nombreApoderado')).toBe(false);
    expect(store.hasFieldIssue('rutApoderado')).toBe(true);
    expect(store.hasFieldIssue('unidadBeneficiario')).toBe(true);
    expect(store.issues.length).toBe(initialCount - 1);
  });

  it('jumps directly to a medical issue sheetId and resets edad when clearing fechaNacimiento', () => {
    const store = useDocumentStore();
    store.initialize({ search: '', repository: repo });

    store.updateMedical('fechaNacimiento', '2014-05-10');
    expect(store.bundle.medical.edad).not.toBe('');

    store.updateMedical('fechaNacimiento', '');
    expect(store.bundle.medical.edad).toBe('');

    store.validateStep('medical');
    const fidelityIssue = store.getFieldIssue('declaracionFidelidad');
    expect(fidelityIssue).toBeDefined();
    expect(fidelityIssue?.sheetId).toBe(4);

    if (fidelityIssue) {
      store.jumpToIssue(fidelityIssue);
    }
    expect(store.step).toBe('medical');
    expect(store.activeMedicalSheet).toBe(4);
    expect(store.focusedIssueField).toBe('declaracionFidelidad');
  });

  it('reports quota_error status when repository hits QuotaExceededError', async () => {
    vi.useFakeTimers();
    try {
      const store = useDocumentStore();
      store.initialize({ search: '', repository: repo });
      memoryStorage.throwQuotaOnSet = true;

      store.updateAuthorization('nombreApoderado', 'Prueba Cuota');
      expect(store.saveStatus).toBe('saving');

      vi.advanceTimersByTime(450);
      await Promise.resolve();
      expect(store.saveStatus).toBe('quota_error');
    } finally {
      vi.useRealTimers();
    }
  });
});
