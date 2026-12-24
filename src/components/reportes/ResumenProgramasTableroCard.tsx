import React, { useEffect, useState } from 'react';
import { Briefcase, Layers, Loader2, RefreshCw } from 'lucide-react';
import { sacService } from '../../services/sacService';

interface ResumenProgramasTableroCardProps {
  eventoId?: number | null;
  refreshTrigger?: number;
}

export const ResumenProgramasTableroCard: React.FC<ResumenProgramasTableroCardProps> = ({
  eventoId,
  refreshTrigger = 0,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    por_programa: Array<{
      id_programa: number;
      nombre: string;
      tipos_solicitud: string[];
      activo: boolean;
      total_entregas: number;
      solicitudes_atendidas: number;
    }>;
    sin_programa: {
      total_entregas: number;
      solicitudes_atendidas: number;
    };
    por_tipo_solicitud: Array<{
      tipo: string;
      total: number;
      atendidas: number;
      pendientes: number;
    }>;
  } | null>(null);

  const cargarResumen = async () => {
    setLoading(true);
    try {
      const res = await sacService.getResumenProgramasTablero(eventoId || null);
      setData(res);
    } catch (e) {
      console.error('Error cargando resumen de programas para tablero', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarResumen();
  }, [eventoId, refreshTrigger]);

  const totalTipos = (data?.por_tipo_solicitud || []).reduce((acc, r) => acc + r.total, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Distribución por Tipo de Solicitud y Estado de Atención */}
      <div className="bg-white rounded-[16px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] border border-[#E5E5EA] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-blue-50 text-[#007AFF] flex items-center justify-center">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1D1D1F]">
                Solicitudes por Tipo y Estado de Atención
              </h3>
              <p className="text-[11px] text-[#6E6E73]">
                Desglose general entre atendidas y pendientes por línea de atención.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={cargarResumen}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            title="Actualizar resumen"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading && !data ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Cargando indicadores...</span>
          </div>
        ) : !data || data.por_tipo_solicitud.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            Sin solicitudes registradas en este evento.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.por_tipo_solicitud.map((row) => {
              const pctAtendidas = row.total > 0 ? Math.round((row.atendidas / row.total) * 100) : 0;
              const pctDelTotal = totalTipos > 0 ? Math.round((row.total / totalTipos) * 100) : 0;
              return (
                <div
                  key={row.tipo}
                  className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 truncate">{row.tipo}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] font-extrabold text-slate-800">
                        {row.total} ({pctDelTotal}%)
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {row.atendidas} atend.
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        {row.pendientes} pend.
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pctAtendidas}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Atención por Programa */}
      <div className="bg-white rounded-[16px] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] border border-[#E5E5EA] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1D1D1F]">
                Atención por Programa
              </h3>
              <p className="text-[11px] text-[#6E6E73]">
                Solicitudes atendidas y entregas ejecutadas según el programa asignado.
              </p>
            </div>
          </div>
        </div>

        {loading && !data ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Cargando programas...</span>
          </div>
        ) : !data ? null : (
          <div className="space-y-2">
            {data.por_programa.map((p) => (
              <div
                key={p.id_programa}
                className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-900">{p.nombre}</span>
                    {!p.activo && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                        Inactivo
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap mt-1">
                    {(p.tipos_solicitud || []).map((t) => (
                      <span
                        key={t}
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-right">
                  <div className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">Solicitudes</span>
                    <span className="text-sm font-black text-indigo-700">{p.solicitudes_atendidas}</span>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">Entregas</span>
                    <span className="text-sm font-black text-emerald-700">{p.total_entregas}</span>
                  </div>
                </div>
              </div>
            ))}

            {data.sin_programa && data.sin_programa.total_entregas > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between text-xs">
                <span className="font-bold text-amber-900">
                  Entregas previas sin programa asignado
                </span>
                <span className="font-mono font-extrabold text-amber-900">
                  {data.sin_programa.solicitudes_atendidas} sol. • {data.sin_programa.total_entregas} ent.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
