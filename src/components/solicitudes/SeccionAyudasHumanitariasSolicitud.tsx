import React, { useMemo, useState } from 'react';
import {
  HeartHandshake,
  Search,
  Plus,
  CheckCircle2,
  Trash2,
  Home,
  Utensils,
  Package,
} from 'lucide-react';
import { DISASTER_TYPOLOGIES } from '../../constants/disasterTypologies';

export interface AyudaHumanitariaSolicitada {
  code: string;
  nombre: string;
  categoria: string;
  cantidad: number;
  observacion?: string;
}

// Categorías humanitarias oficiales (mismas que en Entregas de Ayudas, excluyendo daños de vivienda, materiales de construcción y vías)
const CATEGORIAS_HUMANITARIAS_IDS = [5, 1, 2, 3, 4, 7, 8, 9];

const ACCESOS_RAPIDOS: Array<{ code: string; nombre: string; categoria: string; badge: string }> = [
  {
    code: 'ALOJ_SUBSIDIO_ARRIENDO',
    nombre: 'Subsidio de Arrendamiento Temporal',
    categoria: 'Alojamiento Temporal y Abrigo',
    badge: 'Arrendamiento',
  },
  {
    code: 'ALIM_MERCADO',
    nombre: 'Kit de mercado',
    categoria: 'Asistencia Alimentaria',
    badge: 'Mercado',
  },
  {
    code: 'ALOJ_PERNOCTACION',
    nombre: 'Kit de Pernoctación (Colchonetas Impermeables / Cobijas Térmicas)',
    categoria: 'Alojamiento Temporal y Abrigo',
    badge: 'Abrigo',
  },
  {
    code: 'WASH_PERSONAL',
    nombre: 'Kit de Aseo e Higiene Personal Familiar',
    categoria: 'Aseo y Saneamiento (WASH)',
    badge: 'Aseo',
  },
  {
    code: 'ALIM_AGUA',
    nombre: 'Kit de Hidratación y Agua Potable (Garrafones/Sobres)',
    categoria: 'Asistencia Alimentaria',
    badge: 'Agua',
  },
];

interface SeccionAyudasHumanitariasSolicitudProps {
  value: AyudaHumanitariaSolicitada[];
  onChange: (next: AyudaHumanitariaSolicitada[]) => void;
  esArrendatario?: boolean;
}

export const SeccionAyudasHumanitariasSolicitud: React.FC<SeccionAyudasHumanitariasSolicitudProps> = ({
  value,
  onChange,
  esArrendatario = false,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState<number>(0); // 0 = Todas
  const [mostrarOtraInline, setMostrarOtraInline] = useState(false);
  const [otraNombre, setOtraNombre] = useState('');
  const [otraCantidad, setOtraCantidad] = useState<number>(1);
  const [otraObs, setOtraObs] = useState('');

  const categoriasHumanitarias = useMemo(() => {
    return CATEGORIAS_HUMANITARIAS_IDS.map((id) =>
      DISASTER_TYPOLOGIES.find((t) => t.id === id)
    ).filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, []);

  const selectedByCode = useMemo(() => {
    const map = new Map<string, AyudaHumanitariaSolicitada>();
    (value || []).forEach((item) => {
      map.set(item.code || item.nombre, item);
    });
    return map;
  }, [value]);

  const isSelected = (code: string, nombre: string) =>
    selectedByCode.has(code) ||
    (value || []).some((v) => v.nombre.toLowerCase() === nombre.toLowerCase());

  const toggleItem = (code: string, nombre: string, categoria: string) => {
    const exists = (value || []).some(
      (v) => v.code === code || v.nombre.toLowerCase() === nombre.toLowerCase()
    );
    if (exists) {
      onChange(
        (value || []).filter(
          (v) => v.code !== code && v.nombre.toLowerCase() !== nombre.toLowerCase()
        )
      );
    } else {
      onChange([
        ...(value || []),
        { code, nombre, categoria, cantidad: 1, observacion: '' },
      ]);
    }
  };

  const updateCantidad = (code: string, nombre: string, nuevaCantidad: number) => {
    const safeQty = Math.max(1, Math.round(nuevaCantidad || 1));
    onChange(
      (value || []).map((v) =>
        v.code === code || v.nombre.toLowerCase() === nombre.toLowerCase()
          ? { ...v, cantidad: safeQty }
          : v
      )
    );
  };

  const updateObservacion = (code: string, nombre: string, obs: string) => {
    onChange(
      (value || []).map((v) =>
        v.code === code || v.nombre.toLowerCase() === nombre.toLowerCase()
          ? { ...v, observacion: obs }
          : v
      )
    );
  };

  const removeItem = (code: string, nombre: string) => {
    onChange(
      (value || []).filter(
        (v) => v.code !== code && v.nombre.toLowerCase() !== nombre.toLowerCase()
      )
    );
  };

  const handleAgregarOtra = () => {
    const nomClean = otraNombre.trim();
    if (!nomClean) return;
    const customCode = `CUSTOM_${Date.now()}`;
    onChange([
      ...(value || []),
      {
        code: customCode,
        nombre: nomClean,
        categoria: 'Ayuda Humanitaria Adicional',
        cantidad: Math.max(1, Math.round(otraCantidad || 1)),
        observacion: otraObs.trim(),
      },
    ]);
    setOtraNombre('');
    setOtraCantidad(1);
    setOtraObs('');
    setMostrarOtraInline(false);
  };

  const categoriasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return categoriasHumanitarias
      .filter((c) => categoriaActiva === 0 || c.id === categoriaActiva)
      .map((c) => ({
        ...c,
        subtipos: q
          ? c.subtipos.filter(
              (s) =>
                s.nombre.toLowerCase().includes(q) ||
                c.nombre.toLowerCase().includes(q)
            )
          : c.subtipos,
      }))
      .filter((c) => c.subtipos.length > 0);
  }, [categoriasHumanitarias, categoriaActiva, busqueda]);

  const totalUnidades = (value || []).reduce((acc, it) => acc + (Number(it.cantidad) || 1), 0);

  return (
    <div className="bg-white rounded-2xl border border-amber-200/90 shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-amber-50 via-orange-50/40 to-white border-b border-amber-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900">
              Ayudas Humanitarias Solicitadas (Arrendamiento, Kits de Mercado y Asistencia)
            </h4>
            <p className="text-[11px] text-slate-600">
              {esArrendatario
                ? 'Seleccione las ayudas humanitarias y/o el subsidio de arrendamiento que requiere este núcleo familiar.'
                : 'Opcional: además de la evaluación del inmueble y Banco de Materiales, puede solicitar aquí subsidio de arrendamiento, kits de mercado u otras ayudas humanitarias.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black">
            {(value || []).length} ayuda(s) • {totalUnidades} und.
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Accesos rápidos destacados (Arrendamiento, Kits de Mercado, etc.) */}
        <div className="space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 block">
            Solicitudes Frecuentes (Acceso Rápido)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ACCESOS_RAPIDOS.map((item) => {
              const active = isSelected(item.code, item.nombre);
              const isArriendo = item.code === 'ALOJ_SUBSIDIO_ARRIENDO';
              const isMercado = item.code === 'ALIM_MERCADO';
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => toggleItem(item.code, item.nombre, item.categoria)}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                    active
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-amber-50/40 hover:bg-amber-50 text-slate-800 border-amber-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isArriendo ? (
                      <Home className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-amber-700'}`} />
                    ) : isMercado ? (
                      <Utensils className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-emerald-700'}`} />
                    ) : (
                      <Package className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-blue-700'}`} />
                    )}
                    <span className="text-xs font-extrabold truncate">{item.nombre}</span>
                  </div>
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-300'}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Resumen editable de las ayudas seleccionadas */}
        {(value || []).length > 0 && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wide text-emerald-900">
                Ayudas Humanitarias Incluidas en esta Solicitud ({value.length})
              </span>
            </div>
            <div className="space-y-2">
              {value.map((item) => (
                <div
                  key={`${item.code}-${item.nombre}`}
                  className="bg-white rounded-xl border border-emerald-200 p-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-extrabold text-slate-900">{item.nombre}</div>
                    <div className="text-[10px] font-semibold text-slate-500">{item.categoria}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-500 mr-0.5">Cant:</span>
                      <button
                        type="button"
                        onClick={() => updateCantidad(item.code, item.nombre, (item.cantidad || 1) - 1)}
                        className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={item.cantidad || 1}
                        onChange={(e) =>
                          updateCantidad(item.code, item.nombre, parseInt(e.target.value || '1', 10))
                        }
                        className="w-14 px-1.5 py-1 text-center font-mono font-black text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => updateCantidad(item.code, item.nombre, (item.cantidad || 1) + 1)}
                        className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="text"
                      value={item.observacion || ''}
                      onChange={(e) => updateObservacion(item.code, item.nombre, e.target.value)}
                      placeholder="Detalle / meses / talla (opcional)"
                      className="flex-1 sm:w-48 px-2.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-emerald-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.code, item.nombre)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Quitar de la solicitud"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Buscador y filtro de categorías del catálogo completo */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar ayuda humanitaria (arrendamiento, mercado, pañales, agua, colchonetas...)"
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-amber-500 outline-none"
              />
            </div>
            {!mostrarOtraInline && (
              <button
                type="button"
                onClick={() => setMostrarOtraInline(true)}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5 text-amber-700" />
                <span>Otra ayuda</span>
              </button>
            )}
          </div>

          {mostrarOtraInline && (
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                  Nombre de la ayuda humanitaria
                </label>
                <input
                  type="text"
                  value={otraNombre}
                  onChange={(e) => setOtraNombre(e.target.value)}
                  placeholder="Ej: Kit escolar, fórmula especial..."
                  className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-semibold outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                  Cantidad
                </label>
                <input
                  type="number"
                  min={1}
                  value={otraCantidad}
                  onChange={(e) => setOtraCantidad(Math.max(1, parseInt(e.target.value || '1', 10)))}
                  className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                  Observación
                </label>
                <input
                  type="text"
                  value={otraObs}
                  onChange={(e) => setOtraObs(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs outline-none"
                />
              </div>
              <div className="sm:col-span-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={handleAgregarOtra}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                >
                  Agregar
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarOtraInline(false)}
                  className="py-1.5 px-2 rounded-lg bg-white border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Pills de categorías */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoriaActiva(0)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition shrink-0 cursor-pointer ${
                categoriaActiva === 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Todas ({categoriasHumanitarias.length})
            </button>
            {categoriasHumanitarias.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaActiva(cat.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition shrink-0 cursor-pointer ${
                  categoriaActiva === cat.id
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.nombre}
              </button>
            ))}
          </div>

          {/* Checklist completo de categorías */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
            {categoriasFiltradas.map((cat) => (
              <div
                key={cat.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5"
              >
                <div className="text-[11px] font-extrabold text-slate-800 border-b border-slate-200 pb-1">
                  {cat.nombre}
                </div>
                <div className="space-y-1">
                  {cat.subtipos.map((sub) => {
                    const checked = isSelected(sub.code, sub.nombre);
                    return (
                      <label
                        key={sub.code}
                        className={`flex items-center gap-2 p-1.5 rounded-lg text-xs cursor-pointer transition ${
                          checked
                            ? 'bg-amber-100/70 text-amber-950 font-bold'
                            : 'hover:bg-white text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(sub.code, sub.nombre, cat.nombre)}
                          className="h-3.5 w-3.5 rounded accent-amber-600 shrink-0"
                        />
                        <span className="leading-snug">{sub.nombre}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
