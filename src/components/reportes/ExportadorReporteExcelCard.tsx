import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Filter,
  CheckSquare,
  Square,
  RotateCcw,
  Loader2,
  Search,
  Layers,
  MapPin,
  AlertTriangle,
  Package,
  SlidersHorizontal,
} from 'lucide-react';
import { sacService } from '../../services/sacService';
import { SectorItem } from '../../types/sac.types';

interface Props {
  eventoId: number | null;
  eventoNombre?: string;
  sectores: SectorItem[];
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

const NIVELES_OPCIONES = [
  { key: 'Ninguno', label: 'Ninguno', color: 'border-slate-300 bg-slate-50 text-slate-700' },
  { key: 'Leve', label: 'Leve', color: 'border-yellow-300 bg-yellow-50 text-yellow-900' },
  { key: 'Grave', label: 'Grave', color: 'border-orange-300 bg-orange-50 text-orange-900' },
  { key: 'Total', label: 'Colapso Total', color: 'border-red-300 bg-red-50 text-red-900' },
];

const ZONAS_OPCIONES = [
  { key: 'Rural', label: 'Rural (Veredas / Fincas)' },
  { key: 'Urbano', label: 'Urbano (Barrios / Casco)' },
];

const INSUMOS_OPCIONES = [
  { key: 'SOLICITADOS', label: 'Con materiales solicitados' },
  { key: 'APROBADOS', label: 'Con materiales aprobados' },
  { key: 'ENTREGADOS', label: 'Con insumos / materiales entregados' },
];

const ESTADOS_OPCIONES = [
  { key: 1, label: 'Pendiente de atención' },
  { key: 3, label: 'Atendida (con entrega)' },
];

export const ExportadorReporteExcelCard: React.FC<Props> = ({
  eventoId,
  eventoNombre,
  sectores,
  showToast,
}) => {
  // Checklists de filtros (vacío = incluir todos)
  const [nivelesVivienda, setNivelesVivienda] = useState<string[]>([]);
  const [zonas, setZonas] = useState<string[]>([]);
  const [filtroInsumos, setFiltroInsumos] = useState<string[]>([]);
  const [estadosIds, setEstadosIds] = useState<number[]>([]);
  const [sectoresIds, setSectoresIds] = useState<number[]>([]);
  const [busquedaSector, setBusquedaSector] = useState('');

  // Checklist de columnas / bloques del Excel
  const [incluirTecho, setIncluirTecho] = useState(true);
  const [incluirParedes, setIncluirParedes] = useState(true);
  const [incluirPisos, setIncluirPisos] = useState(true);
  const [incluirVivienda, setIncluirVivienda] = useState(true);
  const [incluirBancoSol, setIncluirBancoSol] = useState(true);
  const [incluirBancoAprob, setIncluirBancoAprob] = useState(true);
  const [incluirBancoEnt, setIncluirBancoEnt] = useState(true);
  const [incluirAyudasEnt, setIncluirAyudasEnt] = useState(false);

  const [preview, setPreview] = useState<any | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exporting, setExporting] = useState(false);

  const toggleString = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const toggleNumber = (list: number[], val: number, setter: (v: number[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const sectoresFiltrados = useMemo(() => {
    const q = busquedaSector.trim().toLowerCase();
    return sectores.filter((s) => {
      if (zonas.length > 0) {
        const tipo = (s.tipo_sector || '').toLowerCase();
        if (!zonas.some((z) => z.toLowerCase() === tipo)) return false;
      }
      if (q && !(s.nombre_sector || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [sectores, zonas, busquedaSector]);

  const buildPayload = () => ({
    evento_id: eventoId || undefined,
    zonas: zonas.length > 0 ? zonas : undefined,
    sectores_ids: sectoresIds.length > 0 ? sectoresIds : undefined,
    niveles_vivienda: nivelesVivienda.length > 0 ? nivelesVivienda : undefined,
    estados_ids: estadosIds.length > 0 ? estadosIds : undefined,
    filtro_insumos: filtroInsumos.length > 0 ? filtroInsumos : undefined,
    incluir_afectacion_techo: incluirTecho,
    incluir_afectacion_paredes: incluirParedes,
    incluir_afectacion_pisos: incluirPisos,
    incluir_afectacion_vivienda: incluirVivienda,
    incluir_banco_solicitados: incluirBancoSol,
    incluir_banco_aprobados: incluirBancoAprob,
    incluir_banco_entregados: incluirBancoEnt,
    incluir_ayudas_entregadas: incluirAyudasEnt,
  });

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingPreview(true);
      try {
        const data = await sacService.previewReporteExcel(buildPayload());
        if (!cancelled) setPreview(data);
      } catch {
        if (!cancelled) setPreview(null);
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    eventoId,
    zonas.join(','),
    sectoresIds.join(','),
    nivelesVivienda.join(','),
    estadosIds.join(','),
    filtroInsumos.join(','),
  ]);

  const handleLimpiarFiltros = () => {
    setNivelesVivienda([]);
    setZonas([]);
    setFiltroInsumos([]);
    setEstadosIds([]);
    setSectoresIds([]);
    setBusquedaSector('');
  };

  const handleDescargarExcel = async () => {
    setExporting(true);
    try {
      const blob = await sacService.exportarReporteExcel(buildPayload());
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
      a.download = `Reporte_SAD_Afectacion_y_Materiales_${stamp}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast?.('Reporte Excel generado y descargado correctamente.', 'success');
    } catch (err: any) {
      showToast?.(
        err?.response?.data?.detail || 'No fue posible generar el reporte Excel.',
        'error'
      );
    } finally {
      setExporting(false);
    }
  };

  const totalFiltrosActivos =
    nivelesVivienda.length +
    zonas.length +
    filtroInsumos.length +
    estadosIds.length +
    sectoresIds.length;

  return (
    <div className="bg-white rounded-[16px] border border-[#E5E5EA] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-emerald-50/80 via-white to-blue-50/40 border-b border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1D1D1F] flex items-center gap-2 flex-wrap">
              <span>Exportador Personalizado a Excel (.xlsx)</span>
              {eventoNombre && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                  {eventoNombre}
                </span>
              )}
            </h3>
            <p className="text-xs text-[#6E6E73]">
              Selecciona en los checklists los filtros de gravedad, zona, sectores, estado de insumos y columnas que deseas incluir en el reporte.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {totalFiltrosActivos > 0 && (
            <button
              type="button"
              onClick={handleLimpiarFiltros}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Limpiar filtros ({totalFiltrosActivos})</span>
            </button>
          )}
          <button
            type="button"
            disabled={exporting || (preview && preview.total_registros === 0)}
            onClick={handleDescargarExcel}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>
              {exporting
                ? 'Generando Excel...'
                : `Exportar Excel (${preview?.total_registros ?? '…'})`}
            </span>
          </button>
        </div>
      </div>

      {/* Body: Checklist Filters Grid */}
      <div className="p-5 space-y-5">
        {/* Live Preview Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] text-xs">
          <div className="flex items-center gap-2 font-bold text-[#1D1D1F]">
            <Filter className="h-3.5 w-3.5 text-[#007AFF]" />
            <span>Coincidencias actuales:</span>
            {loadingPreview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#007AFF]" />
            ) : (
              <span className="px-2 py-0.5 rounded-md bg-[#007AFF] text-white font-mono font-black">
                {preview?.total_registros ?? 0} registros
              </span>
            )}
          </div>
          {preview && !loadingPreview && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6E6E73] font-semibold">
              <span>Rural: <strong className="text-slate-800">{preview.rural}</strong></span>
              <span>•</span>
              <span>Urbano: <strong className="text-slate-800">{preview.urbano}</strong></span>
              <span>•</span>
              <span>Con Solicitados: <strong className="text-blue-700">{preview.con_solicitados}</strong></span>
              <span>•</span>
              <span>Con Aprobados: <strong className="text-amber-700">{preview.con_aprobados}</strong></span>
              <span>•</span>
              <span>Con Entregados: <strong className="text-emerald-700">{preview.con_entregados}</strong></span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* 1. Gravedad de la Vivienda */}
          <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                <span>Gravedad Vivienda</span>
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">
                {nivelesVivienda.length === 0 ? 'Todas' : `${nivelesVivienda.length} sel.`}
              </span>
            </div>
            <div className="space-y-1.5">
              {NIVELES_OPCIONES.map((opt) => {
                const checked = nivelesVivienda.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleString(nivelesVivienda, opt.key, setNivelesVivienda)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                      checked
                        ? opt.color + ' ring-1 ring-slate-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Zona y Estado */}
          <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3 bg-slate-50/40">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" />
                  <span>Zona</span>
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">
                  {zonas.length === 0 ? 'Ambas' : `${zonas.length} sel.`}
                </span>
              </div>
              <div className="space-y-1.5">
                {ZONAS_OPCIONES.map((opt) => {
                  const checked = zonas.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleString(zonas, opt.key, setZonas)}
                      className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                        checked
                          ? 'bg-blue-50 border-blue-300 text-blue-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <span className="text-[11px] font-black uppercase tracking-wide text-slate-700 block">
                Estado de Solicitud
              </span>
              <div className="space-y-1.5">
                {ESTADOS_OPCIONES.map((opt) => {
                  const checked = estadosIds.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleNumber(estadosIds, opt.key, setEstadosIds)}
                      className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                        checked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Filtro por Insumos / Banco de Materiales */}
          <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-emerald-600" />
                <span>Insumos / Materiales</span>
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">
                {filtroInsumos.length === 0 ? 'Todos' : `${filtroInsumos.length} sel.`}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Filtra hogares que tengan insumos en cualquiera de las etapas marcadas:
            </p>
            <div className="space-y-1.5">
              {INSUMOS_OPCIONES.map((opt) => {
                const checked = filtroInsumos.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleString(filtroInsumos, opt.key, setFiltroInsumos)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer text-left ${
                      checked
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Checklist de Sectores / Veredas / Barrios */}
          <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-slate-50/40 flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-rose-600" />
                <span>Sectores / Veredas</span>
              </span>
              {sectoresIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSectoresIds([])}
                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Limpiar ({sectoresIds.length})
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busquedaSector}
                onChange={(e) => setBusquedaSector(e.target.value)}
                placeholder="Buscar vereda o barrio..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500"
              />
            </div>

            <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
              {sectoresFiltrados.map((sec) => {
                const checked = sectoresIds.includes(sec.id_sector);
                return (
                  <button
                    key={sec.id_sector}
                    type="button"
                    onClick={() => toggleNumber(sectoresIds, sec.id_sector, setSectoresIds)}
                    className={`w-full px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center justify-between gap-1.5 transition cursor-pointer text-left ${
                      checked
                        ? 'bg-blue-50 text-blue-900 border border-blue-200'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {checked ? (
                        <CheckSquare className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{sec.nombre_sector}</span>
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 shrink-0">
                      {sec.tipo_sector === 'Rural' ? 'R' : 'U'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Checklist de Secciones / Columnas a incluir en el Excel */}
        <div className="rounded-2xl border border-slate-200 p-4 bg-white space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-slate-700">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#007AFF]" />
            <span>Columnas / Bloques a incluir en el archivo Excel</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Afectación Techo (X)', state: incluirTecho, setter: setIncluirTecho },
              { label: 'Afectación Paredes / Muros (X)', state: incluirParedes, setter: setIncluirParedes },
              { label: 'Afectación Pisos / Cimientos (X)', state: incluirPisos, setter: setIncluirPisos },
              { label: 'Consolidado Vivienda (X)', state: incluirVivienda, setter: setIncluirVivienda },
              { label: 'Banco Materiales: Solicitado', state: incluirBancoSol, setter: setIncluirBancoSol },
              { label: 'Banco Materiales: Aprobado', state: incluirBancoAprob, setter: setIncluirBancoAprob },
              { label: 'Banco Materiales: Entregado', state: incluirBancoEnt, setter: setIncluirBancoEnt },
              { label: 'Resumen de Entregas Realizadas', state: incluirAyudasEnt, setter: setIncluirAyudasEnt },
            ].map((col) => (
              <button
                key={col.label}
                type="button"
                onClick={() => col.setter(!col.state)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  col.state
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {col.state ? (
                  <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Square className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{col.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
