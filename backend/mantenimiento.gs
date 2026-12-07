// ============================================================
// CaribbeanSaphirus — Mantenimiento y Administración
// Google Apps Script — v2.1
// ============================================================
// MENÚ 🛠 Catálogo (aparece en Google Sheets):
//   Fragancias → Agregar / Renombrar / Eliminar
//   Productos  → Agregar / Renombrar Producto_Parser / Actualizar precio
//   Buscar en catálogo / Ver resumen
//
// FUNCIONES (ejecutar desde el dropdown del editor):
//
// 📖 ALIASES
//   · listarAliases
//   · cargarAliasesMasivo
//   · actualizarAlias
//   · eliminarAlias
//
// 🗑️  PEDIDOS
//   · eliminarPedidoPorId
//   · limpiarTodosLosBorradores
//
// 💰 PRECIOS
//   · cargarPreciosSheru            → reset completo (54 productos)
//   · actualizarPreciosDesdeSheru   → actualizar desde Excel en Drive
//
// 🔍 DIAGNÓSTICO
//   · diagnosticoGeneral
// ============================================================

const MANT_SHEET_ID          = '1rFB9oSt_h7fysTl8zrGzmGmAjzmk1LSHefs-xgz2UAw';
const CARPETA_PRECIOS_NOMBRE = 'Precios_Sheru';

// ============================================================
// 🛠 MENÚ — aparece en Google Sheets al abrir el archivo
// ============================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛠 Catálogo')
    .addItem('Ver resumen del catálogo',        'verResumen')
    .addSeparator()
    .addSubMenu(
      SpreadsheetApp.getUi().createMenu('Fragancias')
        .addItem('➕ Agregar fragancia',         'agregarFragancia')
        .addItem('✏️  Renombrar fragancia',       'renombrarFragancia')
        .addItem('🗑  Eliminar fragancia',        'eliminarFragancia')
    )
    .addSubMenu(
      SpreadsheetApp.getUi().createMenu('Productos')
        .addItem('➕ Agregar producto nuevo',     'agregarProducto')
        .addItem('✏️  Renombrar Producto_Parser', 'renombrarProducto')
        .addItem('💲 Actualizar precio Sheru',    'actualizarPrecio')
    )
    .addSeparator()
    .addItem('🔍 Buscar fragancia o producto',   'buscarEnCatalogo')
    .addToUi();
}

// ── Helpers de menú ───────────────────────────────────────────

function _getSheet(nombre) {
  const sh = SpreadsheetApp.openById(MANT_SHEET_ID).getSheetByName(nombre);
  if (!sh) throw new Error('Hoja "' + nombre + '" no encontrada.');
  return sh;
}

function _getProductosValidos() {
  return _getSheet('CS_Precios_Sheru').getDataRange().getValues()
    .slice(1).map(r => r[0]).filter(Boolean);
}

function _ui()             { return SpreadsheetApp.getUi(); }
function _alert(msg)       { _ui().alert(msg); }
function _prompt(tit, msg) {
  const r = _ui().prompt(tit, msg, _ui().ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === _ui().Button.OK ? r.getResponseText().trim() : null;
}

function _elegirProducto(titulo, msg) {
  const prods = _getProductosValidos();
  const lista = prods.map((p, i) => (i + 1) + '. ' + p).join('\n');
  const resp  = _prompt(titulo, msg + '\n\nEscribí el NÚMERO:\n\n' + lista);
  if (!resp) return null;
  const idx = parseInt(resp) - 1;
  if (isNaN(idx) || idx < 0 || idx >= prods.length) { _alert('❌ Número inválido.'); return null; }
  return prods[idx];
}

// ── Ver resumen ───────────────────────────────────────────────

function verResumen() {
  const prods = _getProductosValidos();
  const filas = _getSheet('CS_Fragancias').getDataRange().getValues().slice(1);
  const conteo = {};
  prods.forEach(p => conteo[p] = 0);
  filas.forEach(r => { if (conteo[r[1]] !== undefined) conteo[r[1]]++; });

  let msg = '📦 CATÁLOGO CARIBBEANSAPHIRUS\n';
  msg    += '─────────────────────────────\n';
  msg    += 'Productos en CS_Precios_Sheru: ' + prods.length + '\n';
  msg    += 'Filas en CS_Fragancias:        ' + filas.length + '\n\n';
  msg    += 'FRAGANCIAS POR PRODUCTO:\n';
  Object.entries(conteo).sort((a, b) => b[1] - a[1]).forEach(function(entry) {
    msg += '  ' + entry[0].padEnd(35) + (entry[1] > 0 ? entry[1] + ' fragancias' : '(sin fragancia)') + '\n';
  });
  _ui().alert('Resumen del catálogo', msg, _ui().ButtonSet.OK);
}

// ── Agregar fragancia ─────────────────────────────────────────

function agregarFragancia() {
  var producto = _elegirProducto('Agregar fragancia', '¿A qué producto querés agregar la fragancia?');
  if (!producto) return;

  var shPrecios = _getSheet('CS_Precios_Sheru');
  var dataP     = shPrecios.getDataRange().getValues();
  var filaP     = dataP.find(function(r) { return r[0] === producto; });
  if (filaP && filaP[3] === false) {
    _alert('❌ "' + producto + '" tiene tiene_fragancia = FALSE.\nNo puede tener fragancias.');
    return;
  }

  var nueva = _prompt('Agregar fragancia', 'Producto: ' + producto + '\n\nNombre exacto de la fragancia nueva:');
  if (!nueva) return;

  var shFrag = _getSheet('CS_Fragancias');
  var existe = shFrag.getDataRange().getValues().slice(1).find(function(r) {
    return r[0].toLowerCase() === nueva.toLowerCase() && r[1] === producto;
  });
  if (existe) { _alert('⚠️ La fragancia "' + nueva + '" ya existe para "' + producto + '".'); return; }

  var conf = _ui().alert('Confirmar',
    '¿Agregar?\n\n  Fragancia: ' + nueva + '\n  Producto:  ' + producto,
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  shFrag.appendRow([nueva, producto, '', true]);
  _alert('✅ Fragancia "' + nueva + '" agregada a "' + producto + '".');
}

// ── Renombrar fragancia ───────────────────────────────────────

function renombrarFragancia() {
  var producto = _elegirProducto('Renombrar fragancia', '¿En qué producto está la fragancia a renombrar?');
  if (!producto) return;

  var shFrag = _getSheet('CS_Fragancias');
  var data   = shFrag.getDataRange().getValues();
  var filas  = data.slice(1)
    .map(function(r, i) { return { idx: i + 2, frag: r[0], prod: r[1] }; })
    .filter(function(r) { return r.prod === producto; });

  if (!filas.length) { _alert('No hay fragancias para "' + producto + '".'); return; }

  var lista = filas.map(function(r, i) { return (i + 1) + '. ' + r.frag; }).join('\n');
  var sel   = parseInt(_prompt('Renombrar fragancia',
    'Producto: ' + producto + '\n\nEscribí el NÚMERO:\n\n' + lista)) - 1;
  if (isNaN(sel) || sel < 0 || sel >= filas.length) { _alert('❌ Número inválido.'); return; }

  var elegida    = filas[sel];
  var nuevoNombre = _prompt('Renombrar fragancia', 'Actual: ' + elegida.frag + '\n\nNuevo nombre:');
  if (!nuevoNombre) return;

  var conf = _ui().alert('Confirmar',
    '¿Renombrar?\n\n  Antes: ' + elegida.frag + '\n  Ahora: ' + nuevoNombre,
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  shFrag.getRange(elegida.idx, 1).setValue(nuevoNombre);
  _alert('✅ Renombrada a "' + nuevoNombre + '".');
}

// ── Eliminar fragancia ────────────────────────────────────────

function eliminarFragancia() {
  var producto = _elegirProducto('Eliminar fragancia', '¿De qué producto querés eliminar una fragancia?');
  if (!producto) return;

  var shFrag = _getSheet('CS_Fragancias');
  var data   = shFrag.getDataRange().getValues();
  var filas  = data.slice(1)
    .map(function(r, i) { return { idx: i + 2, frag: r[0], prod: r[1] }; })
    .filter(function(r) { return r.prod === producto; });

  if (!filas.length) { _alert('No hay fragancias para "' + producto + '".'); return; }

  var lista = filas.map(function(r, i) { return (i + 1) + '. ' + r.frag; }).join('\n');
  var sel   = parseInt(_prompt('Eliminar fragancia',
    'Producto: ' + producto + '\n\nEscribí el NÚMERO:\n\n' + lista)) - 1;
  if (isNaN(sel) || sel < 0 || sel >= filas.length) { _alert('❌ Número inválido.'); return; }

  var elegida = filas[sel];
  var conf    = _ui().alert('⚠️ Confirmar eliminación',
    '¿Eliminar?\n\n  ' + elegida.frag + ' / ' + producto + '\n\nNo se puede deshacer.',
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  shFrag.deleteRow(elegida.idx);
  _alert('✅ "' + elegida.frag + '" eliminada.');
}

// ── Agregar producto ──────────────────────────────────────────

function agregarProducto() {
  var nombre = _prompt('Agregar producto', 'Nombre del nuevo Producto_Parser:\n(Ej: "Difusor Ambar")');
  if (!nombre) return;

  var existentes = _getProductosValidos().map(function(p) { return p.toLowerCase(); });
  if (existentes.indexOf(nombre.toLowerCase()) >= 0) {
    _alert('⚠️ El producto "' + nombre + '" ya existe.'); return;
  }

  var nombreSheru = _prompt('Agregar producto',
    'Producto_Parser: ' + nombre + '\n\nNombre exacto en Sheru (Nombre_Sheru):');
  if (!nombreSheru) return;

  var precioStr = _prompt('Agregar producto',
    'Producto: ' + nombre + '\nSheru: ' + nombreSheru + '\n\nPrecio Sheru (ej: 1886.23):');
  if (!precioStr) return;
  var precio = parseFloat(precioStr.replace(',', '.'));
  if (isNaN(precio)) { _alert('❌ Precio inválido.'); return; }

  var tieneFrag = _ui().alert('Agregar producto',
    '¿"' + nombre + '" tiene fragancias?', _ui().ButtonSet.YES_NO) === _ui().Button.YES;

  var conf = _ui().alert('Confirmar',
    '¿Agregar?\n\n  Parser:  ' + nombre +
    '\n  Sheru:   ' + nombreSheru +
    '\n  Precio:  $' + precio +
    '\n  Fragancias: ' + tieneFrag,
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  _getSheet('CS_Precios_Sheru').appendRow([nombre, nombreSheru, precio, tieneFrag]);
  _alert('✅ "' + nombre + '" agregado.' +
    (tieneFrag ? '\n\nRecordá agregar sus fragancias con ➕ Agregar fragancia.' : ''));
}

// ── Renombrar Producto_Parser ─────────────────────────────────

function renombrarProducto() {
  var producto = _elegirProducto('Renombrar Producto_Parser', '¿Qué producto renombrás?');
  if (!producto) return;

  var nuevo = _prompt('Renombrar producto', 'Actual: ' + producto + '\n\nNuevo nombre:');
  if (!nuevo) return;

  var dataFrag  = _getSheet('CS_Fragancias').getDataRange().getValues().slice(1);
  var afectadas = dataFrag.filter(function(r) { return r[1] === producto; }).length;

  var conf = _ui().alert('⚠️ Confirmar',
    '¿Renombrar?\n\n  Antes: ' + producto +
    '\n  Ahora: ' + nuevo +
    '\n\nSe actualizarán ' + afectadas + ' fragancias en CS_Fragancias.',
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  var shP  = _getSheet('CS_Precios_Sheru');
  var dataP = shP.getDataRange().getValues();
  for (var i = 1; i < dataP.length; i++) {
    if (dataP[i][0] === producto) { shP.getRange(i + 1, 1).setValue(nuevo); break; }
  }

  var shF  = _getSheet('CS_Fragancias');
  var dataF = shF.getDataRange().getValues();
  for (var j = 1; j < dataF.length; j++) {
    if (dataF[j][1] === producto) shF.getRange(j + 1, 2).setValue(nuevo);
  }

  _alert('✅ Renombrado a "' + nuevo + '".\n' + afectadas + ' fragancias actualizadas.');
}

// ── Actualizar precio ─────────────────────────────────────────

function actualizarPrecio() {
  var producto = _elegirProducto('Actualizar precio', '¿De qué producto actualizás el precio?');
  if (!producto) return;

  var shP     = _getSheet('CS_Precios_Sheru');
  var data    = shP.getDataRange().getValues();
  var filaIdx = -1;
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === producto) { filaIdx = i; break; }
  }
  var actual = filaIdx >= 0 ? data[filaIdx][2] : '?';

  var nuevoStr = _prompt('Actualizar precio',
    'Producto: ' + producto + '\nActual: $' + actual + '\n\nNuevo precio Sheru:');
  if (!nuevoStr) return;
  var nuevo = parseFloat(nuevoStr.replace(',', '.'));
  if (isNaN(nuevo)) { _alert('❌ Precio inválido.'); return; }

  var conf = _ui().alert('Confirmar',
    '¿Actualizar?\n\n  Producto: ' + producto +
    '\n  Antes: $' + actual + '\n  Ahora: $' + nuevo,
    _ui().ButtonSet.YES_NO);
  if (conf !== _ui().Button.YES) return;

  shP.getRange(filaIdx + 1, 3).setValue(nuevo);
  _alert('✅ Precio actualizado a $' + nuevo + '.');
}

// ── Buscar en catálogo ────────────────────────────────────────

function buscarEnCatalogo() {
  var termino = _prompt('Buscar en catálogo', 'Término a buscar (fragancia o producto):');
  if (!termino) return;

  var term = termino.toLowerCase();
  var data = _getSheet('CS_Fragancias').getDataRange().getValues().slice(1);
  var res  = data.filter(function(r) {
    return r[0].toLowerCase().indexOf(term) >= 0 || r[1].toLowerCase().indexOf(term) >= 0;
  });

  if (!res.length) { _alert('Sin resultados para "' + termino + '".'); return; }

  var MAX = 30;
  var msg = 'Resultados para "' + termino + '" (' + res.length + ' encontrados):\n\n';
  res.slice(0, MAX).forEach(function(r) { msg += '  ' + r[1].padEnd(30) + ' ' + r[0] + '\n'; });
  if (res.length > MAX) msg += '\n... y ' + (res.length - MAX) + ' más.';
  _ui().alert('Resultados', msg, _ui().ButtonSet.OK);
}

// ============================================================
// 📖 ALIASES
// ============================================================

function listarAliases() {
  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Aliases');
  if (!sh) { Logger.log('❌ CS_Aliases no encontrada'); return; }

  var filas = sh.getDataRange().getValues().slice(2).filter(function(r) { return r[0]; });
  Logger.log('CS_Aliases — ' + filas.length + ' entradas');
  Logger.log('══════════════════════════════════');
  filas.forEach(function(r, i) {
    Logger.log(String(i+1).padStart(3,'0') + '. "' + r[0] + '" → "' + r[1] + '" (' + r[2] + ')');
  });
}

function cargarAliasesMasivo() {
  // ── EDITAR ESTA LISTA ANTES DE EJECUTAR ──────────────────
  var ALIASES_A_CARGAR = [
    // { alias: "bañilla", fragancia: "Vainilla", tipo: "GENERAL" },
  ];
  // ─────────────────────────────────────────────────────────

  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Aliases');
  if (!sh) { Logger.log('❌ CS_Aliases no encontrada'); return; }

  var existentes = sh.getDataRange().getValues().slice(2).map(function(r) {
    return r[0].toString().toLowerCase().trim();
  });
  var insertados = 0, duplicados = 0, errores = 0;

  ALIASES_A_CARGAR.forEach(function(item) {
    var aliasNorm = item.alias.toString().toLowerCase().trim();
    if (!aliasNorm || !item.fragancia) { errores++; return; }
    if (existentes.indexOf(aliasNorm) >= 0) {
      Logger.log('⏭️  Duplicado: "' + aliasNorm + '"'); duplicados++; return;
    }
    sh.appendRow([aliasNorm, item.fragancia.trim(), item.tipo || 'GENERAL']);
    existentes.push(aliasNorm);
    Logger.log('✅ Insertado: "' + aliasNorm + '" → "' + item.fragancia + '"');
    insertados++;
  });

  Logger.log('RESUMEN: ' + insertados + ' insertados | ' + duplicados + ' duplicados | ' + errores + ' errores');
}

function actualizarAlias() {
  // ── EDITAR ANTES DE EJECUTAR ──────────────────────────────
  var ALIAS_A_ACTUALIZAR = 'ejemplo';
  var NUEVA_FRAGANCIA    = 'Fragancia OK';
  var NUEVO_TIPO         = 'GENERAL';
  // ─────────────────────────────────────────────────────────

  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Aliases');
  if (!sh) { Logger.log('❌ CS_Aliases no encontrada'); return; }

  var datos = sh.getDataRange().getValues();
  for (var i = 2; i < datos.length; i++) {
    if (datos[i][0].toString().toLowerCase().trim() === ALIAS_A_ACTUALIZAR.toLowerCase()) {
      sh.getRange(i + 1, 2).setValue(NUEVA_FRAGANCIA);
      if (NUEVO_TIPO) sh.getRange(i + 1, 3).setValue(NUEVO_TIPO);
      Logger.log('✅ Actualizado: "' + ALIAS_A_ACTUALIZAR + '" → "' + NUEVA_FRAGANCIA + '"');
      return;
    }
  }
  Logger.log('❌ Alias "' + ALIAS_A_ACTUALIZAR + '" no encontrado');
}

function eliminarAlias() {
  // ── EDITAR ANTES DE EJECUTAR ──────────────────────────────
  var ALIAS_A_ELIMINAR = 'ejemplo_a_borrar';
  // ─────────────────────────────────────────────────────────

  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Aliases');
  if (!sh) { Logger.log('❌ CS_Aliases no encontrada'); return; }

  var datos = sh.getDataRange().getValues();
  for (var i = 2; i < datos.length; i++) {
    if (datos[i][0].toString().toLowerCase().trim() === ALIAS_A_ELIMINAR.toLowerCase()) {
      sh.deleteRow(i + 1);
      Logger.log('✅ Eliminado: "' + ALIAS_A_ELIMINAR + '"');
      return;
    }
  }
  Logger.log('❌ Alias "' + ALIAS_A_ELIMINAR + '" no encontrado');
}

// ============================================================
// 🗑️  PEDIDOS
// ============================================================

function eliminarPedidoPorId() {
  // ── EDITAR ANTES DE EJECUTAR ──────────────────────────────
  var PEDIDO_ID = 'PED-0007';
  // ─────────────────────────────────────────────────────────

  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var eliminadosPedidos = 0, eliminadosItems = 0;

  var shPedidos = ss.getSheetByName('CS_Pedidos');
  if (shPedidos && shPedidos.getLastRow() > 1) {
    var datos = shPedidos.getDataRange().getValues();
    for (var i = datos.length - 1; i >= 1; i--) {
      if (datos[i].some(function(cel) { return cel.toString() === PEDIDO_ID; })) {
        shPedidos.deleteRow(i + 1); eliminadosPedidos++;
      }
    }
  }

  var shItems = ss.getSheetByName('CS_Items');
  if (shItems && shItems.getLastRow() > 1) {
    var itemsDatos = shItems.getDataRange().getValues();
    var iId = itemsDatos[0].findIndex(function(h) { return h.toString().indexOf('Pedido') >= 0; });
    for (var j = itemsDatos.length - 1; j >= 1; j--) {
      if (itemsDatos[j][iId] && itemsDatos[j][iId].toString() === PEDIDO_ID) {
        shItems.deleteRow(j + 1); eliminadosItems++;
      }
    }
  }

  Logger.log('RESUMEN: ' + eliminadosPedidos + ' pedido | ' + eliminadosItems + ' ítems eliminados');
}

function limpiarTodosLosBorradores() {
  var ss        = SpreadsheetApp.openById(MANT_SHEET_ID);
  var shPedidos = ss.getSheetByName('CS_Pedidos');
  if (!shPedidos || shPedidos.getLastRow() < 2) { Logger.log('⏭️  CS_Pedidos vacía'); return; }

  var datos   = shPedidos.getDataRange().getValues();
  var headers = datos[0];
  var iEstado = headers.findIndex(function(h) { return h.toString() === 'Estado'; });
  var iId     = headers.findIndex(function(h) { return h.toString() === 'ID_Pedido' || h.toString() === 'Timestamp'; });

  var idsAEliminar = [], filasAEliminar = [];
  datos.slice(1).forEach(function(row, i) {
    var estado = row[iEstado] ? row[iEstado].toString() : '';
    if (estado === 'BORRADOR' || estado === '') {
      filasAEliminar.push(i + 2);
      if (row[iId]) idsAEliminar.push(row[iId].toString());
    }
  });

  for (var i = filasAEliminar.length - 1; i >= 0; i--) shPedidos.deleteRow(filasAEliminar[i]);
  Logger.log('🗑️  CS_Pedidos: ' + filasAEliminar.length + ' borradores eliminados');

  var shItems = ss.getSheetByName('CS_Items');
  var itemsEliminados = 0;
  if (shItems && shItems.getLastRow() > 1 && idsAEliminar.length > 0) {
    var itemsData = shItems.getDataRange().getValues();
    var iItemId   = itemsData[0].findIndex(function(h) { return h.toString().indexOf('Pedido') >= 0; });
    for (var j = itemsData.length - 1; j >= 1; j--) {
      if (idsAEliminar.indexOf(itemsData[j][iItemId] ? itemsData[j][iItemId].toString() : '') >= 0) {
        shItems.deleteRow(j + 1); itemsEliminados++;
      }
    }
  }
  Logger.log('🗑️  CS_Items: ' + itemsEliminados + ' ítems eliminados');
  Logger.log('✅ Quedan solo pedidos CONFIRMADOS');
}

// ============================================================
// 💰 PRECIOS
// ============================================================

function cargarPreciosSheru() {
  // Reset completo de CS_Precios_Sheru — 54 productos actuales.
  // Usar solo como primera carga o reset total.
  // Para actualizar precios desde Sheru usar actualizarPreciosDesdeSheru().
  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Precios_Sheru');
  if (!sh) { sh = ss.insertSheet('CS_Precios_Sheru'); } else { sh.clearContents(); }

  sh.getRange(1,1,1,4)
    .setValues([['Producto_Parser','Nombre_Sheru','Precio_Sheru','tiene_fragancia']])
    .setBackground('#1F4E79').setFontColor('#FFFFFF').setFontWeight('bold');

  var precios = [
    // CON fragancia
    ['Aerosol',                         'Saphirus / Aerosol Ambiental',                                           3116.10, true],
    ['Aerosol Ambar',                   'Ambar / Aerosoles',                                                      2354.76, true],
    ['Difusor',                         'Saphirus / Difusor Aromatico',                                           3050.91, true],
    ['Difusor Disney',                  'Saphirus / Difusor Disney',                                              3050.91, true],
    ['Difusor Premium',                 'Saphirus / Difusores Premium',                                           6386.90, true],
    ['Textil',                          'Saphirus / Textiles',                                                    2153.64, true],
    ['Textil Disney',                   'Saphirus / Textil Disney',                                               2153.64, true],
    ['Textil Ambar',                    'Ambar / Textil Ambar',                                                   1150.31, true],
    ['Home Spray',                      'Saphirus / Home Spray',                                                  4307.29, true],
    ['Touch',                           'Saphirus / Touch',                                                       2655.32, true],
    ['Touch Repuesto',                  'Saphirus / Repuesto Touch',                                              1650.87, true],
    ['Mini Concentrado',                'Saphirus / Mini',                                                        1604.46, true],
    ['Route 66',                        'Saphirus / Route 66',                                                    1900.60, true],
    ['Caritas Aromáticas',              'Saphirus / Caritas Aromaticas',                                          1900.60, true],
    ['Sensaciones',                     'Saphirus / Sensaciones',                                                 2370.22, true],
    ['Air Cool',                        'Saphirus / Air Cool',                                                    2547.03, true],
    ['Aceite Esencial',                 'Saphirus / Aceites Esenciales',                                          1886.23, true],
    ['Aceite Ambar',                    'Ambar / Aceite Esencial',                                                1114.94, true],
    ['Sahumerio Masala',                'Saphirus / Sahumerios Masala Saphirus',                                   767.14, true],
    ['Sahumerio Hierbas',               'Saphirus / Sahumerios Hierbas',                                          1146.99, true],
    ['Sahumerio Himalaya',              'Saphirus / Sahumerios Himalaya',                                         1301.69, true],
    ['Sahumerio Ambar',                 'Ambar / Sahumerios Ambar',                                                626.78, true],
    ['Tarjeta Aromática',               'Saphirus / Tarjetas Aromaticas',                                         3740.43, true],
    ['Holder',                          'Saphirus / Holder Sensaciones',                                          4835.48, true],
    ['Shiny Limpiador',                 'Shiny / Limpiador Líquido',                                              1040.91, true],
    ['Milano',                          'Saphirus / Saphirus Parfum',                                             3301.74, true],
    // SIN fragancia
    ['Antihumedad 145g',                'Saphirus / Antihumedad / Antihumedad 145g',                              2534.95, false],
    ['Antihumedad 285g',                'Saphirus / Antihumedad / Antihumedad 285g',                              3887.73, false],
    ['Antihumedad 385g',                'Saphirus / Antihumedad / Antihumedad 385g',                              5069.90, false],
    ['Antihumedad Percha 250g',         'Saphirus / Antihumedad / Antihumedad Percha 250g',                       3887.73, false],
    ['Sanitizante 60ml',                'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 60 Ml',             1064.12, false],
    ['Sanitizante 250ml',               'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 250 Ml',            1701.70, false],
    ['Sanitizante 500ml',               'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 500 Ml',            2400.06, false],
    ['Shiny Limpiavidrios',             'Shiny / Limpiavidrios & Multiusos',                                      1720.48, false],
    ['Shiny Desengrasante',             'Shiny / Desengrasante para Cocinas',                                     1720.48, false],
    ['Shiny Lustramuebles',             'Shiny / Lustramuebles',                                                  2750.34, false],
    ['Hornillo Cerámico Beige Grande',  'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Beige grande',       4242.26, false],
    ['Hornillo Cerámico Beige Pequeño', 'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Beige pequeño',      3304.51, false],
    ['Hornillo Cerámico Marfil Grande', 'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Marfil grande',      4242.26, false],
    ['Hornillo Cerámico Marfil Pequeño','Saphirus / Hornillo de Ceramica / Hornillo Ceramica Marfil pequeño',     3304.51, false],
    ['Hornillo Eléctrico Avellana',     'Saphirus / Hornillo Electrico',                                         21760.76, false],
    ['Hornillo Eléctrico Blanco',       'Saphirus / Hornillo Electrico',                                         21760.76, false],
    ['Hornillo Eléctrico Ceibo',        'Saphirus / Hornillo Electrico',                                         21760.76, false],
    ['Hornillo Eléctrico Negro',        'Saphirus / Hornillo Electrico',                                         21760.76, false],
    ['Velas de Noche x10',              'Saphirus / Velas de Noche / Velas de Noche x10',                         1207.77, false],
    ['Equipo Analógico Toque Lateral',  'Saphirus / Equipo Aromatizador / Aromatizador Analogico Con Toque Lateral', 7021.63, false],
    ['Equipo Analógico Toque Saphirus', 'Saphirus / Equipo Aromatizador / Aromatizador Analogico Con Toque Saphirus',11040.04,false],
    ['Equipo Digital',                  'Saphirus / Equipo Aromatizador / Aromatizador Digital',                 15791.71, false],
    ['Equipo Deco Negro',               'Saphirus / Equipo Aromatizador / EQUIPO DECO BLACK (NEGRO)',              7780.30, false],
    ['Equipo Deco Beige',               'Saphirus / Equipo Aromatizador / EQUIPO DECO GOLDEN SAND (BEIGE)',        7780.30, false],
    ['Equipo Deco Bordo',               'Saphirus / Equipo Aromatizador / EQUIPO DECO RED BLOOD (BORDO)',          7780.30, false],
    ['Equipo Deco Rosa',                'Saphirus / Equipo Aromatizador / EQUIPO DECO SOFT ROSE (ROSA)',           7780.30, false],
    ['Equipo Deco Blanco',              'Saphirus / Equipo Aromatizador / EQUIPO DECO WHITE ( BLANCO)',            7381.00, false],
    ['Equipo Deco Gris',                'Saphirus / Equipo Aromatizador / EQUIPO GREY DECO (GRIS)',                7780.30, false],
  ];

  sh.getRange(2, 1, precios.length, 4).setValues(precios);
  sh.getRange(2, 3, precios.length, 1).setNumberFormat('$#,##0.00');
  sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 360);
  sh.setColumnWidth(3, 120); sh.setColumnWidth(4, 130);
  sh.setFrozenRows(1);
  Logger.log('✅ CS_Precios_Sheru cargada — ' + precios.length + ' productos');
}

function actualizarPreciosDesdeSheru() {
  var carpetas = DriveApp.getFoldersByName(CARPETA_PRECIOS_NOMBRE);
  if (!carpetas.hasNext()) {
    Logger.log('❌ Carpeta "' + CARPETA_PRECIOS_NOMBRE + '" no encontrada en Drive.'); return;
  }
  var carpeta = carpetas.next();
  var archivos = carpeta.getFiles();
  var archivoMasReciente = null, fechaMasReciente = new Date(0);

  while (archivos.hasNext()) {
    var arch = archivos.next();
    var mime = arch.getMimeType();
    if (mime !== MimeType.PDF &&
        mime !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
        mime !== MimeType.GOOGLE_SHEETS) continue;
    if (arch.getLastUpdated() > fechaMasReciente) {
      fechaMasReciente = arch.getLastUpdated(); archivoMasReciente = arch;
    }
  }

  if (!archivoMasReciente) {
    Logger.log('❌ No se encontró ningún archivo en "' + CARPETA_PRECIOS_NOMBRE + '"'); return;
  }

  Logger.log('📄 Archivo: ' + archivoMasReciente.getName());
  var precios = archivoMasReciente.getMimeType() === MimeType.PDF
    ? _helperExtraerPDF(archivoMasReciente)
    : _helperExtraerExcel(archivoMasReciente);

  if (!precios || !precios.length) { Logger.log('❌ No se pudieron extraer precios.'); return; }

  _helperActualizarSheet(precios);
  Logger.log('✅ CS_Precios_Sheru actualizada — ' + precios.length + ' productos procesados');
  Logger.log('   Fecha: ' + new Date().toLocaleString('es-AR'));
}

// ============================================================
// 🔍 DIAGNÓSTICO
// ============================================================

function diagnosticoGeneral() {
  var ss     = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sheets = [
    'CS_Clientes','CS_Pedidos','CS_Items','CS_Aliases',
    'CS_Segmentos','CS_Quema','CS_Precios_Sheru','CS_Fragancias'
  ];

  Logger.log('══════════════════════════════════════');
  Logger.log('DIAGNÓSTICO — CaribbeanSaphirus');
  Logger.log('══════════════════════════════════════');
  sheets.forEach(function(nombre) {
    var sh = ss.getSheetByName(nombre);
    if (!sh) { Logger.log('❌ ' + nombre + ': NO EXISTE'); return; }
    Logger.log('✅ ' + nombre + ': ' + Math.max(0, sh.getLastRow() - 1) + ' registros | ' + sh.getLastColumn() + ' columnas');
  });

  // Verificar integridad Precios <-> Fragancias
  var shP = ss.getSheetByName('CS_Precios_Sheru');
  var shF = ss.getSheetByName('CS_Fragancias');
  if (shP && shF) {
    var parsers = {};
    shP.getDataRange().getValues().slice(1).forEach(function(r) { if (r[0]) parsers[r[0]] = true; });
    var fragProds = shF.getDataRange().getValues().slice(1).map(function(r) { return r[1]; });
    var huerfanos = [];
    fragProds.forEach(function(p) { if (p && !parsers[p] && huerfanos.indexOf(p) < 0) huerfanos.push(p); });
    if (huerfanos.length) {
      Logger.log('\n⚠️  Productos en CS_Fragancias sin match en CS_Precios_Sheru:');
      huerfanos.forEach(function(p) { Logger.log('   → "' + p + '"'); });
    } else {
      Logger.log('\n✅ Integridad OK: todos los productos de CS_Fragancias existen en CS_Precios_Sheru');
    }
  }

  Logger.log('\nFecha: ' + new Date().toLocaleString('es-AR'));
}

// ============================================================
// HELPERS INTERNOS
// ============================================================

function _helperExtraerExcel(archivo) {
  var mime = archivo.getMimeType();
  var spreadsheet;

  if (mime === MimeType.GOOGLE_SHEETS) {
    spreadsheet = SpreadsheetApp.open(archivo);
  } else {
    var anteriores = DriveApp.getFilesByName('_temp_cs_precios_');
    while (anteriores.hasNext()) { anteriores.next().setTrashed(true); }

    var token = ScriptApp.getOAuthToken();
    var resp  = UrlFetchApp.fetch(
      'https://www.googleapis.com/drive/v3/files/' + archivo.getId() + '/copy',
      {
        method: 'post',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        payload: JSON.stringify({ name: '_temp_cs_precios_', mimeType: 'application/vnd.google-apps.spreadsheet' }),
        muteHttpExceptions: true,
      }
    );
    var copiadoId = JSON.parse(resp.getContentText()).id;
    if (!copiadoId) { Logger.log('❌ No se pudo convertir el Excel: ' + resp.getContentText()); return []; }
    Utilities.sleep(2000);
    spreadsheet = SpreadsheetApp.openById(copiadoId);
  }

  var datos   = spreadsheet.getActiveSheet().getDataRange().getValues();
  var precios = [];
  datos.slice(1).forEach(function(row) {
    var nombre = (row[0] || '').toString().trim();
    var precio = parseFloat((row[1] || '').toString().replace('$','').replace(',','.').trim());
    if (nombre && !isNaN(precio) && precio > 0) precios.push({ nombre: nombre, precio: precio });
  });

  try {
    if (spreadsheet.getId() !== archivo.getId()) DriveApp.getFileById(spreadsheet.getId()).setTrashed(true);
  } catch(e) {}

  Logger.log('📊 Excel: ' + precios.length + ' filas extraídas');
  return precios;
}

function _helperExtraerPDF(archivo) {
  var apiKey  = PropertiesService.getScriptProperties().getProperty('CLAUDE_API_KEY') || '';
  if (!apiKey) { throw new Error('Extraccion de PDF desactivada: no hay API key configurada.'); }
  var base64  = Utilities.base64Encode(archivo.getBlob().getBytes());
  var payload = {
    model: 'claude-sonnet-5-5', max_tokens: 8000,
    messages: [{ role: 'user', content: [
      { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: base64 } },
      { type: 'text', text: 'Extraé los productos con sus precios. Respondé SOLO con JSON array: [{"nombre":"Saphirus / Textiles","precio":2153.64}]. Sin texto adicional. Sin $ en los números.' }
    ]}]
  };
  var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    payload: JSON.stringify(payload), muteHttpExceptions: true,
  });
  try {
    var texto = (JSON.parse(resp.getContentText()).content || []).filter(function(b) { return b.type === 'text'; }).map(function(b) { return b.text; }).join('\n').trim();
    return JSON.parse(texto.substring(texto.indexOf('['), texto.lastIndexOf(']') + 1));
  } catch(e) { Logger.log('❌ Error PDF: ' + e); return []; }
}

function _helperActualizarSheet(preciosNuevos) {
  // Mapeo completo: Nombre_Sheru → Producto_Parser (54 productos)
  var MAPEO = {
    'Saphirus / Aerosol Ambiental':                                            'Aerosol',
    'Ambar / Aerosoles':                                                       'Aerosol Ambar',
    'Saphirus / Difusor Aromatico':                                            'Difusor',
    'Saphirus / Difusor Disney':                                               'Difusor Disney',
    'Saphirus / Difusores Premium':                                            'Difusor Premium',
    'Saphirus / Textiles':                                                     'Textil',
    'Saphirus / Textil Disney':                                                'Textil Disney',
    'Ambar / Textil Ambar':                                                    'Textil Ambar',
    'Saphirus / Home Spray':                                                   'Home Spray',
    'Saphirus / Touch':                                                        'Touch',
    'Saphirus / Repuesto Touch':                                               'Touch Repuesto',
    'Saphirus / Mini':                                                         'Mini Concentrado',
    'Saphirus / Route 66':                                                     'Route 66',
    'Saphirus / Caritas Aromaticas':                                           'Caritas Aromáticas',
    'Saphirus / Sensaciones':                                                  'Sensaciones',
    'Saphirus / Air Cool':                                                     'Air Cool',
    'Saphirus / Aceites Esenciales':                                           'Aceite Esencial',
    'Ambar / Aceite Esencial':                                                 'Aceite Ambar',
    'Saphirus / Sahumerios Masala Saphirus':                                   'Sahumerio Masala',
    'Saphirus / Sahumerios Hierbas':                                           'Sahumerio Hierbas',
    'Saphirus / Sahumerios Himalaya':                                          'Sahumerio Himalaya',
    'Ambar / Sahumerios Ambar':                                                'Sahumerio Ambar',
    'Saphirus / Tarjetas Aromaticas':                                          'Tarjeta Aromática',
    'Saphirus / Holder Sensaciones':                                           'Holder',
    'Shiny / Limpiador Líquido':                                               'Shiny Limpiador',
    'Saphirus / Saphirus Parfum':                                              'Milano',
    'Saphirus / Antihumedad / Antihumedad 145g':                               'Antihumedad 145g',
    'Saphirus / Antihumedad / Antihumedad 285g':                               'Antihumedad 285g',
    'Saphirus / Antihumedad / Antihumedad 385g':                               'Antihumedad 385g',
    'Saphirus / Antihumedad / Antihumedad Percha 250g':                        'Antihumedad Percha 250g',
    'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 60 Ml':             'Sanitizante 60ml',
    'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 250 Ml':            'Sanitizante 250ml',
    'Saphirus / Alcohol Sanitizante / Alcohol Sanitizante 500 Ml':            'Sanitizante 500ml',
    'Shiny / Limpiavidrios & Multiusos':                                       'Shiny Limpiavidrios',
    'Shiny / Desengrasante para Cocinas':                                      'Shiny Desengrasante',
    'Shiny / Lustramuebles':                                                   'Shiny Lustramuebles',
    'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Beige grande':        'Hornillo Cerámico Beige Grande',
    'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Beige pequeño':       'Hornillo Cerámico Beige Pequeño',
    'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Marfil grande':       'Hornillo Cerámico Marfil Grande',
    'Saphirus / Hornillo de Ceramica / Hornillo Ceramica Marfil pequeño':      'Hornillo Cerámico Marfil Pequeño',
    'Saphirus / Hornillo Electrico':                                           'Hornillo Eléctrico Avellana',
    'Saphirus / Velas de Noche / Velas de Noche x10':                         'Velas de Noche x10',
    'Saphirus / Equipo Aromatizador / Aromatizador Analogico Con Toque Lateral':  'Equipo Analógico Toque Lateral',
    'Saphirus / Equipo Aromatizador / Aromatizador Analogico Con Toque Saphirus': 'Equipo Analógico Toque Saphirus',
    'Saphirus / Equipo Aromatizador / Aromatizador Digital':                   'Equipo Digital',
    'Saphirus / Equipo Aromatizador / EQUIPO DECO BLACK (NEGRO)':              'Equipo Deco Negro',
    'Saphirus / Equipo Aromatizador / EQUIPO DECO GOLDEN SAND (BEIGE)':        'Equipo Deco Beige',
    'Saphirus / Equipo Aromatizador / EQUIPO DECO RED BLOOD (BORDO)':          'Equipo Deco Bordo',
    'Saphirus / Equipo Aromatizador / EQUIPO DECO SOFT ROSE (ROSA)':           'Equipo Deco Rosa',
    'Saphirus / Equipo Aromatizador / EQUIPO DECO WHITE ( BLANCO)':            'Equipo Deco Blanco',
    'Saphirus / Equipo Aromatizador / EQUIPO GREY DECO (GRIS)':                'Equipo Deco Gris',
  };

  var TIENE_FRAG = {
    'Aerosol': true, 'Aerosol Ambar': true, 'Difusor': true, 'Difusor Disney': true,
    'Difusor Premium': true, 'Textil': true, 'Textil Disney': true, 'Textil Ambar': true,
    'Home Spray': true, 'Touch': true, 'Touch Repuesto': true, 'Mini Concentrado': true,
    'Route 66': true, 'Caritas Aromáticas': true, 'Sensaciones': true, 'Air Cool': true,
    'Aceite Esencial': true, 'Aceite Ambar': true, 'Sahumerio Masala': true,
    'Sahumerio Hierbas': true, 'Sahumerio Himalaya': true, 'Sahumerio Ambar': true,
    'Tarjeta Aromática': true, 'Holder': true, 'Shiny Limpiador': true, 'Milano': true,
  };

  var ss = SpreadsheetApp.openById(MANT_SHEET_ID);
  var sh = ss.getSheetByName('CS_Precios_Sheru');
  if (!sh) { sh = ss.insertSheet('CS_Precios_Sheru'); } else { sh.clearContents(); }

  sh.getRange(1,1,1,4)
    .setValues([['Producto_Parser','Nombre_Sheru','Precio_Sheru','tiene_fragancia']])
    .setBackground('#1F4E79').setFontColor('#FFFFFF').setFontWeight('bold');

  var filas = [];
  var mapeados = 0, sinMapeo = 0;

  preciosNuevos.forEach(function(p) {
    var parser = MAPEO[p.nombre];
    if (parser) {
      filas.push([parser, p.nombre, p.precio, TIENE_FRAG[parser] === true]);
      mapeados++;
    } else {
      filas.push(['⚠️ SIN MAPEO', p.nombre, p.precio, false]);
      sinMapeo++;
      Logger.log('⚠️  Sin mapeo: "' + p.nombre + '"');
    }
  });

  if (filas.length > 0) {
    sh.getRange(2, 1, filas.length, 4).setValues(filas);
    sh.getRange(2, 3, filas.length, 1).setNumberFormat('$#,##0.00');
  }
  sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 360);
  sh.setColumnWidth(3, 120); sh.setColumnWidth(4, 130);
  sh.setFrozenRows(1);
  Logger.log('   Mapeados: ' + mapeados + ' | Sin mapeo: ' + sinMapeo);
}
