import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import type { VentaDetalle, MetodoPagoVenta } from "../types/ventas";


// ============================================================
// CONFIGURACIÓN
// ============================================================
//
// Logo de TERCER TIEMPO (archivo público del propio proyecto,
// /public/logo-tercer-tiempo.png). Se descarga y convierte a base64
// en el navegador únicamente para insertarlo en el PDF; nunca
// se sube ni se guarda en ningún almacenamiento.
// ============================================================

const LOGO_URL =
  "/logo-tercer-tiempo.png";

// Paleta TERCER TIEMPO
const COLOR_VERDE_OSCURO: [number, number, number] = [26, 20, 12]; // #1A140C (negro cálido del logo)
const COLOR_NEGRO: [number, number, number] = [17, 24, 39]; // #111827
const COLOR_GRIS_CLARO: [number, number, number] = [243, 244, 246]; // #F3F4F6
const COLOR_BLANCO: [number, number, number] = [255, 255, 255]; // #FFFFFF


// ============================================================
// FORMATO MONEDA (COP)
// ============================================================

export function formatearMoneda(valor: number): string {

  return new Intl.NumberFormat(
    "es-CO",
    {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }
  ).format(Number(valor || 0));

}


// ============================================================
// MÉTODO DE PAGO (texto, sin emojis: Helvetica no los soporta)
// ============================================================
//
// venta.metodoPago === null corresponde a ventas registradas
// antes de que existiera esta funcionalidad. No se asume que
// fueron en efectivo: se identifican explícitamente como
// "Sin registrar".
// ============================================================

function etiquetaMetodoPago(metodo: MetodoPagoVenta | null): string {

  switch (metodo) {
    case "efectivo":
      return "Efectivo";
    case "transferencia":
      return "Transferencia";
    case "combinado":
      return "Combinado";
    default:
      return "Sin registrar";
  }

}


// ============================================================
// FECHA / HORA (usando SIEMPRE la fecha local, sin desfase UTC)
// ============================================================

function construirNombreArchivo(fecha: Date): string {

  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");

  return `TERCER-TIEMPO-VENTAS-${yyyy}-${mm}-${dd}.pdf`;

}

function formatearFechaLarga(fecha: Date): string {

  return fecha.toLocaleDateString(
    "es-CO",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

}

function formatearHora(
  fecha: Date | string | null | undefined
): string {

  if (!fecha) return "--:--";

  const objeto =
    fecha instanceof Date
      ? fecha
      : new Date(fecha);

  if (Number.isNaN(objeto.getTime())) return "--:--";

  return objeto.toLocaleTimeString(
    "es-CO",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }
  );

}


// ============================================================
// CARGAR LOGO COMO BASE64 (best-effort; si falla, el PDF
// se genera igual, solo sin logo)
// ============================================================

async function cargarLogoBase64(): Promise<
  { dataUrl: string; ancho: number; alto: number } | null
> {

  try {

    const respuesta = await fetch(LOGO_URL);

    if (!respuesta.ok) return null;

    const blob = await respuesta.blob();

    const dataUrl = await new Promise<string>(
      (resolve, reject) => {

        const lector = new FileReader();

        lector.onload = () =>
          resolve(lector.result as string);

        lector.onerror = () =>
          reject(new Error("No se pudo leer el logo."));

        lector.readAsDataURL(blob);

      }
    );

    const dimensiones = await new Promise<
      { ancho: number; alto: number }
    >(
      (resolve, reject) => {

        const imagen = new Image();

        imagen.onload = () =>
          resolve({
            ancho: imagen.naturalWidth || 1,
            alto: imagen.naturalHeight || 1,
          });

        imagen.onerror = () =>
          reject(new Error("No se pudo procesar el logo."));

        imagen.src = dataUrl;

      }
    );

    return {
      dataUrl,
      ancho: dimensiones.ancho,
      alto: dimensiones.alto,
    };

  } catch (error) {

    console.error(
      "No fue posible cargar el logo para el PDF:",
      error
    );

    return null;

  }

}


// ============================================================
// TIPO DE ENTRADA
// ============================================================

type ParametrosReporte = {
  ventas: VentaDetalle[];
  fecha: Date;
  usuario: string;
};


// ============================================================
// TOTALES POR MÉTODO DE PAGO
// ============================================================
//
// Función pura reutilizable: la usa este PDF y también el modal
// "Cerrar jornada", para que ambos muestren exactamente los
// mismos valores.
//
// - totalEfectivo / totalTransferencia: acumulan montoEfectivo
//   y montoTransferencia de TODAS las ventas donde aplica
//   (incluidas las combinadas, según su parte correspondiente),
//   nunca el dinero físico recibido ni el cambio.
// - totalCombinado: valor total (no la parte, el total de la
//   venta) de las ventas combinadas; es informativo y NO se sube
//   de nuevo a efectivo/transferencia/total vendido.
// - totalSinRegistrar: ventas antiguas sin método de pago
//   asociado (metodoPago === null); se muestra solo si existen,
//   para que el reporte siga cuadrando con el total vendido.
//
// Cada venta se contabiliza UNA sola vez: una venta combinada
// no se cuenta como dos ventas, solo se reparte su valor entre
// efectivo y transferencia.
// ============================================================

export function calcularTotalesMetodoPago(ventas: VentaDetalle[]): {
  totalEfectivo: number;
  totalTransferencia: number;
  totalCombinado: number;
  totalSinRegistrar: number;
} {

  const totalEfectivo = ventas.reduce((acumulado, venta) => {
    if (venta.metodoPago === "efectivo" || venta.metodoPago === "combinado") {
      return acumulado + Number(venta.montoEfectivo || 0);
    }
    return acumulado;
  }, 0);

  const totalTransferencia = ventas.reduce((acumulado, venta) => {
    if (venta.metodoPago === "transferencia" || venta.metodoPago === "combinado") {
      return acumulado + Number(venta.montoTransferencia || 0);
    }
    return acumulado;
  }, 0);

  const totalCombinado = ventas.reduce((acumulado, venta) => {
    if (venta.metodoPago === "combinado") {
      return acumulado + Number(venta.total || 0);
    }
    return acumulado;
  }, 0);

  const totalSinRegistrar = ventas.reduce((acumulado, venta) => {
    if (venta.metodoPago === null) {
      return acumulado + Number(venta.total || 0);
    }
    return acumulado;
  }, 0);

  return {
    totalEfectivo,
    totalTransferencia,
    totalCombinado,
    totalSinRegistrar,
  };

}


// ============================================================
// GENERAR Y DESCARGAR EL REPORTE PDF
// ============================================================
//
// IMPORTANTE:
// - Se ejecuta 100% en el navegador del cliente.
// - No sube, no guarda, no persiste el archivo en ningún lado.
// - Al finalizar, dispara la descarga directa (doc.save) y el
//   PDF deja de existir para esta función: solo queda en el
//   dispositivo del usuario.
// ============================================================

export async function generarReporteVentasPDF(
  { ventas, fecha, usuario }: ParametrosReporte
): Promise<void> {

  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "portrait",
  });

  const anchoPagina = doc.internal.pageSize.getWidth();
  const altoPagina = doc.internal.pageSize.getHeight();
  const margen = 14;

  const logo = await cargarLogoBase64();

  let cursorY = margen;


  // ----------------------------------------------------------
  // ENCABEZADO
  // ----------------------------------------------------------

  doc.setFillColor(...COLOR_NEGRO);
  doc.rect(0, 0, anchoPagina, 32, "F");

  const textoX =
    logo
      ? margen + (logo.ancho / logo.alto) * 16 + 6
      : margen;

  if (logo) {

    const altoLogo = 16;
    const anchoLogo = (logo.ancho / logo.alto) * altoLogo;

    try {
      doc.addImage(logo.dataUrl, "PNG", margen, 8, anchoLogo, altoLogo);
    } catch (error) {
      console.error("No fue posible insertar el logo en el PDF:", error);
    }

  }

  doc.setTextColor(...COLOR_BLANCO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TERCER TIEMPO", textoX, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(225, 225, 225);
  doc.text("Sistema de ventas e inventario", textoX, 22);

  cursorY = 40;


  // ----------------------------------------------------------
  // TÍTULO
  // ----------------------------------------------------------

  doc.setTextColor(...COLOR_NEGRO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("REPORTE DE VENTAS DEL DÍA", margen, cursorY);

  cursorY += 8;


  // ----------------------------------------------------------
  // INFORMACIÓN (fecha, hora de generación, generado por)
  // ----------------------------------------------------------

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);

  doc.text(`Fecha: ${formatearFechaLarga(fecha)}`, margen, cursorY);

  doc.text(
    `Hora de generación: ${formatearHora(new Date())}`,
    anchoPagina - margen,
    cursorY,
    { align: "right" }
  );

  cursorY += 5.5;

  doc.text(`Generado por: ${usuario}`, margen, cursorY);

  cursorY += 9;


  // ----------------------------------------------------------
  // RESUMEN (tarjetas)
  // ----------------------------------------------------------

  const totalGeneral = ventas.reduce(
    (acumulado, venta) => acumulado + Number(venta.total || 0),
    0
  );

  const cantidadVentas = ventas.length;

  const cantidadProductos = ventas.reduce(
    (acumulado, venta) =>
      acumulado +
      venta.productos.reduce(
        (subacumulado, producto) => subacumulado + Number(producto.cantidad || 0),
        0
      ),
    0
  );


  // ----------------------------------------------------------
  // TOTALES POR MÉTODO DE PAGO (ver calcularTotalesMetodoPago)
  // ----------------------------------------------------------

  const {
    totalEfectivo,
    totalTransferencia,
    totalCombinado,
    totalSinRegistrar,
  } = calcularTotalesMetodoPago(ventas);

  const separacionTarjetas = 8;
  const anchoTarjeta =
    (anchoPagina - margen * 2 - separacionTarjetas * 2) / 3;
  const alturaTarjeta = 20;

  const tarjetas: Array<[string, string]> = [
    ["TOTAL VENDIDO", formatearMoneda(totalGeneral)],
    ["VENTAS REALIZADAS", String(cantidadVentas)],
    ["PRODUCTOS VENDIDOS", String(cantidadProductos)],
  ];

  tarjetas.forEach(([etiqueta, valor], indice) => {

    const x = margen + indice * (anchoTarjeta + separacionTarjetas);

    doc.setFillColor(...COLOR_GRIS_CLARO);
    doc.roundedRect(x, cursorY, anchoTarjeta, alturaTarjeta, 2, 2, "F");

    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(etiqueta, x + 4, cursorY + 7);

    doc.setTextColor(...COLOR_VERDE_OSCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(valor, x + 4, cursorY + 16);

  });

  cursorY += alturaTarjeta + 10;


  // ----------------------------------------------------------
  // SIN VENTAS (defensivo: quien llama a esta función ya debe
  // validar esto antes y no invocarla; se deja como respaldo)
  // ----------------------------------------------------------

  if (cantidadVentas === 0) {

    doc.setFont("helvetica", "italic");
    doc.setFontSize(11);
    doc.setTextColor(120, 120, 120);
    doc.text(
      "No existen ventas registradas para esta fecha.",
      margen,
      cursorY
    );

    doc.save(construirNombreArchivo(fecha));

    return;

  }


  // ----------------------------------------------------------
  // LISTADO DE VENTAS
  // ----------------------------------------------------------

  ventas.forEach((venta, indice) => {

    const espacioEstimado =
      24 +
      venta.productos.length * 7 +
      (venta.metodoPago === "combinado" ? 12 : 0);

    if (cursorY + espacioEstimado > altoPagina - 24) {
      doc.addPage();
      cursorY = margen;
    }

    const numeroVenta = String(indice + 1).padStart(3, "0");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...COLOR_NEGRO);
    doc.text(`VENTA #${numeroVenta}`, margen, cursorY);

    const horaVenta = formatearHora(venta.closedAt ?? venta.createdAt);
    const mesaTexto =
      venta.mesaNumero != null ? `Mesa ${venta.mesaNumero}` : "-";
    const metodoTexto = etiquetaMetodoPago(venta.metodoPago);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(110, 110, 110);
    doc.text(
      `Hora: ${horaVenta}   ·   Usuario: ${venta.usuarioNombre}   ·   ${mesaTexto}   ·   ${metodoTexto}`,
      anchoPagina - margen,
      cursorY,
      { align: "right" }
    );

    cursorY += 5;

    const filas =
      venta.productos.length > 0
        ? venta.productos.map((producto) => [
            producto.nombreProducto,
            String(producto.cantidad),
            formatearMoneda(producto.precio),
            formatearMoneda(producto.subtotal),
          ])
        : [["Sin productos registrados", "-", "-", "-"]];

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margen, right: margen },
      head: [["Producto", "Cantidad", "Precio unitario", "Subtotal"]],
      body: filas,
      theme: "grid",
      styles: {
        fontSize: 8.5,
        cellPadding: 2.2,
        textColor: COLOR_NEGRO,
        lineColor: [225, 227, 230],
      },
      headStyles: {
        fillColor: COLOR_VERDE_OSCURO,
        textColor: COLOR_BLANCO,
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: COLOR_GRIS_CLARO,
      },
      columnStyles: {
        1: { halign: "center", cellWidth: 22 },
        2: { halign: "right", cellWidth: 32 },
        3: { halign: "right", cellWidth: 32 },
      },
    });

    cursorY =
      (doc as unknown as { lastAutoTable: { finalY: number } })
        .lastAutoTable.finalY + 4;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_VERDE_OSCURO);
    doc.text(
      `TOTAL VENTA: ${formatearMoneda(venta.total)}`,
      anchoPagina - margen,
      cursorY,
      { align: "right" }
    );

    cursorY += 6;

    if (venta.metodoPago === "combinado") {

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(90, 90, 90);
      doc.text("Desglose del pago:", margen, cursorY);

      cursorY += 4.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(110, 110, 110);
      doc.text(
        `Efectivo: ${formatearMoneda(venta.montoEfectivo ?? 0)}   ·   Transferencia: ${formatearMoneda(venta.montoTransferencia ?? 0)}`,
        margen,
        cursorY
      );

      cursorY += 8;

    } else {

      cursorY += 3;

    }

  });


  // ----------------------------------------------------------
  // TOTAL GENERAL
  // ----------------------------------------------------------

  if (cursorY + 30 > altoPagina - 24) {
    doc.addPage();
    cursorY = margen;
  }

  doc.setFillColor(...COLOR_VERDE_OSCURO);
  doc.roundedRect(margen, cursorY, anchoPagina - margen * 2, 26, 2, 2, "F");

  doc.setTextColor(...COLOR_BLANCO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("TOTAL VENDIDO DEL DÍA", margen + 6, cursorY + 9);

  doc.setFontSize(15);
  doc.text(formatearMoneda(totalGeneral), margen + 6, cursorY + 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `Ventas realizadas: ${cantidadVentas}    Productos vendidos: ${cantidadProductos}`,
    anchoPagina - margen - 6,
    cursorY + 19,
    { align: "right" }
  );

  cursorY += 26;


  // ----------------------------------------------------------
  // RESUMEN POR MÉTODO DE PAGO
  // ----------------------------------------------------------

  const filasResumenMetodo: Array<[string, number]> = [
    ["EFECTIVO", totalEfectivo],
    ["TRANSFERENCIA", totalTransferencia],
    ["COMBINADO (valor total de ventas combinadas)", totalCombinado],
  ];

  if (totalSinRegistrar > 0) {
    filasResumenMetodo.push(["SIN REGISTRAR", totalSinRegistrar]);
  }

  const altoResumenMetodo = 16 + (filasResumenMetodo.length + 1) * 7 + 6;

  if (cursorY + altoResumenMetodo + 10 > altoPagina - 24) {
    doc.addPage();
    cursorY = margen;
  } else {
    cursorY += 10;
  }

  doc.setFillColor(...COLOR_GRIS_CLARO);
  doc.roundedRect(margen, cursorY, anchoPagina - margen * 2, altoResumenMetodo, 2, 2, "F");

  let cursorYResumen = cursorY + 9;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_NEGRO);
  doc.text("RESUMEN POR MÉTODO DE PAGO", margen + 6, cursorYResumen);

  cursorYResumen += 8;

  filasResumenMetodo.forEach(([etiqueta, valor]) => {

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 80);
    doc.text(etiqueta, margen + 6, cursorYResumen);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_VERDE_OSCURO);
    doc.text(
      formatearMoneda(valor),
      anchoPagina - margen - 6,
      cursorYResumen,
      { align: "right" }
    );

    cursorYResumen += 7;

  });

  doc.setDrawColor(...COLOR_BLANCO);
  doc.setLineWidth(0.4);
  doc.line(margen + 6, cursorYResumen - 2.5, anchoPagina - margen - 6, cursorYResumen - 2.5);

  cursorYResumen += 4;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_NEGRO);
  doc.text("TOTAL VENDIDO", margen + 6, cursorYResumen);

  doc.setFontSize(11);
  doc.setTextColor(...COLOR_VERDE_OSCURO);
  doc.text(
    formatearMoneda(totalGeneral),
    anchoPagina - margen - 6,
    cursorYResumen,
    { align: "right" }
  );

  cursorY += altoResumenMetodo;


  // ----------------------------------------------------------
  // PIE DE PÁGINA (todas las páginas)
  // ----------------------------------------------------------

  const totalPaginas = doc.getNumberOfPages();

  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {

    doc.setPage(pagina);

    doc.setDrawColor(...COLOR_GRIS_CLARO);
    doc.line(margen, altoPagina - 14, anchoPagina - margen, altoPagina - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(130, 130, 130);
    doc.text(
      "TERCER TIEMPO · Sistema de ventas e inventario",
      margen,
      altoPagina - 9
    );
    doc.text(
      `Página ${pagina} de ${totalPaginas}`,
      anchoPagina - margen,
      altoPagina - 9,
      { align: "right" }
    );

  }


  // ----------------------------------------------------------
  // DESCARGA DIRECTA (única acción de "guardado": al disco
  // del usuario, vía el navegador; nada se sube ni persiste)
  // ----------------------------------------------------------

  doc.save(construirNombreArchivo(fecha));

}