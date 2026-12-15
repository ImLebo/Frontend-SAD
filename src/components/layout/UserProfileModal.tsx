import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  CreditCard,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { UserProfile } from '../../types/sac.types';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  user,
}) => {
  const [contrasenaActual, setContrasenaActual] = useState('');
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setContrasenaActual('');
      setNuevaContrasena('');
      setConfirmarContrasena('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getInitials = () => {
    const f = user?.nombres?.[0] || 'U';
    const l = user?.apellidos?.[0] || 'S';
    return `${f}${l}`.toUpperCase();
  };

  const passwordsMatch =
    confirmarContrasena.length > 0 && nuevaContrasena === confirmarContrasena;
  const passwordsMismatch =
    confirmarContrasena.length > 0 && nuevaContrasena !== confirmarContrasena;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!contrasenaActual) {
      setErrorMsg('Debes ingresar tu contraseña actual.');
      return;
    }
    if (nuevaContrasena.trim().length < 6) {
      setErrorMsg('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (nuevaContrasena !== confirmarContrasena) {
      setErrorMsg('La nueva contraseña y su confirmación no coinciden.');
      return;
    }
    if (nuevaContrasena === contrasenaActual) {
      setErrorMsg('La nueva contraseña debe ser diferente a la contraseña actual.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.patch('/auth/me/password', {
        contrasena_actual: contrasenaActual,
        nueva_contrasena: nuevaContrasena,
        confirmar_contrasena: confirmarContrasena,
      });
      setSuccessMsg(res.data?.mensaje || 'Contraseña actualizada exitosamente.');
      setContrasenaActual('');
      setNuevaContrasena('');
      setConfirmarContrasena('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    } catch (err: any) {
      const detail =
        err?.response?.data?.detail ||
        'No fue posible actualizar la contraseña. Intenta nuevamente.';
      setErrorMsg(typeof detail === 'string' ? detail : 'Error al actualizar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E5E5EA] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#F5F5F7] to-white border-b border-[#E5E5EA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-[#007AFF] text-white flex items-center justify-center text-base font-extrabold shadow-sm shrink-0">
              {getInitials()}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1D1D1F] truncate">
                Mi Perfil de Usuario
              </h2>
              <p className="text-xs font-medium text-[#6E6E73] truncate">
                {user.nombres} {user.apellidos} • {user.nombre_rol || 'Funcionario'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#E8E8ED] transition cursor-pointer shrink-0"
            title="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Basic Profile Info */}
          <div className="bg-[#F5F5F7]/80 border border-[#E5E5EA] rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#6E6E73]">
              <User className="h-3.5 w-3.5 text-[#007AFF]" />
              <span>Información Básica</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-[#E5E5EA] rounded-xl px-3.5 py-2.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E6E73]">
                  Nombre Completo
                </span>
                <span className="block mt-0.5 font-bold text-[#1D1D1F] break-words">
                  {user.nombres} {user.apellidos}
                </span>
              </div>

              <div className="bg-white border border-[#E5E5EA] rounded-xl px-3.5 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6E6E73]">
                  <CreditCard className="h-3 w-3" /> Documento
                </span>
                <span className="block mt-0.5 font-bold text-[#1D1D1F] font-mono">
                  {user.documento || 'No registrado'}
                </span>
              </div>

              <div className="bg-white border border-[#E5E5EA] rounded-xl px-3.5 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6E6E73]">
                  <Mail className="h-3 w-3" /> Correo Electrónico
                </span>
                <span className="block mt-0.5 font-bold text-[#1D1D1F] break-all">
                  {user.correo}
                </span>
              </div>

              <div className="bg-white border border-[#E5E5EA] rounded-xl px-3.5 py-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6E6E73]">
                  <ShieldCheck className="h-3 w-3" /> Perfil / Rol
                </span>
                <span className="inline-flex items-center gap-1.5 mt-0.5 font-bold text-[#007AFF]">
                  {user.nombre_rol || 'Funcionario'}
                </span>
              </div>
            </div>
          </div>

          {/* Change Password Section */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#6E6E73]">
              <KeyRound className="h-3.5 w-3.5 text-[#007AFF]" />
              <span>Cambiar Contraseña</span>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Contraseña Actual */}
            <div>
              <label className="block text-xs font-bold text-[#1D1D1F] mb-1.5">
                Contraseña actual
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={contrasenaActual}
                  onChange={(e) => setContrasenaActual(e.target.value)}
                  placeholder="Ingresa tu contraseña actual"
                  className="w-full bg-[#F5F5F7] border border-[#D2D2D7] rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded-lg transition cursor-pointer"
                  title={showCurrent ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Nueva Contraseña */}
            <div>
              <label className="block text-xs font-bold text-[#1D1D1F] mb-1.5">
                Nueva contraseña
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={nuevaContrasena}
                  onChange={(e) => setNuevaContrasena(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full bg-[#F5F5F7] border border-[#D2D2D7] rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded-lg transition cursor-pointer"
                  title={showNew ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirmar Nueva Contraseña */}
            <div>
              <label className="block text-xs font-bold text-[#1D1D1F] mb-1.5">
                Confirmar nueva contraseña
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmarContrasena}
                  onChange={(e) => setConfirmarContrasena(e.target.value)}
                  placeholder="Vuelve a escribir la nueva contraseña"
                  className={`w-full bg-[#F5F5F7] border rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-[#1D1D1F] focus:outline-none focus:bg-white focus:ring-2 transition ${
                    passwordsMismatch
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                      : passwordsMatch
                      ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/15'
                      : 'border-[#D2D2D7] focus:border-[#007AFF] focus:ring-[#007AFF]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded-lg transition cursor-pointer"
                  title={showConfirm ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passwordsMismatch && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  Las contraseñas nuevas no coinciden.
                </p>
              )}
              {passwordsMatch && nuevaContrasena.trim().length >= 6 && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Las contraseñas coinciden.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5E5EA]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] text-xs font-bold transition cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={loading || passwordsMismatch}
                className="px-5 py-2 rounded-xl bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Guardar Nueva Contraseña</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
