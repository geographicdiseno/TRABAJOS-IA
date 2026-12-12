import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CAMP_DETAILS,
  DISEASE_ROWS,
  GROUP_INFO,
  OFFICIAL_UNITS,
  UNIDADES_SUGERIDAS,
  createDefaultCampDetails,
  getCurrentYear,
  normalizeUnitName,
} from '../domain/constants';
import {
  buildCalendarMonthGrid,
  calculateAgeFromBirthDate,
  clampCalendarMonth,
  combineTextAndDate,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  formatDisplayDate,
  formatShortDate,
  isEndDateOnOrAfterStartDate,
  isIsoDateWithinYearBounds,
  parseIsoDate,
  stepCalendarMonth,
} from '../domain/dateCalendar';
import { DOCUMENT_COPY } from '../domain/documentCopy';
import {
  buildStoredChilePhone,
  extractChilePhoneDigits,
  formatChilePhoneLocal,
  hasChilePhoneDigits,
  isValidChilePhone,
} from '../domain/phone';
import { cleanRut, computeRutVerifierDigit, formatRut, validateRut } from '../domain/rut';
import { createEmptyBundle, createSampleBundle } from '../domain/sampleBundle';
import {
  SAMPLE_SIGNATURE_DATA_URL,
  computeContainedSignatureSize,
  denormalizePoint,
  estimateBackgroundColor,
  findVisibleBounds,
  hasExistingTransparency,
  hasSignatureData,
  normalizePoint,
  removeSignatureBackground,
} from '../domain/signatureProcessor';
import {
  buildAuthorizationTitleFromCampName,
  buildAuthorizationTitleFromPlace,
  buildGuardianConfirmationMessage,
  buildPdfFilename,
  syncAuthorizationToMedical,
  updateCampDetailsWithSync,
} from '../domain/sync';
import {
  getBundleProgress,
  hasMedicalAlert,
  isValidEmail,
  validateAuthorization,
  validateCampDetails,
  validateFullBundle,
  validateMedicalRecord,
} from '../domain/validation';

function createSolidBuffer(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
    buf[i + 3] = a;
  }
  return buf;
}

function setPixel(
  buf: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  const idx = (y * width + x) * 4;
  buf[idx] = r;
  buf[idx + 1] = g;
  buf[idx + 2] = b;
  buf[idx + 3] = a;
}

describe('constants & documentCopy', () => {
  it('preserves all 6 official units, normalizes aliases, and keeps 18 diseases using † symbol', () => {
    expect(OFFICIAL_UNITS).toEqual([
      'MANADA',
      'GOLONDRINAS',
      'COMPAÑÍA',
      'TROPA',
      'AVANZADA',
      'CLAN',
    ]);
    expect(UNIDADES_SUGERIDAS).toEqual(OFFICIAL_UNITS);
    expect(normalizeUnitName('Bandada')).toBe('GOLONDRINAS');
    expect(normalizeUnitName('compañia')).toBe('COMPAÑÍA');
    expect(normalizeUnitName('tropa')).toBe('TROPA');
    expect(DISEASE_ROWS).toHaveLength(6);
    const flat = DISEASE_ROWS.flat();
    expect(flat).toHaveLength(18);
    expect(flat.some((d) => d.label.includes('*'))).toBe(false);
    expect(flat.filter((d) => d.requiresDetail).length).toBe(9);
  });

  it('uses plural Scouts name, uniform usted tone, and zero em-dashes in UI/legal copy', () => {
    const serialized = JSON.stringify({ GROUP_INFO, DOCUMENT_COPY });
    expect(serialized).not.toContain('—');
    expect(serialized).not.toContain('Guías y Scout ');
    expect(DOCUMENT_COPY.medical.questions.viajaraAntesCampamento).toBe(
      '¿Viajará antes del campamento?',
    );
    expect(DOCUMENT_COPY.medical.questions.viajaraAntesEspecifique).toContain('Especifique');
  });

  it('uses dynamic current year by default', () => {
    const year = getCurrentYear();
    const camp = createDefaultCampDetails();
    expect(camp.anio).toBe(String(year));
    expect(camp.fechaInicio).toBe(`${year}-08-07`);
    expect(camp.fechaTermino).toBe(`${year}-08-09`);
  });
});

describe('rut (Módulo 11)', () => {
  it('cleans and formats Chilean RUTs with max length 9', () => {
    expect(cleanRut('15.432.891-2')).toBe('154328912');
    expect(cleanRut('123456789012')).toBe('123456789');
    expect(formatRut('154328912')).toBe('15.432.891-2');
    expect(formatRut('10000013k')).toBe('10.000.013-K');
    expect(formatRut('24.618.305-8')).toBe('24.618.305-8');
    expect(formatRut('1')).toBe('1');
  });

  it('computes and validates real Chilean Module 11 verifier digits (0, K, 1-9)', () => {
    expect(computeRutVerifierDigit('15432891')).toBe('2');
    expect(computeRutVerifierDigit('24618305')).toBe('8');
    expect(computeRutVerifierDigit('10000013')).toBe('K');
    expect(computeRutVerifierDigit('10000004')).toBe('0');
    expect(computeRutVerifierDigit('11111111')).toBe('1');

    expect(validateRut('15.432.891-2')).toBe(true);
    expect(validateRut('246183058')).toBe(true);
    expect(validateRut('10.000.013-k')).toBe(true);
    expect(validateRut('10.000.004-0')).toBe(true);
    expect(validateRut('7.654.321-6')).toBe(true);

    // Invalid verifier digits, too short, too long, malformed
    expect(validateRut('15.432.891-4')).toBe(false);
    expect(validateRut('24.618.305-2')).toBe(false);
    expect(validateRut('1')).toBe(false);
    expect(validateRut('12345-6')).toBe(false);
    expect(validateRut('00.000.000-0')).toBe(false);
    expect(validateRut('123.456.789-0')).toBe(false);
    expect(validateRut('abc')).toBe(false);
    expect(validateRut('')).toBe(false);
  });
});

describe('phone (estricto 9 dígitos chilenos)', () => {
  it('strips non-digits, keeps +56 fixed, and formats subscriber digits', () => {
    expect(extractChilePhoneDigits('+56 9 8412 3390')).toBe('984123390');
    expect(extractChilePhoneDigits('abc98412def3390999')).toBe('984123390');
    expect(extractChilePhoneDigits('56984123390')).toBe('984123390');
    expect(extractChilePhoneDigits('+56 ')).toBe('');
    expect(formatChilePhoneLocal('984123390')).toBe('9 8412 3390');
    expect(formatChilePhoneLocal('984')).toBe('9 84');
    expect(buildStoredChilePhone('984123390')).toBe('+56 9 8412 3390');
    expect(buildStoredChilePhone('')).toBe('');
    expect(hasChilePhoneDigits('+56 ')).toBe(false);
    expect(hasChilePhoneDigits('+56 9 1234 5678')).toBe(true);
  });

  it('strictly validates 9 non-zero Chilean subscriber digits', () => {
    expect(isValidChilePhone('+56 9 8412 3390')).toBe(true);
    expect(isValidChilePhone('+56 2 2345 6789')).toBe(true);
    expect(isValidChilePhone('984123390')).toBe(true);
    expect(isValidChilePhone('+56 9')).toBe(false);
    expect(isValidChilePhone('+56 9 8412 339')).toBe(false);
    expect(isValidChilePhone('+56 0 0000 0000')).toBe(false);
    expect(isValidChilePhone('')).toBe(false);
  });
});

describe('dateCalendar (strict dates, leap years, age, grid clamp)', () => {
  it('validates real Gregorian dates and rejects impossible dates', () => {
    expect(parseIsoDate('2026-08-07')).toEqual({ year: 2026, month: 8, day: 7 });
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });

    expect(parseIsoDate('2026-02-31')).toBeNull();
    expect(parseIsoDate('2025-02-29')).toBeNull();
    expect(parseIsoDate('2026-04-31')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('07 Agosto 2026')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
  });

  it('calculates exact completed years and returns empty string when cleared or invalid', () => {
    const ref = new Date(2026, 7, 7);
    expect(calculateAgeFromBirthDate('2013-05-14', ref)).toBe('13');
    expect(calculateAgeFromBirthDate('2013-11-20', ref)).toBe('12');
    expect(calculateAgeFromBirthDate('', ref)).toBe('');
    expect(calculateAgeFromBirthDate('2025-02-29', ref)).toBe('');
    expect(calculateAgeFromBirthDate('invalid', ref)).toBe('');
  });

  it('checks end date >= start date', () => {
    expect(isEndDateOnOrAfterStartDate('2026-08-07', '2026-08-09')).toBe(true);
    expect(isEndDateOnOrAfterStartDate('2026-08-07', '2026-08-07')).toBe(true);
    expect(isEndDateOnOrAfterStartDate('2026-08-09', '2026-08-07')).toBe(false);
    expect(isEndDateOnOrAfterStartDate('', '2026-08-07')).toBe(true);
  });

  it('formats Spanish dates cleanly and preserves legacy text', () => {
    expect(formatShortDate('2026-08-07')).toBe('07/08/2026');
    expect(formatDisplayDate('2013-05-14')).toBe('14/05/2013');
    expect(formatDisplayDate('')).toBe('');
    expect(formatCampDate('2026-08-07')).toBe('07 Agosto 2026');
    expect(formatDayMonthEs('2026-08-02')).toBe('02 de Agosto');
    expect(extractYearFromDate('2026-08-02', '2025')).toBe('2026');
    expect(extractYearFromDate('02 de Agosto', '2026')).toBe('2026');
    expect(formatCampDate('Por confirmar')).toBe('Por confirmar');
    expect(combineTextAndDate('Argentina', '2026-01-15')).toBe('Argentina (15/01/2026)');
    expect(combineTextAndDate('Perú', '')).toBe('Perú');
    expect(combineTextAndDate('', '2026-01-15')).toBe('15/01/2026');
  });

  it('builds a 42-cell Monday-first grid and clamps strictly within [minYear, maxYear]', () => {
    const grid = buildCalendarMonthGrid(2026, 8, { minYear: 2020, maxYear: 2030 });
    expect(grid).toHaveLength(42);
    expect(grid[0]).toEqual({ iso: '2026-07-27', day: 27, inMonth: false, disabled: false });
    expect(grid[5]).toEqual({ iso: '2026-08-01', day: 1, inMonth: true, disabled: false });
    expect(grid[35]).toEqual({ iso: '2026-08-31', day: 31, inMonth: true, disabled: false });
    expect(grid[36]).toEqual({ iso: '2026-09-01', day: 1, inMonth: false, disabled: false });

    // Strict clamp without wrapping Jan(minYear) -> Dec(minYear)
    expect(stepCalendarMonth(2020, 1, -1, 2020, 2030)).toEqual({ year: 2020, month: 1 });
    expect(stepCalendarMonth(2030, 12, 1, 2020, 2030)).toEqual({ year: 2030, month: 12 });
    expect(clampCalendarMonth(1999, 6, 2020, 2030)).toEqual({ year: 2020, month: 1 });
    expect(clampCalendarMonth(2050, 3, 2020, 2030)).toEqual({ year: 2030, month: 12 });
    expect(isIsoDateWithinYearBounds('2019-12-31', 2020, 2030)).toBe(false);
    expect(isIsoDateWithinYearBounds('2020-01-01', 2020, 2030)).toBe(true);

    // Leading days before minYear are marked disabled
    const edgeGrid = buildCalendarMonthGrid(2020, 1, { minYear: 2020, maxYear: 2030 });
    expect(edgeGrid[0].iso.startsWith('2019-')).toBe(true);
    expect(edgeGrid[0].disabled).toBe(true);
  });
});

describe('sync & filename helpers', () => {
  it('mirrors beneficiary, contacts, apoderado, and date from authorization to medical', () => {
    const bundle = createEmptyBundle(2026);
    bundle.authorization.fechaTexto = '2026-08-10';
    bundle.authorization.nombreApoderado = 'Ana Torres';
    bundle.authorization.rutApoderado = '15.432.891-2';
    bundle.authorization.nombreBeneficiario = 'Lucas Pérez';
    bundle.authorization.rutBeneficiario = '24.618.305-8';
    bundle.authorization.unidadBeneficiario = 'tropa';
    bundle.authorization.contactosUrgencia[0] = {
      nombre: 'Ana Torres',
      parentesco: 'Madre',
      telefono: '+56 9 1111 2222',
    };

    const synced = syncAuthorizationToMedical(bundle.authorization, bundle.medical, '2026');
    expect(synced.nombreCompleto).toBe('Lucas Pérez');
    expect(synced.rut).toBe('24.618.305-8');
    expect(synced.unidad).toBe('TROPA');
    expect(synced.emergencia1NombreParentesco).toBe('Ana Torres (Madre)');
    expect(synced.emergencia1Telefono).toBe('+56 9 1111 2222');
    expect(synced.apoderadoFirmaNombreRut).toBe('Ana Torres · 15.432.891-2');
    expect(synced.fechaFirmaDia).toBe('10');
    expect(synced.fechaFirmaMes).toBe('08');
    expect(synced.fechaFirmaAnio).toBe('2026');
  });

  it('updates camp authorization title and year automatically unless user entered a custom title', () => {
    const initial = { ...DEFAULT_CAMP_DETAILS };
    const cleared = updateCampDetailsWithSync(initial, 'lugarCampamento', '');
    expect(cleared.tituloAutorizacion).toBe('Autorización Campamento');

    const picarquin = updateCampDetailsWithSync(
      cleared,
      'lugarCampamento',
      'Parque Picarquín, Mostazal',
    );
    expect(picarquin.tituloAutorizacion).toBe(
      'Autorización Campamento · Parque Picarquín, Mostazal',
    );

    const withPrefix = updateCampDetailsWithSync(
      picarquin,
      'lugarCampamento',
      'Campamento Cajón del Maipo',
    );
    expect(withPrefix.tituloAutorizacion).toBe('Autorización Campamento Cajón del Maipo');

    const custom = updateCampDetailsWithSync(
      picarquin,
      'tituloAutorizacion',
      'Autorización Salida Especial',
    );
    const afterPlace = updateCampDetailsWithSync(custom, 'lugarCampamento', 'Melipilla');
    expect(afterPlace.tituloAutorizacion).toBe('Autorización Salida Especial');

    const yearSynced = updateCampDetailsWithSync(initial, 'fechaInicio', '2028-07-15');
    expect(yearSynced.anio).toBe('2028');

    expect(buildAuthorizationTitleFromPlace('Olmué')).toBe('Autorización Campamento · Olmué');
    expect(buildAuthorizationTitleFromCampName('Campamento Verano')).toBe(
      'Autorización Campamento Verano',
    );
  });

  it('builds ASCII-safe GSIH PDF filenames and guardian confirmation messages without folio', () => {
    expect(buildPdfFilename('Matías José Ñuñez')).toBe('GSIH_Matias_Jose_Nunez.pdf');
    expect(buildPdfFilename('Matías José Ñuñez', 'GSIH-0001')).toBe(
      'GSIH-0001_Matias_Jose_Nunez.pdf',
    );
    expect(buildPdfFilename('')).toBe('GSIH_Beneficiario.pdf');

    const msg = buildGuardianConfirmationMessage('Sofía Antonia Rojas');
    expect(msg).toBe('Recibidos los documentos GSIH-Sofía Antonia Rojas');
    expect(msg.toLowerCase()).not.toContain('folio');
    expect(/\d/.test(msg)).toBe(false);
  });
});

describe('validation (Step 1, Step 2 conditionals with sheetId, camp dates, full gate)', () => {
  it('validates camp start/end date order', () => {
    const camp = createDefaultCampDetails(2026);
    expect(validateCampDetails(camp).valid).toBe(true);

    const reversed = { ...camp, fechaInicio: '2026-08-10', fechaTermino: '2026-08-08' };
    const res = validateCampDetails(reversed);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.field === 'fechaTermino')).toBe(true);
  });

  it('validates Authorization with RUTs, guardian email, official unit, 9-digit phones, and signature', () => {
    expect(isValidEmail('apoderado@correo.cl')).toBe(true);
    expect(isValidEmail('sin-arroba')).toBe(false);
    expect(isValidEmail('con espacios@correo.cl')).toBe(false);

    const empty = createEmptyBundle(2026);
    const resEmpty = validateAuthorization(empty.authorization);
    expect(resEmpty.valid).toBe(false);
    expect(resEmpty.issues.map((i) => i.field)).toEqual(
      expect.arrayContaining([
        'nombreApoderado',
        'rutApoderado',
        'correoApoderado',
        'nombreBeneficiario',
        'rutBeneficiario',
        'unidadBeneficiario',
        'contactoUrgencia1Nombre',
        'contactoUrgencia1Telefono',
        'firmaApoderado',
      ]),
    );

    // Invalid RUTs, invalid email, unknown unit and short phone fail
    empty.authorization.nombreApoderado = 'Carolina Fuentes';
    empty.authorization.rutApoderado = '15.432.891-4'; // wrong DV
    empty.authorization.correoApoderado = 'correo-invalido';
    empty.authorization.nombreBeneficiario = 'Matías Rojas';
    empty.authorization.rutBeneficiario = '24.618.305-2'; // wrong DV
    empty.authorization.unidadBeneficiario = 'OTRA_NO_OFICIAL';
    empty.authorization.contactosUrgencia[0] = {
      nombre: 'Carolina Fuentes',
      parentesco: 'Madre',
      telefono: '+56 9 84', // too short
    };
    empty.authorization.firmaApoderadoDataUrl = 'data:image/png;base64,' + 'A'.repeat(64);

    const resInvalid = validateAuthorization(empty.authorization);
    expect(resInvalid.valid).toBe(false);
    expect(resInvalid.issues.map((i) => i.field)).toEqual([
      'rutApoderado',
      'correoApoderado',
      'rutBeneficiario',
      'unidadBeneficiario',
      'contactoUrgencia1Telefono',
    ]);

    // Fix primary fields + test partial Contact 2 warning
    empty.authorization.rutApoderado = '15.432.891-2';
    empty.authorization.correoApoderado = 'carolina@correo.cl';
    empty.authorization.rutBeneficiario = '24.618.305-8';
    empty.authorization.unidadBeneficiario = 'COMPAÑÍA';
    empty.authorization.contactosUrgencia[0].telefono = '+56 9 8412 3390';
    empty.authorization.contactosUrgencia[1] = {
      nombre: 'Rodrigo Rojas',
      parentesco: 'Padre',
      telefono: '+56 9 123',
    };
    const resPartialC2 = validateAuthorization(empty.authorization);
    expect(resPartialC2.valid).toBe(false);
    expect(resPartialC2.issues).toHaveLength(1);
    expect(resPartialC2.issues[0].field).toBe('contactoUrgencia2Telefono');

    // Clear Contact 2 completely -> valid
    empty.authorization.contactosUrgencia[1] = { nombre: '', parentesco: '', telefono: '' };
    expect(validateAuthorization(empty.authorization).valid).toBe(true);

    // Future HTTPS signature URL accepted
    empty.authorization.firmaApoderadoDataUrl = 'https://cdn.gsidh.cl/signatures/sig-123.png';
    expect(validateAuthorization(empty.authorization).valid).toBe(true);
  });

  it('validates Medical Record mandatory & conditional rules across Hojas 1-4 and computes Alerta médica', () => {
    const bundle = createEmptyBundle(2026);
    expect(hasMedicalAlert(bundle.medical)).toBe(false);

    const baseRes = validateMedicalRecord(bundle.medical);
    expect(baseRes.valid).toBe(false);
    expect(baseRes.issues.find((i) => i.field === 'prevision')?.sheetId).toBe(1);
    expect(baseRes.issues.find((i) => i.field === 'declaracionFidelidad')?.sheetId).toBe(4);

    // Enable conditionals across all 4 sheets
    bundle.medical.prevision = 'Otro';
    bundle.medical.alergias = 'Si';
    expect(hasMedicalAlert(bundle.medical)).toBe(true);
    bundle.medical.intoleranciaAlimentaria = 'Si';
    bundle.medical.diagnosticoSaludMental = 'Si';
    bundle.medical.haEstadoHospitalizado = 'Si';
    bundle.medical.enfermedades.diabetes = true; // marked with †
    bundle.medical.enfermedadUltimasDosSemanas = 'Si';
    bundle.medical.contactoInfectocontagioso = 'Si';
    bundle.medical.viajoExtranjero = 'Si';
    bundle.medical.viajaraAntesCampamento = 'Si';
    bundle.medical.declaracionFidelidad = true;

    const condRes = validateMedicalRecord(bundle.medical);
    expect(condRes.valid).toBe(false);
    expect(condRes.issues.find((i) => i.field === 'previsionOtroEspecifique')?.sheetId).toBe(1);
    expect(condRes.issues.find((i) => i.field === 'alergiasEspecifique')?.sheetId).toBe(1);
    expect(condRes.issues.find((i) => i.field === 'intoleranciaEspecifique')?.sheetId).toBe(1);
    expect(
      condRes.issues.find((i) => i.field === 'diagnosticoSaludMentalEspecifique')?.sheetId,
    ).toBe(1);
    expect(condRes.issues.find((i) => i.field === 'hospitalizacionCausa')?.sheetId).toBe(2);
    expect(condRes.issues.find((i) => i.field === 'enfermedadesEspecifique')?.sheetId).toBe(2);
    expect(condRes.issues.find((i) => i.field === 'ultimasDosSemanasEspecifique')?.sheetId).toBe(
      2,
    );
    expect(
      condRes.issues.find((i) => i.field === 'contactoInfectocontagiosoCual')?.sheetId,
    ).toBe(3);
    expect(condRes.issues.find((i) => i.field === 'viajoExtranjeroPaisFecha')?.sheetId).toBe(3);
    expect(condRes.issues.find((i) => i.field === 'viajaraAntesEspecifique')?.sheetId).toBe(3);
  });

  it('sampleBundle passes validateFullBundle and getBundleProgress completely', () => {
    const sample = createSampleBundle(2026);
    const full = validateFullBundle(sample);
    expect(full.issues).toEqual([]);
    expect(full.valid).toBe(true);

    const progress = getBundleProgress(sample);
    expect(progress.authReady).toBe(true);
    expect(progress.medicalReady).toBe(true);
    expect(progress.campValid).toBe(true);
    expect(progress.fullReady).toBe(true);
  });
});

describe('signatureProcessor', () => {
  it('detects existing transparency vs opaque paper photo', () => {
    const transparentPng = createSolidBuffer(20, 10, 0, 0, 0, 0);
    for (let x = 5; x <= 14; x += 1) {
      setPixel(transparentPng, 20, x, 5, 20, 20, 25, 255);
    }
    expect(hasExistingTransparency(transparentPng, 20, 10)).toBe(true);

    const opaquePhoto = createSolidBuffer(20, 10, 248, 245, 240, 255);
    for (let x = 5; x <= 14; x += 1) {
      setPixel(opaquePhoto, 20, x, 5, 20, 30, 80, 255);
    }
    expect(hasExistingTransparency(opaquePhoto, 20, 10)).toBe(false);
  });

  it('estimates light paper background even with dark edge smudge', () => {
    const buf = createSolidBuffer(20, 10, 245, 240, 232, 255);
    setPixel(buf, 20, 0, 0, 15, 15, 15, 255);
    setPixel(buf, 20, 1, 0, 15, 15, 15, 255);
    const bg = estimateBackgroundColor(buf, 20, 10);
    expect(bg).toEqual({ r: 245, g: 240, b: 232 });
  });

  it('removes paper background while preserving dark/blue pen ink and computes tight bounds', () => {
    const w = 24;
    const h = 12;
    const buf = createSolidBuffer(w, h, 246, 242, 234, 255);

    for (let x = 6; x <= 10; x += 1) {
      setPixel(buf, w, x, 5, 20, 20, 22, 255);
    }
    for (let x = 12; x <= 16; x += 1) {
      setPixel(buf, w, x, 6, 28, 65, 150, 255);
    }

    const cleaned = removeSignatureBackground(buf, w, h, 55);
    expect(cleaned[3]).toBe(0);
    expect(cleaned[(5 * w + 8) * 4 + 3]).toBe(255);
    expect(cleaned[(6 * w + 14) * 4 + 3]).toBe(255);

    const bounds = findVisibleBounds(cleaned, w, h);
    expect(bounds).not.toBeNull();
    expect(bounds?.minX).toBe(6);
    expect(bounds?.maxX).toBe(16);
    expect(bounds?.minY).toBe(5);
    expect(bounds?.maxY).toBe(6);
  });

  it('computes contained dimensions, normalized strokes 0..1, and validates signature URLs', () => {
    expect(computeContainedSignatureSize(400, 100, 68, 22)).toEqual({ width: 68, height: 17 });
    expect(computeContainedSignatureSize(100, 100, 68, 22)).toEqual({ width: 22, height: 22 });

    const norm = normalizePoint(150, 50, 300, 100);
    expect(norm).toEqual({ x: 0.5, y: 0.5 });
    expect(denormalizePoint(norm, 600, 200)).toEqual({ x: 300, y: 100 });
    expect(normalizePoint(-10, 500, 300, 100)).toEqual({ x: 0, y: 1 });

    expect(hasSignatureData('')).toBe(false);
    expect(hasSignatureData('   ')).toBe(false);
    expect(hasSignatureData('data:image/png;base64,abc')).toBe(false);
    expect(hasSignatureData(SAMPLE_SIGNATURE_DATA_URL)).toBe(true);
    expect(hasSignatureData('data:image/png;base64,' + 'A'.repeat(60))).toBe(true);
    expect(hasSignatureData('https://files.gsidh.cl/firmas/apoderado.png')).toBe(true);
  });
});
