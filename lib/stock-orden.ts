type FilaOrdenable = {
  fVencimiento: Date;
  lote: string;
  ubicacionNumero: string;
  nCaja: string;
};

const comparar = (a: string, b: string) => a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });

// Stock de CRAMER/SACCO/FRACCIONAMIENTO: primero lo que vence antes y, a
// igual vencimiento, por correlativo de lote (A605012 antes que A605014; un
// lote vacío queda después). Al final, por paleta/slot y caja, para que el
// orden sea siempre el mismo.
export function ordenarPorVencimientoYLote<T extends FilaOrdenable>(filas: T[]): T[] {
  return [...filas].sort((a, b) => {
    const porFecha = a.fVencimiento.getTime() - b.fVencimiento.getTime();
    if (porFecha !== 0) return porFecha;
    if (!a.lote.trim() !== !b.lote.trim()) return a.lote.trim() ? -1 : 1;
    const porLote = comparar(a.lote, b.lote);
    if (porLote !== 0) return porLote;
    return comparar(a.ubicacionNumero, b.ubicacionNumero) || comparar(a.nCaja, b.nCaja);
  });
}
