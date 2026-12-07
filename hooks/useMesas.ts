"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { supabase } from "../lib/supabase";

import {
  ItemPedido,
  Mesa,
  Notificacion,
  Producto,
  Venta,
  totalPedido,
} from "../types/mesas";

import type { MetodoPagoVenta } from "../types/ventas";

// ============================================================
// PEDIDOS ABIERTOS EN SUPABASE (tabla "pedidos_mesa_items")
// ============================================================
//
// Un renglón por producto del pedido abierto de cada mesa (ver
// pedidos_mesa.sql). Se escribe en el momento en que se agrega,
// cambia o quita un producto, y se borra al cobrar o liberar la
// mesa. La venta se sigue creando únicamente al cobrar la cuenta.
// ============================================================

const COLUMNAS_PEDIDO =
  "mesa_id, producto_id, nombre, precio, cantidad, imagen_url";

type FilaPedidoItem = {
  mesa_id: number;
  producto_id: number;
  nombre: string;
  precio: number | string;
  cantidad: number | string;
  imagen_url: string | null;
};

function filaAItemPedido(
  fila: FilaPedidoItem
): ItemPedido {
  return {
    productoId: Number(fila.producto_id),
    nombre: fila.nombre,
    precio: Number(fila.precio),
    cantidad: Number(fila.cantidad),
    imagenUrl: fila.imagen_url ?? null,
  };
}

/** true si ambos pedidos tienen los mismos productos, cantidades y precios. */
function mismoPedido(
  a: ItemPedido[],
  b: ItemPedido[]
): boolean {
  if (a.length !== b.length) return false;

  return a.every((item) =>
    b.some(
      (otro) =>
        otro.productoId === item.productoId &&
        otro.cantidad === item.cantidad &&
        otro.precio === item.precio
    )
  );
}

/**
 * Hook principal para administrar:
 * - Mesas
 * - Pedidos
 * - Ventas
 */
export function useMesas() {
  const [mesas, setMesas] = useState<Mesa[]>([]);

  const [ventas, setVentas] = useState<Venta[]>([]);

  const [cargandoMesas, setCargandoMesas] =
    useState(true);

  const [errorMesas, setErrorMesas] =
    useState<string | null>(null);

  const [
    mesaSeleccionadaId,
    setMesaSeleccionadaId,
  ] = useState<number | null>(null);

  const [notificacion, setNotificacion] =
    useState<Notificacion | null>(null);

  // ============================================================
  // CREAR / ELIMINAR MESA (solo administrador)
  // ============================================================

  const [creandoMesa, setCreandoMesa] =
    useState(false);

  const [eliminandoMesaId, setEliminandoMesaId] =
    useState<number | null>(null);

  // ============================================================
  // NOTIFICACIONES
  // ============================================================

  function mostrarNotificacion(
    tipo: Notificacion["tipo"],
    mensaje: string
  ) {
    setNotificacion({
      tipo,
      mensaje,
    });
  }

  /**
   * Cierra automáticamente las notificaciones.
   */
  useEffect(() => {
    if (!notificacion) return;

    const temporizador = setTimeout(() => {
      setNotificacion(null);
    }, 4000);

    return () =>
      clearTimeout(temporizador);
  }, [notificacion]);

  // ============================================================
  // NOTA TEMPORAL DE LA MESA (SOLO FRONTEND — NO SUPABASE)
  // ============================================================
  //
  // Ayuda visual para el mesero durante el servicio
  // (ej: "El señor de la gorra roja").
  //
  // REGLAS:
  // - Vive únicamente en memoria de este hook (estado React).
  // - NO se guarda en Supabase, NI se crea columna para ella.
  // - NO se incluye en ventas, reportes, historial ni jornada.
  // - Se borra automáticamente al cerrar, liberar o eliminar la mesa.
  // ============================================================

  const [notasMesas, setNotasMesas] =
    useState<Record<number, string>>({});

  function establecerNotaMesa(
    id: number,
    texto: string
  ) {
    setNotasMesas((prev) => {
      // Si el usuario borra el contenido, la nota desaparece.
      if (texto.trim() === "") {
        if (!(id in prev)) return prev;

        const { [id]: _omitida, ...resto } = prev;

        return resto;
      }

      return { ...prev, [id]: texto };
    });
  }

  function limpiarNotaMesa(id: number) {
    setNotasMesas((prev) => {
      if (!(id in prev)) return prev;

      const { [id]: _omitida, ...resto } = prev;

      return resto;
    });
  }

  // ============================================================
  // CONTROL DE LOS PEDIDOS PERSISTIDOS
  // ============================================================
  //
  // - mesasRef: copia sincrónica de "mesas" para que las
  //   operaciones encoladas lean siempre el último pedido.
  // - colaPedidos: las operaciones sobre pedidos se ejecutan una
  //   detrás de otra (no se pierden clics rápidos en + / −).
  // - versionPedidos: aumenta con cada cambio local ya guardado;
  //   una sincronización que empezó antes de ese cambio se
  //   descarta para no mostrar datos anteriores a él.
  // - consultaMesasId: solo se aplica la consulta más reciente.
  // ============================================================

  const mesasRef = useRef<Mesa[]>([]);

  useEffect(() => {
    mesasRef.current = mesas;
  }, [mesas]);

  const colaPedidos =
    useRef<Promise<void>>(Promise.resolve());

  const versionPedidos = useRef(0);

  const consultaMesasId = useRef(0);

  const temporizadorSincronizacion =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  function encolarPedido(
    operacion: () => Promise<void>
  ): Promise<void> {
    const siguiente = colaPedidos.current
      .then(operacion)
      .catch((error) => {
        console.error(
          "Error guardando el pedido:",
          error
        );

        mostrarNotificacion(
          "error",
          "No se pudo guardar el pedido. Intenta nuevamente."
        );
      });

    colaPedidos.current = siguiente;

    return siguiente;
  }

  /** Aplica en el estado local un cambio de pedido YA guardado en Supabase. */
  function actualizarProductosMesa(
    mesaId: number,
    transformar: (
      productos: ItemPedido[]
    ) => ItemPedido[]
  ) {
    const aplicar = (lista: Mesa[]) =>
      lista.map((mesa) => {
        if (mesa.id !== mesaId) {
          return mesa;
        }

        const productos =
          transformar(mesa.productos);

        return {
          ...mesa,

          productos,

          total:
            totalPedido(productos),
        };
      });

    versionPedidos.current += 1;

    mesasRef.current =
      aplicar(mesasRef.current);

    setMesas(aplicar);
  }

  /** Vuelve a leer mesas y pedidos desde Supabase (agrupa avisos seguidos). */
  function programarSincronizacion() {
    if (temporizadorSincronizacion.current) {
      clearTimeout(
        temporizadorSincronizacion.current
      );
    }

    temporizadorSincronizacion.current =
      setTimeout(() => {
        temporizadorSincronizacion.current =
          null;

        sincronizarMesas(true);
      }, 300);
  }

  function notificarPedidoDesactualizado() {
    mostrarNotificacion(
      "error",
      "El pedido se modificó desde otro dispositivo. Se actualizó con la información guardada; intenta de nuevo."
    );

    programarSincronizacion();
  }

  // ============================================================
  // CARGAR MESAS Y PEDIDOS ABIERTOS DESDE SUPABASE
  // ============================================================
  //
  // Supabase es la fuente de verdad: los productos y el total de
  // cada mesa ocupada se reconstruyen desde "pedidos_mesa_items".
  // "silencioso" = sincronización en segundo plano (Realtime, volver
  // a la pestaña, iniciar sesión): no muestra el indicador de carga.
  // ============================================================

  async function sincronizarMesas(
    silencioso: boolean
  ) {
    const consultaId =
      ++consultaMesasId.current;

    const versionInicial =
      versionPedidos.current;

    if (!silencioso) {
      setCargandoMesas(true);

      setErrorMesas(null);
    }

    const [
      { data, error },
      {
        data: filasPedidos,
        error: errorPedidos,
      },
    ] = await Promise.all([
      supabase
        .from("mesas")
        .select("*")
        .order("numero"),

      supabase
        .from("pedidos_mesa_items")
        .select(COLUMNAS_PEDIDO)
        .order("created_at")
        .order("id"),
    ]);

    // Hay una consulta más reciente en curso: esta se descarta.
    if (
      consultaId !==
      consultaMesasId.current
    ) {
      if (!silencioso) {
        setCargandoMesas(false);
      }

      return;
    }

    if (error || errorPedidos) {
      console.error(
        error
          ? "Error cargando mesas:"
          : "Error cargando pedidos abiertos:",
        error ?? errorPedidos
      );

      if (!silencioso) {
        setErrorMesas(
          error
            ? "No se pudieron cargar las mesas. Verifica tu conexión e intenta de nuevo."
            : "No se pudieron cargar los pedidos de las mesas. Verifica tu conexión e intenta de nuevo."
        );

        setCargandoMesas(false);
      }

      return;
    }

    // Se guardó un cambio local mientras se consultaba: estos datos
    // pueden ser anteriores a él, así que se vuelve a consultar.
    if (
      versionPedidos.current !==
      versionInicial
    ) {
      programarSincronizacion();

      if (!silencioso) {
        setCargandoMesas(false);
      }

      return;
    }

    const pedidosPorMesa =
      new Map<number, ItemPedido[]>();

    (
      (filasPedidos ?? []) as FilaPedidoItem[]
    ).forEach((fila) => {
      const mesaId = Number(fila.mesa_id);

      const lista =
        pedidosPorMesa.get(mesaId) ?? [];

      lista.push(filaAItemPedido(fila));

      pedidosPorMesa.set(mesaId, lista);
    });

    setMesas((anteriores) => {
      const porId = new Map(
        anteriores.map((mesa) => [
          mesa.id,
          mesa,
        ])
      );

      return (data ?? []).map((fila) => {
        const anterior =
          porId.get(fila.id);

        const estadoBd = String(
          fila.estado ?? ""
        ).toLowerCase();

        const ocupada =
          estadoBd === "ocupada";

        // Una mesa libre nunca muestra pedido (restos de un pedido
        // ya cobrado se limpian al volver a abrir la mesa).
        const productos = ocupada
          ? pedidosPorMesa.get(fila.id) ?? []
          : [];

        return {
          id: fila.id,

          numero: fila.numero,

          estado: ocupada
            ? "Ocupada"
            : "Libre",

          productos,

          total:
            totalPedido(productos),

          abiertaDesde: ocupada
            ? fila.abierta_desde
              ? new Date(fila.abierta_desde)
              : anterior?.abiertaDesde ?? null
            : null,
        };
      });
    });

    setErrorMesas(null);

    if (!silencioso) {
      setCargandoMesas(false);
    }
  }

  async function cargarMesas() {
    await sincronizarMesas(false);
  }

  // ============================================================
  // CARGAR VENTAS DESDE SUPABASE
  // ============================================================

  async function cargarVentas() {
    const { data, error } =
      await supabase
        .from("ventas")
        .select("*")
        .order("created_at", {
          ascending: true,
        });

    if (error) {
      console.error(
        "Error cargando ventas:",
        error
      );

      mostrarNotificacion(
        "error",
        "No se pudieron cargar las ventas."
      );

      return;
    }

    const ventasCargadas: Venta[] =
      (data ?? []).map((fila) => ({
        id: fila.id,

        mesaId: fila.mesa_id,

        mesaNumero: fila.mesa_id,

        // ======================================================
        // USUARIO QUE REALIZÓ LA VENTA
        // ======================================================

        usuarioId:
          fila.usuario_id ?? null,

        total: Number(
          fila.total ?? 0
        ),

        fecha: fila.created_at
          ? new Date(fila.created_at)
          : new Date(),
      }));

    // ==========================================================
    // OBTENER EL NÚMERO REAL DE LAS MESAS
    // ==========================================================

    const {
      data: mesasData,
      error: errorMesas,
    } = await supabase
      .from("mesas")
      .select("id, numero");

    if (!errorMesas && mesasData) {
      const numerosMesas = new Map(
        mesasData.map((mesa) => [
          mesa.id,
          mesa.numero,
        ])
      );

      setVentas(
        ventasCargadas.map(
          (venta) => ({
            ...venta,

            mesaNumero:
              numerosMesas.get(
                venta.mesaId
              ) ?? venta.mesaId,
          })
        )
      );
    } else {
      setVentas(ventasCargadas);
    }
  }

  // ============================================================
  // CARGAR DATOS AL INICIAR
  // ============================================================

  useEffect(() => {
    async function cargarDatos() {
      await Promise.all([
        cargarMesas(),
        cargarVentas(),
      ]);
    }

    cargarDatos();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // SINCRONIZACIÓN ENTRE DISPOSITIVOS
  // ============================================================
  //
  // - Supabase Realtime: cualquier cambio en "pedidos_mesa_items"
  //   o "mesas" (desde este u otro computador) vuelve a leer las
  //   mesas y pedidos guardados.
  // - Al iniciar sesión: la carga inicial pudo hacerse antes del
  //   login (sin permisos), así que se vuelve a consultar.
  // - Al volver a la pestaña o recuperar la conexión: se vuelve a
  //   consultar, por si se perdió algún aviso de Realtime.
  // ============================================================

  useEffect(() => {
    let canal: ReturnType<
      typeof supabase.channel
    > | null = null;

    function suscribir() {
      if (canal) return;

      canal = supabase
        .channel("mesas-pedidos-abiertos")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "pedidos_mesa_items",
          },
          () => programarSincronizacion()
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "mesas",
          },
          () => programarSincronizacion()
        )
        .subscribe((estado) => {
          // Al (re)conectar se consulta todo por si hubo cambios
          // mientras no había conexión.
          if (estado === "SUBSCRIBED") {
            programarSincronizacion();
          }
        });
    }

    function desuscribir() {
      if (!canal) return;

      supabase.removeChannel(canal);

      canal = null;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (!sesion) {
          desuscribir();

          return;
        }

        if (
          evento === "SIGNED_IN" ||
          evento === "INITIAL_SESSION"
        ) {
          // Fuera del callback de auth (recomendación de supabase-js).
          setTimeout(() => {
            suscribir();

            if (evento === "SIGNED_IN") {
              programarSincronizacion();
            }
          }, 0);
        }
      }
    );

    function alVolverAPestana() {
      if (
        document.visibilityState ===
        "visible"
      ) {
        programarSincronizacion();
      }
    }

    function alRecuperarConexion() {
      programarSincronizacion();
    }

    document.addEventListener(
      "visibilitychange",
      alVolverAPestana
    );

    window.addEventListener(
      "online",
      alRecuperarConexion
    );

    return () => {
      subscription.unsubscribe();

      desuscribir();

      document.removeEventListener(
        "visibilitychange",
        alVolverAPestana
      );

      window.removeEventListener(
        "online",
        alRecuperarConexion
      );

      if (temporizadorSincronizacion.current) {
        clearTimeout(
          temporizadorSincronizacion.current
        );
      }
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // ABRIR MESA
  // ============================================================

  async function abrirMesa(
    id: number
  ) {
    // ==========================================================
    // ¿YA LA ABRIÓ OTRO DISPOSITIVO?
    //
    // Si en Supabase ya está ocupada, no se toca su pedido: solo
    // se actualiza la vista y se muestra el pedido existente.
    // ==========================================================

    const {
      data: mesaBd,
      error: errorConsulta,
    } = await supabase
      .from("mesas")
      .select("estado")
      .eq("id", id)
      .maybeSingle();

    if (errorConsulta) {
      console.error(
        "Error abriendo mesa:",
        errorConsulta
      );

      mostrarNotificacion(
        "error",
        "No se pudo abrir la mesa. Intenta nuevamente."
      );

      return;
    }

    if (
      String(
        mesaBd?.estado ?? ""
      ).toLowerCase() === "ocupada"
    ) {
      await sincronizarMesas(true);

      setMesaSeleccionadaId(id);

      return;
    }

    const abiertaDesde = new Date();

    const { error } =
      await supabase
        .from("mesas")
        .update({
          estado: "ocupada",

          abierta_desde:
            abiertaDesde.toISOString(),
        })
        .eq("id", id);

    if (error) {
      console.error(
        "Error abriendo mesa:",
        error
      );

      mostrarNotificacion(
        "error",
        "No se pudo abrir la mesa. Intenta nuevamente."
      );

      return;
    }

    // ==========================================================
    // RESTOS DE UN PEDIDO YA COBRADO
    //
    // La mesa estaba libre, así que cualquier renglón que quede en
    // "pedidos_mesa_items" (por ejemplo, si falló su borrado al
    // cobrar) no pertenece a ningún pedido abierto.
    // ==========================================================

    const { error: errorRestos } =
      await supabase
        .from("pedidos_mesa_items")
        .delete()
        .eq("mesa_id", id);

    if (errorRestos) {
      console.error(
        "Error limpiando un pedido anterior de la mesa:",
        errorRestos
      );
    }

    setMesas((prev) =>
      prev.map((mesa) =>
        mesa.id === id
          ? {
              ...mesa,

              estado: "Ocupada",

              productos: [],

              total: 0,

              abiertaDesde,
            }
          : mesa
      )
    );

    setMesaSeleccionadaId(id);
  }

  // ============================================================
  // SELECCIONAR MESA
  // ============================================================

  function seleccionarMesa(
    id: number
  ) {
    setMesaSeleccionadaId(id);
  }

  // ============================================================
  // CERRAR MODAL
  // ============================================================

  function cerrarModal() {
    setMesaSeleccionadaId(null);
  }

  // ============================================================
  // GUARDAR CANTIDAD DE UN PRODUCTO DEL PEDIDO
  // ============================================================
  //
  // Se guarda primero en Supabase y SOLO si se guardó se refleja
  // en la tarjeta. La condición .eq("cantidad", anterior) evita
  // pisar un cambio hecho al mismo tiempo desde otro dispositivo:
  // si no coincide, se recarga el pedido guardado y se avisa.
  // Cantidad 0 = quitar el producto del pedido.
  // ============================================================

  async function guardarCantidad(
    mesaId: number,
    item: ItemPedido,
    nuevaCantidad: number
  ): Promise<void> {
    if (nuevaCantidad <= 0) {
      const { data, error } =
        await supabase
          .from("pedidos_mesa_items")
          .delete()
          .eq("mesa_id", mesaId)
          .eq("producto_id", item.productoId)
          .eq("cantidad", item.cantidad)
          .select("id");

      if (error) {
        console.error(
          "Error quitando producto del pedido:",
          error
        );

        mostrarNotificacion(
          "error",
          "No se pudo quitar el producto del pedido. Intenta nuevamente."
        );

        return;
      }

      if (!data || data.length === 0) {
        notificarPedidoDesactualizado();

        return;
      }

      actualizarProductosMesa(
        mesaId,
        (productos) =>
          productos.filter(
            (p) =>
              p.productoId !==
              item.productoId
          )
      );

      return;
    }

    const { data, error } =
      await supabase
        .from("pedidos_mesa_items")
        .update({
          cantidad: nuevaCantidad,

          updated_at:
            new Date().toISOString(),
        })
        .eq("mesa_id", mesaId)
        .eq("producto_id", item.productoId)
        .eq("cantidad", item.cantidad)
        .select("id");

    if (error) {
      console.error(
        "Error actualizando cantidad del pedido:",
        error
      );

      mostrarNotificacion(
        "error",
        "No se pudo actualizar la cantidad. Intenta nuevamente."
      );

      return;
    }

    if (!data || data.length === 0) {
      notificarPedidoDesactualizado();

      return;
    }

    actualizarProductosMesa(
      mesaId,
      (productos) =>
        productos.map((p) =>
          p.productoId ===
          item.productoId
            ? {
                ...p,

                cantidad: nuevaCantidad,
              }
            : p
        )
    );
  }

  // ============================================================
  // AGREGAR PRODUCTO
  // ============================================================

  async function agregarProducto(
    producto: Producto
  ): Promise<void> {
    const mesaId =
      mesaSeleccionadaId;

    if (mesaId === null) {
      return;
    }

    await encolarPedido(async () => {
      const mesa =
        mesasRef.current.find(
          (m) => m.id === mesaId
        );

      if (!mesa) return;

      const existente =
        mesa.productos.find(
          (item) =>
            item.productoId ===
            producto.id
        );

      if (existente) {
        await guardarCantidad(
          mesaId,
          existente,
          existente.cantidad + 1
        );

        return;
      }

      const nuevo: ItemPedido = {
        productoId:
          producto.id,

        nombre:
          producto.nombre,

        precio:
          producto.precio,

        cantidad: 1,

        imagenUrl:
          producto.imagenUrl ??
          null,
      };

      const { error } =
        await supabase
          .from("pedidos_mesa_items")
          .insert([
            {
              mesa_id: mesaId,

              producto_id:
                nuevo.productoId,

              nombre: nuevo.nombre,

              precio: nuevo.precio,

              cantidad: nuevo.cantidad,

              imagen_url:
                nuevo.imagenUrl,
            },
          ]);

      if (error) {
        console.error(
          "Error agregando producto al pedido:",
          error
        );

        // Otro dispositivo agregó el mismo producto a esta mesa.
        if (error.code === "23505") {
          notificarPedidoDesactualizado();

          return;
        }

        mostrarNotificacion(
          "error",
          "No se pudo agregar el producto. Intenta nuevamente."
        );

        return;
      }

      actualizarProductosMesa(
        mesaId,
        (productos) => [
          ...productos,
          nuevo,
        ]
      );
    });
  }

  // ============================================================
  // AUMENTAR CANTIDAD
  // ============================================================

  async function aumentarCantidad(
    productoId: number
  ): Promise<void> {
    const mesaId =
      mesaSeleccionadaId;

    if (mesaId === null) {
      return;
    }

    await encolarPedido(async () => {
      const item = mesasRef.current
        .find((m) => m.id === mesaId)
        ?.productos.find(
          (p) =>
            p.productoId === productoId
        );

      if (!item) return;

      await guardarCantidad(
        mesaId,
        item,
        item.cantidad + 1
      );
    });
  }

  // ============================================================
  // DISMINUIR CANTIDAD
  // ============================================================

  async function disminuirCantidad(
    productoId: number
  ): Promise<void> {
    const mesaId =
      mesaSeleccionadaId;

    if (mesaId === null) {
      return;
    }

    await encolarPedido(async () => {
      const item = mesasRef.current
        .find((m) => m.id === mesaId)
        ?.productos.find(
          (p) =>
            p.productoId === productoId
        );

      if (!item) return;

      await guardarCantidad(
        mesaId,
        item,
        item.cantidad - 1
      );
    });
  }

  // ============================================================
  // ELIMINAR PRODUCTO
  // ============================================================

  async function eliminarProducto(
    productoId: number
  ): Promise<void> {
    const mesaId =
      mesaSeleccionadaId;

    if (mesaId === null) {
      return;
    }

    await encolarPedido(async () => {
      const { error } =
        await supabase
          .from("pedidos_mesa_items")
          .delete()
          .eq("mesa_id", mesaId)
          .eq("producto_id", productoId);

      if (error) {
        console.error(
          "Error eliminando producto del pedido:",
          error
        );

        mostrarNotificacion(
          "error",
          "No se pudo eliminar el producto. Intenta nuevamente."
        );

        return;
      }

      actualizarProductosMesa(
        mesaId,
        (productos) =>
          productos.filter(
            (item) =>
              item.productoId !==
              productoId
          )
      );
    });
  }

  // ============================================================
  // LIBERAR MESA VACÍA
  // ============================================================
  //
  // Esta función se utiliza cuando una mesa fue abierta por error
  // y no tiene ningún producto agregado.
  //
  // IMPORTANTE:
  // - No crea una venta.
  // - No registra una venta de $0.
  // - No modifica el inventario.
  // - Solo libera mesas que estén completamente vacías.
  // ============================================================

  async function liberarMesa(
    id: number
  ): Promise<boolean> {

    // ==========================================================
    // BUSCAR MESA
    // ==========================================================

    // Espera a que terminen los guardados de pedido pendientes y
    // usa el pedido más reciente.
    await colaPedidos.current;

    const mesa =
      mesasRef.current.find(
        (m) => m.id === id
      );

    if (!mesa) {
      mostrarNotificacion(
        "error",
        "No se encontró la mesa."
      );

      return false;
    }

    // ==========================================================
    // VALIDAR QUE LA MESA ESTÉ VACÍA
    // ==========================================================

    if (
      mesa.productos.length > 0 ||
      mesa.total > 0
    ) {
      mostrarNotificacion(
        "error",
        "No puedes liberar una mesa que tiene productos registrados. Debes cerrar la cuenta normalmente."
      );

      return false;
    }

    // ==========================================================
    // CONFIRMAR EN SUPABASE QUE EL PEDIDO SIGUE VACÍO
    //
    // Otro dispositivo pudo agregar productos hace un momento.
    // ==========================================================

    const {
      count: productosGuardados,
      error: errorConteo,
    } = await supabase
      .from("pedidos_mesa_items")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("mesa_id", mesa.id);

    if (errorConteo) {
      console.error(
        "Error verificando el pedido de la mesa:",
        errorConteo
      );

      mostrarNotificacion(
        "error",
        "No se pudo liberar la mesa. Intenta nuevamente."
      );

      return false;
    }

    if ((productosGuardados ?? 0) > 0) {
      notificarPedidoDesactualizado();

      return false;
    }

    // ==========================================================
    // LIBERAR MESA EN SUPABASE
    // ==========================================================

    const {
      error: errorMesa,
    } =
      await supabase
        .from("mesas")
        .update({
          estado: "libre",

          abierta_desde: null,
        })
        .eq(
          "id",
          mesa.id
        );

    if (errorMesa) {
      console.error(
        "Error liberando mesa vacía:",
        errorMesa
      );

      mostrarNotificacion(
        "error",
        "No se pudo liberar la mesa. Intenta nuevamente."
      );

      return false;
    }

    // ==========================================================
    // ACTUALIZAR MESA LOCALMENTE
    // ==========================================================

    setMesas((prev) =>
      prev.map((m) =>
        m.id === mesa.id
          ? {
              ...m,

              estado:
                "Libre",

              productos: [],

              total: 0,

              abiertaDesde:
                null,
            }
          : m
      )
    );

    // ==========================================================
    // CERRAR MESA SELECCIONADA
    // ==========================================================

    setMesaSeleccionadaId(null);

    // ==========================================================
    // ELIMINAR NOTA TEMPORAL (SOLO FRONTEND)
    // ==========================================================

    limpiarNotaMesa(mesa.id);

    // ==========================================================
    // NOTIFICACIÓN
    // ==========================================================

    mostrarNotificacion(
      "success",
      `Mesa ${mesa.numero} liberada correctamente. No se registró ninguna venta.`
    );

    return true;
  }

  // ============================================================
  // CREAR MESA (administrador y vendedor)
  // ============================================================
  //
  // - Obtiene el número más alto de mesa existente directamente
  //   desde Supabase (no del estado local) para evitar duplicados
  //   si hay más de un usuario conectado.
  // - Crea la siguiente mesa consecutiva con estado LIBRE.
  // - No reutiliza ni reordena números de mesas eliminadas.
  // ============================================================

  async function crearMesa(): Promise<boolean> {
    setCreandoMesa(true);

    // ==========================================================
    // OBTENER EL NÚMERO MÁS ALTO ACTUAL
    // ==========================================================

    const {
      data: ultimaMesa,
      error: errorUltimaMesa,
    } =
      await supabase
        .from("mesas")
        .select("numero")
        .order("numero", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

    if (errorUltimaMesa) {
      console.error(
        "Error obteniendo el número de mesa:",
        errorUltimaMesa
      );

      mostrarNotificacion(
        "error",
        "No fue posible crear la mesa."
      );

      setCreandoMesa(false);

      return false;
    }

    const siguienteNumero =
      (ultimaMesa?.numero ?? 0) + 1;

    // ==========================================================
    // INSERTAR LA NUEVA MESA
    // ==========================================================

    const {
      data: mesaCreada,
      error: errorCrear,
    } =
      await supabase
        .from("mesas")
        .insert([
          {
            numero: siguienteNumero,
            estado: "libre",
          },
        ])
        .select()
        .single();

    if (errorCrear || !mesaCreada) {
      console.error(
        "Error creando mesa:",
        errorCrear
      );

      // Código de Postgres para violación de restricción UNIQUE
      const esDuplicado =
        errorCrear?.code === "23505";

      mostrarNotificacion(
        "error",
        esDuplicado
          ? "La mesa ya existe. Intenta nuevamente."
          : "No fue posible crear la mesa."
      );

      setCreandoMesa(false);

      return false;
    }

    // ==========================================================
    // ACTUALIZAR ESTADO LOCAL (ORDENADO POR NÚMERO)
    // ==========================================================

    setMesas((prev) =>
      [
        ...prev,
        {
          id: mesaCreada.id,
          numero: mesaCreada.numero,
          estado: "Libre" as const,
          productos: [],
          total: 0,
          abiertaDesde: null,
        },
      ].sort(
        (a, b) => a.numero - b.numero
      )
    );

    mostrarNotificacion(
      "success",
      `Mesa ${mesaCreada.numero} creada correctamente.`
    );

    setCreandoMesa(false);

    return true;
  }

  // ============================================================
  // ELIMINAR MESA (administrador y vendedor)
  // ============================================================
  //
  // Reglas (ver también las políticas RLS en Supabase):
  // - No se puede eliminar una mesa OCUPADA.
  // - No se puede eliminar una mesa con productos/pedido pendiente
  //   o con total > 0 (pedido activo aún no facturado).
  // - Al eliminar, el resto de las mesas conserva su numeración
  //   (no se reorganiza).
  // ============================================================

  async function eliminarMesa(
    id: number
  ): Promise<boolean> {

    // ==========================================================
    // EVITAR DOBLE CLIC
    // ==========================================================

    if (eliminandoMesaId !== null) {
      return false;
    }

    // ==========================================================
    // BUSCAR MESA
    // ==========================================================

    const mesa =
      mesas.find(
        (m) => m.id === id
      );

    if (!mesa) {
      mostrarNotificacion(
        "error",
        "No se encontró la mesa."
      );

      return false;
    }

    // ==========================================================
    // VALIDAR ESTADO Y PEDIDO/VENTA ACTIVOS
    // ==========================================================

    if (mesa.estado === "Ocupada") {
      mostrarNotificacion(
        "error",
        "No puedes eliminar una mesa ocupada."
      );

      return false;
    }

    if (
      mesa.productos.length > 0 ||
      mesa.total > 0
    ) {
      mostrarNotificacion(
        "error",
        "No puedes eliminar una mesa con un pedido pendiente."
      );

      return false;
    }

    setEliminandoMesaId(id);

    // ==========================================================
    // ELIMINAR EN SUPABASE
    // ==========================================================

    const {
      error: errorEliminar,
    } =
      await supabase
        .from("mesas")
        .delete()
        .eq("id", id)
        .eq("estado", "libre"); // refuerza la regla también a nivel de consulta

    if (errorEliminar) {
      console.error(
        "Error eliminando mesa:",
        errorEliminar
      );

      mostrarNotificacion(
        "error",
        "No fue posible eliminar la mesa. Intenta nuevamente."
      );

      setEliminandoMesaId(null);

      return false;
    }

    // ==========================================================
    // ACTUALIZAR ESTADO LOCAL
    // ==========================================================

    setMesas((prev) =>
      prev.filter(
        (m) => m.id !== id
      )
    );

    if (mesaSeleccionadaId === id) {
      setMesaSeleccionadaId(null);
    }

    // ==========================================================
    // ELIMINAR NOTA TEMPORAL (SOLO FRONTEND)
    // ==========================================================

    limpiarNotaMesa(id);

    mostrarNotificacion(
      "success",
      `Mesa ${mesa.numero} eliminada correctamente.`
    );

    setEliminandoMesaId(null);

    return true;
  }

  // ============================================================
  // CERRAR MESA Y REGISTRAR VENTA
  // ============================================================

  async function cerrarMesa(
    id: number,

    // ==========================================================
    // MÉTODO DE PAGO (ya validado/calculado en CerrarCuentaModal)
    //
    // montoEfectivo + montoTransferencia SIEMPRE deben sumar
    // exactamente el total de la mesa — nunca dinero recibido de
    // más, nunca cambio. Ese cálculo vive en CerrarCuentaModal,
    // este hook solo persiste lo que ya viene calculado.
    // ==========================================================

    metodoPago: MetodoPagoVenta,
    montoEfectivo: number,
    montoTransferencia: number
  ): Promise<boolean> {

    // ==========================================================
    // BUSCAR MESA
    // ==========================================================

    // Espera a que terminen los guardados de pedido pendientes y
    // usa el pedido más reciente.
    await colaPedidos.current;

    const mesa =
      mesasRef.current.find(
        (m) => m.id === id
      );

    if (!mesa) {
      mostrarNotificacion(
        "error",
        "No se encontró la mesa."
      );

      return false;
    }

    // ==========================================================
    // VALIDAR PEDIDO
    // ==========================================================

    if (
      mesa.productos.length === 0 ||
      mesa.total <= 0
    ) {
      mostrarNotificacion(
        "error",
        "No puedes cerrar una mesa sin productos. Si la abriste por error, puedes liberarla."
      );

      return false;
    }

    // ==========================================================
    // VERIFICAR EL PEDIDO GUARDADO ANTES DE COBRAR
    //
    // Ahora el pedido se comparte entre dispositivos: se confirma
    // que la mesa sigue ocupada en Supabase, que el pedido guardado
    // es el mismo que se va a cobrar y que el pago calculado en
    // CerrarCuentaModal cubre exactamente ese total. Si algo
    // cambió (otro dispositivo cobró o modificó el pedido), no se
    // registra la venta y se recarga el pedido guardado.
    // ==========================================================

    const [
      {
        data: mesaGuardada,
        error: errorMesaGuardada,
      },
      {
        data: pedidoGuardado,
        error: errorPedidoGuardado,
      },
    ] = await Promise.all([
      supabase
        .from("mesas")
        .select("estado")
        .eq("id", mesa.id)
        .maybeSingle(),

      supabase
        .from("pedidos_mesa_items")
        .select(COLUMNAS_PEDIDO)
        .eq("mesa_id", mesa.id),
    ]);

    if (
      errorMesaGuardada ||
      errorPedidoGuardado
    ) {
      console.error(
        "Error verificando el pedido antes de cobrar:",
        errorMesaGuardada ??
          errorPedidoGuardado
      );

      mostrarNotificacion(
        "error",
        "No se pudo verificar el pedido antes de cobrar. Intenta nuevamente."
      );

      return false;
    }

    const pedidoCoincide =
      String(
        mesaGuardada?.estado ?? ""
      ).toLowerCase() === "ocupada" &&
      mismoPedido(
        (
          (pedidoGuardado ?? []) as FilaPedidoItem[]
        ).map(filaAItemPedido),
        mesa.productos
      ) &&
      montoEfectivo + montoTransferencia ===
        mesa.total;

    if (!pedidoCoincide) {
      mostrarNotificacion(
        "error",
        `El pedido de la Mesa ${mesa.numero} cambió. Revisa el pedido antes de cobrar.`
      );

      programarSincronizacion();

      return false;
    }

    // ==========================================================
    // OBTENER USUARIO AUTENTICADO
    // ==========================================================

    const {
      data: datosUsuario,
      error: errorUsuario,
    } =
      await supabase.auth.getUser();

    const usuario =
      datosUsuario.user;

    if (
      errorUsuario ||
      !usuario
    ) {
      console.error(
        "Error obteniendo usuario:",
        errorUsuario
      );

      mostrarNotificacion(
        "error",
        "No se pudo identificar el usuario que realiza la venta."
      );

      return false;
    }

    // ==========================================================
    // CREAR VENTA
    // ==========================================================

    const {
      data: ventaCreada,
      error: errorVenta,
    } =
      await supabase
        .from("ventas")
        .insert([
          {
            mesa_id:
              mesa.id,

            usuario_id:
              usuario.id,

            total:
              mesa.total,

            estado:
              "cerrada",

            metodo_pago:
              metodoPago,

            monto_efectivo:
              montoEfectivo,

            monto_transferencia:
              montoTransferencia,
          },
        ])
        .select()
        .single();

    if (
      errorVenta ||
      !ventaCreada
    ) {
      console.error(
        "Error registrando la venta:",
        errorVenta
      );

      // ========================================================
      // SIN JORNADA ACTIVA
      // ========================================================
      //
      // La tabla "ventas" tiene un trigger en Supabase que asigna
      // automáticamente jornada_id a partir de la jornada abierta,
      // y RECHAZA el INSERT si no hay ninguna jornada abierta (ver
      // jornadas.sql). Ese rechazo llega aquí como errorVenta con
      // un mensaje ya amigable para el usuario; lo mostramos tal
      // cual en vez del mensaje técnico genérico.
      // ========================================================

      const esFaltaDeJornada =
        typeof errorVenta?.message === "string" &&
        errorVenta.message
          .toLowerCase()
          .includes("jornada activa");

      mostrarNotificacion(
        "error",
        esFaltaDeJornada
          ? "No hay una jornada activa. Inicia la jornada desde la sección Inicio."
          : "Error al guardar la venta en Supabase."
      );

      return false;
    }

    // ==========================================================
    // PREPARAR DETALLES DE LA VENTA
    // ==========================================================

    const detallesVenta =
      mesa.productos.map(
        (producto) => ({
          venta_id:
            ventaCreada.id,

          producto_id:
            producto.productoId,

          nombre_producto:
            producto.nombre,

          precio:
            producto.precio,

          cantidad:
            producto.cantidad,

          subtotal:
            producto.precio *
            producto.cantidad,
        })
      );

    // ==========================================================
    // GUARDAR PRODUCTOS EN venta_detalles
    // ==========================================================

    const {
      error: errorDetalles,
    } =
      await supabase
        .from("venta_detalles")
        .insert(
          detallesVenta
        );

    if (errorDetalles) {
      console.error(
        "Error guardando detalle de venta:",
        errorDetalles
      );

      // ========================================================
      // ELIMINAR VENTA SI FALLÓ EL DETALLE
      // ========================================================

      const {
        error: errorEliminarVenta,
      } =
        await supabase
          .from("ventas")
          .delete()
          .eq(
            "id",
            ventaCreada.id
          );

      if (errorEliminarVenta) {
        console.error(
          "Error eliminando venta incompleta:",
          errorEliminarVenta
        );
      }

      mostrarNotificacion(
        "error",
        "No se pudieron guardar los productos de la venta."
      );

      return false;
    }

    // ==========================================================
    // LIBERAR MESA EN SUPABASE
    // ==========================================================

    const {
      error: errorMesa,
    } =
      await supabase
        .from("mesas")
        .update({
          estado: "libre",

          abierta_desde: null,
        })
        .eq(
          "id",
          mesa.id
        );

    if (errorMesa) {
      console.error(
        "Error liberando mesa:",
        errorMesa
      );

      mostrarNotificacion(
        "error",
        "La venta fue registrada, pero la mesa no se pudo liberar."
      );

      return false;
    }

    // ==========================================================
    // BORRAR EL PEDIDO ABIERTO (YA QUEDÓ REGISTRADO COMO VENTA)
    //
    // Si este borrado fallara, la mesa ya está libre (no muestra
    // pedido) y los restos se limpian al volver a abrirla.
    // ==========================================================

    const {
      error: errorBorrarPedido,
    } =
      await supabase
        .from("pedidos_mesa_items")
        .delete()
        .eq("mesa_id", mesa.id);

    if (errorBorrarPedido) {
      console.error(
        "Error borrando el pedido abierto de la mesa cobrada:",
        errorBorrarPedido
      );
    }

    // ==========================================================
    // AGREGAR VENTA AL ESTADO LOCAL
    // ==========================================================

    setVentas((prev) => [
      ...prev,

      {
        id:
          ventaCreada.id,

        mesaId:
          mesa.id,

        mesaNumero:
          mesa.numero,

        usuarioId:
          usuario.id,

        total:
          Number(
            mesa.total
          ),

        fecha:
          ventaCreada.created_at
            ? new Date(
                ventaCreada.created_at
              )
            : new Date(),
      },
    ]);

    // ==========================================================
    // LIBERAR MESA LOCALMENTE
    // ==========================================================

    setMesas((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,

              estado:
                "Libre",

              total: 0,

              productos: [],

              abiertaDesde:
                null,
            }
          : m
      )
    );

    // ==========================================================
    // CERRAR MESA SELECCIONADA
    // ==========================================================

    setMesaSeleccionadaId(null);

    // ==========================================================
    // ELIMINAR NOTA TEMPORAL (SOLO FRONTEND)
    //
    // La nota es exclusivamente visual durante el servicio: no se
    // guardó en Supabase ni se incluyó en la venta, así que al
    // cerrar la mesa simplemente se descarta del estado local.
    // ==========================================================

    limpiarNotaMesa(mesa.id);

    // ==========================================================
    // NOTIFICACIÓN
    // ==========================================================

    mostrarNotificacion(
      "success",
      `Venta registrada correctamente (Mesa ${mesa.numero}).`
    );

    return true;
  }

  // ============================================================
  // MESA ACTUAL
  // ============================================================

  const mesaActual =
    useMemo(
      () =>
        mesas.find(
          (mesa) =>
            mesa.id ===
            mesaSeleccionadaId
        ) ?? null,

      [
        mesas,
        mesaSeleccionadaId,
      ]
    );

  // ============================================================
  // TOTAL DE VENTAS
  // ============================================================

  const ventasDelDia =
    useMemo(
      () =>
        ventas.reduce(
          (
            total,
            venta
          ) =>
            total +
            venta.total,

          0
        ),

      [ventas]
    );

  // ============================================================
  // RESUMEN DE MESAS
  // ============================================================

  const resumen =
    useMemo(() => {

      const libres =
        mesas.filter(
          (mesa) =>
            mesa.estado ===
            "Libre"
        ).length;

      const ocupadas =
        mesas.filter(
          (mesa) =>
            mesa.estado ===
            "Ocupada"
        ).length;

      const ventasActivas =
        mesas.filter(
          (mesa) =>
            mesa.estado ===
              "Ocupada" &&
            mesa.total > 0
        ).length;

      return {
        total:
          mesas.length,

        libres,

        ocupadas,

        ventasActivas,
      };
    }, [mesas]);

  // ============================================================
  // RETORNO DEL HOOK
  // ============================================================

  return {

    // ==========================================================
    // DATOS
    // ==========================================================

    mesas,

    ventas,

    ventasDelDia,

    resumen,

    cargandoMesas,

    errorMesas,

    mesaActual,

    notificacion,

    // ==========================================================
    // NOTIFICACIONES
    // ==========================================================

    cerrarNotificacion:
      () =>
        setNotificacion(
          null
        ),

    // ==========================================================
    // CARGAS
    // ==========================================================

    cargarMesas,

    cargarVentas,

    // ==========================================================
    // MESAS
    // ==========================================================

    abrirMesa,

    seleccionarMesa,

    cerrarModal,

    // ==========================================================
    // LIBERAR MESA VACÍA
    // ==========================================================

    liberarMesa,

    // ==========================================================
    // CREAR / ELIMINAR MESA (solo administrador)
    // ==========================================================

    crearMesa,

    eliminarMesa,

    creandoMesa,

    eliminandoMesaId,

    // ==========================================================
    // PEDIDOS
    // ==========================================================

    agregarProducto,

    aumentarCantidad,

    disminuirCantidad,

    eliminarProducto,

    // ==========================================================
    // VENTAS
    // ==========================================================

    cerrarMesa,

    // ==========================================================
    // NOTA TEMPORAL DE LA MESA (SOLO FRONTEND, NO SUPABASE)
    // ==========================================================

    notasMesas,

    establecerNotaMesa,
  };
}

// ============================================================
// TIPO DEL RESULTADO DEL HOOK
// ============================================================

export type UseMesasResult =
  ReturnType<
    typeof useMesas
  >;