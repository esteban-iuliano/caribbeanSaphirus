# Backend (Google Apps Script) — respaldo

Copia de respaldo del código del backend de CaribbeanSaphirus. **La versión en producción vive en Apps Script**; esta carpeta sirve para recuperar el código si se pierde o se rompe.

- Proyecto Apps Script: `caribbean-saphirus` (standalone), ID `14EhF64-4xZH9d4vInpDD5jfnDiIDRNt696wBZNFq_xrqUOjZErsMWHSn`, cuenta propietaria de la Hoja de cálculo.
- Fecha del respaldo: 2026-12-07 (implementación **Versión 31**).
- IA desactivada desde la Versión 31: ya no hay API key en el código ni se llama a la API de Claude. El pedido se carga con el formulario.

## Archivos

| Archivo | Qué es |
|---|---|
| `webapp_endpoint.gs` | Router de la web app (/exec), v2.7. Todas las rutas que usa el frontend. |
| `parser_pedidos_v2.gs` | Parser de pedidos con la API de Claude. Desactivado. |
| `mantenimiento.gs` | Funciones de mantenimiento y carga de precios. Ver funciones peligrosas. |
| `limpiar_pedidos.gs` | Limpieza de pedidos. Destructivo. |
| `crear_catalogo_fragancias.gs` | Crea el catálogo de fragancias. Destructivo. |
| `migracion_sprint_b_prima.gs` | Migración puntual del sprint B. |

No incluido a propósito: `Código.gs` (script de carga inicial de uso único, con datos personales de clientes). Está en Apps Script.

## IA desactivada (sin API key)

`parser_pedidos_v2.gs` y la extracción de PDF de `mantenimiento.gs` quedan desactivados a propósito: si algo los llama, devuelven un mensaje claro y no se contacta a ningún servicio externo. `CONFIG.ANTHROPIC_API_KEY` está vacío.

Para reactivar el parser habría que cargar una clave nueva en Propiedades del script (`CLAUDE_API_KEY`) y leerla con `PropertiesService`. **Nunca** escribir una clave en el código ni en el repo.

## Funciones peligrosas (no ejecutar sin confirmar)

- `mantenimiento.gs`: `cargarPreciosSheru`, `eliminarPedidoPorId`, `limpiarTodosLosBorradores`, `actualizarPreciosDesdeSheru` (borra CS_Precios_Sheru y usa un MAPEO fijo de 54 productos).
- `limpiar_pedidos.gs`: borrado de pedidos.
- `crear_catalogo_fragancias.gs`: recrea el catálogo.
- `webapp_endpoint.gs`: `eliminarVendedor` borra también los clientes del vendedor. El endpoint /exec no tiene autenticación.

## Procedimiento de cambio

1. Editar el archivo en Apps Script (o aquí y pegarlo completo).
2. Guardar **no** despliega: ir a Implementar > Gestionar implementaciones > editar > **Nueva versión**. La URL /exec no cambia.
3. Probar en una ventana de incógnito.
4. Rollback: en Gestionar implementaciones, volver a la versión anterior.
5. Actualizar esta copia en una rama + PR, sin la API key.
