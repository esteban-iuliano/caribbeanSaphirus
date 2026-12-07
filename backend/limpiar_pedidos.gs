// ============================================================
// CaribbeanSaphirus — Limpieza de pedidos de prueba
// Ejecutar UNA sola vez manualmente desde Apps Script
// ============================================================

const SHEET_ID_LIMPIEZA = '1rFB9oSt_h7fysTl8zrGzmGmAjzmk1LSHefs-xgz2UAw';

// ── FUNCIÓN PRINCIPAL ────────────────────────────────────────
// Ejecutá esta función para ver el resumen ANTES de borrar
function previsualizarLimpieza() {
  const ss = SpreadsheetApp.openById(SHEET_ID_LIMPIEZA);

  const pedidos = ss.getSheetByName('CS_Pedidos');
  const items   = ss.getSheetByName('CS_Items');

  Logger.log('═══════════════════════════════════════');
  Logger.log('PREVISUALIZACIÓN — nada se borra todavía');
  Logger.log('═══════════════════════════════════════');

  if (pedidos) {
    const datos = pedidos.getDataRange().getValues();
    const filas = datos.slice(1); // saltar header
    Logger.log(`CS_Pedidos: ${filas.length} filas totales`);
    filas.forEach((f, i) => {
      Logger.log(`  Fila ${i+2}: ID=${f[0]} | Cliente=${f[2]} | Estado=${f[4]} | Fecha=${f[1]}`);
    });
  } else {
    Logger.log('CS_Pedidos: no existe');
  }

  if (items) {
    const datos = items.getDataRange().getValues();
    Logger.log(`CS_Items: ${datos.length - 1} filas totales`);
  } else {
    Logger.log('CS_Items: no existe');
  }
}

// ── BORRAR TODO — empezar de cero ────────────────────────────
// Ejecutá esta función DESPUÉS de revisar la previsualización
function limpiarTodosLosPedidos() {
  const ss = SpreadsheetApp.openById(SHEET_ID_LIMPIEZA);

  // ── CS_Pedidos ──
  const pedidos = ss.getSheetByName('CS_Pedidos');
  if (pedidos) {
    const lastRow = pedidos.getLastRow();
    if (lastRow > 1) {
      pedidos.deleteRows(2, lastRow - 1); // borra todo menos el header
      Logger.log(`✅ CS_Pedidos: ${lastRow - 1} filas borradas. Header conservado.`);
    } else {
      Logger.log('CS_Pedidos: ya estaba vacía.');
    }
  } else {
    Logger.log('CS_Pedidos: sheet no encontrada.');
  }

  // ── CS_Items ──
  const items = ss.getSheetByName('CS_Items');
  if (items) {
    const lastRow = items.getLastRow();
    if (lastRow > 1) {
      items.deleteRows(2, lastRow - 1);
      Logger.log(`✅ CS_Items: ${lastRow - 1} filas borradas. Header conservado.`);
    } else {
      Logger.log('CS_Items: ya estaba vacía.');
    }
  } else {
    Logger.log('CS_Items: sheet no encontrada (se crea sola al primer pedido real).');
  }

  Logger.log('');
  Logger.log('🧹 Limpieza completa. Las sheets maestras (Clientes, Aliases, etc.) no fueron tocadas.');
}