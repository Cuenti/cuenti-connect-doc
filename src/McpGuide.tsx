export const MCP_SERVER_URL = 'https://mcp-api.cuenti.co/mcp';

const connectionHeaders = [
  ['X-Auth-Token-empresa', 'Identificador de la empresa.'],
  ['X-Auth-Token-sucursal', 'Identificador de la sucursal.'],
  [
    'X-Id-Empleado',
    'Identificador del empleado que ejecuta la operación; no corresponde al ID del usuario del portal (id_usuario_portal).',
  ],
  ['X-gtm', 'Zona horaria, normalmente GMT-0500.'],
  ['Authorization', 'Token con el formato Bearer <token>.'],
];

export const McpGuide = () => (
  <div className="mcp-guide">
    <header className="mcp-guide-hero">
      <p className="eyebrow">Servidor MCP ERP</p>
      <h1>Conectar y usar Cuenti MCP ERP</h1>
      <p>
        Conecta un cliente compatible con MCP y descubre las herramientas del
        ERP Cuenti de forma segura.
      </p>
      <div className="mcp-route-bar">
        <span>Servidor MCP</span>
        <code>{MCP_SERVER_URL}</code>
        <Badge>Streamable HTTP</Badge>
      </div>
    </header>

    <div className="mcp-guide-content">
      <section
        className="mcp-guide-section"
        aria-labelledby="mcp-connect-title"
      >
        <p className="section-index">01 / Conexión</p>
        <h2 id="mcp-connect-title">Conexión rápida</h2>
        <ol className="mcp-steps">
          <li>
            Configura en tu cliente MCP la URL del servidor y el transporte
            <strong> Streamable HTTP</strong>.
          </li>
          <li>
            Envía de forma segura el contexto de empresa, sucursal, empleado,
            zona horaria y autorización.
          </li>
          <li>
            Ejecuta <code>initialize</code> y después <code>tools/list</code>{' '}
            para conocer las herramientas disponibles y sus esquemas.
          </li>
          <li>
            Elige una herramienta, valida sus argumentos y realiza la llamada.
          </li>
        </ol>
        <div className="mcp-callout">
          <strong>No pongas credenciales en los argumentos.</strong> El cliente
          MCP debe mantenerlas en la configuración segura de la conexión.
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Encabezado</th>
                <th>Uso</th>
              </tr>
            </thead>
            <tbody>
              {connectionHeaders.map(([name, description]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                  </td>
                  <td>{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        className="mcp-guide-section mcp-checklist"
        aria-labelledby="mcp-check-title"
      >
        <p className="section-index">02 / Antes de enviar</p>
        <h2 id="mcp-check-title">Lista de verificación</h2>
        <ul>
          <li>
            El cliente está conectado y recibió el esquema con{' '}
            <code>tools/list</code>.
          </li>
          <li>La herramienta corresponde a la necesidad.</li>
          <li>
            Los argumentos coinciden con el esquema de <code>tools/list</code>.
          </li>
          <li>La solicitud no contiene credenciales.</li>
          <li>Para una mutación, explica el cambio y solicita confirmación.</li>
        </ul>
      </section>

      <section
        className="mcp-guide-section"
        aria-labelledby="mcp-erp-use-title"
      >
        <p className="section-index">03 / Operaciones</p>
        <h2 id="mcp-erp-use-title">Servicios y contratos ERP</h2>
        <h3>Registrar una compra y pagar a un proveedor</h3>
        <p>
          Abre cada operación para ver sus ejemplos. En REST envía el JSON como
          cuerpo de la solicitud. En MCP envía ese mismo JSON dentro de{' '}
          <code>body</code> y añade <code>confirmation</code> en la raíz solo
          después de aprobar el registro.
        </p>
        <ol>
          <li>
            Para una compra con factura del proveedor, usa{' '}
            <a href="?endpoint=documentos-crear">documentos-crear</a> con{' '}
            <code>tipoDocumento: 7</code>, <code>id_consecutivo: 1</code> y el
            número del proveedor en <code>nFactura</code>. No uses FVCE ni DSC
            para una compra ordinaria.
          </li>
          <li>
            Para pagar una sola factura con saldo, usa{' '}
            <a href="?endpoint=finanzas-abonos-crear">finanzas-abonos-crear</a>{' '}
            con su <code>id_transacion</code>. Envía <code>fecha_registro</code>{' '}
            como texto, por ejemplo <code>2026-11-24T12:00:00</code>, no solo la
            fecha ni un número Unix.
          </li>
          <li>
            Si ya registraste un anticipo, añade su{' '}
            <code>id_comprobante_caja</code> al abono para aplicarlo a una sola
            factura del mismo proveedor y sucursal. Para un egreso nuevo, omite
            ese campo.
          </li>
        </ol>
        <p>
          Para pagos agrupados, traslados y búsquedas acotadas, sigue el
          contrato de cada operación: esas fechas sí se envían en milisegundos
          Unix. Si el resultado de un registro es desconocido, consulta si quedó
          guardado antes de reintentar.
        </p>
        <p>
          Para devolver mercancía de una compra registrada, usa{' '}
          <a href="?endpoint=transacciones-notas-crear">
            transacciones-notas-crear
          </a>{' '}
          con <code>es_nota_credito: 0</code> (nota débito interna) y los
          detalles originales de la compra. No emite una nota electrónica en
          nombre del proveedor.
        </p>
        <h3>Otras operaciones disponibles</h3>
        <ul>
          <li>
            <a href="?endpoint=finanzas-comprobantes-caja-multiples-crear">
              Agrupar cobros o pagos
            </a>
            : un recibo o egreso para 2–400 facturas del mismo tercero y
            sucursal.
          </li>
          <li>
            <a href="?endpoint=finanzas-comprobantes-caja-medio-pago">
              Editar un comprobante activo
            </a>
            : cambia el banco, el medio de pago o la fecha sin cambiar el valor
            ni el consecutivo.
          </li>
          <li>
            <a href="?endpoint=finanzas-traslados-crear">Registrar traslados</a>
            ,{' '}
            <a href="?endpoint=finanzas-anticipos-proveedores-crear">
              anticipos a proveedores
            </a>{' '}
            y <a href="?endpoint=documentos-crear">otros ingresos con recibo</a>{' '}
            (<code>tipoDocumento=6</code>).
          </li>
          <li>
            <a href="?endpoint=catalogo-productos-crear">Crear productos</a> o{' '}
            <a href="?endpoint=catalogo-productos-actualizar">editarlos</a> sin
            cambiar existencias.
          </li>
          <li>
            Consultar{' '}
            <a href="?endpoint=finanzas-comprobantes-caja-busquedas">
              recibos y egresos
            </a>
            ,{' '}
            <a href="?endpoint=finanzas-bancos-movimientos-busquedas">
              movimientos bancarios
            </a>
            , <a href="?endpoint=inventario-kardex-busquedas">Kárdex</a> u{' '}
            <a href="?endpoint=operativas-ordenes-produccion-busquedas">
              órdenes de producción
            </a>
            . Máximo 31 días por solicitud. Las órdenes muestran encabezado y
            líneas, no consumos reales de insumos.
          </li>
        </ul>
        <p>
          En compras y documentos soporte, <code>documentos-crear</code> acepta{' '}
          <code>retenciones</code> y, para transmitir a la DIAN un documento
          soporte electrónico, <code>documento_soporte.transmitir: true</code>.
          El registro no incluye recepción por lote, enlace con una orden de
          compra, adjuntos PDF ni eventos DIAN de facturas recibidas. En una
          factura de venta, <code>emitir_electronicamente: 1</code> solicita la
          emisión en la misma llamada; comprueba su resultado por separado en{' '}
          <code>factura_electronica</code>.
        </p>
        <p>
          Para cobrar propina envía <code>propina</code> con el valor en dinero.
          Se suma al total: productos por 20000 y propina de 2000 se pagan con
          22000. No la agregues también como una línea de{' '}
          <code>objDetalle</code>.
        </p>
        <h3>Crear una comanda con IA</h3>
        <p>
          Usa <code>restaurante-comandas-crear</code> con <code>platos</code> y{' '}
          <code>numero_mesa</code> en la raíz de los argumentos. Revisa plato,
          cantidad y destino antes de confirmar. Para clientes REST,{' '}
          <a href="?endpoint=restaurante-comandas-crear">
            <code>POST /api/v1/restaurante/comandas</code>
          </a>{' '}
          recibe <code>{'{ "items": [...] }'}</code>, no los argumentos MCP.
        </p>
      </section>
    </div>
  </div>
);

const Badge = ({ children }: { children: string }) => (
  <span className="mcp-transport-badge">{children}</span>
);
