# Guía rápida de Cuenti MCP ERP

Esta guía explica cómo conectar un cliente MCP al servidor ERP de forma sencilla y segura.

## Conexión

1. Configura el servidor `https://mcp-api.cuenti.co/mcp` con transporte **Streamable HTTP**.
2. Envía de forma segura el contexto de empresa, sucursal, empleado, zona horaria y autorización.
3. Ejecuta `initialize` y después `tools/list`.
4. Elige la herramienta, valida sus argumentos contra el esquema publicado y realiza la llamada.

Encabezados de contexto:

| Encabezado | Uso |
| --- | --- |
| `X-Auth-Token-empresa` | Identificador de la empresa. |
| `X-Auth-Token-sucursal` | Identificador de la sucursal. |
| `X-Id-Empleado` | Identificador del empleado que ejecuta la operación; no corresponde al ID del usuario del portal (`id_usuario_portal`). |
| `X-gtm` | Zona horaria, normalmente `GMT-0500`. |
| `Authorization` | Token con el formato `Bearer <token>`. |

Mantén las credenciales en la configuración segura de la conexión MCP. Nunca las incluyas en argumentos, ejemplos o respuestas.

## Crear una comanda con IA

Usa `restaurante-comandas-crear`. Revisa la sucursal, el destino, los productos y sus precios con el usuario. Solo después de su aprobación, llama a la herramienta con argumentos como estos (usa los IDs y precios de tu empresa):

```json
{
  "confirmation": "confirm:restaurante-comandas-crear",
  "numero_mesa": 10,
  "id_sucursal": 1,
  "id_empleado": 1,
  "platos": [
    {
      "id_producto": "burger-1",
      "nombre": "Hamburguesa",
      "precio": 25000,
      "cantidad": 2,
      "nota": "Sin cebolla"
    }
  ]
}
```

Para domicilio o para llevar usa `numero_mesa: null` y `domicilio: 1`. Los argumentos van en la raíz, sin `body`. El MCP genera `gui_pedido` y un `sync_uuid` por plato si no los envías. Si una llamada tiene resultado desconocido, comprueba si la comanda ya existe antes de intentar otro envío; no generes identificadores nuevos para reenviar el mismo pedido.

En REST, `POST /api/v1/restaurante/comandas` recibe `{ "items": [...] }`, con `gui_pedido` compartido y `sync_uuid` distinto en cada plato. No envíes `confirmation` a REST. Consulta [el contrato REST](endpoints.md#restaurante-comandas-crear-crear-comanda-de-restaurante).

## Finanzas y documentos

### Compra con factura del proveedor

- En `documentos-crear` usa `tipoDocumento: 7`, `id_consecutivo: 1` y, para guardar el número de la factura del proveedor, `nFactura` (por ejemplo `"PROV-001"`). Para una compra ordinaria no uses el ID de FVCE ni de DSC: `1` corresponde a la compra sin consecutivo electrónico.
- En factura de venta (`tipoDocumento: 1`), `emitir_electronicamente: 1` solicita la emisión en la misma llamada; `0` no la solicita. Comprueba `data.factura_electronica` por separado del resultado del registro. DSC usa su propio consecutivo; con `documento_soporte: { "transmitir": true }` se transmite a la DIAN después de crear el documento y agregar sus retenciones. Sin ese campo solo queda registrado.
- `propina` es opcional, en dinero y no en porcentaje. Se suma al total: productos por 20000 y propina de 2000 se pagan con 22000. No la agregues también como una línea de `objDetalle`.
- Para gasto usa `id_centro_costo` y líneas con `id_plan_cuentas` e `impuestos` con un ID válido, incluso con tarifa cero. `organizacion-centros-costo` permite consultar centros; no hay una consulta pública del plan de cuentas. Para retenciones de compra o DSC usa `retenciones` con `id_tipo_retencion`, no `impuestos`.
- `id_documento` permite referenciar, por ejemplo, un pedido al crear una factura de venta; no copia el pedido ni enlaza una compra a una orden. `fecha_vencimiento` de la compra es del documento, no de un lote.
- Para devolver mercancía de una compra usa `transacciones-notas-crear` con `es_nota_credito: 0` (nota débito interna), el `id_transacion` de la compra y las líneas originales en `objDetalleNota` con las cantidades devueltas. No emite una nota electrónica en nombre del proveedor.

### Pago de una sola factura y aplicación de anticipos

1. Usa [`finanzas-abonos-crear`](endpoints.md#finanzas-abonos-crear-registrar-abono-y-consultar-comprobante) con el `id_transacion` interno de la factura activa con saldo. Sin `id_comprobante_caja` crea un egreso para la compra o un recibo para la venta.
2. Si vas a usar un anticipo existente, conserva su ID de la respuesta a `finanzas-anticipos-proveedores-crear`: `data.data.id_comprobante_caja` en MCP (`data.id_comprobante_caja` en REST). Envía ese ID en `body.id_comprobante_caja`, junto con el `id_transacion` de **una sola** factura del mismo proveedor y sucursal. Usa el banco y el medio del anticipo. Verifica que el valor no exceda la deuda ni el saldo disponible. No crees otro egreso por el mismo dinero.
3. Envía `body.fecha_registro` como texto local con hora, p. ej. `"2026-11-24T12:00:00"`, sin `Z` ni desplazamiento. Una fecha sin hora no se acepta. Los traslados, pagos agrupados y filtros de consultas acotadas sí usan **enteros en milisegundos Unix**.

En una transferencia incluida en `lstPagos` de `documentos-crear`, usa `dinero_entregado` igual a `valor` y `devuelta: 0`. En `finanzas-abonos-crear` no existen esos dos campos.

### Leer el resultado y evitar duplicados

| Operación | ID en la respuesta MCP |
| --- | --- |
| Crear documento | `data.id_transacion` |
| Crear nota | `data.retorno` (ID de la nota) |
| Pagar una factura o aplicar un anticipo | `data[0].id_comprobante_caja`, o `data.retorno` si el pago se confirmó pero no se obtuvo el comprobante |
| Registrar un anticipo o agrupar pagos | `data.data.id_comprobante_caja` |

Un error de validación de entrada no llega al ERP. Un timeout o un resultado desconocido **no garantiza** que el registro se haya revertido. Consulta por ID o verifica si existe en Cuenti antes de reenviar; no repitas un pago confirmado aunque falte el detalle de su comprobante.

### Límites

- El contrato no ofrece retenciones en pagos individuales o agrupados, adjuntos PDF, eventos DIAN de facturas recibidas ni recepción por lote con vencimiento. No presupongas que el registro de un documento cubre esos pasos.
- Se puede distinguir al empleado de la integración usando un empleado ERP dedicado y sus credenciales autorizadas. `X-Id-Empleado` y `id_empleado` identifican al empleado local, no al usuario del portal. No se crea el usuario desde el MCP. Para pruebas de escritura, usa una empresa separada y credenciales autorizadas; los ejemplos no son credenciales de pruebas.
- El REST de crear, listar y anular anticipos, anular abonos y consultar centros de costo usa `{success,data,error,request_id}`. En error, `data=null` y `error={code,message,retryable,field?}`. Las demás operaciones conservan su formato.
- Para anular un documento usa `documentos-anular`, con `id_documento` de `vent_documento` y empleado local. Es una mutación sin cuerpo: el REST público usa POST y responde `ANULADO` o `YA_ESTABA_ANULADO`, no el JSON Java original. No uses la anulación de transacciones para un pedido.
- Los errores REST sin sobre estándar conservan `{error,message,request_id,retryable}`. Un rechazo HTTP 422 puede ampliar solo `message`: `El ERP rechazó la operación. codigo_error:1050:Producto de ejemplo sin existencia`. SQL, trazas, credenciales y mensajes inseguros no se exponen. `erp_mutation_outcome_unknown` exige consultar el estado, no repetir la escritura.
- En terceros, `codigo_tributario: 5` significa No aplica ZZZ. Los contactos omitidos se conservan y `[]` no los elimina. Los campos aceptados no garantizan persistencia en Java de los hallazgos aún pendientes.

| Necesidad | Herramienta y límite |
| --- | --- |
| Cambiar banco, medio o fecha de un comprobante | `finanzas-comprobantes-caja-medio-pago` modifica un comprobante activo de la sucursal, sin cambiar valor ni consecutivo. Envía también los valores que quieres conservar de nota, dígitos y voucher. |
| Trasladar entre bancos o cajas | `finanzas-traslados-crear` registra ambos movimientos entre cuentas distintas. No permite anular el traslado. |
| Agrupar pagos o cobros | `finanzas-comprobantes-caja-multiples-crear` emite un comprobante para 2–400 facturas activas del mismo tercero y sucursal. El total debe coincidir con la suma de los abonos. |
| Registrar un anticipo a proveedor | `finanzas-anticipos-proveedores-crear` registra el egreso sin aplicarlo a una factura. |
| Registrar otros ingresos con recibo | `documentos-crear` con `body.tipoDocumento=6`, `id_plan_cuentas` e `impuestos` en cada línea de concepto, incluso si la tarifa es cero. Incluye el cobro en `lstPagos`. |
| Crear o editar productos | `catalogo-productos-crear` y `catalogo-productos-actualizar`. No cambian existencias ni imágenes. |

El catálogo no incluye edición general de documentos ya registrados (por ejemplo corregir el IVA de una compra), anulación de traslados, ejecución de producción o transformaciones, nómina ni contabilidad.

## Consultas acotadas de caja, bancos, kardex y producción

Son consultas POST de solo lectura: **no requieren confirmación** ni habilitan escrituras. Usa IDs reales de la empresa; los ejemplos no prueban disponibilidad en producción.

| Herramienta | Alcance y límites |
| --- | --- |
| `finanzas-comprobantes-caja-busquedas` | Sucursal positiva y fechas obligatorias, ordenadas, máximo 31 días. `es_ingreso=0` o `1`; omitirlo consulta ambas direcciones y entrega todo o error. Filtros locales AND: `id_cliente`, `id_banco`, `id_medio_pago`, `n_caja` (texto), `es_activo`. |
| `finanzas-bancos-movimientos-busquedas` | Banco positivo en la ruta y sucursal positiva. Hasta 31 días calendario inclusivos GMT-0500; expande a días locales completos, sin precisión intradía. No calcula saldos históricos ni identifica exclusivamente transferencias. |
| `inventario-kardex-busquedas` | Producto y sucursal positivos obligatorios; fechas ordenadas, máximo 31 días. Sin modo todos los productos. Conserva el signo de cantidad y el costo histórico del movimiento; no sustituye ese costo por el catálogo actual ni reconstruye saldos. |
| `operativas-ordenes-produccion-busquedas` | Fija `tipo_documento=12`; no lo envíes. Sucursal y fechas obligatorias, máximo 31 días; conserva grupos, detalle y paginación nativa de documentos. **Cobertura parcial:** líneas comerciales, no consumo real de insumos. Sin filtro `estado` ni bodega. |

Las tres primeras aceptan cuerpo omitido o `{}` para la proyección **SAFE completa**, nunca el resultado crudo del ERP. También aceptan `{"grupos":["nombre_permitido"]}`: lista no vacía, sin duplicados, limitada a los grupos de cada contrato. No aceptan columnas, `detalle` ni paginación artificial. Sus campos visibles se enumeran en la referencia generada desde el registro canónico. Las relaciones ausentes conservan `null`.

Sus respuestas REST usan `{success,data:{items:[...]},error,request_id}`, con caché interna de 60 segundos y `Cache-Control: no-store` para el cliente; los errores usan `data:null` y `error:{code,message,retryable,field?}`. Las fechas de salida se normalizan a epoch-milliseconds. La consulta de producción conserva `documentos` y sus errores planos existentes; exige cuerpo con `grupos` no vacío. No envíes `confirmation` al REST ni lo solicites por tratarse de POST.
