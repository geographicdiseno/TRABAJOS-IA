/**
 * PASO 2 — Script de configuración inicial (1 clic) para CAMVER 2027
 * Grupo Guías y Scouts Santa Isabel de Hungría
 *
 * Cuenta recomendada: santaisabeldehungria2020@gmail.com
 *
 * Qué hace al ejecutar `configurarCamver2027()`:
 * 1. Crea (o reutiliza) la carpeta privada "CAMVER 2027" en Google Drive.
 * 2. Crea (o reutiliza) las 6 subcarpetas privadas de cada unidad.
 * 3. Crea (o reutiliza) la planilla "CAMVER 2027 - Base de Datos GSIH" con 3 pestañas:
 *    - Inscripciones (con "Alerta médica: Sí/No", sin detalles médicos sensibles)
 *    - Config_Unidades (colores oficiales, IDs de carpetas y correos CC editables)
 *    - Registro_Auditoria (trazabilidad de envíos, reemplazos y versiones)
 * 4. Guarda los IDs y una clave interna en Propiedades del Script para el Paso 4.
 *
 * Es seguro ejecutarlo más de una vez: NO duplica carpetas ni borra datos existentes.
 */

const EXPECTED_ACCOUNT = 'santaisabeldehungria2020@gmail.com';
const ROOT_FOLDER_NAME = 'CAMVER 2027';
const SPREADSHEET_NAME = 'CAMVER 2027 - Base de Datos GSIH';

const UNITS_CONFIG = [
  {
    name: 'MANADA',
    bgHex: '#F5B700',
    textHex: '#1F2937',
    ccEmails: 'manadagnencura.staff@gmail.com',
  },
  {
    name: 'GOLONDRINAS',
    bgHex: '#1D4ED8',
    textHex: '#FFFFFF',
    ccEmails: 'bandadantilen.staff@gmail.com',
  },
  {
    name: 'COMPAÑÍA',
    bgHex: '#0891B2',
    textHex: '#FFFFFF',
    ccEmails: 'companiamillantusantasiabel@gmail.com',
  },
  {
    name: 'TROPA',
    bgHex: '#15803D',
    textHex: '#FFFFFF',
    ccEmails: 'antumalal2016@gmail.com',
  },
  {
    name: 'AVANZADA',
    bgHex: '#5E1782',
    textHex: '#FFFFFF',
    ccEmails: 'avanzadaalegrejuventud@gmail.com',
  },
  {
    name: 'CLAN',
    bgHex: '#B91C1C',
    textHex: '#FFFFFF',
    ccEmails: 'clanpumanque2022@gmail.com',
  },
];

function configurarCamver2027() {
  const activeEmail = Session.getActiveUser().getEmail() || '(correo oculto por política de Google)';
  Logger.log('=== INICIO CONFIGURACIÓN CAMVER 2027 ===');
  Logger.log('Cuenta activa: ' + activeEmail);

  if (
    activeEmail.indexOf('@') !== -1 &&
    activeEmail.toLowerCase() !== EXPECTED_ACCOUNT.toLowerCase()
  ) {
    Logger.log(
      'AVISO: Estás ejecutando esto desde ' +
        activeEmail +
        ' y la cuenta institucional indicada es ' +
        EXPECTED_ACCOUNT +
        '. Si no era tu intención, detente y ábrelo con la cuenta institucional.'
    );
  }

  // 1. Carpeta raíz privada "CAMVER 2027"
  const rootFolder = getOrCreatePrivateFolder_(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
  Logger.log('Carpeta principal lista: ' + rootFolder.getName() + ' -> ' + rootFolder.getUrl());

  // 2. Subcarpetas privadas por unidad
  const unitFolders = UNITS_CONFIG.map(function (unit) {
    const folder = getOrCreatePrivateFolder_(rootFolder, unit.name);
    Logger.log('  - Subcarpeta ' + unit.name + ': ' + folder.getUrl());
    return {
      name: unit.name,
      bgHex: unit.bgHex,
      textHex: unit.textHex,
      ccEmails: unit.ccEmails,
      folderId: folder.getId(),
      folderUrl: folder.getUrl(),
    };
  });

  // 3. Planilla Google Sheets dentro de "CAMVER 2027"
  const ss = getOrCreateSpreadsheet_(rootFolder, SPREADSHEET_NAME);
  setupInscripcionesSheet_(ss);
  setupConfigUnidadesSheet_(ss, unitFolders);
  setupAuditoriaSheet_(ss);

  // 4. Guardar propiedades del script para usar en el Paso 4 (sin sobrescribir secuencia ni secreto si ya existen)
  const props = PropertiesService.getScriptProperties();
  props.setProperty('CAMVER_ROOT_FOLDER_ID', rootFolder.getId());
  props.setProperty('CAMVER_SPREADSHEET_ID', ss.getId());

  if (!props.getProperty('CAMVER_NEXT_SEQ')) {
    props.setProperty('CAMVER_NEXT_SEQ', '1');
  }
  if (!props.getProperty('CAMVER_SHARED_SECRET')) {
    props.setProperty('CAMVER_SHARED_SECRET', generateSecretToken_());
  }

  Logger.log('=== CONFIGURACIÓN COMPLETADA CON ÉXITO ===');
  Logger.log('Carpeta CAMVER 2027: ' + rootFolder.getUrl());
  Logger.log('Planilla Base de Datos: ' + ss.getUrl());
  Logger.log('ID Carpeta Raíz: ' + rootFolder.getId());
  Logger.log('ID Planilla: ' + ss.getId());
  Logger.log(
    'Siguiente paso: abre la planilla y revisa la pestaña "Config_Unidades" (ahí podrás pegar los correos de responsables cuando los tengas).'
  );
}

/**
 * Obtiene o crea una subcarpeta y fuerza privacidad total (sin enlace público).
 */
function getOrCreatePrivateFolder_(parentFolder, name) {
  const existing = parentFolder.getFoldersByName(name);
  const folder = existing.hasNext() ? existing.next() : parentFolder.createFolder(name);
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}

/**
 * Obtiene o crea la planilla dentro de la carpeta raíz y fuerza privacidad total.
 */
function getOrCreateSpreadsheet_(rootFolder, name) {
  const files = rootFolder.getFilesByName(name);
  while (files.hasNext()) {
    const file = files.next();
    if (file.getMimeType() === MimeType.GOOGLE_SHEETS && !file.isTrashed()) {
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      return SpreadsheetApp.openById(file.getId());
    }
  }

  const ss = SpreadsheetApp.create(name);
  const ssFile = DriveApp.getFileById(ss.getId());
  ssFile.moveTo(rootFolder);
  ssFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return ss;
}

/**
 * Configura la pestaña principal "Inscripciones".
 */
function setupInscripcionesSheet_(ss) {
  const headers = [
    'Código',
    'Versión',
    'Fecha Envío',
    'Unidad',
    'Beneficiario (Nombre)',
    'Beneficiario (RUT)',
    'Apoderado (Nombre)',
    'Apoderado (RUT)',
    'Correo Apoderado',
    'Urgencia 1 (Nombre y Teléfono)',
    'Urgencia 2 (Nombre y Teléfono)',
    'Alerta médica',
    'Archivo PDF (Drive)',
    'Estado Correo',
    'CC Enviados',
    'ID Envío',
    'Estado Registro',
  ];

  let sheet = ss.getSheetByName('Inscripciones');
  if (!sheet) {
    // Reutilizar la primera hoja vacía por defecto si existe
    const firstSheet = ss.getSheets()[0];
    if (firstSheet && firstSheet.getLastRow() === 0 && firstSheet.getName() !== 'Config_Unidades') {
      firstSheet.setName('Inscripciones');
      sheet = firstSheet;
    } else {
      sheet = ss.insertSheet('Inscripciones', 0);
    }
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  styleHeaderRow_(sheet, headers.length, '#1E293B', '#FFFFFF');
  sheet.setFrozenRows(1);

  if (!sheet.getFilter()) {
    sheet.getRange(1, 1, Math.max(sheet.getMaxRows(), 2), headers.length).createFilter();
  }

  const widths = [110, 75, 150, 125, 220, 125, 220, 125, 230, 230, 230, 115, 260, 120, 240, 180, 120];
  widths.forEach(function (w, idx) {
    sheet.setColumnWidth(idx + 1, w);
  });

  // Formato condicional suave para "Alerta médica" = Sí (columna L = 12)
  const alertRange = sheet.getRange('L2:L1000');
  const ruleYes = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('Sí')
    .setBackground('#FEF3C7')
    .setFontColor('#92400E')
    .setBold(true)
    .setRanges([alertRange])
    .build();
  const ruleNo = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('No')
    .setBackground('#ECFDF5')
    .setFontColor('#065F46')
    .setRanges([alertRange])
    .build();
  sheet.setConditionalFormatRules([ruleYes, ruleNo]);
}

/**
 * Configura la pestaña "Config_Unidades" preservando correos CC si ya fueron ingresados.
 */
function setupConfigUnidadesSheet_(ss, unitFolders) {
  const headers = [
    'Unidad',
    'Color Banner (HEX)',
    'Color Texto Banner',
    'Correos Responsables (CC, separados por coma)',
    'ID Subcarpeta Drive',
    'Enlace Subcarpeta',
  ];

  let sheet = ss.getSheetByName('Config_Unidades');
  const existingEmailsByUnit = {};

  if (sheet && sheet.getLastRow() > 1) {
    const existingData = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
    existingData.forEach(function (row) {
      const unitName = String(row[0] || '').trim();
      const emails = String(row[3] || '').trim();
      if (unitName && emails) {
        existingEmailsByUnit[unitName] = emails;
      }
    });
  } else if (!sheet) {
    sheet = ss.insertSheet('Config_Unidades');
  }

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  styleHeaderRow_(sheet, headers.length, '#0F172A', '#FFFFFF');
  sheet.setFrozenRows(1);

  const rows = unitFolders.map(function (u) {
    return [
      u.name,
      u.bgHex,
      u.textHex,
      existingEmailsByUnit[u.name] || u.ccEmails || '',
      u.folderId,
      u.folderUrl,
    ];
  });

  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);

  // Pintar visualmente la muestra de color de cada unidad
  unitFolders.forEach(function (u, idx) {
    const rowNum = idx + 2;
    sheet
      .getRange(rowNum, 2)
      .setBackground(u.bgHex)
      .setFontColor(u.textHex)
      .setFontWeight('bold')
      .setHorizontalAlignment('center');

    // Resaltar suavemente la columna editable de correos CC
    sheet.getRange(rowNum, 4).setBackground('#F8FAFC');
  });

  const widths = [140, 150, 145, 360, 260, 320];
  widths.forEach(function (w, idx) {
    sheet.setColumnWidth(idx + 1, w);
  });
}

/**
 * Configura la pestaña "Registro_Auditoria" (sin datos médicos).
 */
function setupAuditoriaSheet_(ss) {
  const headers = [
    'Fecha / Hora',
    'Evento',
    'Código',
    'Unidad',
    'Detalle (sin datos sensibles)',
    'ID Envío',
  ];

  let sheet = ss.getSheetByName('Registro_Auditoria');
  if (!sheet) {
    sheet = ss.insertSheet('Registro_Auditoria');
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  styleHeaderRow_(sheet, headers.length, '#334155', '#FFFFFF');
  sheet.setFrozenRows(1);

  const widths = [165, 135, 110, 130, 380, 190];
  widths.forEach(function (w, idx) {
    sheet.setColumnWidth(idx + 1, w);
  });
}

function styleHeaderRow_(sheet, numCols, bgColor, fontColor) {
  sheet
    .getRange(1, 1, 1, numCols)
    .setBackground(bgColor)
    .setFontColor(fontColor)
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 32);
}

function generateSecretToken_() {
  return (
    Utilities.getUuid().replace(/-/g, '') +
    Utilities.getUuid().replace(/-/g, '').slice(0, 16)
  );
}
