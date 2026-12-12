import { createEmptyBundle, type DocumentBundle } from '../types/documents';
import { syncAuthorizationToMedical } from './documentLogic';

const STORAGE_KEY = 'gsidh_camp_documents_v1';

export function loadDraftBundle(): DocumentBundle {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyBundle();
    const parsed = JSON.parse(raw) as Partial<DocumentBundle>;
    const fallback = createEmptyBundle();
    const camp = { ...fallback.camp, ...(parsed.camp ?? {}) };
    const authorization = {
      ...fallback.authorization,
      ...(parsed.authorization ?? {}),
      contactosUrgencia: [
        {
          ...fallback.authorization.contactosUrgencia[0],
          ...(parsed.authorization?.contactosUrgencia?.[0] ?? {}),
        },
        {
          ...fallback.authorization.contactosUrgencia[1],
          ...(parsed.authorization?.contactosUrgencia?.[1] ?? {}),
        },
      ] as DocumentBundle['authorization']['contactosUrgencia'],
    };
    const rawMedical = {
      ...fallback.medical,
      ...(parsed.medical ?? {}),
      enfermedades: {
        ...fallback.medical.enfermedades,
        ...(parsed.medical?.enfermedades ?? {}),
      },
    };
    return {
      camp,
      authorization,
      medical: syncAuthorizationToMedical(authorization, rawMedical, camp.anio),
      authorizationSaved: Boolean(parsed.authorizationSaved),
      medicalSaved: Boolean(parsed.medicalSaved),
    };
  } catch {
    return createEmptyBundle();
  }
}

export function saveDraftBundle(bundle: DocumentBundle): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function clearDraftBundle(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors silently
  }
}
