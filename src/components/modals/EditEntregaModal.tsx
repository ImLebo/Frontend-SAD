import React, { useEffect, useState } from 'react';
import {
  X,
  Pencil,
  Package,
  Boxes,
  Hammer,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  ArrowRight,
  Info,
} from 'lucide-react';
import { sacService } from '../../services/sacService';
import { ItemAyuda } from '../../types/sac.types';

interface EditEntregaModalProps {
  isOpen: boolean;
  idEntrega: number | null;
  itemsCatalogo: ItemAyuda[];
  entidadesDonantes?: any[];
  onClose: () => void;
  onSaved: (res: any) => void;
}

interface EditableItemRow {
  id_item: number;
  nombre_item: string;
  unidad_medida: string;
  cantidad_original: number;
  cantidad: number;
  costo_unitario: number;
}

interface EditableInvRow {
  id_movimiento: number;
  id_lote: number;
  nombre_insumo: string;
  especificacion: string;
  unidad_medida: string;
  nombre_entidad_donante: string;
  cantidad_original: number;
  cantidad: number;
  disponible_lote: number;
  max_editable: number;
}

interface EditableBancoRow {
  index_material: number;
  index_historial: number;
  material: string;
  tipo: string;
  cantidad_original: number;
  cantidad: number;
  cantidad_aprobada: number;
  cantidad_entregada_total: number;
}

export const EditEntregaModal: React.FC<EditEntregaModalProps> = ({
  isOpen,
  idEntrega,
  itemsCatalogo,
  entidadesDonantes: entidadesProp,
  onClose,
  onSaved,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detalle, setDetalle] = useState<any | null>(null);
  const [entidadesLista, setEntidadesLista] = useState<any[]>(entidadesProp || []);
  const [idEntidadDonante, setIdEntidadDonante] = useState<number | null>(null);
  const [programasLista, setProgramasLista] = useState<any[]>([]);
  const [idProgramaAtencion, setIdProgramaAtencion] = useState<number | null>(null);
  const [nombreReceptor, setNombreReceptor] = useState('');
  const [documentoReceptor, setDocumentoReceptor] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [motivoEdicion, setMotivoEdicion] = useState('');

  const [itemsEdit, setItemsEdit] = useState<EditableItemRow[]>([]);
  const [invEdit, setInvEdit] = useState<EditableInvRow[]>([]);
  const [bancoEdit, setBancoEdit] = useState<EditableBancoRow[]>([]);

  const [newItemId, setNewItemId] = useState<string>('');
  const [newItemQty, setNewItemQty] = useState<number>(1);

  useEffect(() => {
    if (!isOpen || !idEntrega) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      setMotivoEdicion('');
      setNewItemId('');
      setNewItemQty(1);
      try {
        const [data, donantesFetched, programasFetched] = await Promise.all([
          sacService.getEntregaDetalle(idEntrega),
          entidadesProp && entidadesProp.length > 0
            ? Promise.resolve(entidadesProp)
            : sacService.getEntidadesDonantes().catch(() => []),
          sacService.getProgramasAtencion(true).catch(() => []),
        ]);
        if (cancelled) return;
        setDetalle(data);
        setEntidadesLista(donantesFetched);
        setProgramasLista(programasFetched || []);
        setIdEntidadDonante(data.id_entidad_donante ? Number(data.id_entidad_donante) : null);
        setIdProgramaAtencion(data.id_programa_atencion ? Number(data.id_programa_atencion) : null);
        setNombreReceptor(data.nombre_receptor || '');
        setDocumentoReceptor(data.documento_receptor || '');
        setObservaciones(data.observaciones || '');
        setItemsEdit(
          (data.items || []).map((it: any) => ({
            id_item: Number(it.id_item),
            nombre_item: it.nombre_item || `Ítem #${it.id_item}`,
            unidad_medida: it.unidad_medida || 'Und',
            cantidad_original: Number(it.cantidad || 0),
            cantidad: Number(it.cantidad || 0),
            costo_unitario: Number(it.costo_unitario || 0),
          }))
        );
        setInvEdit(
          (data.movimientos_inventario || []).map((m: any) => ({
            id_movimiento: Number(m.id_movimiento),
            id_lote: Number(m.id_lote),
            nombre_insumo: m.nombre_insumo || '',
            especificacion: m.especificacion || '',
            unidad_medida: m.unidad_medida || 'Unidad',
            nombre_entidad_donante: m.nombre_entidad_donante || '',
            cantidad_original: Number(m.cantidad || 0),
            cantidad: Number(m.cantidad || 0),
            disponible_lote: Number(m.disponible_lote || 0),
            max_editable: Number(m.max_editable || 0),
          }))
        );
        setBancoEdit(
          (data.banco_materiales_despachos || []).map((b: any) => ({
            index_material: Number(b.index_material),
            index_historial: Number(b.index_historial),
            material: b.material || '',
            tipo: b.tipo || '',
            cantidad_original: Number(b.cantidad || 0),
            cantidad: Number(b.cantidad || 0),
            cantidad_aprobada: Number(b.cantidad_aprobada || 0),
            cantidad_entregada_total: Number(b.cantidad_entregada_total || 0),
          }))
        );
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(
            err?.response?.data?.detail ||
              'No se pudo cargar el detalle de la entrega para edición.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, idEntrega]);

  if (!isOpen || !idEntrega) return null;

  const handleAddItem = () => {
    const id = Number(newItemId);
    if (!id || newItemQty <= 0) return;
    const cat = itemsCatalogo.find((i) => i.id_item === id);
    if (!cat) return;

    setItemsEdit((prev) => {
      const existing = prev.find((r) => r.id_item === id);
      if (existing) {
        return prev.map((r) =>
          r.id_item === id ? { ...r, cantidad: r.cantidad + newItemQty } : r
        );
      }
      return [
        ...prev,
        {
          id_item: cat.id_item,
          nombre_item: cat.nombre_item,
          unidad_medida: cat.unidad_medida || 'Und',
          cantidad_original: 0,
          cantidad: newItemQty,
          costo_unitario: Number(cat.costo_referencia || 0),
        },
      ];
    });
    setNewItemId('');
    setNewItemQty(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validar que los ajustes de inventario no excedan el stock máximo
    for (const m of invEdit) {
      if (m.cantidad < 0) {
        setErrorMsg(`La cantidad de "${m.nombre_insumo}" en inventario no puede ser negativa.`);
        return;
      }
      if (m.cantidad > m.max_editable) {
        setErrorMsg(
          `Stock insuficiente para "${m.nombre_insumo}" (${m.nombre_entidad_donante}). Máximo permitido en este lote: ${m.max_editable}.`
        );
        return;
      }
    }

    const validItems = itemsEdit.filter((it) => it.cantidad > 0);
    if (itemsEdit.length > 0 && validItems.length === 0 && invEdit.length === 0 && bancoEdit.length === 0) {
      setErrorMsg('Debe quedar al menos un ítem con cantidad mayor a 0 en la entrega.');
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        nombre_receptor: nombreReceptor.trim() || undefined,
        documento_receptor: documentoReceptor.replace(/\D/g, '') || undefined,
        id_entidad_donante: idEntidadDonante || undefined,
        id_programa_atencion: idProgramaAtencion || undefined,
        observaciones: observaciones.trim(),
        motivo_edicion: motivoEdicion.trim() || undefined,
      };

      if (itemsEdit.length > 0) {
        payload.items_entregados = validItems.map((it) => ({
          id_item: it.id_item,
          cantidad: Math.max(1, Math.round(it.cantidad)),
          costo_unitario: it.costo_unitario,
          costo_total: it.costo_unitario * Math.max(1, Math.round(it.cantidad)),
        }));
      }

      if (invEdit.length > 0) {
        payload.ajustes_inventario = invEdit.map((m) => ({
          id_movimiento: m.id_movimiento,
          nueva_cantidad: m.cantidad,
        }));
      }

      if (bancoEdit.length > 0) {
        payload.ajustes_banco_materiales = bancoEdit.map((b) => ({
          index_material: b.index_material,
          index_historial: b.index_historial,
          nueva_cantidad: b.cantidad,
        }));
      }

      const res = await sacService.actualizarEntrega(idEntrega, payload);
      onSaved(res);
      onClose();
    } catch (err: any) {
      const detail =
        err?.response?.data?.detail ||
        'No fue posible guardar los cambios de la entrega.';
      setErrorMsg(typeof detail === 'string' ? detail : 'Error al actualizar la entrega.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-50 to-white border-b border-amber-200/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-xs shrink-0">
              <Pencil className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-black text-slate-900">
                  Editar Entrega
                </h2>
                {detalle?.codigo_entrega && (
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300">
                    {detalle.codigo_entrega}
                  </span>
                )}
                {detalle?.codigo_solicitud && (
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">
                    {detalle.codigo_solicitud}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 truncate mt-0.5">
                {detalle
                  ? `Titular: ${detalle.titular_nombre || 'Beneficiario'} (C.C. ${detalle.titular_documento || '—'})`
                  : 'Cargando información de la entrega...'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer shrink-0"
            title="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
              <span>Cargando detalle real de la entrega...</span>
            </div>
          ) : (
            <form id="edit-entrega-form" onSubmit={handleSubmit} className="space-y-5">
              {/* Info banner */}
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs">
                <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Corrige cantidades o datos de digitación. El sistema ajusta automáticamente el <strong>stock disponible</strong>, el <strong>inventario de donaciones</strong> y el <strong>historial del Banco de Materiales</strong> sin alterar los demás registros.
                </span>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* 1. Ítems de Ayuda Entregados */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-emerald-600" />
                    <span>Ítems de Ayuda Entregados ({itemsEdit.length})</span>
                  </span>
                </div>
                <div className="p-3.5 space-y-2.5">
                  {itemsEdit.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-center py-2">
                      Esta entrega no tiene ítems generales en el detalle.
                    </p>
                  ) : (
                    itemsEdit.map((it, idx) => {
                      const changed = it.cantidad !== it.cantidad_original;
                      return (
                        <div
                          key={`${it.id_item}-${idx}`}
                          className={`flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl border ${
                            changed
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {it.nombre_item}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500">
                              <span>Unidad: {it.unidad_medida}</span>
                              {changed && (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                  {it.cantidad_original} <ArrowRight className="h-3 w-3" /> {it.cantidad}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setItemsEdit((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, cantidad: Math.max(1, row.cantidad - 1) } : row
                                  )
                                )
                              }
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-sm flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={it.cantidad}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value || '0', 10) || 0);
                                setItemsEdit((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, cantidad: val } : row))
                                );
                              }}
                              className="w-20 px-2 py-1 text-center font-mono font-black text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-400/20 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setItemsEdit((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, cantidad: row.cantidad + 1 } : row
                                  )
                                )
                              }
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-sm flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                            {itemsEdit.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setItemsEdit((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer ml-1"
                                title="Quitar ítem de la entrega"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Agregar ítem adicional si faltó registrar alguno */}
                  {itemsCatalogo.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <select
                        value={newItemId}
                        onChange={(e) => setNewItemId(e.target.value)}
                        className="flex-1 min-w-[180px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                      >
                        <option value="">+ Agregar otro ítem a esta entrega...</option>
                        {itemsCatalogo.map((c) => (
                          <option key={c.id_item} value={c.id_item}>
                            {c.nombre_item} ({c.unidad_medida})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={newItemQty}
                        onChange={(e) => setNewItemQty(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                        className="w-16 px-2 py-1.5 text-center font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddItem}
                        disabled={!newItemId}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Movimientos de Inventario / Donaciones (si aplica) */}
              {invEdit.length > 0 && (
                <div className="rounded-2xl border border-indigo-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-200 flex items-center justify-between">
                    <span className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                      <Boxes className="h-4 w-4 text-indigo-600" />
                      <span>Descuentos del Inventario / Donaciones ({invEdit.length})</span>
                    </span>
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    {invEdit.map((m, idx) => {
                      const changed = m.cantidad !== m.cantidad_original;
                      return (
                        <div
                          key={m.id_movimiento}
                          className={`flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl border ${
                            changed
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900">
                              {m.nombre_insumo}
                              {m.especificacion ? (
                                <span className="font-normal text-slate-500"> — {m.especificacion}</span>
                              ) : null}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 font-semibold">
                                Donante: {m.nombre_entidad_donante}
                              </span>
                              <span>Máx. lote: <strong>{m.max_editable}</strong> {m.unidad_medida}</span>
                              {changed && (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                  {m.cantidad_original} <ArrowRight className="h-3 w-3" /> {m.cantidad}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="number"
                              min={0}
                              max={m.max_editable}
                              step="any"
                              value={m.cantidad}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setInvEdit((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, cantidad: val } : row))
                                );
                              }}
                              className="w-24 px-2 py-1 text-center font-mono font-black text-xs bg-white border border-indigo-300 rounded-lg text-indigo-950 focus:border-indigo-500 outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Despachos del Banco de Materiales (si aplica) */}
              {bancoEdit.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                      <Hammer className="h-4 w-4 text-emerald-700" />
                      <span>Despacho del Banco de Materiales ({bancoEdit.length})</span>
                    </span>
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    {bancoEdit.map((b, idx) => {
                      const changed = b.cantidad !== b.cantidad_original;
                      return (
                        <div
                          key={`${b.index_material}-${b.index_historial}`}
                          className={`flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl border ${
                            changed
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900">
                              {b.material}
                              {b.tipo ? <span className="font-normal text-slate-500"> ({b.tipo})</span> : null}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              <span>Aprobado: <strong>{b.cantidad_aprobada}</strong></span>
                              {changed && (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                  {b.cantidad_original} <ArrowRight className="h-3 w-3" /> {b.cantidad}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={b.cantidad}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setBancoEdit((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, cantidad: val } : row))
                                );
                              }}
                              className="w-24 px-2 py-1 text-center font-mono font-black text-xs bg-white border border-emerald-400 rounded-lg text-emerald-950 focus:border-emerald-600 outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Receptor y Observaciones */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                  <User className="h-4 w-4 text-blue-600" />
                  <span>Datos del Receptor y Observaciones</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Nombre de quien recibió
                    </label>
                    <input
                      type="text"
                      value={nombreReceptor}
                      onChange={(e) => setNombreReceptor(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Documento del receptor (solo números)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={documentoReceptor}
                      onChange={(e) => setDocumentoReceptor(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Entidad Donante / Origen de Fondos
                    </label>
                    <select
                      value={idEntidadDonante || ''}
                      onChange={(e) => setIdEntidadDonante(Number(e.target.value) || null)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:border-blue-500 outline-none"
                    >
                      <option value="">-- No especificado (Fondos Municipales SAD) --</option>
                      {entidadesLista.map((ed) => {
                        const entidadId = ed.id_entidad ?? ed.id_entidad_donante;
                        return (
                          <option key={entidadId} value={entidadId}>
                            {ed.nombre_entidad} ({ed.tipo_entidad})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-indigo-700 mb-1">
                      Programa de Atención
                    </label>
                    <select
                      value={idProgramaAtencion || ''}
                      onChange={(e) => setIdProgramaAtencion(Number(e.target.value) || null)}
                      className="w-full bg-indigo-50/40 border border-indigo-200 rounded-xl px-3 py-2 text-xs font-bold text-indigo-950 focus:border-indigo-500 outline-none"
                    >
                      <option value="">-- Sin programa asignado --</option>
                      {programasLista
                        .filter((p) => p.activo || Number(p.id_programa) === Number(idProgramaAtencion))
                        .map((p) => (
                          <option key={p.id_programa} value={p.id_programa}>
                            {p.nombre}{!p.activo ? ' (Inactivo)' : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Observaciones de la entrega
                  </label>
                  <textarea
                    rows={2}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-amber-800 mb-1">
                    Motivo de la corrección (opcional — queda en trazabilidad)
                  </label>
                  <input
                    type="text"
                    value={motivoEdicion}
                    onChange={(e) => setMotivoEdicion(e.target.value)}
                    placeholder="Ej: Error de digitación, se entregaron 9 unidades en lugar de 8"
                    className="w-full bg-amber-50/50 border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="edit-entrega-form"
            disabled={loading || saving}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>Guardar Corrección</span>
          </button>
        </div>
      </div>
    </div>
  );
};
