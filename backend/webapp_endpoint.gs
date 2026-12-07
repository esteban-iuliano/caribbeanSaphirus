// ============================================================
// CaribbeanSaphirus — Web App Endpoint v2.7
// Sprint C : + verificarUsuario (Google OAuth)
// Sprint C': + obtenerPedidoDetalle, editarPedido, eliminarPedidoAdmin
// Sprint C'fix: eliminarPedidoAdmin limpia CS_Items (evita IDs huérfanos)
//              + fix notas: setCol('Notas') además de 'Notas_Pedido'
// Sprint D fix: _normalizarProducto en obtenerConsolidado (Route 66 / auto)
// Sprint E fix: obtenerFinanzas agrega campo vendedor en por_cliente
// Sprint Admin v2.6:
//   + verificarUsuario valida Estado=ACTIVO en CS_Vendedores
//   + obtenerVendedores / crearVendedor / editarVendedor / eliminarVendedor
//   + crearCliente / editarCliente / eliminarCliente
// v2.7 — 4 fixes:
//   FIX 1: obtenerClientes → retorna notas y frecuencia_pedido (faltaban)
//   FIX 2: obtenerPedidos → elimina filtro archivado (ocultaba pedidos archivados)
//   FIX 3: obtenerFinanzas → elimina filtro archivado (calculaba en cero)
//   FIX 4: eliminarPedidoAdmin → header CS_Pedidos_Archivo sincronizado
//          con estructura actual de CS_Pedidos (19 cols + 2 extra = 21)
// ============================================================

const SHEET_ID = '1rFB9oSt_h7fysTl8zrGzmGmAjzmk1LSHefs-xgz2UAw';

// ── ROUTER POST ───────────────────────────────────────────────
function doPost(e) {
  try {
    const body   = JSON.parse(e.postData.contents);
    const accion = body.accion;
    let resultado;
    switch (accion) {
      case 'verificarUsuario':   resultado = verificarUsuario(body.email);                                        break;
      case 'guardarPedido':      resultado = guardarPedidoConfirmado(body.pedido);                                break;
      case 'parsearPedido':      resultado = parsearDesdeApp(body.mensaje, body.clienteId);                      break;
      case 'parsearImagen':      resultado = parsearDesdeImagen(body.imageBase64, body.mimeType, body.clienteId); break;
      case 'guardarAlias':       resultado = guardarAlias(body.alias, body.fraganciaCorrecta, body.tipo);        break;
      case 'obtenerFinanzas':    resultado = obtenerFinanzas(body.desde, body.hasta);                            break;
      case 'obtenerClientes':    resultado = obtenerClientes(body.canal);                                        break;
      case 'obtenerPedidos':     resultado = obtenerPedidos(body.filtro);                                        break;
      case 'obtenerConsolidado': resultado = obtenerConsolidado(body.desde, body.hasta, body.incluirArchivados); break;
      case 'obtenerCatalogo':    resultado = obtenerCatalogo(body.canal);                                        break;
      case 'marcarPagado':       resultado = marcarPagado(body.pedidoId);                                        break;
      case 'eliminarPedido':     resultado = eliminarPedido(body.pedidoId);                                      break;
      case 'obtenerPedidoDetalle': resultado = obtenerPedidoDetalle(body.pedidoId, body.email);                  break;
      case 'editarPedido':         resultado = editarPedido(body.pedidoId, body.cambios, body.email);            break;
      case 'eliminarPedidoAdmin':  resultado = eliminarPedidoAdmin(body.pedidoId, body.email);                   break;
      // Sprint Admin
      case 'obtenerVendedores':  resultado = obtenerVendedores();                                                break;
      case 'crearVendedor':      resultado = crearVendedor(body);                                                break;
      case 'editarVendedor':     resultado = editarVendedor(body);                                               break;
      case 'eliminarVendedor':   resultado = eliminarVendedor(body);                                             break;
      case 'crearCliente':       resultado = crearCliente(body);                                                 break;
      case 'editarCliente':      resultado = editarCliente(body);                                                break;
      case 'eliminarCliente':    resultado = eliminarCliente(body);                                              break;
      default: resultado = { error: true, mensaje: 'Acción no reconocida: ' + accion };
    }
    return respuestaOK(resultado);
  } catch (err) {
    return respuestaError(err.toString());
  }
}

// ── ROUTER GET ────────────────────────────────────────────────
function doGet(e) {
  try {
    if (!e.parameter.datos) {
      return respuestaOK({ status: 'OK', mensaje: 'CaribbeanSaphirus API v2.7 ✅' });
    }
    const body   = JSON.parse(decodeURIComponent(e.parameter.datos));
    const accion = body.accion;
    let resultado;
    switch (accion) {
      case 'ping':               resultado = { status: 'OK', mensaje: 'CaribbeanSaphirus API v2.7 ✅', version: '2.7' }; break;
      case 'verificarUsuario':   resultado = verificarUsuario(body.email);                                        break;
      case 'guardarPedido':      resultado = guardarPedidoConfirmado(body.pedido);                                break;
      case 'parsearPedido':      resultado = parsearDesdeApp(body.mensaje, body.clienteId);                      break;
      case 'guardarAlias':       resultado = guardarAlias(body.alias, body.fraganciaCorrecta, body.tipo);        break;
      case 'obtenerFinanzas':    resultado = obtenerFinanzas(body.desde, body.hasta);                            break;
      case 'obtenerClientes':    resultado = obtenerClientes(body.canal);                                        break;
      case 'obtenerPedidos':     resultado = obtenerPedidos(body.filtro);                                        break;
      case 'obtenerConsolidado': resultado = obtenerConsolidado(body.desde, body.hasta, body.incluirArchivados); break;
      case 'obtenerCatalogo':    resultado = obtenerCatalogo(body.canal);                                        break;
      case 'marcarPagado':       resultado = marcarPagado(body.pedidoId);                                        break;
      case 'eliminarPedido':     resultado = eliminarPedido(body.pedidoId);                                      break;
      case 'obtenerPedidoDetalle': resultado = obtenerPedidoDetalle(body.pedidoId, body.email);                  break;
      case 'editarPedido':         resultado = editarPedido(body.pedidoId, body.cambios, body.email);            break;
      case 'eliminarPedidoAdmin':  resultado = eliminarPedidoAdmin(body.pedidoId, body.email);                   break;
      // Sprint Admin
      case 'obtenerVendedores':  resultado = obtenerVendedores();                                                break;
      case 'crearVendedor':      resultado = crearVendedor(body);                                                break;
      case 'editarVendedor':     resultado = editarVendedor(body);                                               break;
      case 'eliminarVendedor':   resultado = eliminarVendedor(body);                                             break;
      case 'crearCliente':       resultado = crearCliente(body);                                                 break;
      case 'editarCliente':      resultado = editarCliente(body);                                                break;
      case 'eliminarCliente':    resultado = eliminarCliente(body);                                              break;
      default: resultado = { error: true, mensaje: 'Acción no reconocida: ' + accion };
    }
    return respuestaOK(resultado);
  } catch (err) {
    return respuestaError('doGet error: ' + err.toString());
  }
}

// ── VERIFICAR USUARIO — Sprint C + Admin fix (valida Estado=ACTIVO) ──
function verificarUsuario(email) {
  if (!email) return { ok: false, error: 'Email requerido' };

  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Vendedores');
  if (!sheet) return { ok: false, error: 'CS_Vendedores no encontrada' };

  const datos   = sheet.getDataRange().getValues();
  const headers = datos[0];

  const iId     = headers.indexOf('ID_Vendedor') >= 0 ? headers.indexOf('ID_Vendedor') : 0;
  const iNombre = headers.indexOf('Nombre')      >= 0 ? headers.indexOf('Nombre')      : 1;
  const iEmail  = headers.indexOf('Email')       >= 0 ? headers.indexOf('Email')       : 7;
  const iRol    = headers.indexOf('Rol')         >= 0 ? headers.indexOf('Rol')         : 8;
  const iEstado = headers.indexOf('Estado')      >= 0 ? headers.indexOf('Estado')      : 9;
  const iCanal  = headers.indexOf('Canal')       >= 0 ? headers.indexOf('Canal')       : 2;

  const emailNorm = email.toString().toLowerCase().trim();

  for (let i = 1; i < datos.length; i++) {
    const fila      = datos[i];
    const filaEmail = (fila[iEmail] || '').toString().toLowerCase().trim();
    if (filaEmail !== emailNorm) continue;

    const estado = (fila[iEstado] || '').toString().trim().toUpperCase();
    if (estado === 'INACTIVO') {
      return { ok: false, error: 'Usuario inactivo. Contactá al administrador.' };
    }

    const vendedor_id = (fila[iId]     || '').toString().trim();
    const nombre      = (fila[iNombre] || '').toString().trim();
    const rol         = (fila[iRol]    || '').toString().trim().toUpperCase();
    const canal       = (fila[iCanal]  || '').toString().trim();

    if (!rol || (rol !== 'ADMIN' && rol !== 'VENDEDOR')) {
      return { ok: false, error: `El usuario ${email} no tiene rol válido asignado` };
    }

    return { ok: true, vendedor_id, id_vendedor: vendedor_id, nombre, rol, canal, estado: estado || 'ACTIVO' };
  }

  return { ok: false, error: `El email ${email} no está autorizado en CaribbeanSaphirus` };
}

// ── HELPER PRIVADO — verificar rol ADMIN ─────────────────────
function esAdmin_(email) {
  if (!email) return false;
  try {
    const res = verificarUsuario(email);
    return res.ok && res.rol === 'ADMIN';
  } catch (e) {
    return false;
  }
}

// ── GUARDAR ALIAS ─────────────────────────────────────────────
function guardarAlias(alias, fraganciaCorrecta, tipo) {
  if (!alias || !fraganciaCorrecta) {
    return { guardado: false, mensaje: 'alias y fraganciaCorrecta son requeridos' };
  }
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sh = ss.getSheetByName('CS_Aliases');
  if (!sh) return { guardado: false, mensaje: 'Sheet CS_Aliases no encontrada' };

  const aliasNorm = alias.toString().toLowerCase().trim();
  const datos = sh.getDataRange().getValues();
  for (let i = 2; i < datos.length; i++) {
    if (datos[i][0].toString().toLowerCase().trim() === aliasNorm) {
      return { guardado: false, mensaje: `El alias "${alias}" ya existe → "${datos[i][1]}"` };
    }
  }
  sh.appendRow([aliasNorm, fraganciaCorrecta.trim(), tipo || 'APRENDIDO']);
  return { guardado: true, alias: aliasNorm, fraganciaCorrecta: fraganciaCorrecta.trim() };
}

// ── GUARDAR PEDIDO CONFIRMADO — v2.0 ─────────────────────────
function guardarPedidoConfirmado(pedido) {
  const ss  = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName('CS_Pedidos');

  if (!sheet) {
    sheet = ss.insertSheet('CS_Pedidos');
    const headers = [
      'ID_Pedido', 'Fecha', 'Cliente_ID', 'Cliente_Nombre', 'Canal',
      'Vendedor', 'Segmento', 'Total_Unidades', 'Estado',
      'Notas_Pedido', 'Items_JSON', 'Mensaje_Original', 'Creado_Por',
      'total_sheru', 'total_cliente', 'estado_pago', 'fecha_pago', 'archivado'
    ];
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers])
      .setBackground('#1F4E79').setFontColor('#FFFFFF')
      .setFontWeight('bold').setFontFamily('Arial').setFontSize(10);
    sheet.setFrozenRows(1);
  }

  const timestamp    = new Date();
  const idPedido     = 'PED-' + String(sheet.getLastRow()).padStart(4, '0');
  const datosCliente = buscarCliente(ss, pedido.cliente_id);
  const canal        = datosCliente.canal || '';

  const preciosMap = _cargarPrecios(ss);
  const markupsMap = _cargarMarkups(ss);
  const markup     = markupsMap[canal.toUpperCase()] || markupsMap['CHINOS'] || 1.095;

  let totalSheru   = 0;
  let totalCliente = 0;
  const itemsConPrecios = (pedido.items || []).map(item => {
    const pSheru   = _buscarPrecio(preciosMap, item.producto);
    const pCliente = Math.round(pSheru * markup * 100) / 100;
    const cant     = parseInt(item.cantidad) || 0;
    totalSheru   += pSheru   * cant;
    totalCliente += pCliente * cant;
    return { ...item, precio_unit_sheru: pSheru, precio_unit_cliente: pCliente };
  });
  totalSheru   = Math.round(totalSheru   * 100) / 100;
  totalCliente = Math.round(totalCliente * 100) / 100;

  const headersReales = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const fechaStr = Utilities.formatDate(timestamp, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');

  const valoresMap = {
    'ID_Pedido':        idPedido,
    'Pedido_ID':        idPedido,
    'Timestamp':        idPedido,
    'Fecha':            fechaStr,
    'Cliente_ID':       pedido.cliente_id         || '',
    'Cliente_Nombre':   pedido.cliente_detectado  || datosCliente.nombre || '',
    'Canal':            canal,
    'Vendedor':         datosCliente.vendedor      || '',
    'Segmento':         datosCliente.segmento      || '',
    'Total_Unidades':   pedido.total_unidades      || 0,
    'Estado':           'CONFIRMADO',
    'Notas_Pedido':     pedido.notas_pedido        || '',
    'Notas':            pedido.notas_pedido        || '',
    'Items_JSON':       JSON.stringify(itemsConPrecios),
    'Mensaje_Original': pedido.mensaje_original    || '',
    'Creado_Por':       pedido.origen              || 'PWA',
    'total_sheru':      totalSheru,
    'total_cliente':    totalCliente,
    'estado_pago':      'PENDIENTE',
    'fecha_pago':       '',
    'archivado':        false,
  };

  const fila = headersReales.map(h => valoresMap[h] !== undefined ? valoresMap[h] : '');
  sheet.appendRow(fila);

  const bg = canal === 'CHINOS' ? '#FFF2CC' : canal === 'PEPE' ? '#DBEAFE' : '#E2EFDA';
  sheet.getRange(sheet.getLastRow(), 1, 1, fila.length)
    .setBackground(bg).setFontFamily('Arial').setFontSize(10);

  guardarItems(ss, idPedido, pedido.cliente_id, datosCliente, itemsConPrecios, timestamp);

  return {
    success:       true,
    id_pedido:     idPedido,
    total_sheru:   totalSheru,
    total_cliente: totalCliente,
    mensaje:       `Pedido ${idPedido} guardado — ${pedido.total_unidades} unidades`
  };
}

// ── GUARDAR ITEMS — v2.0 ──────────────────────────────────────
function guardarItems(ss, idPedido, clienteId, datosCliente, items, timestamp) {
  let sheet = ss.getSheetByName('CS_Items');
  if (!sheet) {
    sheet = ss.insertSheet('CS_Items');
    const headers = [
      'ID_Pedido', 'Fecha', 'Cliente_ID', 'Cliente_Nombre', 'Canal',
      'Fragancia', 'Producto', 'Cantidad', 'Flag', 'Alias_Usado', 'Nota',
      'precio_unit_sheru', 'precio_unit_cliente'
    ];
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers])
      .setBackground('#375623').setFontColor('#FFFFFF')
      .setFontWeight('bold').setFontFamily('Arial').setFontSize(10);
    sheet.setFrozenRows(1);
  }

  const headersReales = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const fecha = Utilities.formatDate(timestamp, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');

  const filas = (items || []).map(item => {
    const vals = {
      'ID_Pedido':           idPedido,
      'Fecha':               fecha,
      'Cliente_ID':          clienteId              || '',
      'Cliente_Nombre':      datosCliente.nombre    || '',
      'Canal':               datosCliente.canal     || '',
      'Fragancia':           item.fragancia         || '',
      'Producto':            item.producto          || '',
      'Cantidad':            item.cantidad          || 0,
      'Flag':                item.flag              || 'OK',
      'Alias_Usado':         item.alias_usado       || '',
      'Nota':                item.nota              || '',
      'precio_unit_sheru':   item.precio_unit_sheru   || 0,
      'precio_unit_cliente': item.precio_unit_cliente || 0,
    };
    return headersReales.map(h => vals[h] !== undefined ? vals[h] : '');
  });

  if (filas.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
  }
}

// ── HELPERS DE PRECIOS ────────────────────────────────────────
function _cargarPrecios(ss) {
  const sh = ss.getSheetByName('CS_Precios_Sheru');
  if (!sh) return {};
  const map = {};
  sh.getDataRange().getValues().slice(1).forEach(r => {
    const nombreParser = (r[0] || '').toString().trim();
    const precio       = parseFloat((r[2] || '').toString().replace('$', '').replace(',', '.')) || 0;
    if (nombreParser && precio > 0) map[nombreParser.toLowerCase()] = precio;
  });
  return map;
}

function _cargarMarkups(ss) {
  const sh = ss.getSheetByName('CS_Segmentos');
  if (!sh) return { 'CHINOS': 1.095 };
  const map = {};
  sh.getDataRange().getValues().slice(2).forEach(r => {
    const seg    = (r[0] || '').toString().trim().toUpperCase();
    const markup = parseFloat((r[3] || '').toString().replace('x', '')) || 0;
    if (seg && markup) map[seg] = markup;
  });
  return map;
}

function _buscarPrecio(preciosMap, productoNombre) {
  if (!productoNombre) return 0;
  return preciosMap[productoNombre.toString().toLowerCase().trim()] || 0;
}

function _normalizarProducto(nombre) {
  if (!nombre) return '';
  return nombre.toString().trim().replace(/\s*\(auto\)\s*$/i, '').trim();
}

// ── OBTENER CONSOLIDADO — v2.4 ────────────────────────────────
function obtenerConsolidado(desde, hasta, incluirArchivados) {
  const ss        = SpreadsheetApp.openById(SHEET_ID);
  const shItems   = ss.getSheetByName('CS_Items');
  const shPedidos = ss.getSheetByName('CS_Pedidos');
  if (!shItems || shItems.getLastRow() < 2) return { items: [], total_unidades: 0 };

  const pedidosActivos = new Set();
  if (!incluirArchivados && shPedidos && shPedidos.getLastRow() > 1) {
    const datP  = shPedidos.getDataRange().getValues();
    const hdP   = datP[0];
    const iId   = hdP.indexOf('ID_Pedido');
    const iArch = hdP.indexOf('archivado');
    if (iId !== -1) {
      datP.slice(1).forEach(r => {
        if (r[iArch] !== true && r[iArch] !== 'TRUE') {
          pedidosActivos.add(r[iId].toString());
        }
      });
    }
  }

  const datos      = shItems.getDataRange().getValues();
  const headers    = datos[0];
  const iFragancia = headers.indexOf('Fragancia');
  const iProducto  = headers.indexOf('Producto');
  const iCantidad  = headers.indexOf('Cantidad');
  const iFecha     = headers.indexOf('Fecha');
  const iPedidoId  = headers.indexOf('ID_Pedido');

  function toDateStr(val) {
    if (!val) return '';
    if (val instanceof Date) return Utilities.formatDate(val, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
    return val.toString().substring(0, 10);
  }

  const filas = datos.slice(1).filter(row => {
    if (!incluirArchivados && pedidosActivos.size > 0) {
      if (!pedidosActivos.has(row[iPedidoId].toString())) return false;
    }
    const f = toDateStr(row[iFecha]);
    if (desde && f < desde) return false;
    if (hasta && f > hasta) return false;
    return true;
  });

  const mapa = {};
  filas.forEach(row => {
    const productoNorm = _normalizarProducto(row[iProducto]);
    const clave = `${row[iFragancia]}||${productoNorm}`;
    if (!mapa[clave]) mapa[clave] = { fragancia: row[iFragancia], producto: productoNorm, cantidad: 0 };
    mapa[clave].cantidad += parseInt(row[iCantidad]) || 0;
  });

  const items = Object.values(mapa).sort((a, b) => b.cantidad - a.cantidad);
  return { items, total_unidades: items.reduce((s, i) => s + i.cantidad, 0), desde, hasta };
}

// ── OBTENER PEDIDOS — v2.7 ────────────────────────────────────
// FIX 2: se eliminó el filtro por archivado.
// Los pedidos en CS_Pedidos son visibles independientemente del flag archivado.
// Los pedidos eliminados definitivamente ya no están en CS_Pedidos (fueron movidos
// a CS_Pedidos_Archivo por eliminarPedidoAdmin), por lo que no aparecen aquí.
function obtenerPedidos(filtro) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Pedidos');
  if (!sheet || sheet.getLastRow() < 2) return { pedidos: [] };

  const datos   = sheet.getDataRange().getValues();
  const headers = datos[0];

  const pedidos = datos.slice(1)
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] instanceof Date
          ? Utilities.formatDate(row[i], 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss')
          : row[i];
      });
      try { obj.Items_JSON = JSON.parse(obj.Items_JSON); } catch (e) { obj.Items_JSON = []; }
      return obj;
    });

  if (filtro?.hoy) {
    const hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
    return { pedidos: pedidos.filter(p => (p.Fecha || '').toString().startsWith(hoy)) };
  }

  if (filtro?.vendedor_id) {
    return { pedidos: pedidos.filter(p => p.Vendedor === filtro.vendedor_id) };
  }

  return { pedidos };
}

// ── OBTENER CLIENTES — v2.7 ───────────────────────────────────
// FIX 1: ahora retorna todos los campos incluyendo notas (col 8)
// y frecuencia_pedido (col 9), que antes se omitían por índice posicional.
function obtenerClientes(canal) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Clientes');
  if (!sheet) return { clientes: [] };

  let clientes = sheet.getDataRange().getValues().slice(1)
    .filter(row => row[0] && !row[0].toString().startsWith('📌'))
    .map(row => ({
      id               : row[0],
      nombre           : row[1],
      canal            : row[2],
      vendedor         : row[3],
      direccion        : row[4],
      telefono         : row[5],
      segmento         : row[6],
      estado           : row[7],
      notas            : row[8] || '',
      frecuencia_pedido: row[9] || '',
    }))
    .filter(c => {
      const est = (c.estado || '').toString().toUpperCase();
      return est === 'ACTIVO' || est === '' || !c.estado;
    });

  if (canal) clientes = clientes.filter(c => c.canal === canal.toUpperCase());

  return { clientes };
}

// ── MARCAR PAGADO ─────────────────────────────────────────────
function marcarPagado(pedidoId) {
  if (!pedidoId) return { ok: false, mensaje: 'pedidoId requerido' };

  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Pedidos');
  if (!sheet) return { ok: false, mensaje: 'CS_Pedidos no encontrada' };

  const datos   = sheet.getDataRange().getValues();
  const headers = datos[0];
  const iId        = headers.indexOf('ID_Pedido');
  const iPago      = headers.indexOf('estado_pago');
  const iFechaPago = headers.indexOf('fecha_pago');

  if (iPago === -1) return { ok: false, mensaje: 'Columna estado_pago no encontrada.' };

  for (let i = 1; i < datos.length; i++) {
    if (datos[i][iId].toString() === pedidoId.toString()) {
      const fechaStr = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');
      sheet.getRange(i + 1, iPago + 1).setValue('PAGADO');
      if (iFechaPago !== -1) sheet.getRange(i + 1, iFechaPago + 1).setValue(fechaStr);
      return { ok: true, pedido_id: pedidoId, fecha_pago: fechaStr };
    }
  }
  return { ok: false, mensaje: `Pedido ${pedidoId} no encontrado` };
}

// ── ELIMINAR PEDIDO → ARCHIVO ─────────────────────────────────
function eliminarPedido(pedidoId) {
  if (!pedidoId) return { ok: false, mensaje: 'pedidoId requerido' };

  const ss       = SpreadsheetApp.openById(SHEET_ID);
  const shOrigen = ss.getSheetByName('CS_Pedidos');
  if (!shOrigen) return { ok: false, mensaje: 'CS_Pedidos no encontrada' };

  const datos   = shOrigen.getDataRange().getValues();
  const headers = datos[0];
  const iId     = headers.indexOf('ID_Pedido');
  const iPago   = headers.indexOf('estado_pago');
  const iArch   = headers.indexOf('archivado');

  if (iPago === -1 || iArch === -1) {
    return { ok: false, mensaje: 'Columnas de pago/archivo no encontradas.' };
  }

  let filaIdx = -1;
  for (let i = 1; i < datos.length; i++) {
    if (datos[i][iId].toString() === pedidoId.toString()) { filaIdx = i; break; }
  }
  if (filaIdx === -1) return { ok: false, mensaje: `Pedido ${pedidoId} no encontrado` };

  const fila       = datos[filaIdx];
  const estadoPago = (fila[iPago] || '').toString();
  const archivado  = fila[iArch];

  if (estadoPago !== 'PAGADO') {
    return { ok: false, mensaje: `El pedido ${pedidoId} debe estar marcado como PAGADO antes de eliminar` };
  }
  if (archivado !== true && archivado !== 'TRUE') {
    return { ok: false, mensaje: `El pedido ${pedidoId} debe estar archivado antes de eliminar` };
  }

  let shArchivo = ss.getSheetByName('CS_Pedidos_Archivo');
  if (!shArchivo) {
    shArchivo = ss.insertSheet('CS_Pedidos_Archivo');
    shArchivo.getRange(1, 1, 1, headers.length + 1)
      .setValues([[...headers, 'fecha_eliminacion']])
      .setBackground('#f3e8ff').setFontWeight('bold').setFontFamily('Arial').setFontSize(10);
    shArchivo.setFrozenRows(1);
  }

  const fechaEliminacion = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');
  shArchivo.appendRow([...fila, fechaEliminacion]);
  shOrigen.deleteRow(filaIdx + 1);

  return { ok: true, pedido_id: pedidoId, mensaje: `Pedido ${pedidoId} movido a archivo correctamente` };
}

// ── HELPER — columna ID de CS_Pedidos ────────────────────────
function _getIdCol(headers) {
  const candidatos = ['ID_Pedido', 'Pedido_ID', 'Timestamp', 'id_pedido'];
  for (var i = 0; i < candidatos.length; i++) {
    var idx = headers.indexOf(candidatos[i]);
    if (idx !== -1) return idx;
  }
  return 0;
}

// ── OBTENER PEDIDO DETALLE — Sprint C' ───────────────────────
function obtenerPedidoDetalle(pedidoId, email) {
  if (!esAdmin_(email)) return { error: 'Sin permisos' };
  if (!pedidoId)        return { error: 'pedidoId requerido' };

  const ss  = SpreadsheetApp.openById(SHEET_ID);
  const shP = ss.getSheetByName('CS_Pedidos');
  const shI = ss.getSheetByName('CS_Items');

  if (!shP) return { error: 'CS_Pedidos no encontrada' };

  const datP = shP.getDataRange().getValues();
  const hdP  = datP[0];
  const iIdP = _getIdCol(hdP);

  let pedido = null;
  for (let i = 1; i < datP.length; i++) {
    if (datP[i][iIdP].toString() === pedidoId.toString()) {
      pedido = {};
      hdP.forEach((h, j) => {
        pedido[h] = datP[i][j] instanceof Date
          ? Utilities.formatDate(datP[i][j], 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss')
          : datP[i][j];
      });
      break;
    }
  }

  if (!pedido) return { error: `Pedido ${pedidoId} no encontrado` };

  const items = [];
  if (shI && shI.getLastRow() > 1) {
    const datI = shI.getDataRange().getValues();
    const hdI  = datI[0];
    const iIdI = _getIdCol(hdI);
    for (let i = 1; i < datI.length; i++) {
      if (datI[i][iIdI].toString() === pedidoId.toString()) {
        const item = {};
        hdI.forEach((h, j) => { item[h] = datI[i][j]; });
        items.push(item);
      }
    }
  }

  return { pedido, items };
}

// ── EDITAR PEDIDO — Sprint C' ────────────────────────────────
function editarPedido(pedidoId, cambios, email) {
  if (!esAdmin_(email)) return { ok: false, mensaje: 'Sin permisos' };
  if (!pedidoId)        return { ok: false, mensaje: 'pedidoId requerido' };

  cambios = cambios || {};

  const ss  = SpreadsheetApp.openById(SHEET_ID);
  const shP = ss.getSheetByName('CS_Pedidos');
  if (!shP) return { ok: false, mensaje: 'CS_Pedidos no encontrada' };

  const datP = shP.getDataRange().getValues();
  const hdP  = datP[0];
  const iIdP = _getIdCol(hdP);

  let filaNum  = -1;
  let filaData = null;
  for (let i = 1; i < datP.length; i++) {
    if (datP[i][iIdP].toString() === pedidoId.toString()) {
      filaNum  = i + 1;
      filaData = datP[i];
      break;
    }
  }
  if (filaNum === -1) return { ok: false, mensaje: `Pedido ${pedidoId} no encontrado` };

  function setCol(headerName, valor) {
    const idx = hdP.indexOf(headerName);
    if (idx !== -1) shP.getRange(filaNum, idx + 1).setValue(valor);
  }

  if (cambios.cliente_nombre !== undefined) setCol('Cliente_Nombre', cambios.cliente_nombre);
  if (cambios.notas_pedido !== undefined) {
    setCol('Notas_Pedido', cambios.notas_pedido);
    setCol('Notas',        cambios.notas_pedido);
  }
  if (cambios.estado_pago !== undefined) setCol('estado_pago', cambios.estado_pago.toUpperCase());

  if (Array.isArray(cambios.items)) {
    const canal      = (filaData[hdP.indexOf('Canal')] || '').toString();
    const clienteId  = (filaData[hdP.indexOf('Cliente_ID')] || '').toString();
    const preciosMap = _cargarPrecios(ss);
    const markupsMap = _cargarMarkups(ss);
    const markup     = markupsMap[canal.toUpperCase()] || markupsMap['CHINOS'] || 1.095;

    const shI = ss.getSheetByName('CS_Items');
    if (shI && shI.getLastRow() > 1) {
      const datI = shI.getDataRange().getValues();
      const hdI  = datI[0];
      const iIdI = _getIdCol(hdI);
      for (let i = datI.length - 1; i >= 1; i--) {
        if (datI[i][iIdI].toString() === pedidoId.toString()) {
          shI.deleteRow(i + 1);
        }
      }
    }

    let totalSheru   = 0;
    let totalCliente = 0;

    const itemsConPrecios = cambios.items.map(function(item) {
      const pSheru   = _buscarPrecio(preciosMap, item.producto);
      const pCliente = Math.round(pSheru * markup * 100) / 100;
      const cant     = parseInt(item.cantidad) || 0;
      totalSheru   += pSheru   * cant;
      totalCliente += pCliente * cant;
      return {
        fragancia:           item.fragancia    || '',
        producto:            item.producto,
        cantidad:            cant,
        flag:                item.flag         || 'OK',
        alias_usado:         item.alias_usado  || '',
        nota:                item.nota         || '',
        precio_unit_sheru:   pSheru,
        precio_unit_cliente: pCliente,
      };
    });

    totalSheru   = Math.round(totalSheru   * 100) / 100;
    totalCliente = Math.round(totalCliente * 100) / 100;

    const datosCliente = buscarCliente(ss, clienteId);
    guardarItems(ss, pedidoId, clienteId, datosCliente, itemsConPrecios, new Date());

    setCol('total_sheru',    totalSheru);
    setCol('total_cliente',  totalCliente);
    setCol('Total_Unidades', cambios.items.reduce(function(s, i) { return s + (parseInt(i.cantidad) || 0); }, 0));
    setCol('Items_JSON',     JSON.stringify(itemsConPrecios));
  }

  const ahora      = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');
  const hdActuales = shP.getRange(1, 1, 1, shP.getLastColumn()).getValues()[0];
  let iEditadoPor  = hdActuales.indexOf('editado_por');
  let iFechaEdic   = hdActuales.indexOf('fecha_edicion');

  if (iEditadoPor === -1) {
    const nextCol = shP.getLastColumn() + 1;
    shP.getRange(1, nextCol).setValue('editado_por');
    iEditadoPor = nextCol - 1;
  }
  if (iFechaEdic === -1) {
    const nextCol = shP.getLastColumn() + 1;
    shP.getRange(1, nextCol).setValue('fecha_edicion');
    iFechaEdic = nextCol - 1;
  }

  shP.getRange(filaNum, iEditadoPor + 1).setValue(email || '');
  shP.getRange(filaNum, iFechaEdic  + 1).setValue(ahora);

  return { ok: true, pedido_id: pedidoId, mensaje: `Pedido ${pedidoId} actualizado` };
}

// ── ELIMINAR PEDIDO ADMIN — v2.7 ─────────────────────────────
// FIX 4: CS_Pedidos_Archivo se crea/actualiza siempre con los headers
// correctos: todos los de CS_Pedidos (19 cols actuales) + fecha_eliminacion
// + eliminado_por = 21 cols total. El appendRow copia la fila entera de
// CS_Pedidos (19 valores) + 2 extras = 21 valores → alineación perfecta.
function eliminarPedidoAdmin(pedidoId, email) {
  if (!esAdmin_(email)) return { ok: false, mensaje: 'Sin permisos' };
  if (!pedidoId)        return { ok: false, mensaje: 'pedidoId requerido' };

  const ss       = SpreadsheetApp.openById(SHEET_ID);
  const shOrigen = ss.getSheetByName('CS_Pedidos');
  if (!shOrigen) return { ok: false, mensaje: 'CS_Pedidos no encontrada' };

  const datos   = shOrigen.getDataRange().getValues();
  const headers = datos[0];  // headers actuales de CS_Pedidos (19 cols)
  const iId     = _getIdCol(headers);

  let filaIdx = -1;
  for (let i = 1; i < datos.length; i++) {
    if (datos[i][iId].toString() === pedidoId.toString()) { filaIdx = i; break; }
  }
  if (filaIdx === -1) return { ok: false, mensaje: `Pedido ${pedidoId} no encontrado` };

  const fila = datos[filaIdx];  // 19 valores

  // Limpiar CS_Items antes de eliminar el pedido
  const shItems = ss.getSheetByName('CS_Items');
  if (shItems && shItems.getLastRow() > 1) {
    const datItems = shItems.getDataRange().getValues();
    const hdItems  = datItems[0];
    const iIdItems = _getIdCol(hdItems);
    for (let i = datItems.length - 1; i >= 1; i--) {
      if (datItems[i][iIdItems].toString() === pedidoId.toString()) {
        shItems.deleteRow(i + 1);
      }
    }
  }

  // Headers correctos del archivo = todos los de CS_Pedidos + 2 extras
  const headersArchivo = [...headers, 'fecha_eliminacion', 'eliminado_por'];

  let shArchivo = ss.getSheetByName('CS_Pedidos_Archivo');
  if (!shArchivo) {
    // Crear sheet nuevo con headers correctos
    shArchivo = ss.insertSheet('CS_Pedidos_Archivo');
    shArchivo.getRange(1, 1, 1, headersArchivo.length)
      .setValues([headersArchivo])
      .setBackground('#f3e8ff').setFontWeight('bold').setFontFamily('Arial').setFontSize(10);
    shArchivo.setFrozenRows(1);
  } else {
    // Actualizar el header row para que coincida con la estructura actual
    // (puede haber quedado desincronizado si CS_Pedidos creció en columnas)
    const colsNecesarias = headersArchivo.length;
    const colsActuales   = shArchivo.getLastColumn();
    // Expandir el rango si hace falta
    if (colsNecesarias > colsActuales) {
      shArchivo.getRange(1, 1, 1, colsNecesarias).setValues([headersArchivo]);
    } else {
      shArchivo.getRange(1, 1, 1, colsNecesarias).setValues([headersArchivo]);
    }
  }

  const fechaStr = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd HH:mm:ss');
  // appendRow: 19 cols de fila + fecha_eliminacion + eliminado_por = 21 valores
  shArchivo.appendRow([...fila, fechaStr, email || '']);
  shOrigen.deleteRow(filaIdx + 1);

  return {
    ok:        true,
    pedido_id: pedidoId,
    mensaje:   `Pedido ${pedidoId} eliminado y archivado correctamente`
  };
}

// ── OBTENER CATÁLOGO — Sprint B ───────────────────────────────
function obtenerCatalogo(canal) {
  const ss = SpreadsheetApp.openById(SHEET_ID);

  const { clientes } = obtenerClientes(canal);

  const shPrecios = ss.getSheetByName('CS_Precios_Sheru');
  const productos = [];
  if (shPrecios) {
    const headers    = shPrecios.getDataRange().getValues()[0];
    const iTieneFrag = headers.indexOf('tiene_fragancia');
    shPrecios.getDataRange().getValues().slice(1).forEach(r => {
      const nombre = (r[0] || '').toString().trim();
      const precio = parseFloat((r[2] || '').toString().replace('$', '').replace(',', '.')) || 0;
      const val       = iTieneFrag >= 0 ? r[iTieneFrag] : true;
      const tieneFrag = (val === true || String(val).toUpperCase() === 'TRUE');
      if (nombre && precio > 0) productos.push({ nombre, precio, tiene_fragancia: tieneFrag });
    });
  }

  const shFrag = ss.getSheetByName('CS_Fragancias');
  const fragancias = {};
  if (shFrag) {
    shFrag.getDataRange().getValues().slice(1).forEach(r => {
      const fragancia = (r[0] || '').toString().trim();
      const producto  = (r[1] || '').toString().trim();
      if (!fragancia || !producto) return;
      if (!fragancias[producto]) fragancias[producto] = [];
      if (!fragancias[producto].includes(fragancia)) fragancias[producto].push(fragancia);
    });
    Object.keys(fragancias).forEach(k => fragancias[k].sort((a, b) => a.localeCompare(b, 'es')));
  }

  return { clientes, productos, fragancias };
}

// ── PARSEAR PEDIDO DESDE APP (texto) ─────────────────────────
function parsearDesdeApp(mensaje, clienteId) {
  try {
    return parsearPedido(mensaje, clienteId);
  } catch (e) {
    return { error: true, mensaje: 'Error en parser: ' + e.toString() };
  }
}

// ── PARSEAR PEDIDO DESDE IMAGEN ───────────────────────────────
function parsearDesdeImagen(imageBase64, mimeType, clienteId) {
  try {
    return parsearConImagen(imageBase64, mimeType || 'image/jpeg', clienteId || null);
  } catch (e) {
    return { error: true, mensaje: 'Error en parser de imagen: ' + e.toString() };
  }
}

// ── HELPER — buscar cliente ───────────────────────────────────
function buscarCliente(ss, clienteId) {
  try {
    const sheet = ss.getSheetByName('CS_Clientes');
    if (!sheet) return {};
    const fila = sheet.getDataRange().getValues().slice(1).find(r => r[0] === clienteId);
    if (!fila) return {};
    return { nombre: fila[1], canal: fila[2], vendedor: fila[3], segmento: fila[6] };
  } catch (e) { return {}; }
}

// ── HELPERS DE RESPUESTA ──────────────────────────────────────
function respuestaOK(data) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function respuestaError(mensaje) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, error: mensaje }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── OBTENER FINANZAS — v2.7 ───────────────────────────────────
// FIX 3: se eliminó el filtro por archivado.
// El filtro de fecha es suficiente para acotar el período.
// Pedidos archivados por el trigger mensual deben seguir contando
// en Finanzas si caen dentro del rango de fechas seleccionado.
function obtenerFinanzas(desde, hasta) {
  const ss        = SpreadsheetApp.openById(SHEET_ID);
  const shPedidos = ss.getSheetByName('CS_Pedidos');
  if (!shPedidos) return { error: 'CS_Pedidos no encontrada' };

  const datos   = shPedidos.getDataRange().getValues();
  const headers = datos[0];

  const iId         = headers.indexOf('ID_Pedido');
  const iClienteId  = headers.indexOf('Cliente_ID');
  const iNombre     = headers.indexOf('Cliente_Nombre');
  const iVendedor   = headers.indexOf('Vendedor');
  const iFecha      = headers.indexOf('Fecha');
  const iEstado     = headers.indexOf('Estado');
  const iPago       = headers.indexOf('estado_pago');
  const iTotSheru   = headers.indexOf('total_sheru');
  const iTotCliente = headers.indexOf('total_cliente');

  function toDateStr(val) {
    if (!val) return '';
    if (val instanceof Date) return Utilities.formatDate(val, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
    return val.toString().substring(0, 10);
  }

  let totalSheruGlobal   = 0;
  let totalClienteGlobal = 0;
  let pendienteGlobal    = 0;
  let pedidosCount       = 0;
  const porCliente  = {};
  const porVendedor = {};

  datos.slice(1).forEach(r => {
    if ((r[iEstado] || '') !== 'CONFIRMADO') return;
    // FIX 3: removido filtro archivado — el rango de fechas es el scope correcto
    const fecha = toDateStr(r[iFecha]);
    if (desde && fecha < desde) return;
    if (hasta && fecha > hasta) return;

    const tSheru     = parseFloat(r[iTotSheru])   || 0;
    const tCliente   = parseFloat(r[iTotCliente]) || 0;
    const estadoPago = (r[iPago] || 'PENDIENTE').toString();
    const cliId      = (r[iClienteId] || '').toString();
    const cliNombre  = (r[iNombre]    || '').toString();
    const vendedor   = (r[iVendedor]  || '').toString();

    totalSheruGlobal   += tSheru;
    totalClienteGlobal += tCliente;
    if (estadoPago === 'PENDIENTE') pendienteGlobal += tCliente;
    pedidosCount++;

    if (!porCliente[cliId]) {
      porCliente[cliId] = { nombre: cliNombre, vendedor, total_sheru: 0, total_cliente: 0, pendiente: 0, pedidos: 0 };
    }
    porCliente[cliId].total_sheru   += tSheru;
    porCliente[cliId].total_cliente += tCliente;
    if (estadoPago === 'PENDIENTE') porCliente[cliId].pendiente += tCliente;
    porCliente[cliId].pedidos++;

    if (vendedor) {
      if (!porVendedor[vendedor]) {
        porVendedor[vendedor] = { total_sheru: 0, total_cliente: 0, pendiente: 0, pedidos: 0 };
      }
      porVendedor[vendedor].total_sheru   += tSheru;
      porVendedor[vendedor].total_cliente += tCliente;
      if (estadoPago === 'PENDIENTE') porVendedor[vendedor].pendiente += tCliente;
      porVendedor[vendedor].pedidos++;
    }
  });

  const r = v => Math.round(v * 100) / 100;

  return {
    resumen: {
      total_sheru:   r(totalSheruGlobal),
      total_cliente: r(totalClienteGlobal),
      margen:        r(totalClienteGlobal - totalSheruGlobal),
      pendiente:     r(pendienteGlobal),
      pedidos_count: pedidosCount,
    },
    por_cliente: Object.entries(porCliente)
      .map(([id, d]) => ({
        id, nombre: d.nombre, vendedor: d.vendedor,
        total_sheru:   r(d.total_sheru),
        total_cliente: r(d.total_cliente),
        pendiente:     r(d.pendiente),
        pedidos:       d.pedidos
      }))
      .sort((a, b) => b.pendiente - a.pendiente),
    por_vendedor: Object.entries(porVendedor)
      .map(([vendedor, d]) => ({
        vendedor,
        total_sheru:   r(d.total_sheru),
        total_cliente: r(d.total_cliente),
        pendiente:     r(d.pendiente),
        pedidos:       d.pedidos
      }))
      .sort((a, b) => b.total_cliente - a.total_cliente),
  };
}

// ── ARCHIVADO MENSUAL AUTOMÁTICO ──────────────────────────────
function archivarPedidosMesAnterior() {
  const ss        = SpreadsheetApp.openById(SHEET_ID);
  const shPedidos = ss.getSheetByName('CS_Pedidos');
  if (!shPedidos || shPedidos.getLastRow() < 2) return;

  const headers    = shPedidos.getRange(1, 1, 1, shPedidos.getLastColumn()).getValues()[0];
  const iArchivado = headers.indexOf('archivado');
  const iFecha     = headers.indexOf('Fecha');
  if (iArchivado === -1 || iFecha === -1) return;

  const ahora        = new Date();
  const mesActual    = ahora.getMonth();
  const mesAnterior  = mesActual === 0 ? 11 : mesActual - 1;
  const anioAnterior = mesActual === 0 ? ahora.getFullYear() - 1 : ahora.getFullYear();

  const datos = shPedidos.getRange(2, 1, shPedidos.getLastRow() - 1, shPedidos.getLastColumn()).getValues();
  let archivados = 0;

  datos.forEach((fila, i) => {
    const fecha       = new Date(fila[iFecha]);
    const yaArchivado = fila[iArchivado] === true || fila[iArchivado] === 'TRUE';
    if (!yaArchivado && fecha.getMonth() === mesAnterior && fecha.getFullYear() === anioAnterior) {
      shPedidos.getRange(i + 2, iArchivado + 1).setValue(true);
      archivados++;
    }
  });

  Logger.log(`Archivado mensual: ${archivados} pedidos del ${mesAnterior + 1}/${anioAnterior}`);
}

// ============================================================
// ===  SPRINT ADMIN — Gestión de Vendedores  =================
// ============================================================

function _generarId(sheet, prefijo) {
  const data = sheet.getDataRange().getValues();
  let max = 0;
  for (let i = 1; i < data.length; i++) {
    const id = String(data[i][0]);
    if (id.startsWith(prefijo + '-')) {
      const num = parseInt(id.replace(prefijo + '-', ''), 10);
      if (!isNaN(num) && num > max) max = num;
    }
  }
  return prefijo + '-' + String(max + 1).padStart(3, '0');
}

function _filaById(sheet, id) {
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) return i + 1;
  }
  return -1;
}

function obtenerVendedores() {
  const ss      = SpreadsheetApp.openById(SHEET_ID);
  const sheet   = ss.getSheetByName('CS_Vendedores');
  if (!sheet) return { vendedores: [] };
  const datos   = sheet.getDataRange().getValues();
  const headers = datos[0];
  const vendedores = [];
  for (let i = 1; i < datos.length; i++) {
    if (!datos[i][0]) continue;
    const obj = {};
    headers.forEach((h, j) => { obj[h] = datos[i][j]; });
    vendedores.push(obj);
  }
  return { vendedores };
}

function crearVendedor(datos) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Vendedores');
  const nombre = (datos.nombre || '').trim();
  const canal  = (datos.canal  || '').trim();
  if (!nombre) return { ok: false, error: 'El nombre es obligatorio' };
  if (!canal)  return { ok: false, error: 'El canal es obligatorio' };
  const id = _generarId(sheet, 'VEN');
  sheet.appendRow([
    id, nombre, canal,
    (datos.telefono           || '').trim(),
    (datos.forma_cobro        || '').trim(),
    (datos.frecuencia_entrega || '').trim(),
    (datos.notas              || '').trim(),
    (datos.email              || '').trim(),
    (datos.rol                || 'VENDEDOR').trim().toUpperCase(),
    'ACTIVO'
  ]);
  return { ok: true, id_vendedor: id, mensaje: 'Vendedor creado correctamente' };
}

function editarVendedor(datos) {
  const id = datos.id_vendedor;
  if (!id) return { ok: false, error: 'id_vendedor requerido' };
  const ss      = SpreadsheetApp.openById(SHEET_ID);
  const sheet   = ss.getSheetByName('CS_Vendedores');
  const rows    = sheet.getDataRange().getValues();
  const headers = rows[0];
  const filaNum = _filaById(sheet, id);
  if (filaNum < 0) return { ok: false, error: 'Vendedor no encontrado' };
  function setCol(nombre, valor) {
    const idx = headers.indexOf(nombre);
    if (idx >= 0) sheet.getRange(filaNum, idx + 1).setValue(valor);
  }
  const c = datos.cambios || {};
  if (c.nombre             !== undefined) setCol('Nombre',             c.nombre);
  if (c.canal              !== undefined) setCol('Canal',              c.canal);
  if (c.telefono           !== undefined) setCol('Teléfono_WhatsApp',  c.telefono);
  if (c.forma_cobro        !== undefined) setCol('Forma_Cobro',        c.forma_cobro);
  if (c.frecuencia_entrega !== undefined) setCol('Frecuencia_Entrega', c.frecuencia_entrega);
  if (c.notas              !== undefined) setCol('Notas',              c.notas);
  if (c.email              !== undefined) setCol('Email',              c.email);
  if (c.rol                !== undefined) setCol('Rol',                c.rol);
  if (c.estado             !== undefined) setCol('Estado',             String(c.estado).toUpperCase());
  return { ok: true, mensaje: 'Vendedor actualizado correctamente' };
}

function eliminarVendedor(datos) {
  const id = datos.id_vendedor;
  if (!id) return { ok: false, error: 'id_vendedor requerido' };
  const ss      = SpreadsheetApp.openById(SHEET_ID);
  const sheetV  = ss.getSheetByName('CS_Vendedores');
  const rowsV   = sheetV.getDataRange().getValues();
  const hdrV    = rowsV[0];
  const idxNom  = hdrV.indexOf('Nombre');
  const filaV   = _filaById(sheetV, id);
  if (filaV < 0) return { ok: false, error: 'Vendedor no encontrado' };
  const nombreVendedor = String(rowsV[filaV - 1][idxNom]).trim();

  const sheetC = ss.getSheetByName('CS_Clientes');
  if (sheetC) {
    const rowsC  = sheetC.getDataRange().getValues();
    const hdrC   = rowsC[0];
    const idxVen = hdrC.indexOf('Vendedor');
    if (idxVen >= 0) {
      for (let r = rowsC.length - 1; r >= 1; r--) {
        if (String(rowsC[r][idxVen]).trim() === nombreVendedor) {
          sheetC.deleteRow(r + 1);
        }
      }
    }
  }

  sheetV.deleteRow(filaV);
  return { ok: true, mensaje: `Vendedor "${nombreVendedor}" y sus clientes eliminados` };
}

// ============================================================
// ===  SPRINT ADMIN — Gestión de Clientes  ===================
// ============================================================

function crearCliente(datos) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('CS_Clientes');
  const nombre = (datos.nombre || '').trim();
  const canal  = (datos.canal  || '').trim();
  if (!nombre) return { ok: false, error: 'El nombre del cliente es obligatorio' };
  if (!canal)  return { ok: false, error: 'El canal es obligatorio' };
  const id = _generarId(sheet, 'CLI');
  sheet.appendRow([
    id, nombre, canal,
    (datos.vendedor          || '').trim(),
    (datos.direccion         || '').trim(),
    (datos.telefono          || '').trim(),
    (datos.segmento_precio   || '').trim(),
    'ACTIVO',
    (datos.notas             || '').trim(),
    (datos.frecuencia_pedido || '').trim()
  ]);
  return { ok: true, id_cliente: id, mensaje: 'Cliente creado correctamente' };
}

function editarCliente(datos) {
  const id = datos.id_cliente;
  if (!id) return { ok: false, error: 'id_cliente requerido' };
  const ss      = SpreadsheetApp.openById(SHEET_ID);
  const sheet   = ss.getSheetByName('CS_Clientes');
  const rows    = sheet.getDataRange().getValues();
  const headers = rows[0];
  const filaNum = _filaById(sheet, id);
  if (filaNum < 0) return { ok: false, error: 'Cliente no encontrado' };
  function setCol(nombre, valor) {
    const idx = headers.indexOf(nombre);
    if (idx >= 0) sheet.getRange(filaNum, idx + 1).setValue(valor);
  }
  const c = datos.cambios || {};
  if (c.nombre            !== undefined) setCol('Nombre_Cliente',   c.nombre);
  if (c.canal             !== undefined) setCol('Canal',            c.canal);
  if (c.vendedor          !== undefined) setCol('Vendedor',         c.vendedor);
  if (c.direccion         !== undefined) setCol('Dirección',        c.direccion);
  if (c.telefono          !== undefined) setCol('Teléfono',         c.telefono);
  if (c.segmento_precio   !== undefined) setCol('Segmento_Precio',  c.segmento_precio);
  if (c.estado            !== undefined) setCol('Estado',           String(c.estado).toUpperCase());
  if (c.notas             !== undefined) setCol('Notas',            c.notas);
  if (c.frecuencia_pedido !== undefined) setCol('Frecuencia_Pedido',c.frecuencia_pedido);
  return { ok: true, mensaje: 'Cliente actualizado correctamente' };
}

function eliminarCliente(datos) {
  const id = datos.id_cliente;
  if (!id) return { ok: false, error: 'id_cliente requerido' };
  const ss      = SpreadsheetApp.openById(SHEET_ID);
  const sheet   = ss.getSheetByName('CS_Clientes');
  const filaNum = _filaById(sheet, id);
  if (filaNum < 0) return { ok: false, error: 'Cliente no encontrado' };
  sheet.deleteRow(filaNum);
  return { ok: true, mensaje: 'Cliente eliminado correctamente' };
}
