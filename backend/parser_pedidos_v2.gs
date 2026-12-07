// ============================================================
// CaribbeanSaphirus — Parser de Pedidos v2.5
// Google Apps Script — Sprint 1 + Image Upload
//
// Cambios v2.5:
//   - Fuente de verdad cambiada: CS_Precios_Sheru → CS_Fragancias
//     CS_Precios_Sheru tiene tipos de producto sin fragancias individuales.
//     CS_Fragancias es la nueva hoja con 409 filas: Fragancia | Producto | Familia
//     Generada por crear_catalogo_fragancias.gs desde catálogo Verano 2025.
//   - leerCatalogo() ahora lee columna A de CS_Fragancias (fragancias reales)
// Cambios v2.4:
//   - Eliminado QUEMA_LIST (CS_Quema) y flag QUEMA
//   - Agregada normalizarItems(): validación post-parse contra catálogo
//   - Claude ya no decide flags — solo transcribe e interpreta
//   - Prompt simplificado: foco en transcripción fiel
// ============================================================

const CONFIG = {
  ANTHROPIC_API_KEY: '',   // IA desactivada (07/12/2026): sin clave en el codigo
  SPREADSHEET_ID:    '1rFB9oSt_h7fysTl8zrGzmGmAjzmk1LSHefs-xgz2UAw',
  MODEL:             'claude-sonnet-5-5',
  SHEET_ALIASES:     'CS_Aliases',
  SHEET_CLIENTES:    'CS_Clientes',
  SHEET_FRAGANCIAS:  'CS_Fragancias',       // fuente de verdad del catálogo (ver crear_catalogo_fragancias.gs)
  SHEET_PEDIDOS:     'CS_Pedidos',
};

// ============================================================
// FUNCIÓN PRINCIPAL — entrada por TEXTO
// ============================================================

function parsearPedido(mensajeTexto, clienteIdOverride = null) {
  const ss        = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const aliases   = leerSheet(ss, CONFIG.SHEET_ALIASES);
  const clientes  = leerSheet(ss, CONFIG.SHEET_CLIENTES);
  const catalogo  = leerCatalogo(ss);          // CS_Fragancias → fragancias reales del catálogo

  const systemPrompt = buildSystemPrompt(aliases, clientes, clienteIdOverride);

  const userContent = [
    {
      type: 'text',
      text: 'Mensaje a parsear:\n"' + mensajeTexto + '"'
    }
  ];

  const respuestaTexto = llamarClaudeAPI(systemPrompt, userContent);
  const pedidoJSON     = extraerJSON(respuestaTexto);

  // Validación post-parse: flags reales contra catálogo
  if (pedidoJSON && pedidoJSON.items) {
    pedidoJSON.items = normalizarItems(pedidoJSON.items, catalogo, aliases);
    // Recalcular campos de revisión
    pedidoJSON.requiere_revision = pedidoJSON.items.some(i => i.flag === 'REVISAR' || i.flag === 'NUEVA');
    pedidoJSON.items_a_revisar   = pedidoJSON.items
      .filter(i => i.flag === 'REVISAR' || i.flag === 'NUEVA')
      .map(i => i.fragancia);
  }

  return pedidoJSON;
}

// ============================================================
// FUNCIÓN PRINCIPAL — entrada por IMAGEN
// ============================================================

function parsearConImagen(imageBase64, mimeType, clienteIdOverride = null) {
  const ss        = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const aliases   = leerSheet(ss, CONFIG.SHEET_ALIASES);
  const clientes  = leerSheet(ss, CONFIG.SHEET_CLIENTES);
  const catalogo  = leerCatalogo(ss);          // CS_Fragancias → fragancias reales del catálogo

  const systemPrompt = buildSystemPrompt(aliases, clientes, clienteIdOverride);

  // Prompt en DOS PASOS — ver comentario en v2.3
  const userContent = [
    {
      type: 'image',
      source: {
        type:       'base64',
        media_type: mimeType || 'image/jpeg',
        data:       imageBase64
      }
    },
    {
      type: 'text',
      text: `Esta es una foto de un pedido de fragancias Saphirus escrito a mano.

INSTRUCCIONES DE LECTURA (seguí estos pasos internamente antes de escribir el JSON):

PASO INTERNO 1 - LEE TODA LA IMAGEN PRIMERO:
Antes de escribir nada, recorre visualmente TODA la imagen de arriba a abajo.
Si el papel tiene DOS COLUMNAS, lee primero toda la columna izquierda completa
(de arriba hacia abajo), luego toda la columna derecha completa (de arriba hacia abajo).
Conta mentalmente cuántos ítems hay en total antes de empezar el JSON.

PASO INTERNO 2 - RESOLUCIÓN DE AMBIGÜEDADES:
Para cada cantidad que veas, aplicá estas reglas:
- 3 vs 5 manuscrito: el "3" tiene curva cerrada arriba; el "5" tiene ángulo recto arriba.
- 6 vs 9 manuscrito: el "6" tiene el círculo ABAJO; el "9" tiene el círculo ARRIBA.
  En este negocio 6 es mucho más frecuente que 9, cuando dudes preferí 6.
- Si ves "Limon" es la fragancia LIMÓN, no confundir con LINAH. Son distintas.
- Si ves "Lady" es la fragancia LADY. Incluila siempre.
- Si ves "Daniel" es la fragancia DANIEL. Incluila siempre.
- No fuerces aliases si el nombre ya es claro.

PASO INTERNO 3 - VERIFICACIÓN ANTES DE ESCRIBIR:
¿Cada ítem del papel tiene su fila en el JSON?
Si contaste 36 ítems en el papel, el JSON debe tener 36 ítems.

REGLAS PARA DUPLICADOS EN LA IMAGEN:
- Misma fragancia dos veces en la MISMA COLUMNA con igual cantidad: error de lectura, incluila UNA sola vez.
- Misma fragancia en COLUMNA IZQUIERDA y COLUMNA DERECHA con cantidades distintas: son dos ítems separados.
- Misma fragancia en ambas columnas con igual cantidad: probable duplicado, incluila UNA sola vez.

TU TAREA: transcribir fielmente lo que ves. No inventes ni corrijas nombres.
La validación contra el catálogo la hace el sistema, no vos.
Para los flags, poné siempre "OK" — el sistema los actualizará.

SALIDA: SOLO EL JSON, sin texto antes ni después. Comenzá con { y terminá con }.`
    }
  ];

  const respuestaTexto = llamarClaudeAPI(systemPrompt, userContent);
  const pedidoJSON     = extraerJSON(respuestaTexto);

  // Validación post-parse: flags reales contra catálogo
  if (pedidoJSON && pedidoJSON.items) {
    pedidoJSON.items = normalizarItems(pedidoJSON.items, catalogo, aliases);
    pedidoJSON.requiere_revision = pedidoJSON.items.some(i => i.flag === 'REVISAR' || i.flag === 'NUEVA');
    pedidoJSON.items_a_revisar   = pedidoJSON.items
      .filter(i => i.flag === 'REVISAR' || i.flag === 'NUEVA')
      .map(i => i.fragancia);
  }

  return pedidoJSON;
}

// ============================================================
// NORMALIZACIÓN POST-PARSE — validación contra catálogo
// ============================================================

/**
 * Para cada ítem que devuelve Claude:
 *   1. Existe exacto en catálogo (match case-insensitive) → OK
 *   2. Existe vía alias en CS_Aliases                     → OK + alias_usado
 *   3. No encontrado                                      → REVISAR
 *
 * Productos sin fragancia (Antihumedad, Antitabaco, Touch) se marcan OK siempre.
 *
 * @param {Array}  items    - ítems del JSON de Claude
 * @param {Set}    catalogo - Set de fragancias normalizadas (minúsculas, sin tildes)
 * @param {Array}  aliases  - filas de CS_Aliases [[alias, correcto, tipo], ...]
 * @returns {Array} ítems con flags actualizados
 */
function normalizarItems(items, catalogo, aliases) {
  // Construir mapa de aliases: texto_normalizado → fragancia_correcta
  const aliasMap = {};
  aliases.forEach(row => {
    const alias     = normalizar(row[0] || '');
    const correcto  = (row[1] || '').trim();
    if (alias && correcto) aliasMap[alias] = correcto;
  });

  // Productos que son su propia fragancia — siempre OK
  const PRODUCTOS_SIN_FRAGANCIA = new Set([
    'antihumedad', 'antitabaco', 'touch completo',
    'touch saphirus + repuesto', 'touch repuesto'
  ]);

  return items.map(item => {
    const fraganciaRaw  = (item.fragancia || '').trim();
    const fragNorm      = normalizar(fraganciaRaw);

    // Producto sin fragancia → OK siempre
    if (PRODUCTOS_SIN_FRAGANCIA.has(fragNorm)) {
      return { ...item, flag: 'OK' };
    }

    // Ítem sin fragancia → REVISAR
    if (!fraganciaRaw) {
      return { ...item, flag: 'REVISAR', nota: 'Sin fragancia detectada' };
    }

    // 1. Match exacto en catálogo
    if (catalogo.has(fragNorm)) {
      return { ...item, flag: 'OK' };
    }

    // 2. Match vía alias
    if (aliasMap[fragNorm]) {
      const fraganciaCorrecta = aliasMap[fragNorm];
      return {
        ...item,
        fragancia:    fraganciaCorrecta,
        flag:         'OK',
        alias_usado:  fraganciaRaw,
      };
    }

    // 3. No encontrado → REVISAR
    return { ...item, flag: 'REVISAR' };
  });
}

/**
 * Normaliza un string para comparación:
 * minúsculas, sin tildes, sin espacios extremos.
 */
function normalizar(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')  // quitar tildes/diacríticos
    .trim();
}

// ============================================================
// LEER CATÁLOGO — CS_Fragancias → Set de fragancias
// ============================================================

/**
 * Lee CS_Fragancias (generada por crear_catalogo_fragancias.gs)
 * y devuelve un Set con todas las fragancias normalizadas.
 * Columna A = Fragancia (nombre oficial del catálogo Saphirus)
 */
function leerCatalogo(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEET_FRAGANCIAS);
  if (!sheet) throw new Error(
    'Sheet "' + CONFIG.SHEET_FRAGANCIAS + '" no encontrada. ' +
    'Ejecutar crear_catalogo_fragancias.gs → crearCatalogoFragancias() primero.'
  );

  const datos = sheet.getDataRange().getValues();
  const fragancias = new Set();

  // Fila 1 = encabezado, desde fila 2 (índice 1)
  for (let i = 1; i < datos.length; i++) {
    const frag = (datos[i][0] || '').toString().trim();  // columna A = Fragancia
    if (frag) {
      fragancias.add(normalizar(frag));
    }
  }

  Logger.log('CS_Fragancias cargada: ' + fragancias.size + ' fragancias únicas');
  return fragancias;
}

// ============================================================
// BUILD SYSTEM PROMPT
// ============================================================

function buildSystemPrompt(aliases, clientes, clienteIdOverride) {

  const aliasesTexto = aliases
    .map(r => '  "' + r[0] + '" → "' + r[1] + '" (' + r[2] + ')')
    .join('\n');

  const clientesTexto = clientes
    .map(r => '  ' + r[0] + ' | ' + r[1] + ' | Canal: ' + r[2] + ' | Vendedor: ' + r[3])
    .join('\n');

  const clienteForzado = clienteIdOverride
    ? '\nCLIENTE YA IDENTIFICADO: ' + clienteIdOverride + ' — no necesitas detectarlo.\n'
    : '';

  return `Sos el parser de pedidos de CaribbeanSaphirus, distribuidor de productos Saphirus.
Tu tarea es interpretar mensajes de pedidos que llegan por WhatsApp y convertirlos en JSON estructurado.
${clienteForzado}
IMPORTANTE: tu trabajo es TRANSCRIBIR e INTERPRETAR fielmente lo que dice el mensaje.
No inventes nombres ni corrijas nada. La validación contra el catálogo la hace el sistema.
Para todos los ítems, poné flag: "OK" — el sistema los validará y actualizará después.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CATÁLOGO DE PRODUCTOS — nombres exactos y palabras clave
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
| Producto (nombre exacto)      | Palabras clave                                      |
|-------------------------------|-----------------------------------------------------|
| Aromatizador Textil 250ml     | textil, tele, (default si no dice nada)             |
| Aerosol Aromatizador 280cc    | aerosol, aerosoles, spray                           |
| Difusor Aromático 125ml       | difusor, difusores                                  |
| Difusor Premium 130ml         | difusor premium, premium                            |
| Mini Concentrado 60ml         | mini, mini concentrado, concentrado                 |
| Home Spray 500ml              | home spray, home, familiar                          |
| Sensaciones 8gr               | sensaciones, sensacion                              |
| Route 66 (auto)               | route, route 66, auto route                         |
| Caritas Aromáticas            | caritas, carita                                     |
| Air Cool 55gr                 | air cool, aircool                                   |
| Sahumerio Premium 15gr        | sahumerio, sahumerios, incienso premium             |
| Aceite Esencial 10ml          | aceite, aceite esencial                             |
| Antihumedad                   | antihumedad, anti humedad                           |
| Antitabaco                    | antitabaco, anti tabaco                             |
| Touch Saphirus + repuesto     | touch completo, touch (cuando dice "completo")      |
| Touch repuesto                | touch repuesto, repuesto touch                      |

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DETECCIÓN DE SECCIONES — REGLA CRÍTICA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Una palabra clave de producto actúa como ENCABEZADO DE SECCIÓN.
Todos los ítems que siguen pertenecen a ese producto hasta que aparezca otro encabezado.

EJEMPLO:
  "12 papaya aerosoles   ← SECCIÓN AEROSOL
   6 rocio               ← aerosol (hereda)
   6 uva difusor         ← NUEVA SECCIÓN: Difusor Aromático
   3 cada antihumedad    ← NUEVA SECCIÓN: Antihumedad
   2 cada touch completo ← NUEVA SECCIÓN: Touch Saphirus + repuesto"

PRODUCTOS SIN FRAGANCIA:
- Antihumedad → fragancia = "Antihumedad"
- Antitabaco  → fragancia = "Antitabaco"
- Touch completo → fragancia = "Touch Completo"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DICCIONARIO DE ALIASES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Aplicar solo cuando el texto es FONÉTICAMENTE similar al alias.
"Limon" es Limón directo — no aplicar alias de Linah.
${aliasesTexto}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CLIENTES REGISTRADOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${clientesTexto}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
REGLAS GENERALES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. DEFAULT de producto = "Aromatizador Textil 250ml" si el mensaje no indica nada
2. El cliente puede estar al principio o al FINAL del mensaje
3. "que no sean de la foto" = no repetir fragancias de góndola (anotar en notas_pedido)
4. "cuarenta y ocho más dos" = 50 total
5. "3 cada" = 3 unidades de cada variante disponible del producto
6. Nunca rechaces un ítem — transcribí lo mejor que puedas con flag "OK"
   (el sistema determinará si existe o no en el catálogo)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FORMATO DE RESPUESTA — JSON puro, sin markdown
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{
  "cliente_detectado": "nombre del cliente o null",
  "cliente_id": "CLI-XXX o null",
  "confianza_cliente": "ALTA | MEDIA | BAJA",
  "producto_default": "Aromatizador Textil 250ml",
  "items": [
    {
      "fragancia": "nombre tal como lo interpretaste",
      "cantidad": 6,
      "producto": "nombre exacto del producto según catálogo",
      "flag": "OK",
      "alias_usado": "lo que escribió el cliente si difiere del nombre normalizado",
      "nota": "observación si la hay"
    }
  ],
  "total_unidades": 0,
  "notas_pedido": "instrucciones especiales del cliente",
  "requiere_revision": false,
  "items_a_revisar": []
}`;
}

// ============================================================
// LLAMADA A CLAUDE API
// ============================================================

function llamarClaudeAPI(systemPrompt, userContent) {
  if (!CONFIG.ANTHROPIC_API_KEY) { throw new Error('Parser de IA desactivado: cargar el pedido con el formulario.'); }
  const url = 'https://api.anthropic.com/v1/messages';

  const payload = {
    model:      CONFIG.MODEL,
    max_tokens: 8192,
    system:     systemPrompt,
    messages: [
      { role: 'user', content: userContent }
    ]
  };

  const options = {
    method:      'post',
    contentType: 'application/json',
    headers: {
      'x-api-key':         CONFIG.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    payload:            JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(url, options);
  const code     = response.getResponseCode();
  const body     = JSON.parse(response.getContentText());

  if (code !== 200) {
    throw new Error('Claude API error ' + code + ': ' + JSON.stringify(body));
  }

  // Sonnet 5.x devuelve bloques 'thinking' antes del texto: elegir por tipo, no por posición
  const textos = (body.content || []).filter(function(b) { return b.type === 'text'; }).map(function(b) { return b.text; });
  if (!textos.length) {
    throw new Error('Respuesta sin bloque de texto: ' + JSON.stringify(body).slice(0, 500));
  }
  return textos.join('\n');
}

// ============================================================
// EXTRAER JSON DE LA RESPUESTA DE CLAUDE
// ============================================================

function extraerJSON(texto) {
  let limpio = texto.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  // Intento 1: parseo directo
  try { return JSON.parse(limpio); } catch (e1) {}

  // Intento 2: buscar desde la clave conocida
  try {
    const idx = limpio.indexOf('{"cliente_detectado"');
    if (idx !== -1) return JSON.parse(limpio.substring(idx));
  } catch (e2) {}

  // Intento 3: bloque { } más grande con estructura válida
  try {
    let mejorJSON = null, mejorLongitud = 0, pos = 0;
    while ((pos = limpio.indexOf('{', pos)) !== -1) {
      let depth = 0, end = pos;
      for (let i = pos; i < limpio.length; i++) {
        if (limpio[i] === '{') depth++;
        else if (limpio[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
      }
      const candidato = limpio.substring(pos, end + 1);
      if (candidato.length > mejorLongitud) {
        try {
          const parsed = JSON.parse(candidato);
          if (parsed.items && Array.isArray(parsed.items)) {
            mejorJSON = parsed; mejorLongitud = candidato.length;
          }
        } catch (e) {}
      }
      pos++;
    }
    if (mejorJSON) return mejorJSON;
  } catch (e3) {}

  // Intento 4: último recurso
  try {
    const lastBrace = limpio.lastIndexOf('{');
    if (lastBrace !== -1) return JSON.parse(limpio.substring(lastBrace));
  } catch (e4) {}

  Logger.log('extraerJSON FALLO. Primeros 500 chars:');
  Logger.log(texto.substring(0, 500));
  return {
    error: true,
    mensaje: 'JSON no encontrado — revisar logs de Apps Script',
    raw: texto.substring(0, 500),
    cliente_detectado: null, cliente_id: null,
    items: [], total_unidades: 0,
    requiere_revision: true,
    items_a_revisar: ['ERROR: parser no pudo extraer JSON']
  };
}

// ============================================================
// HELPER — leer sheet como array de filas
// ============================================================

function leerSheet(ss, nombre) {
  const sheet = ss.getSheetByName(nombre);
  if (!sheet) throw new Error('Sheet "' + nombre + '" no encontrada');

  const datos = sheet.getDataRange().getValues();
  return datos.slice(2).filter(row =>
    row[0] && row[0].toString().trim() !== '' &&
    !row[0].toString().startsWith('📌')
  );
}

// ============================================================
// TESTS
// ============================================================

function testParser() {
  const test1 = `Peonias y Cedro-3, Mery-3, Lady-2, Hawai-5, Patio-5,
Bambo-5, Petalos y Orquidias-4, Jazmin-4, Flores Blancas-4,
Daniel-5, Tokio-3, Pistacho-5, Erba-5, Etiqueta-5,
Bergamota y Cedro-3, Limon-6, Green-6, Oriente-6, Amour-6,
Bella-6, Olympic-6, Polo-6, Cristobal-6, Bebe-6, Cony-6,
On Millon-6, Invicto-6, XS Hombre-6, Duvet-6, Lavanda-6,
Lola-6, Lilas-6, Rocio-6, Magnolia y Fresias-6, Bubblegum-6, Angel-6`;

  const test2 = `Cuarenta y ocho mas dos eh de textiles no mas
y que no sean de la foto ponele poquito de banilla
coco de banilla tiene poco agregale lina, flores blancas,
chicle, pistacho, mas o menos sabes lo que mas se venden.
Mistral eh cuarenta y tres noventa y siete.`;

  const test3 = `12 papaya aerosoles
6 rocio
3 lola
3 mery
3 limon
3 one millon
3 linah
3 uva

6 uva difusor
6 papaya difusor
6 cony
6 rocio
3 cada antihumedad
2 cada touch completo
6 touch repuesto petalos

Pedro Lozano 3025`;

  Logger.log('═══════════════════════════════════');
  Logger.log('TEST 1 — Pedido papel (Gral Paz) via texto');
  Logger.log('Esperado: 36 items, 187 unidades');
  Logger.log('═══════════════════════════════════');
  const r1 = parsearPedido(test1, 'CLI-029');
  Logger.log(JSON.stringify(r1, null, 2));
  Logger.log('Items: ' + (r1.items?.length || 0) + ' | Total: ' + (r1.total_unidades || 0));
  Logger.log('REVISAR: ' + r1.items?.filter(i => i.flag === 'REVISAR').map(i => i.fragancia).join(', '));

  Logger.log('');
  Logger.log('═══════════════════════════════════');
  Logger.log('TEST 2 — Audio chino (Mistral 4397)');
  Logger.log('═══════════════════════════════════');
  const r2 = parsearPedido(test2);
  Logger.log(JSON.stringify(r2, null, 2));

  Logger.log('');
  Logger.log('═══════════════════════════════════');
  Logger.log('TEST 3 — Secciones (Pedro Lozano)');
  Logger.log('═══════════════════════════════════');
  const r3 = parsearPedido(test3);
  Logger.log(JSON.stringify(r3, null, 2));
}

// Test rápido solo de la normalización (sin llamar a Claude)
function testNormalizacion() {
  const ss       = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const catalogo = leerCatalogo(ss);
  const aliases  = leerSheet(ss, CONFIG.SHEET_ALIASES);

  Logger.log('Fragancias en catálogo: ' + catalogo.size);

  const itemsTest = [
    { fragancia: 'Lavanda',      cantidad: 6, producto: 'Aromatizador Textil 250ml', flag: 'OK' },
    { fragancia: 'banilla',      cantidad: 6, producto: 'Aromatizador Textil 250ml', flag: 'OK' },  // alias → Vainilla
    { fragancia: 'chicle',       cantidad: 6, producto: 'Aromatizador Textil 250ml', flag: 'OK' },  // alias → Bubblegum
    { fragancia: 'Pistacho',     cantidad: 5, producto: 'Aromatizador Textil 250ml', flag: 'OK' },  // no existe → REVISAR
    { fragancia: 'XS Hombre',    cantidad: 6, producto: 'Aromatizador Textil 250ml', flag: 'OK' },  // verificar
    { fragancia: 'Antihumedad',  cantidad: 3, producto: 'Antihumedad',               flag: 'OK' },  // sin fragancia → OK siempre
  ];

  const resultado = normalizarItems(itemsTest, catalogo, aliases);
  Logger.log(JSON.stringify(resultado, null, 2));
}
