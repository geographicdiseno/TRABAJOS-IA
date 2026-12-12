import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyBundle, DEFAULT_CAMP_DETAILS } from '../types/documents';
import {
  buildAuthorizationTitleFromPlace,
  buildPdfFilename,
  buildStoredChilePhone,
  calculateAgeFromBirthDate,
  extractChilePhoneDigits,
  formatChilePhoneLocal,
  formatDisplayDate,
  formatRut,
  hasChilePhoneDigits,
  syncAuthorizationToMedical,
  updateCampDetailsWithSync,
  validateAuthorization,
  validateMedicalRecord,
} from './documentLogic';

test('formatRut formats numeric Chilean RUTs with dots and verifier digit', () => {
  assert.equal(formatRut('154328914'), '15.432.891-4');
  assert.equal(formatRut('9876543k'), '9.876.543-K');
  assert.equal(formatRut('24.618.305-2'), '24.618.305-2');
  assert.equal(formatRut('1'), '1');
});

test('calculateAgeFromBirthDate calculates exact completed years', () => {
  const ref = new Date(2026, 7, 7); // 7 Aug 2026
  assert.equal(calculateAgeFromBirthDate('2013-05-14', ref), '13');
  assert.equal(calculateAgeFromBirthDate('2013-11-20', ref), '12');
  assert.equal(calculateAgeFromBirthDate('', ref), '');
  assert.equal(calculateAgeFromBirthDate('invalid', ref), '');
});

test('syncAuthorizationToMedical mirrors beneficiary, contacts, apoderado, and date from authorization', () => {
  const bundle = createEmptyBundle();
  bundle.authorization.fechaTexto = '2026-08-10';
  bundle.authorization.nombreApoderado = 'Ana Torres';
  bundle.authorization.rutApoderado = '12.345.678-9';
  bundle.authorization.nombreBeneficiario = 'Lucas Pérez';
  bundle.authorization.rutBeneficiario = '23.111.222-3';
  bundle.authorization.contactosUrgencia[0] = {
    nombre: 'Ana Torres',
    parentesco: 'Madre',
    telefono: '+56 9 1111 2222',
  };

  const synced = syncAuthorizationToMedical(bundle.authorization, bundle.medical);
  assert.equal(synced.nombreCompleto, 'Lucas Pérez');
  assert.equal(synced.rut, '23.111.222-3');
  assert.equal(synced.emergencia1NombreParentesco, 'Ana Torres (Madre)');
  assert.equal(synced.emergencia1Telefono, '+56 9 1111 2222');
  assert.equal(synced.apoderadoFirmaNombreRut, 'Ana Torres — 12.345.678-9');
  assert.equal(synced.fechaFirmaDia, '10');
  assert.equal(synced.fechaFirmaMes, '08');
  assert.equal(synced.fechaFirmaAnio, '2026');

  // Updating authorization updates medical mirror immediately
  const updatedAuth = {
    ...bundle.authorization,
    nombreBeneficiario: 'Lucas Alonso Pérez',
    contactosUrgencia: [
      { nombre: 'Ana Torres', parentesco: 'Madre', telefono: '+56 9 9999 0000' },
      { nombre: '', parentesco: '', telefono: '' },
    ] as [
      { nombre: string; parentesco: string; telefono: string },
      { nombre: string; parentesco: string; telefono: string },
    ],
  };
  const resynced = syncAuthorizationToMedical(updatedAuth, synced);
  assert.equal(resynced.nombreCompleto, 'Lucas Alonso Pérez');
  assert.equal(resynced.emergencia1Telefono, '+56 9 9999 0000');
});

test('validateAuthorization requires apoderado, beneficiario, primary emergency contact, and signature', () => {
  const empty = createEmptyBundle();
  const resEmpty = validateAuthorization(empty.authorization);
  assert.equal(resEmpty.valid, false);
  assert.equal(resEmpty.issues.length, 6);
  assert.equal(
    resEmpty.issues.some((item) => item.field === 'firmaApoderado'),
    true
  );

  empty.authorization.nombreApoderado = 'Carolina Fuentes';
  empty.authorization.rutApoderado = '15.432.891-4';
  empty.authorization.nombreBeneficiario = 'Matías Rojas';
  empty.authorization.rutBeneficiario = '24.618.305-2';
  empty.authorization.contactosUrgencia[0] = {
    nombre: 'Carolina Fuentes',
    parentesco: 'Madre',
    telefono: '+56 9 8412 3390',
  };

  // Still invalid without signature
  const resNoSig = validateAuthorization(empty.authorization);
  assert.equal(resNoSig.valid, false);
  assert.equal(resNoSig.issues.length, 1);
  assert.equal(resNoSig.issues[0].field, 'firmaApoderado');

  empty.authorization.firmaApoderadoDataUrl = 'data:image/png;base64,' + 'A'.repeat(64);
  const resFilled = validateAuthorization(empty.authorization);
  assert.equal(resFilled.valid, true);
  assert.equal(resFilled.issues.length, 0);
});

test('validateMedicalRecord validates medical-specific fields (unit, prevision, fidelity box)', () => {
  const bundle = createEmptyBundle();
  assert.equal(validateMedicalRecord(bundle.medical).valid, false);
  assert.equal(validateMedicalRecord(bundle.medical).issues.length, 3);

  bundle.medical.unidad = 'Tropa';
  bundle.medical.prevision = 'Fonasa';
  bundle.medical.declaracionFidelidad = true;
  assert.equal(validateMedicalRecord(bundle.medical).valid, true);
});

test('buildPdfFilename strips diacritics and generates safe filename', () => {
  assert.equal(
    buildPdfFilename('Matías José Ñuñez'),
    'Autorizacion_y_Ficha_Medica_Matias_Jose_Nunez_2026.pdf'
  );
  assert.equal(
    buildPdfFilename(''),
    'Autorizacion_y_Ficha_Medica_GSIDH_2026.pdf'
  );
});

test('formatDisplayDate converts ISO dates to DD/MM/YYYY', () => {
  assert.equal(formatDisplayDate('2013-05-14'), '14/05/2013');
  assert.equal(formatDisplayDate(''), '');
});

test('updateCampDetailsWithSync updates authorization title automatically when changing camp place', () => {
  const initial = { ...DEFAULT_CAMP_DETAILS };
  const cleared = updateCampDetailsWithSync(initial, 'lugarCampamento', '');
  assert.equal(cleared.tituloAutorizacion, 'Autorización Campamento');

  const picarquin = updateCampDetailsWithSync(cleared, 'lugarCampamento', 'Parque Picarquín, Mostazal');
  assert.equal(picarquin.tituloAutorizacion, 'Autorización Campamento — Parque Picarquín, Mostazal');

  const tabo = updateCampDetailsWithSync(picarquin, 'lugarCampamento', 'El Tabo, V Región');
  assert.equal(tabo.tituloAutorizacion, 'Autorización Campamento — El Tabo, V Región');

  const withPrefix = updateCampDetailsWithSync(tabo, 'lugarCampamento', 'Campamento Cajón del Maipo');
  assert.equal(withPrefix.tituloAutorizacion, 'Autorización Campamento Cajón del Maipo');

  // Custom manual title is preserved when place changes again
  const custom = updateCampDetailsWithSync(tabo, 'tituloAutorizacion', 'Autorización Salida Especial');
  const afterCustomPlaceChange = updateCampDetailsWithSync(custom, 'lugarCampamento', 'Melipilla');
  assert.equal(afterCustomPlaceChange.tituloAutorizacion, 'Autorización Salida Especial');

  assert.equal(buildAuthorizationTitleFromPlace('Olmué'), 'Autorización Campamento — Olmué');
});

test('Chilean phone helpers strip non-digits, keep +56 fixed, and format subscriber digits', () => {
  assert.equal(extractChilePhoneDigits('+56 9 8412 3390'), '984123390');
  assert.equal(extractChilePhoneDigits('abc98412def3390999'), '984123390');
  assert.equal(extractChilePhoneDigits('56984123390'), '984123390');
  assert.equal(extractChilePhoneDigits('+56 '), '');
  assert.equal(formatChilePhoneLocal('984123390'), '9 8412 3390');
  assert.equal(formatChilePhoneLocal('984'), '9 84');
  assert.equal(buildStoredChilePhone('984123390'), '+56 9 8412 3390');
  assert.equal(buildStoredChilePhone(''), '');
  assert.equal(hasChilePhoneDigits('+56 '), false);
  assert.equal(hasChilePhoneDigits('+56 9 1234 5678'), true);
});
