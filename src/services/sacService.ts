import { apiClient } from '../api/client';
import {
  SectorItem,
  ItemAyuda,
  SolicitudMapItem,
  SolicitudDetailResponse,
  DashboardStats,
} from '../types/sac.types';

export const sacService = {
  // Catalogos
  getSectores: async (tipo_sector_id?: number): Promise<SectorItem[]> => {
    const res = await apiClient.get('/catalogos/sectores', {
      params: { tipo_sector_id },
    });
    return res.data;
  },

  getItems: async (categoria_id?: number, solo_kits?: boolean): Promise<ItemAyuda[]> => {
    const res = await apiClient.get('/catalogos/items', {
      params: { categoria_id, solo_kits },
    });
    return res.data;
  },

  getItemDetalle: async (id_item: number): Promise<ItemAyuda> => {
    const res = await apiClient.get(`/catalogos/items/${id_item}`);
    return res.data;
  },

  crearItem: async (payload: any): Promise<ItemAyuda> => {
    const res = await apiClient.post('/catalogos/items', payload);
    return res.data;
  },

  actualizarItem: async (id_item: number, payload: any): Promise<ItemAyuda> => {
    const res = await apiClient.put(`/catalogos/items/${id_item}`, payload);
    return res.data;
  },

  eliminarItem: async (id_item: number): Promise<any> => {
    const res = await apiClient.delete(`/catalogos/items/${id_item}`);
    return res.data;
  },

  // Gestión de Categorías de Ayuda
  getCategorias: async (todas: boolean = false): Promise<any[]> => {
    const res = await apiClient.get('/catalogos/categorias', {
      params: { todas },
    });
    return res.data;
  },

  crearCategoria: async (payload: {
    nombre_categoria: string;
    descripcion?: string;
    icono?: string;
    activo?: boolean;
  }): Promise<any> => {
    const res = await apiClient.post('/catalogos/categorias', payload);
    return res.data;
  },

  actualizarCategoria: async (id_categoria: number, payload: any): Promise<any> => {
    const res = await apiClient.put(`/catalogos/categorias/${id_categoria}`, payload);
    return res.data;
  },

  eliminarCategoria: async (id_categoria: number): Promise<any> => {
    const res = await apiClient.delete(`/catalogos/categorias/${id_categoria}`);
    return res.data;
  },

  // Gestión de Sub-Componentes de Kits
  agregarComponenteKit: async (id_item: number, payload: any): Promise<any> => {
    const res = await apiClient.post(`/catalogos/items/${id_item}/componentes`, payload);
    return res.data;
  },

  actualizarComponenteKit: async (id_componente: number, payload: any): Promise<any> => {
    const res = await apiClient.put(`/catalogos/componentes/${id_componente}`, payload);
    return res.data;
  },

  eliminarComponenteKit: async (id_componente: number): Promise<any> => {
    const res = await apiClient.delete(`/catalogos/componentes/${id_componente}`);
    return res.data;
  },

  // Entidades Donantes (Multiorigen)
  getEntidadesDonantes: async (todas: boolean = false): Promise<any[]> => {
    const res = await apiClient.get('/catalogos/entidades-donantes', {
      params: { todas },
    });
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map((ed: any) => {
      const normalizedId = Number(ed.id_entidad ?? ed.id_entidad_donante);
      return {
        ...ed,
        id_entidad: normalizedId,
        id_entidad_donante: normalizedId,
      };
    });
  },

  // Visitas Técnicas de Verificación
  getVisitasTecnicas: async (id_solicitud: number): Promise<any[]> => {
    const res = await apiClient.get(`/solicitudes/${id_solicitud}/visitas`);
    return res.data;
  },

  registrarVisitaTecnica: async (id_solicitud: number, payload: any): Promise<any> => {
    const res = await apiClient.post(`/solicitudes/${id_solicitud}/visitas`, payload);
    return res.data;
  },

  eliminarVisitaTecnica: async (id_solicitud: number, id_visita: number): Promise<any> => {
    const res = await apiClient.delete(`/solicitudes/${id_solicitud}/visitas/${id_visita}`);
    return res.data;
  },

  getListadoBancoMateriales: async (params?: {
    evento_id?: number;
    sector_id?: number;
    estado_aprobacion?: string;
    search?: string;
  }): Promise<any> => {
    const res = await apiClient.get('/solicitudes/banco-materiales/listado', { params });
    return res.data;
  },

  actualizarBancoMateriales: async (id_solicitud: number, payload: { banco_materiales_json: any[]; solicitado_por_materiales?: string }): Promise<any> => {
    const res = await apiClient.put(`/solicitudes/${id_solicitud}/banco-materiales`, payload);
    return res.data;
  },

  // Infraestructuras Rurales en Fincas
  getInfraestructurasRurales: async (id_solicitud: number): Promise<any[]> => {
    const res = await apiClient.get(`/solicitudes/${id_solicitud}/infraestructura-rural`);
    return res.data;
  },

  agregarInfraestructuraRural: async (id_solicitud: number, payload: any): Promise<any> => {
    const res = await apiClient.post(`/solicitudes/${id_solicitud}/infraestructura-rural`, payload);
    return res.data;
  },

  // Eventos Multi-Desastre (siempre priorizar Terremoto primero en todos los perfiles)
  getEventos: async (): Promise<any[]> => {
    const res = await apiClient.get('/eventos');
    const list: any[] = Array.isArray(res.data) ? [...res.data] : [];
    const esTerremoto = (ev: any) =>
      String(ev?.nombre_evento || '').toLowerCase().includes('terremoto') ||
      String(ev?.tipo_evento || '').toLowerCase().includes('terremoto') ||
      Number(ev?.id_evento) === 1;
    list.sort((a, b) => {
      const aT = esTerremoto(a) ? 0 : 1;
      const bT = esTerremoto(b) ? 0 : 1;
      return aT - bT;
    });
    return list;
  },

  crearEvento: async (payload: {
    nombre_evento: string;
    tipo_evento: string;
    codigo_evento?: string;
    descripcion?: string;
    ambito_territorial?: string;
    ubicacion_principal?: string;
    departamento?: string;
    municipio?: string;
    fecha_evento?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/eventos', payload);
    return res.data;
  },

  actualizarEvento: async (id_evento: number, payload: any): Promise<any> => {
    const res = await apiClient.put(`/eventos/${id_evento}`, payload);
    return res.data;
  },

  getUsuariosEvento: async (id_evento: number): Promise<{ id_evento: number; assigned_user_ids: number[] }> => {
    const res = await apiClient.get(`/eventos/${id_evento}/usuarios`);
    return res.data;
  },

  asignarUsuariosEvento: async (id_evento: number, user_ids: number[]): Promise<any> => {
    const res = await apiClient.post(`/eventos/${id_evento}/asignar-usuarios`, { user_ids });
    return res.data;
  },

  // Administración de Usuarios
  getUsuarios: async (params?: { busqueda?: string; id_rol?: number; activo?: boolean }): Promise<any[]> => {
    const res = await apiClient.get('/admin/usuarios', { params });
    return res.data;
  },

  crearUsuario: async (payload: {
    documento: string;
    nombres: string;
    apellidos: string;
    correo: string;
    telefono?: string;
    id_rol: number;
    contrasena?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/admin/usuarios', payload);
    return res.data;
  },

  actualizarUsuario: async (id_usuario: number, payload: any): Promise<any> => {
    const res = await apiClient.put(`/admin/usuarios/${id_usuario}`, payload);
    return res.data;
  },

  toggleActivoUsuario: async (id_usuario: number): Promise<any> => {
    const res = await apiClient.patch(`/admin/usuarios/${id_usuario}/toggle-activo`);
    return res.data;
  },

  cambiarPasswordUsuario: async (id_usuario: number, nueva_contrasena: string): Promise<any> => {
    const res = await apiClient.patch(`/admin/usuarios/${id_usuario}/password`, { nueva_contrasena });
    return res.data;
  },

  cargueMasivoUsuarios: async (payload: {
    usuarios: Array<{
      documento: string;
      nombres: string;
      apellidos: string;
      correo?: string;
      telefono?: string;
      id_rol?: number;
    }>;
    contrasena_por_defecto?: string;
    asignar_a_evento_id?: number | null;
  }): Promise<any> => {
    const res = await apiClient.post('/admin/usuarios/cargue-masivo', payload);
    return res.data;
  },

  // Solicitudes
  getTodasSolicitudes: async (estado?: string, evento_id?: number): Promise<any[]> => {
    const res = await apiClient.get('/solicitudes/todas', {
      params: { estado, evento_id },
    });
    return res.data;
  },

  getSolicitudDetail: async (id_solicitud: number): Promise<SolicitudDetailResponse> => {
    const res = await apiClient.get(`/solicitudes/${id_solicitud}`);
    return res.data;
  },

  eliminarSolicitud: async (id_solicitud: number): Promise<any> => {
    const res = await apiClient.delete(`/solicitudes/${id_solicitud}`);
    return res.data;
  },

  // Modo 1: Censo
  crearCenso: async (payload: any) => {
    const res = await apiClient.post('/solicitudes/censo', payload);
    return res.data;
  },

  actualizarSolicitud: async (id_solicitud: number, payload: any) => {
    const res = await apiClient.put(`/solicitudes/${id_solicitud}`, payload);
    return res.data;
  },

  // Modo 2 y 3: Entregas
  getTodasEntregas: async (evento_id?: number): Promise<any[]> => {
    const res = await apiClient.get('/entregas/todas', {
      params: { evento_id },
    });
    return res.data;
  },

  getSolicitudesPendientes: async (evento_id?: number): Promise<any[]> => {
    const res = await apiClient.get('/entregas/pendientes', {
      params: { evento_id },
    });
    return res.data;
  },

  getEntregasPorSolicitud: async (id_solicitud: number): Promise<any[]> => {
    const res = await apiClient.get(`/entregas/por-solicitud/${id_solicitud}`);
    return res.data;
  },

  registrarEntregaInmediata: async (payload: any) => {
    const res = await apiClient.post('/entregas/inmediata', payload);
    return res.data;
  },

  registrarEntregaExistente: async (payload: any) => {
    const res = await apiClient.post('/entregas/existente', payload);
    return res.data;
  },

  getEntregaDetalle: async (id_entrega: number): Promise<any> => {
    const res = await apiClient.get(`/entregas/${id_entrega}`);
    return res.data;
  },

  actualizarEntrega: async (id_entrega: number, payload: any) => {
    const res = await apiClient.put(`/entregas/${id_entrega}`, payload);
    return res.data;
  },

  // Mapa y Filtros Avanzados
  filtrarMapa: async (filtros: {
    id_sector?: number | null;
    id_tipo_sector?: number | null;
    niveles_dano_vivienda?: string[];
    niveles_dano_techo?: string[];
    id_estado?: number | null;
    busqueda?: string;
    fecha_inicio?: string | null;
    fecha_fin?: string | null;
  }): Promise<SolicitudMapItem[]> => {
    const res = await apiClient.post('/mapa/filtrar', filtros);
    return res.data;
  },

  // Seguimiento de Obra y Reconstrucción
  getSeguimientoObra: async (id_solicitud: number): Promise<any[]> => {
    const res = await apiClient.get(`/solicitudes/${id_solicitud}/obra`);
    return res.data;
  },

  guardarSeguimientoObra: async (id_solicitud: number, payload: any): Promise<any> => {
    const res = await apiClient.post(`/solicitudes/${id_solicitud}/obra`, payload);
    return res.data;
  },

  // Dashboard
  getEstadisticas: async (evento_id?: number): Promise<DashboardStats> => {
    const res = await apiClient.get('/dashboard/estadisticas', {
      params: { evento_id },
    });
    return res.data;
  },

  previewReporteExcel: async (payload: any): Promise<any> => {
    const res = await apiClient.post('/dashboard/preview-reporte-excel', payload);
    return res.data;
  },

  exportarReporteExcel: async (payload: any): Promise<Blob> => {
    const res = await apiClient.post('/dashboard/exportar-reporte-excel', payload, {
      responseType: 'blob',
    });
    return res.data;
  },

  // Módulo de Inventario y Donaciones
  getInventarioResumen: async (params?: { categoria?: string; solo_con_stock?: boolean }): Promise<any> => {
    const res = await apiClient.get('/inventario/resumen', { params });
    return res.data;
  },

  getInventarioCatalogo: async (categoria?: string): Promise<any[]> => {
    const res = await apiClient.get('/inventario/catalogo', { params: categoria ? { categoria } : undefined });
    return res.data;
  },

  crearInsumoInventario: async (payload: {
    nombre: string;
    categoria: string;
    unidad_medida: string;
    descripcion?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/inventario/catalogo', payload);
    return res.data;
  },

  eliminarInsumoInventario: async (id_insumo: number): Promise<any> => {
    const res = await apiClient.delete(`/inventario/catalogo/${id_insumo}`);
    return res.data;
  },

  getInventarioDonaciones: async (params?: { search?: string; categoria?: string }): Promise<any[]> => {
    const res = await apiClient.get('/inventario/donaciones', { params });
    return res.data;
  },

  registrarDonacionInventario: async (payload: {
    id_insumo: number;
    id_entidad?: number | null;
    nombre_entidad_donante: string;
    tipo_entidad?: string;
    especificacion?: string;
    cantidad_ingresada: number;
    numero_acta_donacion?: string;
    observaciones?: string;
    foto_url?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/inventario/donaciones', payload);
    return res.data;
  },

  actualizarDonacionInventario: async (
    id_lote: number,
    payload: {
      cantidad_ingresada?: number;
      id_entidad?: number | null;
      nombre_entidad_donante?: string;
      especificacion?: string;
      numero_acta_donacion?: string;
      observaciones?: string;
      motivo_edicion?: string;
      foto_url?: string;
    }
  ): Promise<any> => {
    const res = await apiClient.put(`/inventario/donaciones/${id_lote}`, payload);
    return res.data;
  },

  eliminarDonacionInventario: async (id_lote: number): Promise<any> => {
    const res = await apiClient.delete(`/inventario/donaciones/${id_lote}`);
    return res.data;
  },

  getInventarioMovimientos: async (params?: { tipo?: string; limit?: number }): Promise<any[]> => {
    const res = await apiClient.get('/inventario/movimientos', { params });
    return res.data;
  },

  getInventarioBeneficiarios: async (params: {
    id_lote?: number;
    id_insumo?: number;
  }): Promise<any> => {
    const res = await apiClient.get('/inventario/beneficiarios', { params });
    return res.data;
  },

  descontarInventarioEntrega: async (payload: {
    id_solicitud?: number;
    id_entrega?: number;
    nombre_receptor?: string;
    documento_receptor?: string;
    observaciones?: string;
    descuentos: Array<{ id_lote: number; cantidad: number }>;
  }): Promise<any> => {
    const res = await apiClient.post('/inventario/descontar-entrega', payload);
    return res.data;
  },

  // Módulo de Programas de Atención (UNGRD / Administradores)
  getProgramasAtencion: async (incluir_inactivos: boolean = false): Promise<any[]> => {
    const res = await apiClient.get('/programas', {
      params: { incluir_inactivos },
    });
    return res.data;
  },

  crearProgramaAtencion: async (payload: {
    nombre: string;
    descripcion?: string;
    tipos_solicitud: string[];
    activo?: boolean;
  }): Promise<any> => {
    const res = await apiClient.post('/programas', payload);
    return res.data;
  },

  actualizarProgramaAtencion: async (
    id_programa: number,
    payload: {
      nombre?: string;
      descripcion?: string;
      tipos_solicitud?: string[];
      activo?: boolean;
    }
  ): Promise<any> => {
    const res = await apiClient.put(`/programas/${id_programa}`, payload);
    return res.data;
  },

  toggleProgramaAtencion: async (id_programa: number): Promise<any> => {
    const res = await apiClient.patch(`/programas/${id_programa}/toggle`);
    return res.data;
  },

  getResumenProgramasTablero: async (evento_id?: number | null): Promise<any> => {
    const res = await apiClient.get('/programas/resumen-tablero', {
      params: evento_id ? { evento_id } : undefined,
    });
    return res.data;
  },

  getSolicitudesPorPrograma: async (id_programa: number, evento_id?: number | null): Promise<any> => {
    const res = await apiClient.get(`/programas/${id_programa}/solicitudes`, {
      params: evento_id ? { evento_id } : undefined,
    });
    return res.data;
  },

  asignarSolicitudesAPrograma: async (
    id_programa: number,
    payload: { solicitudes_ids: number[]; observacion?: string }
  ): Promise<any> => {
    const res = await apiClient.post(`/programas/${id_programa}/solicitudes`, payload);
    return res.data;
  },

  desasignarSolicitudDePrograma: async (id_programa: number, id_solicitud: number): Promise<any> => {
    const res = await apiClient.delete(`/programas/${id_programa}/solicitudes/${id_solicitud}`);
    return res.data;
  },
};
export default sacService;
