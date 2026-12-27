import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Plus,
  Pencil,
  Power,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
  Layers,
  RefreshCw,
  Users,
  Search,
  Eye,
  Trash2,
  FilePlus2,
  MapPin,
} from 'lucide-react';
import { sacService } from '../../services/sacService';

export const TIPOS_SOLICITUD_PROGRAMA = [
  'Materiales',
  'Arrendamiento',
  'Mejoramiento de vivienda',
  'Construcción de vivienda',
  'Ayuda humanitaria',
] as const;

export interface ProgramaAtencionItem {
  id_programa: number;
  nombre: string;
  descripcion: string;
  tipos_solicitud: string[];
  activo: boolean;
  created_at?: string | null;
  total_entregas?: number;
  total_solicitudes_atendidas?: number;
}

interface GestionProgramasSectionProps {
  showToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
  onProgramasUpdated?: (programasActivos: ProgramaAtencionItem[]) => void;
  todasSolicitudes?: any[];
  sectores?: any[];
  eventoId?: number | null;
  onVerExpediente?: (idSolicitud: number) => void;
  onCrearSolicitudParaPrograma?: (programa: ProgramaAtencionItem) => void;
  onAsignacionesChanged?: () => void;
}

export const GestionProgramasSection: React.FC<GestionProgramasSectionProps> = ({
  showToast,
  onProgramasUpdated,
  todasSolicitudes = [],
  sectores = [],
  eventoId = null,
  onVerExpediente,
  onCrearSolicitudParaPrograma,
  onAsignacionesChanged,
}) => {
  const [programas, setProgramas] = useState<ProgramaAtencionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal create/edit program
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrograma, setEditingPrograma] = useState<ProgramaAtencionItem | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tiposSeleccionados, setTiposSeleccionados] = useState<string[]>([]);
  const [activo, setActivo] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal gestionar solicitudes de un programa
  const [programaGestion, setProgramaGestion] = useState<ProgramaAtencionItem | null>(null);
  const [modalTab, setModalTab] = useState<'asignadas' | 'agregar'>('asignadas');
  const [solicitudesAsignadas, setSolicitudesAsignadas] = useState<any[]>([]);
  const [loadingAsignadas, setLoadingAsignadas] = useState(false);
  const [savingAsignacion, setSavingAsignacion] = useState(false);
  const [busquedaAsignadas, setBusquedaAsignadas] = useState('');

  // Filtros y selección masiva para agregar solicitudes existentes
  const [busquedaAgregar, setBusquedaAgregar] = useState('');
  const [filtroSectorAgregar, setFiltroSectorAgregar] = useState<string>('ALL');
  const [filtroDanoAgregar, setFiltroDanoAgregar] = useState<string>('ALL');
  const [filtroEstadoAgregar, setFiltroEstadoAgregar] = useState<'ALL' | 'pending' | 'completed'>('ALL');
  const [soloSinPrograma, setSoloSinPrograma] = useState<boolean>(true);
  const [selectedIdsAgregar, setSelectedIdsAgregar] = useState<number[]>([]);
  const [obsAsignacion, setObsAsignacion] = useState('');

  const cargarProgramas = async () => {
    setLoading(true);
    try {
      const data = await sacService.getProgramasAtencion(true);
      setProgramas(data || []);
      if (onProgramasUpdated) {
        onProgramasUpdated((data || []).filter((p: ProgramaAtencionItem) => p.activo));
      }
    } catch (e: any) {
      showToast(
        e?.response?.data?.detail || 'No se pudieron cargar los programas de atención.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProgramas();
  }, []);

  const cargarSolicitudesDePrograma = async (prog: ProgramaAtencionItem) => {
    setLoadingAsignadas(true);
    try {
      const res = await sacService.getSolicitudesPorPrograma(prog.id_programa, eventoId);
      setSolicitudesAsignadas(res?.solicitudes || []);
    } catch (e: any) {
      showToast(
        e?.response?.data?.detail || 'No se pudieron cargar las solicitudes del programa.',
        'error'
      );
      setSolicitudesAsignadas([]);
    } finally {
      setLoadingAsignadas(false);
    }
  };

  const abrirGestionSolicitudes = (prog: ProgramaAtencionItem, initialTab: 'asignadas' | 'agregar' = 'asignadas') => {
    setProgramaGestion(prog);
    setModalTab(initialTab);
    setBusquedaAsignadas('');
    setBusquedaAgregar('');
    setFiltroSectorAgregar('ALL');
    setFiltroDanoAgregar('ALL');
    setFiltroEstadoAgregar('ALL');
    setSoloSinPrograma(true);
    setSelectedIdsAgregar([]);
    setObsAsignacion('');
    cargarSolicitudesDePrograma(prog);
  };

  const assignedIdSet = useMemo(() => {
    return new Set<number>(solicitudesAsignadas.map((s) => Number(s.id_solicitud)));
  }, [solicitudesAsignadas]);

  const solicitudesAsignadasFiltradas = useMemo(() => {
    const q = busquedaAsignadas.trim().toLowerCase();
    if (!q) return solicitudesAsignadas;
    return solicitudesAsignadas.filter((s) => {
      const hay = `${s.codigo_solicitud || ''} ${s.nombre_completo || ''} ${s.documento || ''} ${s.nombre_sector || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [solicitudesAsignadas, busquedaAsignadas]);

  const solicitudesDisponiblesParaAgregar = useMemo(() => {
    const q = busquedaAgregar.trim().toLowerCase();
    return (todasSolicitudes || []).filter((s) => {
      const idSol = Number(s.id_solicitud);
      if (assignedIdSet.has(idSol)) return false;
      if (soloSinPrograma && Array.isArray(s.programas_atencion) && s.programas_atencion.length > 0) {
        return false;
      }
      if (filtroSectorAgregar !== 'ALL' && String(s.id_sector) !== filtroSectorAgregar) {
        return false;
      }
      if (filtroDanoAgregar !== 'ALL' && (s.afectacion_nivel || 'Ninguno') !== filtroDanoAgregar) {
        return false;
      }
      if (filtroEstadoAgregar !== 'ALL' && (s.estado_codigo || 'pending') !== filtroEstadoAgregar) {
        return false;
      }
      if (q) {
        const hay = `${s.codigo_solicitud || ''} ${s.nombre_completo || ''} ${s.documento || ''} ${s.nombre_sector || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    todasSolicitudes,
    assignedIdSet,
    soloSinPrograma,
    filtroSectorAgregar,
    filtroDanoAgregar,
    filtroEstadoAgregar,
    busquedaAgregar,
  ]);

  const toggleSelectSol = (idSol: number) => {
    setSelectedIdsAgregar((prev) =>
      prev.includes(idSol) ? prev.filter((id) => id !== idSol) : [...prev, idSol]
    );
  };

  const handleSeleccionarVisibles = () => {
    const visibles = solicitudesDisponiblesParaAgregar.slice(0, 100).map((s) => Number(s.id_solicitud));
    const allSelected = visibles.length > 0 && visibles.every((id) => selectedIdsAgregar.includes(id));
    if (allSelected) {
      setSelectedIdsAgregar((prev) => prev.filter((id) => !visibles.includes(id)));
    } else {
      setSelectedIdsAgregar((prev) => Array.from(new Set([...prev, ...visibles])));
    }
  };

  const handleAsignarSeleccionadas = async () => {
    if (!programaGestion || selectedIdsAgregar.length === 0) return;
    setSavingAsignacion(true);
    try {
      const res = await sacService.asignarSolicitudesAPrograma(programaGestion.id_programa, {
        solicitudes_ids: selectedIdsAgregar,
        observacion: obsAsignacion.trim() || undefined,
      });
      showToast(res?.mensaje || 'Solicitudes asignadas al programa.', 'success');
      setSelectedIdsAgregar([]);
      setObsAsignacion('');
      await cargarSolicitudesDePrograma(programaGestion);
      await cargarProgramas();
      if (onAsignacionesChanged) onAsignacionesChanged();
      setModalTab('asignadas');
    } catch (err: any) {
      showToast(
        err?.response?.data?.detail || 'No se pudieron asignar las solicitudes al programa.',
        'error'
      );
    } finally {
      setSavingAsignacion(false);
    }
  };

  const handleQuitarDePrograma = async (idSolicitud: number, codigo: string) => {
    if (!programaGestion) return;
    try {
      await sacService.desasignarSolicitudDePrograma(programaGestion.id_programa, idSolicitud);
      showToast(`Solicitud ${codigo} desvinculada de "${programaGestion.nombre}".`, 'success');
      await cargarSolicitudesDePrograma(programaGestion);
      await cargarProgramas();
      if (onAsignacionesChanged) onAsignacionesChanged();
    } catch (err: any) {
      showToast(
        err?.response?.data?.detail || 'No se pudo desvincular la solicitud.',
        'warning'
      );
    }
  };

  const abrirNuevo = () => {
    setEditingPrograma(null);
    setNombre('');
    setDescripcion('');
    setTiposSeleccionados(['Materiales']);
    setActivo(true);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const abrirEditar = (prog: ProgramaAtencionItem) => {
    setEditingPrograma(prog);
    setNombre(prog.nombre || '');
    setDescripcion(prog.descripcion || '');
    setTiposSeleccionados(Array.isArray(prog.tipos_solicitud) ? [...prog.tipos_solicitud] : []);
    setActivo(Boolean(prog.activo));
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const toggleTipo = (tipo: string) => {
    setTiposSeleccionados((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  const handleGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const nomClean = nombre.trim();
    if (nomClean.length < 2) {
      setErrorMsg('Ingrese un nombre válido para el programa (mínimo 2 caracteres).');
      return;
    }
    if (tiposSeleccionados.length === 0) {
      setErrorMsg('Seleccione al menos un tipo de solicitud que atiende este programa.');
      return;
    }

    setSaving(true);
    try {
      if (editingPrograma) {
        await sacService.actualizarProgramaAtencion(editingPrograma.id_programa, {
          nombre: nomClean,
          descripcion: descripcion.trim(),
          tipos_solicitud: tiposSeleccionados,
          activo,
        });
        showToast(`Programa "${nomClean}" actualizado correctamente.`, 'success');
      } else {
        await sacService.crearProgramaAtencion({
          nombre: nomClean,
          descripcion: descripcion.trim(),
          tipos_solicitud: tiposSeleccionados,
          activo,
        });
        showToast(`Programa "${nomClean}" creado exitosamente.`, 'success');
      }
      setIsModalOpen(false);
      await cargarProgramas();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.detail || 'No fue posible guardar el programa de atención.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEstado = async (prog: ProgramaAtencionItem) => {
    try {
      const res = await sacService.toggleProgramaAtencion(prog.id_programa);
      showToast(res?.mensaje || `Estado de "${prog.nombre}" actualizado.`, 'success');
      await cargarProgramas();
    } catch (err: any) {
      showToast(
        err?.response?.data?.detail || 'No se pudo cambiar el estado del programa.',
        'error'
      );
    }
  };

  const totalActivos = programas.filter((p) => p.activo).length;
  const totalSolicitudesVinculadas = programas.reduce(
    (acc, p) => acc + Number(p.total_solicitudes_atendidas || 0),
    0
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] border border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-[12px] bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1D1D1F]">
              Programas de Atención a Emergencias
            </h2>
            <p className="text-xs text-[#6E6E73]">
              Crea y edita programas, <strong>asigna solicitudes existentes</strong> en lote o crea nuevas solicitudes directamente para cada programa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cargarProgramas}
            disabled={loading}
            className="px-3.5 py-2 rounded-[10px] bg-white hover:bg-[#F5F5F7] text-[#1D1D1F] border border-[#D2D2D7] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={abrirNuevo}
            className="px-4 py-2 rounded-[10px] bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo Programa</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-[14px] border border-[#E5E5EA] p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Programas Registrados</span>
          <span className="text-2xl font-extrabold text-[#1D1D1F] mt-1 block">{programas.length}</span>
        </div>
        <div className="bg-white rounded-[14px] border border-[#E5E5EA] p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Programas Activos</span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">{totalActivos}</span>
        </div>
        <div className="bg-white rounded-[14px] border border-[#E5E5EA] p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Solicitudes Vinculadas a Programas</span>
          <span className="text-2xl font-extrabold text-indigo-600 mt-1 block">{totalSolicitudesVinculadas}</span>
        </div>
      </div>

      {/* Programs List */}
      <div className="bg-white rounded-[16px] border border-[#E5E5EA] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
            <span>Cargando programas de atención...</span>
          </div>
        ) : programas.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No hay programas de atención registrados. Haz clic en <strong>Nuevo Programa</strong> para crear uno.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {programas.map((prog) => (
              <div
                key={prog.id_programa}
                className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${
                  prog.activo ? 'bg-white hover:bg-slate-50/60' : 'bg-slate-50/80 opacity-75'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-slate-900">{prog.nombre}</span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                        prog.activo
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }`}
                    >
                      {prog.activo ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {prog.total_solicitudes_atendidas || 0} solicitud(es) • {prog.total_entregas || 0} entrega(s)
                    </span>
                  </div>

                  {prog.descripcion && (
                    <p className="text-xs text-slate-600 leading-relaxed">{prog.descripcion}</p>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 mr-1">
                      <Layers className="h-3 w-3" />
                      Atiende:
                    </span>
                    {(prog.tipos_solicitud || []).length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic">Sin tipos asignados</span>
                    ) : (
                      prog.tipos_solicitud.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200"
                        >
                          {t}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => abrirGestionSolicitudes(prog, 'agregar')}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Gestionar Solicitudes ({prog.total_solicitudes_atendidas || 0})</span>
                  </button>
                  {onCrearSolicitudParaPrograma && prog.activo && (
                    <button
                      type="button"
                      onClick={() => onCrearSolicitudParaPrograma(prog)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      title="Abrir formulario para crear una nueva solicitud directamente en este programa"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>+ Nueva Solicitud</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => abrirEditar(prog)}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleEstado(prog)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      prog.activo
                        ? 'bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200 hover:border-rose-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{prog.activo ? 'Desactivar' : 'Activar'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Gestionar Solicitudes del Programa (Asignar existentes / Ver asignadas / Crear nueva) */}
      {programaGestion && (
        <div
          className="fixed inset-0 z-[85] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setProgramaGestion(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-indigo-50 to-white border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    Solicitudes del Programa: {programaGestion.nombre}
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Asigna solicitudes existentes a este programa sin modificar sus datos o crea una nueva solicitud vinculada.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onCrearSolicitudParaPrograma && programaGestion.activo && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = programaGestion;
                      setProgramaGestion(null);
                      onCrearSolicitudParaPrograma(target);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" />
                    <span>+ Nueva Solicitud</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProgramaGestion(null)}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-5 sm:px-6 pt-3 pb-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalTab('asignadas')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  modalTab === 'asignadas'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                Asignadas a este Programa ({solicitudesAsignadas.length})
              </button>
              <button
                type="button"
                onClick={() => setModalTab('agregar')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  modalTab === 'agregar'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                + Agregar Solicitudes Existentes ({solicitudesDisponiblesParaAgregar.length})
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {modalTab === 'asignadas' ? (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={busquedaAsignadas}
                      onChange={(e) => setBusquedaAsignadas(e.target.value)}
                      placeholder="Buscar dentro de las solicitudes asignadas (nombre, cédula, código, vereda)..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                    />
                  </div>

                  {loadingAsignadas ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                      <span>Cargando solicitudes asignadas...</span>
                    </div>
                  ) : solicitudesAsignadasFiltradas.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <p>Aún no hay solicitudes asignadas a <strong>{programaGestion.nombre}</strong>.</p>
                      <button
                        type="button"
                        onClick={() => setModalTab('agregar')}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                      >
                        + Seleccionar Solicitudes Existentes
                      </button>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                            <tr>
                              <th className="py-2.5 px-3">Código</th>
                              <th className="py-2.5 px-3">Beneficiario</th>
                              <th className="py-2.5 px-3">Sector / Vereda</th>
                              <th className="py-2.5 px-3">Daño / Estado</th>
                              <th className="py-2.5 px-3 text-right">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {solicitudesAsignadasFiltradas.map((sol) => (
                              <tr key={sol.id_solicitud} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                                  {sol.codigo_solicitud}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-bold text-slate-900">{sol.nombre_completo}</div>
                                  <div className="text-[10px] font-mono text-slate-500">C.C. {sol.documento}</div>
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 font-semibold">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3 text-rose-500" />
                                    {sol.nombre_sector}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                                      {sol.afectacion_nivel}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        sol.estado_codigo === 'completed'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {sol.estado_codigo === 'completed' ? 'Atendida' : 'Pendiente'}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    {onVerExpediente && (
                                      <button
                                        type="button"
                                        onClick={() => onVerExpediente(sol.id_solicitud)}
                                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                                        title="Ver Expediente"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                    {sol.es_asignacion_directa && (
                                      <button
                                        type="button"
                                        onClick={() => handleQuitarDePrograma(sol.id_solicitud, sol.codigo_solicitud)}
                                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                        title="Quitar de este programa (no borra la solicitud)"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Filtros para encontrar solicitudes existentes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <div className="relative sm:col-span-2 lg:col-span-1">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={busquedaAgregar}
                        onChange={(e) => setBusquedaAgregar(e.target.value)}
                        placeholder="Nombre, cédula o código..."
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-indigo-500 outline-none"
                      />
                    </div>
                    <select
                      value={filtroSectorAgregar}
                      onChange={(e) => setFiltroSectorAgregar(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="ALL">Todos los sectores / veredas</option>
                      {sectores.map((sec) => (
                        <option key={sec.id_sector} value={String(sec.id_sector)}>
                          {sec.nombre_sector}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filtroDanoAgregar}
                      onChange={(e) => setFiltroDanoAgregar(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="ALL">Todos los niveles de daño</option>
                      <option value="Colapso Total">Colapso Total</option>
                      <option value="Grave">Grave</option>
                      <option value="Leve">Leve</option>
                      <option value="Ninguno">Ninguno</option>
                    </select>
                    <select
                      value={filtroEstadoAgregar}
                      onChange={(e) => setFiltroEstadoAgregar(e.target.value as any)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="ALL">Todos los estados</option>
                      <option value="pending">Pendientes</option>
                      <option value="completed">Atendidas</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/60 border border-indigo-200 rounded-xl px-3.5 py-2.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-indigo-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={soloSinPrograma}
                        onChange={(e) => setSoloSinPrograma(e.target.checked)}
                        className="h-4 w-4 rounded accent-indigo-600"
                      />
                      <span>Mostrar solo solicitudes sin ningún programa asignado</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSeleccionarVisibles}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-800 text-[11px] font-bold hover:bg-indigo-100 cursor-pointer"
                      >
                        Seleccionar visibles (máx. 100)
                      </button>
                      {selectedIdsAgregar.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedIdsAgregar([])}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Limpiar ({selectedIdsAgregar.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Checklist de solicitudes */}
                  <div className="border border-slate-200 rounded-2xl max-h-[300px] overflow-y-auto divide-y divide-slate-100">
                    {solicitudesDisponiblesParaAgregar.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-500">
                        No hay solicitudes disponibles con los filtros actuales.
                      </div>
                    ) : (
                      solicitudesDisponiblesParaAgregar.slice(0, 150).map((sol) => {
                        const idSol = Number(sol.id_solicitud);
                        const checked = selectedIdsAgregar.includes(idSol);
                        return (
                          <label
                            key={idSol}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer transition ${
                              checked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSelectSol(idSol)}
                                className="h-4 w-4 rounded accent-indigo-600 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-indigo-700">
                                    {sol.codigo_solicitud || `SOL-${idSol}`}
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">
                                    {sol.nombre_completo}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500">
                                    C.C. {sol.documento}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-2 flex-wrap mt-0.5">
                                  <span>{sol.nombre_sector || 'Sin sector'}</span>
                                  <span>• Daño: <strong>{sol.afectacion_nivel || 'Ninguno'}</strong></span>
                                  {Array.isArray(sol.programas_atencion) && sol.programas_atencion.length > 0 && (
                                    <span className="text-indigo-700 font-bold">
                                      • Ya en: {sol.programas_atencion.join(', ')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                sol.estado_codigo === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {sol.estado_codigo === 'completed' ? 'Atendida' : 'Pendiente'}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>

                  {/* Barra inferior de asignación masiva */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={obsAsignacion}
                      onChange={(e) => setObsAsignacion(e.target.value)}
                      placeholder="Nota opcional de asignación (ej: Priorizado Fase 1 Gobernación)..."
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      disabled={selectedIdsAgregar.length === 0 || savingAsignacion}
                      onClick={handleAsignarSeleccionadas}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {savingAsignacion ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>
                        Asignar {selectedIdsAgregar.length} a {programaGestion.nombre}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Programa */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-white border-b border-indigo-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {editingPrograma ? 'Editar Programa de Atención' : 'Crear Programa de Atención'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Disponible inmediatamente en solicitudes, entregas y tableros.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleGuardar} className="p-6 space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del Programa *
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Techos Gobernación, OIM III, Banco Materiales Anserma..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción / Alcance (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Breve descripción de cobertura, entidad financiadora o criterios..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tipos de Solicitud que Atiende *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TIPOS_SOLICITUD_PROGRAMA.map((tipo) => {
                    const checked = tiposSeleccionados.includes(tipo);
                    return (
                      <label
                        key={tipo}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          checked
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTipo(tipo)}
                          className="h-4 w-4 rounded accent-indigo-600"
                        />
                        <span>{tipo}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) => setActivo(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span>Programa activo (visible para asignar solicitudes y entregas)</span>
              </label>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>{editingPrograma ? 'Guardar Cambios' : 'Crear Programa'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
