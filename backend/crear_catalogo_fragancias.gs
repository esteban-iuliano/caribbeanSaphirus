// ============================================================
// CaribbeanSaphirus — crear_catalogo_fragancias.gs
// Crea o actualiza la hoja CS_Fragancias en Google Sheets
// con todas las fragancias del catálogo Saphirus Verano 2025
//
// USO:
//   Ejecutar la función crearCatalogoFragancias() una sola vez.
//   Si el catálogo cambia: actualizar CATALOGO_DATA y re-ejecutar.
//
// HOJA RESULTANTE: CS_Fragancias
//   Columna A: Fragancia (nombre oficial)
//   Columna B: Producto
//   Columna C: Familia Olfativa
//
// NOTA: normalizarItems() en parser_pedidos_v2.gs lee esta hoja.
// ============================================================

const SPREADSHEET_ID_CAT = '1rFB9oSt_h7fysTl8zrGzmGmAjzmk1LSHefs-xgz2UAw';
const SHEET_FRAGANCIAS    = 'CS_Fragancias';

// ============================================================
// DATOS DEL CATÁLOGO — fuente: Catálogo Saphirus Verano 2025
// Actualizar aquí cuando cambie el catálogo y re-ejecutar.
// ============================================================
const CATALOGO_DATA = {

  'Aromatizador Textil 250ml': {
    'Floral':         ['Antitabaco','Lilas','Flores Blancas','Flores Silvestres','Lola',
                       'Rosas Sándalo y Violetas','Pétalos de Orquídeas','Peonías y Cedro',
                       'Bamboo','Jazmín','Magnolia y Fresias','Duvet','Lavanda','Rocío','Teakwood'],
    'Frutal':         ['Apple','Cereza Malbec','Bubblegum','Coco Vai','Frutilla','Guaraná',
                       'Hawai','Maracuyá','Papaya','Pitanga','Tropical','Uva','Frutos Patagónicos'],
    'Cítrico':        ['Bergamota y Cedro','Vainilla','Violetas','Citrus','Limón','Linah',
                       'Verbena','Pomelo Rosado'],
    'Cítrica-floral': ['Marino','Fresias y Bergamota','Limón Dulce y Vainilla'],
    'Gourmand':       ['Green','Naranja Pimienta','Oriente','Ambarada'],
    'Símil':          ['Adventure','Amour','Beauty','Bebé','Bella','Black','Blue','Cony','Fama',
                       'Cristóbal','Daniel','Due','Etiqueta','Faren','Flowers','Ghost','Good Woman',
                       'Angel','Apolo','Bad Man','Lucy','Male','Indiana','Hypnotic Scent','Invicto',
                       'Lady','Man','Mery','New York','Nina','Olympic','One Million','Opium','Palace',
                       'Patio','Paula','Polo','Wanted','XS','Yourself','Salvaje','Scandal Man',
                       'Scandal Fem','Tokyo'],
  },

  'Aerosol Aromatizador 280cc': {
    'Floral':         ['Antitabaco','Bamboo','Breeze','Duvet','Flores Blancas','Bouquet Floral',
                       'Clean Cotton','Citronella','Jazmín','Lavanda y Té Verde','Lavanda','Lola',
                       'Palo Santo','Rocío','Magnolia y Fresias','Peonias y Cedro'],
    'Frutal':         ['Vainilla','Violetas','Apple','Bubblegum','Ciruela','Coco Maracuyá','Coco Vai',
                       'Maracuyá','Melón','Damasco','Frutilla','Guaraná','Hawai','Mango','Mix Tropical',
                       'Rosas Tilo','Papaya','Pera y Durazno','Peras y Flores','Pitanga',
                       'Sandía Pepino','Tropical','Uva'],
    'Cítrico':        ['Limón','London','Mandarina','Miel y Limón','Orange','Bergamota y Naranja',
                       'Cítrus','Pomelo Rosado','Linah'],
    'Cítrica-floral': ['Limón Dulce y Vainilla','Marino','Fantasía'],
    'Gourmand':       ['Oriente','Ambarada','Naranja Pimienta','Cappuccino','Manzana Canela',
                       'Green','Café au Chocolat','Naranja y Chocolate','Vainilla Tonka'],
    'Símil':          ['Amour','Verbena','Angel','Apolo','Bebé','Blue','Cristóbal','Daniel','Faren',
                       'Flowers','Cony','Etiqueta','Mery','Mito','Indiana','Invicto','Lady',
                       'New York','Nina','Olympic','One Million','Palace','Patio','Paula','Tokyo','Wanted'],
  },

  'Difusor Aromático 125ml': {
    'Floral':         ['Bamboo','Citronella','Jazmín','Flores Blancas','Clean Cotton','Lavanda',
                       'Violetas','Lavanda y Té Verde','Lavanda Vainilla','Pétalos de Orquídeas',
                       'Lola','Palo Santo','Rocío','Magnolia y Fresias','Vainilla'],
    'Frutal':         ['Damasco','Frutos Patagónicos','Mango','Maracuyá','Pera y Durazno','Hawai',
                       'Papaya','Guaraná','Melón','Tropical','Uva','Peras y Flores','Coco Vai',
                       'Coco Maracuyá','Melocotón Blanco','Apple','Bubblegum'],
    'Cítrico':        ['Limón','Linah','London','Citrus','Miel y Limón','Lima Limón','Bergamota y Cedro'],
    'Cítrica-floral': ['Limón Dulce y Vainilla','Marino','Fresias y Bergamota','Orange',
                       'Verbena','Pomelo Rosado'],
    'Gourmand':       ['Café au Chocolat','Oriente','Ambarada','Vainilla Tonka','Naranja y Chocolate',
                       'Manzana Canela','Naranja Pimienta','Cappuccino','Green'],
    'Símil':          ['Cristóbal','Flowers','Indiana','Adventure','Amour','Bella','Bad Man','Bebé',
                       'Cony','Tokyo','Wanted','Invicto','Mery','Nina','Paula','Patio'],
  },

  'Difusor Premium 130ml': {
    'Floral':         ['Vainilla Oriental','Pétalos de Orquídeas','Flores Blancas','Jazmín Bouquet',
                       'Lavanda y Romero','Eucalipto y Menta'],
    'Frutal':         ['Melocotón Blanco','Vainilla y Coco','Geranio y Frutos Tropicales',
                       'Frutos Patagónicos','Durazno y Azahares','Manzana Verde y Pepino'],
    'Cítrico':        ['Bergamota y Cedro','Cardamomo y Anís'],
    'Ambarada':       ['Verbena Nature','Moras y Naranja','Lima y Pera'],
    'Gourmand':       ['Cookies y Cream','Caramel Jam','Pumpkin Cake','Canela de Ceylán',
                       'Sweet Baby','Lemon Peel','Naranja y Limón'],
  },

  'Mini Concentrado 60ml': {
    'Floral':         ['Bamboo','Flores Blancas','Lavanda','Lola','Antitabaco',
                       'Magnolia y Fresias','Rocío','Vainilla'],
    'Frutal':         ['Bubblegum','Coco Vai','Hawai','Cereza Malbec','Papaya',
                       'Pitanga','Tropical','Uva'],
    'Cítrico':        ['Citrus','Limón','Linah','Verbena'],
    'Cítrica-floral': ['Marino'],
    'Gourmand':       ['Green','Oriente'],
    'Símil':          ['Amour','Angel','Bad Man','Bella','Bebé','Cony','Flowers','Invicto',
                       'Male','Mery','Olympic','One Million','Opium','Paula','Wanted'],
  },

  'Home Spray 500ml': {
    'Floral':         ['Sweet Flower','Breeze','Amapola y Cerezo','Clean Cotton',
                       'Flor de Loto','Lino y Peonias'],
    'Frutal':         ['Mix Tropical','Mango Ananá','Coco Maracuyá','Apple Champagne',
                       'Frambuesa y Rosas','Arándanos y Canela','Uva y Arándanos','Sandía Pepino'],
    'Cítrico':        ['Cítric Wood','Lima Limón','Naranja Pomelo','Pomelo y Menta',
                       'Clementina y Flores Blancas','Fresias y Bergamota'],
    'Gourmand':       ['Grosellas y Nectarina','Vainilla Cream','Fancy Dreams','Mountain Water'],
  },

  'Sensaciones 8gr': {
    'Floral':         ['Aqua Rosé','Bosque de Pinos','Floral','Lavanda','Vainilla','Citronella'],
    'Cítrico':        ['Cítrico','Orange'],
    'Cítrica-floral': ['Brisa Marina'],
    'Gourmand':       ['Manzana Canela'],
  },

  'Air Cool 55gr': {
    'Floral':         ['Acqua','Bamboo','Rocío','Lavanda','Flores Blancas','Vainilla'],
    'Frutal':         ['Frutos Rojos','Manzana Verde','Uva','Chicle','Coco'],
    'Cítrico':        ['Limón'],
  },

  'Route 66': {
    'Frutal':         ['Frutos Rojos','Manzana','Tutti-Frutti','Uva','Tropical'],
    'Cítrico':        ['Cítrico','Naranja','Marino'],
    'Cítrica-floral': ['Naranja Frutilla'],
    'Símil':          ['Polo'],
  },

  'Caritas Aromáticas': {
    'Frutal':         ['Caribe','Manzana','Frutos Rojos','Multifruta'],
    'Cítrico':        ['Lima Limón','Naranja'],
    'Cítrica-floral': ['Aqua'],
    'Símil':          ['Sport'],
  },

  'Aceite Esencial 10ml': {
    'Floral':         ['Bamboo','Citronella','Flores Blancas','Eucaliptus','Jazmín','Lavanda',
                       'Menta','Night Queen',"Dragon's Blood",'Palo Santo','Albahaca y Canela',
                       'Vainilla','White Sage','Rosas','Cedro','Ruda y Romero'],
    'Cítrico':        ['Limón','Linah','Miel y Limón','Orange','Manzana Canela','Green',
                       'Naranja Pimienta'],
    'Frutal':         ['Papaya','Bergamota','Verbena','Frutilla','Mango','Coco Vai'],
    'Ambarada':       ['Amber','Cinnamon','Incienso','Mirra','Musk','Nag Champa','New Delhi',
                       'Oriente','Patchouly','Sándalo','Vrindavan'],
  },

};

// ============================================================
// FUNCIÓN PRINCIPAL — ejecutar una vez desde el editor
// ============================================================
function crearCatalogoFragancias() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID_CAT);

  // Eliminar hoja existente si la hay
  const existente = ss.getSheetByName(SHEET_FRAGANCIAS);
  if (existente) {
    ss.deleteSheet(existente);
    Logger.log('Hoja CS_Fragancias anterior eliminada.');
  }

  // Crear hoja nueva al final
  const sheet = ss.insertSheet(SHEET_FRAGANCIAS);

  // Encabezados
  const headers = ['Fragancia', 'Producto', 'Familia'];
  sheet.getRange(1, 1, 1, 3).setValues([headers]);
  sheet.getRange(1, 1, 1, 3)
    .setBackground('#1a1a2e')
    .setFontColor('#ffffff')
    .setFontWeight('bold');

  // Construir filas
  const filas = [];
  for (const producto in CATALOGO_DATA) {
    const familias = CATALOGO_DATA[producto];
    for (const familia in familias) {
      const fragancias = familias[familia];
      for (const fragancia of fragancias) {
        filas.push([fragancia, producto, familia]);
      }
    }
  }

  // Escribir en batch
  sheet.getRange(2, 1, filas.length, 3).setValues(filas);

  // Formato básico
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, 3);

  Logger.log('CS_Fragancias creada con ' + filas.length + ' filas.');
  Logger.log('Fragancias únicas: ' + contarUnicas(filas));
}

function contarUnicas(filas) {
  const set = new Set();
  filas.forEach(f => {
    const norm = f[0].toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    set.add(norm);
  });
  return set.size;
}

// ============================================================
// TEST — verificar datos antes de crear la hoja
// ============================================================
function testCatalogoData() {
  let total = 0;
  const productos = Object.keys(CATALOGO_DATA);
  productos.forEach(p => {
    const familias = CATALOGO_DATA[p];
    let subtotal = 0;
    Object.values(familias).forEach(frags => subtotal += frags.length);
    Logger.log(p + ': ' + subtotal + ' fragancias');
    total += subtotal;
  });
  Logger.log('─────────────────────────');
  Logger.log('TOTAL: ' + total + ' filas | ' + productos.length + ' productos');
}
