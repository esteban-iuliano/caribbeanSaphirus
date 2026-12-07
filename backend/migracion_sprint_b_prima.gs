// =============================================================
// MIGRACIÓN SPRINT B' — CaribbeanSaphirus
// Ejecutar UNA SOLA VEZ desde Apps Script: Ejecutar → migracionSprintBPrima
//
// NOTA: SHEET_ID y archivarPedidosMesAnterior están en webapp_endpoint.gs
//       Todos los archivos del proyecto comparten el mismo scope en Apps Script.
// =============================================================

function migracionSprintBPrima() {
  const ss  = SpreadsheetApp.openById(SHEET_ID);
  const log = [];

  // ── 1. CS_PEDIDOS: 5 columnas nuevas ─────────────────────────
  const shPedidos = ss.getSheetByName('CS_Pedidos');
  if (!shPedidos) {
    log.push('ERROR: No se encontró CS_Pedidos');
  } else {
    const headers = shPedidos.getRange(1, 1, 1, shPedidos.getLastColumn()).getValues()[0];
    const nuevas  = ['total_sheru', 'total_cliente', 'estado_pago', 'fecha_pago', 'archivado'];
    nuevas.forEach(col => {
      if (headers.includes(col)) { log.push(`CS_Pedidos: '${col}' ya existe — omitida`); return; }
      const nextCol = shPedidos.getLastColumn() + 1;
      shPedidos.getRange(1, nextCol).setValue(col);
      const lastRow = shPedidos.getLastRow();
      if (lastRow > 1) {
        if (col === 'estado_pago') shPedidos.getRange(2, nextCol, lastRow - 1, 1).setValue('PENDIENTE');
        if (col === 'archivado')   shPedidos.getRange(2, nextCol, lastRow - 1, 1).setValue(false);
      }
      log.push(`CS_Pedidos: '${col}' agregada`);
    });
  }

  // ── 2. CS_ITEMS: 2 columnas nuevas ───────────────────────────
  const shItems = ss.getSheetByName('CS_Items');
  if (!shItems) {
    log.push('ERROR: No se encontró CS_Items');
  } else {
    const headers = shItems.getRange(1, 1, 1, shItems.getLastColumn()).getValues()[0];
    ['precio_unit_sheru', 'precio_unit_cliente'].forEach(col => {
      if (headers.includes(col)) { log.push(`CS_Items: '${col}' ya existe — omitida`); return; }
      shItems.getRange(1, shItems.getLastColumn() + 1).setValue(col);
      log.push(`CS_Items: '${col}' agregada`);
    });
  }

  // ── 3. CS_PEDIDOS_ARCHIVO ─────────────────────────────────────
  if (ss.getSheetByName('CS_Pedidos_Archivo')) {
    log.push('CS_Pedidos_Archivo: ya existe — omitida');
  } else {
    const shArchivo = ss.insertSheet('CS_Pedidos_Archivo');
    if (shPedidos) {
      const hPedidos = shPedidos.getRange(1, 1, 1, shPedidos.getLastColumn()).getValues()[0];
      shArchivo.getRange(1, 1, 1, hPedidos.length + 1)
        .setValues([[...hPedidos, 'fecha_eliminacion']])
        .setBackground('#f3e8ff').setFontWeight('bold')
        .setFontFamily('Arial').setFontSize(10);
      shArchivo.setFrozenRows(1);
    }
    log.push('CS_Pedidos_Archivo: creada');
  }

  // ── 4. Trigger mensual ────────────────────────────────────────
  const yaExiste = ScriptApp.getProjectTriggers()
    .some(t => t.getHandlerFunction() === 'archivarPedidosMesAnterior');
  if (yaExiste) {
    log.push('Trigger mensual: ya existe — omitido');
  } else {
    ScriptApp.newTrigger('archivarPedidosMesAnterior')
      .timeBased().onMonthDay(1).atHour(3).create();
    log.push('Trigger mensual: instalado (día 1 de cada mes, 3am)');
  }

  // ── Resumen ───────────────────────────────────────────────────
  const resumen = log.join('\n');
  Logger.log(resumen);
  SpreadsheetApp.getUi().alert('Migración Sprint B\' completada:\n\n' + resumen);
}
