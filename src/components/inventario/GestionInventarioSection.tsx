import React, { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Trash2,
  Camera,
  Building2,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
  Search,
  CheckCircle2,
  X,
  FileText,
  Layers,
  Loader2,
  Image as ImageIcon,
  Pencil,
  AlertCircle,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { sacService } from '../../services/sacService';
import { compressImageToDataUrl } from '../../utils/imageCompressor';
import { useAuth } from '../../auth/AuthContext';
import { puedeGestionarEventosUsuario } from '../layout/NavbarSAC';
import {
  BeneficiariosDonacionModal,
  BeneficiariosModalTarget,
} from './BeneficiariosDonacionModal';

interface Props {
  entidadesDonantes?: Array<{ id_entidad?: number; id_entidad_donante?: number; nombre_entidad: string; tipo_entidad?: string }>;
  compactMode?: boolean;
  onInventoryUpdated?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

const CATEGORIAS_INVENTARIO = [
  'Banco de Materiales',
  'Kits y Ayuda Humanitaria',
  'Alojamiento y Abrigo',
  'Otros',
];

export const GestionInventarioSection: React.FC<Props> = ({
  entidadesDonantes = [],
  compactMode = false,
  onInventoryUpdated,
  showToast,
}) => {
  const { user } = useAuth();
  const canEditInventario = puedeGestionarEventosUsuario(user);

  const [subTab, setSubTab] = useState<'stock' | 'donaciones' | 'kardex'>('stock');
  const [loading, setLoading] = useState(false);
  const [resumen, setResumen] = useState<any>({ kpis: {}, items: [] });
  const [donaciones, setDonaciones] = useState<any[]>([]);
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [catalogo, setCatalogo] = useState<any[]>([]);

  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('');
  const [busqueda, setBusqueda] = useState<string>('');
  const [fotoPreviewModal, setFotoPreviewModal] = useState<string | null>(null);
  const [beneficiariosTarget, setBeneficiariosTarget] = useState<BeneficiariosModalTarget | null>(null);

  // Modal Editar Donación (solo perfiles de gestión administrativa)
  const [editingLote, setEditingLote] = useState<any | null>(null);
  const [editCantidad, setEditCantidad] = useState<string>('');
  const [editEntidad, setEditEntidad] = useState<string>('');
  const [editEspecificacion, setEditEspecificacion] = useState<string>('');
  const [editActa, setEditActa] = useState<string>('');
  const [editObservaciones, setEditObservaciones] = useState<string>('');
  const [editMotivo, setEditMotivo] = useState<string>('');
  const [savingEditLote, setSavingEditLote] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const abrirModalEditarLote = (lote: any) => {
    setEditingLote(lote);
    setEditCantidad(String(lote.cantidad_ingresada ?? ''));
    setEditEntidad(lote.nombre_entidad_donante || '');
    setEditEspecificacion(lote.especificacion || '');
    setEditActa(lote.numero_acta_donacion || '');
    setEditObservaciones(lote.observaciones || '');
    setEditMotivo('');
    setEditError(null);
  };

  const handleGuardarEdicionLote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLote) return;
    setEditError(null);

    const cantNum = Number(editCantidad);
    const yaEntregado = Number(editingLote.cantidad_entregada || 0);
    if (!cantNum || cantNum <= 0) {
      setEditError('La cantidad ingresada debe ser mayor a 0.');
      return;
    }
    if (cantNum < yaEntregado) {
      setEditError(
        `La cantidad ingresada (${cantNum}) no puede ser menor a lo ya entregado (${yaEntregado}) de este lote.`
      );
      return;
    }
    if (!editEntidad.trim()) {
      setEditError('El nombre de la entidad donante es obligatorio.');
      return;
    }

    setSavingEditLote(true);
    try {
      const res = await sacService.actualizarDonacionInventario(editingLote.id_lote, {
        cantidad_ingresada: cantNum,
        nombre_entidad_donante: editEntidad.trim(),
        especificacion: editEspecificacion.trim(),
        numero_acta_donacion: editActa.trim(),
        observaciones: editObservaciones.trim(),
        motivo_edicion: editMotivo.trim() || undefined,
      });
      notify(res?.mensaje || 'Lote de donación actualizado correctamente.', 'success');
      setEditingLote(null);
      await cargarDatos();
      onInventoryUpdated?.();
    } catch (err: any) {
      setEditError(err?.response?.data?.detail || 'No se pudo actualizar el lote de donación.');
    } finally {
      setSavingEditLote(false);
    }
  };

  // Modal / Form Registrar Donación
  const [mostrarFormDonacion, setMostrarFormDonacion] = useState<boolean>(compactMode);
  const [savingDonacion, setSavingDonacion] = useState(false);
  const [idInsumoSel, setIdInsumoSel] = useState<number>(0);
  const [idEntidadSel, setIdEntidadSel] = useState<string>('');
  const [otraEntidadNombre, setOtraEntidadNombre] = useState<string>('');
  const [otraEntidadTipo, setOtraEntidadTipo] = useState<string>('PRIVADA');
  const [cantidadIngreso, setCantidadIngreso] = useState<string>('');
  const [especificacion, setEspecificacion] = useState<string>('');
  const [numeroActa, setNumeroActa] = useState<string>('');
  const [obsDonacion, setObsDonacion] = useState<string>('');
  const [fotoDonacion, setFotoDonacion] = useState<string>('');

  // Form inline para agregar nuevo tipo de material / insumo
  const [mostrarNuevoInsumo, setMostrarNuevoInsumo] = useState(false);
  const [nuevoInsumoNombre, setNuevoInsumoNombre] = useState('');
  const [nuevoInsumoCat, setNuevoInsumoCat] = useState('Banco de Materiales');
  const [nuevoInsumoUnidad, setNuevoInsumoUnidad] = useState('Unidad');
  const [savingInsumo, setSavingInsumo] = useState(false);

  const notify = (msg: string, type: 'success' | 'error' | 'warning' = 'success') => {
    if (showToast) showToast(msg, type);
  };

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resRes, resCat, resDon, resMov] = await Promise.all([
        sacService.getInventarioResumen(categoriaFiltro ? { categoria: categoriaFiltro } : undefined),
        sacService.getInventarioCatalogo(),
        sacService.getInventarioDonaciones(categoriaFiltro ? { categoria: categoriaFiltro } : undefined),
        sacService.getInventarioMovimientos({ limit: 120 }),
      ]);
      setResumen(resRes || { kpis: {}, items: [] });
      setCatalogo(Array.isArray(resCat) ? resCat : []);
      setDonaciones(Array.isArray(resDon) ? resDon : []);
      setMovimientos(Array.isArray(resMov) ? resMov : []);
      if (!idInsumoSel && Array.isArray(resCat) && resCat.length > 0) {
        setIdInsumoSel(resCat[0].id_insumo);
      }
    } catch (err: any) {
      notify(err?.response?.data?.detail || 'Error al cargar inventario de donaciones.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [categoriaFiltro]);

  const handleFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setFotoDonacion(compressed);
      notify('Foto optimizada automáticamente para carga rápida.', 'success');
    } catch {
      notify('No se pudo procesar la foto seleccionada.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleCrearNuevoInsumo = async () => {
    if (!nuevoInsumoNombre.trim()) {
      notify('Escribe el nombre del material o insumo.', 'warning');
      return;
    }
    setSavingInsumo(true);
    try {
      const res = await sacService.crearInsumoInventario({
        nombre: nuevoInsumoNombre.trim(),
        categoria: nuevoInsumoCat,
        unidad_medida: nuevoInsumoUnidad.trim() || 'Unidad',
      });
      notify(res.mensaje || 'Insumo agregado al catálogo.', 'success');
      setNuevoInsumoNombre('');
      setMostrarNuevoInsumo(false);
      await cargarDatos();
      if (res.id_insumo) setIdInsumoSel(res.id_insumo);
    } catch (err: any) {
      notify(err?.response?.data?.detail || 'No se pudo agregar el material.', 'error');
    } finally {
      setSavingInsumo(false);
    }
  };

  const handleEliminarInsumo = async (idInsumo: number, nombre: string) => {
    if (!window.confirm(`¿Deseas quitar "${nombre}" del catálogo de inventario?`)) return;
    try {
      await sacService.eliminarInsumoInventario(idInsumo);
      notify(`"${nombre}" retirado del catálogo.`, 'success');
      await cargarDatos();
      onInventoryUpdated?.();
    } catch (err: any) {
      notify(err?.response?.data?.detail || 'No se pudo eliminar el insumo.', 'error');
    }
  };

  const handleRegistrarDonacion = async (e: React.FormEvent) => {
    e.preventDefault();
    const cant = Number(cantidadIngreso);
    if (!idInsumoSel) {
      notify('Selecciona un material o insumo.', 'warning');
      return;
    }
    if (!cant || cant <= 0) {
      notify('Ingresa una cantidad válida mayor a 0.', 'warning');
      return;
    }

    let nombreEntidadFinal = '';
    let idEntidadFinal: number | null = null;
    if (idEntidadSel === '__OTRA__') {
      nombreEntidadFinal = otraEntidadNombre.trim();
      if (!nombreEntidadFinal) {
        notify('Escribe el nombre de la empresa o entidad donante.', 'warning');
        return;
      }
    } else if (idEntidadSel) {
      const found = entidadesDonantes.find(
        (ed) => String(ed.id_entidad ?? ed.id_entidad_donante) === idEntidadSel
      );
      idEntidadFinal = Number(idEntidadSel);
      nombreEntidadFinal = found?.nombre_entidad || '';
    } else {
      notify('Selecciona la entidad o empresa que realiza la donación.', 'warning');
      return;
    }

    setSavingDonacion(true);
    try {
      const res = await sacService.registrarDonacionInventario({
        id_insumo: idInsumoSel,
        id_entidad: idEntidadFinal,
        nombre_entidad_donante: nombreEntidadFinal,
        tipo_entidad: otraEntidadTipo,
        especificacion: especificacion.trim() || undefined,
        cantidad_ingresada: cant,
        numero_acta_donacion: numeroActa.trim() || undefined,
        observaciones: obsDonacion.trim() || undefined,
        foto_url: fotoDonacion || undefined,
      });
      notify(res.mensaje || 'Donación registrada exitosamente en el inventario.', 'success');
      setCantidadIngreso('');
      setEspecificacion('');
      setNumeroActa('');
      setObsDonacion('');
      setFotoDonacion('');
      setOtraEntidadNombre('');
      if (!compactMode) setMostrarFormDonacion(false);
      await cargarDatos();
      onInventoryUpdated?.();
    } catch (err: any) {
      notify(err?.response?.data?.detail || 'Error al registrar donación.', 'error');
    } finally {
      setSavingDonacion(false);
    }
  };

  const handleEliminarDonacion = async (idLote: number) => {
    if (!window.confirm('¿Deseas eliminar este lote de donación del inventario?')) return;
    try {
      await sacService.eliminarDonacionInventario(idLote);
      notify('Donación eliminada del inventario.', 'success');
      await cargarDatos();
      onInventoryUpdated?.();
    } catch (err: any) {
      notify(err?.response?.data?.detail || 'No se pudo eliminar la donación.', 'error');
    }
  };

  const itemsFiltrados = (resumen.items || []).filter((it: any) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return (
      String(it.nombre || '').toLowerCase().includes(q) ||
      String(it.categoria || '').toLowerCase().includes(q) ||
      (it.lotes_disponibles || []).some((l: any) =>
        String(l.nombre_entidad_donante || '').toLowerCase().includes(q)
      )
    );
  });

  const donacionesFiltradas = donaciones.filter((d) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return (
      String(d.nombre_insumo || '').toLowerCase().includes(q) ||
      String(d.nombre_entidad_donante || '').toLowerCase().includes(q) ||
      String(d.numero_acta_donacion || '').toLowerCase().includes(q)
    );
  });

  const kpis = resumen.kpis || {};

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-blue-50 text-[#0071e3] border border-blue-200">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              Módulo de Inventario y Donaciones (Contabilidad de Bodega)
            </h2>
            <p className="text-xs text-slate-500">
              Control de ingresos por entidad donante, stock disponible y cruces descontados en entregas de campo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={cargarDatos}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => setMostrarFormDonacion((v) => !v)}
            className="px-4 py-2 rounded-xl bg-[#0071e3] hover:bg-[#0062CC] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{mostrarFormDonacion ? 'Ocultar Formulario' : 'Registrar Donación / Ingreso'}</span>
          </button>
        </div>
      </div>

      {/* KPIs contables */}
      {!compactMode && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Donado (Ingresos)</span>
            <div className="text-2xl font-black text-blue-700 mt-1 font-mono">
              {Number(kpis.total_ingresado || 0).toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-slate-400">{kpis.total_lotes || 0} lote(s) registrados</span>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Entregado</span>
            <div className="text-2xl font-black text-amber-700 mt-1 font-mono">
              {Number(kpis.total_entregado || 0).toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-slate-400">Descontado en actas de entrega</span>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-emerald-800 uppercase">Stock Disponible Actual</span>
            <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">
              {Number(kpis.total_disponible || 0).toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-emerald-700/80">Listo para despachar</span>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Entidades Donantes</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-mono">
              {Number(kpis.total_donantes || 0)}
            </div>
            <span className="text-[10px] text-slate-400">Entidades / empresas con aportes</span>
          </div>
        </div>
      )}

      {/* Formulario Registrar Donación */}
      {mostrarFormDonacion && (
        <form
          onSubmit={handleRegistrarDonacion}
          className="bg-white rounded-3xl border-2 border-blue-200 p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
              <ArrowDownCircle className="h-4 w-4 text-emerald-600" />
              <span>Registrar Ingreso de Donación al Inventario</span>
            </h3>
            <button
              type="button"
              onClick={() => setMostrarNuevoInsumo((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold cursor-pointer"
            >
              {mostrarNuevoInsumo ? 'Cerrar nuevo tipo' : '+ Nuevo Tipo de Material / Kit'}
            </button>
          </div>

          {mostrarNuevoInsumo && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
              <div>
                <label className="block text-[10px] font-bold text-indigo-900 uppercase mb-1">Nombre del Insumo *</label>
                <input
                  type="text"
                  value={nuevoInsumoNombre}
                  onChange={(e) => setNuevoInsumoNombre(e.target.value)}
                  placeholder="Ej. Teja de Barro, Mercado Especial..."
                  className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs font-semibold outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-indigo-900 uppercase mb-1">Categoría</label>
                <select
                  value={nuevoInsumoCat}
                  onChange={(e) => setNuevoInsumoCat(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs font-semibold outline-none"
                >
                  {CATEGORIAS_INVENTARIO.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-indigo-900 uppercase mb-1">Unidad de Medida</label>
                <input
                  type="text"
                  value={nuevoInsumoUnidad}
                  onChange={(e) => setNuevoInsumoUnidad(e.target.value)}
                  placeholder="Unidad, Bulto, Kit..."
                  className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs font-semibold outline-none"
                />
              </div>
              <button
                type="button"
                disabled={savingInsumo}
                onClick={handleCrearNuevoInsumo}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingInsumo ? 'Guardando...' : 'Guardar en Catálogo'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Material / Kit / Insumo *</label>
              <select
                required
                value={idInsumoSel}
                onChange={(e) => setIdInsumoSel(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-500"
              >
                <option value={0}>-- Seleccionar insumo --</option>
                {CATEGORIAS_INVENTARIO.map((cat) => {
                  const listCat = catalogo.filter((c) => c.categoria === cat);
                  if (listCat.length === 0) return null;
                  return (
                    <optgroup key={cat} label={cat}>
                      {listCat.map((item) => (
                        <option key={item.id_insumo} value={item.id_insumo}>
                          {item.nombre} ({item.unidad_medida})
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Entidad / Empresa Donante *</label>
              <select
                required
                value={idEntidadSel}
                onChange={(e) => setIdEntidadSel(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-500"
              >
                <option value="">-- Seleccionar donante --</option>
                {entidadesDonantes.map((ed) => {
                  const eid = ed.id_entidad ?? ed.id_entidad_donante;
                  return (
                    <option key={eid} value={String(eid)}>
                      {ed.nombre_entidad}
                    </option>
                  );
                })}
                <option value="__OTRA__">+ Otra Empresa / Entidad Particular...</option>
              </select>
            </div>

            {idEntidadSel === '__OTRA__' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre de la Empresa / Donante *</label>
                <input
                  type="text"
                  required
                  value={otraEntidadNombre}
                  onChange={(e) => setOtraEntidadNombre(e.target.value)}
                  placeholder="Ej. Ferretería Central, Cooperativa..."
                  className="w-full px-3 py-2 bg-slate-50 border border-blue-400 rounded-xl text-xs font-semibold outline-none focus:bg-white"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad Ingresada *</label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                value={cantidadIngreso}
                onChange={(e) => setCantidadIngreso(e.target.value)}
                placeholder="Ej. 200"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold outline-none focus:bg-white focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Especificación / Tipo (Opcional)</label>
              <input
                type="text"
                value={especificacion}
                onChange={(e) => setEspecificacion(e.target.value)}
                placeholder="Ej. Calibre 34, 100x50, Bulto 50kg..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">N° Acta / Remisión (Opcional)</label>
              <input
                type="text"
                value={numeroActa}
                onChange={(e) => setNumeroActa(e.target.value)}
                placeholder="Ej. ACTA-DON-014"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Foto Evidencia de Donación (Opcional)</label>
              <div className="flex items-center gap-2">
                <label className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer">
                  <Camera className="h-3.5 w-3.5" />
                  <span>{fotoDonacion ? 'Cambiar Foto' : 'Subir Foto'}</span>
                  <input type="file" accept="image/*" onChange={handleFotoUpload} className="hidden" />
                </label>
                {fotoDonacion && (
                  <img
                    src={fotoDonacion}
                    alt="Soporte"
                    className="h-9 w-9 rounded-lg object-cover border border-slate-300 cursor-pointer"
                    onClick={() => setFotoPreviewModal(fotoDonacion)}
                  />
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Observaciones (Opcional)</label>
            <input
              type="text"
              value={obsDonacion}
              onChange={(e) => setObsDonacion(e.target.value)}
              placeholder="Notas adicionales sobre el estado o destino de la donación..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={savingDonacion}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingDonacion ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              <span>Guardar Donación en Inventario</span>
            </button>
          </div>
        </form>
      )}

      {/* Filtros + Subpestañas */}
      {!compactMode && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'stock', label: 'Stock Disponible por Donante', icon: Layers },
                { id: 'donaciones', label: `Donaciones Registradas (${donaciones.length})`, icon: Building2 },
                { id: 'kardex', label: `Kardex Contable (${movimientos.length})`, icon: FileText },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSubTab(t.id as any)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      subTab === t.id
                        ? 'bg-[#0071e3] text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar material o donante..."
                  className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:border-blue-500"
                />
              </div>
              <select
                value={categoriaFiltro}
                onChange={(e) => setCategoriaFiltro(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none"
              >
                <option value="">Todas las categorías</option>
                {CATEGORIAS_INVENTARIO.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* SUBTAB 1: STOCK CONSOLIDADO */}
          {subTab === 'stock' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Insumo / Material</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3 text-center text-blue-700">Donado</th>
                    <th className="py-3 px-3 text-center text-amber-700">Entregado</th>
                    <th className="py-3 px-3 text-center text-emerald-700">Disponible</th>
                    <th className="py-3 px-3">Desglose Disponible por Entidad Donante</th>
                    <th className="py-3 px-3 text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {itemsFiltrados.map((it: any) => (
                    <tr key={it.id_insumo} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{it.nombre}</div>
                        <span className="text-[10px] font-normal text-slate-400">Unidad: {it.unidad_medida}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {it.categoria}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-blue-700">{it.ingresado}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-amber-700">
                        {Number(it.entregado) > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setBeneficiariosTarget({
                                id_insumo: it.id_insumo,
                                titulo: it.nombre,
                                subtitulo: it.categoria,
                                unidad: it.unidad_medida,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-mono font-black text-xs cursor-pointer transition shadow-2xs"
                            title="Ver familias beneficiadas y mapa de sectores"
                          >
                            <span>{it.entregado}</span>
                            <MapPin className="h-3 w-3 text-amber-700" />
                          </button>
                        ) : (
                          it.entregado
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-lg font-mono font-black text-xs border ${
                            it.disponible > 0
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {it.disponible}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {it.lotes_disponibles && it.lotes_disponibles.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {it.lotes_disponibles.map((l: any) => (
                              <span
                                key={l.id_lote}
                                className="px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[10px] font-bold"
                              >
                                {l.nombre_entidad_donante}
                                {l.especificacion ? ` (${l.especificacion})` : ''}:{' '}
                                <strong className="font-mono text-emerald-700">{l.disponible}</strong>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Sin stock disponible</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {it.disponible === 0 && (
                          <button
                            type="button"
                            onClick={() => handleEliminarInsumo(it.id_insumo, it.nombre)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Retirar del catálogo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* SUBTAB 2: DONACIONES REGISTRADAS */}
          {subTab === 'donaciones' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Fecha / Acta</th>
                    <th className="py-3 px-3">Material / Insumo</th>
                    <th className="py-3 px-3">Entidad Donante</th>
                    <th className="py-3 px-3 text-center">Ingresado</th>
                    <th className="py-3 px-3 text-center">Entregado</th>
                    <th className="py-3 px-3 text-center">Disponible</th>
                    <th className="py-3 px-3 text-center">Foto</th>
                    <th className="py-3 px-3 text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donacionesFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No hay donaciones registradas todavía. Haz clic en <strong>Registrar Donación / Ingreso</strong>.
                      </td>
                    </tr>
                  ) : (
                    donacionesFiltradas.map((d) => (
                      <tr key={d.id_lote} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-slate-600">
                          <div className="font-semibold">
                            {d.fecha_ingreso ? new Date(d.fecha_ingreso).toLocaleDateString('es-CO') : '—'}
                          </div>
                          {d.numero_acta_donacion && (
                            <span className="font-mono text-[10px] text-slate-500">{d.numero_acta_donacion}</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{d.nombre_insumo}</div>
                          {d.especificacion && <span className="text-[10px] text-slate-500">{d.especificacion}</span>}
                        </td>
                        <td className="py-3 px-3 font-bold text-blue-900">{d.nombre_entidad_donante}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-blue-700">{d.cantidad_ingresada}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-amber-700">
                          {Number(d.cantidad_entregada) > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setBeneficiariosTarget({
                                  id_lote: d.id_lote,
                                  titulo: d.nombre_insumo,
                                  subtitulo: d.especificacion,
                                  entidad: d.nombre_entidad_donante,
                                  unidad: d.unidad_medida,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-mono font-black text-xs cursor-pointer transition shadow-2xs"
                              title="Ver familias beneficiadas y mapa de sectores de este lote"
                            >
                              <span>{d.cantidad_entregada}</span>
                              <MapPin className="h-3 w-3 text-amber-700" />
                            </button>
                          ) : (
                            d.cantidad_entregada
                          )}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-black text-emerald-700">{d.disponible}</td>
                        <td className="py-3 px-3 text-center">
                          {d.foto_url ? (
                            <button
                              type="button"
                              onClick={() => setFotoPreviewModal(d.foto_url)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                              title="Ver foto soporte"
                            >
                              <ImageIcon className="h-4 w-4" />
                            </button>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            {canEditInventario && (
                              <button
                                type="button"
                                onClick={() => abrirModalEditarLote(d)}
                                className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-50 border border-transparent hover:border-amber-200 cursor-pointer transition"
                                title="Editar cantidad o datos de esta donación"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {d.cantidad_entregada === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleEliminarDonacion(d.id_lote)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                                title="Eliminar donación"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              !canEditInventario && <span className="text-[10px] text-slate-400">En uso</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SUBTAB 3: KARDEX CONTABLE */}
          {subTab === 'kardex' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Fecha y Hora</th>
                    <th className="py-3 px-3">Tipo</th>
                    <th className="py-3 px-3">Material / Insumo</th>
                    <th className="py-3 px-3 text-center">Cantidad</th>
                    <th className="py-3 px-3">Origen (Entidad Donante)</th>
                    <th className="py-3 px-3">Destino (Solicitud / Receptor)</th>
                    <th className="py-3 px-3">Registrado por</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movimientos.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Aún no hay movimientos contables registrados.
                      </td>
                    </tr>
                  ) : (
                    movimientos.map((m) => (
                      <tr key={m.id_movimiento} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {m.created_at ? new Date(m.created_at).toLocaleString('es-CO') : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          {m.tipo_movimiento === 'ENTRADA' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black">
                              <ArrowDownCircle className="h-3 w-3" /> ENTRADA
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-black">
                              <ArrowUpCircle className="h-3 w-3" /> SALIDA
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{m.nombre_insumo}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-black">
                          {m.tipo_movimiento === 'ENTRADA' ? `+${m.cantidad}` : `-${m.cantidad}`}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-blue-900">{m.nombre_entidad_donante || '—'}</td>
                        <td className="py-2.5 px-3 text-slate-700">
                          {m.codigo_solicitud ? (
                            <div>
                              <span className="font-mono font-bold text-slate-900">{m.codigo_solicitud}</span>
                              {m.nombre_receptor && <span className="text-slate-500"> • {m.nombre_receptor}</span>}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Ingreso a bodega</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{m.usuario_nombre}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Editar Lote de Donación (Perfiles Administrativos) */}
      {editingLote && (
        <div
          className="fixed inset-0 z-[10000] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingLote(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-amber-50 to-white border-b border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-xs shrink-0">
                  <Pencil className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    Editar Lote #{editingLote.id_lote} — {editingLote.nombre_insumo}
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Ya entregado: <strong>{editingLote.cantidad_entregada || 0}</strong> • Disponible actual:{' '}
                    <strong className="text-emerald-700">{editingLote.disponible ?? 0}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingLote(null)}
                className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionLote} className="p-6 space-y-4">
              {editError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Cantidad Ingresada *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={Math.max(1, Number(editingLote.cantidad_entregada || 0))}
                    required
                    value={editCantidad}
                    onChange={(e) => setEditCantidad(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono font-black text-slate-900 focus:bg-white focus:border-amber-500 outline-none"
                  />
                  {Number(editCantidad) > 0 && Number(editCantidad) !== Number(editingLote.cantidad_ingresada) && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-mono font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                      {editingLote.cantidad_ingresada} <ArrowRight className="h-3 w-3" /> {editCantidad}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Entidad Donante *
                  </label>
                  <input
                    type="text"
                    required
                    value={editEntidad}
                    onChange={(e) => setEditEntidad(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Especificación / Referencia
                  </label>
                  <input
                    type="text"
                    value={editEspecificacion}
                    onChange={(e) => setEditEspecificacion(e.target.value)}
                    placeholder="Ej: ADOBE FAROL, 6 metros azul..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Número de Acta / Remisión
                  </label>
                  <input
                    type="text"
                    value={editActa}
                    onChange={(e) => setEditActa(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Observaciones
                </label>
                <textarea
                  rows={2}
                  value={editObservaciones}
                  onChange={(e) => setEditObservaciones(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-amber-800 mb-1">
                  Motivo de la corrección (opcional — queda en trazabilidad)
                </label>
                <input
                  type="text"
                  value={editMotivo}
                  onChange={(e) => setEditMotivo(e.target.value)}
                  placeholder="Ej: Ajuste por conteo físico en bodega"
                  className="w-full bg-amber-50/60 border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-amber-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingLote(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEditLote}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {savingEditLote ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Familias Beneficiadas y Mapa de Sectores */}
      <BeneficiariosDonacionModal
        target={beneficiariosTarget}
        onClose={() => setBeneficiariosTarget(null)}
      />

      {/* Modal Preview Foto */}
      {fotoPreviewModal && (
        <div
          className="fixed inset-0 z-[10000] bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setFotoPreviewModal(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] bg-white rounded-2xl p-2 shadow-2xl">
            <button
              type="button"
              onClick={() => setFotoPreviewModal(null)}
              className="absolute -top-3 -right-3 p-2 rounded-full bg-slate-900 text-white shadow-lg cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={fotoPreviewModal} alt="Soporte donación" className="max-h-[80vh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
