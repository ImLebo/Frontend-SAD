import React, { useEffect, useState } from 'react';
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
}

export const GestionProgramasSection: React.FC<GestionProgramasSectionProps> = ({
  showToast,
  onProgramasUpdated,
}) => {
  const [programas, setProgramas] = useState<ProgramaAtencionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal create/edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPrograma, setEditingPrograma] = useState<ProgramaAtencionItem | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tiposSeleccionados, setTiposSeleccionados] = useState<string[]>([]);
  const [activo, setActivo] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
  const totalEntregasConPrograma = programas.reduce((acc, p) => acc + Number(p.total_entregas || 0), 0);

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
              Módulo exclusivo para <strong>Coordinadores UNGRD y Administradores</strong>. Crea y edita los programas con los que se atienden las entregas.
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
          <span className="text-[11px] font-semibold text-[#6E6E73] block">Entregas Vinculadas a Programas</span>
          <span className="text-2xl font-extrabold text-indigo-600 mt-1 block">{totalEntregasConPrograma}</span>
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
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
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

                <div className="flex items-center gap-2 shrink-0">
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
                    Disponible inmediatamente en el selector de entregas y tableros.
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
                <span>Programa activo (visible para seleccionar al registrar entregas)</span>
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
