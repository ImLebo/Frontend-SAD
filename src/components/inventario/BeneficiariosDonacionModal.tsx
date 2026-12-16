import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Users,
  MapPin,
  PackageCheck,
  Search,
  Loader2,
  Calendar,
  Building2,
  Phone,
  FileText,
  Layers,
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip, useMap } from 'react-leaflet';
import { sacService } from '../../services/sacService';

export interface BeneficiariosModalTarget {
  id_lote?: number;
  id_insumo?: number;
  titulo: string;
  subtitulo?: string;
  entidad?: string;
  unidad?: string;
}

interface Props {
  target: BeneficiariosModalTarget | null;
  onClose: () => void;
}

const ANSERMA_CENTER: [number, number] = [5.238, -75.785];

const FitBoundsHelper: React.FC<{ points: Array<[number, number]>; focusPoint?: [number, number] | null }> = ({
  points,
  focusPoint,
}) => {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (focusPoint) {
        map.flyTo(focusPoint, 15, { duration: 0.6 });
        return;
      }
      if (points.length === 1) {
        map.setView(points[0], 14);
      } else if (points.length > 1) {
        map.fitBounds(points as any, { padding: [36, 36], maxZoom: 15 });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [map, points, focusPoint]);

  return null;
};

export const BeneficiariosDonacionModal: React.FC<Props> = ({ target, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [focusPoint, setFocusPoint] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setBusqueda('');
    setFocusPoint(null);

    sacService
      .getInventarioBeneficiarios({
        id_lote: target.id_lote,
        id_insumo: target.id_insumo,
      })
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err?.response?.data?.detail ||
              'No fue posible cargar las familias beneficiadas de esta donación.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target]);

  const entregasFiltradas = useMemo(() => {
    const list: any[] = data?.entregas || [];
    const q = busqueda.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        (e.nombre_beneficiario || '').toLowerCase().includes(q) ||
        (e.documento_beneficiario || '').toLowerCase().includes(q) ||
        (e.nombre_sector || '').toLowerCase().includes(q) ||
        (e.codigo_solicitud || '').toLowerCase().includes(q) ||
        (e.codigo_entrega || '').toLowerCase().includes(q)
    );
  }, [data, busqueda]);

  const sectoresMapa: any[] = data?.sectores_mapa || [];

  const mapPoints = useMemo<Array<[number, number]>>(() => {
    const pts: Array<[number, number]> = [];
    sectoresMapa.forEach((s) => {
      if (typeof s.latitud === 'number' && typeof s.longitud === 'number') {
        pts.push([s.latitud, s.longitud]);
      }
    });
    if (pts.length === 0) {
      (data?.entregas || []).forEach((e: any) => {
        if (typeof e.latitud === 'number' && typeof e.longitud === 'number') {
          pts.push([e.latitud, e.longitud]);
        }
      });
    }
    return pts;
  }, [sectoresMapa, data]);

  if (!target) return null;

  const resumen = data?.resumen || {
    total_unidades_entregadas: 0,
    total_familias_beneficiadas: 0,
    total_sectores: 0,
    total_despachos: 0,
  };

  return (
    <div
      className="fixed inset-0 z-[10000] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl w-full max-w-6xl max-h-[92vh] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 via-white to-blue-50/50 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                Familias Beneficiadas y Mapa de Entregas
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-1.5">
                <strong className="text-slate-900">{target.titulo}</strong>
                {target.subtitulo && <span>• {target.subtitulo}</span>}
                {target.entidad && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[10px] font-bold">
                    <Building2 className="h-3 w-3" /> {target.entidad}
                  </span>
                )}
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

        {/* KPI Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center gap-2.5">
            <PackageCheck className="h-4 w-4 text-amber-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Total Entregado</span>
              <span className="text-sm sm:text-base font-black font-mono text-amber-700">
                {resumen.total_unidades_entregadas} {target.unidad || 'Und'}
              </span>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center gap-2.5">
            <Users className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Familias Beneficiadas</span>
              <span className="text-sm sm:text-base font-black font-mono text-emerald-700">
                {resumen.total_familias_beneficiadas}
              </span>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-2 flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Sectores Impactados</span>
              <span className="text-sm sm:text-base font-black font-mono text-blue-700">
                {resumen.total_sectores}
              </span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <span>Cargando beneficiarios y geolocalización de sectores...</span>
            </div>
          ) : errorMsg ? (
            <div className="p-6 text-center text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl font-semibold">
              {errorMsg}
            </div>
          ) : (data?.entregas || []).length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
              Aún no se registran entregas descontadas de este lote o insumo.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Columna Izquierda: Lista de Familias Beneficiadas */}
              <div className="flex flex-col space-y-3 min-h-[380px]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-emerald-600" />
                    <span>Listado de Familias Beneficiadas ({entregasFiltradas.length})</span>
                  </h3>
                </div>

                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por nombre, cédula, sector o código..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {entregasFiltradas.map((ent: any) => (
                    <div
                      key={ent.id_movimiento}
                      onClick={() => {
                        if (typeof ent.latitud === 'number' && typeof ent.longitud === 'number') {
                          setFocusPoint([ent.latitud, ent.longitud]);
                        }
                      }}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/20 transition cursor-pointer shadow-2xs space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {ent.nombre_beneficiario}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            C.C. {ent.documento_beneficiario || 'Sin documento'}
                            {ent.telefono ? (
                              <span className="ml-2 inline-flex items-center gap-0.5 font-sans">
                                <Phone className="h-3 w-3" /> {ent.telefono}
                              </span>
                            ) : null}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 font-mono text-xs font-black shrink-0">
                          {ent.cantidad} {ent.unidad_medida}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                          <MapPin className="h-3 w-3 text-rose-500" />
                          {ent.nombre_sector}
                          {ent.tipo_sector ? ` (${ent.tipo_sector})` : ''}
                        </span>
                        {ent.codigo_entrega && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-bold">
                            <FileText className="h-3 w-3" /> {ent.codigo_entrega}
                          </span>
                        )}
                        {ent.codigo_solicitud && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                            {ent.codigo_solicitud}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <span className="truncate max-w-[240px]">
                          {ent.direccion || 'Dirección registrada en censo'}
                        </span>
                        {ent.fecha && (
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Calendar className="h-3 w-3" />
                            {new Date(ent.fecha).toLocaleDateString('es-CO')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Columna Derecha: Mapa de Sectores Beneficiados */}
              <div className="flex flex-col space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-rose-600" />
                    <span>Mapa de Sectores con estas Donaciones</span>
                  </h3>
                  {focusPoint && (
                    <button
                      type="button"
                      onClick={() => setFocusPoint(null)}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Ver todos los sectores
                    </button>
                  )}
                </div>

                <div className="h-[340px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative z-0">
                  <MapContainer
                    center={mapPoints[0] || ANSERMA_CENTER}
                    zoom={13}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      attribution="&copy; OpenStreetMap contributors"
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <FitBoundsHelper points={mapPoints} focusPoint={focusPoint} />

                    {sectoresMapa.map((sec, idx) => {
                      if (typeof sec.latitud !== 'number' || typeof sec.longitud !== 'number') {
                        return null;
                      }
                      const radius = Math.min(24, Math.max(10, 8 + Math.sqrt(sec.total_unidades || 1) * 1.4));
                      return (
                        <CircleMarker
                          key={`${sec.id_sector ?? sec.nombre_sector}-${idx}`}
                          center={[sec.latitud, sec.longitud]}
                          radius={radius}
                          pathOptions={{
                            color: '#047857',
                            fillColor: '#10B981',
                            fillOpacity: 0.55,
                            weight: 2.5,
                          }}
                        >
                          <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
                            <div className="text-xs font-bold">
                              {sec.nombre_sector} — {sec.total_unidades} {target.unidad || 'Und'} ({sec.familias_count} fam.)
                            </div>
                          </Tooltip>
                          <Popup>
                            <div className="space-y-1.5 min-w-[190px] text-xs">
                              <div className="font-black text-slate-900 border-b border-slate-200 pb-1">
                                {sec.nombre_sector}
                                {sec.tipo_sector ? (
                                  <span className="ml-1 font-semibold text-slate-500">({sec.tipo_sector})</span>
                                ) : null}
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span>Familias beneficiadas:</span>
                                <strong className="text-emerald-700">{sec.familias_count}</strong>
                              </div>
                              <div className="flex justify-between text-[11px]">
                                <span>Total entregado:</span>
                                <strong className="text-amber-700">
                                  {sec.total_unidades} {target.unidad || 'Und'}
                                </strong>
                              </div>
                              {Array.isArray(sec.beneficiarios) && sec.beneficiarios.length > 0 && (
                                <div className="pt-1 border-t border-slate-100 space-y-0.5 max-h-28 overflow-y-auto">
                                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                    Beneficiarios:
                                  </span>
                                  {sec.beneficiarios.map((b: any, bIdx: number) => (
                                    <div key={bIdx} className="text-[11px] flex justify-between gap-2">
                                      <span className="truncate">{b.nombre}</span>
                                      <strong className="font-mono shrink-0">x{b.cantidad}</strong>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </Popup>
                        </CircleMarker>
                      );
                    })}
                  </MapContainer>
                </div>

                {/* Chips resumen por sector */}
                {sectoresMapa.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                      <Layers className="h-3 w-3 text-blue-600" />
                      <span>Sectores beneficiados (clic para ubicar en mapa):</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {sectoresMapa.map((sec, idx) => (
                        <button
                          key={`chip-${sec.id_sector ?? sec.nombre_sector}-${idx}`}
                          type="button"
                          onClick={() => {
                            if (typeof sec.latitud === 'number' && typeof sec.longitud === 'number') {
                              setFocusPoint([sec.latitud, sec.longitud]);
                            }
                          }}
                          className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold text-emerald-900 flex items-center gap-1.5 cursor-pointer transition"
                        >
                          <MapPin className="h-3 w-3 text-emerald-600" />
                          <span>{sec.nombre_sector}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-white text-emerald-800">
                            {sec.total_unidades} ({sec.familias_count} fam.)
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
