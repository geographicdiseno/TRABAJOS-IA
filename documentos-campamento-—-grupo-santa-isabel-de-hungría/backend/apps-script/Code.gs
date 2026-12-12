/**
 * PASO 4 — Receptor Web App (Google Apps Script) para CAMVER 2027
 * Grupo Guías y Scouts Santa Isabel de Hungría
 *
 * IMPORTANTE: Agrega este archivo como segundo archivo (`Code.gs`) dentro del MISMO
 * proyecto Apps Script "Backend CAMVER 2027 - GSIH" donde ya ejecutaste `SetupCamver2027.gs`
 * desde la cuenta institucional santaisabeldehungria2020@gmail.com.
 *
 * Despliegue:
 *   Implementar -> Nueva implementación -> Tipo: Aplicación web
 *   - Ejecutar como: Yo (santaisabeldehungria2020@gmail.com)
 *   - Quién tiene acceso: Cualquier usuario
 */

function doGet() {
  return camverJsonResponse_({
    statusCode: 200,
    ok: true,
    service: 'CAMVER 2027 Backend GSIH',
  });
}

/**
 * EJECUTAR UNA VEZ EN EL EDITOR tras actualizar Code.gs:
 * Activa el permiso de envío de correos (MailApp + UrlFetchApp) y envía
 * un correo de verificación a la cuenta institucional santaisabeldehungria2020@gmail.com.
 */
function autorizarYProbarCorreo() {
  var props = PropertiesService.getScriptProperties();
  var rootFolderId = props.getProperty('CAMVER_ROOT_FOLDER_ID') || '';
  var accountEmail = Session.getActiveUser().getEmail() || 'santaisabeldehungria2020@gmail.com';
  var logoBlob = null;

  if (rootFolderId) {
    try {
      var rootFolder = DriveApp.getFolderById(rootFolderId);
      logoBlob = camverResolveGroupLogoBlob_(
        rootFolder,
        props,
        'https://documentos-camver-gsih.netlify.app/assets/logo-santa-isabel.png',
      );
    } catch (_ignoreLogo) {}
  }

  var testMessage = {
    to: accountEmail,
    subject: 'Prueba de envío CAMVER 2027 - GSIH',
    body: 'Permiso de envío de correos de Apps Script verificado para ' + accountEmail + '.',
    htmlBody:
      '<div style="font-family:Segoe UI,Arial,sans-serif;padding:16px;border:1px solid #D2D7DF;border-radius:8px;">' +
      '<h2 style="margin:0 0 8px;color:#5E1782;">Permiso de correo verificado - GSIH</h2>' +
      '<p style="margin:0;color:#47505C;">La cuenta <strong>' +
      camverEscapeHtml_(accountEmail) +
      '</strong> ya puede enviar confirmaciones CAMVER 2027 con banner y escudo.</p>' +
      '</div>',
    name: 'Grupo Guías y Scouts Santa Isabel de Hungría',
  };

  if (logoBlob) {
    testMessage.inlineImages = { gsihLogo: logoBlob };
    testMessage.htmlBody =
      '<div style="margin-bottom:10px;"><img src="cid:gsihLogo" alt="Escudo GSIH" width="48" height="48" /></div>' +
      testMessage.htmlBody;
  }

  MailApp.sendEmail(testMessage);
  Logger.log('Correo de prueba enviado correctamente a: ' + accountEmail);
  Logger.log('Cuota diaria restante de MailApp: ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return camverJsonResponse_({
        statusCode: 400,
        ok: false,
        message: 'Solicitud vacía.',
      });
    }

    var payload = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();

    var expectedSecret = props.getProperty('CAMVER_SHARED_SECRET') || '';
    var rootFolderId = props.getProperty('CAMVER_ROOT_FOLDER_ID') || '';
    var spreadsheetId = props.getProperty('CAMVER_SPREADSHEET_ID') || '';

    if (!expectedSecret || !rootFolderId || !spreadsheetId) {
      return camverJsonResponse_({
        statusCode: 500,
        ok: false,
        message:
          'El proyecto aún no está inicializado. Ejecuta primero configurarCamver2027() desde SetupCamver2027.gs.',
      });
    }

    if (!camverSafeEqual_(String(payload.secret || ''), expectedSecret)) {
      return camverJsonResponse_({
        statusCode: 403,
        ok: false,
        message: 'Acceso no autorizado.',
      });
    }

    var action = String(payload.action || 'submit');

    if (action === 'upload_chunk') {
      return handleChunkUpload_(payload, rootFolderId);
    }

    if (action === 'finalize') {
      return handleChunkFinalize_(payload, rootFolderId, spreadsheetId, props);
    }

    if (action === 'submit') {
      return processSubmission_(payload, rootFolderId, spreadsheetId, props);
    }

    return camverJsonResponse_({
      statusCode: 400,
      ok: false,
      message: 'Acción no reconocida.',
    });
  } catch (err) {
    Logger.log('Error en doPost: ' + (err && err.stack ? err.stack : err));
    return camverJsonResponse_({
      statusCode: 500,
      ok: false,
      message: 'Error interno al procesar el expediente en Google Workspace.',
    });
  }
}

function handleChunkUpload_(payload, rootFolderId) {
  var uploadId = String(payload.uploadId || '').trim();
  var chunkIndex = Number(payload.chunkIndex);
  var chunkData = String(payload.chunkData || '');

  if (!/^[a-zA-Z0-9_-]{8,110}$/.test(uploadId) || !isFinite(chunkIndex) || chunkIndex < 0 || !chunkData) {
    return camverJsonResponse_({
      statusCode: 400,
      ok: false,
      message: 'Fragmento inválido.',
    });
  }

  var rootFolder = DriveApp.getFolderById(rootFolderId);
  var chunksFolder = camverEnsurePrivateSubfolder_(rootFolder, '_chunks_tmp');
  var partName = uploadId + '__' + chunkIndex + '.part';

  var existing = chunksFolder.getFilesByName(partName);
  while (existing.hasNext()) {
    existing.next().setTrashed(true);
  }

  var partFile = chunksFolder.createFile(partName, chunkData, MimeType.PLAIN_TEXT);
  partFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

  return camverJsonResponse_({
    statusCode: 200,
    ok: true,
    chunkIndex: chunkIndex,
  });
}

function handleChunkFinalize_(payload, rootFolderId, spreadsheetId, props) {
  var uploadId = String(payload.uploadId || '').trim();
  var totalChunks = Number(payload.totalChunks);

  if (!/^[a-zA-Z0-9_-]{8,110}$/.test(uploadId) || !isFinite(totalChunks) || totalChunks < 1 || totalChunks > 12) {
    return camverJsonResponse_({
      statusCode: 400,
      ok: false,
      message: 'Referencia de fragmentos inválida.',
    });
  }

  var rootFolder = DriveApp.getFolderById(rootFolderId);
  var chunksFolder = camverEnsurePrivateSubfolder_(rootFolder, '_chunks_tmp');
  var filesToClean = [];

  try {
    var parts = [];
    for (var i = 0; i < totalChunks; i += 1) {
      var partName = uploadId + '__' + i + '.part';
      var iter = chunksFolder.getFilesByName(partName);
      if (!iter.hasNext()) {
        return camverJsonResponse_({
          statusCode: 400,
          ok: false,
          message: 'Falta uno de los fragmentos del PDF (' + (i + 1) + '/' + totalChunks + '). Reintente el envío.',
        });
      }
      var partFile = iter.next();
      filesToClean.push(partFile);
      parts.push(partFile.getBlob().getDataAsString());
    }

    var mergedPayload = {
      duplicateAction: payload.duplicateAction,
      metadata: payload.metadata,
      logoUrl: payload.logoUrl,
      pdf: {
        filename: payload.pdf ? payload.pdf.filename : '',
        mimeType: 'application/pdf',
        pageCount: payload.pdf ? payload.pdf.pageCount : 5,
        sizeBytes: payload.pdf ? payload.pdf.sizeBytes : 0,
        base64: parts.join(''),
      },
    };

    return processSubmission_(mergedPayload, rootFolderId, spreadsheetId, props);
  } finally {
    filesToClean.forEach(function (f) {
      try {
        f.setTrashed(true);
      } catch (_ignore) {}
    });
  }
}

function processSubmission_(payload, rootFolderId, spreadsheetId, props) {
  var meta = payload.metadata || {};
  var pdfInfo = payload.pdf || {};
  var duplicateAction = String(payload.duplicateAction || 'ask');
  var logoUrl = String(payload.logoUrl || '').trim();

  var unitCode = camverNormalizeUnit_(meta.unidad);
  if (!unitCode) {
    return camverJsonResponse_({
      statusCode: 400,
      ok: false,
      message: 'Unidad scout no reconocida.',
    });
  }

  var pdfBase64 = String(pdfInfo.base64 || '');
  var pdfBytes = Utilities.base64Decode(pdfBase64);
  if (
    !pdfBytes ||
    pdfBytes.length < 10 ||
    pdfBytes[0] !== 37 || // %
    pdfBytes[1] !== 80 || // P
    pdfBytes[2] !== 68 || // D
    pdfBytes[3] !== 70 || // F
    pdfBytes[4] !== 45    // -
  ) {
    return camverJsonResponse_({
      statusCode: 400,
      ok: false,
      message: 'El archivo recibido no es un PDF válido.',
    });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    var ss = SpreadsheetApp.openById(spreadsheetId);
    var inscripcionesSheet = ss.getSheetByName('Inscripciones');
    var configSheet = ss.getSheetByName('Config_Unidades');
    var auditoriaSheet = ss.getSheetByName('Registro_Auditoria');

    if (!inscripcionesSheet || !configSheet) {
      return camverJsonResponse_({
        statusCode: 500,
        ok: false,
        message: 'La planilla no contiene las pestañas esperadas.',
      });
    }

    var submissionId = String(meta.submissionId || '').trim();
    var lastRow = inscripcionesSheet.getLastRow();
    var existingRows = lastRow > 1 ? inscripcionesSheet.getRange(2, 1, lastRow - 1, 17).getValues() : [];

    // 1. Idempotencia por submissionId
    for (var r = existingRows.length - 1; r >= 0; r -= 1) {
      var row = existingRows[r];
      if (String(row[15] || '').trim() === submissionId && String(row[16] || '').trim() === 'Activo') {
        var existingCode = String(row[0] || '');
        var existingFileFormula = String(inscripcionesSheet.getRange(r + 2, 13).getFormula() || '');
        var existingFilename = camverExtractHyperlinkLabel_(existingFileFormula) ||
          camverBuildFilename_(existingCode, meta.nombreBeneficiario, Number(row[1] || 1), false);
        return camverJsonResponse_({
          statusCode: 200,
          ok: true,
          submissionId: submissionId,
          code: existingCode,
          filename: existingFilename,
          confirmationMessage: camverBuildConfirmationMessage_(meta.nombreBeneficiario),
          actionApplied: 'created',
          version: Number(row[1] || 1),
          submittedAt: String(row[2] || ''),
          emailSentToGuardian: String(row[13] || '').indexOf('Enviado') === 0,
        });
      }
    }

    // 2. Detección de duplicado por RUT del beneficiario (solo registros activos o históricos previos)
    var cleanTargetRut = camverCleanRut_(meta.rutBeneficiario);
    var matchingIndices = [];
    var activeIndex = -1;
    var reusedCode = '';
    var maxVersion = 0;

    for (var idx = 0; idx < existingRows.length; idx += 1) {
      var candidate = existingRows[idx];
      var candidateRut = camverCleanRut_(String(candidate[5] || ''));
      var candidateState = String(candidate[16] || '').trim();
      if (candidateRut && candidateRut === cleanTargetRut) {
        matchingIndices.push(idx);
        var ver = Number(candidate[1] || 1);
        if (ver > maxVersion) maxVersion = ver;
        if (!reusedCode && String(candidate[0] || '').trim()) {
          reusedCode = String(candidate[0] || '').trim();
        }
        if (candidateState === 'Activo') {
          activeIndex = idx;
        }
      }
    }

    if (activeIndex !== -1 && duplicateAction === 'ask') {
      var activeRow = existingRows[activeIndex];
      var activeFormula = String(inscripcionesSheet.getRange(activeIndex + 2, 13).getFormula() || '');
      return camverJsonResponse_({
        statusCode: 409,
        ok: false,
        message: 'Ya existe un expediente activo para este beneficiario.',
        duplicate: {
          beneficiaryName: String(activeRow[4] || meta.nombreBeneficiario).replace(/^'/, ''),
          beneficiaryRut: String(activeRow[5] || meta.rutBeneficiario).replace(/^'/, ''),
          previousSubmittedAt: String(activeRow[2] || ''),
          previousFilename: camverExtractHyperlinkLabel_(activeFormula) || '',
          previousVersion: Number(activeRow[1] || 1),
        },
      });
    }

    // 3. Asignación atómica de código, versión y nombre de archivo
    var actionApplied = 'created';
    var assignedCode = '';
    var version = 1;

    if (activeIndex !== -1 && (duplicateAction === 'replace' || duplicateAction === 'new_version')) {
      assignedCode = reusedCode || camverReserveNextCode_(props);
      version = maxVersion + 1;
      actionApplied = duplicateAction === 'replace' ? 'replaced' : 'new_version';
    } else if (reusedCode) {
      assignedCode = reusedCode;
      version = maxVersion + 1;
      actionApplied = duplicateAction === 'replace' ? 'replaced' : 'new_version';
    } else {
      assignedCode = camverReserveNextCode_(props);
      version = 1;
      actionApplied = 'created';
    }

    var finalFilename = camverBuildFilename_(
      assignedCode,
      meta.nombreBeneficiario,
      version,
      actionApplied === 'new_version',
    );

    // 4. Leer configuración dinámica de unidad desde Config_Unidades
    var rootFolder = DriveApp.getFolderById(rootFolderId);
    var unitCfg = camverReadUnitConfig_(configSheet, rootFolder, unitCode);
    var unitFolder = DriveApp.getFolderById(unitCfg.folderId);

    // 5. Si el apoderado eligió REEMPLAZAR, mover PDF anterior a papelera y marcar fila anterior
    if (actionApplied === 'replaced') {
      for (var mIdx = 0; mIdx < matchingIndices.length; mIdx += 1) {
        var rowIdx = matchingIndices[mIdx];
        if (String(existingRows[rowIdx][16] || '').trim() === 'Activo') {
          var prevFormula = String(inscripcionesSheet.getRange(rowIdx + 2, 13).getFormula() || '');
          var prevFileId = camverExtractDriveIdFromFormula_(prevFormula);
          if (prevFileId) {
            try {
              DriveApp.getFileById(prevFileId).setTrashed(true);
            } catch (_ignoreTrash) {}
          }
          inscripcionesSheet.getRange(rowIdx + 2, 17).setValue('Reemplazado');
        }
      }
    } else if (actionApplied === 'new_version') {
      for (var nIdx = 0; nIdx < matchingIndices.length; nIdx += 1) {
        var prevIdx = matchingIndices[nIdx];
        if (String(existingRows[prevIdx][16] || '').trim() === 'Activo') {
          inscripcionesSheet.getRange(prevIdx + 2, 17).setValue('Versión anterior');
        }
      }
    }

    // 6. Guardar PDF privado en la subcarpeta de su unidad
    var pdfBlob = Utilities.newBlob(pdfBytes, 'application/pdf', finalFilename);
    var savedFile = unitFolder.createFile(pdfBlob);
    savedFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

    var nowText = Utilities.formatDate(new Date(), 'America/Santiago', 'yyyy-MM-dd HH:mm:ss');

    // 7. Enviar correo institucional con banner de color de unidad, escudo y CC visible
    var emailStatus = 'No enviado';
    var emailSentOk = false;

    try {
      var logoBlob = camverResolveGroupLogoBlob_(rootFolder, props, logoUrl);
      var htmlBody = camverBuildEmailHtml_({
        meta: meta,
        unitCfg: unitCfg,
        filename: finalFilename,
        receivedAt: nowText,
        actionApplied: actionApplied,
        hasInlineLogo: Boolean(logoBlob),
        externalLogoUrl: logoBlob ? '' : logoUrl,
      });

      var subjectText = camverBuildConfirmationMessage_(meta.nombreBeneficiario);
      var plainText =
        subjectText + '. Adjuntamos copia completa del expediente (' + finalFilename + ').';

      var mailMessage = {
        to: meta.correoApoderado,
        subject: subjectText,
        body: plainText,
        htmlBody: htmlBody,
        attachments: [pdfBlob],
        name: 'Grupo Guías y Scouts Santa Isabel de Hungría',
      };
      if (unitCfg.ccList.length > 0) {
        mailMessage.cc = unitCfg.ccList.join(', ');
      }
      if (logoBlob) {
        mailMessage.inlineImages = { gsihLogo: logoBlob };
      }

      try {
        MailApp.sendEmail(mailMessage);
      } catch (inlineErr) {
        if (mailMessage.inlineImages) {
          Logger.log('Reintentando correo sin imagen inline por: ' + inlineErr);
          delete mailMessage.inlineImages;
          mailMessage.htmlBody = camverBuildEmailHtml_({
            meta: meta,
            unitCfg: unitCfg,
            filename: finalFilename,
            receivedAt: nowText,
            actionApplied: actionApplied,
            hasInlineLogo: false,
            externalLogoUrl: logoUrl,
          });
          MailApp.sendEmail(mailMessage);
        } else {
          throw inlineErr;
        }
      }

      emailStatus = 'Enviado (' + nowText + ')';
      emailSentOk = true;
    } catch (mailErr) {
      var errDetail = String(mailErr && mailErr.message ? mailErr.message : mailErr)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140);
      Logger.log('Error enviando correo: ' + errDetail);
      emailStatus = 'Error: ' + errDetail;
      emailSentOk = false;
    }

    // 8. Insertar fila en Inscripciones (SOLO Alerta médica: Sí / No; sin diagnósticos médicos)
    var urg1 = camverFormatEmergencyText_(
      meta.contacto1Nombre,
      meta.contacto1Parentesco,
      meta.contacto1Telefono,
    );
    var urg2 = camverFormatEmergencyText_(
      meta.contacto2Nombre,
      meta.contacto2Parentesco,
      meta.contacto2Telefono,
    );

    var fileUrlEscaped = savedFile.getUrl().replace(/"/g, '""');
    var fileLabelEscaped = finalFilename.replace(/"/g, '""');

    var newRowValues = [
      assignedCode,
      version,
      nowText,
      unitCfg.unitName,
      camverSanitizeCell_(meta.nombreBeneficiario),
      camverSanitizeCell_(meta.rutBeneficiario),
      camverSanitizeCell_(meta.nombreApoderado),
      camverSanitizeCell_(meta.rutApoderado),
      camverSanitizeCell_(meta.correoApoderado),
      camverSanitizeCell_(urg1),
      camverSanitizeCell_(urg2),
      meta.alertaMedica ? 'Sí' : 'No',
      '=HYPERLINK("' + fileUrlEscaped + '","' + fileLabelEscaped + '")',
      emailStatus,
      camverSanitizeCell_(unitCfg.ccList.join(', ')),
      submissionId,
      'Activo',
    ];

    inscripcionesSheet.appendRow(newRowValues);

    // 9. Auditoría sin datos clínicos sensibles
    if (auditoriaSheet) {
      var eventName =
        actionApplied === 'replaced'
          ? 'REEMPLAZO_PDF'
          : actionApplied === 'new_version'
            ? 'NUEVA_VERSION_PDF'
            : 'NUEVO_ENVIO_PDF';
      var remainingQuota = '';
      try {
        remainingQuota = ' · Cuota correo restante: ' + MailApp.getRemainingDailyQuota();
      } catch (_ignoreQuota) {}

      auditoriaSheet.appendRow([
        nowText,
        eventName,
        assignedCode,
        unitCfg.unitName,
        camverSanitizeCell_(
          'Archivo ' +
            finalFilename +
            ' (v' +
            version +
            ') · Alerta médica: ' +
            (meta.alertaMedica ? 'Sí' : 'No') +
            ' · Correo: ' +
            emailStatus +
            remainingQuota,
        ),
        submissionId,
      ]);
    }

    return camverJsonResponse_({
      statusCode: 200,
      ok: true,
      submissionId: submissionId,
      code: assignedCode,
      filename: finalFilename,
      confirmationMessage: camverBuildConfirmationMessage_(meta.nombreBeneficiario),
      actionApplied: actionApplied,
      version: version,
      submittedAt: nowText,
      emailSentToGuardian: emailSentOk,
      unitCcCount: unitCfg.ccList.length,
    });
  } finally {
    lock.releaseLock();
  }
}

function camverReserveNextCode_(props) {
  var current = parseInt(props.getProperty('CAMVER_NEXT_SEQ') || '1', 10);
  if (!isFinite(current) || current < 1) current = 1;
  props.setProperty('CAMVER_NEXT_SEQ', String(current + 1));
  var padded = ('0000' + current).slice(-4);
  return 'GSIH-' + padded;
}

function camverBuildFilename_(code, beneficiaryName, version, includeVersionSuffix) {
  var clean = String(beneficiaryName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  if (!clean) clean = 'Beneficiario';
  var suffix = includeVersionSuffix && version > 1 ? '-v' + version : '';
  return code + '_' + clean + suffix + '.pdf';
}

function camverBuildConfirmationMessage_(beneficiaryName) {
  var clean = String(beneficiaryName || '').trim().replace(/\s+/g, ' ');
  return clean ? 'Recibidos los documentos GSIH-' + clean : 'Recibidos los documentos GSIH';
}

function camverDefaultUnitPalette_() {
  return {
    MANADA: { bgHex: '#F5B700', textHex: '#1F2937', cc: 'manadagnencura.staff@gmail.com' },
    GOLONDRINAS: { bgHex: '#1D4ED8', textHex: '#FFFFFF', cc: 'bandadantilen.staff@gmail.com' },
    'COMPAÑÍA': {
      bgHex: '#0891B2',
      textHex: '#FFFFFF',
      cc: 'companiamillantusantasiabel@gmail.com',
    },
    TROPA: { bgHex: '#15803D', textHex: '#FFFFFF', cc: 'antumalal2016@gmail.com' },
    AVANZADA: { bgHex: '#5E1782', textHex: '#FFFFFF', cc: 'avanzadaalegrejuventud@gmail.com' },
    CLAN: { bgHex: '#B91C1C', textHex: '#FFFFFF', cc: 'clanpumanque2022@gmail.com' },
  };
}

function camverReadUnitConfig_(configSheet, rootFolder, unitCode) {
  var palette = camverDefaultUnitPalette_();
  var fallback = palette[unitCode] || { bgHex: '#9B1B18', textHex: '#FFFFFF', cc: '' };

  var lastRow = configSheet.getLastRow();
  if (lastRow > 1) {
    var rows = configSheet.getRange(2, 1, lastRow - 1, 6).getValues();
    for (var i = 0; i < rows.length; i += 1) {
      var rowUnit = camverNormalizeUnit_(rows[i][0]);
      if (rowUnit === unitCode) {
        var bgHex = String(rows[i][1] || '').trim() || fallback.bgHex;
        var textHex = String(rows[i][2] || '').trim() || fallback.textHex;
        var ccRaw = String(rows[i][3] || '').trim() || fallback.cc;
        var folderId = String(rows[i][4] || '').trim();
        if (!folderId) {
          folderId = camverEnsurePrivateSubfolder_(rootFolder, unitCode).getId();
        }
        return {
          unitName: unitCode,
          bgHex: /^#[0-9A-Fa-f]{6}$/.test(bgHex) ? bgHex : fallback.bgHex,
          textHex: /^#[0-9A-Fa-f]{6}$/.test(textHex) ? textHex : fallback.textHex,
          ccList: camverParseEmails_(ccRaw),
          folderId: folderId,
        };
      }
    }
  }

  return {
    unitName: unitCode,
    bgHex: fallback.bgHex,
    textHex: fallback.textHex,
    ccList: camverParseEmails_(fallback.cc),
    folderId: camverEnsurePrivateSubfolder_(rootFolder, unitCode).getId(),
  };
}

function camverParseEmails_(raw) {
  if (!raw) return [];
  return String(raw)
    .split(/[,;\s]+/)
    .map(function (s) {
      return s.trim().toLowerCase();
    })
    .filter(function (email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    });
}

function camverEnsurePrivateSubfolder_(parentFolder, name) {
  var existing = parentFolder.getFoldersByName(name);
  var folder = existing.hasNext() ? existing.next() : parentFolder.createFolder(name);
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}

function camverResolveGroupLogoBlob_(rootFolder, props, logoUrl) {
  var cachedId = props.getProperty('CAMVER_LOGO_FILE_ID') || '';
  if (cachedId) {
    try {
      var cachedFile = DriveApp.getFileById(cachedId);
      if (!cachedFile.isTrashed()) {
        return cachedFile.getBlob().setName('gsih-logo.png');
      }
    } catch (_ignoreCached) {}
  }

  var existing = rootFolder.getFilesByName('_logo_grupo.png');
  while (existing.hasNext()) {
    var file = existing.next();
    if (!file.isTrashed()) {
      props.setProperty('CAMVER_LOGO_FILE_ID', file.getId());
      return file.getBlob().setName('gsih-logo.png');
    }
  }

  if (logoUrl && /^https:\/\//i.test(logoUrl)) {
    try {
      var res = UrlFetchApp.fetch(logoUrl, { muteHttpExceptions: true });
      if (res.getResponseCode() === 200) {
        var blob = res.getBlob().setName('_logo_grupo.png');
        var savedLogo = rootFolder.createFile(blob);
        savedLogo.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
        props.setProperty('CAMVER_LOGO_FILE_ID', savedLogo.getId());
        return savedLogo.getBlob().setName('gsih-logo.png');
      }
    } catch (_ignoreFetch) {}
  }

  return null;
}

function camverBuildEmailHtml_(opts) {
  var meta = opts.meta;
  var unitCfg = opts.unitCfg;
  var esc = camverEscapeHtml_;

  var titleText = esc(camverBuildConfirmationMessage_(meta.nombreBeneficiario));
  var actionBadge =
    opts.actionApplied === 'replaced'
      ? 'Expediente actualizado (reemplazo confirmado)'
      : opts.actionApplied === 'new_version'
        ? 'Nueva versión registrada'
        : 'Recepción confirmada';

  var logoSrc = opts.hasInlineLogo
    ? 'cid:gsihLogo'
    : opts.externalLogoUrl && /^https:\/\//i.test(opts.externalLogoUrl)
      ? esc(opts.externalLogoUrl)
      : '';

  var logoHtml = logoSrc
    ? '<td style="width:68px;vertical-align:middle;padding-right:16px;">' +
      '<img src="' + logoSrc + '" alt="Escudo GSIH" width="56" height="56" ' +
      'style="display:block;width:56px;height:56px;object-fit:contain;background:#FFFFFF;border-radius:10px;padding:4px;" />' +
      '</td>'
    : '';

  return (
    '<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background-color:#F1F3F5;font-family:\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;color:#16191D;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F1F3F5;padding:24px 12px;">' +
    '<tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #D2D7DF;">' +
    // Banner con el color oficial de la unidad + logo del grupo
    '<tr><td style="background-color:' + esc(unitCfg.bgHex) + ';color:' + esc(unitCfg.textHex) + ';padding:20px 24px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
    logoHtml +
    '<td style="vertical-align:middle;">' +
    '<div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;opacity:0.9;">Grupo Guías y Scouts Santa Isabel de Hungría</div>' +
    '<div style="font-size:22px;font-weight:700;line-height:1.25;margin-top:4px;">Unidad ' + esc(unitCfg.unitName) + '</div>' +
    '<div style="font-size:13px;opacity:0.92;margin-top:2px;">' + esc(meta.campName || 'CAMVER 2027') + '</div>' +
    '</td></tr></table>' +
    '</td></tr>' +
    // Cuerpo principal
    '<tr><td style="padding:26px 24px 20px;">' +
    '<div style="display:inline-block;background-color:#EBF6F0;color:#165B3A;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;margin-bottom:12px;">' + esc(actionBadge) + '</div>' +
    '<h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#16191D;">' + titleText + '</h1>' +
    '<p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:#47505C;">' +
    'Estimado/a <strong>' + esc(meta.nombreApoderado) + '</strong>, confirmamos la recepción correcta de la Autorización y Ficha Médica adjunta en formato PDF.' +
    '</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">' +
    '<tr><td style="padding:14px 16px;font-size:14px;line-height:1.6;">' +
    '<div><strong>Beneficiario/a:</strong> ' + esc(meta.nombreBeneficiario) + '</div>' +
    '<div><strong>Unidad:</strong> ' + esc(unitCfg.unitName) + '</div>' +
    '<div><strong>Actividad:</strong> ' + esc(meta.campName || 'CAMVER 2027') + '</div>' +
    '<div><strong>Fecha de recepción:</strong> ' + esc(opts.receivedAt) + '</div>' +
    '<div><strong>Archivo adjunto:</strong> ' + esc(opts.filename) + '</div>' +
    '</td></tr></table>' +
    '<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#596370;">' +
    '<strong>Privacidad protegida:</strong> por resguardo de los datos de salud del beneficiario, este mensaje no detalla antecedentes médicos. Toda la información clínica permanece confidencial dentro del documento PDF adjunto.' +
    '</p>' +
    '</td></tr>' +
    // Pie institucional
    '<tr><td style="padding:14px 24px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#596370;text-align:center;">' +
    'Grupo Guías y Scouts Santa Isabel de Hungría · Distrito Pila del Ganso · Zona Santiago Oeste' +
    '</td></tr>' +
    '</table>' +
    '</td></tr></table></body></html>'
  );
}

function camverNormalizeUnit_(raw) {
  var clean = String(raw || '').trim();
  if (!clean) return '';
  var upper = clean.toUpperCase();
  var folded = clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  var map = {
    MANADA: 'MANADA',
    GOLONDRINAS: 'GOLONDRINAS',
    GOLONDRINA: 'GOLONDRINAS',
    BANDADA: 'GOLONDRINAS',
    COMPANIA: 'COMPAÑÍA',
    'COMPAÑIA': 'COMPAÑÍA',
    'COMPAÑÍA': 'COMPAÑÍA',
    TROPA: 'TROPA',
    AVANZADA: 'AVANZADA',
    CLAN: 'CLAN',
  };
  return map[upper] || map[folded] || '';
}

function camverCleanRut_(raw) {
  return String(raw || '').replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
}

function camverSanitizeCell_(raw) {
  var clean = String(raw || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!clean) return '';
  if (/^[=+\-@\t\r]/.test(clean)) {
    return "'" + clean;
  }
  return clean;
}

function camverFormatEmergencyText_(nombre, parentesco, telefono) {
  var n = String(nombre || '').trim();
  var p = String(parentesco || '').trim();
  var t = String(telefono || '').trim();
  if (!n && !t) return '';
  var who = p ? n + ' (' + p + ')' : n;
  return who && t ? who + ' · ' + t : who || t;
}

function camverExtractHyperlinkLabel_(formula) {
  var match = String(formula || '').match(/=HYPERLINK\("[^"]*","([^"]*)"\)/i);
  return match ? match[1] : '';
}

function camverExtractDriveIdFromFormula_(formula) {
  var match = String(formula || '').match(/\/d\/([a-zA-Z0-9_-]+)|id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] || match[2] || '' : '';
}

function camverEscapeHtml_(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function camverSafeEqual_(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function camverJsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
