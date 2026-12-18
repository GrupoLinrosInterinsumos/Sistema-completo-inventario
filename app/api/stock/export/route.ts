import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { formatFechaUTC } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { condicionesPorPalabraEnCampos } from "@/lib/search";
import { sistemaAlmacenActual } from "@/lib/sistema-almacen";
import { labelUbicacion } from "@/lib/ubicacion";
import { rangoProximosAVencer } from "@/lib/vencimientos";
import { ordenarPorVencimientoYLote } from "@/lib/stock-orden";
import { xlsxResponse } from "@/lib/xlsx";
import type { Prisma } from "@/app/generated/prisma/client";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const session = await auth();
  const sistemaBloqueado = session?.user.rol === "ALMACEN" ? await sistemaAlmacenActual() : null;
  const almacenId = sistemaBloqueado ? "" : typeof params.almacenId === "string" ? params.almacenId : "";
  const q = typeof params.q === "string" ? params.q : "";
  const vencePronto = params.vencePronto === "1";

  const where: Prisma.InventarioActualWhereInput = {};
  if (sistemaBloqueado) where.almacen = { nombre: sistemaBloqueado };
  else if (almacenId) where.almacenId = almacenId;
  if (q) {
    where.producto = { AND: condicionesPorPalabraEnCampos(["nombreSabor", "codigo"], q) };
  }
  if (vencePronto) {
    where.fVencimiento = rangoProximosAVencer();
  }

  const filas = ordenarPorVencimientoYLote(
    await prisma.inventarioActual.findMany({
      where,
      include: { producto: true, almacen: true },
    })
  );

  const headers = [
    "Almacén",
    "Ubicación",
    "Caja",
    "Producto",
    "Código",
    "Lote",
    "F. Vencimiento",
    "Cantidad disponible",
    "Estado",
  ];

  const rows = filas.map((fila) => [
    fila.almacen.nombre,
    `${labelUbicacion(fila.almacen.tipoUbicacion)} ${fila.ubicacionNumero}`,
    fila.nCaja,
    fila.producto.nombreSabor,
    fila.producto.codigo,
    fila.lote,
    formatFechaUTC(fila.fVencimiento),
    fila.cantidadDisponible,
    fila.cantidadDisponible <= 0 ? "Vacía" : "Disponible",
  ]);

  return xlsxResponse("inventario-actual.xlsx", "Inventario Actual", headers, rows);
}
