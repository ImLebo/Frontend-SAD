import React, { useEffect, useMemo, useState } from 'react';
import {
  Hammer,
  Search,
  MapPin,
  CheckCircle2,
  Package,
  Eye,
  RefreshCw,
  Loader2,
  Users,
  Save,
  List,
  Layers,
  Phone,
  CheckCheck,
} from 'lucide-react';
import { sacService } from '../../services/sacService';

interface Props {
  eventoId: number | null;
  eventoNombre?: string;
  isEntregaOnly?: boolean;
  onVerExpediente: (idSolicitud: number) => void;
  onGestionarEntrega: (item: any) => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const GestionAprobacionBancoMaterialesSection: React.FC<Props> = ({
  eventoId,
  eventoNombre,
  isEntregaOnly = false,
  onVerExpediente,
  onGestionarEntrega,
  showToast,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ kpis: any; sectores_resumen: any[]; items: any[] }>({
    kpis: {},
    sectores_resumen: [],
    items: [],
  });

  const [vistaModo, setVistaModo] = useState<'GENERAL' | 'POR_VEREDA'>('GENERAL');
  const [sectorSelId, setSectorSelId] = useState<number | null>(null);
  const [estadoFiltro, setEstadoFiltro] = useState<'TODOS' | 'PENDIENTE_APROBACION' | 'APROBADO' | 'ENTREGADO'>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  // Draft local por solicitud para editar varias filas y guardar en 1 clic
  const [drafts, setDrafts] = useState<Record<number, any[]>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const cargarListado = async () => {
    setLoading(true);
    try {
      const res = await sacService.getListadoBancoMateriales({
        evento_id: eventoId || undefined,
        sector_id: sectorSelId || undefined,
        estado_aprobacion: estadoFiltro,
      });
      setData({
        kpis: res?.kpis || {},
        sectores_resumen: Array.isArray(res?.sectores_resumen) ? res.sectores_resumen : [],
        items: Array.isArray(res?.items) ? res.items : [],
      });
      setDrafts({});
    } catch (err: any) {
      showToast?.(
        err?.response?.data?.detail || 'No se pudo cargar el listado de Banco de Materiales.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    cargarListado();
  }, [eventoId, sectorSelId, estadoFiltro]);

  const itemsFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return data.items;
    return data.items.filter(
      (it) =>
        (it.nombre_jefe || '').toLowerCase().includes(q) ||
        (it.documento || '').toLowerCase().includes(q) ||
        (it.codigo_solicitud || '').toLowerCase().includes(q) ||
        (it.nombre_sector || '').toLowerCase().includes(q)
    );
  }, [data.items, busqueda]);

  const totalPages = Math.max(1, Math.ceil(itemsFiltrados.length / PAGE_SIZE));
  const paginatedItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return itemsFiltrados.slice(start, start + PAGE_SIZE);
  }, [itemsFiltrados, page]);

  // Agrupación por vereda para el modo POR_VEREDA (cuando no se ha filtrado a una sola vereda)
  const gruposPorVereda = useMemo(() => {
    const map = new Map<string, { id_sector: number | null; nombre: string; tipo: string; items: any[] }>();
    paginatedItems.forEach((it) => {
      const key = `${it.id_sector ?? it.nombre_sector}`;
      if (!map.has(key)) {
        map.set(key, {
          id_sector: it.id_sector,
          nombre: it.nombre_sector || 'Sin sector',
          tipo: it.tipo_sector || '',
          items: [],
        });
      }
      map.get(key)!.items.push(it);
    });
    return Array.from(map.values());
  }, [paginatedItems]);

  const getBmList = (sol: any): any[] => {
    return drafts[sol.id_solicitud] ?? sol.banco_materiales_json ?? [];
  };

  const updateMaterialDraft = (sol: any, matIdx: number, patch: { aprobado?: boolean; cantidad_aprobada?: string }) => {
    const base = [...getBmList(sol)];
    base[matIdx] = {
      ...base[matIdx],
      ...patch,
    };
    setDrafts((prev) => ({ ...prev, [sol.id_solicitud]: base }));
  };

  const guardarAprobacionSolicitud = async (sol: any, customList?: any[]) => {
    const listToSave = customList ?? getBmList(sol);
    setSavingId(sol.id_solicitud);
    try {
      await sacService.actualizarBancoMateriales(sol.id_solicitud, {
        banco_materiales_json: listToSave,
        solicitado_por_materiales: sol.solicitado_por_materiales || sol.nombre_jefe,
      });
      showToast?.(`Aprobación guardada para ${sol.nombre_jefe} (${sol.codigo_solicitud}).`, 'success');
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[sol.id_solicitud];
        return next;
      });
      await cargarListado();
    } catch (err: any) {
      showToast?.(
        err?.response?.data?.detail || 'No fue posible guardar la aprobación de materiales.',
        'error'
      );
    } finally {
      setSavingId(null);
    }
  };

  const aprobarTodoSolicitud = async (sol: any) => {
    const base = [...getBmList(sol)];
    const updated = base.map((m) => {
      const cantSol = Number(m?.cantidad || 0);
      if (m?.seleccionado || cantSol > 0) {
        return {
          ...m,
          aprobado: true,
          cantidad_aprobada: String(cantSol > 0 ? cantSol : Number(m?.cantidad_aprobada || 1)),
        };
      }
      return m;
    });
    await guardarAprobacionSolicitud(sol, updated);
  };

  const renderTarjetaSolicitud = (sol: any) => {
    const bmList = getBmList(sol);
    const hasUnsaved = Boolean(drafts[sol.id_solicitud]);
    const isSaving = savingId === sol.id_solicitud;

    const filasActivas = bmList
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => {
        if (!m) return false;
        return (
          m.seleccionado ||
          Number(m.cantidad || 0) > 0 ||
          m.aprobado ||
          Number(m.cantidad_aprobada || 0) > 0 ||
          Number(m.cantidad_entregada || 0) > 0
        );
      });

    const damageColor =
      sol.nivel_afectacion_vivienda === 'Colapso Total'
        ? 'bg-red-100 text-red-900 border-red-300'
        : sol.nivel_afectacion_vivienda === 'Grave'
          ? 'bg-orange-100 text-orange-900 border-orange-300'
          : sol.nivel_afectacion_vivienda === 'Leve'
            ? 'bg-yellow-100 text-yellow-900 border-yellow-300'
            : 'bg-slate-100 text-slate-700 border-slate-200';

    return (
      <div
        key={sol.id_solicitud}
        className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition ${
          hasUnsaved ? 'border-amber-400 ring-2 ring-amber-200/60' : 'border-slate-200'
        }`}
      >
        {/* Cabecera Cabeza de Familia */}
        <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-200">
                {sol.codigo_solicitud}
              </span>
              <span className="text-sm font-extrabold text-slate-900">
                {sol.nombre_jefe}
              </span>
              <span className="text-xs font-mono text-slate-500">
                C.C. {sol.documento}
              </span>
              {sol.telefono && (
                <span className="text-[11px] text-slate-500 inline-flex items-center gap-0.5">
                  <Phone className="h-3 w-3" /> {sol.telefono}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-700">
                <MapPin className="h-3 w-3 text-rose-500" />
                {sol.nombre_sector} {sol.tipo_sector ? `(${sol.tipo_sector})` : ''}
              </span>
              <span className={`px-2 py-0.5 rounded-md border font-bold ${damageColor}`}>
                Daño: {sol.nivel_afectacion_vivienda}
              </span>
              {sol.direccion && (
                <span className="text-slate-500 truncate max-w-[260px]">{sol.direccion}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {!isEntregaOnly && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => aprobarTodoSolicitud(sol)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                title="Aprobar el 100% de las cantidades solicitadas por esta familia"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Aprobar todo</span>
              </button>
            )}

            {!isEntregaOnly && hasUnsaved && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => guardarAprobacionSolicitud(sol)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black shadow-xs flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>Guardar Aprobación</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onVerExpediente(sol.id_solicitud)}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-blue-600" />
              <span>Expediente</span>
            </button>

            <button
              type="button"
              onClick={() => onGestionarEntrega(sol)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-2xs transition cursor-pointer"
            >
              <Package className="h-3.5 w-3.5" />
              <span>Entregar</span>
            </button>
          </div>
        </div>

        {/* Tabla inline de Materiales: Solicitado | Aprobado (editable) | Entregado */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black uppercase text-slate-500">
              <tr>
                <th className="py-2 px-4">Material Pedido</th>
                <th className="py-2 px-3">Especificación</th>
                <th className="py-2 px-3 text-center text-blue-700">1. Solicitado</th>
                <th className="py-2 px-3 text-center text-amber-800">2. Aprobado</th>
                <th className="py-2 px-3 text-center text-emerald-700">3. Entregado</th>
                <th className="py-2 px-3 text-center text-slate-600">Pendiente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filasActivas.map(({ m, idx }) => {
                const cantSol = Number(m.cantidad || 0);
                const aprobFlag = Boolean(m.aprobado);
                const cantAprob = aprobFlag
                  ? Number(m.cantidad_aprobada ?? cantSol)
                  : Number(m.cantidad_aprobada || 0);
                const cantEnt = Number(m.cantidad_entregada || 0);
                const pendiente = Math.max(0, cantAprob - cantEnt);
                return (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-bold text-slate-900">{m.material}</td>
                    <td className="py-2 px-3 text-slate-500">{m.tipo || 'Estándar'}</td>
                    <td className="py-2 px-3 text-center font-mono font-black text-blue-700">
                      {cantSol}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {!isEntregaOnly ? (
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => {
                              const nextAprob = !aprobFlag;
                              updateMaterialDraft(sol, idx, {
                                aprobado: nextAprob,
                                cantidad_aprobada: nextAprob
                                  ? String(cantAprob > 0 ? cantAprob : cantSol || 1)
                                  : '0',
                              });
                            }}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 ${
                              aprobFlag
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {aprobFlag ? (
                              <>
                                <CheckCircle2 className="h-3 w-3 text-amber-600" />
                                <span>Sí</span>
                              </>
                            ) : (
                              <span>Aprobar</span>
                            )}
                          </button>
                          <input
                            type="number"
                            min={0}
                            disabled={isSaving}
                            value={aprobFlag ? cantAprob : ''}
                            placeholder="0"
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              updateMaterialDraft(sol, idx, {
                                aprobado: val > 0,
                                cantidad_aprobada: String(val),
                              });
                            }}
                            className="w-16 px-2 py-1 text-center font-mono font-black text-xs bg-white border border-amber-300 rounded-lg text-amber-950 focus:ring-2 focus:ring-amber-400 outline-none"
                            title="Cantidad aprobada para esta familia"
                          />
                        </div>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] border ${
                            aprobFlag && cantAprob > 0
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {aprobFlag && cantAprob > 0 ? cantAprob : 'Sin aprobar'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-bold text-emerald-700">
                      {cantEnt} / {cantAprob}
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-bold">
                      {cantAprob <= 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : pendiente === 0 ? (
                        <span className="text-emerald-700">0</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                          {pendiente}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] border border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-[12px] bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Hammer className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1D1D1F] flex items-center gap-2 flex-wrap">
              <span>Aprobación y Seguimiento — Banco de Materiales</span>
              {eventoNombre && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                  {eventoNombre}
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6E6E73]">
              Listado general o por vereda con cabeza de familia, materiales solicitados y columna editable de aprobación.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setVistaModo('GENERAL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                vistaModo === 'GENERAL'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Listado General</span>
            </button>
            <button
              type="button"
              onClick={() => setVistaModo('POR_VEREDA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                vistaModo === 'POR_VEREDA'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Por Vereda / Sector</span>
            </button>
          </div>

          <button
            type="button"
            onClick={cargarListado}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl border border-[#E5E5EA] p-3.5">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Familias con Pedido</span>
          <span className="text-xl font-black font-mono text-slate-900">{data.kpis?.total_familias ?? 0}</span>
        </div>
        <div className="bg-white rounded-2xl border border-[#E5E5EA] p-3.5">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Pendientes por Aprobar</span>
          <span className="text-xl font-black font-mono text-rose-600">{data.kpis?.pendientes_aprobacion ?? 0}</span>
        </div>
        <div className="bg-white rounded-2xl border border-[#E5E5EA] p-3.5">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Unidades Solicitadas</span>
          <span className="text-xl font-black font-mono text-blue-700">{data.kpis?.total_solicitado ?? 0}</span>
        </div>
        <div className="bg-white rounded-2xl border border-[#E5E5EA] p-3.5">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Unidades Aprobadas</span>
          <span className="text-xl font-black font-mono text-amber-700">{data.kpis?.total_aprobado ?? 0}</span>
        </div>
        <div className="bg-white rounded-2xl border border-[#E5E5EA] p-3.5">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Unidades Entregadas</span>
          <span className="text-xl font-black font-mono text-emerald-700">{data.kpis?.total_entregado ?? 0}</span>
        </div>
      </div>

      {/* Barra de Filtros + Selector de Vereda */}
      <div className="bg-white rounded-2xl border border-[#E5E5EA] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por nombre cabeza de familia, cédula, código o vereda..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-blue-500"
            />
          </div>

          <select
            value={sectorSelId ?? ''}
            onChange={(e) => setSectorSelId(e.target.value ? Number(e.target.value) : null)}
            className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-none focus:border-blue-500 min-w-[210px]"
          >
            <option value="">Todas las veredas y barrios ({data.sectores_resumen.length})</option>
            {data.sectores_resumen.map((sec) => (
              <option key={sec.id_sector ?? sec.nombre_sector} value={sec.id_sector ?? ''}>
                {sec.nombre_sector} ({sec.total_familias} fam. • {sec.pendientes_aprobacion} pend.)
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { key: 'TODOS', label: 'Todos' },
              { key: 'PENDIENTE_APROBACION', label: 'Pendientes aprobar' },
              { key: 'APROBADO', label: 'Con aprobados' },
              { key: 'ENTREGADO', label: 'Con entregas' },
            ] as const).map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => setEstadoFiltro(st.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  estadoFiltro === st.key
                    ? 'bg-[#007AFF] text-white border-[#007AFF]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chips rápidos por vereda en modo POR_VEREDA */}
        {vistaModo === 'POR_VEREDA' && data.sectores_resumen.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            <button
              type="button"
              onClick={() => setSectorSelId(null)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                sectorSelId === null
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Todas las veredas
            </button>
            {data.sectores_resumen.map((sec) => {
              const active = sectorSelId === sec.id_sector;
              return (
                <button
                  key={`chip-${sec.id_sector ?? sec.nombre_sector}`}
                  type="button"
                  onClick={() => setSectorSelId(active ? null : sec.id_sector)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  <MapPin className="h-3 w-3" />
                  <span>{sec.nombre_sector}</span>
                  <span className={`font-mono text-[10px] px-1.5 rounded ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {sec.total_familias}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Contenido Principal */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs bg-white rounded-2xl border border-[#E5E5EA]">
          <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
          <span>Cargando solicitudes del Banco de Materiales...</span>
        </div>
      ) : paginatedItems.length === 0 ? (
        <div className="py-14 text-center text-xs text-slate-500 bg-white rounded-2xl border border-dashed border-slate-200">
          No se encontraron familias con materiales en el Banco de Materiales para los filtros seleccionados.
        </div>
      ) : vistaModo === 'POR_VEREDA' ? (
        <div className="space-y-5">
          {gruposPorVereda.map((grp) => (
            <div key={grp.id_sector ?? grp.nombre} className="space-y-3">
              <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold">
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amber-400" />
                  <span>{grp.nombre}</span>
                  {grp.tipo && <span className="text-slate-300 font-normal">({grp.tipo})</span>}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-mono text-[11px]">
                  <Users className="h-3 w-3 inline mr-1" />
                  {grp.items.length} familia(s)
                </span>
              </div>
              <div className="space-y-3">{grp.items.map(renderTarjetaSolicitud)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">{paginatedItems.map(renderTarjetaSolicitud)}</div>
      )}

      {/* Paginación */}
      {itemsFiltrados.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white rounded-2xl border border-[#E5E5EA] text-xs">
          <span className="text-slate-600">
            Mostrando <strong>{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, itemsFiltrados.length)}</strong> de{' '}
            <strong>{itemsFiltrados.length}</strong> familias
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold disabled:opacity-40 cursor-pointer"
            >
              ‹ Anterior
            </button>
            <span className="px-2.5 py-1 font-bold text-[#007AFF]">
              Pág. {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold disabled:opacity-40 cursor-pointer"
            >
              Siguiente ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
