export const rentasKeys = {
  all: ['rentas'] as const,
  propiedades: (companyId?: string) => [...rentasKeys.all, 'propiedades', companyId ?? null] as const,
  reservas: (companyId?: string) => [...rentasKeys.all, 'reservas', companyId ?? null] as const,
  reservasStr: (companyId?: string, unidades: string[] = []) =>
    [...rentasKeys.all, 'reservas_str', companyId ?? null, unidades.join(',')] as const,
  contratos: (companyId?: string) => [...rentasKeys.all, 'contratos', companyId ?? null] as const,
  inventario: (companyId?: string) => [...rentasKeys.all, 'inventario', companyId ?? null] as const,
  revisionesInventario: (companyId?: string) => [...rentasKeys.all, 'inventario_revisiones', companyId ?? null] as const,
  avisoRevisionCorreo: (userId?: string) => [...rentasKeys.all, 'aviso_revision_correo', userId ?? null] as const,
  conceptos: (companyId?: string) => [...rentasKeys.all, 'conceptos', companyId ?? null] as const,
  liquidaciones: (companyId?: string) => [...rentasKeys.all, 'liquidaciones', companyId ?? null] as const,
  gastos: (companyId?: string) => [...rentasKeys.all, 'gastos', companyId ?? null] as const,
  notasCobro: (companyId?: string) => [...rentasKeys.all, 'notas_cobro', companyId ?? null] as const,
  cargosReserva: (companyId?: string) => [...rentasKeys.all, 'cargos_reserva', companyId ?? null] as const,
} as const
