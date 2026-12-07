"use client";

import { useCallback, useEffect, useState } from "react";

import { supabase } from "../lib/supabase";

// ============================================================
// PRODUCTOS MÁS VENDIDOS
// ============================================================
//
// Calcula el ranking de productos más vendidos a partir de las
// ventas ya registradas en "venta_detalles". Solo LEE datos:
// no crea tablas, columnas ni modifica ventas.
//
// - Se toman las últimas LINEAS_ANALIZADAS líneas de venta (las
//   más recientes por id), así el ranking refleja lo que se está
//   vendiendo ahora y no lo de hace meses.
// - Se suman las unidades vendidas por producto_id.
// - Si la consulta falla (por ejemplo, permisos), el ranking
//   queda vacío y la categoría especial simplemente no aparece.
// ============================================================

const LINEAS_ANALIZADAS = 1000;

export type ProductoMasVendido = {
  productoId: number;
  unidades: number;
};

type DetalleVendidoRow = {
  producto_id: number | null;
  cantidad: number | null;
};

/**
 * Consulta las líneas de venta recientes y devuelve el ranking
 * de productos ordenado de más a menos unidades vendidas.
 * Devuelve null si la consulta falla.
 */
async function consultarMasVendidos(): Promise<ProductoMasVendido[] | null> {
  const { data, error } = await supabase
    .from("venta_detalles")
    .select("producto_id, cantidad")
    .not("producto_id", "is", null)
    .order("id", { ascending: false })
    .limit(LINEAS_ANALIZADAS);

  if (error) {
    console.error("Error cargando productos más vendidos:", error);
    return null;
  }

  const unidadesPorProducto = new Map<number, number>();

  ((data || []) as DetalleVendidoRow[]).forEach((detalle) => {
    const productoId = Number(detalle.producto_id);
    const cantidad = Number(detalle.cantidad || 0);

    if (!productoId || cantidad <= 0) return;

    unidadesPorProducto.set(
      productoId,
      (unidadesPorProducto.get(productoId) ?? 0) + cantidad
    );
  });

  return Array.from(unidadesPorProducto, ([productoId, unidades]) => ({
    productoId,
    unidades,
  })).sort((a, b) => b.unidades - a.unidades);
}

export function useProductosMasVendidos() {
  const [masVendidos, setMasVendidos] = useState<ProductoMasVendido[]>([]);

  /** Vuelve a calcular el ranking (por ejemplo, tras cobrar una mesa). */
  const cargarMasVendidos = useCallback(async () => {
    const ranking = await consultarMasVendidos();

    if (ranking) setMasVendidos(ranking);
  }, []);

  useEffect(() => {
    let activo = true;

    consultarMasVendidos().then((ranking) => {
      if (activo && ranking) setMasVendidos(ranking);
    });

    return () => {
      activo = false;
    };
  }, []);

  return { masVendidos, cargarMasVendidos };
}
