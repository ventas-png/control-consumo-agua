export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accesos_residentes: {
        Row: {
          activo: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          fecha_emision: string
          fecha_vencimiento: string | null
          id: string
          identificador: string
          notas: string | null
          project_id: string
          tipo: string
          titular: string
          unidad_id: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          identificador: string
          notas?: string | null
          project_id: string
          tipo?: string
          titular: string
          unidad_id: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          identificador?: string
          notas?: string | null
          project_id?: string
          tipo?: string
          titular?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accesos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accesos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accesos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "accesos_residentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accesos_residentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      actas_reunion: {
        Row: {
          acuerdos: string | null
          aprobada: boolean
          asamblea_id: string | null
          asistentes: Json
          company_id: string
          creado_por: string | null
          created_at: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          lugar: string | null
          observaciones: string | null
          orden_del_dia: Json
          project_id: string
          quorum: number | null
          quorum_requerido: number | null
          redactada_por: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          acuerdos?: string | null
          aprobada?: boolean
          asamblea_id?: string | null
          asistentes?: Json
          company_id: string
          creado_por?: string | null
          created_at?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          observaciones?: string | null
          orden_del_dia?: Json
          project_id: string
          quorum?: number | null
          quorum_requerido?: number | null
          redactada_por?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          acuerdos?: string | null
          aprobada?: boolean
          asamblea_id?: string | null
          asistentes?: Json
          company_id?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          observaciones?: string | null
          orden_del_dia?: Json
          project_id?: string
          quorum?: number | null
          quorum_requerido?: number | null
          redactada_por?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "actas_reunion_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: true
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actas_reunion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actas_reunion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actas_reunion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "actas_reunion_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      activos_fijos: {
        Row: {
          categoria: string
          codigo: string
          company_id: string
          costo: number
          created_at: string
          cuenta_activo_id: string | null
          cuenta_dep_acum_id: string | null
          cuenta_gasto_dep_id: string | null
          estado: string
          fecha_alta: string
          id: string
          motivo_baja: string | null
          nombre: string
          notas: string | null
          numero_serie: string | null
          project_id: string | null
          proveedor_id: string | null
          recepcion_linea_id: string | null
          ubicacion: string | null
          updated_at: string
          valor_residual: number
          vida_util_meses: number
        }
        Insert: {
          categoria?: string
          codigo: string
          company_id: string
          costo?: number
          created_at?: string
          cuenta_activo_id?: string | null
          cuenta_dep_acum_id?: string | null
          cuenta_gasto_dep_id?: string | null
          estado?: string
          fecha_alta?: string
          id?: string
          motivo_baja?: string | null
          nombre: string
          notas?: string | null
          numero_serie?: string | null
          project_id?: string | null
          proveedor_id?: string | null
          recepcion_linea_id?: string | null
          ubicacion?: string | null
          updated_at?: string
          valor_residual?: number
          vida_util_meses?: number
        }
        Update: {
          categoria?: string
          codigo?: string
          company_id?: string
          costo?: number
          created_at?: string
          cuenta_activo_id?: string | null
          cuenta_dep_acum_id?: string | null
          cuenta_gasto_dep_id?: string | null
          estado?: string
          fecha_alta?: string
          id?: string
          motivo_baja?: string | null
          nombre?: string
          notas?: string | null
          numero_serie?: string | null
          project_id?: string | null
          proveedor_id?: string | null
          recepcion_linea_id?: string | null
          ubicacion?: string | null
          updated_at?: string
          valor_residual?: number
          vida_util_meses?: number
        }
        Relationships: [
          {
            foreignKeyName: "activos_fijos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "activos_fijos_cuenta_activo_id_fkey"
            columns: ["cuenta_activo_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_cuenta_dep_acum_id_fkey"
            columns: ["cuenta_dep_acum_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_cuenta_gasto_dep_id_fkey"
            columns: ["cuenta_gasto_dep_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activos_fijos_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_operativa: {
        Row: {
          asignado_a: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          notas: string | null
          project_id: string
          recurrente: boolean
          tipo: string
          titulo: string
        }
        Insert: {
          asignado_a?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          notas?: string | null
          project_id: string
          recurrente?: boolean
          tipo?: string
          titulo: string
        }
        Update: {
          asignado_a?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          notas?: string | null
          project_id?: string
          recurrente?: boolean
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_operativa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_operativa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_operativa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "agenda_operativa_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      agua_historial_lecturas: {
        Row: {
          company_id: string
          consumo: number | null
          contador_id: string
          created_at: string
          creado_por: string | null
          fecha: string
          id: string
          lectura: number | null
          notas: string | null
          project_id: string
          updated_at: string
        }
        Insert: {
          company_id?: string
          consumo?: number | null
          contador_id: string
          created_at?: string
          creado_por?: string | null
          fecha: string
          id?: string
          lectura?: number | null
          notas?: string | null
          project_id?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          consumo?: number | null
          contador_id?: string
          created_at?: string
          creado_por?: string | null
          fecha?: string
          id?: string
          lectura?: number | null
          notas?: string | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agua_historial_lecturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agua_historial_lecturas_contador_id_fkey"
            columns: ["contador_id"]
            isOneToOne: false
            referencedRelation: "contadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agua_historial_lecturas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      alertas_condominio: {
        Row: {
          company_id: string
          created_at: string
          descripcion: string | null
          estado: string
          fecha_alerta: string
          id: string
          project_id: string
          referencia_id: string | null
          referencia_tabla: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          company_id: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_alerta: string
          id?: string
          project_id: string
          referencia_id?: string | null
          referencia_tabla?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          company_id?: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_alerta?: string
          id?: string
          project_id?: string
          referencia_id?: string | null
          referencia_tabla?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "alertas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      amenidad_inventario: {
        Row: {
          amenidad_id: string
          cantidad_max_por_reserva: number | null
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          inventario_id: string
          notas: string | null
          project_id: string
        }
        Insert: {
          amenidad_id: string
          cantidad_max_por_reserva?: number | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          inventario_id: string
          notas?: string | null
          project_id: string
        }
        Update: {
          amenidad_id?: string
          cantidad_max_por_reserva?: number | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          inventario_id?: string
          notas?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "amenidad_inventario_amenidad_id_fkey"
            columns: ["amenidad_id"]
            isOneToOne: false
            referencedRelation: "amenidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amenidad_inventario_recurso_fk"
            columns: ["inventario_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "inventario_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "amenidad_inventario_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      amenidades: {
        Row: {
          activo: boolean
          capacidad_max: number | null
          company_id: string
          created_at: string
          descripcion: string | null
          duracion_max_horas: number | null
          foto_url: string | null
          horario_fin: string | null
          horario_inicio: string | null
          horas_minimas_antelacion: number | null
          id: string
          max_reservas_mes_unidad: number | null
          minutos_preparacion_posterior: number
          minutos_preparacion_previa: number
          monto_deposito: number | null
          nombre: string
          project_id: string
          reglamento: string | null
          requiere_aprobacion: boolean
          requiere_deposito: boolean
          requiere_tarifa: boolean
          tarifa_uso: number | null
          tarifa_uso_finde: number | null
        }
        Insert: {
          activo?: boolean
          capacidad_max?: number | null
          company_id: string
          created_at?: string
          descripcion?: string | null
          duracion_max_horas?: number | null
          foto_url?: string | null
          horario_fin?: string | null
          horario_inicio?: string | null
          horas_minimas_antelacion?: number | null
          id?: string
          max_reservas_mes_unidad?: number | null
          minutos_preparacion_posterior?: number
          minutos_preparacion_previa?: number
          monto_deposito?: number | null
          nombre: string
          project_id: string
          reglamento?: string | null
          requiere_aprobacion?: boolean
          requiere_deposito?: boolean
          requiere_tarifa?: boolean
          tarifa_uso?: number | null
          tarifa_uso_finde?: number | null
        }
        Update: {
          activo?: boolean
          capacidad_max?: number | null
          company_id?: string
          created_at?: string
          descripcion?: string | null
          duracion_max_horas?: number | null
          foto_url?: string | null
          horario_fin?: string | null
          horario_inicio?: string | null
          horas_minimas_antelacion?: number | null
          id?: string
          max_reservas_mes_unidad?: number | null
          minutos_preparacion_posterior?: number
          minutos_preparacion_previa?: number
          monto_deposito?: number | null
          nombre?: string
          project_id?: string
          reglamento?: string | null
          requiere_aprobacion?: boolean
          requiere_deposito?: boolean
          requiere_tarifa?: boolean
          tarifa_uso?: number | null
          tarifa_uso_finde?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "amenidades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      amenidades_bloqueos: {
        Row: {
          amenidad_id: string
          company_id: string
          created_at: string
          created_by: string | null
          fecha_fin: string
          fecha_inicio: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          motivo: string | null
          notas: string | null
          project_id: string
        }
        Insert: {
          amenidad_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          fecha_fin: string
          fecha_inicio: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          motivo?: string | null
          notas?: string | null
          project_id: string
        }
        Update: {
          amenidad_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          fecha_fin?: string
          fecha_inicio?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          motivo?: string | null
          notas?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "amenidades_bloqueos_amenidad_id_fkey"
            columns: ["amenidad_id"]
            isOneToOne: false
            referencedRelation: "amenidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amenidades_bloqueos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      anuncio_lecturas: {
        Row: {
          anuncio_id: string
          cliente_id: string
          company_id: string
          id: string
          read_at: string
        }
        Insert: {
          anuncio_id: string
          cliente_id: string
          company_id: string
          id?: string
          read_at?: string
        }
        Update: {
          anuncio_id?: string
          cliente_id?: string
          company_id?: string
          id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anuncio_lecturas_anuncio_id_fkey"
            columns: ["anuncio_id"]
            isOneToOne: false
            referencedRelation: "anuncios_comunidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncio_lecturas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncio_lecturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncio_lecturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncio_lecturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      anuncios_comunidad: {
        Row: {
          activo: boolean
          company_id: string
          contenido: string
          created_at: string
          fecha_evento: string | null
          foto_url: string | null
          id: string
          project_id: string
          publicado_por: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          contenido: string
          created_at?: string
          fecha_evento?: string | null
          foto_url?: string | null
          id?: string
          project_id: string
          publicado_por?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          contenido?: string
          created_at?: string
          fecha_evento?: string | null
          foto_url?: string | null
          id?: string
          project_id?: string
          publicado_por?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "anuncios_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncios_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncios_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "anuncios_comunidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anuncios_comunidad_publicado_por_app_users_fkey"
            columns: ["publicado_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      app_users: {
        Row: {
          activo: boolean
          cliente_id: string | null
          company_id: string | null
          created_at: string | null
          full_name: string | null
          id: string
          permission_type: string | null
          project_id: string | null
          role: string
        }
        Insert: {
          activo?: boolean
          cliente_id?: string | null
          company_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id: string
          permission_type?: string | null
          project_id?: string | null
          role: string
        }
        Update: {
          activo?: boolean
          cliente_id?: string | null
          company_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          permission_type?: string | null
          project_id?: string | null
          role?: string
        }
        Relationships: []
      }
      areas_condominio: {
        Row: {
          activo: boolean
          company_id: string
          created_at: string
          descripcion: string | null
          icono: string
          id: string
          nombre: string
          orden: number
          project_id: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre: string
          orden?: number
          project_id: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre?: string
          orden?: number
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "areas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "areas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "areas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "areas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      asambleas: {
        Row: {
          acta: string | null
          base_votacion: string | null
          company_id: string
          convocado_por: string | null
          created_at: string
          descripcion: string | null
          escrutinio: Json | null
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string
          id: string
          link_reunion: string | null
          lugar: string | null
          modalidad: string
          project_id: string
          quorum_alcanzado: number | null
          quorum_requerido: number
          tipo: string
          titulo: string
        }
        Insert: {
          acta?: string | null
          base_votacion?: string | null
          company_id: string
          convocado_por?: string | null
          created_at?: string
          descripcion?: string | null
          escrutinio?: Json | null
          estado?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio: string
          id?: string
          link_reunion?: string | null
          lugar?: string | null
          modalidad?: string
          project_id: string
          quorum_alcanzado?: number | null
          quorum_requerido?: number
          tipo?: string
          titulo: string
        }
        Update: {
          acta?: string | null
          base_votacion?: string | null
          company_id?: string
          convocado_por?: string | null
          created_at?: string
          descripcion?: string | null
          escrutinio?: Json | null
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string
          id?: string
          link_reunion?: string | null
          lugar?: string | null
          modalidad?: string
          project_id?: string
          quorum_alcanzado?: number | null
          quorum_requerido?: number
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "asambleas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asambleas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asambleas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "asambleas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      asignaciones_turno: {
        Row: {
          activa: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          cubre_dias_no_laborables: boolean
          dia_mes: number | null
          dias_mes: Json
          dias_semana: Json
          fecha_fin: string | null
          fecha_inicio: string
          fechas_especificas: Json
          frecuencia: string
          id: string
          intervalo_dias: number | null
          mes_ancla: number | null
          nombre: string | null
          notas: string | null
          personal_id: string
          plantilla_horario_id: string
          project_id: string
        }
        Insert: {
          activa?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          cubre_dias_no_laborables?: boolean
          dia_mes?: number | null
          dias_mes?: Json
          dias_semana?: Json
          fecha_fin?: string | null
          fecha_inicio: string
          fechas_especificas?: Json
          frecuencia?: string
          id?: string
          intervalo_dias?: number | null
          mes_ancla?: number | null
          nombre?: string | null
          notas?: string | null
          personal_id: string
          plantilla_horario_id: string
          project_id: string
        }
        Update: {
          activa?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          cubre_dias_no_laborables?: boolean
          dia_mes?: number | null
          dias_mes?: Json
          dias_semana?: Json
          fecha_fin?: string | null
          fecha_inicio?: string
          fechas_especificas?: Json
          frecuencia?: string
          id?: string
          intervalo_dias?: number | null
          mes_ancla?: number | null
          nombre?: string | null
          notas?: string | null
          personal_id?: string
          plantilla_horario_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asignaciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignaciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignaciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "asignaciones_turno_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignaciones_turno_plantilla_horario_id_fkey"
            columns: ["plantilla_horario_id"]
            isOneToOne: false
            referencedRelation: "plantillas_horario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignaciones_turno_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      asistencia_asamblea: {
        Row: {
          apoderado_nombre: string | null
          asamblea_id: string
          created_at: string
          id: string
          modalidad: string
          poder_documento: string | null
          registrado_por: string | null
          unidad_id: string
        }
        Insert: {
          apoderado_nombre?: string | null
          asamblea_id: string
          created_at?: string
          id?: string
          modalidad: string
          poder_documento?: string | null
          registrado_por?: string | null
          unidad_id: string
        }
        Update: {
          apoderado_nombre?: string | null
          asamblea_id?: string
          created_at?: string
          id?: string
          modalidad?: string
          poder_documento?: string | null
          registrado_por?: string | null
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asistencia_asamblea_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencia_asamblea_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          company_id: string | null
          id: number
          occurred_at: string
          project_id: string | null
          record_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          company_id?: string | null
          id?: number
          occurred_at?: string
          project_id?: string | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          company_id?: string | null
          id?: number
          occurred_at?: string
          project_id?: string | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      ausencias_personal: {
        Row: {
          aprobada_en: string | null
          aprobada_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          dias_habiles: number | null
          documento_url: string | null
          estado: string
          fecha_fin: string
          fecha_inicio: string
          goce_salario: boolean
          id: string
          motivo: string | null
          personal_id: string
          project_id: string
          tipo: string
        }
        Insert: {
          aprobada_en?: string | null
          aprobada_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          dias_habiles?: number | null
          documento_url?: string | null
          estado?: string
          fecha_fin: string
          fecha_inicio: string
          goce_salario?: boolean
          id?: string
          motivo?: string | null
          personal_id: string
          project_id: string
          tipo?: string
        }
        Update: {
          aprobada_en?: string | null
          aprobada_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          dias_habiles?: number | null
          documento_url?: string | null
          estado?: string
          fecha_fin?: string
          fecha_inicio?: string
          goce_salario?: boolean
          id?: string
          motivo?: string | null
          personal_id?: string
          project_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ausencias_personal_aprobada_por_fkey"
            columns: ["aprobada_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ausencias_personal_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ausencias_personal_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      automatizaciones_cond: {
        Row: {
          accion_config: Json
          accion_tipo: string
          activa: boolean
          company_id: string
          created_at: string
          id: string
          nombre: string
          notas: string | null
          project_id: string
          trigger_tipo: string
          trigger_valor: number
          ultima_ejecucion: string | null
        }
        Insert: {
          accion_config?: Json
          accion_tipo?: string
          activa?: boolean
          company_id: string
          created_at?: string
          id?: string
          nombre: string
          notas?: string | null
          project_id: string
          trigger_tipo?: string
          trigger_valor?: number
          ultima_ejecucion?: string | null
        }
        Update: {
          accion_config?: Json
          accion_tipo?: string
          activa?: boolean
          company_id?: string
          created_at?: string
          id?: string
          nombre?: string
          notas?: string | null
          project_id?: string
          trigger_tipo?: string
          trigger_valor?: number
          ultima_ejecucion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automatizaciones_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automatizaciones_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automatizaciones_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "automatizaciones_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_cobro: {
        Row: {
          company_id: string
          created_at: string
          detalle: Json
          enviado_por: string | null
          estado: string
          fecha_emision: string
          fecha_limite: string | null
          id: string
          monto_total: number
          notas: string | null
          project_id: string
          tipo: string
          unidad_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          detalle?: Json
          enviado_por?: string | null
          estado?: string
          fecha_emision?: string
          fecha_limite?: string | null
          id?: string
          monto_total: number
          notas?: string | null
          project_id: string
          tipo?: string
          unidad_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          detalle?: Json
          enviado_por?: string | null
          estado?: string
          fecha_emision?: string
          fecha_limite?: string | null
          id?: string
          monto_total?: number
          notas?: string | null
          project_id?: string
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "avisos_cobro_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_cobro_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      banco_movimientos: {
        Row: {
          company_id: string
          conciliado_at: string | null
          conciliado_por: string | null
          created_at: string
          cuenta_bancaria_id: string
          descripcion: string | null
          estado: string
          fecha: string
          id: string
          lote_id: string | null
          match_id: string | null
          match_tipo: string | null
          monto: number
          project_id: string | null
          referencia: string | null
        }
        Insert: {
          company_id: string
          conciliado_at?: string | null
          conciliado_por?: string | null
          created_at?: string
          cuenta_bancaria_id: string
          descripcion?: string | null
          estado?: string
          fecha: string
          id?: string
          lote_id?: string | null
          match_id?: string | null
          match_tipo?: string | null
          monto: number
          project_id?: string | null
          referencia?: string | null
        }
        Update: {
          company_id?: string
          conciliado_at?: string | null
          conciliado_por?: string | null
          created_at?: string
          cuenta_bancaria_id?: string
          descripcion?: string | null
          estado?: string
          fecha?: string
          id?: string
          lote_id?: string | null
          match_id?: string | null
          match_tipo?: string | null
          monto?: number
          project_id?: string | null
          referencia?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banco_movimientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_movimientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_movimientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "banco_movimientos_cuenta_bancaria_id_fkey"
            columns: ["cuenta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "cuentas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_movimientos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_banco_mov_cuenta_empresa"
            columns: ["cuenta_bancaria_id", "company_id"]
            isOneToOne: false
            referencedRelation: "cuentas_bancarias"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          base_activation_cents: number
          code: string
          created_at: string
          currency: string
          description: string | null
          extra_project_cents: number
          feature_codes: Json
          features: Json
          id: string
          includes_agua: boolean
          includes_condominios: boolean
          includes_rentas: boolean
          is_active: boolean
          max_projects: number | null
          max_units: number | null
          name: string
          price_monthly_cents: number
          price_yearly_cents: number | null
          sort_order: number
          stripe_price_id_activation: string | null
          stripe_price_id_extra_project: string | null
          stripe_price_id_monthly: string | null
          stripe_price_id_unit_extra: string | null
          stripe_price_id_unit_primary: string | null
          stripe_price_id_yearly: string | null
          unit_extra_cents: number
          unit_primary_cents: number
          updated_at: string
        }
        Insert: {
          base_activation_cents?: number
          code: string
          created_at?: string
          currency?: string
          description?: string | null
          extra_project_cents?: number
          feature_codes?: Json
          features?: Json
          id?: string
          includes_agua?: boolean
          includes_condominios?: boolean
          includes_rentas?: boolean
          is_active?: boolean
          max_projects?: number | null
          max_units?: number | null
          name: string
          price_monthly_cents?: number
          price_yearly_cents?: number | null
          sort_order?: number
          stripe_price_id_activation?: string | null
          stripe_price_id_extra_project?: string | null
          stripe_price_id_monthly?: string | null
          stripe_price_id_unit_extra?: string | null
          stripe_price_id_unit_primary?: string | null
          stripe_price_id_yearly?: string | null
          unit_extra_cents?: number
          unit_primary_cents?: number
          updated_at?: string
        }
        Update: {
          base_activation_cents?: number
          code?: string
          created_at?: string
          currency?: string
          description?: string | null
          extra_project_cents?: number
          feature_codes?: Json
          features?: Json
          id?: string
          includes_agua?: boolean
          includes_condominios?: boolean
          includes_rentas?: boolean
          is_active?: boolean
          max_projects?: number | null
          max_units?: number | null
          name?: string
          price_monthly_cents?: number
          price_yearly_cents?: number | null
          sort_order?: number
          stripe_price_id_activation?: string | null
          stripe_price_id_extra_project?: string | null
          stripe_price_id_monthly?: string | null
          stripe_price_id_unit_extra?: string | null
          stripe_price_id_unit_primary?: string | null
          stripe_price_id_yearly?: string | null
          unit_extra_cents?: number
          unit_primary_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      billing_sync_log: {
        Row: {
          changes: Json | null
          company_id: string | null
          id: number
          last_error: string | null
          outcome: string
          ran_at: string
          stripe_subscription_id: string | null
          subscription_id: string | null
        }
        Insert: {
          changes?: Json | null
          company_id?: string | null
          id?: number
          last_error?: string | null
          outcome: string
          ran_at?: string
          stripe_subscription_id?: string | null
          subscription_id?: string | null
        }
        Update: {
          changes?: Json | null
          company_id?: string | null
          id?: number
          last_error?: string | null
          outcome?: string
          ran_at?: string
          stripe_subscription_id?: string | null
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_sync_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_sync_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_sync_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "billing_sync_log_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      bitacora_acciones: {
        Row: {
          accion: string
          company_id: string
          created_at: string
          detalles: Json | null
          entidad_desc: string | null
          entidad_id: string | null
          id: string
          ip_address: string | null
          modulo: string
          project_id: string | null
          usuario_id: string | null
          usuario_nombre: string
        }
        Insert: {
          accion: string
          company_id: string
          created_at?: string
          detalles?: Json | null
          entidad_desc?: string | null
          entidad_id?: string | null
          id?: string
          ip_address?: string | null
          modulo: string
          project_id?: string | null
          usuario_id?: string | null
          usuario_nombre: string
        }
        Update: {
          accion?: string
          company_id?: string
          created_at?: string
          detalles?: Json | null
          entidad_desc?: string | null
          entidad_id?: string | null
          id?: string
          ip_address?: string | null
          modulo?: string
          project_id?: string | null
          usuario_id?: string | null
          usuario_nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_acciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_acciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_acciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "bitacora_acciones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_acciones_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      bitacora_guardia: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          guardia_nombre: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          novedades: Json
          observaciones: string | null
          project_id: string
          turno: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          guardia_nombre: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          novedades?: Json
          observaciones?: string | null
          project_id: string
          turno?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          guardia_nombre?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          novedades?: Json
          observaciones?: string | null
          project_id?: string
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_guardia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_guardia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_guardia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "bitacora_guardia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bitacora_manto: {
        Row: {
          area: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          fecha: string
          firmado: boolean
          firmado_por: string | null
          id: string
          observaciones: string | null
          project_id: string
          responsable: string
          tareas: Json
          turno: string
        }
        Insert: {
          area?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado?: boolean
          firmado_por?: string | null
          id?: string
          observaciones?: string | null
          project_id: string
          responsable: string
          tareas?: Json
          turno?: string
        }
        Update: {
          area?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado?: boolean
          firmado_por?: string | null
          id?: string
          observaciones?: string | null
          project_id?: string
          responsable?: string
          tareas?: Json
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_manto_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_manto_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_manto_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "bitacora_manto_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bloques_turno: {
        Row: {
          asignacion_id: string | null
          cerrado_en: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          cruza_medianoche: boolean
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          horas_planificadas: number | null
          id: string
          iniciado_en: string | null
          notas: string | null
          origen: string
          personal_id: string
          plantilla_horario_id: string | null
          politica: Json | null
          project_id: string
          puntaje_completitud: number | null
          turno: string
        }
        Insert: {
          asignacion_id?: string | null
          cerrado_en?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          cruza_medianoche?: boolean
          estado?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          horas_planificadas?: number | null
          id?: string
          iniciado_en?: string | null
          notas?: string | null
          origen?: string
          personal_id: string
          plantilla_horario_id?: string | null
          politica?: Json | null
          project_id: string
          puntaje_completitud?: number | null
          turno: string
        }
        Update: {
          asignacion_id?: string | null
          cerrado_en?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          cruza_medianoche?: boolean
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          horas_planificadas?: number | null
          id?: string
          iniciado_en?: string | null
          notas?: string | null
          origen?: string
          personal_id?: string
          plantilla_horario_id?: string | null
          politica?: Json | null
          project_id?: string
          puntaje_completitud?: number | null
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "bloques_turno_asignacion_fk"
            columns: ["asignacion_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "asignaciones_turno"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "bloques_turno_horario_fk"
            columns: ["plantilla_horario_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_horario"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "bloques_turno_personal_fk"
            columns: ["personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "bloques_turno_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      bodegas_condominio: {
        Row: {
          area_m2: number | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_asignacion: string | null
          id: string
          monto_renta: number | null
          notas: string | null
          numero: string
          piso: string | null
          project_id: string
          unidad_id: string | null
        }
        Insert: {
          area_m2?: number | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_asignacion?: string | null
          id?: string
          monto_renta?: number | null
          notas?: string | null
          numero: string
          piso?: string | null
          project_id: string
          unidad_id?: string | null
        }
        Update: {
          area_m2?: number | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_asignacion?: string | null
          id?: string
          monto_renta?: number | null
          notas?: string | null
          numero?: string
          piso?: string | null
          project_id?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bodegas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bodegas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bodegas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "bodegas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bodegas_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_recipients: {
        Row: {
          broadcast_id: string
          cliente_id: string
          company_id: string | null
          created_at: string | null
          email_error: string | null
          email_sent: boolean | null
          id: string
          read_at: string | null
        }
        Insert: {
          broadcast_id: string
          cliente_id: string
          company_id?: string | null
          created_at?: string | null
          email_error?: string | null
          email_sent?: boolean | null
          id?: string
          read_at?: string | null
        }
        Update: {
          broadcast_id?: string
          cliente_id?: string
          company_id?: string | null
          created_at?: string | null
          email_error?: string | null
          email_sent?: boolean | null
          id?: string
          read_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_recipients_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "broadcasts"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcasts: {
        Row: {
          body: string
          company_id: string
          created_at: string | null
          id: string
          recipient_count: number
          send_email: boolean
          sent_by_id: string
          sent_by_name: string
          target_ids: string[]
          target_type: string
          title: string
        }
        Insert: {
          body: string
          company_id: string
          created_at?: string | null
          id?: string
          recipient_count?: number
          send_email?: boolean
          sent_by_id: string
          sent_by_name: string
          target_ids?: string[]
          target_type: string
          title: string
        }
        Update: {
          body?: string
          company_id?: string
          created_at?: string | null
          id?: string
          recipient_count?: number
          send_email?: boolean
          sent_by_id?: string
          sent_by_name?: string
          target_ids?: string[]
          target_type?: string
          title?: string
        }
        Relationships: []
      }
      caja_chica: {
        Row: {
          cerrado_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_apertura: string
          fecha_cierre: string | null
          id: string
          monto_inicial: number
          notas: string | null
          project_id: string
          responsable: string
        }
        Insert: {
          cerrado_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_apertura?: string
          fecha_cierre?: string | null
          id?: string
          monto_inicial?: number
          notas?: string | null
          project_id: string
          responsable: string
        }
        Update: {
          cerrado_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_apertura?: string
          fecha_cierre?: string | null
          id?: string
          monto_inicial?: number
          notas?: string | null
          project_id?: string
          responsable?: string
        }
        Relationships: [
          {
            foreignKeyName: "caja_chica_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caja_chica_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caja_chica_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "caja_chica_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      calidad_tipologias: {
        Row: {
          activo: boolean
          company_id: string | null
          created_at: string
          id: string
          label: string
          parametros: Json
          tipo_agua: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          label: string
          parametros: Json
          tipo_agua: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          company_id?: string | null
          created_at?: string
          id?: string
          label?: string
          parametros?: Json
          tipo_agua?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calidad_tipologias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calidad_tipologias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calidad_tipologias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      campanas_cobro: {
        Row: {
          canal: string
          company_id: string
          created_at: string
          criterio_dias_mora: number | null
          criterio_monto_min: number | null
          enviada_por: string | null
          enviadas: number
          estado: string
          fallidas: number
          fecha_envio: string | null
          id: string
          mensaje: string
          nombre: string
          project_id: string
          total_destinatarios: number
        }
        Insert: {
          canal?: string
          company_id: string
          created_at?: string
          criterio_dias_mora?: number | null
          criterio_monto_min?: number | null
          enviada_por?: string | null
          enviadas?: number
          estado?: string
          fallidas?: number
          fecha_envio?: string | null
          id?: string
          mensaje: string
          nombre: string
          project_id: string
          total_destinatarios?: number
        }
        Update: {
          canal?: string
          company_id?: string
          created_at?: string
          criterio_dias_mora?: number | null
          criterio_monto_min?: number | null
          enviada_por?: string | null
          enviadas?: number
          estado?: string
          fallidas?: number
          fecha_envio?: string | null
          id?: string
          mensaje?: string
          nombre?: string
          project_id?: string
          total_destinatarios?: number
        }
        Relationships: [
          {
            foreignKeyName: "campanas_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campanas_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "campanas_cobro_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      capacitacion_personal_cond: {
        Row: {
          cargo: string | null
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          curso: string
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          fecha_vencimiento_cert: string | null
          id: string
          nombre_empleado: string
          notas: string | null
          personal_id: string | null
          project_id: string
          proveedor: string | null
        }
        Insert: {
          cargo?: string | null
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          curso: string
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          fecha_vencimiento_cert?: string | null
          id?: string
          nombre_empleado: string
          notas?: string | null
          personal_id?: string | null
          project_id: string
          proveedor?: string | null
        }
        Update: {
          cargo?: string | null
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          curso?: string
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          fecha_vencimiento_cert?: string | null
          id?: string
          nombre_empleado?: string
          notas?: string | null
          personal_id?: string | null
          project_id?: string
          proveedor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "capacitacion_personal_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capacitacion_personal_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capacitacion_personal_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "capacitacion_personal_cond_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capacitacion_personal_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos_adicionales_unidad: {
        Row: {
          categoria: string
          company_id: string
          concepto: string
          created_at: string
          estado: string
          fecha_cargo: string
          fecha_vencimiento: string | null
          id: string
          monto: number
          observaciones: string | null
          project_id: string
          referencia: string | null
          responsable_cliente_id: string | null
          responsable_origen: string | null
          unidad_id: string
        }
        Insert: {
          categoria?: string
          company_id: string
          concepto: string
          created_at?: string
          estado?: string
          fecha_cargo?: string
          fecha_vencimiento?: string | null
          id?: string
          monto: number
          observaciones?: string | null
          project_id: string
          referencia?: string | null
          responsable_cliente_id?: string | null
          responsable_origen?: string | null
          unidad_id: string
        }
        Update: {
          categoria?: string
          company_id?: string
          concepto?: string
          created_at?: string
          estado?: string
          fecha_cargo?: string
          fecha_vencimiento?: string | null
          id?: string
          monto?: number
          observaciones?: string | null
          project_id?: string
          referencia?: string | null
          responsable_cliente_id?: string | null
          responsable_origen?: string | null
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargos_adicionales_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_adicionales_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_adicionales_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cargos_adicionales_unidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_adicionales_unidad_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_areas: {
        Row: {
          area: string
          area_id: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          id: string
          inspector: string | null
          items: Json
          notas: string | null
          project_id: string
        }
        Insert: {
          area: string
          area_id?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          id?: string
          inspector?: string | null
          items?: Json
          notas?: string | null
          project_id: string
        }
        Update: {
          area?: string
          area_id?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          id?: string
          inspector?: string | null
          items?: Json
          notas?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_areas_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "checklist_areas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cierre_ciclo_config: {
        Row: {
          activo: boolean
          company_id: string
          created_at: string
          dia_cierre: number
          id: string
          modulo: string
          notificar: boolean
          project_id: string
          ultimo_periodo_cerrado: string | null
          ultimo_resultado: Json | null
          ultimo_run_at: string | null
          updated_at: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          created_at?: string
          dia_cierre?: number
          id?: string
          modulo: string
          notificar?: boolean
          project_id: string
          ultimo_periodo_cerrado?: string | null
          ultimo_resultado?: Json | null
          ultimo_run_at?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          created_at?: string
          dia_cierre?: number
          id?: string
          modulo?: string
          notificar?: boolean
          project_id?: string
          ultimo_periodo_cerrado?: string | null
          ultimo_resultado?: Json | null
          ultimo_run_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cierre_ciclo_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierre_ciclo_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierre_ciclo_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cierre_ciclo_config_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cierres_anuales: {
        Row: {
          anio: number
          company_id: string
          created_at: string
          estado: string
          fecha_cierre: string | null
          firmado_por: string | null
          id: string
          monto_mora_total: number
          notas: string | null
          project_id: string
          saldo: number
          tasa_recaudacion: number | null
          total_cuotas_cobradas: number
          total_cuotas_generadas: number
          total_egresos: number
          total_ingresos: number
          unidades_morosas: number
        }
        Insert: {
          anio: number
          company_id: string
          created_at?: string
          estado?: string
          fecha_cierre?: string | null
          firmado_por?: string | null
          id?: string
          monto_mora_total?: number
          notas?: string | null
          project_id: string
          saldo?: number
          tasa_recaudacion?: number | null
          total_cuotas_cobradas?: number
          total_cuotas_generadas?: number
          total_egresos?: number
          total_ingresos?: number
          unidades_morosas?: number
        }
        Update: {
          anio?: number
          company_id?: string
          created_at?: string
          estado?: string
          fecha_cierre?: string | null
          firmado_por?: string | null
          id?: string
          monto_mora_total?: number
          notas?: string | null
          project_id?: string
          saldo?: number
          tasa_recaudacion?: number | null
          total_cuotas_cobradas?: number
          total_cuotas_generadas?: number
          total_egresos?: number
          total_ingresos?: number
          unidades_morosas?: number
        }
        Relationships: [
          {
            foreignKeyName: "cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cierres_anuales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cierres_mensuales: {
        Row: {
          cerrado_por: string | null
          company_id: string
          created_at: string
          estado: string
          id: string
          notas: string | null
          periodo: string
          project_id: string
          saldo_periodo: number
          total_cuotas_cobradas: number
          total_cuotas_emitidas: number
          total_gastos: number
          unidades_morosas: number
        }
        Insert: {
          cerrado_por?: string | null
          company_id: string
          created_at?: string
          estado?: string
          id?: string
          notas?: string | null
          periodo: string
          project_id: string
          saldo_periodo?: number
          total_cuotas_cobradas?: number
          total_cuotas_emitidas?: number
          total_gastos?: number
          unidades_morosas?: number
        }
        Update: {
          cerrado_por?: string | null
          company_id?: string
          created_at?: string
          estado?: string
          id?: string
          notas?: string | null
          periodo?: string
          project_id?: string
          saldo_periodo?: number
          total_cuotas_cobradas?: number
          total_cuotas_emitidas?: number
          total_gastos?: number
          unidades_morosas?: number
        }
        Relationships: [
          {
            foreignKeyName: "cierres_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cierres_mensuales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          codigo: string
          created_at: string | null
          cui_dui: string | null
          direccion: string | null
          email: string | null
          fecha_nacimiento: string | null
          id: string
          lectura_inicial: number | null
          medidor: string | null
          nacionalidad: string | null
          nit: string | null
          nombre: string
          nombre_fiscal: string | null
          numero_facturacion: string | null
          project_id: string | null
          puede_crear_cuenta: boolean
          rfc: string | null
          telefono: string | null
          telefono_alterno: string | null
          updated_at: string | null
          updated_by: string | null
          updated_by_name: string | null
          uso_cfdi: string | null
          whatsapp: string | null
        }
        Insert: {
          codigo: string
          created_at?: string | null
          cui_dui?: string | null
          direccion?: string | null
          email?: string | null
          fecha_nacimiento?: string | null
          id?: string
          lectura_inicial?: number | null
          medidor?: string | null
          nacionalidad?: string | null
          nit?: string | null
          nombre: string
          nombre_fiscal?: string | null
          numero_facturacion?: string | null
          project_id?: string | null
          puede_crear_cuenta?: boolean
          rfc?: string | null
          telefono?: string | null
          telefono_alterno?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          uso_cfdi?: string | null
          whatsapp?: string | null
        }
        Update: {
          codigo?: string
          created_at?: string | null
          cui_dui?: string | null
          direccion?: string | null
          email?: string | null
          fecha_nacimiento?: string | null
          id?: string
          lectura_inicial?: number | null
          medidor?: string | null
          nacionalidad?: string | null
          nit?: string | null
          nombre?: string
          nombre_fiscal?: string | null
          numero_facturacion?: string | null
          project_id?: string | null
          puede_crear_cuenta?: boolean
          rfc?: string | null
          telefono?: string | null
          telefono_alterno?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          uso_cfdi?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cobranza_judicial: {
        Row: {
          abogado: string | null
          company_id: string
          created_at: string
          estado: string
          etapa: string
          expediente: string | null
          fecha_actualizacion: string | null
          fecha_inicio: string
          id: string
          monto_adeudado: number
          notas: string | null
          project_id: string
          unidad_id: string
        }
        Insert: {
          abogado?: string | null
          company_id: string
          created_at?: string
          estado?: string
          etapa?: string
          expediente?: string | null
          fecha_actualizacion?: string | null
          fecha_inicio?: string
          id?: string
          monto_adeudado?: number
          notas?: string | null
          project_id: string
          unidad_id: string
        }
        Update: {
          abogado?: string | null
          company_id?: string
          created_at?: string
          estado?: string
          etapa?: string
          expediente?: string | null
          fecha_actualizacion?: string | null
          fecha_inicio?: string
          id?: string
          monto_adeudado?: number
          notas?: string | null
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cobranza_judicial_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranza_judicial_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranza_judicial_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cobranza_judicial_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cobranza_judicial_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios_mensaje_portal: {
        Row: {
          archivo_urls: Json
          autor_nombre: string
          company_id: string
          contenido: string
          creado_por: string | null
          created_at: string
          es_interno: boolean
          foto_urls: Json
          id: string
          mensaje_id: string
        }
        Insert: {
          archivo_urls?: Json
          autor_nombre: string
          company_id: string
          contenido?: string
          creado_por?: string | null
          created_at?: string
          es_interno?: boolean
          foto_urls?: Json
          id?: string
          mensaje_id: string
        }
        Update: {
          archivo_urls?: Json
          autor_nombre?: string
          company_id?: string
          contenido?: string
          creado_por?: string | null
          created_at?: string
          es_interno?: boolean
          foto_urls?: Json
          id?: string
          mensaje_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_mensaje_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_mensaje_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_mensaje_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "comentarios_mensaje_portal_mensaje_id_fkey"
            columns: ["mensaje_id"]
            isOneToOne: false
            referencedRelation: "mensajes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios_ticket: {
        Row: {
          archivo_urls: Json
          autor_id: string | null
          autor_nombre: string
          company_id: string
          contenido: string
          creado_por: string | null
          created_at: string
          es_interno: boolean
          estado_nuevo: string | null
          foto_urls: Json
          id: string
          ticket_id: string
        }
        Insert: {
          archivo_urls?: Json
          autor_id?: string | null
          autor_nombre: string
          company_id: string
          contenido: string
          creado_por?: string | null
          created_at?: string
          es_interno?: boolean
          estado_nuevo?: string | null
          foto_urls?: Json
          id?: string
          ticket_id: string
        }
        Update: {
          archivo_urls?: Json
          autor_id?: string | null
          autor_nombre?: string
          company_id?: string
          contenido?: string
          creado_por?: string | null
          created_at?: string
          es_interno?: boolean
          estado_nuevo?: string | null
          foto_urls?: Json
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_ticket_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_ticket_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_ticket_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_ticket_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "comentarios_ticket_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets_mantenimiento"
            referencedColumns: ["id"]
          },
        ]
      }
      comision_config: {
        Row: {
          activo: boolean
          canal: string
          company_id: string
          created_at: string
          fijo: number
          id: string
          notas: string | null
          pct: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          canal?: string
          company_id: string
          created_at?: string
          fijo?: number
          id?: string
          notas?: string | null
          pct?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          canal?: string
          company_id?: string
          created_at?: string
          fijo?: number
          id?: string
          notas?: string | null
          pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "comision_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comision_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comision_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      companies: {
        Row: {
          activa: boolean
          address_city: string | null
          address_line1: string | null
          address_postal_code: string | null
          address_state: string | null
          ambiente_pago: string
          center_lat: number | null
          center_lng: number | null
          country: string | null
          created_at: string | null
          default_currency: string
          email: string | null
          id: string
          iva_tasa_default: number
          logo_url: string | null
          max_projects: number
          max_units: number
          mfa_required: boolean
          nit: string | null
          nombre: string
          nombre_fiscal: string | null
          pago_sandbox_demo: boolean
          paypal_activo: boolean | null
          paypal_client_id: string | null
          paypal_configured: boolean | null
          paypal_currency_code: string | null
          proveedor_pago: string
          proveedor_timbrado: string
          regimen_fiscal: string
          rfc: string | null
          servicio_agua: boolean
          servicio_condominios: boolean
          servicio_rentas: boolean
          signup_source: string
          stripe_activo: boolean | null
          stripe_configured: boolean | null
          stripe_public_key: string | null
          suspended_at: string | null
          suspended_reason: string | null
          tax_id: string | null
          tax_id_type: string | null
          telefono: string | null
          timezone: string
          zoom_default: number | null
        }
        Insert: {
          activa?: boolean
          address_city?: string | null
          address_line1?: string | null
          address_postal_code?: string | null
          address_state?: string | null
          ambiente_pago?: string
          center_lat?: number | null
          center_lng?: number | null
          country?: string | null
          created_at?: string | null
          default_currency?: string
          email?: string | null
          id?: string
          iva_tasa_default?: number
          logo_url?: string | null
          max_projects?: number
          max_units?: number
          mfa_required?: boolean
          nit?: string | null
          nombre: string
          nombre_fiscal?: string | null
          pago_sandbox_demo?: boolean
          paypal_activo?: boolean | null
          paypal_client_id?: string | null
          paypal_configured?: boolean | null
          paypal_currency_code?: string | null
          proveedor_pago?: string
          proveedor_timbrado?: string
          regimen_fiscal?: string
          rfc?: string | null
          servicio_agua?: boolean
          servicio_condominios?: boolean
          servicio_rentas?: boolean
          signup_source?: string
          stripe_activo?: boolean | null
          stripe_configured?: boolean | null
          stripe_public_key?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tax_id?: string | null
          tax_id_type?: string | null
          telefono?: string | null
          timezone?: string
          zoom_default?: number | null
        }
        Update: {
          activa?: boolean
          address_city?: string | null
          address_line1?: string | null
          address_postal_code?: string | null
          address_state?: string | null
          ambiente_pago?: string
          center_lat?: number | null
          center_lng?: number | null
          country?: string | null
          created_at?: string | null
          default_currency?: string
          email?: string | null
          id?: string
          iva_tasa_default?: number
          logo_url?: string | null
          max_projects?: number
          max_units?: number
          mfa_required?: boolean
          nit?: string | null
          nombre?: string
          nombre_fiscal?: string | null
          pago_sandbox_demo?: boolean
          paypal_activo?: boolean | null
          paypal_client_id?: string | null
          paypal_configured?: boolean | null
          paypal_currency_code?: string | null
          proveedor_pago?: string
          proveedor_timbrado?: string
          regimen_fiscal?: string
          rfc?: string | null
          servicio_agua?: boolean
          servicio_condominios?: boolean
          servicio_rentas?: boolean
          signup_source?: string
          stripe_activo?: boolean | null
          stripe_configured?: boolean | null
          stripe_public_key?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          tax_id?: string | null
          tax_id_type?: string | null
          telefono?: string | null
          timezone?: string
          zoom_default?: number | null
        }
        Relationships: []
      }
      company_branding: {
        Row: {
          accent_color: string | null
          company_id: string
          created_at: string
          primary_color: string | null
          updated_at: string
        }
        Insert: {
          accent_color?: string | null
          company_id: string
          created_at?: string
          primary_color?: string | null
          updated_at?: string
        }
        Update: {
          accent_color?: string | null
          company_id?: string
          created_at?: string
          primary_color?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_branding_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_branding_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_branding_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      company_clientes: {
        Row: {
          activo: boolean
          added_by: string | null
          cliente_id: string
          company_id: string
          created_at: string | null
          id: string
        }
        Insert: {
          activo?: boolean
          added_by?: string | null
          cliente_id: string
          company_id: string
          created_at?: string | null
          id?: string
        }
        Update: {
          activo?: boolean
          added_by?: string | null
          cliente_id?: string
          company_id?: string
          created_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_clientes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_clientes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_clientes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_clientes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      company_email_configs: {
        Row: {
          access_token: string | null
          company_id: string | null
          created_at: string
          email: string | null
          from_name: string | null
          id: string
          is_active: boolean
          is_superadmin: boolean
          provider: string
          refresh_token: string | null
          reply_to: string | null
          token_expiry: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          from_name?: string | null
          id?: string
          is_active?: boolean
          is_superadmin?: boolean
          provider?: string
          refresh_token?: string | null
          reply_to?: string | null
          token_expiry?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          from_name?: string | null
          id?: string
          is_active?: boolean
          is_superadmin?: boolean
          provider?: string
          refresh_token?: string | null
          reply_to?: string | null
          token_expiry?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_email_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_email_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_email_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      company_payment_secrets: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          paypal_client_secret: string | null
          stripe_secret_key: string | null
          stripe_webhook_secret: string | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          paypal_client_secret?: string | null
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          paypal_client_secret?: string | null
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_payment_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_payment_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_payment_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      company_sso_domains: {
        Row: {
          company_id: string
          created_at: string
          domain: string
          enforced: boolean
          id: string
          idp_metadata: Json
          sso_provider_id: string | null
          updated_at: string
          verification_token: string
          verified: boolean
        }
        Insert: {
          company_id: string
          created_at?: string
          domain: string
          enforced?: boolean
          id?: string
          idp_metadata?: Json
          sso_provider_id?: string | null
          updated_at?: string
          verification_token?: string
          verified?: boolean
        }
        Update: {
          company_id?: string
          created_at?: string
          domain?: string
          enforced?: boolean
          id?: string
          idp_metadata?: Json
          sso_provider_id?: string | null
          updated_at?: string
          verification_token?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "company_sso_domains_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sso_domains_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sso_domains_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      company_whatsapp_configs: {
        Row: {
          access_token: string
          company_id: string
          created_at: string
          estado_conexion: string
          estado_mensaje: string | null
          estado_probado_en: string | null
          id: string
          is_active: boolean
          phone_number_id: string
          provider: string
          template_default: string | null
          template_lang: string
          updated_at: string
        }
        Insert: {
          access_token: string
          company_id: string
          created_at?: string
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          is_active?: boolean
          phone_number_id: string
          provider?: string
          template_default?: string | null
          template_lang?: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          company_id?: string
          created_at?: string
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          is_active?: boolean
          phone_number_id?: string
          provider?: string
          template_default?: string | null
          template_lang?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_whatsapp_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_whatsapp_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_whatsapp_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      compras_config: {
        Row: {
          company_id: string
          created_at: string
          monto_minimo_oc: number
          requiere_recepcion: boolean
          tolerancia_cantidad_pct: number
          tolerancia_precio_pct: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          monto_minimo_oc?: number
          requiere_recepcion?: boolean
          tolerancia_cantidad_pct?: number
          tolerancia_precio_pct?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          monto_minimo_oc?: number
          requiere_recepcion?: boolean
          tolerancia_cantidad_pct?: number
          tolerancia_precio_pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compras_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      compras_correlativos: {
        Row: {
          company_id: string
          documento: string
          project_id: string | null
          ultimo: number
        }
        Insert: {
          company_id: string
          documento: string
          project_id?: string | null
          ultimo?: number
        }
        Update: {
          company_id?: string
          documento?: string
          project_id?: string | null
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_correlativos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_correlativos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_correlativos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "compras_correlativos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      comunicados_condominio: {
        Row: {
          company_id: string
          contenido: string
          created_at: string
          destinatario: string
          enviado_por: string | null
          fecha_envio: string
          firmado: boolean
          id: string
          project_id: string
          tipo: string
          titulo: string
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          contenido: string
          created_at?: string
          destinatario?: string
          enviado_por?: string | null
          fecha_envio?: string
          firmado?: boolean
          id?: string
          project_id: string
          tipo?: string
          titulo: string
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          contenido?: string
          created_at?: string
          destinatario?: string
          enviado_por?: string | null
          fecha_envio?: string
          firmado?: boolean
          id?: string
          project_id?: string
          tipo?: string
          titulo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comunicados_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunicados_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunicados_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "comunicados_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comunicados_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      conciliacion_cobros_log: {
        Row: {
          company_id: string
          created_at: string
          cuota_id: string
          diferencia: number
          estado: string
          fecha_pago: string
          id: string
          metodo_pago: string
          monto_cuota: number
          monto_recibido: number
          notas: string | null
          project_id: string
          referencia_pago: string | null
          unidad_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          cuota_id: string
          diferencia?: number
          estado?: string
          fecha_pago?: string
          id?: string
          metodo_pago?: string
          monto_cuota: number
          monto_recibido: number
          notas?: string | null
          project_id: string
          referencia_pago?: string | null
          unidad_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          cuota_id?: string
          diferencia?: number
          estado?: string
          fecha_pago?: string
          id?: string
          metodo_pago?: string
          monto_cuota?: number
          monto_recibido?: number
          notas?: string | null
          project_id?: string
          referencia_pago?: string | null
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conciliacion_cobros_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacion_cobros_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacion_cobros_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conciliacion_cobros_log_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacion_cobros_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conciliacion_cobros_log_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      config_condominio: {
        Row: {
          company_id: string
          created_at: string
          cuota_base: number | null
          dias_gracia: number
          email_admin: string | null
          id: string
          max_reservas_por_unidad_mes: number
          metodos_pago: string[]
          nombre_administrador: string | null
          notif_dias_antes_vencimiento: number
          permitir_reservas_online: boolean
          project_id: string
          reglamento_url: string | null
          tasa_mora_mensual: number
          telefono_admin: string | null
          terminos_mudanza: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          cuota_base?: number | null
          dias_gracia?: number
          email_admin?: string | null
          id?: string
          max_reservas_por_unidad_mes?: number
          metodos_pago?: string[]
          nombre_administrador?: string | null
          notif_dias_antes_vencimiento?: number
          permitir_reservas_online?: boolean
          project_id: string
          reglamento_url?: string | null
          tasa_mora_mensual?: number
          telefono_admin?: string | null
          terminos_mudanza?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          cuota_base?: number | null
          dias_gracia?: number
          email_admin?: string | null
          id?: string
          max_reservas_por_unidad_mes?: number
          metodos_pago?: string[]
          nombre_administrador?: string | null
          notif_dias_antes_vencimiento?: number
          permitir_reservas_online?: boolean
          project_id?: string
          reglamento_url?: string | null
          tasa_mora_mensual?: number
          telefono_admin?: string | null
          terminos_mudanza?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "config_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "config_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "config_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracion_condominio: {
        Row: {
          clave: string
          company_id: string
          descripcion: string | null
          id: string
          project_id: string
          tipo: string
          updated_at: string
          valor: string | null
        }
        Insert: {
          clave: string
          company_id: string
          descripcion?: string | null
          id?: string
          project_id: string
          tipo?: string
          updated_at?: string
          valor?: string | null
        }
        Update: {
          clave?: string
          company_id?: string
          descripcion?: string | null
          id?: string
          project_id?: string
          tipo?: string
          updated_at?: string
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "configuracion_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "configuracion_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "configuracion_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "configuracion_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      consumo_energia_areas: {
        Row: {
          area: string
          company_id: string
          costo_unitario: number | null
          creado_por: string | null
          created_at: string
          fecha_lectura: string
          id: string
          lectura_actual: number
          lectura_anterior: number | null
          notas: string | null
          periodo: string
          project_id: string
          tipo: string
          total_costo: number | null
          unidad: string
        }
        Insert: {
          area: string
          company_id: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha_lectura?: string
          id?: string
          lectura_actual: number
          lectura_anterior?: number | null
          notas?: string | null
          periodo: string
          project_id: string
          tipo?: string
          total_costo?: number | null
          unidad?: string
        }
        Update: {
          area?: string
          company_id?: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha_lectura?: string
          id?: string
          lectura_actual?: number
          lectura_anterior?: number | null
          notas?: string | null
          periodo?: string
          project_id?: string
          tipo?: string
          total_costo?: number | null
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "consumo_energia_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_energia_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumo_energia_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "consumo_energia_areas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_ajustes_eventos: {
        Row: {
          accion: string
          actor: string | null
          actor_cliente_id: string | null
          company_id: string
          detalle: string | null
          estado_anterior: string | null
          estado_nuevo: string
          id: string
          ocurrido_at: string
          project_id: string
          solicitud_id: string
        }
        Insert: {
          accion: string
          actor?: string | null
          actor_cliente_id?: string | null
          company_id: string
          detalle?: string | null
          estado_anterior?: string | null
          estado_nuevo: string
          id?: string
          ocurrido_at?: string
          project_id: string
          solicitud_id: string
        }
        Update: {
          accion?: string
          actor?: string | null
          actor_cliente_id?: string | null
          company_id?: string
          detalle?: string | null
          estado_anterior?: string | null
          estado_nuevo?: string
          id?: string
          ocurrido_at?: string
          project_id?: string
          solicitud_id?: string
        }
        Relationships: []
      }
      conta_ajustes_respaldos: {
        Row: {
          company_id: string
          descripcion: string | null
          etag: string | null
          id: string
          mime: string | null
          nombre_archivo: string
          objeto_id: string
          project_id: string
          sha256: string | null
          solicitud_id: string
          storage_path: string
          subido_at: string
          subido_por: string
          tamano: number | null
        }
        Insert: {
          company_id: string
          descripcion?: string | null
          etag?: string | null
          id: string
          mime?: string | null
          nombre_archivo: string
          objeto_id: string
          project_id: string
          sha256?: string | null
          solicitud_id: string
          storage_path: string
          subido_at?: string
          subido_por: string
          tamano?: number | null
        }
        Update: {
          company_id?: string
          descripcion?: string | null
          etag?: string | null
          id?: string
          mime?: string | null
          nombre_archivo?: string
          objeto_id?: string
          project_id?: string
          sha256?: string | null
          solicitud_id?: string
          storage_path?: string
          subido_at?: string
          subido_por?: string
          tamano?: number | null
        }
        Relationships: []
      }
      conta_ajustes_solicitudes: {
        Row: {
          autoaprobada: boolean
          canal: string
          company_id: string
          componente: string | null
          documento_id: string
          documento_tabla: string
          ejecucion_txid: number | null
          ejecutado_at: string | null
          error_ejecucion: string | null
          estado: string
          foto_documento: Json
          id: string
          importe: number | null
          intentos_ejecucion: number
          moneda: string | null
          motivo: string
          motivo_revision: string | null
          project_id: string
          reserva_id: string | null
          resolucion: string | null
          respaldos_revisados: Json | null
          resultado: Json | null
          revisado_at: string | null
          revisado_por: string | null
          saldo_origen_id: string | null
          solicitado_at: string
          solicitado_cliente_id: string | null
          solicitado_por: string
          tipo: string
          updated_at: string
        }
        Insert: {
          autoaprobada?: boolean
          canal: string
          company_id: string
          componente?: string | null
          documento_id: string
          documento_tabla: string
          ejecucion_txid?: number | null
          ejecutado_at?: string | null
          error_ejecucion?: string | null
          estado?: string
          foto_documento?: Json
          id: string
          importe?: number | null
          intentos_ejecucion?: number
          moneda?: string | null
          motivo: string
          motivo_revision?: string | null
          project_id: string
          reserva_id?: string | null
          resolucion?: string | null
          respaldos_revisados?: Json | null
          resultado?: Json | null
          revisado_at?: string | null
          revisado_por?: string | null
          saldo_origen_id?: string | null
          solicitado_at?: string
          solicitado_cliente_id?: string | null
          solicitado_por: string
          tipo: string
          updated_at?: string
        }
        Update: {
          autoaprobada?: boolean
          canal?: string
          company_id?: string
          componente?: string | null
          documento_id?: string
          documento_tabla?: string
          ejecucion_txid?: number | null
          ejecutado_at?: string | null
          error_ejecucion?: string | null
          estado?: string
          foto_documento?: Json
          id?: string
          importe?: number | null
          intentos_ejecucion?: number
          moneda?: string | null
          motivo?: string
          motivo_revision?: string | null
          project_id?: string
          reserva_id?: string | null
          resolucion?: string | null
          respaldos_revisados?: Json | null
          resultado?: Json | null
          revisado_at?: string | null
          revisado_por?: string | null
          saldo_origen_id?: string | null
          solicitado_at?: string
          solicitado_cliente_id?: string | null
          solicitado_por?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      conta_anticipos: {
        Row: {
          cliente_id: string
          company_id: string
          created_at: string
          created_by: string | null
          pago_id: string
          project_id: string
          unidad_id: string
        }
        Insert: {
          cliente_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          pago_id: string
          project_id: string
          unidad_id: string
        }
        Update: {
          cliente_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          pago_id?: string
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_anticipos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_anticipos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_asiento_lineas: {
        Row: {
          asiento_id: string
          auxiliar_cliente_id: string | null
          company_id: string
          cuenta_id: string
          debe: number
          descripcion: string | null
          haber: number
          id: string
          moneda_origen: string | null
          monto_origen: number | null
          orden: number
          tipo_cambio: number | null
          tipo_cargo: string | null
          unidad_id: string | null
        }
        Insert: {
          asiento_id: string
          auxiliar_cliente_id?: string | null
          company_id: string
          cuenta_id: string
          debe?: number
          descripcion?: string | null
          haber?: number
          id?: string
          moneda_origen?: string | null
          monto_origen?: number | null
          orden?: number
          tipo_cambio?: number | null
          tipo_cargo?: string | null
          unidad_id?: string | null
        }
        Update: {
          asiento_id?: string
          auxiliar_cliente_id?: string | null
          company_id?: string
          cuenta_id?: string
          debe?: number
          descripcion?: string | null
          haber?: number
          id?: string
          moneda_origen?: string | null
          monto_origen?: number | null
          orden?: number
          tipo_cambio?: number | null
          tipo_cargo?: string | null
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conta_asiento_lineas_asiento_id_fkey"
            columns: ["asiento_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asiento_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asiento_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asiento_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_asiento_lineas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_asientos: {
        Row: {
          tipo_cambio_moneda: string | null
          tipo_cambio_motivo: string | null
          tipo_cambio_pendiente: boolean
          tipo_cambio_periodo: string | null
          tipo_cambio_tasa: number | null
          anulado_por_id: string | null
          company_id: string
          concepto: string
          created_at: string
          created_by: string | null
          estado: string
          fecha: string
          id: string
          moneda_base: string
          numero: number | null
          origen: string
          origen_evento: string | null
          origen_id: string | null
          origen_tabla: string | null
          periodo: string | null
          project_id: string | null
          publicado_at: string | null
          reversa_de_id: string | null
          tipo: string
          total_debe: number
          total_haber: number
          updated_at: string
        }
        Insert: {
          tipo_cambio_moneda?: string | null
          tipo_cambio_motivo?: string | null
          tipo_cambio_pendiente?: boolean
          tipo_cambio_periodo?: string | null
          tipo_cambio_tasa?: number | null
          anulado_por_id?: string | null
          company_id: string
          concepto: string
          created_at?: string
          created_by?: string | null
          estado?: string
          fecha?: string
          id?: string
          moneda_base?: string
          numero?: number | null
          origen?: string
          origen_evento?: string | null
          origen_id?: string | null
          origen_tabla?: string | null
          periodo?: string | null
          project_id?: string | null
          publicado_at?: string | null
          reversa_de_id?: string | null
          tipo?: string
          total_debe?: number
          total_haber?: number
          updated_at?: string
        }
        Update: {
          tipo_cambio_moneda?: string | null
          tipo_cambio_motivo?: string | null
          tipo_cambio_pendiente?: boolean
          tipo_cambio_periodo?: string | null
          tipo_cambio_tasa?: number | null
          anulado_por_id?: string | null
          company_id?: string
          concepto?: string
          created_at?: string
          created_by?: string | null
          estado?: string
          fecha?: string
          id?: string
          moneda_base?: string
          numero?: number | null
          origen?: string
          origen_evento?: string | null
          origen_id?: string | null
          origen_tabla?: string | null
          periodo?: string | null
          project_id?: string | null
          publicado_at?: string | null
          reversa_de_id?: string | null
          tipo?: string
          total_debe?: number
          total_haber?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_asientos_anulado_por_id_fkey"
            columns: ["anulado_por_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asientos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_asientos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_asientos_reversa_de_id_fkey"
            columns: ["reversa_de_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_auxiliares: {
        Row: {
          activo: boolean
          cliente_id: string
          codigo: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          notas: string | null
          updated_at: string
        }
        Insert: {
          activo?: boolean
          cliente_id: string
          codigo: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          notas?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          cliente_id?: string
          codigo?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notas?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      conta_borradores_tc_resoluciones: {
        Row: {
          actor: string
          asiento_id: string
          company_id: string
          fecha_asiento: string
          id: string
          moneda: string
          motivo: string
          ocurrido_at: string
          periodo: string
          project_id: string | null
        }
        Insert: {
          actor?: string
          asiento_id: string
          company_id: string
          fecha_asiento: string
          id?: string
          moneda: string
          motivo: string
          ocurrido_at?: string
          periodo: string
          project_id?: string | null
        }
        Update: {
          actor?: string
          asiento_id?: string
          company_id?: string
          fecha_asiento?: string
          id?: string
          moneda?: string
          motivo?: string
          ocurrido_at?: string
          periodo?: string
          project_id?: string | null
        }
        Relationships: []
      }
      conta_cargo_anulaciones: {
        Row: {
          anulado_at: string
          anulado_por: string | null
          cargo_id: string
          company_id: string
          motivo: string
          project_id: string
          reverso_id: string | null
          solicitud_id: string
          tenia_asiento: boolean
        }
        Insert: {
          anulado_at?: string
          anulado_por?: string | null
          cargo_id: string
          company_id: string
          motivo: string
          project_id: string
          reverso_id?: string | null
          solicitud_id: string
          tenia_asiento: boolean
        }
        Update: {
          anulado_at?: string
          anulado_por?: string | null
          cargo_id?: string
          company_id?: string
          motivo?: string
          project_id?: string
          reverso_id?: string | null
          solicitud_id?: string
          tenia_asiento?: boolean
        }
        Relationships: []
      }
      conta_cierres_anuales: {
        Row: {
          anio: number
          asiento_id: string
          cerrado_por: string | null
          company_id: string
          created_at: string
          id: string
          project_id: string | null
        }
        Insert: {
          anio: number
          asiento_id: string
          cerrado_por?: string | null
          company_id: string
          created_at?: string
          id?: string
          project_id?: string | null
        }
        Update: {
          anio?: number
          asiento_id?: string
          cerrado_por?: string | null
          company_id?: string
          created_at?: string
          id?: string
          project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conta_cierres_anuales_asiento_id_fkey"
            columns: ["asiento_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cierres_anuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_cierres_anuales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_cobro_aplicaciones: {
        Row: {
          asiento_id: string
          cargo_adicional_id: string | null
          company_id: string
          created_at: string
          cuenta_id: string
          cuota_id: string | null
          evento: string
          id: string
          monto: number
          pago_id: string
          project_id: string | null
        }
        Insert: {
          asiento_id: string
          cargo_adicional_id?: string | null
          company_id: string
          created_at?: string
          cuenta_id: string
          cuota_id?: string | null
          evento: string
          id?: string
          monto: number
          pago_id: string
          project_id?: string | null
        }
        Update: {
          asiento_id?: string
          cargo_adicional_id?: string | null
          company_id?: string
          created_at?: string
          cuenta_id?: string
          cuota_id?: string | null
          evento?: string
          id?: string
          monto?: number
          pago_id?: string
          project_id?: string | null
        }
        Relationships: []
      }
      conta_config_tipo_cargo: {
        Row: {
          activa: boolean
          company_id: string
          created_at: string
          created_by: string | null
          cuenta_cxc_id: string
          cuenta_impuesto_id: string | null
          cuenta_ingreso_id: string
          id: string
          notas: string | null
          project_id: string | null
          tipo_cargo: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          activa?: boolean
          company_id: string
          created_at?: string
          created_by?: string | null
          cuenta_cxc_id: string
          cuenta_impuesto_id?: string | null
          cuenta_ingreso_id: string
          id?: string
          notas?: string | null
          project_id?: string | null
          tipo_cargo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activa?: boolean
          company_id?: string
          created_at?: string
          created_by?: string | null
          cuenta_cxc_id?: string
          cuenta_impuesto_id?: string | null
          cuenta_ingreso_id?: string
          id?: string
          notas?: string | null
          project_id?: string | null
          tipo_cargo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      conta_cuentas: {
        Row: {
          activa: boolean
          codigo: string
          company_id: string
          created_at: string
          descripcion: string | null
          es_detalle: boolean
          es_sistema: boolean
          id: string
          moneda: string | null
          naturaleza: string
          nivel: number
          nombre: string
          padre_id: string | null
          project_id: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          activa?: boolean
          codigo: string
          company_id: string
          created_at?: string
          descripcion?: string | null
          es_detalle?: boolean
          es_sistema?: boolean
          id?: string
          moneda?: string | null
          naturaleza: string
          nivel?: number
          nombre: string
          padre_id?: string | null
          project_id?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          activa?: boolean
          codigo?: string
          company_id?: string
          created_at?: string
          descripcion?: string | null
          es_detalle?: boolean
          es_sistema?: boolean
          id?: string
          moneda?: string | null
          naturaleza?: string
          nivel?: number
          nombre?: string
          padre_id?: string | null
          project_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_cuentas_padre_id_fkey"
            columns: ["padre_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_cuentas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_cuota_anulaciones: {
        Row: {
          anulado_at: string
          anulado_por: string | null
          company_id: string
          cuota_id: string
          motivo: string
          project_id: string
          reverso_emision_id: string | null
          reverso_mora_id: string | null
          solicitud_id: string
          tenia_asiento: boolean
        }
        Insert: {
          anulado_at?: string
          anulado_por?: string | null
          company_id: string
          cuota_id: string
          motivo: string
          project_id: string
          reverso_emision_id?: string | null
          reverso_mora_id?: string | null
          solicitud_id: string
          tenia_asiento: boolean
        }
        Update: {
          anulado_at?: string
          anulado_por?: string | null
          company_id?: string
          cuota_id?: string
          motivo?: string
          project_id?: string
          reverso_emision_id?: string | null
          reverso_mora_id?: string | null
          solicitud_id?: string
          tenia_asiento?: boolean
        }
        Relationships: []
      }
      conta_diferenciales_cambiarios: {
        Row: {
          asiento_id: string | null
          asiento_origen_id: string
          company_id: string
          created_at: string
          detalle: Json
          estado: string
          id: string
          moneda: string | null
          monto_neto: number | null
          motivo: string | null
          orden_pago_id: string
          project_id: string | null
          tasa_pago: number | null
          updated_at: string
        }
        Insert: {
          asiento_id?: string | null
          asiento_origen_id: string
          company_id: string
          created_at?: string
          detalle?: Json
          estado: string
          id?: string
          moneda?: string | null
          monto_neto?: number | null
          motivo?: string | null
          orden_pago_id: string
          project_id?: string | null
          tasa_pago?: number | null
          updated_at?: string
        }
        Update: {
          asiento_id?: string | null
          asiento_origen_id?: string
          company_id?: string
          created_at?: string
          detalle?: Json
          estado?: string
          id?: string
          moneda?: string | null
          monto_neto?: number | null
          motivo?: string | null
          orden_pago_id?: string
          project_id?: string | null
          tasa_pago?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      conta_duplicados_descartados: {
        Row: {
          company_id: string
          created_at: string
          factura_id: string
          gasto_id: string
          id: string
          motivo: string
          revisado_por: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          factura_id: string
          gasto_id: string
          id?: string
          motivo: string
          revisado_por?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          factura_id?: string
          gasto_id?: string
          id?: string
          motivo?: string
          revisado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conta_duplicados_descartados_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_duplicados_descartados_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_duplicados_descartados_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_duplicados_descartados_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas_proveedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_duplicados_descartados_gasto_id_fkey"
            columns: ["gasto_id"]
            isOneToOne: false
            referencedRelation: "gastos_condominio"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_folios: {
        Row: {
          company_id: string
          id: string
          project_id: string | null
          ultimo: number
        }
        Insert: {
          company_id: string
          id?: string
          project_id?: string | null
          ultimo?: number
        }
        Update: {
          company_id?: string
          id?: string
          project_id?: string | null
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "conta_folios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_folios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_folios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_folios_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_incidencias_conciliacion: {
        Row: {
          company_id: string
          creada_at: string
          detalle: string
          estado: string
          evento_id: string | null
          id: string
          monto: number | null
          nota_resolucion: string | null
          pago_id: string | null
          payment_request_id: string | null
          project_id: string | null
          reembolso_id: string | null
          resuelta_at: string | null
          resuelta_por: string | null
          tipo: string
        }
        Insert: {
          company_id: string
          creada_at?: string
          detalle: string
          estado?: string
          evento_id?: string | null
          id?: string
          monto?: number | null
          nota_resolucion?: string | null
          pago_id?: string | null
          payment_request_id?: string | null
          project_id?: string | null
          reembolso_id?: string | null
          resuelta_at?: string | null
          resuelta_por?: string | null
          tipo: string
        }
        Update: {
          company_id?: string
          creada_at?: string
          detalle?: string
          estado?: string
          evento_id?: string | null
          id?: string
          monto?: number | null
          nota_resolucion?: string | null
          pago_id?: string | null
          payment_request_id?: string | null
          project_id?: string | null
          reembolso_id?: string | null
          resuelta_at?: string | null
          resuelta_por?: string | null
          tipo?: string
        }
        Relationships: []
      }
      conta_intentos_contabilizacion: {
        Row: {
          actor: string | null
          asiento_id: string | null
          codigo: string | null
          company_id: string
          created_at: string
          detalle: Json
          disparo: string
          evento: string | null
          id: string
          motivo: string | null
          origen_id: string
          origen_linea_id: string | null
          origen_tabla: string
          project_id: string | null
          resultado: string
        }
        Insert: {
          actor?: string | null
          asiento_id?: string | null
          codigo?: string | null
          company_id: string
          created_at?: string
          detalle?: Json
          disparo: string
          evento?: string | null
          id?: string
          motivo?: string | null
          origen_id: string
          origen_linea_id?: string | null
          origen_tabla: string
          project_id?: string | null
          resultado: string
        }
        Update: {
          actor?: string | null
          asiento_id?: string | null
          codigo?: string | null
          company_id?: string
          created_at?: string
          detalle?: Json
          disparo?: string
          evento?: string | null
          id?: string
          motivo?: string | null
          origen_id?: string
          origen_linea_id?: string | null
          origen_tabla?: string
          project_id?: string | null
          resultado?: string
        }
        Relationships: []
      }
      conta_mapeo_cuentas: {
        Row: {
          company_id: string
          created_at: string
          cuenta_id: string
          evento: string
          id: string
          project_id: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          cuenta_id: string
          evento: string
          id?: string
          project_id?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          cuenta_id?: string
          evento?: string
          id?: string
          project_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_mapeo_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_mapeo_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_mapeo_cuentas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "conta_mapeo_cuentas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_mapeo_cuentas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_notas_credito: {
        Row: {
          aprobado_por: string | null
          asiento_id: string
          cargo_adicional_id: string | null
          cliente_id: string | null
          company_id: string
          componente: string
          created_at: string
          cuenta_ajuste_id: string
          cuenta_cxc_id: string
          cuota_id: string | null
          id: string
          moneda: string
          monto: number
          motivo: string
          project_id: string
          saldo_antes: number
          solicitado_por: string
          solicitud_id: string
          unidad_id: string | null
        }
        Insert: {
          aprobado_por?: string | null
          asiento_id: string
          cargo_adicional_id?: string | null
          cliente_id?: string | null
          company_id: string
          componente: string
          created_at?: string
          cuenta_ajuste_id: string
          cuenta_cxc_id: string
          cuota_id?: string | null
          id?: string
          moneda: string
          monto: number
          motivo: string
          project_id: string
          saldo_antes: number
          solicitado_por: string
          solicitud_id: string
          unidad_id?: string | null
        }
        Update: {
          aprobado_por?: string | null
          asiento_id?: string
          cargo_adicional_id?: string | null
          cliente_id?: string | null
          company_id?: string
          componente?: string
          created_at?: string
          cuenta_ajuste_id?: string
          cuenta_cxc_id?: string
          cuota_id?: string | null
          id?: string
          moneda?: string
          monto?: number
          motivo?: string
          project_id?: string
          saldo_antes?: number
          solicitado_por?: string
          solicitud_id?: string
          unidad_id?: string | null
        }
        Relationships: []
      }
      conta_saldo_favor_aplicaciones: {
        Row: {
          asiento_id: string
          asiento_reverso_id: string | null
          cargo_adicional_id: string | null
          cliente_id: string
          company_id: string
          created_at: string
          created_by: string
          cuenta_anticipo_id: string
          cuota_id: string | null
          id: string
          moneda: string
          monto: number
          monto_mora: number
          monto_principal: number
          motivo_reverso: string | null
          notas: string | null
          origen_id: string
          pago_id: string
          project_id: string
          revertida_at: string | null
          revertida_por: string | null
          unidad_id: string
        }
        Insert: {
          asiento_id: string
          asiento_reverso_id?: string | null
          cargo_adicional_id?: string | null
          cliente_id: string
          company_id: string
          created_at?: string
          created_by: string
          cuenta_anticipo_id: string
          cuota_id?: string | null
          id: string
          moneda: string
          monto: number
          monto_mora?: number
          monto_principal?: number
          motivo_reverso?: string | null
          notas?: string | null
          origen_id: string
          pago_id: string
          project_id: string
          revertida_at?: string | null
          revertida_por?: string | null
          unidad_id: string
        }
        Update: {
          asiento_id?: string
          asiento_reverso_id?: string | null
          cargo_adicional_id?: string | null
          cliente_id?: string
          company_id?: string
          created_at?: string
          created_by?: string
          cuenta_anticipo_id?: string
          cuota_id?: string | null
          id?: string
          moneda?: string
          monto?: number
          monto_mora?: number
          monto_principal?: number
          motivo_reverso?: string | null
          notas?: string | null
          origen_id?: string
          pago_id?: string
          project_id?: string
          revertida_at?: string | null
          revertida_por?: string | null
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_asiento_id_fkey"
            columns: ["asiento_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_asiento_reverso_id_fkey"
            columns: ["asiento_reverso_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_cuenta_anticipo_id_fkey"
            columns: ["cuenta_anticipo_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_origen_id_fkey"
            columns: ["origen_id"]
            isOneToOne: false
            referencedRelation: "conta_saldo_favor_origenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_aplicaciones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_saldo_favor_origenes: {
        Row: {
          asiento_id: string
          cliente_id: string
          company_id: string
          created_at: string
          cuenta_id: string
          documento_id: string | null
          documento_tabla: string | null
          id: string
          moneda: string
          monto: number
          pago_id: string
          project_id: string
          tipo: string
          unidad_id: string
        }
        Insert: {
          asiento_id: string
          cliente_id: string
          company_id: string
          created_at?: string
          cuenta_id: string
          documento_id?: string | null
          documento_tabla?: string | null
          id?: string
          moneda: string
          monto: number
          pago_id: string
          project_id: string
          tipo: string
          unidad_id: string
        }
        Update: {
          asiento_id?: string
          cliente_id?: string
          company_id?: string
          created_at?: string
          cuenta_id?: string
          documento_id?: string | null
          documento_tabla?: string | null
          id?: string
          moneda?: string
          monto?: number
          pago_id?: string
          project_id?: string
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_saldo_favor_origenes_asiento_id_fkey"
            columns: ["asiento_id"]
            isOneToOne: false
            referencedRelation: "conta_asientos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_origenes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_origenes_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_saldo_favor_origenes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_sf_cuota_estado_eventos: {
        Row: {
          accion: string
          actor: string | null
          company_id: string
          cuota_id: string
          disparo: string
          id: string
          ocurrido_at: string
          project_id: string | null
          saldo: number | null
          valores_antes: Json
          valores_despues: Json
        }
        Insert: {
          accion: string
          actor?: string | null
          company_id: string
          cuota_id: string
          disparo: string
          id?: string
          ocurrido_at?: string
          project_id?: string | null
          saldo?: number | null
          valores_antes: Json
          valores_despues: Json
        }
        Update: {
          accion?: string
          actor?: string | null
          company_id?: string
          cuota_id?: string
          disparo?: string
          id?: string
          ocurrido_at?: string
          project_id?: string | null
          saldo?: number | null
          valores_antes?: Json
          valores_despues?: Json
        }
        Relationships: []
      }
      conta_tasas_manuales: {
        Row: {
          actor: string | null
          asiento_id: string
          company_id: string
          id: string
          linea_id: string
          moneda: string
          moneda_base: string
          motivo: string
          ocurrido_at: string
          periodo: string
          project_id: string | null
          tasa_mensual: number | null
          tasa_usada: number
        }
        Insert: {
          actor?: string | null
          asiento_id: string
          company_id: string
          id?: string
          linea_id: string
          moneda: string
          moneda_base: string
          motivo: string
          ocurrido_at?: string
          periodo: string
          project_id?: string | null
          tasa_mensual?: number | null
          tasa_usada: number
        }
        Update: {
          actor?: string | null
          asiento_id?: string
          company_id?: string
          id?: string
          linea_id?: string
          moneda?: string
          moneda_base?: string
          motivo?: string
          ocurrido_at?: string
          periodo?: string
          project_id?: string | null
          tasa_mensual?: number | null
          tasa_usada?: number
        }
        Relationships: []
      }
      conta_tipos_cambio: {
        Row: {
          company_id: string
          created_at: string
          fecha: string
          id: string
          moneda: string
          tasa: number
        }
        Insert: {
          company_id: string
          created_at?: string
          fecha?: string
          id?: string
          moneda: string
          tasa: number
        }
        Update: {
          company_id?: string
          created_at?: string
          fecha?: string
          id?: string
          moneda?: string
          tasa?: number
        }
        Relationships: [
          {
            foreignKeyName: "conta_tipos_cambio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_tipos_cambio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conta_tipos_cambio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      conta_tipos_cambio_mensual: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          moneda: string
          moneda_base: string
          periodo: string
          tasa: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          moneda: string
          moneda_base: string
          periodo: string
          tasa: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          moneda?: string
          moneda_base?: string
          periodo?: string
          tasa?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conta_tipos_cambio_mensual_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      conta_tipos_cambio_mensual_historial: {
        Row: {
          accion: string
          actor: string | null
          company_id: string
          id: string
          moneda: string
          moneda_base: string
          ocurrido_at: string
          periodo: string
          tasa_anterior: number | null
          tasa_nueva: number | null
          tipo_cambio_id: string
        }
        Insert: {
          accion: string
          actor?: string | null
          company_id: string
          id?: string
          moneda: string
          moneda_base: string
          ocurrido_at?: string
          periodo: string
          tasa_anterior?: number | null
          tasa_nueva?: number | null
          tipo_cambio_id: string
        }
        Update: {
          accion?: string
          actor?: string | null
          company_id?: string
          id?: string
          moneda?: string
          moneda_base?: string
          ocurrido_at?: string
          periodo?: string
          tasa_anterior?: number | null
          tasa_nueva?: number | null
          tipo_cambio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conta_tipos_cambio_mensual_historial_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      contactos_emergencia: {
        Row: {
          activo: boolean
          company_id: string
          created_at: string
          descripcion: string | null
          disponible_24h: boolean
          id: string
          nombre: string
          orden: number
          project_id: string
          telefono: string
          telefono_alternativo: string | null
          tipo: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          created_at?: string
          descripcion?: string | null
          disponible_24h?: boolean
          id?: string
          nombre: string
          orden?: number
          project_id: string
          telefono: string
          telefono_alternativo?: string | null
          tipo?: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          created_at?: string
          descripcion?: string | null
          disponible_24h?: boolean
          id?: string
          nombre?: string
          orden?: number
          project_id?: string
          telefono?: string
          telefono_alternativo?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "contactos_emergencia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contactos_emergencia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contactos_emergencia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contactos_emergencia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      contadores: {
        Row: {
          activo: boolean
          cantidad_derecho_servicio_m3: number | null
          company_id: string
          contratista_instalador: string | null
          creado_por: string | null
          created_at: string | null
          descripcion: string | null
          fecha_instalacion: string | null
          fecha_reemplazo_sugerida: string | null
          garantia_instalacion_vence: string | null
          id: string
          lectura_inicial: number
          llave_antifraude: string | null
          marca: string | null
          material: string | null
          medida: string | null
          modelo: string | null
          numero_derecho_servicio: string | null
          numero_serie: string
          periodicidad_lectura_dias: number | null
          project_id: string
          tarifa_id: string | null
          tipo_agua: string
          tipo_contador: string | null
          tipo_llave: string | null
          unidad_id: string | null
          updated_at: string | null
          updated_by: string | null
          updated_by_name: string | null
          valvula_aire: string | null
          valvula_cheque: string | null
        }
        Insert: {
          activo?: boolean
          cantidad_derecho_servicio_m3?: number | null
          company_id: string
          contratista_instalador?: string | null
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          fecha_instalacion?: string | null
          fecha_reemplazo_sugerida?: string | null
          garantia_instalacion_vence?: string | null
          id?: string
          lectura_inicial?: number
          llave_antifraude?: string | null
          marca?: string | null
          material?: string | null
          medida?: string | null
          modelo?: string | null
          numero_derecho_servicio?: string | null
          numero_serie: string
          periodicidad_lectura_dias?: number | null
          project_id: string
          tarifa_id?: string | null
          tipo_agua: string
          tipo_contador?: string | null
          tipo_llave?: string | null
          unidad_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          valvula_aire?: string | null
          valvula_cheque?: string | null
        }
        Update: {
          activo?: boolean
          cantidad_derecho_servicio_m3?: number | null
          company_id?: string
          contratista_instalador?: string | null
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          fecha_instalacion?: string | null
          fecha_reemplazo_sugerida?: string | null
          garantia_instalacion_vence?: string | null
          id?: string
          lectura_inicial?: number
          llave_antifraude?: string | null
          marca?: string | null
          material?: string | null
          medida?: string | null
          modelo?: string | null
          numero_derecho_servicio?: string | null
          numero_serie?: string
          periodicidad_lectura_dias?: number | null
          project_id?: string
          tarifa_id?: string | null
          tipo_agua?: string
          tipo_contador?: string | null
          tipo_llave?: string | null
          unidad_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          valvula_aire?: string | null
          valvula_cheque?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contadores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contadores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contadores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contadores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contadores_tarifa_id_fkey"
            columns: ["tarifa_id"]
            isOneToOne: false
            referencedRelation: "tarifas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contadores_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      contrasena_pago_facturas: {
        Row: {
          company_id: string
          contrasena_id: string
          created_at: string
          factura_id: string
          id: string
          monto: number
        }
        Insert: {
          company_id: string
          contrasena_id: string
          created_at?: string
          factura_id: string
          id?: string
          monto: number
        }
        Update: {
          company_id?: string
          contrasena_id?: string
          created_at?: string
          factura_id?: string
          id?: string
          monto?: number
        }
        Relationships: [
          {
            foreignKeyName: "contrasena_pago_facturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasena_pago_facturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasena_pago_facturas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contrasena_pago_facturas_contrasena_id_fkey"
            columns: ["contrasena_id"]
            isOneToOne: false
            referencedRelation: "contrasenas_pago"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasena_pago_facturas_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas_proveedor"
            referencedColumns: ["id"]
          },
        ]
      }
      contrasenas_pago: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          entregada_por: string | null
          estado: string
          fecha_emision: string
          fecha_pago_programada: string
          id: string
          moneda: string | null
          motivo_anulacion: string | null
          numero: string | null
          observaciones: string | null
          pagada_at: string | null
          project_id: string | null
          proveedor_id: string
          recibida_por: string | null
          total: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          entregada_por?: string | null
          estado?: string
          fecha_emision?: string
          fecha_pago_programada: string
          id?: string
          moneda?: string | null
          motivo_anulacion?: string | null
          numero?: string | null
          observaciones?: string | null
          pagada_at?: string | null
          project_id?: string | null
          proveedor_id: string
          recibida_por?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          entregada_por?: string | null
          estado?: string
          fecha_emision?: string
          fecha_pago_programada?: string
          id?: string
          moneda?: string | null
          motivo_anulacion?: string | null
          numero?: string | null
          observaciones?: string | null
          pagada_at?: string | null
          project_id?: string | null
          proveedor_id?: string
          recibida_por?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contrasenas_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasenas_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasenas_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contrasenas_pago_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contrasenas_pago_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos_arrendamiento: {
        Row: {
          arrendatario_email: string | null
          arrendatario_identificacion: string | null
          arrendatario_nombre: string
          arrendatario_telefono: string | null
          company_id: string
          created_at: string
          deposito: number | null
          dia_pago: number
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          monto_renta: number
          notas: string | null
          project_id: string
          resp_agua: string | null
          resp_basura: string | null
          resp_electricidad: string | null
          resp_internet: string | null
          resp_mantenimiento: string | null
          resp_telefonia: string | null
          unidad_id: string
        }
        Insert: {
          arrendatario_email?: string | null
          arrendatario_identificacion?: string | null
          arrendatario_nombre: string
          arrendatario_telefono?: string | null
          company_id: string
          created_at?: string
          deposito?: number | null
          dia_pago?: number
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          id?: string
          monto_renta: number
          notas?: string | null
          project_id: string
          resp_agua?: string | null
          resp_basura?: string | null
          resp_electricidad?: string | null
          resp_internet?: string | null
          resp_mantenimiento?: string | null
          resp_telefonia?: string | null
          unidad_id: string
        }
        Update: {
          arrendatario_email?: string | null
          arrendatario_identificacion?: string | null
          arrendatario_nombre?: string
          arrendatario_telefono?: string | null
          company_id?: string
          created_at?: string
          deposito?: number | null
          dia_pago?: number
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          monto_renta?: number
          notas?: string | null
          project_id?: string
          resp_agua?: string | null
          resp_basura?: string | null
          resp_electricidad?: string | null
          resp_internet?: string | null
          resp_mantenimiento?: string | null
          resp_telefonia?: string | null
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contratos_arrendamiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_arrendamiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_arrendamiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contratos_arrendamiento_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_arrendamiento_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos_proveedores: {
        Row: {
          company_id: string
          created_at: string
          descripcion: string | null
          documento_url: string | null
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          monto_mensual: number | null
          notas: string | null
          project_id: string
          proveedor_contacto: string | null
          proveedor_email: string | null
          proveedor_nombre: string
          proveedor_telefono: string | null
          servicio: string
        }
        Insert: {
          company_id: string
          created_at?: string
          descripcion?: string | null
          documento_url?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          id?: string
          monto_mensual?: number | null
          notas?: string | null
          project_id: string
          proveedor_contacto?: string | null
          proveedor_email?: string | null
          proveedor_nombre: string
          proveedor_telefono?: string | null
          servicio?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          descripcion?: string | null
          documento_url?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          monto_mensual?: number | null
          notas?: string | null
          project_id?: string
          proveedor_contacto?: string | null
          proveedor_email?: string | null
          proveedor_nombre?: string
          proveedor_telefono?: string | null
          servicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "contratos_proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "contratos_proveedores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      control_camaras_seguridad: {
        Row: {
          activo: boolean
          codigo: string
          company_id: string
          creado_por: string | null
          created_at: string
          dias_retencion: number | null
          estado: string
          grabacion: boolean
          id: string
          ip_address: string | null
          nombre: string
          observaciones: string | null
          project_id: string
          proximo_mantenimiento: string | null
          resolucion: string | null
          tipo: string
          ubicacion: string
          ultimo_mantenimiento: string | null
        }
        Insert: {
          activo?: boolean
          codigo: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          dias_retencion?: number | null
          estado?: string
          grabacion?: boolean
          id?: string
          ip_address?: string | null
          nombre: string
          observaciones?: string | null
          project_id: string
          proximo_mantenimiento?: string | null
          resolucion?: string | null
          tipo?: string
          ubicacion: string
          ultimo_mantenimiento?: string | null
        }
        Update: {
          activo?: boolean
          codigo?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          dias_retencion?: number | null
          estado?: string
          grabacion?: boolean
          id?: string
          ip_address?: string | null
          nombre?: string
          observaciones?: string | null
          project_id?: string
          proximo_mantenimiento?: string | null
          resolucion?: string | null
          tipo?: string
          ubicacion?: string
          ultimo_mantenimiento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "control_camaras_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_camaras_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_camaras_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "control_camaras_seguridad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      control_generador: {
        Row: {
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          empresa_servicio: string | null
          estado: string
          fecha: string
          frecuencia: number | null
          generador: string
          horas_acumuladas: number | null
          horas_operacion: number | null
          id: string
          nivel_combustible_pct: number | null
          observaciones: string | null
          operador: string | null
          project_id: string
          proveedor_id: string | null
          proximo_mantenimiento: string | null
          tipo: string
          voltaje: number | null
        }
        Insert: {
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          frecuencia?: number | null
          generador?: string
          horas_acumuladas?: number | null
          horas_operacion?: number | null
          id?: string
          nivel_combustible_pct?: number | null
          observaciones?: string | null
          operador?: string | null
          project_id: string
          proveedor_id: string | null
          proximo_mantenimiento?: string | null
          tipo?: string
          voltaje?: number | null
        }
        Update: {
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          frecuencia?: number | null
          generador?: string
          horas_acumuladas?: number | null
          horas_operacion?: number | null
          id?: string
          nivel_combustible_pct?: number | null
          observaciones?: string | null
          operador?: string | null
          project_id?: string
          proveedor_id?: string | null
          proximo_mantenimiento?: string | null
          tipo?: string
          voltaje?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "control_generador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_generador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_generador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "control_generador_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      control_piscina: {
        Row: {
          acido_cianurico: number | null
          alcalinidad_total: number | null
          area_id: string | null
          bromo: number | null
          cloro: number | null
          cloro_total: number | null
          cobre: number | null
          company_id: string
          creado_por: string | null
          created_at: string
          dureza_total: number | null
          estado: string
          fecha: string
          fotos_area: string[]
          fotos_muestra: string[]
          fotos_resultado: string[]
          hora: string | null
          id: string
          num_usuarios: number | null
          observaciones: string | null
          ph: number | null
          piscina: string
          project_id: string
          registrado_por: string | null
          sal: number | null
          temperatura: number | null
          tipo: string
          turbiedad: string
        }
        Insert: {
          acido_cianurico?: number | null
          alcalinidad_total?: number | null
          area_id?: string | null
          bromo?: number | null
          cloro?: number | null
          cloro_total?: number | null
          cobre?: number | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          dureza_total?: number | null
          estado?: string
          fecha?: string
          fotos_area?: string[]
          fotos_muestra?: string[]
          fotos_resultado?: string[]
          hora?: string | null
          id?: string
          num_usuarios?: number | null
          observaciones?: string | null
          ph?: number | null
          piscina?: string
          project_id: string
          registrado_por?: string | null
          sal?: number | null
          temperatura?: number | null
          tipo?: string
          turbiedad?: string
        }
        Update: {
          acido_cianurico?: number | null
          alcalinidad_total?: number | null
          area_id?: string | null
          bromo?: number | null
          cloro?: number | null
          cloro_total?: number | null
          cobre?: number | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          dureza_total?: number | null
          estado?: string
          fecha?: string
          fotos_area?: string[]
          fotos_muestra?: string[]
          fotos_resultado?: string[]
          hora?: string | null
          id?: string
          num_usuarios?: number | null
          observaciones?: string | null
          ph?: number | null
          piscina?: string
          project_id?: string
          registrado_por?: string | null
          sal?: number | null
          temperatura?: number | null
          tipo?: string
          turbiedad?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_piscina_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_piscina_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_piscina_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "control_piscina_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "piscina_area_tenant_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      control_plagas: {
        Row: {
          areas: string[]
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          empresa: string | null
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          observaciones: string | null
          productos: string | null
          project_id: string
          proxima_visita: string | null
          resultado: string
          tecnico: string | null
          tipo: string
        }
        Insert: {
          areas?: string[]
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa?: string | null
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          productos?: string | null
          project_id: string
          proxima_visita?: string | null
          resultado?: string
          tecnico?: string | null
          tipo?: string
        }
        Update: {
          areas?: string[]
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa?: string | null
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          productos?: string | null
          project_id?: string
          proxima_visita?: string | null
          resultado?: string
          tecnico?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_plagas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_plagas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_plagas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "control_plagas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      control_sistema_incendio: {
        Row: {
          area_id: string | null
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          empresa_servicio: string | null
          fecha: string
          fecha_vencimiento: string | null
          fotos: string[]
          id: string
          identificador: string
          observaciones: string | null
          project_id: string
          proveedor_id: string | null
          proxima_inspeccion: string | null
          resultado: string
          tecnico: string | null
          tipo_inspeccion: string
          tipo_sistema: string
          ubicacion: string
        }
        Insert: {
          area_id?: string | null
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          fecha?: string
          fecha_vencimiento?: string | null
          fotos?: string[]
          id?: string
          identificador: string
          observaciones?: string | null
          project_id: string
          proveedor_id: string | null
          proxima_inspeccion?: string | null
          resultado?: string
          tecnico?: string | null
          tipo_inspeccion?: string
          tipo_sistema?: string
          ubicacion: string
        }
        Update: {
          area_id?: string | null
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          fecha?: string
          fecha_vencimiento?: string | null
          fotos?: string[]
          id?: string
          identificador?: string
          observaciones?: string | null
          project_id?: string
          proveedor_id?: string | null
          proxima_inspeccion?: string | null
          resultado?: string
          tecnico?: string | null
          tipo_inspeccion?: string
          tipo_sistema?: string
          ubicacion?: string
        }
        Relationships: [
          {
            foreignKeyName: "control_sistema_incendio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_sistema_incendio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "control_sistema_incendio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "control_sistema_incendio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incendio_area_tenant_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      convenios_cuota_cond: {
        Row: {
          aprobado_por: string | null
          company_id: string
          created_at: string
          cuotas_pagadas: number
          descripcion: string
          dia_pago: number
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          monto_cuota: number
          monto_total: number
          notas: string | null
          num_cuotas: number
          project_id: string
          unidad_id: string
        }
        Insert: {
          aprobado_por?: string | null
          company_id: string
          created_at?: string
          cuotas_pagadas?: number
          descripcion: string
          dia_pago?: number
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          id?: string
          monto_cuota: number
          monto_total: number
          notas?: string | null
          num_cuotas?: number
          project_id: string
          unidad_id: string
        }
        Update: {
          aprobado_por?: string | null
          company_id?: string
          created_at?: string
          cuotas_pagadas?: number
          descripcion?: string
          dia_pago?: number
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          monto_cuota?: number
          monto_total?: number
          notas?: string | null
          num_cuotas?: number
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "convenios_cuota_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_cuota_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_cuota_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "convenios_cuota_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_cuota_cond_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      convenios_pago: {
        Row: {
          cliente_id: string
          company_id: string | null
          created_at: string | null
          created_by: string | null
          cuotas: Json | null
          cuotas_pactadas: number | null
          descripcion: string | null
          estado: string
          fecha_inicio: string
          fecha_vencimiento: string | null
          id: string
          monto_pagado: number
          monto_total: number
          notas: string | null
          numero_convenio: string
          project_id: string | null
          registro_ids: Json | null
          updated_at: string | null
        }
        Insert: {
          cliente_id: string
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cuotas?: Json | null
          cuotas_pactadas?: number | null
          descripcion?: string | null
          estado?: string
          fecha_inicio?: string
          fecha_vencimiento?: string | null
          id?: string
          monto_pagado?: number
          monto_total: number
          notas?: string | null
          numero_convenio: string
          project_id?: string | null
          registro_ids?: Json | null
          updated_at?: string | null
        }
        Update: {
          cliente_id?: string
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cuotas?: Json | null
          cuotas_pactadas?: number | null
          descripcion?: string | null
          estado?: string
          fecha_inicio?: string
          fecha_vencimiento?: string | null
          id?: string
          monto_pagado?: number
          monto_total?: number
          notas?: string | null
          numero_convenio?: string
          project_id?: string | null
          registro_ids?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "convenios_pago_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convenios_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "convenios_pago_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_access_rules: {
        Row: {
          can_assign: boolean
          can_respond: boolean
          can_view_all: boolean
          categories: string[] | null
          company_id: string
          created_at: string
          id: string
          role: string
          service_type: string
          updated_at: string
        }
        Insert: {
          can_assign?: boolean
          can_respond?: boolean
          can_view_all?: boolean
          categories?: string[] | null
          company_id: string
          created_at?: string
          id?: string
          role: string
          service_type?: string
          updated_at?: string
        }
        Update: {
          can_assign?: boolean
          can_respond?: boolean
          can_view_all?: boolean
          categories?: string[] | null
          company_id?: string
          created_at?: string
          id?: string
          role?: string
          service_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversation_assignments: {
        Row: {
          assigned_by_id: string
          assigned_by_name: string
          conversation_id: string
          created_at: string
          id: string
          seen_at: string | null
          user_id: string
          user_name: string
        }
        Insert: {
          assigned_by_id: string
          assigned_by_name: string
          conversation_id: string
          created_at?: string
          id?: string
          seen_at?: string | null
          user_id: string
          user_name: string
        }
        Update: {
          assigned_by_id?: string
          assigned_by_name?: string
          conversation_id?: string
          created_at?: string
          id?: string
          seen_at?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_assignments_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_messages: {
        Row: {
          attachment_name: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          body: string
          conversation_id: string
          created_at: string
          id: string
          is_internal_note: boolean
          read_at: string | null
          sender_id: string
          sender_name: string | null
          sender_type: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string
          conversation_id: string
          created_at?: string
          id?: string
          is_internal_note?: boolean
          read_at?: string | null
          sender_id: string
          sender_name?: string | null
          sender_type: string
        }
        Update: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_internal_note?: boolean
          read_at?: string | null
          sender_id?: string
          sender_name?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          assigned_name: string | null
          assigned_to: string | null
          category: string
          cliente_id: string | null
          cliente_nombre: string | null
          closed_at: string | null
          company_id: string
          created_at: string
          id: string
          is_internal: boolean
          priority: string
          project_id: string | null
          service_type: string
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          assigned_name?: string | null
          assigned_to?: string | null
          category?: string
          cliente_id?: string | null
          cliente_nombre?: string | null
          closed_at?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_internal?: boolean
          priority?: string
          project_id?: string | null
          service_type?: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          assigned_name?: string | null
          assigned_to?: string | null
          category?: string
          cliente_id?: string | null
          cliente_nombre?: string | null
          closed_at?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          priority?: string
          project_id?: string | null
          service_type?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      cuentas_bancarias: {
        Row: {
          activa: boolean
          banco: string
          company_id: string
          created_at: string
          cuenta_contable_id: string
          id: string
          moneda: string | null
          nombre: string
          notas: string | null
          numero_mascara: string | null
          project_id: string | null
          saldo_inicial: number
          saldo_inicial_fecha: string | null
          updated_at: string
        }
        Insert: {
          activa?: boolean
          banco: string
          company_id: string
          created_at?: string
          cuenta_contable_id: string
          id?: string
          moneda?: string | null
          nombre: string
          notas?: string | null
          numero_mascara?: string | null
          project_id?: string | null
          saldo_inicial?: number
          saldo_inicial_fecha?: string | null
          updated_at?: string
        }
        Update: {
          activa?: boolean
          banco?: string
          company_id?: string
          created_at?: string
          cuenta_contable_id?: string
          id?: string
          moneda?: string | null
          nombre?: string
          notas?: string | null
          numero_mascara?: string | null
          project_id?: string | null
          saldo_inicial?: number
          saldo_inicial_fecha?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuentas_bancarias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuentas_bancarias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuentas_bancarias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cuentas_bancarias_cuenta_contable_id_fkey"
            columns: ["cuenta_contable_id"]
            isOneToOne: true
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuentas_bancarias_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cuota_recordatorios_log: {
        Row: {
          company_id: string | null
          created_at: string
          cuota_id: string
          hito: string
          id: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          cuota_id: string
          hito: string
          id?: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          cuota_id?: string
          hito?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuota_recordatorios_log_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
        ]
      }
      cuotas_condominio: {
        Row: {
          anulada_at: string | null
          company_id: string
          comprobante_url: string | null
          concepto: string
          created_at: string
          created_by: string | null
          cuota_estado: string | null
          deleted_at: string | null
          deleted_by: string | null
          emitida_at: string | null
          estado: string
          fecha_pago: string | null
          fecha_vencimiento: string | null
          id: string
          metodo_pago: string | null
          monto: number
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          pagada_at: string | null
          pago_id: string | null
          periodo: string
          project_id: string
          referencia_pago: string | null
          regla_mora_id: string | null
          responsable_cliente_id: string | null
          responsable_origen: string | null
          rol_responsable: string | null
          rubros_detalle: Json | null
          tipo_cargo: string | null
          total_a_pagar: number | null
          unidad_id: string | null
          vencida_at: string | null
        }
        Insert: {
          anulada_at?: string | null
          company_id: string
          comprobante_url?: string | null
          concepto?: string
          created_at?: string
          created_by?: string | null
          cuota_estado?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          emitida_at?: string | null
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          id?: string
          metodo_pago?: string | null
          monto: number
          mora_aplicada_at?: string | null
          mora_monto?: number | null
          notas?: string | null
          pagada_at?: string | null
          pago_id?: string | null
          periodo: string
          project_id: string
          referencia_pago?: string | null
          regla_mora_id?: string | null
          responsable_cliente_id?: string | null
          responsable_origen?: string | null
          rol_responsable?: string | null
          rubros_detalle?: Json | null
          tipo_cargo?: string | null
          total_a_pagar?: number | null
          unidad_id?: string | null
          vencida_at?: string | null
        }
        Update: {
          anulada_at?: string | null
          company_id?: string
          comprobante_url?: string | null
          concepto?: string
          created_at?: string
          created_by?: string | null
          cuota_estado?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          emitida_at?: string | null
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          id?: string
          metodo_pago?: string | null
          monto?: number
          mora_aplicada_at?: string | null
          mora_monto?: number | null
          notas?: string | null
          pagada_at?: string | null
          pago_id?: string | null
          periodo?: string
          project_id?: string
          referencia_pago?: string | null
          regla_mora_id?: string | null
          responsable_cliente_id?: string | null
          responsable_origen?: string | null
          rol_responsable?: string | null
          rubros_detalle?: Json | null
          tipo_cargo?: string | null
          total_a_pagar?: number | null
          unidad_id?: string | null
          vencida_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cuotas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cuotas_condominio_pago_id_fkey"
            columns: ["pago_id"]
            isOneToOne: false
            referencedRelation: "pagos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_condominio_regla_mora_id_fkey"
            columns: ["regla_mora_id"]
            isOneToOne: false
            referencedRelation: "reglas_mora_config"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      cuotas_plan_pago: {
        Row: {
          company_id: string
          comprobante: string | null
          created_at: string
          fecha_pago: string | null
          fecha_vencimiento: string
          id: string
          monto: number
          numero: number
          pagado: boolean
          plan_id: string
          project_id: string
        }
        Insert: {
          company_id: string
          comprobante?: string | null
          created_at?: string
          fecha_pago?: string | null
          fecha_vencimiento: string
          id?: string
          monto: number
          numero: number
          pagado?: boolean
          plan_id: string
          project_id: string
        }
        Update: {
          company_id?: string
          comprobante?: string | null
          created_at?: string
          fecha_pago?: string | null
          fecha_vencimiento?: string
          id?: string
          monto?: number
          numero?: number
          pagado?: boolean
          plan_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuotas_plan_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_plan_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_plan_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cuotas_plan_pago_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "planes_pago_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuotas_plan_pago_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dias_no_laborables: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          factor_recargo: number
          fecha: string
          id: string
          nombre: string
          notas: string | null
          paga_recargo: boolean
          project_id: string
          recurre_anual: boolean
          tipo: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          factor_recargo?: number
          fecha: string
          id?: string
          nombre: string
          notas?: string | null
          paga_recargo?: boolean
          project_id: string
          recurre_anual?: boolean
          tipo?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          factor_recargo?: number
          fecha?: string
          id?: string
          nombre?: string
          notas?: string | null
          paga_recargo?: boolean
          project_id?: string
          recurre_anual?: boolean
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "dias_no_laborables_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dias_no_laborables_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dias_no_laborables_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "dias_no_laborables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_condominio: {
        Row: {
          categoria: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          id: string
          project_id: string
          subido_por: string | null
          titulo: string
          url: string
          version: string | null
          vigente: boolean
          visibilidad: string
        }
        Insert: {
          categoria?: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          project_id: string
          subido_por?: string | null
          titulo: string
          url: string
          version?: string | null
          vigente?: boolean
          visibilidad?: string
        }
        Update: {
          categoria?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          project_id?: string
          subido_por?: string | null
          titulo?: string
          url?: string
          version?: string | null
          vigente?: boolean
          visibilidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "documentos_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_fiscales: {
        Row: {
          company_id: string
          costo_cents: number | null
          created_at: string
          error: string | null
          estado: string
          fecha_certificacion: string | null
          id: string
          numero: string | null
          numero_autorizacion: string | null
          proveedor: string | null
          regimen: string
          registro_id: string | null
          request_payload: Json | null
          response_payload: Json | null
          serie: string | null
          tipo: string
          updated_at: string
          uuid_fiscal: string | null
        }
        Insert: {
          company_id: string
          costo_cents?: number | null
          created_at?: string
          error?: string | null
          estado?: string
          fecha_certificacion?: string | null
          id?: string
          numero?: string | null
          numero_autorizacion?: string | null
          proveedor?: string | null
          regimen: string
          registro_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string | null
          tipo?: string
          updated_at?: string
          uuid_fiscal?: string | null
        }
        Update: {
          company_id?: string
          costo_cents?: number | null
          created_at?: string
          error?: string | null
          estado?: string
          fecha_certificacion?: string | null
          id?: string
          numero?: string | null
          numero_autorizacion?: string | null
          proveedor?: string | null
          regimen?: string
          registro_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          serie?: string | null
          tipo?: string
          updated_at?: string
          uuid_fiscal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentos_fiscales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_fiscales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_fiscales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "documentos_fiscales_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "registros"
            referencedColumns: ["id"]
          },
        ]
      }
      ejecuciones_limpieza: {
        Row: {
          anulada_en: string | null
          anulada_por: string | null
          company_id: string
          completada_en: string | null
          completada_por: string | null
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          foto_urls: Json
          id: string
          motivo_anulacion: string | null
          novedad: string | null
          observacion: string | null
          orden: number
          personal_id: string | null
          prioridad: string | null
          programacion_id: string
          project_id: string
          requiere_mantenimiento: boolean
          turno: string | null
        }
        Insert: {
          anulada_en?: string | null
          anulada_por?: string | null
          company_id: string
          completada_en?: string | null
          completada_por?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha: string
          foto_urls?: Json
          id?: string
          motivo_anulacion?: string | null
          novedad?: string | null
          observacion?: string | null
          orden?: number
          personal_id?: string | null
          prioridad?: string | null
          programacion_id: string
          project_id: string
          requiere_mantenimiento?: boolean
          turno?: string | null
        }
        Update: {
          anulada_en?: string | null
          anulada_por?: string | null
          company_id?: string
          completada_en?: string | null
          completada_por?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          foto_urls?: Json
          id?: string
          motivo_anulacion?: string | null
          novedad?: string | null
          observacion?: string | null
          orden?: number
          personal_id?: string | null
          prioridad?: string | null
          programacion_id?: string
          project_id?: string
          requiere_mantenimiento?: boolean
          turno?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ejecuciones_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ejecuciones_limpieza_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_limpieza_programacion_id_fkey"
            columns: ["programacion_id"]
            isOneToOne: false
            referencedRelation: "programacion_limpieza"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_limpieza_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ejecuciones_mantenimiento: {
        Row: {
          company_id: string
          costo_real: number | null
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          id: string
          observaciones: string | null
          plan_id: string
          realizado_por: string | null
        }
        Insert: {
          company_id: string
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha: string
          id?: string
          observaciones?: string | null
          plan_id: string
          realizado_por?: string | null
        }
        Update: {
          company_id?: string
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          id?: string
          observaciones?: string | null
          plan_id?: string
          realizado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ejecuciones_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ejecuciones_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ejecuciones_mantenimiento_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "planes_mantenimiento"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          bounce_reason: string | null
          bounced_at: string | null
          company_id: string | null
          error_message: string | null
          from_email: string | null
          gmail_message_id: string | null
          id: number
          is_superadmin: boolean
          opened_at: string | null
          sent_at: string
          status: string
          template_key: string
          to_email: string
          tracking_id: string | null
          triggered_by: string | null
        }
        Insert: {
          bounce_reason?: string | null
          bounced_at?: string | null
          company_id?: string | null
          error_message?: string | null
          from_email?: string | null
          gmail_message_id?: string | null
          id?: number
          is_superadmin?: boolean
          opened_at?: string | null
          sent_at?: string
          status: string
          template_key: string
          to_email: string
          tracking_id?: string | null
          triggered_by?: string | null
        }
        Update: {
          bounce_reason?: string | null
          bounced_at?: string | null
          company_id?: string | null
          error_message?: string | null
          from_email?: string | null
          gmail_message_id?: string | null
          id?: number
          is_superadmin?: boolean
          opened_at?: string | null
          sent_at?: string
          status?: string
          template_key?: string
          to_email?: string
          tracking_id?: string | null
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_send_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_send_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_send_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      email_send_queue: {
        Row: {
          attempts: number
          company_id: string | null
          created_at: string
          id: number
          is_superadmin: boolean
          last_error: string | null
          max_attempts: number
          next_attempt_at: string
          payload: Json
          status: string
          triggered_by: string | null
          updated_at: string
        }
        Insert: {
          attempts?: number
          company_id?: string | null
          created_at?: string
          id?: number
          is_superadmin?: boolean
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload: Json
          status?: string
          triggered_by?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          company_id?: string | null
          created_at?: string
          id?: number
          is_superadmin?: boolean
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload?: Json
          status?: string
          triggered_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_send_queue_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_send_queue_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_send_queue_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      email_templates: {
        Row: {
          company_id: string | null
          created_at: string
          html_body: string
          id: string
          is_active: boolean
          is_superadmin: boolean
          subject: string
          template_key: string
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          html_body: string
          id?: string
          is_active?: boolean
          is_superadmin?: boolean
          subject: string
          template_key: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          html_body?: string
          id?: string
          is_active?: boolean
          is_superadmin?: boolean
          subject?: string
          template_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      empresa: {
        Row: {
          created_at: string | null
          direccion: string | null
          id: string
          logo_url: string | null
          nit: string | null
          nombre: string
          telefono: string | null
        }
        Insert: {
          created_at?: string | null
          direccion?: string | null
          id?: string
          logo_url?: string | null
          nit?: string | null
          nombre: string
          telefono?: string | null
        }
        Update: {
          created_at?: string | null
          direccion?: string | null
          id?: string
          logo_url?: string | null
          nit?: string | null
          nombre?: string
          telefono?: string | null
        }
        Relationships: []
      }
      empresa_pagos_config: {
        Row: {
          company_id: string
          configured_at: string | null
          configured_by: string | null
          id: string
          provider: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          configured_at?: string | null
          configured_by?: string | null
          id?: string
          provider: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          configured_at?: string | null
          configured_by?: string | null
          id?: string
          provider?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_pagos_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_pagos_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_pagos_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      encuestas: {
        Row: {
          company_id: string
          created_at: string
          descripcion: string | null
          estado: string
          fecha_fin: string | null
          fecha_inicio: string | null
          id: string
          preguntas: Json
          project_id: string
          titulo: string
        }
        Insert: {
          company_id: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          preguntas?: Json
          project_id: string
          titulo: string
        }
        Update: {
          company_id?: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          preguntas?: Json
          project_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "encuestas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encuestas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encuestas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "encuestas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      entrega_unidades: {
        Row: {
          company_id: string
          condicion_general: string
          creado_por: string | null
          created_at: string
          fecha: string
          firmado_inquilino: boolean
          firmado_propietario: boolean
          id: string
          inquilino: string | null
          inventario_items: Json
          observaciones: string | null
          project_id: string
          propietario: string | null
          representante_admin: string | null
          tipo: string
          unidad_id: string
        }
        Insert: {
          company_id: string
          condicion_general?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado_inquilino?: boolean
          firmado_propietario?: boolean
          id?: string
          inquilino?: string | null
          inventario_items?: Json
          observaciones?: string | null
          project_id: string
          propietario?: string | null
          representante_admin?: string | null
          tipo?: string
          unidad_id: string
        }
        Update: {
          company_id?: string
          condicion_general?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado_inquilino?: boolean
          firmado_propietario?: boolean
          id?: string
          inquilino?: string | null
          inventario_items?: Json
          observaciones?: string | null
          project_id?: string
          propietario?: string | null
          representante_admin?: string | null
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entrega_unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "entrega_unidades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entrega_unidades_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      equipos_comunes: {
        Row: {
          cantidad: number
          categoria: string
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_compra: string | null
          foto_url: string | null
          id: string
          marca: string | null
          modelo: string | null
          nombre: string
          notas: string | null
          project_id: string
          proximo_mantenimiento: string | null
          serial: string | null
          ubicacion: string | null
          ultimo_mantenimiento: string | null
          valor_compra: number | null
          vida_util_anios: number | null
        }
        Insert: {
          cantidad?: number
          categoria?: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_compra?: string | null
          foto_url?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nombre: string
          notas?: string | null
          project_id: string
          proximo_mantenimiento?: string | null
          serial?: string | null
          ubicacion?: string | null
          ultimo_mantenimiento?: string | null
          valor_compra?: number | null
          vida_util_anios?: number | null
        }
        Update: {
          cantidad?: number
          categoria?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_compra?: string | null
          foto_url?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          nombre?: string
          notas?: string | null
          project_id?: string
          proximo_mantenimiento?: string | null
          serial?: string | null
          ubicacion?: string | null
          ultimo_mantenimiento?: string | null
          valor_compra?: number | null
          vida_util_anios?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "equipos_comunes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipos_comunes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipos_comunes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "equipos_comunes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      estacionamiento_visita: {
        Row: {
          autorizado_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          espacio: string
          hora_entrada: string
          hora_salida: string | null
          id: string
          notas: string | null
          placa: string
          project_id: string
          tipo_vehiculo: string
          unidad_visitada: string | null
          visitante_nombre: string | null
        }
        Insert: {
          autorizado_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          espacio: string
          hora_entrada?: string
          hora_salida?: string | null
          id?: string
          notas?: string | null
          placa: string
          project_id: string
          tipo_vehiculo?: string
          unidad_visitada?: string | null
          visitante_nombre?: string | null
        }
        Update: {
          autorizado_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          espacio?: string
          hora_entrada?: string
          hora_salida?: string | null
          id?: string
          notas?: string | null
          placa?: string
          project_id?: string
          tipo_vehiculo?: string
          unidad_visitada?: string | null
          visitante_nombre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estacionamiento_visita_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estacionamiento_visita_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estacionamiento_visita_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "estacionamiento_visita_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estacionamiento_visita_unidad_visitada_fkey"
            columns: ["unidad_visitada"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluaciones_proveedor: {
        Row: {
          calidad: number | null
          calificacion: number
          comentarios: string | null
          company_id: string
          created_at: string
          evaluado_por: string | null
          fecha: string
          id: string
          nombre_proveedor: string
          precio: number | null
          project_id: string
          proveedor_id: string | null
          puntualidad: number | null
        }
        Insert: {
          calidad?: number | null
          calificacion: number
          comentarios?: string | null
          company_id: string
          created_at?: string
          evaluado_por?: string | null
          fecha?: string
          id?: string
          nombre_proveedor: string
          precio?: number | null
          project_id: string
          proveedor_id?: string | null
          puntualidad?: number | null
        }
        Update: {
          calidad?: number | null
          calificacion?: number
          comentarios?: string | null
          company_id?: string
          created_at?: string
          evaluado_por?: string | null
          fecha?: string
          id?: string
          nombre_proveedor?: string
          precio?: number | null
          project_id?: string
          proveedor_id?: string | null
          puntualidad?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluaciones_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluaciones_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluaciones_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "evaluaciones_proveedor_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluaciones_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "contratos_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_calendario: {
        Row: {
          color: string
          company_id: string
          created_at: string
          created_by: string | null
          descripcion: string | null
          fecha_fin: string | null
          fecha_inicio: string
          frecuencia: string | null
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          project_id: string
          recurrente: boolean
          tipo: string
          titulo: string
          todo_el_dia: boolean
        }
        Insert: {
          color?: string
          company_id: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio: string
          frecuencia?: string | null
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          project_id: string
          recurrente?: boolean
          tipo?: string
          titulo: string
          todo_el_dia?: boolean
        }
        Update: {
          color?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string
          frecuencia?: string | null
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          project_id?: string
          recurrente?: boolean
          tipo?: string
          titulo?: string
          todo_el_dia?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "eventos_calendario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_calendario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_calendario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "eventos_calendario_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_calendario_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_comunidad: {
        Row: {
          asistentes_real: number | null
          capacidad_max: number | null
          company_id: string
          costo_estimado: number | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          lugar: string | null
          project_id: string
          tipo: string
          titulo: string
        }
        Insert: {
          asistentes_real?: number | null
          capacidad_max?: number | null
          company_id: string
          costo_estimado?: number | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          project_id: string
          tipo?: string
          titulo: string
        }
        Update: {
          asistentes_real?: number | null
          capacidad_max?: number | null
          company_id?: string
          costo_estimado?: number | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          lugar?: string | null
          project_id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_comunidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "eventos_comunidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      excepciones_turno: {
        Row: {
          asignacion_id: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          fecha: string
          id: string
          motivo: string | null
          personal_id: string
          project_id: string
        }
        Insert: {
          asignacion_id?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          fecha: string
          id?: string
          motivo?: string | null
          personal_id: string
          project_id: string
        }
        Update: {
          asignacion_id?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          motivo?: string | null
          personal_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "excepciones_turno_asignacion_fk"
            columns: ["asignacion_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "asignaciones_turno"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "excepciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "excepciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "excepciones_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "excepciones_turno_personal_fk"
            columns: ["personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "excepciones_turno_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      factura_proveedor_lineas: {
        Row: {
          cantidad: number
          company_id: string
          created_at: string
          cuenta_id: string | null
          descripcion: string
          factura_id: string
          id: string
          iva_monto: number
          linea: number
          orden_compra_linea_id: string | null
          precio_unitario: number
          total: number
          updated_at: string
        }
        Insert: {
          cantidad: number
          company_id: string
          created_at?: string
          cuenta_id?: string | null
          descripcion: string
          factura_id: string
          id?: string
          iva_monto?: number
          linea?: number
          orden_compra_linea_id?: string | null
          precio_unitario: number
          total?: number
          updated_at?: string
        }
        Update: {
          cantidad?: number
          company_id?: string
          created_at?: string
          cuenta_id?: string | null
          descripcion?: string
          factura_id?: string
          id?: string
          iva_monto?: number
          linea?: number
          orden_compra_linea_id?: string | null
          precio_unitario?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "factura_proveedor_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factura_proveedor_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factura_proveedor_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "factura_proveedor_lineas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factura_proveedor_lineas_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas_proveedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factura_proveedor_lineas_orden_compra_linea_id_fkey"
            columns: ["orden_compra_linea_id"]
            isOneToOne: false
            referencedRelation: "orden_compra_lineas"
            referencedColumns: ["id"]
          },
        ]
      }
      facturas_energia: {
        Row: {
          archivo_factura_url: string | null
          company_id: string
          creado_por: string | null
          created_at: string | null
          estado: string
          fecha_emision: string | null
          fecha_pago: string | null
          fuente_energia_id: string
          id: string
          kw_demanda_max: number | null
          kwh_consumidos: number
          kwh_exportados: number
          kwh_generados: number
          moneda: string
          monto_alumbrado: number
          monto_cargo_fijo: number
          monto_credito_exportacion: number
          monto_energia: number
          monto_iva: number
          monto_otros: number
          monto_potencia: number
          monto_total: number
          notas: string | null
          numero_factura: string | null
          periodo_fin: string
          periodo_inicio: string
          project_id: string
          proveedor_id: string | null
          tarifa_id: string | null
          updated_at: string | null
        }
        Insert: {
          archivo_factura_url?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string | null
          estado?: string
          fecha_emision?: string | null
          fecha_pago?: string | null
          fuente_energia_id: string
          id?: string
          kw_demanda_max?: number | null
          kwh_consumidos?: number
          kwh_exportados?: number
          kwh_generados?: number
          moneda?: string
          monto_alumbrado?: number
          monto_cargo_fijo?: number
          monto_credito_exportacion?: number
          monto_energia?: number
          monto_iva?: number
          monto_otros?: number
          monto_potencia?: number
          monto_total?: number
          notas?: string | null
          numero_factura?: string | null
          periodo_fin: string
          periodo_inicio: string
          project_id: string
          proveedor_id?: string | null
          tarifa_id?: string | null
          updated_at?: string | null
        }
        Update: {
          archivo_factura_url?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string | null
          estado?: string
          fecha_emision?: string | null
          fecha_pago?: string | null
          fuente_energia_id?: string
          id?: string
          kw_demanda_max?: number | null
          kwh_consumidos?: number
          kwh_exportados?: number
          kwh_generados?: number
          moneda?: string
          monto_alumbrado?: number
          monto_cargo_fijo?: number
          monto_credito_exportacion?: number
          monto_energia?: number
          monto_iva?: number
          monto_otros?: number
          monto_potencia?: number
          monto_total?: number
          notas?: string | null
          numero_factura?: string | null
          periodo_fin?: string
          periodo_inicio?: string
          project_id?: string
          proveedor_id?: string | null
          tarifa_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "facturas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "facturas_energia_fuente_energia_id_fkey"
            columns: ["fuente_energia_id"]
            isOneToOne: false
            referencedRelation: "fuentes_energia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_energia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_energia_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores_energia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_energia_tarifa_id_fkey"
            columns: ["tarifa_id"]
            isOneToOne: false
            referencedRelation: "tarifas_energia"
            referencedColumns: ["id"]
          },
        ]
      }
      facturas_proveedor: {
        Row: {
          aprobada_at: string | null
          aprobada_por: string | null
          categoria: string
          company_id: string
          concepto: string
          created_at: string
          created_by: string | null
          estado: string
          fecha_emision: string
          fecha_vencimiento: string | null
          id: string
          iva_monto: number
          match_forzado_por: string | null
          match_justificacion: string | null
          moneda: string | null
          monto_pagado: number
          monto_total: number
          notas: string | null
          numero_factura: string | null
          orden_compra_id: string | null
          project_id: string | null
          proveedor_id: string
          updated_at: string
        }
        Insert: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          categoria?: string
          company_id: string
          concepto: string
          created_at?: string
          created_by?: string | null
          estado?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          iva_monto?: number
          match_forzado_por?: string | null
          match_justificacion?: string | null
          moneda?: string | null
          monto_pagado?: number
          monto_total: number
          notas?: string | null
          numero_factura?: string | null
          orden_compra_id?: string | null
          project_id?: string | null
          proveedor_id: string
          updated_at?: string
        }
        Update: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          categoria?: string
          company_id?: string
          concepto?: string
          created_at?: string
          created_by?: string | null
          estado?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          iva_monto?: number
          match_forzado_por?: string | null
          match_justificacion?: string | null
          moneda?: string | null
          monto_pagado?: number
          monto_total?: number
          notas?: string | null
          numero_factura?: string | null
          orden_compra_id?: string | null
          project_id?: string | null
          proveedor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facturas_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_proveedor_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "facturas_proveedor_orden_compra_id_fkey"
            columns: ["orden_compra_id"]
            isOneToOne: false
            referencedRelation: "ordenes_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_proveedor_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_proveedor_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      firmas_digitales: {
        Row: {
          company_id: string
          created_at: string
          documento_tipo: string
          documento_titulo: string
          estado: string
          fecha_firma: string | null
          fecha_vencimiento: string | null
          firmante_email: string | null
          firmante_nombre: string | null
          id: string
          notas: string | null
          project_id: string
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          documento_tipo?: string
          documento_titulo: string
          estado?: string
          fecha_firma?: string | null
          fecha_vencimiento?: string | null
          firmante_email?: string | null
          firmante_nombre?: string | null
          id?: string
          notas?: string | null
          project_id: string
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          documento_tipo?: string
          documento_titulo?: string
          estado?: string
          fecha_firma?: string | null
          fecha_vencimiento?: string | null
          firmante_email?: string | null
          firmante_nombre?: string | null
          id?: string
          notas?: string | null
          project_id?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "firmas_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "firmas_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "firmas_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "firmas_digitales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "firmas_digitales_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      fiscal_pac_secrets: {
        Row: {
          company_id: string
          created_at: string
          credenciales: Json
          estado_conexion: string
          estado_mensaje: string | null
          estado_probado_en: string | null
          id: string
          project_id: string | null
          proveedor: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          credenciales?: Json
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          project_id?: string | null
          proveedor?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          credenciales?: Json
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          project_id?: string | null
          proveedor?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiscal_pac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_pac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiscal_pac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "fiscal_pac_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      flujo_aprobacion_cond: {
        Row: {
          aprobado_por: string | null
          comentario_resolucion: string | null
          company_id: string
          created_at: string
          descripcion: string | null
          estado: string
          fecha_resolucion: string | null
          fecha_solicitud: string
          id: string
          monto: number | null
          project_id: string
          solicitado_por: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          aprobado_por?: string | null
          comentario_resolucion?: string | null
          company_id: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_resolucion?: string | null
          fecha_solicitud?: string
          id?: string
          monto?: number | null
          project_id: string
          solicitado_por?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          aprobado_por?: string | null
          comentario_resolucion?: string | null
          company_id?: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_resolucion?: string | null
          fecha_solicitud?: string
          id?: string
          monto?: number | null
          project_id?: string
          solicitado_por?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "flujo_aprobacion_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flujo_aprobacion_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flujo_aprobacion_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "flujo_aprobacion_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fondo_reserva: {
        Row: {
          company_id: string
          concepto: string
          created_at: string
          fecha: string
          id: string
          monto: number
          notas: string | null
          project_id: string
          referencia: string | null
          tipo: string
        }
        Insert: {
          company_id: string
          concepto: string
          created_at?: string
          fecha?: string
          id?: string
          monto: number
          notas?: string | null
          project_id: string
          referencia?: string | null
          tipo: string
        }
        Update: {
          company_id?: string
          concepto?: string
          created_at?: string
          fecha?: string
          id?: string
          monto?: number
          notas?: string | null
          project_id?: string
          referencia?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fondo_reserva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fondo_reserva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fondo_reserva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "fondo_reserva_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fondo_reserva_condominio: {
        Row: {
          aprobado_por: string | null
          company_id: string
          concepto: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          estado: string
          fecha: string
          id: string
          justificacion: string | null
          monto: number
          notas: string | null
          project_id: string
          tipo: string
        }
        Insert: {
          aprobado_por?: string | null
          company_id: string
          concepto: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          estado?: string
          fecha?: string
          id?: string
          justificacion?: string | null
          monto: number
          notas?: string | null
          project_id: string
          tipo?: string
        }
        Update: {
          aprobado_por?: string | null
          company_id?: string
          concepto?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          estado?: string
          fecha?: string
          id?: string
          justificacion?: string | null
          monto?: number
          notas?: string | null
          project_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fondo_reserva_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fondo_reserva_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fondo_reserva_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "fondo_reserva_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      fuentes_agua: {
        Row: {
          activo: boolean | null
          company_id: string | null
          creado_por: string | null
          created_at: string | null
          descripcion: string | null
          frecuencia_muestreo_dias: number | null
          id: string
          identificador: string
          nombre: string
          tipo_agua: string
        }
        Insert: {
          activo?: boolean | null
          company_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          frecuencia_muestreo_dias?: number | null
          id?: string
          identificador: string
          nombre: string
          tipo_agua: string
        }
        Update: {
          activo?: boolean | null
          company_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          frecuencia_muestreo_dias?: number | null
          id?: string
          identificador?: string
          nombre?: string
          tipo_agua?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuentes_agua_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_agua_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_agua_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      fuentes_energia: {
        Row: {
          activo: boolean
          capacidad_solar_kwp: number | null
          company_id: string
          created_at: string | null
          fuente_agua_id: string | null
          id: string
          modo_suministro: string
          nombre: string
          numero_cuenta: string | null
          numero_medidor: string | null
          potencia_contratada_kw: number | null
          project_id: string
          proveedor_id: string | null
          tarifa_id: string | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean
          capacidad_solar_kwp?: number | null
          company_id: string
          created_at?: string | null
          fuente_agua_id?: string | null
          id?: string
          modo_suministro: string
          nombre: string
          numero_cuenta?: string | null
          numero_medidor?: string | null
          potencia_contratada_kw?: number | null
          project_id: string
          proveedor_id?: string | null
          tarifa_id?: string | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean
          capacidad_solar_kwp?: number | null
          company_id?: string
          created_at?: string | null
          fuente_agua_id?: string | null
          id?: string
          modo_suministro?: string
          nombre?: string
          numero_cuenta?: string | null
          numero_medidor?: string | null
          potencia_contratada_kw?: number | null
          project_id?: string
          proveedor_id?: string | null
          tarifa_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fuentes_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "fuentes_energia_fuente_agua_id_fkey"
            columns: ["fuente_agua_id"]
            isOneToOne: false
            referencedRelation: "fuentes_agua"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_energia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_energia_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores_energia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fuentes_energia_tarifa_id_fkey"
            columns: ["tarifa_id"]
            isOneToOne: false
            referencedRelation: "tarifas_energia"
            referencedColumns: ["id"]
          },
        ]
      }
      garantias_equipo: {
        Row: {
          area: string | null
          company_id: string
          contacto_soporte: string | null
          creado_por: string | null
          created_at: string
          equipo: string
          estado: string
          fecha_compra: string | null
          fecha_vencimiento: string | null
          id: string
          monto_compra: number | null
          notas: string | null
          numero_serie: string | null
          project_id: string
          proveedor: string | null
        }
        Insert: {
          area?: string | null
          company_id: string
          contacto_soporte?: string | null
          creado_por?: string | null
          created_at?: string
          equipo: string
          estado?: string
          fecha_compra?: string | null
          fecha_vencimiento?: string | null
          id?: string
          monto_compra?: number | null
          notas?: string | null
          numero_serie?: string | null
          project_id: string
          proveedor?: string | null
        }
        Update: {
          area?: string | null
          company_id?: string
          contacto_soporte?: string | null
          creado_por?: string | null
          created_at?: string
          equipo?: string
          estado?: string
          fecha_compra?: string | null
          fecha_vencimiento?: string | null
          id?: string
          monto_compra?: number | null
          notas?: string | null
          numero_serie?: string | null
          project_id?: string
          proveedor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garantias_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garantias_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garantias_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "garantias_equipo_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      gastos_condominio: {
        Row: {
          categoria: string
          company_id: string
          comprobante_num: string | null
          concepto: string
          creado_por: string | null
          created_at: string
          estado: string
          factura_id: string | null
          fecha: string
          id: string
          metodo_pago: string | null
          monto: number
          notas: string | null
          project_id: string
          proveedor_id: string | null
          proveedor_nombre: string | null
        }
        Insert: {
          categoria?: string
          company_id: string
          comprobante_num?: string | null
          concepto: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          factura_id?: string | null
          fecha: string
          id?: string
          metodo_pago?: string | null
          monto: number
          notas?: string | null
          project_id: string
          proveedor_id?: string | null
          proveedor_nombre?: string | null
        }
        Update: {
          categoria?: string
          company_id?: string
          comprobante_num?: string | null
          concepto?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          factura_id?: string | null
          fecha?: string
          id?: string
          metodo_pago?: string | null
          monto?: number
          notas?: string | null
          project_id?: string
          proveedor_id?: string | null
          proveedor_nombre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gastos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "gastos_condominio_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas_proveedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_condominio_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      generacion_cuotas_log: {
        Row: {
          company_id: string
          concepto: string
          created_at: string
          fecha_vencimiento: string
          id: string
          metodo_calculo: string | null
          monto_unitario: number
          periodo: string
          project_id: string
          rubros: Json | null
          unidades_generadas: number
        }
        Insert: {
          company_id: string
          concepto: string
          created_at?: string
          fecha_vencimiento: string
          id?: string
          metodo_calculo?: string | null
          monto_unitario: number
          periodo: string
          project_id: string
          rubros?: Json | null
          unidades_generadas?: number
        }
        Update: {
          company_id?: string
          concepto?: string
          created_at?: string
          fecha_vencimiento?: string
          id?: string
          metodo_calculo?: string | null
          monto_unitario?: number
          periodo?: string
          project_id?: string
          rubros?: Json | null
          unidades_generadas?: number
        }
        Relationships: [
          {
            foreignKeyName: "generacion_cuotas_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generacion_cuotas_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generacion_cuotas_log_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "generacion_cuotas_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      gestion_cobranza: {
        Row: {
          company_id: string
          contactos: Json
          created_at: string
          estado: string
          etapa: string
          fecha_inicio: string
          fecha_resolucion: string | null
          id: string
          monto_adeudado: number
          monto_pagado: number
          observaciones: string | null
          project_id: string
          responsable: string
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          contactos?: Json
          created_at?: string
          estado?: string
          etapa?: string
          fecha_inicio?: string
          fecha_resolucion?: string | null
          id?: string
          monto_adeudado?: number
          monto_pagado?: number
          observaciones?: string | null
          project_id: string
          responsable: string
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          contactos?: Json
          created_at?: string
          estado?: string
          etapa?: string
          fecha_inicio?: string
          fecha_resolucion?: string | null
          id?: string
          monto_adeudado?: number
          monto_pagado?: number
          observaciones?: string | null
          project_id?: string
          responsable?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gestion_cobranza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gestion_cobranza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gestion_cobranza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "gestion_cobranza_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gestion_cobranza_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      historial_residentes: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          email: string | null
          estado: string
          fecha_desde: string
          fecha_hasta: string | null
          id: string
          nombre_completo: string
          notas: string | null
          project_id: string
          telefono: string | null
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          email?: string | null
          estado?: string
          fecha_desde: string
          fecha_hasta?: string | null
          id?: string
          nombre_completo: string
          notas?: string | null
          project_id: string
          telefono?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          email?: string | null
          estado?: string
          fecha_desde?: string
          fecha_hasta?: string | null
          id?: string
          nombre_completo?: string
          notas?: string | null
          project_id?: string
          telefono?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historial_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "historial_residentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_residentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      historial_saldos_unidad: {
        Row: {
          cargos_periodo: number
          company_id: string
          created_at: string
          id: string
          num_cuotas_vencidas: number
          pagos_periodo: number
          periodo: string
          project_id: string
          saldo_anterior: number
          saldo_final: number
          unidad_id: string
        }
        Insert: {
          cargos_periodo?: number
          company_id: string
          created_at?: string
          id?: string
          num_cuotas_vencidas?: number
          pagos_periodo?: number
          periodo: string
          project_id: string
          saldo_anterior?: number
          saldo_final?: number
          unidad_id: string
        }
        Update: {
          cargos_periodo?: number
          company_id?: string
          created_at?: string
          id?: string
          num_cuotas_vencidas?: number
          pagos_periodo?: number
          periodo?: string
          project_id?: string
          saldo_anterior?: number
          saldo_final?: number
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "historial_saldos_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_saldos_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_saldos_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "historial_saldos_unidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_saldos_unidad_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      huespedes_str: {
        Row: {
          creado_por: string | null
          created_at: string
          es_menor: boolean
          fecha_nacimiento: string | null
          foto_documento_url: string | null
          foto_url: string | null
          id: string
          identificacion: string | null
          nombre: string
          reserva_str_id: string
          visitante_id: string | null
        }
        Insert: {
          creado_por?: string | null
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          nombre: string
          reserva_str_id: string
          visitante_id?: string | null
        }
        Update: {
          creado_por?: string | null
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          nombre?: string
          reserva_str_id?: string
          visitante_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "huespedes_str_reserva_str_id_fkey"
            columns: ["reserva_str_id"]
            isOneToOne: false
            referencedRelation: "reservas_str"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "huespedes_str_visitante_id_fkey"
            columns: ["visitante_id"]
            isOneToOne: false
            referencedRelation: "visitantes"
            referencedColumns: ["id"]
          },
        ]
      }
      incidencias_elevador: {
        Row: {
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          descripcion: string
          elevador: string
          empresa_servicio: string | null
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          observaciones: string | null
          project_id: string
          proveedor_id: string | null
          proxima_inspeccion: string | null
          tecnico: string | null
          tipo: string
        }
        Insert: {
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion: string
          elevador?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          project_id: string
          proveedor_id: string | null
          proxima_inspeccion?: string | null
          tecnico?: string | null
          tipo?: string
        }
        Update: {
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          elevador?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          observaciones?: string | null
          project_id?: string
          proveedor_id?: string | null
          proxima_inspeccion?: string | null
          tecnico?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidencias_elevador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidencias_elevador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidencias_elevador_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "incidencias_elevador_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      incidentes_seguridad: {
        Row: {
          area: string | null
          area_id: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          estado: string
          fecha: string
          hora: string | null
          id: string
          involucrados: string | null
          project_id: string
          reportado_por: string | null
          seguimiento: string | null
          tipo: string
        }
        Insert: {
          area?: string | null
          area_id?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          estado?: string
          fecha?: string
          hora?: string | null
          id?: string
          involucrados?: string | null
          project_id: string
          reportado_por?: string | null
          seguimiento?: string | null
          tipo?: string
        }
        Update: {
          area?: string | null
          area_id?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          estado?: string
          fecha?: string
          hora?: string | null
          id?: string
          involucrados?: string | null
          project_id?: string
          reportado_por?: string | null
          seguimiento?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidentes_area_tenant_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "incidentes_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidentes_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidentes_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "incidentes_seguridad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      informes_mensuales: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          cuotas_morosas: number
          cuotas_pagadas: number
          estado: string
          firmado_por: string | null
          id: string
          notas: string | null
          num_incidentes: number
          num_tickets: number
          num_visitantes: number
          periodo: string
          project_id: string
          tickets_resueltos: number
          total_cuotas: number
          total_gastos: number
          total_recaudado: number
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          cuotas_morosas?: number
          cuotas_pagadas?: number
          estado?: string
          firmado_por?: string | null
          id?: string
          notas?: string | null
          num_incidentes?: number
          num_tickets?: number
          num_visitantes?: number
          periodo: string
          project_id: string
          tickets_resueltos?: number
          total_cuotas?: number
          total_gastos?: number
          total_recaudado?: number
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          cuotas_morosas?: number
          cuotas_pagadas?: number
          estado?: string
          firmado_por?: string | null
          id?: string
          notas?: string | null
          num_incidentes?: number
          num_tickets?: number
          num_visitantes?: number
          periodo?: string
          project_id?: string
          tickets_resueltos?: number
          total_cuotas?: number
          total_gastos?: number
          total_recaudado?: number
        }
        Relationships: [
          {
            foreignKeyName: "informes_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "informes_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "informes_mensuales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "informes_mensuales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      infracciones_condominio: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          descargo: string | null
          descripcion: string
          estado: string
          fecha_infraccion: string
          fecha_limite_descargo: string | null
          foto_url: string | null
          id: string
          monto_multa: number | null
          project_id: string
          reportado_por: string | null
          resolucion: string | null
          tipo: string
          unidad_id: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          descargo?: string | null
          descripcion: string
          estado?: string
          fecha_infraccion?: string
          fecha_limite_descargo?: string | null
          foto_url?: string | null
          id?: string
          monto_multa?: number | null
          project_id: string
          reportado_por?: string | null
          resolucion?: string | null
          tipo?: string
          unidad_id: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descargo?: string | null
          descripcion?: string
          estado?: string
          fecha_infraccion?: string
          fecha_limite_descargo?: string | null
          foto_url?: string | null
          id?: string
          monto_multa?: number | null
          project_id?: string
          reportado_por?: string | null
          resolucion?: string | null
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "infracciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "infracciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "infracciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "infracciones_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "infracciones_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      inspecciones_normativas: {
        Row: {
          acciones_correctivas: string | null
          certificado_url: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          entidad_inspectora: string | null
          fecha: string
          fecha_proxima: string | null
          foto_url: string | null
          hallazgos: string | null
          id: string
          inspector_nombre: string | null
          notas: string | null
          project_id: string
          resultado: string
          tipo: string
        }
        Insert: {
          acciones_correctivas?: string | null
          certificado_url?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          entidad_inspectora?: string | null
          fecha: string
          fecha_proxima?: string | null
          foto_url?: string | null
          hallazgos?: string | null
          id?: string
          inspector_nombre?: string | null
          notas?: string | null
          project_id: string
          resultado?: string
          tipo?: string
        }
        Update: {
          acciones_correctivas?: string | null
          certificado_url?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          entidad_inspectora?: string | null
          fecha?: string
          fecha_proxima?: string | null
          foto_url?: string | null
          hallazgos?: string | null
          id?: string
          inspector_nombre?: string | null
          notas?: string | null
          project_id?: string
          resultado?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspecciones_normativas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspecciones_normativas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspecciones_normativas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "inspecciones_normativas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      inventario_condominio: {
        Row: {
          area_id: string | null
          cantidad: number
          cantidad_minima: number
          categoria: string
          company_id: string
          costo_unitario: number | null
          costo_renta_unidad: number | null
          prestable_con_costo: boolean
          creado_por: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_adquisicion: string | null
          fecha_vencimiento: string | null
          foto_url: string | null
          id: string
          nombre: string
          notas: string | null
          numero_serie: string | null
          project_id: string
          proveedor: string | null
          ubicacion: string | null
          unidad_medida: string
        }
        Insert: {
          area_id?: string | null
          cantidad?: number
          cantidad_minima?: number
          categoria?: string
          company_id: string
          costo_unitario?: number | null
          costo_renta_unidad?: number | null
          prestable_con_costo?: boolean
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_adquisicion?: string | null
          fecha_vencimiento?: string | null
          foto_url?: string | null
          id?: string
          nombre: string
          notas?: string | null
          numero_serie?: string | null
          project_id: string
          proveedor?: string | null
          ubicacion?: string | null
          unidad_medida?: string
        }
        Update: {
          area_id?: string | null
          cantidad?: number
          cantidad_minima?: number
          categoria?: string
          company_id?: string
          costo_unitario?: number | null
          costo_renta_unidad?: number | null
          prestable_con_costo?: boolean
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_adquisicion?: string | null
          fecha_vencimiento?: string | null
          foto_url?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          numero_serie?: string | null
          project_id?: string
          proveedor?: string | null
          ubicacion?: string | null
          unidad_medida?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventario_area_tenant_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "inventario_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventario_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "inventario_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_cents: number
          company_id: string
          country_billed: string | null
          created_at: string
          currency: string
          due_date: string | null
          id: string
          paid_at: string | null
          pdf_url: string | null
          period_end: string
          period_start: string
          status: string
          stripe_invoice_id: string | null
          subscription_id: string
          subtotal_cents: number | null
          tax_amount_cents: number | null
          tax_id: string | null
          tax_id_type: string | null
        }
        Insert: {
          amount_cents: number
          company_id: string
          country_billed?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end: string
          period_start: string
          status: string
          stripe_invoice_id?: string | null
          subscription_id: string
          subtotal_cents?: number | null
          tax_amount_cents?: number | null
          tax_id?: string | null
          tax_id_type?: string | null
        }
        Update: {
          amount_cents?: number
          company_id?: string
          country_billed?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end?: string
          period_start?: string
          status?: string
          stripe_invoice_id?: string | null
          subscription_id?: string
          subtotal_cents?: number | null
          tax_amount_cents?: number | null
          tax_id?: string | null
          tax_id_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      junta_directiva: {
        Row: {
          activo: boolean
          cargo: string
          company_id: string
          created_at: string
          email: string | null
          id: string
          nombre: string
          notas: string | null
          periodo_fin: string | null
          periodo_inicio: string
          project_id: string
          telefono: string | null
          unidad_id: string | null
        }
        Insert: {
          activo?: boolean
          cargo: string
          company_id: string
          created_at?: string
          email?: string | null
          id?: string
          nombre: string
          notas?: string | null
          periodo_fin?: string | null
          periodo_inicio: string
          project_id: string
          telefono?: string | null
          unidad_id?: string | null
        }
        Update: {
          activo?: boolean
          cargo?: string
          company_id?: string
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          periodo_fin?: string | null
          periodo_inicio?: string
          project_id?: string
          telefono?: string | null
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "junta_directiva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "junta_directiva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "junta_directiva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "junta_directiva_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "junta_directiva_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      lecturas_medidor_gas: {
        Row: {
          alerta_fuga: boolean
          area: string | null
          company_id: string
          consumo: number | null
          costo_total: number | null
          costo_unitario: number | null
          creado_por: string | null
          created_at: string
          fecha: string
          id: string
          lectura_actual: number
          lectura_anterior: number | null
          leido_por: string | null
          observaciones: string | null
          periodo: string | null
          project_id: string
          unidad_id: string | null
        }
        Insert: {
          alerta_fuga?: boolean
          area?: string | null
          company_id: string
          consumo?: number | null
          costo_total?: number | null
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          lectura_actual: number
          lectura_anterior?: number | null
          leido_por?: string | null
          observaciones?: string | null
          periodo?: string | null
          project_id: string
          unidad_id?: string | null
        }
        Update: {
          alerta_fuga?: boolean
          area?: string | null
          company_id?: string
          consumo?: number | null
          costo_total?: number | null
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          lectura_actual?: number
          lectura_anterior?: number | null
          leido_por?: string | null
          observaciones?: string | null
          periodo?: string | null
          project_id?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lecturas_medidor_gas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lecturas_medidor_gas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lecturas_medidor_gas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "lecturas_medidor_gas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lecturas_medidor_gas_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_acceptances: {
        Row: {
          accepted_at: string
          client_ip: string | null
          company_id: string | null
          doc_type: string
          id: string
          locale: string
          user_agent: string | null
          user_id: string
          version: string
        }
        Insert: {
          accepted_at?: string
          client_ip?: string | null
          company_id?: string | null
          doc_type: string
          id?: string
          locale?: string
          user_agent?: string | null
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          client_ip?: string | null
          company_id?: string | null
          doc_type?: string
          id?: string
          locale?: string
          user_agent?: string | null
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_acceptances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_acceptances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_acceptances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      legal_documents: {
        Row: {
          audience: string
          created_at: string
          doc_type: string
          id: string
          is_current: boolean
          locale: string
          published_at: string
          summary: string | null
          title: string
          url: string | null
          version: string
        }
        Insert: {
          audience?: string
          created_at?: string
          doc_type: string
          id?: string
          is_current?: boolean
          locale?: string
          published_at?: string
          summary?: string | null
          title: string
          url?: string | null
          version: string
        }
        Update: {
          audience?: string
          created_at?: string
          doc_type?: string
          id?: string
          is_current?: boolean
          locale?: string
          published_at?: string
          summary?: string | null
          title?: string
          url?: string | null
          version?: string
        }
        Relationships: []
      }
      libro_novedades: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          fecha: string
          firmado: boolean
          firmado_por: string | null
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          incidentes: Json
          novedades: string
          personal_id: string | null
          project_id: string
          responsable: string
          turno: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado?: boolean
          firmado_por?: string | null
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          incidentes?: Json
          novedades: string
          personal_id?: string | null
          project_id: string
          responsable: string
          turno?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          firmado?: boolean
          firmado_por?: string | null
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          incidentes?: Json
          novedades?: string
          personal_id?: string | null
          project_id?: string
          responsable?: string
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "libro_novedades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "libro_novedades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "libro_novedades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "libro_novedades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "libro_novedades_personal_fk"
            columns: ["personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      llamadas_atencion_personal: {
        Row: {
          acuse_en: string | null
          acuse_modo: string | null
          acuse_nombre: string | null
          acuse_por: string | null
          anulada_en: string | null
          anulada_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          dias_suspension: number | null
          emitido_en: string
          emitido_por: string | null
          emitido_por_nombre: string
          empleado_cargo: string | null
          empleado_nombre: string
          estado: string
          fecha_hechos: string
          firma_acuse_path: string | null
          firma_emisor_path: string
          fundamento: string | null
          id: string
          motivo: string
          motivo_anulacion: string | null
          notificado_en: string | null
          personal_id: string | null
          project_id: string
          tipo: string
          updated_at: string
        }
        Insert: {
          acuse_en?: string | null
          acuse_modo?: string | null
          acuse_nombre?: string | null
          acuse_por?: string | null
          anulada_en?: string | null
          anulada_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          dias_suspension?: number | null
          emitido_en?: string
          emitido_por?: string | null
          emitido_por_nombre?: string
          empleado_cargo?: string | null
          empleado_nombre?: string
          estado?: string
          fecha_hechos?: string
          firma_acuse_path?: string | null
          firma_emisor_path: string
          fundamento?: string | null
          id?: string
          motivo: string
          motivo_anulacion?: string | null
          notificado_en?: string | null
          personal_id?: string | null
          project_id: string
          tipo: string
          updated_at?: string
        }
        Update: {
          acuse_en?: string | null
          acuse_modo?: string | null
          acuse_nombre?: string | null
          acuse_por?: string | null
          anulada_en?: string | null
          anulada_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          dias_suspension?: number | null
          emitido_en?: string
          emitido_por?: string | null
          emitido_por_nombre?: string
          empleado_cargo?: string | null
          empleado_nombre?: string
          estado?: string
          fecha_hechos?: string
          firma_acuse_path?: string | null
          firma_emisor_path?: string
          fundamento?: string | null
          id?: string
          motivo?: string
          motivo_anulacion?: string | null
          notificado_en?: string | null
          personal_id?: string | null
          project_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "llamadas_atencion_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "llamadas_atencion_personal_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "llamadas_atencion_personal_fk"
            columns: ["personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      llaves_condominio: {
        Row: {
          cantidad: number
          codigo: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          deposito_pagado: boolean
          descripcion: string
          estado: string
          fecha_devolucion: string | null
          fecha_entrega: string | null
          id: string
          monto_deposito: number | null
          notas: string | null
          project_id: string
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          cantidad?: number
          codigo?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          deposito_pagado?: boolean
          descripcion: string
          estado?: string
          fecha_devolucion?: string | null
          fecha_entrega?: string | null
          id?: string
          monto_deposito?: number | null
          notas?: string | null
          project_id: string
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          cantidad?: number
          codigo?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          deposito_pagado?: boolean
          descripcion?: string
          estado?: string
          fecha_devolucion?: string | null
          fecha_entrega?: string | null
          id?: string
          monto_deposito?: number | null
          notas?: string | null
          project_id?: string
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "llaves_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "llaves_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "llaves_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "llaves_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "llaves_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      locales_comerciales: {
        Row: {
          area_m2: number | null
          company_id: string
          created_at: string
          cuota_cam: number | null
          estado: string
          fecha_fin: string | null
          fecha_inicio: string | null
          giro: string
          id: string
          inquilino_nombre: string | null
          inquilino_telefono: string | null
          notas: string | null
          numero_local: string
          piso: string | null
          porcentaje_cam: number | null
          project_id: string
          renta_base: number | null
        }
        Insert: {
          area_m2?: number | null
          company_id: string
          created_at?: string
          cuota_cam?: number | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          giro?: string
          id?: string
          inquilino_nombre?: string | null
          inquilino_telefono?: string | null
          notas?: string | null
          numero_local: string
          piso?: string | null
          porcentaje_cam?: number | null
          project_id: string
          renta_base?: number | null
        }
        Update: {
          area_m2?: number | null
          company_id?: string
          created_at?: string
          cuota_cam?: number | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          giro?: string
          id?: string
          inquilino_nombre?: string | null
          inquilino_telefono?: string | null
          notas?: string | null
          numero_local?: string
          piso?: string | null
          porcentaje_cam?: number | null
          project_id?: string
          renta_base?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "locales_comerciales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locales_comerciales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locales_comerciales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "locales_comerciales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mantenimiento_cisterna: {
        Row: {
          cisterna: string
          cloro_residual: number | null
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          empresa_servicio: string | null
          estado: string
          fecha: string
          id: string
          nivel_agua_pct: number | null
          observaciones: string | null
          ph: number | null
          project_id: string
          proveedor_id: string | null
          proxima_revision: string | null
          tecnico: string | null
          tipo: string
        }
        Insert: {
          cisterna?: string
          cloro_residual?: number | null
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          id?: string
          nivel_agua_pct?: number | null
          observaciones?: string | null
          ph?: number | null
          project_id: string
          proveedor_id: string | null
          proxima_revision?: string | null
          tecnico?: string | null
          tipo?: string
        }
        Update: {
          cisterna?: string
          cloro_residual?: number | null
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          empresa_servicio?: string | null
          estado?: string
          fecha?: string
          id?: string
          nivel_agua_pct?: number | null
          observaciones?: string | null
          ph?: number | null
          project_id?: string
          proveedor_id?: string | null
          proxima_revision?: string | null
          tecnico?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "mantenimiento_cisterna_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mantenimiento_cisterna_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mantenimiento_cisterna_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "mantenimiento_cisterna_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mantenimiento_jardineria: {
        Row: {
          areas: string[]
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          horas_trabajo: number | null
          id: string
          insumos: string | null
          observaciones: string | null
          project_id: string
          proveedor: string | null
          proveedor_id: string | null
          proxima_visita: string | null
          tipo: string
          trabajadores: number | null
        }
        Insert: {
          areas?: string[]
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          horas_trabajo?: number | null
          id?: string
          insumos?: string | null
          observaciones?: string | null
          project_id: string
          proveedor?: string | null
          proveedor_id?: string | null
          proxima_visita?: string | null
          tipo?: string
          trabajadores?: number | null
        }
        Update: {
          areas?: string[]
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          horas_trabajo?: number | null
          id?: string
          insumos?: string | null
          observaciones?: string | null
          project_id?: string
          proveedor?: string | null
          proveedor_id?: string | null
          proxima_visita?: string | null
          tipo?: string
          trabajadores?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mantenimiento_jardineria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mantenimiento_jardineria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mantenimiento_jardineria_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "mantenimiento_jardineria_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_residente_cond: {
        Row: {
          activo: boolean
          company_id: string
          contenido: string
          created_at: string
          id: string
          orden: number
          project_id: string
          seccion: string
          titulo: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          contenido: string
          created_at?: string
          id?: string
          orden?: number
          project_id: string
          seccion?: string
          titulo: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          contenido?: string
          created_at?: string
          id?: string
          orden?: number
          project_id?: string
          seccion?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_residente_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_residente_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_residente_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "manual_residente_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mascotas: {
        Row: {
          activo: boolean
          cliente_id: string | null
          color: string | null
          comentario_admin: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          documentos: Json
          especie: string
          estado: string
          esterilizada: boolean | null
          fecha_nacimiento: string | null
          fecha_resolucion: string | null
          fecha_solicitud: string | null
          fecha_ultima_desparasitacion: string | null
          fecha_ultima_vacuna: string | null
          foto_url: string | null
          id: string
          microchip: string | null
          nombre: string
          notas: string | null
          peso_kg: number | null
          project_id: string
          raza: string | null
          resuelto_por: string | null
          resuelto_por_user_id: string | null
          sexo: string | null
          tamano: string | null
          unidad_id: string
          vacunas: Json
          veterinario: string | null
          veterinario_telefono: string | null
        }
        Insert: {
          activo?: boolean
          cliente_id?: string | null
          color?: string | null
          comentario_admin?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          documentos?: Json
          especie?: string
          estado?: string
          esterilizada?: boolean | null
          fecha_nacimiento?: string | null
          fecha_resolucion?: string | null
          fecha_solicitud?: string | null
          fecha_ultima_desparasitacion?: string | null
          fecha_ultima_vacuna?: string | null
          foto_url?: string | null
          id?: string
          microchip?: string | null
          nombre: string
          notas?: string | null
          peso_kg?: number | null
          project_id: string
          raza?: string | null
          resuelto_por?: string | null
          resuelto_por_user_id?: string | null
          sexo?: string | null
          tamano?: string | null
          unidad_id: string
          vacunas?: Json
          veterinario?: string | null
          veterinario_telefono?: string | null
        }
        Update: {
          activo?: boolean
          cliente_id?: string | null
          color?: string | null
          comentario_admin?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          documentos?: Json
          especie?: string
          estado?: string
          esterilizada?: boolean | null
          fecha_nacimiento?: string | null
          fecha_resolucion?: string | null
          fecha_solicitud?: string | null
          fecha_ultima_desparasitacion?: string | null
          fecha_ultima_vacuna?: string | null
          foto_url?: string | null
          id?: string
          microchip?: string | null
          nombre?: string
          notas?: string | null
          peso_kg?: number | null
          project_id?: string
          raza?: string | null
          resuelto_por?: string | null
          resuelto_por_user_id?: string | null
          sexo?: string | null
          tamano?: string | null
          unidad_id?: string
          vacunas?: Json
          veterinario?: string | null
          veterinario_telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mascotas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascotas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascotas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascotas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "mascotas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mascotas_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      medidores_unidad: {
        Row: {
          activo: boolean
          company_id: string
          contador_id: string
          creado_por: string | null
          created_at: string
          id: string
          notas: string | null
          project_id: string
          unidad_id: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          contador_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          project_id: string
          unidad_id: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          contador_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medidores_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medidores_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medidores_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "medidores_unidad_contador_id_fkey"
            columns: ["contador_id"]
            isOneToOne: false
            referencedRelation: "contadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medidores_unidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medidores_unidad_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      memoria_labores: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          cuotas_cobradas: number | null
          estado: string
          id: string
          incidencias_atendidas: number | null
          logros: string | null
          pendientes: string | null
          periodo: string
          project_id: string
          publicado_por: string | null
          resumen: string | null
          tickets_resueltos: number | null
          tipo_periodo: string
          titulo: string
          visitantes_registrados: number | null
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          cuotas_cobradas?: number | null
          estado?: string
          id?: string
          incidencias_atendidas?: number | null
          logros?: string | null
          pendientes?: string | null
          periodo: string
          project_id: string
          publicado_por?: string | null
          resumen?: string | null
          tickets_resueltos?: number | null
          tipo_periodo?: string
          titulo: string
          visitantes_registrados?: number | null
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          cuotas_cobradas?: number | null
          estado?: string
          id?: string
          incidencias_atendidas?: number | null
          logros?: string | null
          pendientes?: string | null
          periodo?: string
          project_id?: string
          publicado_por?: string | null
          resumen?: string | null
          tickets_resueltos?: number | null
          tipo_periodo?: string
          titulo?: string
          visitantes_registrados?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "memoria_labores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memoria_labores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memoria_labores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "memoria_labores_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      mensajes_portal: {
        Row: {
          archivo_urls: Json
          asunto: string
          company_id: string
          created_at: string
          cuerpo: string
          estado: string
          foto_urls: Json
          id: string
          project_id: string
          respondido_en: string | null
          respuesta: string | null
          tipo: string
          unidad_id: string
        }
        Insert: {
          archivo_urls?: Json
          asunto: string
          company_id: string
          created_at?: string
          cuerpo: string
          estado?: string
          foto_urls?: Json
          id?: string
          project_id: string
          respondido_en?: string | null
          respuesta?: string | null
          tipo?: string
          unidad_id: string
        }
        Update: {
          archivo_urls?: Json
          asunto?: string
          company_id?: string
          created_at?: string
          cuerpo?: string
          estado?: string
          foto_urls?: Json
          id?: string
          project_id?: string
          respondido_en?: string | null
          respuesta?: string | null
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mensajes_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_portal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "mensajes_portal_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensajes_portal_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      movimientos_caja: {
        Row: {
          caja_id: string
          company_id: string
          comprobante: string | null
          concepto: string
          creado_por: string | null
          created_at: string
          fecha: string
          id: string
          monto: number
          project_id: string
          registrado_por: string | null
          tipo: string
        }
        Insert: {
          caja_id: string
          company_id: string
          comprobante?: string | null
          concepto: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          monto: number
          project_id: string
          registrado_por?: string | null
          tipo: string
        }
        Update: {
          caja_id?: string
          company_id?: string
          comprobante?: string | null
          concepto?: string
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          monto?: number
          project_id?: string
          registrado_por?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_caja_caja_id_fkey"
            columns: ["caja_id"]
            isOneToOne: false
            referencedRelation: "caja_chica"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_caja_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_caja_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_caja_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "movimientos_caja_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      movimientos_suministro: {
        Row: {
          area_destino: string | null
          cantidad: number
          company_id: string
          costo_unitario: number | null
          creado_por: string | null
          created_at: string
          fecha: string
          id: string
          motivo: string | null
          notas: string | null
          origen_id: string | null
          origen_tabla: string | null
          project_id: string
          realizado_por: string | null
          suministro_id: string
          tipo: string
        }
        Insert: {
          area_destino?: string | null
          cantidad: number
          company_id: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          motivo?: string | null
          notas?: string | null
          origen_id?: string | null
          origen_tabla?: string | null
          project_id: string
          realizado_por?: string | null
          suministro_id: string
          tipo?: string
        }
        Update: {
          area_destino?: string | null
          cantidad?: number
          company_id?: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          fecha?: string
          id?: string
          motivo?: string | null
          notas?: string | null
          origen_id?: string | null
          origen_tabla?: string | null
          project_id?: string
          realizado_por?: string | null
          suministro_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_suministro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_suministro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_suministro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "movimientos_suministro_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_suministro_suministro_id_fkey"
            columns: ["suministro_id"]
            isOneToOne: false
            referencedRelation: "suministros_condominio"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_admin: {
        Row: {
          autor: string | null
          borrador_paso: number | null
          categoria: string
          company_id: string
          contenido: string
          created_at: string
          documentos: string[]
          fecha_recordatorio: string | null
          fecha_reunion: string | null
          fijada: boolean
          firmas: Json
          fotos: string[]
          id: string
          participantes: Json
          prioridad: string
          project_id: string
          puntos: Json
          resuelta: boolean
          titulo: string
        }
        Insert: {
          autor?: string | null
          borrador_paso?: number | null
          categoria?: string
          company_id: string
          contenido?: string
          created_at?: string
          documentos?: string[]
          fecha_recordatorio?: string | null
          fecha_reunion?: string | null
          fijada?: boolean
          firmas?: Json
          fotos?: string[]
          id?: string
          participantes?: Json
          prioridad?: string
          project_id: string
          puntos?: Json
          resuelta?: boolean
          titulo: string
        }
        Update: {
          autor?: string | null
          borrador_paso?: number | null
          categoria?: string
          company_id?: string
          contenido?: string
          created_at?: string
          documentos?: string[]
          fecha_recordatorio?: string | null
          fecha_reunion?: string | null
          fijada?: boolean
          firmas?: Json
          fotos?: string[]
          id?: string
          participantes?: Json
          prioridad?: string
          project_id?: string
          puntos?: Json
          resuelta?: boolean
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notas_admin_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_admin_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_admin_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "notas_admin_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones_enviadas: {
        Row: {
          asunto: string | null
          canal: string
          cliente_id: string | null
          company_id: string
          contenido: string
          created_at: string
          destinatario: string
          enviado_por: string | null
          error_detalle: string | null
          estado: string
          fecha_envio: string
          id: string
          project_id: string | null
          unidad_id: string | null
        }
        Insert: {
          asunto?: string | null
          canal?: string
          cliente_id?: string | null
          company_id: string
          contenido: string
          created_at?: string
          destinatario: string
          enviado_por?: string | null
          error_detalle?: string | null
          estado?: string
          fecha_envio?: string
          id?: string
          project_id?: string | null
          unidad_id?: string | null
        }
        Update: {
          asunto?: string | null
          canal?: string
          cliente_id?: string | null
          company_id?: string
          contenido?: string
          created_at?: string
          destinatario?: string
          enviado_por?: string | null
          error_detalle?: string | null
          estado?: string
          fecha_envio?: string
          id?: string
          project_id?: string | null
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_enviadas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_enviadas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_enviadas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_enviadas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "notificaciones_enviadas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_enviadas_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_events: {
        Row: {
          created_at: string
          detail: Json
          event_type: string
          id: string
          outbox_id: string
        }
        Insert: {
          created_at?: string
          detail?: Json
          event_type: string
          id?: string
          outbox_id: string
        }
        Update: {
          created_at?: string
          detail?: Json
          event_type?: string
          id?: string
          outbox_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_events_outbox_id_fkey"
            columns: ["outbox_id"]
            isOneToOne: false
            referencedRelation: "notifications_outbox"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          channel: string
          company_id: string | null
          created_at: string
          enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          channel: string
          company_id?: string | null
          created_at?: string
          enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          company_id?: string | null
          created_at?: string
          enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      notification_templates: {
        Row: {
          body: string
          channel: string
          company_id: string | null
          created_at: string
          id: string
          is_active: boolean
          key: string
          locale: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          body: string
          channel: string
          company_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          key: string
          locale?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          company_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          key?: string
          locale?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      notifications_outbox: {
        Row: {
          attempts: number
          bounce_reason: string | null
          bounced_at: string | null
          channel: string
          company_id: string | null
          created_at: string
          delivered_at: string | null
          id: string
          last_error: string | null
          max_attempts: number
          payload: Json
          provider_message_id: string | null
          read_at: string | null
          recipient: string | null
          scheduled_at: string
          sent_at: string | null
          status: string
          suppressed_at: string | null
          template_key: string | null
          updated_at: string
        }
        Insert: {
          attempts?: number
          bounce_reason?: string | null
          bounced_at?: string | null
          channel: string
          company_id?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          last_error?: string | null
          max_attempts?: number
          payload?: Json
          provider_message_id?: string | null
          read_at?: string | null
          recipient?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          suppressed_at?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          bounce_reason?: string | null
          bounced_at?: string | null
          channel?: string
          company_id?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          last_error?: string | null
          max_attempts?: number
          payload?: Json
          provider_message_id?: string | null
          read_at?: string | null
          recipient?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          suppressed_at?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_outbox_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_outbox_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_outbox_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      novedades_seguridad: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          foto_url: string | null
          fotos: string[] | null
          id: string
          prioridad: string
          project_id: string
          reportado_por: string | null
          ronda_id: string | null
          tipo: string
          ubicacion: string | null
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          foto_url?: string | null
          fotos?: string[] | null
          id?: string
          prioridad?: string
          project_id: string
          reportado_por?: string | null
          ronda_id?: string | null
          tipo?: string
          ubicacion?: string | null
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          foto_url?: string | null
          fotos?: string[] | null
          id?: string
          prioridad?: string
          project_id?: string
          reportado_por?: string | null
          ronda_id?: string | null
          tipo?: string
          ubicacion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "novedades_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "novedades_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "novedades_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "novedades_seguridad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "novedades_seguridad_ronda_id_fkey"
            columns: ["ronda_id"]
            isOneToOne: false
            referencedRelation: "rondas_seguridad"
            referencedColumns: ["id"]
          },
        ]
      }
      objetos_perdidos: {
        Row: {
          almacenamiento_detalle: string | null
          area_almacenamiento_id: string | null
          area_encontrado_id: string | null
          company_id: string
          created_at: string
          custodio_nombre: string | null
          custodio_personal_id: string | null
          descripcion: string
          encontrado_por_contacto: string | null
          encontrado_por_nombre: string | null
          encontrado_por_personal_id: string | null
          encontrado_por_tipo: string | null
          entrega_documento: string | null
          entregado_en: string | null
          entregado_por: string | null
          entregado_por_nombre: string | null
          estado: string
          fecha_encontrado: string
          fecha_reclamo: string | null
          firma_entrega_path: string | null
          foto_url: string | null
          fotos: string[]
          id: string
          lugar_encontrado: string | null
          notas: string | null
          project_id: string
          reclamado_por: string | null
          registrado_por: string | null
        }
        Insert: {
          almacenamiento_detalle?: string | null
          area_almacenamiento_id?: string | null
          area_encontrado_id?: string | null
          company_id: string
          created_at?: string
          custodio_nombre?: string | null
          custodio_personal_id?: string | null
          descripcion: string
          encontrado_por_contacto?: string | null
          encontrado_por_nombre?: string | null
          encontrado_por_personal_id?: string | null
          encontrado_por_tipo?: string | null
          entrega_documento?: string | null
          entregado_en?: string | null
          entregado_por?: string | null
          entregado_por_nombre?: string | null
          estado?: string
          fecha_encontrado?: string
          fecha_reclamo?: string | null
          firma_entrega_path?: string | null
          foto_url?: string | null
          fotos?: string[]
          id?: string
          lugar_encontrado?: string | null
          notas?: string | null
          project_id: string
          reclamado_por?: string | null
          registrado_por?: string | null
        }
        Update: {
          almacenamiento_detalle?: string | null
          area_almacenamiento_id?: string | null
          area_encontrado_id?: string | null
          company_id?: string
          created_at?: string
          custodio_nombre?: string | null
          custodio_personal_id?: string | null
          descripcion?: string
          encontrado_por_contacto?: string | null
          encontrado_por_nombre?: string | null
          encontrado_por_personal_id?: string | null
          encontrado_por_tipo?: string | null
          entrega_documento?: string | null
          entregado_en?: string | null
          entregado_por?: string | null
          entregado_por_nombre?: string | null
          estado?: string
          fecha_encontrado?: string
          fecha_reclamo?: string | null
          firma_entrega_path?: string | null
          foto_url?: string | null
          fotos?: string[]
          id?: string
          lugar_encontrado?: string | null
          notas?: string | null
          project_id?: string
          reclamado_por?: string | null
          registrado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objetos_area_almacenamiento_tenant_fk"
            columns: ["area_almacenamiento_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "objetos_area_encontrado_tenant_fk"
            columns: ["area_encontrado_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "objetos_custodio_personal_fk"
            columns: ["custodio_personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "objetos_encontrado_por_personal_fk"
            columns: ["encontrado_por_personal_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "objetos_perdidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objetos_perdidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objetos_perdidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "objetos_perdidos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      obras_mejoras: {
        Row: {
          area: string | null
          company_id: string
          contratista: string | null
          creado_por: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_fin_estimada: string | null
          fecha_fin_real: string | null
          fecha_inicio: string | null
          id: string
          monto_contrato: number | null
          notas: string | null
          progreso: number
          project_id: string
          titulo: string
        }
        Insert: {
          area?: string | null
          company_id: string
          contratista?: string | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          fecha_inicio?: string | null
          id?: string
          monto_contrato?: number | null
          notas?: string | null
          progreso?: number
          project_id: string
          titulo: string
        }
        Update: {
          area?: string | null
          company_id?: string
          contratista?: string | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          fecha_inicio?: string | null
          id?: string
          monto_contrato?: number | null
          notas?: string | null
          progreso?: number
          project_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_mejoras_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obras_mejoras_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obras_mejoras_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "obras_mejoras_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_residentes: {
        Row: {
          accesos_configurados: boolean
          bienvenida_enviada: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          datos_registrados: boolean
          deposito_pagado: boolean
          estado: string
          fecha_ingreso: string
          id: string
          inspeccion_unidad: boolean
          llaves_entregadas: boolean
          nombre_residente: string
          notas: string | null
          project_id: string
          reglamento_firmado: boolean
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          accesos_configurados?: boolean
          bienvenida_enviada?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          datos_registrados?: boolean
          deposito_pagado?: boolean
          estado?: string
          fecha_ingreso: string
          id?: string
          inspeccion_unidad?: boolean
          llaves_entregadas?: boolean
          nombre_residente: string
          notas?: string | null
          project_id: string
          reglamento_firmado?: boolean
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          accesos_configurados?: boolean
          bienvenida_enviada?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          datos_registrados?: boolean
          deposito_pagado?: boolean
          estado?: string
          fecha_ingreso?: string
          id?: string
          inspeccion_unidad?: boolean
          llaves_entregadas?: boolean
          nombre_residente?: string
          notas?: string | null
          project_id?: string
          reglamento_firmado?: boolean
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "onboarding_residentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_residentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      orden_compra_lineas: {
        Row: {
          cantidad: number
          cantidad_facturada: number
          cantidad_recibida: number
          categoria: string
          company_id: string
          created_at: string
          cuenta_id: string | null
          descripcion: string
          destino_tipo: string
          id: string
          iva_monto: number
          linea: number
          notas: string | null
          orden_compra_id: string
          precio_unitario: number
          suministro_id: string | null
          total: number
          unidad: string
          updated_at: string
        }
        Insert: {
          cantidad: number
          cantidad_facturada?: number
          cantidad_recibida?: number
          categoria?: string
          company_id: string
          created_at?: string
          cuenta_id?: string | null
          descripcion: string
          destino_tipo?: string
          id?: string
          iva_monto?: number
          linea?: number
          notas?: string | null
          orden_compra_id: string
          precio_unitario: number
          suministro_id?: string | null
          total?: number
          unidad?: string
          updated_at?: string
        }
        Update: {
          cantidad?: number
          cantidad_facturada?: number
          cantidad_recibida?: number
          categoria?: string
          company_id?: string
          created_at?: string
          cuenta_id?: string | null
          descripcion?: string
          destino_tipo?: string
          id?: string
          iva_monto?: number
          linea?: number
          notas?: string | null
          orden_compra_id?: string
          precio_unitario?: number
          suministro_id?: string | null
          total?: number
          unidad?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orden_compra_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_compra_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_compra_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "orden_compra_lineas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_compra_lineas_orden_compra_id_fkey"
            columns: ["orden_compra_id"]
            isOneToOne: false
            referencedRelation: "ordenes_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_compra_lineas_suministro_id_fkey"
            columns: ["suministro_id"]
            isOneToOne: false
            referencedRelation: "suministros_condominio"
            referencedColumns: ["id"]
          },
        ]
      }
      ordenes_compra: {
        Row: {
          aprobada_at: string | null
          aprobada_por: string | null
          cerrada_at: string | null
          company_id: string
          concepto: string
          condiciones_pago: string | null
          correlativo: number
          created_at: string | null
          created_by: string | null
          descripcion: string | null
          dias_credito: number
          emitida_at: string | null
          estado: string
          fecha_entrega_esperada: string | null
          fecha_requerida: string | null
          id: string
          iva_monto: number
          moneda: string | null
          monto_estimado: number | null
          monto_real: number | null
          motivo_anulacion: string | null
          notas: string | null
          numero: string | null
          obra_id: string | null
          project_id: string | null
          proveedor_id: string | null
          proveedor_nombre: string
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          cerrada_at?: string | null
          company_id: string
          concepto: string
          condiciones_pago?: string | null
          correlativo?: number
          created_at?: string | null
          created_by?: string | null
          descripcion?: string | null
          dias_credito?: number
          emitida_at?: string | null
          estado?: string
          fecha_entrega_esperada?: string | null
          fecha_requerida?: string | null
          id?: string
          iva_monto?: number
          moneda?: string | null
          monto_estimado?: number | null
          monto_real?: number | null
          motivo_anulacion?: string | null
          notas?: string | null
          numero?: string | null
          obra_id?: string | null
          project_id?: string | null
          proveedor_id?: string | null
          proveedor_nombre: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          cerrada_at?: string | null
          company_id?: string
          concepto?: string
          condiciones_pago?: string | null
          correlativo?: number
          created_at?: string | null
          created_by?: string | null
          descripcion?: string | null
          dias_credito?: number
          emitida_at?: string | null
          estado?: string
          fecha_entrega_esperada?: string | null
          fecha_requerida?: string | null
          id?: string
          iva_monto?: number
          moneda?: string | null
          monto_estimado?: number | null
          monto_real?: number | null
          motivo_anulacion?: string | null
          notas?: string | null
          numero?: string | null
          obra_id?: string | null
          project_id?: string | null
          proveedor_id?: string | null
          proveedor_nombre?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ordenes_compra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_compra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_compra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ordenes_compra_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_compra_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_mejoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_compra_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_compra_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      ordenes_pago: {
        Row: {
          aprobada_at: string | null
          aprobada_por: string | null
          company_id: string
          contrasena_pago_id: string | null
          creado_por: string | null
          created_at: string
          estado: string
          factura_id: string | null
          fecha_pago: string | null
          id: string
          metodo_pago: string
          monto: number
          notas: string | null
          pagada_at: string | null
          project_id: string | null
          proveedor_id: string
          referencia: string | null
          solicitada_por: string | null
          updated_at: string
        }
        Insert: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          company_id: string
          contrasena_pago_id?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          factura_id?: string | null
          fecha_pago?: string | null
          id?: string
          metodo_pago?: string
          monto: number
          notas?: string | null
          pagada_at?: string | null
          project_id?: string | null
          proveedor_id: string
          referencia?: string | null
          solicitada_por?: string | null
          updated_at?: string
        }
        Update: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          company_id?: string
          contrasena_pago_id?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          factura_id?: string | null
          fecha_pago?: string | null
          id?: string
          metodo_pago?: string
          monto?: number
          notas?: string | null
          pagada_at?: string | null
          project_id?: string | null
          proveedor_id?: string
          referencia?: string | null
          solicitada_por?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ordenes_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_pago_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ordenes_pago_contrasena_pago_id_fkey"
            columns: ["contrasena_pago_id"]
            isOneToOne: false
            referencedRelation: "contrasenas_pago"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_pago_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas_proveedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_pago_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordenes_pago_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      padron_asamblea: {
        Row: {
          asamblea_id: string
          peso: number
          unidad_id: string
          unidad_nombre: string
        }
        Insert: {
          asamblea_id: string
          peso: number
          unidad_id: string
          unidad_nombre: string
        }
        Update: {
          asamblea_id?: string
          peso?: number
          unidad_id?: string
          unidad_nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "padron_asamblea_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "padron_asamblea_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos: {
        Row: {
          boleta_url: string | null
          cargo_adicional_id: string | null
          cliente_id: string
          comprobante_tipo: string | null
          comprobante_url: string | null
          convenio_id: string | null
          created_at: string | null
          created_by: string | null
          cuota_id: string | null
          deleted_at: string | null
          deleted_by: string | null
          estado: string
          id: string
          metodo: string
          monto: number
          notas: string | null
          numero_documento: string | null
          payment_request_id: string | null
          paypal_order_id: string | null
          paypal_transaction_id: string | null
          project_id: string | null
          referencia: string | null
          registro_id: string | null
          stripe_payment_intent_id: string | null
          tipo_aplicacion: string | null
          updated_at: string | null
          verification_notes: string | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          boleta_url?: string | null
          cargo_adicional_id?: string | null
          cliente_id: string
          comprobante_tipo?: string | null
          comprobante_url?: string | null
          convenio_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cuota_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          estado?: string
          id?: string
          metodo: string
          monto: number
          notas?: string | null
          numero_documento?: string | null
          payment_request_id?: string | null
          paypal_order_id?: string | null
          paypal_transaction_id?: string | null
          project_id?: string | null
          referencia?: string | null
          registro_id?: string | null
          stripe_payment_intent_id?: string | null
          tipo_aplicacion?: string | null
          updated_at?: string | null
          verification_notes?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          boleta_url?: string | null
          cargo_adicional_id?: string | null
          cliente_id?: string
          comprobante_tipo?: string | null
          comprobante_url?: string | null
          convenio_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cuota_id?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          estado?: string
          id?: string
          metodo?: string
          monto?: number
          notas?: string | null
          numero_documento?: string | null
          payment_request_id?: string | null
          paypal_order_id?: string | null
          paypal_transaction_id?: string | null
          project_id?: string | null
          referencia?: string | null
          registro_id?: string | null
          stripe_payment_intent_id?: string | null
          tipo_aplicacion?: string | null
          updated_at?: string | null
          verification_notes?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_convenio_id_fkey"
            columns: ["convenio_id"]
            isOneToOne: false
            referencedRelation: "convenios_pago"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "registros"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos_rechazo_eventos: {
        Row: {
          actor: string | null
          company_id: string
          estado_anterior: string
          estado_nuevo: string
          evento: string
          id: string
          motivo: string | null
          ocurrido_at: string
          pago_id: string
          project_id: string | null
          verified_at_anterior: string | null
        }
        Insert: {
          actor?: string | null
          company_id: string
          estado_anterior: string
          estado_nuevo: string
          evento: string
          id?: string
          motivo?: string | null
          ocurrido_at?: string
          pago_id: string
          project_id?: string | null
          verified_at_anterior?: string | null
        }
        Update: {
          actor?: string | null
          company_id?: string
          estado_anterior?: string
          estado_nuevo?: string
          evento?: string
          id?: string
          motivo?: string | null
          ocurrido_at?: string
          pago_id?: string
          project_id?: string | null
          verified_at_anterior?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_rechazo_eventos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_rechazo_eventos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      paquetes_recibidos: {
        Row: {
          autorizado_documento: string | null
          autorizado_nombre: string | null
          autorizado_telefono: string | null
          clase: string
          codigo_retiro: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          destinatario: string | null
          destinatario_tipo: string
          direccion: string
          empresa_mensajeria: string | null
          entrega_registrada_por: string | null
          entregado_a_nombre: string | null
          entregado_por: string | null
          entregado_via: string | null
          estado: string
          fecha_limite: string | null
          fecha_pieza: string | null
          firma_path: string | null
          fotos: string[] | null
          hora_entrega: string | null
          hora_recepcion: string
          id: string
          notas: string | null
          notificacion_claim_at: string | null
          notificacion_claim_id: string | null
          notificado_at: string | null
          num_guia: string | null
          prioridad: string
          project_id: string
          recibido_por: string | null
          remitente: string | null
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          autorizado_documento?: string | null
          autorizado_nombre?: string | null
          autorizado_telefono?: string | null
          clase?: string
          codigo_retiro?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          destinatario?: string | null
          destinatario_tipo?: string
          direccion?: string
          empresa_mensajeria?: string | null
          entrega_registrada_por?: string | null
          entregado_a_nombre?: string | null
          entregado_por?: string | null
          entregado_via?: string | null
          estado?: string
          fecha_limite?: string | null
          fecha_pieza?: string | null
          firma_path?: string | null
          fotos?: string[] | null
          hora_entrega?: string | null
          hora_recepcion?: string
          id?: string
          notas?: string | null
          notificacion_claim_at?: string | null
          notificacion_claim_id?: string | null
          notificado_at?: string | null
          num_guia?: string | null
          prioridad?: string
          project_id: string
          recibido_por?: string | null
          remitente?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          autorizado_documento?: string | null
          autorizado_nombre?: string | null
          autorizado_telefono?: string | null
          clase?: string
          codigo_retiro?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          destinatario?: string | null
          destinatario_tipo?: string
          direccion?: string
          empresa_mensajeria?: string | null
          entrega_registrada_por?: string | null
          entregado_a_nombre?: string | null
          entregado_por?: string | null
          entregado_via?: string | null
          estado?: string
          fecha_limite?: string | null
          fecha_pieza?: string | null
          firma_path?: string | null
          fotos?: string[] | null
          hora_entrega?: string | null
          hora_recepcion?: string
          id?: string
          notas?: string | null
          notificacion_claim_at?: string | null
          notificacion_claim_id?: string | null
          notificado_at?: string | null
          num_guia?: string | null
          prioridad?: string
          project_id?: string
          recibido_por?: string | null
          remitente?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      parqueos_condominio: {
        Row: {
          activo: boolean
          color_vehiculo: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          marca_vehiculo: string | null
          notas: string | null
          numero: string
          placa_vehiculo: string | null
          project_id: string
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          activo?: boolean
          color_vehiculo?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          marca_vehiculo?: string | null
          notas?: string | null
          numero: string
          placa_vehiculo?: string | null
          project_id: string
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          activo?: boolean
          color_vehiculo?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          marca_vehiculo?: string | null
          notas?: string | null
          numero?: string
          placa_vehiculo?: string | null
          project_id?: string
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parqueos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parqueos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parqueos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "parqueos_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parqueos_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      pasarela_eventos: {
        Row: {
          clave_evento: string
          company_id: string
          detalle: string | null
          estado_informado: string
          estado_previo: string | null
          estado_resultante: string | null
          id: string
          origen: string
          payload: Json | null
          payment_request_id: string
          provider: string
          recibido_at: string
          resultado: string | null
        }
        Insert: {
          clave_evento: string
          company_id: string
          detalle?: string | null
          estado_informado: string
          estado_previo?: string | null
          estado_resultante?: string | null
          id?: string
          origen: string
          payload?: Json | null
          payment_request_id: string
          provider: string
          recibido_at?: string
          resultado?: string | null
        }
        Update: {
          clave_evento?: string
          company_id?: string
          detalle?: string | null
          estado_informado?: string
          estado_previo?: string | null
          estado_resultante?: string | null
          id?: string
          origen?: string
          payload?: Json | null
          payment_request_id?: string
          provider?: string
          recibido_at?: string
          resultado?: string | null
        }
        Relationships: []
      }
      pasarela_reembolsos: {
        Row: {
          acumulado: number
          clave_evento: string
          company_id: string
          evento_id: string
          fecha_proveedor: string | null
          id: string
          importe: number
          moneda: string
          pago_id: string | null
          payment_request_id: string
          provider: string
          reembolso_ref: string | null
          referencia_pago: string | null
          registrado_at: string
        }
        Insert: {
          acumulado: number
          clave_evento: string
          company_id: string
          evento_id: string
          fecha_proveedor?: string | null
          id?: string
          importe: number
          moneda: string
          pago_id?: string | null
          payment_request_id: string
          provider: string
          reembolso_ref?: string | null
          referencia_pago?: string | null
          registrado_at?: string
        }
        Update: {
          acumulado?: number
          clave_evento?: string
          company_id?: string
          evento_id?: string
          fecha_proveedor?: string | null
          id?: string
          importe?: number
          moneda?: string
          pago_id?: string | null
          payment_request_id?: string
          provider?: string
          reembolso_ref?: string | null
          referencia_pago?: string | null
          registrado_at?: string
        }
        Relationships: []
      }
      payfac_secrets: {
        Row: {
          company_id: string
          created_at: string
          credenciales: Json
          estado_conexion: string
          estado_mensaje: string | null
          estado_probado_en: string | null
          id: string
          project_id: string | null
          proveedor: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          credenciales?: Json
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          project_id?: string | null
          proveedor?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          credenciales?: Json
          estado_conexion?: string
          estado_mensaje?: string | null
          estado_probado_en?: string | null
          id?: string
          project_id?: string | null
          proveedor?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payfac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payfac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payfac_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "payfac_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          cargo_adicional_id: string | null
          ambiente: string
          cliente_id: string
          comision: number | null
          comision_detalle: Json | null
          company_id: string
          consultas_auto: number
          created_at: string | null
          cuota_id: string | null
          estado: string | null
          id: string
          monto: number
          notas: string | null
          numero_comprobante: string | null
          paypal_order_id: string | null
          provider: string
          provider_ref: string | null
          recargo: number | null
          recargo_detalle: Json | null
          referencia: string | null
          registro_id: string | null
          stripe_payment_intent: string | null
          updated_at: string | null
        }
        Insert: {
          cargo_adicional_id?: string | null
          ambiente?: string
          cliente_id: string
          comision?: number | null
          comision_detalle?: Json | null
          company_id: string
          consultas_auto?: number
          created_at?: string | null
          cuota_id?: string | null
          estado?: string | null
          id?: string
          monto: number
          notas?: string | null
          numero_comprobante?: string | null
          paypal_order_id?: string | null
          provider: string
          provider_ref?: string | null
          recargo?: number | null
          recargo_detalle?: Json | null
          referencia?: string | null
          registro_id?: string | null
          stripe_payment_intent?: string | null
          updated_at?: string | null
        }
        Update: {
          cargo_adicional_id?: string | null
          ambiente?: string
          cliente_id?: string
          comision?: number | null
          comision_detalle?: Json | null
          company_id?: string
          consultas_auto?: number
          created_at?: string | null
          cuota_id?: string | null
          estado?: string | null
          id?: string
          monto?: number
          notas?: string | null
          numero_comprobante?: string | null
          paypal_order_id?: string | null
          provider?: string
          provider_ref?: string | null
          recargo?: number | null
          recargo_detalle?: Json | null
          referencia?: string | null
          registro_id?: string | null
          stripe_payment_intent?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "payment_requests_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "registros"
            referencedColumns: ["id"]
          },
        ]
      }
      permisos_obra_unidad: {
        Row: {
          aprobado_por: string | null
          company_id: string
          created_at: string
          descripcion: string
          estado: string
          fecha_fin_estimada: string | null
          fecha_inicio: string | null
          fianza: number | null
          horario_permitido: string | null
          id: string
          observaciones: string | null
          project_id: string
          tipo_obra: string
          unidad_id: string | null
        }
        Insert: {
          aprobado_por?: string | null
          company_id: string
          created_at?: string
          descripcion: string
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_inicio?: string | null
          fianza?: number | null
          horario_permitido?: string | null
          id?: string
          observaciones?: string | null
          project_id: string
          tipo_obra?: string
          unidad_id?: string | null
        }
        Update: {
          aprobado_por?: string | null
          company_id?: string
          created_at?: string
          descripcion?: string
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_inicio?: string | null
          fianza?: number | null
          horario_permitido?: string | null
          id?: string
          observaciones?: string | null
          project_id?: string
          tipo_obra?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permisos_obra_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permisos_obra_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permisos_obra_unidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "permisos_obra_unidad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permisos_obra_unidad_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          details: Json | null
          id: number
          occurred_at: string
          target_role_id: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          details?: Json | null
          id?: number
          occurred_at?: string
          target_role_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          details?: Json | null
          id?: number
          occurred_at?: string
          target_role_id?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permission_audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_audit_log_target_role_id_fkey"
            columns: ["target_role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_audit_log_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          category: string
          created_at: string
          description: string | null
          key: string
          label: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          key: string
          label: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          key?: string
          label?: string
        }
        Relationships: []
      }
      personal_condominio: {
        Row: {
          alergias: string | null
          banco: string | null
          cargo: string
          codigos_acceso: Json
          company_id: string
          contactos_emergencia: Json
          creado_por: string | null
          created_at: string
          direccion: string | null
          dpi: string | null
          email: string | null
          equipo_asignado: Json
          estado: string
          estado_civil: string | null
          fecha_fin_contrato: string | null
          fecha_ingreso: string | null
          fecha_nacimiento: string | null
          foto_url: string | null
          genero: string | null
          id: string
          nit: string | null
          nombre: string
          notas: string | null
          numero_cuenta: string | null
          numero_igss: string | null
          numero_irtra: string | null
          project_id: string
          salario: number | null
          supervisor: string | null
          tags: string[]
          telefono: string | null
          tipo_contrato: string | null
          tipo_cuenta: string | null
          tipo_sangre: string | null
          turno: string
          user_id: string | null
        }
        Insert: {
          alergias?: string | null
          banco?: string | null
          cargo?: string
          codigos_acceso?: Json
          company_id: string
          contactos_emergencia?: Json
          creado_por?: string | null
          created_at?: string
          direccion?: string | null
          dpi?: string | null
          email?: string | null
          equipo_asignado?: Json
          estado?: string
          estado_civil?: string | null
          fecha_fin_contrato?: string | null
          fecha_ingreso?: string | null
          fecha_nacimiento?: string | null
          foto_url?: string | null
          genero?: string | null
          id?: string
          nit?: string | null
          nombre: string
          notas?: string | null
          numero_cuenta?: string | null
          numero_igss?: string | null
          numero_irtra?: string | null
          project_id: string
          salario?: number | null
          supervisor?: string | null
          tags?: string[]
          telefono?: string | null
          tipo_contrato?: string | null
          tipo_cuenta?: string | null
          tipo_sangre?: string | null
          turno?: string
          user_id?: string | null
        }
        Update: {
          alergias?: string | null
          banco?: string | null
          cargo?: string
          codigos_acceso?: Json
          company_id?: string
          contactos_emergencia?: Json
          creado_por?: string | null
          created_at?: string
          direccion?: string | null
          dpi?: string | null
          email?: string | null
          equipo_asignado?: Json
          estado?: string
          estado_civil?: string | null
          fecha_fin_contrato?: string | null
          fecha_ingreso?: string | null
          fecha_nacimiento?: string | null
          foto_url?: string | null
          genero?: string | null
          id?: string
          nit?: string | null
          nombre?: string
          notas?: string | null
          numero_cuenta?: string | null
          numero_igss?: string | null
          numero_irtra?: string | null
          project_id?: string
          salario?: number | null
          supervisor?: string | null
          tags?: string[]
          telefono?: string | null
          tipo_contrato?: string | null
          tipo_cuenta?: string | null
          tipo_sangre?: string | null
          turno?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "personal_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_condominio_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      planes_mantenimiento: {
        Row: {
          activo: boolean
          company_id: string
          costo_estimado: number | null
          creado_por: string | null
          created_at: string
          descripcion: string | null
          equipo: string
          frecuencia: string
          id: string
          project_id: string
          proxima_ejecucion: string | null
          responsable: string | null
          ultima_ejecucion: string | null
        }
        Insert: {
          activo?: boolean
          company_id: string
          costo_estimado?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          equipo: string
          frecuencia?: string
          id?: string
          project_id: string
          proxima_ejecucion?: string | null
          responsable?: string | null
          ultima_ejecucion?: string | null
        }
        Update: {
          activo?: boolean
          company_id?: string
          costo_estimado?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          equipo?: string
          frecuencia?: string
          id?: string
          project_id?: string
          proxima_ejecucion?: string | null
          responsable?: string | null
          ultima_ejecucion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "planes_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planes_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planes_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "planes_mantenimiento_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      planes_pago_condominio: {
        Row: {
          aprobado_por: string | null
          company_id: string
          concepto: string
          created_at: string
          estado: string
          fecha_inicio: string
          id: string
          monto_cuota: number
          monto_total: number
          notas: string | null
          num_cuotas: number
          project_id: string
          unidad_id: string
        }
        Insert: {
          aprobado_por?: string | null
          company_id: string
          concepto: string
          created_at?: string
          estado?: string
          fecha_inicio?: string
          id?: string
          monto_cuota: number
          monto_total: number
          notas?: string | null
          num_cuotas?: number
          project_id: string
          unidad_id: string
        }
        Update: {
          aprobado_por?: string | null
          company_id?: string
          concepto?: string
          created_at?: string
          estado?: string
          fecha_inicio?: string
          id?: string
          monto_cuota?: number
          monto_total?: number
          notas?: string | null
          num_cuotas?: number
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planes_pago_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planes_pago_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planes_pago_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "planes_pago_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planes_pago_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      plantilla_cupos_pausa: {
        Row: {
          company_id: string
          created_at: string
          id: string
          minutos: number
          plantilla_horario_id: string
          project_id: string
          tipo: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          minutos: number
          plantilla_horario_id: string
          project_id: string
          tipo: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          minutos?: number
          plantilla_horario_id?: string
          project_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantilla_cupos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_cupos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_cupos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantilla_cupos_pausa_horario_fk"
            columns: ["plantilla_horario_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_horario"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "plantilla_cupos_pausa_project_fk"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plantilla_tarea_herramientas: {
        Row: {
          cantidad: number
          company_id: string
          creado_por: string | null
          created_at: string
          equipo_id: string | null
          id: string
          inventario_id: string | null
          notas: string | null
          obligatoria: boolean
          plantilla_tarea_id: string
          project_id: string
        }
        Insert: {
          cantidad?: number
          company_id: string
          creado_por?: string | null
          created_at?: string
          equipo_id?: string | null
          id?: string
          inventario_id?: string | null
          notas?: string | null
          obligatoria?: boolean
          plantilla_tarea_id: string
          project_id: string
        }
        Update: {
          cantidad?: number
          company_id?: string
          creado_por?: string | null
          created_at?: string
          equipo_id?: string | null
          id?: string
          inventario_id?: string | null
          notas?: string | null
          obligatoria?: boolean
          plantilla_tarea_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantilla_tarea_herramientas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_tarea_herramientas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_tarea_herramientas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantilla_tarea_herramientas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pt_herramienta_equipo_fk"
            columns: ["equipo_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "equipos_comunes"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "pt_herramienta_plantilla_fk"
            columns: ["plantilla_tarea_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_tarea_cargo"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "pt_herramienta_recurso_fk"
            columns: ["inventario_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "inventario_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      plantilla_tarea_suministros: {
        Row: {
          cantidad: number
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          notas: string | null
          plantilla_tarea_id: string
          project_id: string
          suministro_id: string
        }
        Insert: {
          cantidad?: number
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          plantilla_tarea_id: string
          project_id: string
          suministro_id: string
        }
        Update: {
          cantidad?: number
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          plantilla_tarea_id?: string
          project_id?: string
          suministro_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantilla_tarea_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_tarea_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantilla_tarea_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantilla_tarea_suministros_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pt_suministro_plantilla_fk"
            columns: ["plantilla_tarea_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_tarea_cargo"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "pt_suministro_recurso_fk"
            columns: ["suministro_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "suministros_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      plantillas_cuota: {
        Row: {
          activa: boolean
          aplica_a: string
          company_id: string
          concepto: string
          created_at: string
          dia_vencimiento: number
          id: string
          monto: number
          monto_total_estimado: number | null
          nombre: string
          notas: string | null
          periodicidad: string
          project_id: string
          rol_responsable: string | null
          rubros: Json | null
          tipo_cargo: string | null
        }
        Insert: {
          activa?: boolean
          aplica_a?: string
          company_id: string
          concepto: string
          created_at?: string
          dia_vencimiento?: number
          id?: string
          monto: number
          monto_total_estimado?: number | null
          nombre: string
          notas?: string | null
          periodicidad?: string
          project_id: string
          rol_responsable?: string | null
          rubros?: Json | null
          tipo_cargo?: string | null
        }
        Update: {
          activa?: boolean
          aplica_a?: string
          company_id?: string
          concepto?: string
          created_at?: string
          dia_vencimiento?: number
          id?: string
          monto?: number
          monto_total_estimado?: number | null
          nombre?: string
          notas?: string | null
          periodicidad?: string
          project_id?: string
          rol_responsable?: string | null
          rubros?: Json | null
          tipo_cargo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plantillas_cuota_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_cuota_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_cuota_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantillas_cuota_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plantillas_horario: {
        Row: {
          activo: boolean
          codigo: string | null
          color: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          cruza_medianoche: boolean
          demora_compensable_hasta_min: number
          extra_requiere_autorizacion: boolean
          hora_fin: string
          hora_inicio: string
          horas_jornada: number | null
          id: string
          minutos_descanso: number
          nombre: string
          notas: string | null
          project_id: string
          tolerancia_entrada_min: number
          tolerancia_salida_min: number
          turno: string
        }
        Insert: {
          activo?: boolean
          codigo?: string | null
          color?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          cruza_medianoche?: boolean
          demora_compensable_hasta_min?: number
          extra_requiere_autorizacion?: boolean
          hora_fin: string
          hora_inicio: string
          horas_jornada?: number | null
          id?: string
          minutos_descanso?: number
          nombre: string
          notas?: string | null
          project_id: string
          tolerancia_entrada_min?: number
          tolerancia_salida_min?: number
          turno?: string
        }
        Update: {
          activo?: boolean
          codigo?: string | null
          color?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          cruza_medianoche?: boolean
          demora_compensable_hasta_min?: number
          extra_requiere_autorizacion?: boolean
          hora_fin?: string
          hora_inicio?: string
          horas_jornada?: number | null
          id?: string
          minutos_descanso?: number
          nombre?: string
          notas?: string | null
          project_id?: string
          tolerancia_entrada_min?: number
          tolerancia_salida_min?: number
          turno?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantillas_horario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_horario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_horario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantillas_horario_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plantillas_mensaje_cond: {
        Row: {
          activa: boolean
          asunto: string | null
          canal: string
          company_id: string
          created_at: string
          cuerpo: string
          id: string
          nombre: string
          project_id: string
          variables: Json
        }
        Insert: {
          activa?: boolean
          asunto?: string | null
          canal?: string
          company_id: string
          created_at?: string
          cuerpo: string
          id?: string
          nombre: string
          project_id: string
          variables?: Json
        }
        Update: {
          activa?: boolean
          asunto?: string | null
          canal?: string
          company_id?: string
          created_at?: string
          cuerpo?: string
          id?: string
          nombre?: string
          project_id?: string
          variables?: Json
        }
        Relationships: [
          {
            foreignKeyName: "plantillas_mensaje_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_mensaje_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_mensaje_cond_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "plantillas_mensaje_cond_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plantillas_tarea_cargo: {
        Row: {
          activo: boolean
          area_id: string | null
          cargo: string
          checklist: Json
          company_id: string
          created_at: string
          descripcion: string | null
          duracion_estimada_min: number | null
          icono: string | null
          id: string
          instrucciones_seguridad: string | null
          orden: number | null
          project_id: string
          requiere_checklist: boolean
          requiere_comentario: boolean
          requiere_foto: boolean
          servicio: string | null
          titulo: string
        }
        Insert: {
          activo?: boolean
          area_id?: string | null
          cargo: string
          checklist?: Json
          company_id: string
          created_at?: string
          descripcion?: string | null
          duracion_estimada_min?: number | null
          icono?: string | null
          id?: string
          instrucciones_seguridad?: string | null
          orden?: number | null
          project_id: string
          requiere_checklist?: boolean
          requiere_comentario?: boolean
          requiere_foto?: boolean
          servicio?: string | null
          titulo: string
        }
        Update: {
          activo?: boolean
          area_id?: string | null
          cargo?: string
          checklist?: Json
          company_id?: string
          created_at?: string
          descripcion?: string | null
          duracion_estimada_min?: number | null
          icono?: string | null
          id?: string
          instrucciones_seguridad?: string | null
          orden?: number | null
          project_id?: string
          requiere_checklist?: boolean
          requiere_comentario?: boolean
          requiere_foto?: boolean
          servicio?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantillas_tarea_cargo_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plantillas_tarea_cargo_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_metrics_daily: {
        Row: {
          created_at: string
          day: string
          empresas_activas: number
          mrr_cents: number
          mrr_cobrable_cents: number | null
          mrr_potencial_cents: number | null
          suscripciones_trialing: number | null
          suscripciones_vigentes: number
        }
        Insert: {
          created_at?: string
          day: string
          empresas_activas?: number
          mrr_cents?: number
          mrr_cobrable_cents?: number | null
          mrr_potencial_cents?: number | null
          suscripciones_trialing?: number | null
          suscripciones_vigentes?: number
        }
        Update: {
          created_at?: string
          day?: string
          empresas_activas?: number
          mrr_cents?: number
          mrr_cobrable_cents?: number | null
          mrr_potencial_cents?: number | null
          suscripciones_trialing?: number | null
          suscripciones_vigentes?: number
        }
        Relationships: []
      }
      polizas_seguro: {
        Row: {
          agente_email: string | null
          agente_nombre: string | null
          agente_telefono: string | null
          aseguradora: string
          company_id: string
          created_at: string
          descripcion: string | null
          documento_url: string | null
          estado: string
          fecha_inicio: string
          fecha_vencimiento: string
          id: string
          notas: string | null
          numero_poliza: string
          prima_anual: number | null
          project_id: string
          suma_asegurada: number | null
          tipo: string
        }
        Insert: {
          agente_email?: string | null
          agente_nombre?: string | null
          agente_telefono?: string | null
          aseguradora: string
          company_id: string
          created_at?: string
          descripcion?: string | null
          documento_url?: string | null
          estado?: string
          fecha_inicio: string
          fecha_vencimiento: string
          id?: string
          notas?: string | null
          numero_poliza: string
          prima_anual?: number | null
          project_id: string
          suma_asegurada?: number | null
          tipo?: string
        }
        Update: {
          agente_email?: string | null
          agente_nombre?: string | null
          agente_telefono?: string | null
          aseguradora?: string
          company_id?: string
          created_at?: string
          descripcion?: string | null
          documento_url?: string | null
          estado?: string
          fecha_inicio?: string
          fecha_vencimiento?: string
          id?: string
          notas?: string | null
          numero_poliza?: string
          prima_anual?: number | null
          project_id?: string
          suma_asegurada?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "polizas_seguro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "polizas_seguro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "polizas_seguro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "polizas_seguro_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      presencia_pausas: {
        Row: {
          anulado_en: string | null
          cerrada_al_salir: boolean
          company_id: string
          corregido_en: string | null
          corregido_por: string | null
          corregido_por_nombre: string | null
          created_at: string
          descuenta: boolean
          etiqueta: string
          fin_en: string | null
          gps_fin: Json | null
          gps_inicio: Json | null
          id: string
          inicio_en: string | null
          minutos: number | null
          motivo_correccion: string | null
          origen: string
          personal_id: string | null
          project_id: string
          registrada_por: string | null
          registrada_por_nombre: string | null
          registro_id: string
          tipo: string
        }
        Insert: {
          anulado_en?: string | null
          cerrada_al_salir?: boolean
          company_id: string
          corregido_en?: string | null
          corregido_por?: string | null
          corregido_por_nombre?: string | null
          created_at?: string
          descuenta: boolean
          etiqueta: string
          fin_en?: string | null
          gps_fin?: Json | null
          gps_inicio?: Json | null
          id?: string
          inicio_en?: string | null
          minutos?: number | null
          motivo_correccion?: string | null
          origen?: string
          personal_id?: string | null
          project_id: string
          registrada_por?: string | null
          registrada_por_nombre?: string | null
          registro_id: string
          tipo: string
        }
        Update: {
          anulado_en?: string | null
          cerrada_al_salir?: boolean
          company_id?: string
          corregido_en?: string | null
          corregido_por?: string | null
          corregido_por_nombre?: string | null
          created_at?: string
          descuenta?: boolean
          etiqueta?: string
          fin_en?: string | null
          gps_fin?: Json | null
          gps_inicio?: Json | null
          id?: string
          inicio_en?: string | null
          minutos?: number | null
          motivo_correccion?: string | null
          origen?: string
          personal_id?: string | null
          project_id?: string
          registrada_por?: string | null
          registrada_por_nombre?: string | null
          registro_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "presencia_pausas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "presencia_pausas_corregido_por_fkey"
            columns: ["corregido_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_registrada_por_fkey"
            columns: ["registrada_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_pausas_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "presencia_personal"
            referencedColumns: ["id"]
          },
        ]
      }
      presencia_personal: {
        Row: {
          anulado_en: string | null
          bloque_id: string | null
          cargo: string | null
          company_id: string
          corregido_en: string | null
          corregido_por: string | null
          corregido_por_nombre: string | null
          creado_por: string | null
          created_at: string
          entrada_marcada_en: string | null
          estado: string
          fecha: string
          foto_entrada: string | null
          foto_salida: string | null
          gps_entrada: Json | null
          gps_salida: Json | null
          hora_entrada: string | null
          hora_salida: string | null
          id: string
          motivo_correccion: string | null
          nombre: string
          observaciones: string | null
          origen: string
          personal_id: string | null
          project_id: string
          salida_marcada_en: string | null
        }
        Insert: {
          anulado_en?: string | null
          bloque_id?: string | null
          cargo?: string | null
          company_id: string
          corregido_en?: string | null
          corregido_por?: string | null
          corregido_por_nombre?: string | null
          creado_por?: string | null
          created_at?: string
          entrada_marcada_en?: string | null
          estado?: string
          fecha?: string
          foto_entrada?: string | null
          foto_salida?: string | null
          gps_entrada?: Json | null
          gps_salida?: Json | null
          hora_entrada?: string | null
          hora_salida?: string | null
          id?: string
          motivo_correccion?: string | null
          nombre: string
          observaciones?: string | null
          origen?: string
          personal_id?: string | null
          project_id: string
          salida_marcada_en?: string | null
        }
        Update: {
          anulado_en?: string | null
          bloque_id?: string | null
          cargo?: string | null
          company_id?: string
          corregido_en?: string | null
          corregido_por?: string | null
          corregido_por_nombre?: string | null
          creado_por?: string | null
          created_at?: string
          entrada_marcada_en?: string | null
          estado?: string
          fecha?: string
          foto_entrada?: string | null
          foto_salida?: string | null
          gps_entrada?: Json | null
          gps_salida?: Json | null
          hora_entrada?: string | null
          hora_salida?: string | null
          id?: string
          motivo_correccion?: string | null
          nombre?: string
          observaciones?: string | null
          origen?: string
          personal_id?: string | null
          project_id?: string
          salida_marcada_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presencia_personal_bloque_id_fkey"
            columns: ["bloque_id"]
            isOneToOne: false
            referencedRelation: "bloques_turno"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_personal_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "presencia_personal_corregido_por_fkey"
            columns: ["corregido_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_personal_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_personal_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      presencia_tipos_pausa: {
        Row: {
          activo: boolean
          codigo: string
          company_id: string
          created_at: string
          descuenta: boolean
          etiqueta: string
          id: string
          minutos_max: number | null
          orden: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          codigo: string
          company_id: string
          created_at?: string
          descuenta?: boolean
          etiqueta: string
          id?: string
          minutos_max?: number | null
          orden?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          codigo?: string
          company_id?: string
          created_at?: string
          descuenta?: boolean
          etiqueta?: string
          id?: string
          minutos_max?: number | null
          orden?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presencia_tipos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_tipos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencia_tipos_pausa_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      prestamos_equipo: {
        Row: {
          cantidad: number
          company_id: string
          creado_por: string | null
          created_at: string
          deposito: number | null
          deposito_pagado: boolean
          entregado_por: string | null
          equipo_nombre: string
          estado: string
          fecha_devolucion: string | null
          fecha_prestamo: string
          hora_devolucion: string | null
          hora_prestamo: string | null
          id: string
          observaciones: string | null
          project_id: string
          recibido_por: string | null
          unidad_id: string | null
          inventario_id: string | null
          reserva_id: string | null
          cantidad_solicitada: number | null
          cantidad_devuelta: number | null
          costo_reposicion_unitario: number | null
          monto_reposicion: number | null
          cuota_reposicion_id: string | null
          costo_renta_unitario: number | null
          monto_renta: number | null
          cuota_renta_id: string | null
          observaciones_devolucion: string | null
        }
        Insert: {
          cantidad?: number
          company_id: string
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          deposito_pagado?: boolean
          entregado_por?: string | null
          equipo_nombre: string
          estado?: string
          fecha_devolucion?: string | null
          fecha_prestamo?: string
          hora_devolucion?: string | null
          hora_prestamo?: string | null
          id?: string
          observaciones?: string | null
          project_id: string
          recibido_por?: string | null
          unidad_id?: string | null
          inventario_id?: string | null
          reserva_id?: string | null
          cantidad_solicitada?: number | null
          cantidad_devuelta?: number | null
          costo_reposicion_unitario?: number | null
          monto_reposicion?: number | null
          cuota_reposicion_id?: string | null
          costo_renta_unitario?: number | null
          monto_renta?: number | null
          cuota_renta_id?: string | null
          observaciones_devolucion?: string | null
        }
        Update: {
          cantidad?: number
          company_id?: string
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          deposito_pagado?: boolean
          entregado_por?: string | null
          equipo_nombre?: string
          estado?: string
          fecha_devolucion?: string | null
          fecha_prestamo?: string
          hora_devolucion?: string | null
          hora_prestamo?: string | null
          id?: string
          observaciones?: string | null
          project_id?: string
          recibido_por?: string | null
          unidad_id?: string | null
          inventario_id?: string | null
          reserva_id?: string | null
          cantidad_solicitada?: number | null
          cantidad_devuelta?: number | null
          costo_reposicion_unitario?: number | null
          monto_reposicion?: number | null
          cuota_reposicion_id?: string | null
          costo_renta_unitario?: number | null
          monto_renta?: number | null
          cuota_renta_id?: string | null
          observaciones_devolucion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prestamos_equipo_cuota_renta_id_fkey"
            columns: ["cuota_renta_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_inventario_id_fkey"
            columns: ["inventario_id"]
            isOneToOne: false
            referencedRelation: "inventario_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "reservas_amenidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_cuota_reposicion_id_fkey"
            columns: ["cuota_reposicion_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "prestamos_equipo_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prestamos_equipo_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuesto_condominio: {
        Row: {
          anio: number
          categoria: string
          company_id: string
          created_at: string
          id: string
          monto_presupuestado: number
          notas: string | null
          project_id: string
        }
        Insert: {
          anio: number
          categoria: string
          company_id: string
          created_at?: string
          id?: string
          monto_presupuestado: number
          notas?: string | null
          project_id: string
        }
        Update: {
          anio?: number
          categoria?: string
          company_id?: string
          created_at?: string
          id?: string
          monto_presupuestado?: number
          notas?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presupuesto_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuesto_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuesto_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "presupuesto_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuesto_partidas: {
        Row: {
          company_id: string
          cuenta_id: string
          id: string
          monto: number
          periodo: string
          presupuesto_id: string
        }
        Insert: {
          company_id: string
          cuenta_id: string
          id?: string
          monto?: number
          periodo: string
          presupuesto_id: string
        }
        Update: {
          company_id?: string
          cuenta_id?: string
          id?: string
          monto?: number
          periodo?: string
          presupuesto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presupuesto_partidas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuesto_partidas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuesto_partidas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "presupuesto_partidas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "conta_cuentas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuesto_partidas_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: false
            referencedRelation: "presupuestos"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuestos: {
        Row: {
          anio: number
          aprobado_at: string | null
          aprobado_por: string | null
          company_id: string
          created_at: string
          created_by: string | null
          estado: string
          id: string
          nombre: string
          notas: string | null
          project_id: string | null
          updated_at: string
        }
        Insert: {
          anio: number
          aprobado_at?: string | null
          aprobado_por?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          estado?: string
          id?: string
          nombre: string
          notas?: string | null
          project_id?: string | null
          updated_at?: string
        }
        Update: {
          anio?: number
          aprobado_at?: string | null
          aprobado_por?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          estado?: string
          id?: string
          nombre?: string
          notas?: string | null
          project_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presupuestos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuestos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuestos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "presupuestos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      proformas_condominio: {
        Row: {
          company_id: string
          concepto: string
          created_at: string | null
          descripcion: string | null
          estado: string
          fecha_validez: string | null
          id: string
          monto: number | null
          notas: string | null
          project_id: string
          proveedor_nombre: string
        }
        Insert: {
          company_id: string
          concepto: string
          created_at?: string | null
          descripcion?: string | null
          estado?: string
          fecha_validez?: string | null
          id?: string
          monto?: number | null
          notas?: string | null
          project_id: string
          proveedor_nombre: string
        }
        Update: {
          company_id?: string
          concepto?: string
          created_at?: string | null
          descripcion?: string | null
          estado?: string
          fecha_validez?: string | null
          id?: string
          monto?: number | null
          notas?: string | null
          project_id?: string
          proveedor_nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "proformas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proformas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proformas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "proformas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      programa_actividades: {
        Row: {
          activo: boolean
          categoria: string
          company_id: string
          costo: number
          creado_por: string | null
          created_at: string
          cupo_maximo: number | null
          descripcion: string | null
          dias_semana: string[] | null
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          inscritos: number
          instructor: string | null
          lugar: string | null
          nombre: string
          notas: string | null
          project_id: string
        }
        Insert: {
          activo?: boolean
          categoria?: string
          company_id: string
          costo?: number
          creado_por?: string | null
          created_at?: string
          cupo_maximo?: number | null
          descripcion?: string | null
          dias_semana?: string[] | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          inscritos?: number
          instructor?: string | null
          lugar?: string | null
          nombre: string
          notas?: string | null
          project_id: string
        }
        Update: {
          activo?: boolean
          categoria?: string
          company_id?: string
          costo?: number
          creado_por?: string | null
          created_at?: string
          cupo_maximo?: number | null
          descripcion?: string | null
          dias_semana?: string[] | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          inscritos?: number
          instructor?: string | null
          lugar?: string | null
          nombre?: string
          notas?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "programa_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programa_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programa_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "programa_actividades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      programacion_limpieza: {
        Row: {
          activo: boolean
          area: string
          area_id: string | null
          cargo: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          ejecutado_por: string | null
          estado: string
          frecuencia: string
          id: string
          notas: string | null
          orden: number
          personal_id: string | null
          project_id: string
          proxima_ejecucion: string | null
          requiere_foto: boolean
          responsable: string | null
          turno: string | null
          ultima_ejecucion: string | null
        }
        Insert: {
          activo?: boolean
          area: string
          area_id?: string | null
          cargo?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          ejecutado_por?: string | null
          estado?: string
          frecuencia?: string
          id?: string
          notas?: string | null
          orden?: number
          personal_id?: string | null
          project_id: string
          proxima_ejecucion?: string | null
          requiere_foto?: boolean
          responsable?: string | null
          turno?: string | null
          ultima_ejecucion?: string | null
        }
        Update: {
          activo?: boolean
          area?: string
          area_id?: string | null
          cargo?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          ejecutado_por?: string | null
          estado?: string
          frecuencia?: string
          id?: string
          notas?: string | null
          orden?: number
          personal_id?: string | null
          project_id?: string
          proxima_ejecucion?: string | null
          requiere_foto?: boolean
          responsable?: string | null
          turno?: string | null
          ultima_ejecucion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prog_limpieza_area_tenant_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "programacion_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programacion_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programacion_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "programacion_limpieza_personal_id_fkey"
            columns: ["personal_id"]
            isOneToOne: false
            referencedRelation: "personal_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programacion_limpieza_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          activo: boolean
          ambiente_pago: string | null
          company_id: string
          created_at: string | null
          descripcion: string | null
          direccion: string | null
          establecimiento: string | null
          estado: string
          id: string
          latitud: number | null
          logo_url: string | null
          longitud: number | null
          lugar_expedicion: string | null
          max_unidades_apartamento: number | null
          max_unidades_bodega: number | null
          max_unidades_casa: number | null
          max_unidades_local_comercial: number | null
          max_unidades_oficina: number | null
          max_unidades_otro: number | null
          max_unidades_parqueadero: number | null
          modulo_agua: boolean
          modulo_condominios: boolean
          modulo_rentas: boolean
          moneda: string
          moneda_condominios: string | null
          nit: string | null
          nombre: string
          nombre_fiscal: string | null
          portal_tabs_ocultos: string[]
          visitas_frecuentes_dias_aviso: number
          proveedor_pago: string | null
          proveedor_timbrado: string | null
          regimen_fiscal: string | null
          rfc: string | null
          segmento: string | null
          serie_fiscal: string | null
          tipo: string
        }
        Insert: {
          activo?: boolean
          ambiente_pago?: string | null
          company_id: string
          created_at?: string | null
          descripcion?: string | null
          direccion?: string | null
          establecimiento?: string | null
          estado?: string
          id?: string
          latitud?: number | null
          logo_url?: string | null
          longitud?: number | null
          lugar_expedicion?: string | null
          max_unidades_apartamento?: number | null
          max_unidades_bodega?: number | null
          max_unidades_casa?: number | null
          max_unidades_local_comercial?: number | null
          max_unidades_oficina?: number | null
          max_unidades_otro?: number | null
          max_unidades_parqueadero?: number | null
          modulo_agua?: boolean
          modulo_condominios?: boolean
          modulo_rentas?: boolean
          moneda?: string
          moneda_condominios?: string | null
          nit?: string | null
          nombre: string
          nombre_fiscal?: string | null
          portal_tabs_ocultos?: string[]
          visitas_frecuentes_dias_aviso?: number
          proveedor_pago?: string | null
          proveedor_timbrado?: string | null
          regimen_fiscal?: string | null
          rfc?: string | null
          segmento?: string | null
          serie_fiscal?: string | null
          tipo?: string
        }
        Update: {
          activo?: boolean
          ambiente_pago?: string | null
          company_id?: string
          created_at?: string | null
          descripcion?: string | null
          direccion?: string | null
          establecimiento?: string | null
          estado?: string
          id?: string
          latitud?: number | null
          logo_url?: string | null
          longitud?: number | null
          lugar_expedicion?: string | null
          max_unidades_apartamento?: number | null
          max_unidades_bodega?: number | null
          max_unidades_casa?: number | null
          max_unidades_local_comercial?: number | null
          max_unidades_oficina?: number | null
          max_unidades_otro?: number | null
          max_unidades_parqueadero?: number | null
          modulo_agua?: boolean
          modulo_condominios?: boolean
          modulo_rentas?: boolean
          moneda?: string
          moneda_condominios?: string | null
          nit?: string | null
          nombre?: string
          nombre_fiscal?: string | null
          portal_tabs_ocultos?: string[]
          visitas_frecuentes_dias_aviso?: number
          proveedor_pago?: string | null
          proveedor_timbrado?: string | null
          regimen_fiscal?: string | null
          rfc?: string | null
          segmento?: string | null
          serie_fiscal?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      propuestas_inversion: {
        Row: {
          categoria: string
          company_id: string
          created_at: string
          descripcion: string | null
          estado: string
          fecha_aprobacion: string | null
          fecha_ejecucion: string | null
          fecha_propuesta: string
          id: string
          monto_estimado: number | null
          notas: string | null
          prioridad: string
          project_id: string
          propuesto_por: string | null
          titulo: string
          votos_contra: number
          votos_favor: number
        }
        Insert: {
          categoria?: string
          company_id: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_aprobacion?: string | null
          fecha_ejecucion?: string | null
          fecha_propuesta?: string
          id?: string
          monto_estimado?: number | null
          notas?: string | null
          prioridad?: string
          project_id: string
          propuesto_por?: string | null
          titulo: string
          votos_contra?: number
          votos_favor?: number
        }
        Update: {
          categoria?: string
          company_id?: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_aprobacion?: string | null
          fecha_ejecucion?: string | null
          fecha_propuesta?: string
          id?: string
          monto_estimado?: number | null
          notas?: string | null
          prioridad?: string
          project_id?: string
          propuesto_por?: string | null
          titulo?: string
          votos_contra?: number
          votos_favor?: number
        }
        Relationships: [
          {
            foreignKeyName: "propuestas_inversion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_inversion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_inversion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "propuestas_inversion_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      proveedor_documentos: {
        Row: {
          archivo_url: string | null
          company_id: string
          created_at: string
          emitido_el: string | null
          id: string
          notas: string | null
          numero: string | null
          proveedor_id: string
          tipo: string
          updated_at: string
          vence_el: string | null
          verificado_at: string | null
          verificado_por: string | null
        }
        Insert: {
          archivo_url?: string | null
          company_id: string
          created_at?: string
          emitido_el?: string | null
          id?: string
          notas?: string | null
          numero?: string | null
          proveedor_id: string
          tipo?: string
          updated_at?: string
          vence_el?: string | null
          verificado_at?: string | null
          verificado_por?: string | null
        }
        Update: {
          archivo_url?: string | null
          company_id?: string
          created_at?: string
          emitido_el?: string | null
          id?: string
          notas?: string | null
          numero?: string | null
          proveedor_id?: string
          tipo?: string
          updated_at?: string
          vence_el?: string | null
          verificado_at?: string | null
          verificado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proveedor_documentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedor_documentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedor_documentos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "proveedor_documentos_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      proveedores: {
        Row: {
          activo: boolean
          autorizacion_vence: string | null
          autorizado_at: string | null
          autorizado_por: string | null
          categoria_default: string | null
          company_id: string
          contacto_nombre: string | null
          created_at: string
          dias_credito: number
          direccion: string | null
          email: string | null
          estado: string
          id: string
          motivo_estado: string | null
          nit: string | null
          nombre: string
          notas: string | null
          rfc: string | null
          telefono: string | null
          updated_at: string
        }
        Insert: {
          activo?: boolean
          autorizacion_vence?: string | null
          autorizado_at?: string | null
          autorizado_por?: string | null
          categoria_default?: string | null
          company_id: string
          contacto_nombre?: string | null
          created_at?: string
          dias_credito?: number
          direccion?: string | null
          email?: string | null
          estado?: string
          id?: string
          motivo_estado?: string | null
          nit?: string | null
          nombre: string
          notas?: string | null
          rfc?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          autorizacion_vence?: string | null
          autorizado_at?: string | null
          autorizado_por?: string | null
          categoria_default?: string | null
          company_id?: string
          contacto_nombre?: string | null
          created_at?: string
          dias_credito?: number
          direccion?: string | null
          email?: string | null
          estado?: string
          id?: string
          motivo_estado?: string | null
          nit?: string | null
          nombre?: string
          notas?: string | null
          rfc?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedores_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      proveedores_energia: {
        Row: {
          activo: boolean
          company_id: string
          contacto: string | null
          created_at: string | null
          id: string
          nit: string | null
          nombre: string
          project_id: string
          tipo: string
          updated_at: string | null
        }
        Insert: {
          activo?: boolean
          company_id: string
          contacto?: string | null
          created_at?: string | null
          id?: string
          nit?: string | null
          nombre: string
          project_id: string
          tipo: string
          updated_at?: string | null
        }
        Update: {
          activo?: boolean
          company_id?: string
          contacto?: string | null
          created_at?: string | null
          id?: string
          nit?: string | null
          nombre?: string
          project_id?: string
          tipo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proveedores_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedores_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proveedores_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "proveedores_energia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      proyectos_condominio: {
        Row: {
          categoria: string
          company_id: string
          costo_real: number | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_fin_estimada: string | null
          fecha_fin_real: string | null
          fecha_inicio: string | null
          id: string
          nombre: string
          notas: string | null
          porcentaje_avance: number
          presupuesto: number | null
          project_id: string
          responsable: string | null
        }
        Insert: {
          categoria?: string
          company_id: string
          costo_real?: number | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre: string
          notas?: string | null
          porcentaje_avance?: number
          presupuesto?: number | null
          project_id: string
          responsable?: string | null
        }
        Update: {
          categoria?: string
          company_id?: string
          costo_real?: number | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          porcentaje_avance?: number
          presupuesto?: number | null
          project_id?: string
          responsable?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proyectos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "proyectos_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      puntos_asamblea: {
        Row: {
          asamblea_id: string
          created_at: string
          descripcion: string | null
          id: string
          mayoria: string
          mayoria_pct: number | null
          orden: number
          resultado: string | null
          tipo: string
          titulo: string
        }
        Insert: {
          asamblea_id: string
          created_at?: string
          descripcion?: string | null
          id?: string
          mayoria?: string
          mayoria_pct?: number | null
          orden?: number
          resultado?: string | null
          tipo?: string
          titulo: string
        }
        Update: {
          asamblea_id?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          mayoria?: string
          mayoria_pct?: number | null
          orden?: number
          resultado?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "puntos_asamblea_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
        ]
      }
      puntos_control_ruta: {
        Row: {
          area_id: string
          creado_por: string | null
          created_at: string
          id: string
          instrucciones: string | null
          orden: number
          punto_id: string | null
          requiere_foto: boolean | null
          ruta_id: string
          tiempo_estimado_min: number | null
        }
        Insert: {
          area_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          instrucciones?: string | null
          orden?: number
          punto_id?: string | null
          requiere_foto?: boolean | null
          ruta_id: string
          tiempo_estimado_min?: number | null
        }
        Update: {
          area_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          instrucciones?: string | null
          orden?: number
          punto_id?: string | null
          requiere_foto?: boolean | null
          ruta_id?: string
          tiempo_estimado_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "puntos_control_ruta_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "puntos_control_ruta_punto_fkey"
            columns: ["punto_id", "area_id"]
            isOneToOne: false
            referencedRelation: "puntos_verificacion"
            referencedColumns: ["id", "area_id"]
          },
          {
            foreignKeyName: "puntos_control_ruta_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas_ronda"
            referencedColumns: ["id"]
          },
        ]
      }
      puntos_verificacion: {
        Row: {
          activo: boolean
          area_id: string
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          instrucciones: string | null
          nombre: string
          orden: number
          project_id: string
          requiere_foto: boolean
          tiempo_estimado_min: number | null
        }
        Insert: {
          activo?: boolean
          area_id: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          instrucciones?: string | null
          nombre: string
          orden?: number
          project_id: string
          requiere_foto?: boolean
          tiempo_estimado_min?: number | null
        }
        Update: {
          activo?: boolean
          area_id?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          instrucciones?: string | null
          nombre?: string
          orden?: number
          project_id?: string
          requiere_foto?: boolean
          tiempo_estimado_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "puntos_verificacion_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "puntos_verificacion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "puntos_verificacion_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_log: {
        Row: {
          action: string
          at: string
          id: number
          subject: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          at?: string
          id?: number
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          at?: string
          id?: number
          subject?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      recargo_tarjeta_config: {
        Row: {
          activo: boolean
          canal: string
          company_id: string
          created_at: string
          fijo: number
          id: string
          notas: string | null
          pct: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          canal?: string
          company_id: string
          created_at?: string
          fijo?: number
          id?: string
          notas?: string | null
          pct?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          canal?: string
          company_id?: string
          created_at?: string
          fijo?: number
          id?: string
          notas?: string | null
          pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recargo_tarjeta_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargo_tarjeta_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargo_tarjeta_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      recargos_mora: {
        Row: {
          anulado_por: string | null
          company_id: string
          created_at: string
          cuota_id: string | null
          estado: string
          fecha_anulacion: string | null
          fecha_aplicacion: string
          id: string
          monto_calculado: number
          motivo: string | null
          project_id: string
          registro_id: string | null
          tipo: string
          unidad_id: string | null
          valor: number
        }
        Insert: {
          anulado_por?: string | null
          company_id: string
          created_at?: string
          cuota_id?: string | null
          estado?: string
          fecha_anulacion?: string | null
          fecha_aplicacion?: string
          id?: string
          monto_calculado: number
          motivo?: string | null
          project_id: string
          registro_id?: string | null
          tipo?: string
          unidad_id?: string | null
          valor: number
        }
        Update: {
          anulado_por?: string | null
          company_id?: string
          created_at?: string
          cuota_id?: string | null
          estado?: string
          fecha_anulacion?: string | null
          fecha_aplicacion?: string
          id?: string
          monto_calculado?: number
          motivo?: string | null
          project_id?: string
          registro_id?: string | null
          tipo?: string
          unidad_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "recargos_mora_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargos_mora_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargos_mora_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "recargos_mora_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargos_mora_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargos_mora_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "registros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recargos_mora_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      recepcion_lineas: {
        Row: {
          cantidad: number
          company_id: string
          costo_unitario: number
          created_at: string
          id: string
          observacion: string | null
          orden_compra_linea_id: string
          recepcion_id: string
          total: number
          updated_at: string
        }
        Insert: {
          cantidad: number
          company_id: string
          costo_unitario?: number
          created_at?: string
          id?: string
          observacion?: string | null
          orden_compra_linea_id: string
          recepcion_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          cantidad?: number
          company_id?: string
          costo_unitario?: number
          created_at?: string
          id?: string
          observacion?: string | null
          orden_compra_linea_id?: string
          recepcion_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recepcion_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepcion_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepcion_lineas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "recepcion_lineas_orden_compra_linea_id_fkey"
            columns: ["orden_compra_linea_id"]
            isOneToOne: false
            referencedRelation: "orden_compra_lineas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepcion_lineas_recepcion_id_fkey"
            columns: ["recepcion_id"]
            isOneToOne: false
            referencedRelation: "recepciones"
            referencedColumns: ["id"]
          },
        ]
      }
      recepciones: {
        Row: {
          anulada_at: string | null
          company_id: string
          created_at: string
          documento_referencia: string | null
          estado: string
          fecha: string
          id: string
          motivo_anulacion: string | null
          notas: string | null
          numero: string | null
          orden_compra_id: string
          project_id: string | null
          recibido_por: string | null
          registrada_at: string | null
          updated_at: string
        }
        Insert: {
          anulada_at?: string | null
          company_id: string
          created_at?: string
          documento_referencia?: string | null
          estado?: string
          fecha?: string
          id?: string
          motivo_anulacion?: string | null
          notas?: string | null
          numero?: string | null
          orden_compra_id: string
          project_id?: string | null
          recibido_por?: string | null
          registrada_at?: string | null
          updated_at?: string
        }
        Update: {
          anulada_at?: string | null
          company_id?: string
          created_at?: string
          documento_referencia?: string | null
          estado?: string
          fecha?: string
          id?: string
          motivo_anulacion?: string | null
          notas?: string | null
          numero?: string | null
          orden_compra_id?: string
          project_id?: string | null
          recibido_por?: string | null
          registrada_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recepciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "recepciones_orden_compra_id_fkey"
            columns: ["orden_compra_id"]
            isOneToOne: false
            referencedRelation: "ordenes_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recepciones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      recibos_digitales: {
        Row: {
          company_id: string
          concepto: string
          created_at: string
          cuota_id: string | null
          destinatario_email: string | null
          destinatario_nombre: string | null
          enviado_por: string | null
          estado: string
          fecha_emision: string
          id: string
          monto: number
          notas: string | null
          numero_recibo: string
          project_id: string
          unidad_id: string
        }
        Insert: {
          company_id: string
          concepto: string
          created_at?: string
          cuota_id?: string | null
          destinatario_email?: string | null
          destinatario_nombre?: string | null
          enviado_por?: string | null
          estado?: string
          fecha_emision?: string
          id?: string
          monto: number
          notas?: string | null
          numero_recibo: string
          project_id: string
          unidad_id: string
        }
        Update: {
          company_id?: string
          concepto?: string
          created_at?: string
          cuota_id?: string | null
          destinatario_email?: string | null
          destinatario_nombre?: string | null
          enviado_por?: string | null
          estado?: string
          fecha_emision?: string
          id?: string
          monto?: number
          notas?: string | null
          numero_recibo?: string
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recibos_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recibos_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recibos_digitales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "recibos_digitales_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recibos_digitales_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recibos_digitales_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      reclamos_condominio: {
        Row: {
          anonimo: boolean
          asunto: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_respuesta: string | null
          id: string
          plazo_respuesta: string | null
          prioridad: string
          project_id: string
          respondido_por: string | null
          respuesta_admin: string | null
          respuesta_sellada_por: string | null
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          anonimo?: boolean
          asunto: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_respuesta?: string | null
          id?: string
          plazo_respuesta?: string | null
          prioridad?: string
          project_id: string
          respondido_por?: string | null
          respuesta_admin?: string | null
          respuesta_sellada_por?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          anonimo?: boolean
          asunto?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_respuesta?: string | null
          id?: string
          plazo_respuesta?: string | null
          prioridad?: string
          project_id?: string
          respondido_por?: string | null
          respuesta_admin?: string | null
          respuesta_sellada_por?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reclamos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reclamos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reclamos_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reclamos_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reclamos_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      recordatorios_condominio: {
        Row: {
          asignado_a: string | null
          asignado_nombre: string | null
          company_id: string
          completado: boolean
          created_at: string
          created_by: string | null
          descripcion: string | null
          entidad_id: string | null
          fecha_completado: string | null
          fecha_limite: string
          id: string
          prioridad: string
          project_id: string
          tipo_entidad: string | null
          titulo: string
        }
        Insert: {
          asignado_a?: string | null
          asignado_nombre?: string | null
          company_id: string
          completado?: boolean
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          entidad_id?: string | null
          fecha_completado?: string | null
          fecha_limite: string
          id?: string
          prioridad?: string
          project_id: string
          tipo_entidad?: string | null
          titulo: string
        }
        Update: {
          asignado_a?: string | null
          asignado_nombre?: string | null
          company_id?: string
          completado?: boolean
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          entidad_id?: string | null
          fecha_completado?: string | null
          fecha_limite?: string
          id?: string
          prioridad?: string
          project_id?: string
          tipo_entidad?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "recordatorios_condominio_asignado_a_fkey"
            columns: ["asignado_a"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "recordatorios_condominio_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recordatorios_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      registro_asistentes_evento: {
        Row: {
          asistio: boolean | null
          company_id: string
          confirmado: boolean
          created_at: string
          evento_id: string
          id: string
          nombre: string
          num_personas: number
          project_id: string
          unidad_id: string
        }
        Insert: {
          asistio?: boolean | null
          company_id: string
          confirmado?: boolean
          created_at?: string
          evento_id: string
          id?: string
          nombre: string
          num_personas?: number
          project_id: string
          unidad_id: string
        }
        Update: {
          asistio?: boolean | null
          company_id?: string
          confirmado?: boolean
          created_at?: string
          evento_id?: string
          id?: string
          nombre?: string
          num_personas?: number
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registro_asistentes_evento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_asistentes_evento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_asistentes_evento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "registro_asistentes_evento_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "eventos_comunidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_asistentes_evento_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_asistentes_evento_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      registro_autoridades: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          documento_referencia: string | null
          fecha: string
          fecha_seguimiento: string | null
          hora_llegada: string | null
          hora_salida: string | null
          id: string
          motivo: string
          nombre_funcionario: string | null
          nombre_institucion: string | null
          observaciones: string | null
          project_id: string
          requiere_seguimiento: boolean
          resultado: string | null
          tipo_autoridad: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          documento_referencia?: string | null
          fecha?: string
          fecha_seguimiento?: string | null
          hora_llegada?: string | null
          hora_salida?: string | null
          id?: string
          motivo: string
          nombre_funcionario?: string | null
          nombre_institucion?: string | null
          observaciones?: string | null
          project_id: string
          requiere_seguimiento?: boolean
          resultado?: string | null
          tipo_autoridad?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          documento_referencia?: string | null
          fecha?: string
          fecha_seguimiento?: string | null
          hora_llegada?: string | null
          hora_salida?: string | null
          id?: string
          motivo?: string
          nombre_funcionario?: string | null
          nombre_institucion?: string | null
          observaciones?: string | null
          project_id?: string
          requiere_seguimiento?: boolean
          resultado?: string | null
          tipo_autoridad?: string
        }
        Relationships: [
          {
            foreignKeyName: "registro_autoridades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_autoridades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_autoridades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "registro_autoridades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      registro_recordatorios_log: {
        Row: {
          company_id: string | null
          created_at: string
          hito: string
          id: string
          registro_id: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          hito: string
          id?: string
          registro_id: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          hito?: string
          id?: string
          registro_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registro_recordatorios_log_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "registros"
            referencedColumns: ["id"]
          },
        ]
      }
      registros: {
        Row: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        Insert: {
          anulada_at?: string | null
          canon_aplicado?: number | null
          cliente_id?: string | null
          cliente_nombre?: string | null
          consumo?: number | null
          contador_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dias_servicio?: number | null
          emitida_at?: string | null
          es_reset?: boolean
          estado?: string | null
          factura_estado?: string | null
          fecha: string
          fecha_lectura_anterior?: string | null
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          foto?: string | null
          gps?: Json | null
          id?: string
          idempotency_key?: string | null
          iva_monto?: number | null
          iva_tasa?: number | null
          lectura_actual?: number | null
          lectura_anterior?: number | null
          lectura_final_retirada?: number | null
          mes?: string | null
          monto_calculado?: number | null
          monto_con_iva?: number | null
          monto_pagado?: number | null
          mora_aplicada_at?: string | null
          mora_monto?: number | null
          notas?: string | null
          origen?: string
          pagada_at?: string | null
          project_id?: string | null
          regla_mora_id?: string | null
          secuencia?: number | null
          tarifa_aplicada?: number | null
          tarifa_exceso_aplicada?: number | null
          tipo_cobro?: string | null
          total_a_pagar?: number | null
          vencida_at?: string | null
        }
        Update: {
          anulada_at?: string | null
          canon_aplicado?: number | null
          cliente_id?: string | null
          cliente_nombre?: string | null
          consumo?: number | null
          contador_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          dias_servicio?: number | null
          emitida_at?: string | null
          es_reset?: boolean
          estado?: string | null
          factura_estado?: string | null
          fecha?: string
          fecha_lectura_anterior?: string | null
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          foto?: string | null
          gps?: Json | null
          id?: string
          idempotency_key?: string | null
          iva_monto?: number | null
          iva_tasa?: number | null
          lectura_actual?: number | null
          lectura_anterior?: number | null
          lectura_final_retirada?: number | null
          mes?: string | null
          monto_calculado?: number | null
          monto_con_iva?: number | null
          monto_pagado?: number | null
          mora_aplicada_at?: string | null
          mora_monto?: number | null
          notas?: string | null
          origen?: string
          pagada_at?: string | null
          project_id?: string | null
          regla_mora_id?: string | null
          secuencia?: number | null
          tarifa_aplicada?: number | null
          tarifa_exceso_aplicada?: number | null
          tipo_cobro?: string | null
          total_a_pagar?: number | null
          vencida_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registros_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_contador_id_fkey"
            columns: ["contador_id"]
            isOneToOne: false
            referencedRelation: "contadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_regla_mora_id_fkey"
            columns: ["regla_mora_id"]
            isOneToOne: false
            referencedRelation: "reglas_mora_config"
            referencedColumns: ["id"]
          },
        ]
      }
      registros_calidad: {
        Row: {
          company_id: string | null
          created_at: string | null
          created_by: string | null
          cumple_total: boolean
          cumplimiento: Json
          fecha: string
          fuente_id: string | null
          id: string
          observaciones: string | null
          parametros: Json
          reporte_base64: string | null
          reporte_nombre: string | null
          reporte_path: string | null
          reporte_tipo: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cumple_total?: boolean
          cumplimiento?: Json
          fecha?: string
          fuente_id?: string | null
          id?: string
          observaciones?: string | null
          parametros?: Json
          reporte_base64?: string | null
          reporte_nombre?: string | null
          reporte_path?: string | null
          reporte_tipo?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          cumple_total?: boolean
          cumplimiento?: Json
          fecha?: string
          fuente_id?: string | null
          id?: string
          observaciones?: string | null
          parametros?: Json
          reporte_base64?: string | null
          reporte_nombre?: string | null
          reporte_path?: string | null
          reporte_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registros_calidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_calidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_calidad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "registros_calidad_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "fuentes_agua"
            referencedColumns: ["id"]
          },
        ]
      }
      registros_residuos: {
        Row: {
          cantidad_kg: number | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion_incidencia: string | null
          empresa_recolectora: string | null
          estado: string
          fecha: string
          id: string
          incidencia: boolean
          notas: string | null
          project_id: string
          punto_acopio: string | null
          registrado_por: string | null
          tipo_residuo: string
        }
        Insert: {
          cantidad_kg?: number | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion_incidencia?: string | null
          empresa_recolectora?: string | null
          estado?: string
          fecha?: string
          id?: string
          incidencia?: boolean
          notas?: string | null
          project_id: string
          punto_acopio?: string | null
          registrado_por?: string | null
          tipo_residuo?: string
        }
        Update: {
          cantidad_kg?: number | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion_incidencia?: string | null
          empresa_recolectora?: string | null
          estado?: string
          fecha?: string
          id?: string
          incidencia?: boolean
          notas?: string | null
          project_id?: string
          punto_acopio?: string | null
          registrado_por?: string | null
          tipo_residuo?: string
        }
        Relationships: [
          {
            foreignKeyName: "registros_residuos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_residuos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_residuos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "registros_residuos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      reglamento_condominio: {
        Row: {
          capitulo: string
          categoria: string
          company_id: string
          contenido: string
          created_at: string
          fecha_vigencia: string | null
          id: string
          notas: string | null
          numero_articulo: string
          project_id: string
          titulo: string
          version: string
          vigente: boolean
        }
        Insert: {
          capitulo: string
          categoria?: string
          company_id: string
          contenido: string
          created_at?: string
          fecha_vigencia?: string | null
          id?: string
          notas?: string | null
          numero_articulo: string
          project_id: string
          titulo: string
          version?: string
          vigente?: boolean
        }
        Update: {
          capitulo?: string
          categoria?: string
          company_id?: string
          contenido?: string
          created_at?: string
          fecha_vigencia?: string | null
          id?: string
          notas?: string | null
          numero_articulo?: string
          project_id?: string
          titulo?: string
          version?: string
          vigente?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reglamento_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglamento_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglamento_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reglamento_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      reglas_mora_config: {
        Row: {
          activa: boolean
          aplicar_sobre: string
          company_id: string
          created_at: string
          dias_vencimiento: number
          id: string
          nombre: string
          notas: string | null
          periodo_gracia: number
          project_id: string
          tipo: string
          valor: number
        }
        Insert: {
          activa?: boolean
          aplicar_sobre?: string
          company_id: string
          created_at?: string
          dias_vencimiento?: number
          id?: string
          nombre: string
          notas?: string | null
          periodo_gracia?: number
          project_id: string
          tipo?: string
          valor: number
        }
        Update: {
          activa?: boolean
          aplicar_sobre?: string
          company_id?: string
          created_at?: string
          dias_vencimiento?: number
          id?: string
          nombre?: string
          notas?: string | null
          periodo_gracia?: number
          project_id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "reglas_mora_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_mora_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_mora_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reglas_mora_config_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      reglas_notificacion: {
        Row: {
          activo: boolean
          canal: string
          company_id: string
          created_at: string
          destinatario: string
          dias_anticipacion: number | null
          evento: string
          id: string
          mensaje_template: string | null
          nombre: string
          project_id: string
        }
        Insert: {
          activo?: boolean
          canal?: string
          company_id: string
          created_at?: string
          destinatario?: string
          dias_anticipacion?: number | null
          evento: string
          id?: string
          mensaje_template?: string | null
          nombre: string
          project_id: string
        }
        Update: {
          activo?: boolean
          canal?: string
          company_id?: string
          created_at?: string
          destinatario?: string
          dias_anticipacion?: number | null
          evento?: string
          id?: string
          mensaje_template?: string | null
          nombre?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reglas_notificacion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_notificacion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reglas_notificacion_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reglas_notificacion_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      report_runs: {
        Row: {
          actor_id: string | null
          company_id: string
          error_msg: string | null
          format: string | null
          id: number
          rows_count: number | null
          status: string
          template_id: string
          triggered_at: string
          triggered_by: string
        }
        Insert: {
          actor_id?: string | null
          company_id: string
          error_msg?: string | null
          format?: string | null
          id?: number
          rows_count?: number | null
          status?: string
          template_id: string
          triggered_at?: string
          triggered_by: string
        }
        Update: {
          actor_id?: string | null
          company_id?: string
          error_msg?: string | null
          format?: string | null
          id?: number
          rows_count?: number | null
          status?: string
          template_id?: string
          triggered_at?: string
          triggered_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_runs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "report_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      report_templates: {
        Row: {
          columns: Json
          company_id: string
          created_at: string
          created_by: string | null
          default_format: string
          description: string | null
          filters: Json
          id: string
          last_run_at: string | null
          name: string
          project_id: string | null
          recipients: Json
          schedule_kind: string
          source_table: string
          updated_at: string
        }
        Insert: {
          columns?: Json
          company_id: string
          created_at?: string
          created_by?: string | null
          default_format?: string
          description?: string | null
          filters?: Json
          id?: string
          last_run_at?: string | null
          name: string
          project_id?: string | null
          recipients?: Json
          schedule_kind?: string
          source_table: string
          updated_at?: string
        }
        Update: {
          columns?: Json
          company_id?: string
          created_at?: string
          created_by?: string | null
          default_format?: string
          description?: string | null
          filters?: Json
          id?: string
          last_run_at?: string | null
          name?: string
          project_id?: string | null
          recipients?: Json
          schedule_kind?: string
          source_table?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "report_templates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      reservas_amenidades: {
        Row: {
          amenidad_id: string
          aprobada_at: string | null
          aprobada_por: string | null
          checkin_at: string | null
          checkin_foto_url: string | null
          checkin_por: string | null
          checkout_at: string | null
          checkout_foto_url: string | null
          checkout_por: string | null
          cliente_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          cuota_id: string | null
          cuota_retencion_id: string | null
          deposito_devuelto_at: string | null
          deposito_estado: string
          deposito_pagado: boolean
          deposito_retenido_monto: number | null
          deposito_retenido_motivo: string | null
          estado: string
          fecha: string
          hora_fin: string
          hora_inicio: string
          id: string
          metodo_pago_tarifa: string | null
          monto_tarifa: number | null
          no_show: boolean
          notas: string | null
          num_invitados: number
          observaciones_uso: string | null
          project_id: string
          rechazada_motivo: string | null
          recordatorio_enviado: boolean
          recordatorio_enviado_at: string | null
          reglamento_aceptado_at: string | null
          tarifa_pagada: boolean
          unidad_id: string
        }
        Insert: {
          amenidad_id: string
          aprobada_at?: string | null
          aprobada_por?: string | null
          checkin_at?: string | null
          checkin_foto_url?: string | null
          checkin_por?: string | null
          checkout_at?: string | null
          checkout_foto_url?: string | null
          checkout_por?: string | null
          cliente_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          cuota_id?: string | null
          cuota_retencion_id?: string | null
          deposito_devuelto_at?: string | null
          deposito_estado?: string
          deposito_pagado?: boolean
          deposito_retenido_monto?: number | null
          deposito_retenido_motivo?: string | null
          estado?: string
          fecha: string
          hora_fin: string
          hora_inicio: string
          id?: string
          metodo_pago_tarifa?: string | null
          monto_tarifa?: number | null
          no_show?: boolean
          notas?: string | null
          num_invitados?: number
          observaciones_uso?: string | null
          project_id: string
          rechazada_motivo?: string | null
          recordatorio_enviado?: boolean
          recordatorio_enviado_at?: string | null
          reglamento_aceptado_at?: string | null
          tarifa_pagada?: boolean
          unidad_id: string
        }
        Update: {
          amenidad_id?: string
          aprobada_at?: string | null
          aprobada_por?: string | null
          checkin_at?: string | null
          checkin_foto_url?: string | null
          checkin_por?: string | null
          checkout_at?: string | null
          checkout_foto_url?: string | null
          checkout_por?: string | null
          cliente_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          cuota_id?: string | null
          cuota_retencion_id?: string | null
          deposito_devuelto_at?: string | null
          deposito_estado?: string
          deposito_pagado?: boolean
          deposito_retenido_monto?: number | null
          deposito_retenido_motivo?: string | null
          estado?: string
          fecha?: string
          hora_fin?: string
          hora_inicio?: string
          id?: string
          metodo_pago_tarifa?: string | null
          monto_tarifa?: number | null
          no_show?: boolean
          notas?: string | null
          num_invitados?: number
          observaciones_uso?: string | null
          project_id?: string
          rechazada_motivo?: string | null
          recordatorio_enviado?: boolean
          recordatorio_enviado_at?: string | null
          reglamento_aceptado_at?: string | null
          tarifa_pagada?: boolean
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservas_amenidades_amenidad_id_fkey"
            columns: ["amenidad_id"]
            isOneToOne: false
            referencedRelation: "amenidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reservas_amenidades_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_cuota_retencion_id_fkey"
            columns: ["cuota_retencion_id"]
            isOneToOne: false
            referencedRelation: "cuotas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_amenidades_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_cargos_reserva: {
        Row: {
          categoria: string
          cobrado_en: string | null
          comisionable: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          estado: string
          fecha: string
          id: string
          justificacion: string | null
          moneda: string
          monto: number
          monto_cobrado: number | null
          monto_reconocido: number | null
          notas: string | null
          propiedad_id: string
          referencia: string | null
          reserva_id: string | null
          reserva_str_id: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          categoria?: string
          cobrado_en?: string | null
          comisionable?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          estado?: string
          fecha: string
          id?: string
          justificacion?: string | null
          moneda?: string
          monto: number
          monto_cobrado?: number | null
          monto_reconocido?: number | null
          notas?: string | null
          propiedad_id: string
          referencia?: string | null
          reserva_id?: string | null
          reserva_str_id?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          cobrado_en?: string | null
          comisionable?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          estado?: string
          fecha?: string
          id?: string
          justificacion?: string | null
          moneda?: string
          monto?: number
          monto_cobrado?: number | null
          monto_reconocido?: number | null
          notas?: string | null
          propiedad_id?: string
          referencia?: string | null
          reserva_id?: string | null
          reserva_str_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_cargos_reserva_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_cargos_reserva_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
          {
            foreignKeyName: "rentas_cargos_reserva_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "rentas_reservas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_cargos_reserva_reserva_str_id_fkey"
            columns: ["reserva_str_id"]
            isOneToOne: false
            referencedRelation: "reservas_str"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_conceptos: {
        Row: {
          activo: boolean
          bloque: string
          codigo: string
          comisionable: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          nombre: string
          orden: number
          signo: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          bloque: string
          codigo: string
          comisionable?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          nombre: string
          orden?: number
          signo?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          bloque?: string
          codigo?: string
          comisionable?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          nombre?: string
          orden?: number
          signo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_conceptos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_contratos: {
        Row: {
          comision_tarifas: Json | null
          company_id: string
          creado_por: string | null
          created_at: string
          deposito: number | null
          dia_pago: number | null
          documento_url: string | null
          estado: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          inquilino_email: string | null
          inquilino_identificacion: string | null
          inquilino_nombre: string
          inquilino_telefono: string | null
          moneda: string
          notas: string | null
          propiedad_id: string
          renta_mensual: number
          tipo: string
          updated_at: string
        }
        Insert: {
          comision_tarifas?: Json | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          dia_pago?: number | null
          documento_url?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio: string
          id?: string
          inquilino_email?: string | null
          inquilino_identificacion?: string | null
          inquilino_nombre: string
          inquilino_telefono?: string | null
          moneda?: string
          notas?: string | null
          propiedad_id: string
          renta_mensual: number
          tipo?: string
          updated_at?: string
        }
        Update: {
          comision_tarifas?: Json | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          dia_pago?: number | null
          documento_url?: string | null
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          inquilino_email?: string | null
          inquilino_identificacion?: string | null
          inquilino_nombre?: string
          inquilino_telefono?: string | null
          moneda?: string
          notas?: string | null
          propiedad_id?: string
          renta_mensual?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_contratos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_contratos_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      rentas_gastos: {
        Row: {
          a_cargo_de: string
          categoria: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          fecha: string
          moneda: string
          id: string
          monto: number
          notas: string | null
          propiedad_id: string
          proveedor: string | null
          updated_at: string
        }
        Insert: {
          a_cargo_de?: string
          categoria?: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          fecha: string
          moneda?: string
          id?: string
          monto: number
          notas?: string | null
          propiedad_id: string
          proveedor?: string | null
          updated_at?: string
        }
        Update: {
          a_cargo_de?: string
          categoria?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          fecha?: string
          moneda?: string
          id?: string
          monto?: number
          notas?: string | null
          propiedad_id?: string
          proveedor?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_gastos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_gastos_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      rentas_huespedes: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          es_menor: boolean
          fecha_nacimiento: string | null
          foto_documento_url: string | null
          foto_url: string | null
          id: string
          identificacion: string | null
          nombre: string
          propiedad_id: string
          reserva_id: string
          updated_at: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          nombre: string
          propiedad_id: string
          reserva_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          nombre?: string
          propiedad_id?: string
          reserva_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_huespedes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_huespedes_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
          {
            foreignKeyName: "rentas_huespedes_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "rentas_reservas"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_inventario: {
        Row: {
          ambiente: string | null
          cantidad: number
          categoria: string
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_revision: string | null
          fotos: string[]
          id: string
          nombre: string
          notas: string | null
          numero_serie: string | null
          propiedad_id: string
          updated_at: string
          valor_unitario: number | null
        }
        Insert: {
          ambiente?: string | null
          cantidad?: number
          categoria?: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_revision?: string | null
          fotos?: string[]
          id?: string
          nombre: string
          notas?: string | null
          numero_serie?: string | null
          propiedad_id: string
          updated_at?: string
          valor_unitario?: number | null
        }
        Update: {
          ambiente?: string | null
          cantidad?: number
          categoria?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_revision?: string | null
          fotos?: string[]
          id?: string
          nombre?: string
          notas?: string | null
          numero_serie?: string | null
          propiedad_id?: string
          updated_at?: string
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rentas_inventario_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_inventario_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      rentas_liquidaciones: {
        Row: {
          cancelacion_devuelto: number | null
          cancelacion_ingreso: number | null
          cancelacion_tipo: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          importes: Json
          moneda: string
          propiedad_id: string
          reserva_id: string | null
          reserva_str_id: string | null
          updated_at: string
        }
        Insert: {
          cancelacion_devuelto?: number | null
          cancelacion_ingreso?: number | null
          cancelacion_tipo?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          importes?: Json
          moneda?: string
          propiedad_id: string
          reserva_id?: string | null
          reserva_str_id?: string | null
          updated_at?: string
        }
        Update: {
          cancelacion_devuelto?: number | null
          cancelacion_ingreso?: number | null
          cancelacion_tipo?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          importes?: Json
          moneda?: string
          propiedad_id?: string
          reserva_id?: string | null
          reserva_str_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_liquidaciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_liquidaciones_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
          {
            foreignKeyName: "rentas_liquidaciones_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "rentas_reservas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_liquidaciones_reserva_str_id_fkey"
            columns: ["reserva_str_id"]
            isOneToOne: false
            referencedRelation: "reservas_str"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_notas_cobro: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          emitida_en: string | null
          estado: string
          id: string
          lineas: Json
          moneda: string
          notas: string | null
          numero: number | null
          pagada_en: string | null
          periodo: string
          propiedad_id: string
          total: number
          updated_at: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          emitida_en?: string | null
          estado?: string
          id?: string
          lineas?: Json
          moneda?: string
          notas?: string | null
          numero?: number | null
          pagada_en?: string | null
          periodo: string
          propiedad_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          emitida_en?: string | null
          estado?: string
          id?: string
          lineas?: Json
          moneda?: string
          notas?: string | null
          numero?: number | null
          pagada_en?: string | null
          periodo?: string
          propiedad_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_notas_cobro_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_notas_cobro_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      rentas_propiedades: {
        Row: {
          area_m2: number | null
          banos: number | null
          capacidad: number | null
          ciudad: string | null
          codigo: string | null
          comision_pct: number | null
          company_id: string
          creado_por: string | null
          created_at: string
          direccion: string | null
          estado: string
          hora_check_in: string | null
          hora_check_out: string | null
          habitaciones: number | null
          id: string
          nombre: string
          notas: string | null
          project_id: string | null
          propietario_email: string | null
          propietario_nombre: string | null
          propietario_telefono: string | null
          tarifa_base: number | null
          tarifa_limpieza: number | null
          tipo_detalle: string | null
          tipo_renta: string
          unidad_id: string | null
          updated_at: string
        }
        Insert: {
          area_m2?: number | null
          banos?: number | null
          capacidad?: number | null
          ciudad?: string | null
          codigo?: string | null
          comision_pct?: number | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          direccion?: string | null
          estado?: string
          hora_check_in?: string | null
          hora_check_out?: string | null
          habitaciones?: number | null
          id?: string
          nombre: string
          notas?: string | null
          project_id?: string | null
          propietario_email?: string | null
          propietario_nombre?: string | null
          propietario_telefono?: string | null
          tarifa_base?: number | null
          tarifa_limpieza?: number | null
          tipo_detalle?: string | null
          tipo_renta?: string
          unidad_id?: string | null
          updated_at?: string
        }
        Update: {
          area_m2?: number | null
          banos?: number | null
          capacidad?: number | null
          ciudad?: string | null
          codigo?: string | null
          comision_pct?: number | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          direccion?: string | null
          estado?: string
          hora_check_in?: string | null
          hora_check_out?: string | null
          habitaciones?: number | null
          id?: string
          nombre?: string
          notas?: string | null
          project_id?: string | null
          propietario_email?: string | null
          propietario_nombre?: string | null
          propietario_telefono?: string | null
          tarifa_base?: number | null
          tarifa_limpieza?: number | null
          tipo_detalle?: string | null
          tipo_renta?: string
          unidad_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_propiedades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_propiedades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_propiedades_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      rentas_reservas: {
        Row: {
          codigo_confirmacion: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_entrada: string
          fecha_reservacion: string | null
          fecha_salida: string
          foto_documento_url: string | null
          foto_url: string | null
          hora_llegada_estimada: string | null
          hora_salida_estimada: string | null
          huesped_email: string | null
          huesped_pais: string | null
          huesped_nombre: string
          huesped_telefono: string | null
          id: string
          monto_noche: number | null
          monto_total: number | null
          notas: string | null
          num_bebes: number
          num_huespedes: number
          num_mascotas: number
          num_ninos: number
          plataforma: string
          politica_cancelacion: string | null
          propiedad_id: string
          updated_at: string
        }
        Insert: {
          codigo_confirmacion?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_entrada: string
          fecha_reservacion?: string | null
          fecha_salida: string
          foto_documento_url?: string | null
          foto_url?: string | null
          hora_llegada_estimada?: string | null
          hora_salida_estimada?: string | null
          huesped_email?: string | null
          huesped_pais?: string | null
          huesped_nombre: string
          huesped_telefono?: string | null
          id?: string
          monto_noche?: number | null
          monto_total?: number | null
          notas?: string | null
          num_bebes?: number
          num_huespedes?: number
          num_mascotas?: number
          num_ninos?: number
          plataforma?: string
          politica_cancelacion?: string | null
          propiedad_id: string
          updated_at?: string
        }
        Update: {
          codigo_confirmacion?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_entrada?: string
          fecha_reservacion?: string | null
          fecha_salida?: string
          foto_documento_url?: string | null
          foto_url?: string | null
          hora_llegada_estimada?: string | null
          hora_salida_estimada?: string | null
          huesped_email?: string | null
          huesped_pais?: string | null
          huesped_nombre?: string
          huesped_telefono?: string | null
          id?: string
          monto_noche?: number | null
          monto_total?: number | null
          notas?: string | null
          num_bebes?: number
          num_huespedes?: number
          num_mascotas?: number
          num_ninos?: number
          plataforma?: string
          politica_cancelacion?: string | null
          propiedad_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentas_reservas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentas_reservas_propiedad_fk"
            columns: ["propiedad_id", "company_id"]
            isOneToOne: false
            referencedRelation: "rentas_propiedades"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      reservas_str: {
        Row: {
          codigo_confirmacion: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_entrada: string
          fecha_reservacion: string | null
          fecha_salida: string
          foto_documento_url: string | null
          foto_url: string | null
          hora_llegada_estimada: string | null
          hora_salida_estimada: string | null
          huesped_email: string | null
          huesped_pais: string | null
          huesped_nombre: string
          huesped_telefono: string | null
          id: string
          mascotas: boolean
          monto_noche: number | null
          monto_total: number | null
          notas: string | null
          num_adultos: number
          num_bebes: number
          num_ninos: number
          plataforma: string
          politica_cancelacion: string | null
          project_id: string
          unidad_id: string | null
        }
        Insert: {
          codigo_confirmacion?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_entrada: string
          fecha_reservacion?: string | null
          fecha_salida: string
          foto_documento_url?: string | null
          foto_url?: string | null
          hora_llegada_estimada?: string | null
          hora_salida_estimada?: string | null
          huesped_email?: string | null
          huesped_pais?: string | null
          huesped_nombre: string
          huesped_telefono?: string | null
          id?: string
          mascotas?: boolean
          monto_noche?: number | null
          monto_total?: number | null
          notas?: string | null
          num_adultos?: number
          num_bebes?: number
          num_ninos?: number
          plataforma?: string
          politica_cancelacion?: string | null
          project_id: string
          unidad_id?: string | null
        }
        Update: {
          codigo_confirmacion?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_entrada?: string
          fecha_reservacion?: string | null
          fecha_salida?: string
          foto_documento_url?: string | null
          foto_url?: string | null
          hora_llegada_estimada?: string | null
          hora_salida_estimada?: string | null
          huesped_email?: string | null
          huesped_pais?: string | null
          huesped_nombre?: string
          huesped_telefono?: string | null
          id?: string
          mascotas?: boolean
          monto_noche?: number | null
          monto_total?: number | null
          notas?: string | null
          num_adultos?: number
          num_bebes?: number
          num_ninos?: number
          plataforma?: string
          politica_cancelacion?: string | null
          project_id?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservas_str_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_str_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_str_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "reservas_str_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservas_str_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      respuestas_encuesta: {
        Row: {
          company_id: string
          created_at: string
          encuesta_id: string
          id: string
          nombre_respondente: string | null
          project_id: string
          respuestas: Json
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          encuesta_id: string
          id?: string
          nombre_respondente?: string | null
          project_id: string
          respuestas?: Json
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          encuesta_id?: string
          id?: string
          nombre_respondente?: string | null
          project_id?: string
          respuestas?: Json
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "respuestas_encuesta_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respuestas_encuesta_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respuestas_encuesta_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "respuestas_encuesta_encuesta_id_fkey"
            columns: ["encuesta_id"]
            isOneToOne: false
            referencedRelation: "encuestas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respuestas_encuesta_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respuestas_encuesta_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      revisiones_tarea: {
        Row: {
          bloque_id: string
          comentario: string | null
          creado_por: string | null
          created_at: string | null
          estado: string
          id: string
          revisado_en: string | null
          revisado_por: string | null
          tarea_id: string
        }
        Insert: {
          bloque_id: string
          comentario?: string | null
          creado_por?: string | null
          created_at?: string | null
          estado?: string
          id?: string
          revisado_en?: string | null
          revisado_por?: string | null
          tarea_id: string
        }
        Update: {
          bloque_id?: string
          comentario?: string | null
          creado_por?: string | null
          created_at?: string | null
          estado?: string
          id?: string
          revisado_en?: string | null
          revisado_por?: string | null
          tarea_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revisiones_tarea_bloque_id_fkey"
            columns: ["bloque_id"]
            isOneToOne: false
            referencedRelation: "bloques_turno"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revisiones_tarea_revisado_por_fkey"
            columns: ["revisado_por"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revisiones_tarea_tarea_id_fkey"
            columns: ["tarea_id"]
            isOneToOne: false
            referencedRelation: "tareas_bloque"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          effect: string
          permission_key: string
          role_id: string
        }
        Insert: {
          created_at?: string
          effect?: string
          permission_key: string
          role_id: string
        }
        Update: {
          created_at?: string
          effect?: string
          permission_key?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          cloned_from_role_id: string | null
          color: string | null
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
          service: string | null
          updated_at: string
          user_override_for: string | null
        }
        Insert: {
          cloned_from_role_id?: string | null
          color?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          service?: string | null
          updated_at?: string
          user_override_for?: string | null
        }
        Update: {
          cloned_from_role_id?: string | null
          color?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          service?: string | null
          updated_at?: string
          user_override_for?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roles_cloned_from_role_id_fkey"
            columns: ["cloned_from_role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "roles_user_override_for_fkey"
            columns: ["user_override_for"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      rondas_seguridad: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fin: string | null
          guardia_id: string | null
          id: string
          inicio: string
          notas: string | null
          project_id: string
          ruta_id: string | null
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fin?: string | null
          guardia_id?: string | null
          id?: string
          inicio?: string
          notas?: string | null
          project_id: string
          ruta_id?: string | null
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fin?: string | null
          guardia_id?: string | null
          id?: string
          inicio?: string
          notas?: string | null
          project_id?: string
          ruta_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rondas_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rondas_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rondas_seguridad_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "rondas_seguridad_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rondas_seguridad_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas_ronda"
            referencedColumns: ["id"]
          },
        ]
      }
      rrhh_cargos: {
        Row: {
          activo: boolean
          codigo: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          icono: string
          id: string
          nombre: string
          orden: number
          project_id: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          codigo: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre: string
          orden?: number
          project_id: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          codigo?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre?: string
          orden?: number
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rrhh_cargos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rrhh_cargos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rrhh_tipos_turno: {
        Row: {
          activo: boolean
          codigo: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          icono: string
          id: string
          nombre: string
          orden: number
          project_id: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          codigo: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre: string
          orden?: number
          project_id: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          codigo?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          icono?: string
          id?: string
          nombre?: string
          orden?: number
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rrhh_tipos_turno_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rrhh_tipos_turno_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ruta_ocurrencias: {
        Row: {
          company_id: string | null
          completada_at: string | null
          completada_por: string | null
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          hora: string | null
          id: string
          project_id: string | null
          recordatorio_enviado: boolean
          recordatorio_enviado_at: string | null
          ruta_id: string
        }
        Insert: {
          company_id?: string | null
          completada_at?: string | null
          completada_por?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha: string
          hora?: string | null
          id?: string
          project_id?: string | null
          recordatorio_enviado?: boolean
          recordatorio_enviado_at?: string | null
          ruta_id: string
        }
        Update: {
          company_id?: string | null
          completada_at?: string | null
          completada_por?: string | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          hora?: string | null
          id?: string
          project_id?: string | null
          recordatorio_enviado?: boolean
          recordatorio_enviado_at?: string | null
          ruta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ruta_ocurrencias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ruta_ocurrencias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ruta_ocurrencias_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "ruta_ocurrencias_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ruta_ocurrencias_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas: {
        Row: {
          asignado_a: string | null
          asignado_email: string | null
          asignado_nombre: string | null
          asignado_telefono: string | null
          cliente_ids: Json
          company_id: string | null
          completada: boolean
          completada_por: string | null
          contador_ids: Json
          creado_por: string | null
          created_at: string
          descripcion: string | null
          dia_mes: number | null
          dias_semana: Json
          fecha_fin: string | null
          fecha_inicio: string | null
          fecha_programada: string | null
          fechas_especificas: Json
          frecuencia: string
          hora_programada: string | null
          id: string
          intervalo_dias: number | null
          nombre: string
          project_id: string | null
          recordatorio_anticipacion_min: number
          recordatorio_canales: Json
          recurrencia_activa: boolean
          tipo_ruta: string
          unidad_ids: Json
        }
        Insert: {
          asignado_a?: string | null
          asignado_email?: string | null
          asignado_nombre?: string | null
          asignado_telefono?: string | null
          cliente_ids?: Json
          company_id?: string | null
          completada?: boolean
          completada_por?: string | null
          contador_ids?: Json
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          dia_mes?: number | null
          dias_semana?: Json
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_programada?: string | null
          fechas_especificas?: Json
          frecuencia?: string
          hora_programada?: string | null
          id?: string
          intervalo_dias?: number | null
          nombre: string
          project_id?: string | null
          recordatorio_anticipacion_min?: number
          recordatorio_canales?: Json
          recurrencia_activa?: boolean
          tipo_ruta?: string
          unidad_ids?: Json
        }
        Update: {
          asignado_a?: string | null
          asignado_email?: string | null
          asignado_nombre?: string | null
          asignado_telefono?: string | null
          cliente_ids?: Json
          company_id?: string | null
          completada?: boolean
          completada_por?: string | null
          contador_ids?: Json
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          dia_mes?: number | null
          dias_semana?: Json
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_programada?: string | null
          fechas_especificas?: Json
          frecuencia?: string
          hora_programada?: string | null
          id?: string
          intervalo_dias?: number | null
          nombre?: string
          project_id?: string | null
          recordatorio_anticipacion_min?: number
          recordatorio_canales?: Json
          recurrencia_activa?: boolean
          tipo_ruta?: string
          unidad_ids?: Json
        }
        Relationships: [
          {
            foreignKeyName: "rutas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "rutas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas_ronda: {
        Row: {
          activo: boolean
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          project_id: string
          tiempo_estimado_min: number | null
        }
        Insert: {
          activo?: boolean
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          project_id: string
          tiempo_estimado_min?: number | null
        }
        Update: {
          activo?: boolean
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          project_id?: string
          tiempo_estimado_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rutas_ronda_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_actividades: {
        Row: {
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          notas: string | null
          obligatoria: boolean
          orden: number
          plantilla_tarea_id: string
          project_id: string
          rutina_area_id: string | null
          rutina_id: string
        }
        Insert: {
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          obligatoria?: boolean
          orden?: number
          plantilla_tarea_id: string
          project_id: string
          rutina_area_id?: string | null
          rutina_id: string
        }
        Update: {
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          obligatoria?: boolean
          orden?: number
          plantilla_tarea_id?: string
          project_id?: string
          rutina_area_id?: string | null
          rutina_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_act_parada_fk"
            columns: ["rutina_area_id", "rutina_id"]
            isOneToOne: false
            referencedRelation: "rutina_areas"
            referencedColumns: ["id", "rutina_id"]
          },
          {
            foreignKeyName: "rutina_act_plantilla_fk"
            columns: ["plantilla_tarea_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_tarea_cargo"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "rutina_act_rutina_fk"
            columns: ["rutina_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "rutinas_limpieza"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "rutina_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_actividades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "rutina_actividades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_areas: {
        Row: {
          area_id: string
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          notas: string | null
          orden: number
          project_id: string
          rutina_id: string
        }
        Insert: {
          area_id: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          orden?: number
          project_id: string
          rutina_id: string
        }
        Update: {
          area_id?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          notas?: string | null
          orden?: number
          project_id?: string
          rutina_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_areas_area_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "rutina_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_areas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "rutina_areas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_areas_rutina_fk"
            columns: ["rutina_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "rutinas_limpieza"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      rutinas_limpieza: {
        Row: {
          activa: boolean
          area_id: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          orden: number
          plantilla_horario_id: string | null
          project_id: string
          servicio: string
        }
        Insert: {
          activa?: boolean
          area_id?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          orden?: number
          plantilla_horario_id?: string | null
          project_id: string
          servicio?: string
        }
        Update: {
          activa?: boolean
          area_id?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          orden?: number
          plantilla_horario_id?: string | null
          project_id?: string
          servicio?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutinas_limpieza_area_fk"
            columns: ["area_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "rutinas_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutinas_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutinas_limpieza_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "rutinas_limpieza_horario_fk"
            columns: ["plantilla_horario_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "plantillas_horario"
            referencedColumns: ["id", "company_id", "project_id"]
          },
          {
            foreignKeyName: "rutinas_limpieza_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      sanciones_condominio: {
        Row: {
          company_id: string
          concepto: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_emision: string
          fecha_vencimiento: string | null
          id: string
          infraccion_id: string | null
          monto: number
          observaciones: string | null
          project_id: string
          unidad_id: string
        }
        Insert: {
          company_id: string
          concepto: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          infraccion_id?: string | null
          monto?: number
          observaciones?: string | null
          project_id: string
          unidad_id: string
        }
        Update: {
          company_id?: string
          concepto?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          infraccion_id?: string | null
          monto?: number
          observaciones?: string | null
          project_id?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sanciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanciones_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "sanciones_condominio_infraccion_id_fkey"
            columns: ["infraccion_id"]
            isOneToOne: false
            referencedRelation: "infracciones_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanciones_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sanciones_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      security_logs: {
        Row: {
          details: Json | null
          event_type: string
          id: string
          ip_address: string | null
          timestamp: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          details?: Json | null
          event_type: string
          id?: string
          ip_address?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          details?: Json | null
          event_type?: string
          id?: string
          ip_address?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      seguimiento_acuerdos: {
        Row: {
          acta_id: string | null
          company_id: string
          created_at: string
          descripcion: string | null
          estado: string
          fecha_limite: string | null
          id: string
          notas_seguimiento: string | null
          project_id: string
          responsable: string | null
          titulo: string
        }
        Insert: {
          acta_id?: string | null
          company_id: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_limite?: string | null
          id?: string
          notas_seguimiento?: string | null
          project_id: string
          responsable?: string | null
          titulo: string
        }
        Update: {
          acta_id?: string | null
          company_id?: string
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_limite?: string | null
          id?: string
          notas_seguimiento?: string | null
          project_id?: string
          responsable?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_acuerdos_acta_id_fkey"
            columns: ["acta_id"]
            isOneToOne: false
            referencedRelation: "actas_reunion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimiento_acuerdos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimiento_acuerdos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimiento_acuerdos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "seguimiento_acuerdos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      servicios_housekeeping: {
        Row: {
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          id: string
          notas: string | null
          project_id: string
          responsable: string | null
          responsable_asignado_en: string | null
          responsable_asignado_por: string | null
          responsable_user_id: string | null
          reserva_str_id: string | null
          reserva_str_resumen: Json | null
          inconvenientes: string | null
          informe_enviado_en: string | null
          informe_enviado_por: string | null
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          notas?: string | null
          project_id: string
          responsable?: string | null
          responsable_asignado_en?: string | null
          responsable_asignado_por?: string | null
          responsable_user_id?: string | null
          reserva_str_id?: string | null
          reserva_str_resumen?: Json | null
          inconvenientes?: string | null
          informe_enviado_en?: string | null
          informe_enviado_por?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          hora_fin?: string | null
          hora_inicio?: string | null
          id?: string
          notas?: string | null
          project_id?: string
          responsable?: string | null
          responsable_asignado_en?: string | null
          responsable_asignado_por?: string | null
          responsable_user_id?: string | null
          reserva_str_id?: string | null
          reserva_str_resumen?: Json | null
          inconvenientes?: string | null
          informe_enviado_en?: string | null
          informe_enviado_por?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "servicios_housekeeping_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_responsable_user_id_fkey"
            columns: ["responsable_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_reserva_str_id_fkey"
            columns: ["reserva_str_id"]
            isOneToOne: false
            referencedRelation: "reservas_str"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servicios_housekeeping_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitud_mudanza_unidad: {
        Row: {
          aprobado_por: string | null
          ascensor_reservado: boolean
          cliente_id: string | null
          comentario_admin: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          deposito_pagado: boolean
          deposito_requerido: boolean
          descripcion: string | null
          empresa_mudanza: string | null
          estado: string
          fecha_autorizada: string | null
          fecha_resolucion: string | null
          fecha_solicitada: string | null
          hora_autorizada: string | null
          hora_fin: string | null
          hora_solicitada: string | null
          id: string
          imagenes: string[] | null
          monto_deposito: number | null
          notas: string | null
          project_id: string
          telefono: string | null
          tipo_mudanza: string
          unidad_id: string
        }
        Insert: {
          aprobado_por?: string | null
          ascensor_reservado?: boolean
          cliente_id?: string | null
          comentario_admin?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          deposito_pagado?: boolean
          deposito_requerido?: boolean
          descripcion?: string | null
          empresa_mudanza?: string | null
          estado?: string
          fecha_autorizada?: string | null
          fecha_resolucion?: string | null
          fecha_solicitada?: string | null
          hora_autorizada?: string | null
          hora_fin?: string | null
          hora_solicitada?: string | null
          id?: string
          imagenes?: string[] | null
          monto_deposito?: number | null
          notas?: string | null
          project_id: string
          telefono?: string | null
          tipo_mudanza: string
          unidad_id: string
        }
        Update: {
          aprobado_por?: string | null
          ascensor_reservado?: boolean
          cliente_id?: string | null
          comentario_admin?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          deposito_pagado?: boolean
          deposito_requerido?: boolean
          descripcion?: string | null
          empresa_mudanza?: string | null
          estado?: string
          fecha_autorizada?: string | null
          fecha_resolucion?: string | null
          fecha_solicitada?: string | null
          hora_autorizada?: string | null
          hora_fin?: string | null
          hora_solicitada?: string | null
          id?: string
          imagenes?: string[] | null
          monto_deposito?: number | null
          notas?: string | null
          project_id?: string
          telefono?: string | null
          tipo_mudanza?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitud_mudanza_unidad_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitud_renta_unidad: {
        Row: {
          aprobado_por: string | null
          aprobado_por_user_id: string | null
          arrendatario_email: string | null
          arrendatario_identificacion: string | null
          arrendatario_nombre: string | null
          arrendatario_telefono: string | null
          cliente_id: string | null
          comentario_admin: string | null
          company_id: string
          contrato_id: string | null
          creado_por: string | null
          created_at: string
          deposito: number | null
          dia_pago: number | null
          documentos: Json
          estado: string
          fecha_fin: string | null
          fecha_inicio: string | null
          fecha_resolucion: string | null
          id: string
          monto_renta: number | null
          motivo: string | null
          motivo_sin_contrato: string | null
          notas_contrato: string | null
          project_id: string
          resp_agua: string | null
          resp_basura: string | null
          resp_electricidad: string | null
          resp_internet: string | null
          resp_mantenimiento: string | null
          resp_telefonia: string | null
          tipo_aprobado: string | null
          tipo_renta: string
          unidad_id: string
        }
        Insert: {
          aprobado_por?: string | null
          aprobado_por_user_id?: string | null
          arrendatario_email?: string | null
          arrendatario_identificacion?: string | null
          arrendatario_nombre?: string | null
          arrendatario_telefono?: string | null
          cliente_id?: string | null
          comentario_admin?: string | null
          company_id: string
          contrato_id?: string | null
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          dia_pago?: number | null
          documentos?: Json
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_resolucion?: string | null
          id?: string
          monto_renta?: number | null
          motivo?: string | null
          motivo_sin_contrato?: string | null
          notas_contrato?: string | null
          project_id: string
          resp_agua?: string | null
          resp_basura?: string | null
          resp_electricidad?: string | null
          resp_internet?: string | null
          resp_mantenimiento?: string | null
          resp_telefonia?: string | null
          tipo_aprobado?: string | null
          tipo_renta?: string
          unidad_id: string
        }
        Update: {
          aprobado_por?: string | null
          aprobado_por_user_id?: string | null
          arrendatario_email?: string | null
          arrendatario_identificacion?: string | null
          arrendatario_nombre?: string | null
          arrendatario_telefono?: string | null
          cliente_id?: string | null
          comentario_admin?: string | null
          company_id?: string
          contrato_id?: string | null
          creado_por?: string | null
          created_at?: string
          deposito?: number | null
          dia_pago?: number | null
          documentos?: Json
          estado?: string
          fecha_fin?: string | null
          fecha_inicio?: string | null
          fecha_resolucion?: string | null
          id?: string
          monto_renta?: number | null
          motivo?: string | null
          motivo_sin_contrato?: string | null
          notas_contrato?: string | null
          project_id?: string
          resp_agua?: string | null
          resp_basura?: string | null
          resp_electricidad?: string | null
          resp_internet?: string | null
          resp_mantenimiento?: string | null
          resp_telefonia?: string | null
          tipo_aprobado?: string | null
          tipo_renta?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitud_renta_unidad_aprobado_por_user_id_fkey"
            columns: ["aprobado_por_user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitud_renta_unidad_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_arrendamiento"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes_certificado: {
        Row: {
          aprobado_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          estado: string
          fecha_aprobacion: string | null
          fecha_entrega: string | null
          fecha_solicitud: string
          id: string
          motivo: string | null
          observaciones: string | null
          project_id: string
          solicitante: string
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          aprobado_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_aprobacion?: string | null
          fecha_entrega?: string | null
          fecha_solicitud?: string
          id?: string
          motivo?: string | null
          observaciones?: string | null
          project_id: string
          solicitante: string
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          aprobado_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          estado?: string
          fecha_aprobacion?: string | null
          fecha_entrega?: string | null
          fecha_solicitud?: string
          id?: string
          motivo?: string | null
          observaciones?: string | null
          project_id?: string
          solicitante?: string
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_certificado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_certificado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_certificado_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "solicitudes_certificado_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_certificado_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes_concierge: {
        Row: {
          atendido_por: string | null
          company_id: string
          costo: number | null
          creado_por: string | null
          created_at: string
          descripcion: string
          estado: string
          fecha_solicitud: string
          hora_solicitud: string | null
          id: string
          notas_staff: string | null
          project_id: string
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          atendido_por?: string | null
          company_id: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion: string
          estado?: string
          fecha_solicitud?: string
          hora_solicitud?: string | null
          id?: string
          notas_staff?: string | null
          project_id: string
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          atendido_por?: string | null
          company_id?: string
          costo?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          estado?: string
          fecha_solicitud?: string
          hora_solicitud?: string | null
          id?: string
          notas_staff?: string | null
          project_id?: string
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_concierge_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_concierge_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_concierge_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "solicitudes_concierge_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_concierge_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes_residente: {
        Row: {
          atendido_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          estado: string
          fecha_limite: string | null
          id: string
          prioridad: string
          project_id: string
          respuesta: string | null
          tipo: string
          unidad_id: string | null
        }
        Insert: {
          atendido_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          estado?: string
          fecha_limite?: string | null
          id?: string
          prioridad?: string
          project_id: string
          respuesta?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Update: {
          atendido_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          estado?: string
          fecha_limite?: string | null
          id?: string
          prioridad?: string
          project_id?: string
          respuesta?: string | null
          tipo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_residente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_residente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_residente_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "solicitudes_residente_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_residente_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_webhook_events: {
        Row: {
          error_message: string | null
          estado: string
          event_id: string
          event_type: string
          intentos: number
          livemode: boolean
          payload: Json
          processed_at: string | null
          received_at: string
        }
        Insert: {
          error_message?: string | null
          estado?: string
          event_id: string
          event_type: string
          intentos?: number
          livemode?: boolean
          payload: Json
          processed_at?: string | null
          received_at?: string
        }
        Update: {
          error_message?: string | null
          estado?: string
          event_id?: string
          event_type?: string
          intentos?: number
          livemode?: boolean
          payload?: Json
          processed_at?: string | null
          received_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_cycle: string
          cancel_at_period_end: boolean
          canceled_at: string | null
          company_id: string
          created_at: string
          current_period_end: string
          current_period_start: string
          id: string
          past_due_since: string | null
          plan_id: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_end: string | null
          updated_at: string
        }
        Insert: {
          billing_cycle?: string
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          company_id: string
          created_at?: string
          current_period_end: string
          current_period_start?: string
          id?: string
          past_due_since?: string | null
          plan_id: string
          status: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
        }
        Update: {
          billing_cycle?: string
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          company_id?: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          past_due_since?: string | null
          plan_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      sugerencias_condominio: {
        Row: {
          anonima: boolean
          categoria: string
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          estado: string
          fecha_respuesta: string | null
          id: string
          project_id: string
          respondido_por: string | null
          respuesta: string | null
          respuesta_sellada_por: string | null
          titulo: string
          unidad_id: string | null
        }
        Insert: {
          anonima?: boolean
          categoria?: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          descripcion: string
          estado?: string
          fecha_respuesta?: string | null
          id?: string
          project_id: string
          respondido_por?: string | null
          respuesta?: string | null
          respuesta_sellada_por?: string | null
          titulo: string
          unidad_id?: string | null
        }
        Update: {
          anonima?: boolean
          categoria?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          descripcion?: string
          estado?: string
          fecha_respuesta?: string | null
          id?: string
          project_id?: string
          respondido_por?: string | null
          respuesta?: string | null
          respuesta_sellada_por?: string | null
          titulo?: string
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sugerencias_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sugerencias_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sugerencias_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "sugerencias_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sugerencias_condominio_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      suministros_condominio: {
        Row: {
          activo: boolean
          categoria: string
          company_id: string
          costo_unitario: number | null
          creado_por: string | null
          created_at: string
          foto_url: string | null
          fotos: string[]
          id: string
          nombre: string
          notas: string | null
          project_id: string
          proveedor: string | null
          proveedor_id: string | null
          rendimiento: number | null
          rendimiento_unidad: string | null
          stock_actual: number
          stock_minimo: number
          ubicacion: string | null
          unidad_medida: string
        }
        Insert: {
          activo?: boolean
          categoria?: string
          company_id: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          foto_url?: string | null
          fotos?: string[]
          id?: string
          nombre: string
          notas?: string | null
          project_id: string
          proveedor?: string | null
          proveedor_id?: string | null
          rendimiento?: number | null
          rendimiento_unidad?: string | null
          stock_actual?: number
          stock_minimo?: number
          ubicacion?: string | null
          unidad_medida?: string
        }
        Update: {
          activo?: boolean
          categoria?: string
          company_id?: string
          costo_unitario?: number | null
          creado_por?: string | null
          created_at?: string
          foto_url?: string | null
          fotos?: string[]
          id?: string
          nombre?: string
          notas?: string | null
          project_id?: string
          proveedor?: string | null
          proveedor_id?: string | null
          rendimiento?: number | null
          rendimiento_unidad?: string | null
          stock_actual?: number
          stock_minimo?: number
          ubicacion?: string | null
          unidad_medida?: string
        }
        Relationships: [
          {
            foreignKeyName: "suministros_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suministros_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suministros_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "suministros_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tarea_bloque_suministros: {
        Row: {
          cantidad_planificada: number
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          motivo_no_usado: string | null
          movimiento_id: string | null
          no_usado_en: string | null
          nombre_suministro: string
          project_id: string
          suministro_id: string
          tarea_id: string
          unidad_medida: string
        }
        Insert: {
          cantidad_planificada: number
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          motivo_no_usado?: string | null
          movimiento_id?: string | null
          no_usado_en?: string | null
          nombre_suministro: string
          project_id: string
          suministro_id: string
          tarea_id: string
          unidad_medida: string
        }
        Update: {
          cantidad_planificada?: number
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          motivo_no_usado?: string | null
          movimiento_id?: string | null
          no_usado_en?: string | null
          nombre_suministro?: string
          project_id?: string
          suministro_id?: string
          tarea_id?: string
          unidad_medida?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarea_bloque_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarea_bloque_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarea_bloque_suministros_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tarea_bloque_suministros_movimiento_id_fkey"
            columns: ["movimiento_id"]
            isOneToOne: false
            referencedRelation: "movimientos_suministro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarea_bloque_suministros_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarea_bloque_suministros_tarea_id_fkey"
            columns: ["tarea_id"]
            isOneToOne: false
            referencedRelation: "tareas_bloque"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tbs_suministro_fk"
            columns: ["suministro_id", "company_id", "project_id"]
            isOneToOne: false
            referencedRelation: "suministros_condominio"
            referencedColumns: ["id", "company_id", "project_id"]
          },
        ]
      }
      tareas_bloque: {
        Row: {
          anulada_en: string | null
          anulada_por: string | null
          area_id: string | null
          bloque_id: string
          checklist: Json
          checklist_completado: Json
          completada_en: string | null
          completado_por: string | null
          creado_por: string | null
          created_at: string
          descripcion: string | null
          duracion_estimada_min: number | null
          estado: string
          evidencia_texto: string | null
          foto_url: string | null
          foto_urls: Json
          icono: string | null
          id: string
          instrucciones_seguridad: string | null
          motivo_anulacion: string | null
          motivo_sin_evidencia: string | null
          notas_operativo: string | null
          novedad: string | null
          obligatoria: boolean
          orden: number | null
          plantilla_id: string | null
          prioridad: string | null
          requiere_checklist: boolean
          requiere_comentario: boolean
          requiere_foto: boolean
          requiere_mantenimiento: boolean
          rutina_id: string | null
          titulo: string
        }
        Insert: {
          anulada_en?: string | null
          anulada_por?: string | null
          area_id?: string | null
          bloque_id: string
          checklist?: Json
          checklist_completado?: Json
          completada_en?: string | null
          completado_por?: string | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          duracion_estimada_min?: number | null
          estado?: string
          evidencia_texto?: string | null
          foto_url?: string | null
          foto_urls?: Json
          icono?: string | null
          id?: string
          instrucciones_seguridad?: string | null
          motivo_anulacion?: string | null
          motivo_sin_evidencia?: string | null
          notas_operativo?: string | null
          novedad?: string | null
          obligatoria?: boolean
          orden?: number | null
          plantilla_id?: string | null
          prioridad?: string | null
          requiere_checklist?: boolean
          requiere_comentario?: boolean
          requiere_foto?: boolean
          requiere_mantenimiento?: boolean
          rutina_id?: string | null
          titulo: string
        }
        Update: {
          anulada_en?: string | null
          anulada_por?: string | null
          area_id?: string | null
          bloque_id?: string
          checklist?: Json
          checklist_completado?: Json
          completada_en?: string | null
          completado_por?: string | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          duracion_estimada_min?: number | null
          estado?: string
          evidencia_texto?: string | null
          foto_url?: string | null
          foto_urls?: Json
          icono?: string | null
          id?: string
          instrucciones_seguridad?: string | null
          motivo_anulacion?: string | null
          motivo_sin_evidencia?: string | null
          notas_operativo?: string | null
          novedad?: string | null
          obligatoria?: boolean
          orden?: number | null
          plantilla_id?: string | null
          prioridad?: string | null
          requiere_checklist?: boolean
          requiere_comentario?: boolean
          requiere_foto?: boolean
          requiere_mantenimiento?: boolean
          rutina_id?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tareas_bloque_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_bloque_bloque_id_fkey"
            columns: ["bloque_id"]
            isOneToOne: false
            referencedRelation: "bloques_turno"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_bloque_plantilla_id_fkey"
            columns: ["plantilla_id"]
            isOneToOne: false
            referencedRelation: "plantillas_tarea_cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_bloque_rutina_fk"
            columns: ["rutina_id"]
            isOneToOne: false
            referencedRelation: "rutinas_limpieza"
            referencedColumns: ["id"]
          },
        ]
      }
      tareas_condominio: {
        Row: {
          area: string | null
          area_id: string | null
          asignado_a: string | null
          categoria: string
          cerrado_por: string | null
          comentarios: Json
          company_id: string
          costo_estimado: number | null
          costo_real: number | null
          creado_por: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_cierre: string | null
          fecha_inicio: string | null
          fecha_limite: string | null
          id: string
          notas: string | null
          prioridad: string
          project_id: string
          reportado_por: string | null
          titulo: string
        }
        Insert: {
          area?: string | null
          area_id?: string | null
          asignado_a?: string | null
          categoria?: string
          cerrado_por?: string | null
          comentarios?: Json
          company_id: string
          costo_estimado?: number | null
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_inicio?: string | null
          fecha_limite?: string | null
          id?: string
          notas?: string | null
          prioridad?: string
          project_id: string
          reportado_por?: string | null
          titulo: string
        }
        Update: {
          area?: string | null
          area_id?: string | null
          asignado_a?: string | null
          categoria?: string
          cerrado_por?: string | null
          comentarios?: Json
          company_id?: string
          costo_estimado?: number | null
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_inicio?: string | null
          fecha_limite?: string | null
          id?: string
          notas?: string | null
          prioridad?: string
          project_id?: string
          reportado_por?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tareas_condominio_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tareas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tarifas: {
        Row: {
          activa: boolean
          canon_fijo: number
          company_id: string
          consumo_minimo: number
          created_at: string | null
          descripcion: string | null
          fecha_revision: string | null
          id: string
          nombre: string
          precio_m3: number
          precio_m3_exceso: number
          project_id: string
          tipo_agua: string
          tramos: Json | null
          updated_at: string | null
          updated_by: string | null
          updated_by_name: string | null
        }
        Insert: {
          activa?: boolean
          canon_fijo?: number
          company_id: string
          consumo_minimo?: number
          created_at?: string | null
          descripcion?: string | null
          fecha_revision?: string | null
          id?: string
          nombre: string
          precio_m3?: number
          precio_m3_exceso?: number
          project_id: string
          tipo_agua: string
          tramos?: Json | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
        }
        Update: {
          activa?: boolean
          canon_fijo?: number
          company_id?: string
          consumo_minimo?: number
          created_at?: string | null
          descripcion?: string | null
          fecha_revision?: string | null
          id?: string
          nombre?: string
          precio_m3?: number
          precio_m3_exceso?: number
          project_id?: string
          tipo_agua?: string
          tramos?: Json | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tarifas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tarifas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tarifas_condominio: {
        Row: {
          activo: boolean
          company_id: string
          concepto: string
          created_at: string
          descripcion: string | null
          id: string
          monto: number
          notas: string | null
          periodicidad: string
          project_id: string
          tipo_unidad: string
          vigente_desde: string | null
          vigente_hasta: string | null
        }
        Insert: {
          activo?: boolean
          company_id: string
          concepto: string
          created_at?: string
          descripcion?: string | null
          id?: string
          monto: number
          notas?: string | null
          periodicidad?: string
          project_id: string
          tipo_unidad?: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Update: {
          activo?: boolean
          company_id?: string
          concepto?: string
          created_at?: string
          descripcion?: string | null
          id?: string
          monto?: number
          notas?: string | null
          periodicidad?: string
          project_id?: string
          tipo_unidad?: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tarifas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_condominio_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tarifas_condominio_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      tarifas_energia: {
        Row: {
          activa: boolean
          alumbrado_publico: number
          alumbrado_tipo: string
          cargo_fijo: number
          company_id: string
          created_at: string | null
          descripcion: string | null
          id: string
          iva_porcentaje: number
          moneda: string
          nombre: string
          precio_kw_potencia: number
          precio_kwh_energia: number
          precio_kwh_exportado: number
          project_id: string
          proveedor_id: string
          updated_at: string | null
        }
        Insert: {
          activa?: boolean
          alumbrado_publico?: number
          alumbrado_tipo?: string
          cargo_fijo?: number
          company_id: string
          created_at?: string | null
          descripcion?: string | null
          id?: string
          iva_porcentaje?: number
          moneda?: string
          nombre: string
          precio_kw_potencia?: number
          precio_kwh_energia?: number
          precio_kwh_exportado?: number
          project_id: string
          proveedor_id: string
          updated_at?: string | null
        }
        Update: {
          activa?: boolean
          alumbrado_publico?: number
          alumbrado_tipo?: string
          cargo_fijo?: number
          company_id?: string
          created_at?: string | null
          descripcion?: string | null
          id?: string
          iva_porcentaje?: number
          moneda?: string
          nombre?: string
          precio_kw_potencia?: number
          precio_kwh_energia?: number
          precio_kwh_exportado?: number
          project_id?: string
          proveedor_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tarifas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_energia_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tarifas_energia_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarifas_energia_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "proveedores_energia"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets_mantenimiento: {
        Row: {
          archivo_urls: Json
          asignado_a: string | null
          cliente_id: string | null
          company_id: string
          costo_estimado: number | null
          costo_real: number | null
          creado_por: string | null
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          descripcion: string | null
          estado: string
          fecha_cierre: string | null
          fecha_limite: string | null
          foto_urls: Json
          id: string
          notas_cierre: string | null
          prioridad: string
          project_id: string
          reportado_por: string | null
          tipo: string
          titulo: string
          unidad_id: string | null
          updated_at: string
        }
        Insert: {
          archivo_urls?: Json
          asignado_a?: string | null
          cliente_id?: string | null
          company_id: string
          costo_estimado?: number | null
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_limite?: string | null
          foto_urls?: Json
          id?: string
          notas_cierre?: string | null
          prioridad?: string
          project_id: string
          reportado_por?: string | null
          tipo?: string
          titulo: string
          unidad_id?: string | null
          updated_at?: string
        }
        Update: {
          archivo_urls?: Json
          asignado_a?: string | null
          cliente_id?: string | null
          company_id?: string
          costo_estimado?: number | null
          costo_real?: number | null
          creado_por?: string | null
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_limite?: string | null
          foto_urls?: Json
          id?: string
          notas_cierre?: string | null
          prioridad?: string
          project_id?: string
          reportado_por?: string | null
          tipo?: string
          titulo?: string
          unidad_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_mantenimiento_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_mantenimiento_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "tickets_mantenimiento_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_mantenimiento_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      timbrado_config: {
        Row: {
          activo: boolean
          company_id: string
          created_at: string
          id: string
          notas: string | null
          precio_dte_cents: number
          timbres_incluidos: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          company_id: string
          created_at?: string
          id?: string
          notas?: string | null
          precio_dte_cents?: number
          timbres_incluidos?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          company_id?: string
          created_at?: string
          id?: string
          notas?: string | null
          precio_dte_cents?: number
          timbres_incluidos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "timbrado_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timbrado_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timbrado_config_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      unidad_residentes: {
        Row: {
          accesos: string[] | null
          activo: boolean
          cliente_id: string
          company_id: string
          creado_por: string | null
          created_at: string
          id: string
          nucleo_cliente_id: string | null
          project_id: string
          responsable_pago: boolean
          suspendido_por_renta: boolean
          tipo: string
          unidad_id: string
          updated_at: string
        }
        Insert: {
          accesos?: string[] | null
          activo?: boolean
          cliente_id: string
          company_id: string
          creado_por?: string | null
          created_at?: string
          id?: string
          nucleo_cliente_id?: string | null
          project_id: string
          responsable_pago?: boolean
          suspendido_por_renta?: boolean
          tipo?: string
          unidad_id: string
          updated_at?: string
        }
        Update: {
          accesos?: string[] | null
          activo?: boolean
          cliente_id?: string
          company_id?: string
          creado_por?: string | null
          created_at?: string
          id?: string
          nucleo_cliente_id?: string | null
          project_id?: string
          responsable_pago?: boolean
          suspendido_por_renta?: boolean
          tipo?: string
          unidad_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unidad_residentes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidad_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidad_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidad_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "unidad_residentes_nucleo_cliente_id_fkey"
            columns: ["nucleo_cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidad_residentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidad_residentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades: {
        Row: {
          activo: boolean
          alicuota_pct: number | null
          area_m2: number | null
          cliente_id: string | null
          company_id: string
          contrato_suministro: string | null
          created_at: string
          datos_registrales: string | null
          descripcion: string | null
          direccion: string | null
          estado_ocupacional: string | null
          fecha_construccion: string | null
          fecha_firma_contrato: string | null
          fecha_vencimiento_contrato: string | null
          id: string
          nombre: string
          numero_contrato_suministro: string | null
          piso: number | null
          portal_activo: boolean
          project_id: string
          propietario_email: string | null
          propietario_nombre: string | null
          propietario_telefono: string | null
          tipo: string
          tipo_regimen: string | null
          token_portal: string | null
          updated_at: string
          updated_by: string | null
          updated_by_name: string | null
        }
        Insert: {
          activo?: boolean
          alicuota_pct?: number | null
          area_m2?: number | null
          cliente_id?: string | null
          company_id: string
          contrato_suministro?: string | null
          created_at?: string
          datos_registrales?: string | null
          descripcion?: string | null
          direccion?: string | null
          estado_ocupacional?: string | null
          fecha_construccion?: string | null
          fecha_firma_contrato?: string | null
          fecha_vencimiento_contrato?: string | null
          id?: string
          nombre: string
          numero_contrato_suministro?: string | null
          piso?: number | null
          portal_activo?: boolean
          project_id: string
          propietario_email?: string | null
          propietario_nombre?: string | null
          propietario_telefono?: string | null
          tipo?: string
          tipo_regimen?: string | null
          token_portal?: string | null
          updated_at?: string
          updated_by?: string | null
          updated_by_name?: string | null
        }
        Update: {
          activo?: boolean
          alicuota_pct?: number | null
          area_m2?: number | null
          cliente_id?: string | null
          company_id?: string
          contrato_suministro?: string | null
          created_at?: string
          datos_registrales?: string | null
          descripcion?: string | null
          direccion?: string | null
          estado_ocupacional?: string | null
          fecha_construccion?: string | null
          fecha_firma_contrato?: string | null
          fecha_vencimiento_contrato?: string | null
          id?: string
          nombre?: string
          numero_contrato_suministro?: string | null
          piso?: number | null
          portal_activo?: boolean
          project_id?: string
          propietario_email?: string | null
          propietario_nombre?: string | null
          propietario_telefono?: string | null
          tipo?: string
          tipo_regimen?: string | null
          token_portal?: string | null
          updated_at?: string
          updated_by?: string | null
          updated_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "unidades_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invitations: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          company_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: string
          status: string
          token: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          company_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: string
          status?: string
          token: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          company_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: string
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          company_id: string | null
          created_at: string
          cuerpo: string | null
          id: string
          leido: boolean
          leido_at: string | null
          ocurrencia_id: string | null
          paquete_id: string | null
          ruta_id: string | null
          seccion: string | null
          tipo: string
          titulo: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          cuerpo?: string | null
          id?: string
          leido?: boolean
          leido_at?: string | null
          ocurrencia_id?: string | null
          paquete_id?: string | null
          ruta_id?: string | null
          seccion?: string | null
          tipo?: string
          titulo: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          cuerpo?: string | null
          id?: string
          leido?: boolean
          leido_at?: string | null
          ocurrencia_id?: string | null
          paquete_id?: string | null
          ruta_id?: string | null
          seccion?: string | null
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "user_notifications_ocurrencia_id_fkey"
            columns: ["ocurrencia_id"]
            isOneToOne: false
            referencedRelation: "ruta_ocurrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_paquete_id_fkey"
            columns: ["paquete_id"]
            isOneToOne: false
            referencedRelation: "correspondencia_condominio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_paquete_id_fkey"
            columns: ["paquete_id"]
            isOneToOne: false
            referencedRelation: "paquetes_recibidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          currency: string
          locale: string
          timezone: string
          updated_at: string
          user_id: string
          uso_secciones: Json
        }
        Insert: {
          created_at?: string
          currency?: string
          locale?: string
          timezone?: string
          updated_at?: string
          user_id: string
          uso_secciones?: Json
        }
        Update: {
          created_at?: string
          currency?: string
          locale?: string
          timezone?: string
          updated_at?: string
          user_id?: string
          uso_secciones?: Json
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          company_id: string
          last_seen: string
          project_id: string | null
          record_id: string | null
          section: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          last_seen?: string
          project_id?: string | null
          record_id?: string | null
          section?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          last_seen?: string
          project_id?: string | null
          record_id?: string | null
          section?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_presence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_presence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_presence_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "user_presence_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_project_assignments: {
        Row: {
          created_at: string | null
          id: string
          permission_type: string
          project_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          permission_type?: string
          project_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          permission_type?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          expires_at: string | null
          role_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          expires_at?: string | null
          role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          expires_at?: string | null
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          expire: string
          sess: Json
          sid: string
        }
        Insert: {
          expire: string
          sess: Json
          sid: string
        }
        Update: {
          expire?: string
          sess?: Json
          sid?: string
        }
        Relationships: []
      }
      vehiculos_residentes: {
        Row: {
          activo: boolean
          anio: number | null
          cliente_id: string | null
          color: string | null
          comentario_admin: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          documentos: Json
          estado: string
          fecha_resolucion: string | null
          fecha_solicitud: string | null
          id: string
          marca: string | null
          modelo: string | null
          notas: string | null
          placa: string
          project_id: string
          resuelto_por: string | null
          resuelto_por_user_id: string | null
          tag_asignado_at: string | null
          tag_codigo: string | null
          tag_tipo: string | null
          tipo: string
          unidad_id: string
        }
        Insert: {
          activo?: boolean
          anio?: number | null
          cliente_id?: string | null
          color?: string | null
          comentario_admin?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          documentos?: Json
          estado?: string
          fecha_resolucion?: string | null
          fecha_solicitud?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          notas?: string | null
          placa: string
          project_id: string
          resuelto_por?: string | null
          resuelto_por_user_id?: string | null
          tag_asignado_at?: string | null
          tag_codigo?: string | null
          tag_tipo?: string | null
          tipo?: string
          unidad_id: string
        }
        Update: {
          activo?: boolean
          anio?: number | null
          cliente_id?: string | null
          color?: string | null
          comentario_admin?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          documentos?: Json
          estado?: string
          fecha_resolucion?: string | null
          fecha_solicitud?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          notas?: string | null
          placa?: string
          project_id?: string
          resuelto_por?: string | null
          resuelto_por_user_id?: string | null
          tag_asignado_at?: string | null
          tag_codigo?: string | null
          tag_tipo?: string | null
          tipo?: string
          unidad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehiculos_residentes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_residentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "vehiculos_residentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_residentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      vencimientos_extra: {
        Row: {
          alerta_dias: number
          categoria: string
          company_id: string
          created_at: string
          descripcion: string | null
          entidad: string | null
          fecha_vencimiento: string
          id: string
          monto: number | null
          notas: string | null
          project_id: string
          renovado: boolean
          titulo: string
        }
        Insert: {
          alerta_dias?: number
          categoria?: string
          company_id: string
          created_at?: string
          descripcion?: string | null
          entidad?: string | null
          fecha_vencimiento: string
          id?: string
          monto?: number | null
          notas?: string | null
          project_id: string
          renovado?: boolean
          titulo: string
        }
        Update: {
          alerta_dias?: number
          categoria?: string
          company_id?: string
          created_at?: string
          descripcion?: string | null
          entidad?: string | null
          fecha_vencimiento?: string
          id?: string
          monto?: number | null
          notas?: string | null
          project_id?: string
          renovado?: boolean
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "vencimientos_extra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vencimientos_extra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vencimientos_extra_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "vencimientos_extra_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      visitantes: {
        Row: {
          autorizacion_detalle: string | null
          autorizacion_ingreso: string | null
          company_id: string
          created_at: string
          es_menor: boolean
          fecha_nacimiento: string | null
          foto_documento_url: string | null
          foto_url: string | null
          foto_vehiculo_url: string | null
          hora_entrada: string
          hora_salida: string | null
          id: string
          identificacion: string | null
          motivo: string | null
          nombre: string
          notas: string | null
          placa_vehiculo: string | null
          pre_autorizado_por: string | null
          project_id: string
          qr_token: string | null
          registrado_por: string | null
          reserva_str_id: string | null
          salida_registrada_por: string | null
          solicitud_mudanza_id: string | null
          unidad_id: string
          valido_hasta: string | null
          visita_frecuente_id: string | null
          visitante_principal_id: string | null
        }
        Insert: {
          autorizacion_detalle?: string | null
          autorizacion_ingreso?: string | null
          company_id: string
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          foto_vehiculo_url?: string | null
          hora_entrada?: string
          hora_salida?: string | null
          id?: string
          identificacion?: string | null
          motivo?: string | null
          nombre: string
          notas?: string | null
          placa_vehiculo?: string | null
          pre_autorizado_por?: string | null
          project_id: string
          qr_token?: string | null
          registrado_por?: string | null
          reserva_str_id?: string | null
          salida_registrada_por?: string | null
          solicitud_mudanza_id?: string | null
          unidad_id: string
          valido_hasta?: string | null
          visita_frecuente_id?: string | null
          visitante_principal_id?: string | null
        }
        Update: {
          autorizacion_detalle?: string | null
          autorizacion_ingreso?: string | null
          company_id?: string
          created_at?: string
          es_menor?: boolean
          fecha_nacimiento?: string | null
          foto_documento_url?: string | null
          foto_url?: string | null
          foto_vehiculo_url?: string | null
          hora_entrada?: string
          hora_salida?: string | null
          id?: string
          identificacion?: string | null
          motivo?: string | null
          nombre?: string
          notas?: string | null
          placa_vehiculo?: string | null
          pre_autorizado_por?: string | null
          project_id?: string
          qr_token?: string | null
          registrado_por?: string | null
          reserva_str_id?: string | null
          salida_registrada_por?: string | null
          solicitud_mudanza_id?: string | null
          unidad_id?: string
          valido_hasta?: string | null
          visita_frecuente_id?: string | null
          visitante_principal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitantes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "visitantes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_reserva_str_id_fkey"
            columns: ["reserva_str_id"]
            isOneToOne: false
            referencedRelation: "reservas_str"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_solicitud_mudanza_id_fkey"
            columns: ["solicitud_mudanza_id"]
            isOneToOne: false
            referencedRelation: "solicitud_mudanza_unidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_visitante_principal_id_fkey"
            columns: ["visitante_principal_id"]
            isOneToOne: false
            referencedRelation: "visitantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitantes_visita_frecuente_id_fkey"
            columns: ["visita_frecuente_id"]
            isOneToOne: false
            referencedRelation: "visitas_frecuentes"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas_control: {
        Row: {
          creado_por: string | null
          created_at: string
          estado: string
          foto_urls: Json
          id: string
          notas: string | null
          punto_id: string
          ronda_id: string
          visitado_en: string | null
          visitado_por: string | null
        }
        Insert: {
          creado_por?: string | null
          created_at?: string
          estado?: string
          foto_urls?: Json
          id?: string
          notas?: string | null
          punto_id: string
          ronda_id: string
          visitado_en?: string | null
          visitado_por?: string | null
        }
        Update: {
          creado_por?: string | null
          created_at?: string
          estado?: string
          foto_urls?: Json
          id?: string
          notas?: string | null
          punto_id?: string
          ronda_id?: string
          visitado_en?: string | null
          visitado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitas_control_punto_id_fkey"
            columns: ["punto_id"]
            isOneToOne: false
            referencedRelation: "puntos_control_ruta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_control_ronda_id_fkey"
            columns: ["ronda_id"]
            isOneToOne: false
            referencedRelation: "rondas_seguridad"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas_frecuentes: {
        Row: {
          activo: boolean
          autorizado_en: string | null
          autorizado_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          dias_permitidos: string[] | null
          estado: string
          foto_url: string | null
          hora_desde: string | null
          hora_hasta: string | null
          id: string
          identificacion: string | null
          motivo_rechazo: string | null
          nombre: string
          notas: string | null
          placa_vehiculo: string | null
          project_id: string
          relacion: string
          renovacion_solicitada_en: string | null
          renovacion_solicitada_hasta: string | null
          renovaciones: number
          telefono: string | null
          unidad_id: string
          vigente_desde: string
          vigente_hasta: string
        }
        Insert: {
          activo?: boolean
          autorizado_en?: string | null
          autorizado_por?: string | null
          company_id: string
          creado_por?: string | null
          created_at?: string
          dias_permitidos?: string[] | null
          estado?: string
          foto_url?: string | null
          hora_desde?: string | null
          hora_hasta?: string | null
          id?: string
          identificacion?: string | null
          motivo_rechazo?: string | null
          nombre: string
          notas?: string | null
          placa_vehiculo?: string | null
          project_id: string
          relacion?: string
          renovacion_solicitada_en?: string | null
          renovacion_solicitada_hasta?: string | null
          renovaciones?: number
          telefono?: string | null
          unidad_id: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Update: {
          activo?: boolean
          autorizado_en?: string | null
          autorizado_por?: string | null
          company_id?: string
          creado_por?: string | null
          created_at?: string
          dias_permitidos?: string[] | null
          estado?: string
          foto_url?: string | null
          hora_desde?: string | null
          hora_hasta?: string | null
          id?: string
          identificacion?: string | null
          motivo_rechazo?: string | null
          nombre?: string
          notas?: string | null
          placa_vehiculo?: string | null
          project_id?: string
          relacion?: string
          renovacion_solicitada_en?: string | null
          renovacion_solicitada_hasta?: string | null
          renovaciones?: number
          telefono?: string | null
          unidad_id?: string
          vigente_desde?: string | null
          vigente_hasta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitas_frecuentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_frecuentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_frecuentes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "visitas_frecuentes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_frecuentes_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      votaciones: {
        Row: {
          company_id: string
          conteo: Json | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_cierre: string | null
          fecha_inicio: string
          id: string
          opciones: Json
          project_id: string
          quorum_requerido: number | null
          resultado: string | null
          titulo: string
          total_unidades: number | null
        }
        Insert: {
          company_id: string
          conteo?: Json | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_inicio?: string
          id?: string
          opciones?: Json
          project_id: string
          quorum_requerido?: number | null
          resultado?: string | null
          titulo: string
          total_unidades?: number | null
        }
        Update: {
          company_id?: string
          conteo?: Json | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_cierre?: string | null
          fecha_inicio?: string
          id?: string
          opciones?: Json
          project_id?: string
          quorum_requerido?: number | null
          resultado?: string | null
          titulo?: string
          total_unidades?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "votaciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votaciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votaciones_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "votaciones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      votos: {
        Row: {
          comentario: string | null
          company_id: string
          created_at: string
          id: string
          opcion_id: string
          registrado_por: string | null
          unidad_id: string
          votacion_id: string
        }
        Insert: {
          comentario?: string | null
          company_id: string
          created_at?: string
          id?: string
          opcion_id: string
          registrado_por?: string | null
          unidad_id: string
          votacion_id: string
        }
        Update: {
          comentario?: string | null
          company_id?: string
          created_at?: string
          id?: string
          opcion_id?: string
          registrado_por?: string | null
          unidad_id?: string
          votacion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "votos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "votos_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votos_votacion_id_fkey"
            columns: ["votacion_id"]
            isOneToOne: false
            referencedRelation: "votaciones"
            referencedColumns: ["id"]
          },
        ]
      }
      votos_asamblea: {
        Row: {
          created_at: string
          id: string
          punto_id: string
          registrado_por: string | null
          unidad_id: string
          voto: string
        }
        Insert: {
          created_at?: string
          id?: string
          punto_id: string
          registrado_por?: string | null
          unidad_id: string
          voto: string
        }
        Update: {
          created_at?: string
          id?: string
          punto_id?: string
          registrado_por?: string | null
          unidad_id?: string
          voto?: string
        }
        Relationships: [
          {
            foreignKeyName: "votos_asamblea_punto_id_fkey"
            columns: ["punto_id"]
            isOneToOne: false
            referencedRelation: "puntos_asamblea"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votos_asamblea_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      companies_safe: {
        Row: {
          activa: boolean | null
          created_at: string | null
          email: string | null
          id: string | null
          logo_url: string | null
          max_projects: number | null
          max_units: number | null
          nit: string | null
          nombre: string | null
          paypal_activo: boolean | null
          paypal_client_id: string | null
          paypal_configured: boolean | null
          stripe_activo: boolean | null
          stripe_configured: boolean | null
          stripe_public_key: string | null
          telefono: string | null
        }
        Insert: {
          activa?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          logo_url?: string | null
          max_projects?: number | null
          max_units?: number | null
          nit?: string | null
          nombre?: string | null
          paypal_activo?: boolean | null
          paypal_client_id?: string | null
          paypal_configured?: boolean | null
          stripe_activo?: boolean | null
          stripe_configured?: boolean | null
          stripe_public_key?: string | null
          telefono?: string | null
        }
        Update: {
          activa?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          logo_url?: string | null
          max_projects?: number | null
          max_units?: number | null
          nit?: string | null
          nombre?: string | null
          paypal_activo?: boolean | null
          paypal_client_id?: string | null
          paypal_configured?: boolean | null
          stripe_activo?: boolean | null
          stripe_configured?: boolean | null
          stripe_public_key?: string | null
          telefono?: string | null
        }
        Relationships: []
      }
      correspondencia_condominio: {
        Row: {
          asunto: string | null
          categoria: string | null
          company_id: string | null
          creado_por: string | null
          created_at: string | null
          destinatario: string | null
          empresa_mensajeria: string | null
          entregado_a_nombre: string | null
          entregado_por: string | null
          entregado_via: string | null
          estado: string | null
          fecha: string | null
          fecha_limite: string | null
          firma_path: string | null
          fotos: string[] | null
          hora_entrega: string | null
          id: string | null
          numero_guia: string | null
          observaciones: string | null
          prioridad: string | null
          project_id: string | null
          recibido_por: string | null
          remitente: string | null
          tipo: string | null
          unidad_id: string | null
        }
        Insert: {
          asunto?: string | null
          categoria?: string | null
          company_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          destinatario?: string | null
          empresa_mensajeria?: string | null
          entregado_a_nombre?: string | null
          entregado_por?: string | null
          entregado_via?: string | null
          estado?: string | null
          fecha?: string | null
          fecha_limite?: string | null
          firma_path?: string | null
          fotos?: string[] | null
          hora_entrega?: string | null
          id?: string | null
          numero_guia?: string | null
          observaciones?: string | null
          prioridad?: string | null
          project_id?: string | null
          recibido_por?: string | null
          remitente?: string | null
          tipo?: never
          unidad_id?: string | null
        }
        Update: {
          asunto?: string | null
          categoria?: string | null
          company_id?: string | null
          creado_por?: string | null
          created_at?: string | null
          destinatario?: string | null
          empresa_mensajeria?: string | null
          entregado_a_nombre?: string | null
          entregado_por?: string | null
          entregado_via?: string | null
          estado?: string | null
          fecha?: string | null
          fecha_limite?: string | null
          firma_path?: string | null
          fotos?: string[] | null
          hora_entrega?: string | null
          id?: string | null
          numero_guia?: string | null
          observaciones?: string | null
          prioridad?: string | null
          project_id?: string | null
          recibido_por?: string | null
          remitente?: string | null
          tipo?: never
          unidad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mv_superadmin_empresa_counts"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paquetes_recibidos_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      mv_kpis_tenant_mensual: {
        Row: {
          agua_cobrado: number | null
          agua_consumo_m3: number | null
          agua_emitido: number | null
          agua_recibos: number | null
          company_id: string | null
          cuotas_cobrado: number | null
          cuotas_count: number | null
          cuotas_emitido: number | null
          cuotas_morosas: number | null
          gastos_total: number | null
          mes: string | null
          project_id: string | null
          total_cobrado: number | null
          total_emitido: number | null
          unidades_con_deuda: number | null
        }
        Relationships: []
      }
      mv_superadmin_empresa_counts: {
        Row: {
          company_id: string | null
          monthly_total_cents: number | null
          plan_code: string | null
          project_count: number | null
          subscription_status: string | null
          unit_count: number | null
          user_count: number | null
        }
        Relationships: []
      }
      mv_superadmin_plataforma: {
        Row: {
          canceladas_30d: number | null
          empresas_activas: number | null
          empresas_grandfathered: number | null
          empresas_inactivas: number | null
          mrr_cents: number | null
          mrr_cobrable_cents: number | null
          mrr_potencial_cents: number | null
          plan_distribution: Json | null
          refreshed_at: string | null
          singleton: number | null
          suscripciones_activas: number | null
          suscripciones_trialing: number | null
          suscripciones_vigentes: number | null
          total_empresas: number | null
          total_proyectos: number | null
          total_unidades: number | null
          total_usuarios: number | null
        }
        Relationships: []
      }
      my_feature_flags: {
        Row: {
          current_period_end: string | null
          feature_code: string | null
          plan_code: string | null
          plan_name: string | null
          subscription_status: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      actividad_equipo: {
        Args: { p_desde?: string; p_hasta?: string; p_project_id: string }
        Returns: {
          checklists: number
          lecturas: number
          lecturas_m3: number
          limpiezas: number
          paquetes: number
          puntos_marcados: number
          rondas_iniciadas: number
          solicitudes_creadas: number
          tareas_cerradas: number
          total: number
          ultima_actividad: string
          usuario_id: string
          usuario_nombre: string
          usuario_rol: string
          visitas_registradas: number
        }[]
      }
      agua_anomalias_consumo: {
        Args: { p_project_id?: string }
        Returns: {
          ceros_consecutivos: number
          cliente_id: string
          cliente_nombre: string
          contador_id: string
          desviacion: number
          n_lecturas: number
          project_id: string
          promedio: number
          severidad: string
          tipo_anomalia: string
          ultima_fecha: string
          ultimo_consumo: number
          z_score: number
        }[]
      }
      agua_cerrar_ciclo: {
        Args: { p_notificar?: boolean; p_periodo: string; p_project_id: string }
        Returns: Json
      }
      agua_cerrar_ciclo_nucleo: {
        Args: { p_notificar?: boolean; p_periodo: string; p_project_id: string }
        Returns: Json
      }
      agua_cobro_auditar: {
        Args: { p_detalle?: Json; p_evento: string; p_registro_id: string }
        Returns: undefined
      }
      agua_cobro_bloquear: {
        Args: { p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_cobro_guard: {
        Args: { p_permiso: string; p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_consumo_comunidad: {
        Args: { p_meses?: number; p_project_id: string }
        Returns: {
          mediana_m3: number
          mes: string
          n_residentes: number
          p25_m3: number
          p75_m3: number
          promedio_m3: number
        }[]
      }
      agua_costo_tarifa: {
        Args: {
          p_canon_fijo: number
          p_consumo: number
          p_consumo_minimo: number
          p_derecho_m3: number
          p_precio_m3: number
          p_precio_m3_exceso: number
          p_tramos: Json
        }
        Returns: {
          tipo_cobro: string
          total: number
        }[]
      }
      agua_factura_anular: {
        Args: { p_motivo?: string; p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_factura_emitir: {
        Args: { p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_factura_registrar_pago: {
        Args: { p_fecha_pago?: string; p_monto: number; p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_fuente_de_mi_empresa: {
        Args: { p_fuente_id: string }
        Returns: {
          company_id: string
          tipo_agua: string
        }[]
      }
      agua_historial_lecturas_importar: {
        Args: { p_filas: Json; p_project_id: string }
        Returns: Json
      }
      agua_lectura_contexto: {
        Args: { p_contador_id: string }
        Returns: {
          base_es_primera: boolean
          base_fecha: string
          base_lectura: number
          base_registro_id: string
          base_secuencia: number
          canon_fijo: number
          cliente_id: string
          cliente_nombre: string
          company_id: string
          consumo_minimo: number
          derecho_servicio_m3: number
          fecha_instalacion: string
          lectura_inicial: number
          numero_serie: string
          precio_m3: number
          precio_m3_exceso: number
          project_id: string
          tarifa_activa: boolean
          tarifa_id: string
          tramos: Json
          zona_horaria: string
        }[]
      }
      agua_lectura_por_idempotencia: {
        Args: { p_key: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_lectura_resolver: {
        Args: {
          p_contador_id: string
          p_fecha: string
          p_fecha_inicio_servicio: string
          p_lectura_actual: number
          p_lectura_final_retirada: number
          p_notas: string
          p_reset_medidor: boolean
        }
        Returns: {
          canon_aplicado: number
          cliente_id: string
          cliente_nombre: string
          consumo: number
          dias_servicio: number
          es_reset: boolean
          fecha: string
          fecha_lectura_anterior: string
          lectura_anterior: number
          lectura_final_retirada: number
          monto_calculado: number
          project_id: string
          secuencia: number
          tarifa_aplicada: number
          tarifa_exceso_aplicada: number
          tipo_cobro: string
        }[]
      }
      agua_lecturas_inconsistencias: {
        Args: { p_project_id?: string }
        Returns: {
          cliente_nombre: string
          contador_id: string
          detalle: Json
          fecha: string
          hallazgo: string
          numero_serie: string
          project_id: string
          registro_id: string
          severidad: string
        }[]
      }
      agua_lecturas_inconsistencias_resumen: {
        Args: { p_project_id?: string }
        Returns: {
          contadores: number
          filas: number
          hallazgo: string
          severidad: string
        }[]
      }
      agua_mora_cron_aplicar: { Args: never; Returns: undefined }
      agua_registro_acreditar_pago_externo: {
        Args: { p_monto: number; p_referencia?: string; p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_registro_cambiar_estado: {
        Args: { p_estado: string; p_registro_id: string }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      agua_registro_marcar_mora: {
        Args: { p_registro_ids: string[] }
        Returns: number
      }
      aplicar_mora_cuotas_vencidas: { Args: never; Returns: undefined }
      aplicar_mora_facturas_vencidas: { Args: never; Returns: undefined }
      aprobar_solicitud_renta: {
        Args: {
          p_comentario?: string
          p_crear_contrato?: boolean
          p_motivo_sin_contrato?: string
          p_solicitud_id: string
          p_tipo_aprobado: string
        }
        Returns: Json
      }
      areas_normalizar_nombre: { Args: { p_nombre: string }; Returns: string }
      asamblea_escrutinio: { Args: { p_asamblea_id: string }; Returns: Json }
      asamblea_generar_acta: { Args: { p_asamblea_id: string }; Returns: string }
      asignar_tag_vehiculo: {
        Args: { p_tag_codigo: string; p_tag_tipo?: string; p_vehiculo_id: string }
        Returns: undefined
      }
      assert_company_scope: {
        Args: { p_company_id: string }
        Returns: undefined
      }
      banco_ajuste_conciliacion: {
        Args: { p_descripcion?: string; p_movimiento_id: string }
        Returns: {
          company_id: string
          conciliado_at: string | null
          conciliado_por: string | null
          created_at: string
          cuenta_bancaria_id: string
          descripcion: string | null
          estado: string
          fecha: string
          id: string
          lote_id: string | null
          match_id: string | null
          match_tipo: string | null
          monto: number
          project_id: string | null
          referencia: string | null
        }
        SetofOptions: {
          from: "*"
          to: "banco_movimientos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      banco_candidatos_conciliacion: {
        Args: { p_movimiento_id: string; p_buscar?: string | null }
        Returns: {
          candidato_id: string
          candidato_tipo: string
          descripcion: string | null
          fecha: string
          monto: number
          referencia: string | null
        }[]
      }
      banco_conciliar_varios: {
        Args: { p_movimiento_id: string; p_documentos: Json }
        Returns: Database["public"]["Tables"]["banco_movimientos"]["Row"]
      }
      banco_conciliar_movimiento: {
        Args: {
          p_match_id: string
          p_match_tipo: string
          p_movimiento_id: string
        }
        Returns: {
          company_id: string
          conciliado_at: string | null
          conciliado_por: string | null
          created_at: string
          cuenta_bancaria_id: string
          descripcion: string | null
          estado: string
          fecha: string
          id: string
          lote_id: string | null
          match_id: string | null
          match_tipo: string | null
          monto: number
          project_id: string | null
          referencia: string | null
        }
        SetofOptions: {
          from: "*"
          to: "banco_movimientos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      banco_desconciliar_movimiento: {
        Args: { p_movimiento_id: string }
        Returns: {
          company_id: string
          conciliado_at: string | null
          conciliado_por: string | null
          created_at: string
          cuenta_bancaria_id: string
          descripcion: string | null
          estado: string
          fecha: string
          id: string
          lote_id: string | null
          match_id: string | null
          match_tipo: string | null
          monto: number
          project_id: string | null
          referencia: string | null
        }
        SetofOptions: {
          from: "*"
          to: "banco_movimientos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      banco_estado_conciliacion: {
        Args: { p_cuenta_bancaria_id: string; p_periodo: string }
        Returns: {
          monto_pendiente: number
          pendientes: number
          saldo_banco: number
          saldo_libro: number
          saldo_libro_origen: number
        }[]
      }
      banco_sugerencias_conciliacion: {
        Args: { p_cuenta_bancaria_id: string }
        Returns: {
          candidato_descripcion: string
          candidato_fecha: string
          candidato_id: string
          candidato_monto: number
          candidato_tipo: string
          confianza: string
          movimiento_id: string
        }[]
      }
      buscar_cliente_para_onboarding: {
        Args: { p_cui_dui: string; p_email: string; p_fecha_nac: string }
        Returns: Json
      }
      calcular_cumplimiento_calidad:
        | { Args: { p_parametros: Json; p_tipo_agua: string }; Returns: Json }
        | {
            Args: {
              p_company_id?: string
              p_parametros: Json
              p_tipo_agua: string
            }
            Returns: Json
          }
      calcular_horas_personal: {
        Args: {
          p_desde: string
          p_hasta: string
          p_jornada_referencia?: number
          p_project_id: string
        }
        Returns: {
          cargo: string
          dias_asueto_trabajado: number
          dias_ausencia: number
          dias_planificados: number
          dias_trabajados: number
          horas_asueto: number
          horas_asueto_ponderadas: number
          horas_descanso: number
          horas_estadia: number
          horas_extra: number
          horas_nocturnas: number
          horas_ordinarias: number
          horas_planificadas: number
          horas_trabajadas: number
          nombre: string
          personal_id: string
          tardanzas: number
        }[]
      }
      calculate_monthly_total_cents: {
        Args: { p_company_id: string }
        Returns: {
          base_activation_cents: number
          extra_projects_count: number
          extra_projects_subtotal: number
          extra_units_count: number
          extra_units_subtotal: number
          primary_project_id: string
          primary_units_count: number
          primary_units_subtotal: number
          total_cents: number
        }[]
      }
      can_access_conversation_project: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      can_access_project: { Args: { p_project_id: string }; Returns: boolean }
      cartera_morosidad: {
        Args: { p_project_id?: string }
        Returns: {
          bucket_0_30: number
          bucket_31_60: number
          bucket_61_90: number
          bucket_90_plus: number
          cuotas_vencidas: number
          dias_atraso_max: number
          periodos_morosos: number
          score: number
          total_vencido: number
          unidad_id: string
        }[]
      }
      cerrar_tarea_y_consumir_insumos: {
        Args: {
          p_consumos?: Json
          p_estado: string
          p_motivo_sin_evidencia?: string
          p_tarea_id: string
        }
        Returns: {
          consumidos: number
          no_usados: number
          sin_stock: Json
        }[]
      }
      chequear_salud_notificaciones: {
        Args: {
          p_silencio?: string
          p_umbral_queued?: string
          p_umbral_sending?: string
        }
        Returns: number
      }
      claim_due_scheduled_reports: {
        Args: { p_schedule_kind: string }
        Returns: {
          company_id: string
          default_format: string
          id: string
          name: string
          source_table: string
        }[]
      }
      claim_notifications_batch: {
        Args: { p_batch_size?: number }
        Returns: {
          attempts: number
          channel: string
          company_id: string
          id: string
          max_attempts: number
          payload: Json
          recipient: string
          template_key: string
        }[]
      }
      clientes_con_cuenta_portal: {
        Args: { p_cliente_ids: string[] }
        Returns: {
          activo: boolean
          cliente_id: string
        }[]
      }
      company_has_feature: {
        Args: { p_company_id: string; p_feature_code: string }
        Returns: boolean
      }
      company_is_active: { Args: { p_company_id: string }; Returns: boolean }
      company_write_enabled: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      compras_compromisos: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: {
          comprometido: number
          ordenes: number
          pendiente: number
          proveedor: string
          proveedor_id: string
          recibido: number
        }[]
      }
      compras_seed_cuentas: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: undefined
      }
      compras_siguiente_correlativo: {
        Args: {
          p_company_id: string
          p_documento: string
          p_project_id: string
        }
        Returns: number
      }
      compras_tolerancia: {
        Args: { p_company_id: string; p_cual: string }
        Returns: number
      }
      compras_validar_match: {
        Args: { p_factura_id: string }
        Returns: {
          cantidad_factura: number
          cantidad_facturada: number
          cantidad_ordenada: number
          cantidad_recibida: number
          dentro_tolerancia: boolean
          descripcion: string
          diferencia_pct: number
          diferencia_precio: number
          linea: number
          motivo: string
          precio_factura: number
          precio_orden: number
        }[]
      }
      conciliar_pago_externo: {
        Args: {
          p_payment_request_id: string
          p_verificado_en?: string
          p_verificado_por?: string
        }
        Returns: Json
      }
      condominios_cerrar_ciclo: {
        Args: { p_notificar?: boolean; p_periodo: string; p_project_id: string }
        Returns: Json
      }
      condominios_cerrar_ciclo_nucleo: {
        Args: { p_notificar?: boolean; p_periodo: string; p_project_id: string }
        Returns: Json
      }
      condominios_puede_actuar: {
        Args: { p_accion: string; p_tab: string }
        Returns: boolean
      }
      consumir_insumos_tarea: {
        Args: { p_consumos?: Json; p_tarea_id: string }
        Returns: {
          consumidos: number
          no_usados: number
          sin_stock: Json
        }[]
      }
      conta_ajuste_adjuntar_respaldo: {
        Args: {
          p_descripcion?: string
          p_id: string
          p_sha256?: string
          p_solicitud_id: string
          p_storage_path: string
        }
        Returns: { repetida: boolean; respaldo_id: string }[]
      }
      conta_ajuste_aprobar: {
        Args: {
          p_confirmar_autoaprobacion?: boolean
          p_id: string
          p_nota?: string
          p_respaldos_revisados?: string[]
        }
        Returns: {
          autoaprobada: boolean
          error_ejecucion: string
          estado: string
          repetida: boolean
          resultado: Json
          solicitud_id: string
        }[]
      }
      conta_ajuste_cancelar: {
        Args: { p_id: string; p_motivo?: string }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      conta_ajuste_dependencias: {
        Args: { p_documento_id: string; p_tipo: string }
        Returns: {
          como_resolver: string
          dependencia: string
          detalle: string
          estado: string
          id: string
          monto: number
        }[]
      }
      conta_ajuste_rechazar: {
        Args: { p_id: string; p_motivo: string }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      conta_ajuste_reintentar: {
        Args: { p_id: string }
        Returns: {
          error_ejecucion: string
          estado: string
          resultado: Json
          solicitud_id: string
        }[]
      }
      conta_ajuste_solicitar: {
        Args: {
          p_documento_id: string
          p_documento_tabla: string
          p_id: string
          p_importe?: number
          p_motivo: string
          p_saldo_origen_id?: string
          p_tipo: string
        }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      conta_ajuste_solicitar_resolucion_cobro: {
        Args: {
          p_id: string
          p_motivo: string
          p_payment_request_id: string
          p_resolucion: string
        }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      conta_ajuste_solicitar_rebaja: {
        Args: {
          p_componente: string
          p_documento_id: string
          p_documento_tabla: string
          p_id: string
          p_importe: number
          p_motivo: string
        }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      conta_reserva_cancelar: {
        Args: { p_motivo?: string; p_rechazo?: boolean; p_reserva_id: string }
        Returns: {
          cuota_id: string
          detalle: string
          reserva_id: string
          solicitud_id: string
          tarifa: string
        }[]
      }
      conta_anio_cerrado: {
        Args: { p_anio: number; p_company_id: string; p_project_id: string }
        Returns: boolean
      }
      conta_anular_anticipo: {
        Args: { p_motivo: string; p_pago_id: string }
        Returns: {
          asiento_id: string | null
          pago_id: string
          resultado: string
          reverso_id: string | null
          reverso_numero: number | null
        }[]
      }
      conta_anular_asiento: {
        Args: { p_asiento_id: string; p_motivo?: string }
        Returns: {
          anulado_por_id: string | null
          company_id: string
          concepto: string
          created_at: string
          created_by: string | null
          estado: string
          fecha: string
          id: string
          moneda_base: string
          numero: number | null
          origen: string
          origen_evento: string | null
          origen_id: string | null
          origen_tabla: string | null
          periodo: string | null
          project_id: string | null
          publicado_at: string | null
          reversa_de_id: string | null
          tipo: string
          total_debe: number
          total_haber: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "conta_asientos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      conta_aplicar_saldo_favor: {
        Args: {
          p_aplicacion_id?: string | null
          p_documento_id: string
          p_documento_tabla: string
          p_monto: number
          p_notas?: string | null
          p_origen_id: string
        }
        Returns: {
          aplicacion_id: string
          asiento_id: string
          asiento_numero: number | null
          disponible_restante: number
          estado_documento: string | null
          monto: number
          monto_mora: number
          monto_principal: number
          repetido: boolean
          saldo_documento: number | null
        }[]
      }
      conta_balance_general: {
        Args: { p_company_id: string; p_periodo: string; p_project_id: string }
        Returns: {
          codigo: string
          cuenta_id: string
          nombre: string
          saldo: number
          tipo: string
        }[]
      }
      conta_balanza_comprobacion: {
        Args: { p_company_id: string; p_periodo: string; p_project_id: string }
        Returns: {
          abonos: number
          cargos: number
          codigo: string
          cuenta_id: string
          moneda: string
          naturaleza: string
          nombre: string
          saldo_final: number
          saldo_final_origen: number
          saldo_inicial: number
          tipo: string
        }[]
      }
      conta_cierre_anual:
        | {
            Args: { p_anio: number }
            Returns: {
              anulado_por_id: string | null
              company_id: string
              concepto: string
              created_at: string
              created_by: string | null
              estado: string
              fecha: string
              id: string
              moneda_base: string
              numero: number | null
              origen: string
              origen_evento: string | null
              origen_id: string | null
              origen_tabla: string | null
              periodo: string | null
              project_id: string | null
              publicado_at: string | null
              reversa_de_id: string | null
              tipo: string
              total_debe: number
              total_haber: number
              updated_at: string
            }
            SetofOptions: {
              from: "*"
              to: "conta_asientos"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { p_anio: number; p_project_id: string }
            Returns: {
              anulado_por_id: string | null
              company_id: string
              concepto: string
              created_at: string
              created_by: string | null
              estado: string
              fecha: string
              id: string
              moneda_base: string
              numero: number | null
              origen: string
              origen_evento: string | null
              origen_id: string | null
              origen_tabla: string | null
              periodo: string | null
              project_id: string | null
              publicado_at: string | null
              reversa_de_id: string | null
              tipo: string
              total_debe: number
              total_haber: number
              updated_at: string
            }
            SetofOptions: {
              from: "*"
              to: "conta_asientos"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      conta_anular_cobro_cargo: {
        Args: { p_motivo: string; p_pago_id: string }
        Returns: {
          asiento_id: string | null
          cobros_pendientes: number
          estado_cargo: string
          pago_id: string
          resultado: string
          reverso_id: string | null
          reverso_numero: number | null
        }[]
      }
      conta_borrador_tc_asignar_periodo: {
        Args: { p_asiento_id: string; p_motivo: string; p_periodo: string }
        Returns: {
          asiento_id: string
          moneda: string
          periodo: string
          tasa_configurada: boolean
        }[]
      }
      conta_borradores_sin_conversion: {
        Args: never
        Returns: {
          asiento_id: string
          concepto: string
          fecha: string
          lineas: number
          marca_antigua: boolean
          moneda_base: string
          moneda_origen: string | null
          origen: string
          origen_tabla: string | null
          pendiente_nuevo: boolean
          periodo_asignado: string | null
          project_id: string | null
        }[]
      }
      conta_cargo_cobros: {
        Args: { p_cargo_id: string }
        Returns: {
          anulacion_motivo: string | null
          aplicado: number
          asiento_estado: string | null
          asiento_id: string | null
          asiento_numero: number | null
          codigo: string | null
          estado: string
          fecha: string
          metodo: string
          monto: number
          motivo: string | null
          pago_id: string
          referencia: string | null
          reverso_fecha: string | null
          reverso_id: string | null
          reverso_numero: number | null
          saldo_a_favor: number
        }[]
      }
      conta_cargos_cobro_resumen: {
        Args: { p_project_id: string }
        Returns: {
          aplicado: number
          cargo_id: string
          cobros: number
          devengado: number
          devengo_estado: string | null
          en_proceso: number
          cargo_monto: number
          coherencia_codigo: string | null
          coherencia_motivo: string | null
          devengo_moneda: string | null
          moneda: string
          pagado_sin_cobro: boolean
          por_tipo: boolean
          saldo: number
        }[]
      }
      conta_cargos_pendientes: {
        Args: {
          p_busqueda?: string | null
          p_codigo?: string | null
          p_limite?: number
          p_offset?: number
          p_project_id?: string | null
        }
        Returns: {
          concepto: string
          codigo: string
          evento: string
          fecha: string
          intentos: number
          monto: number
          motivo: string
          origen_id: string
          origen_tabla: string
          project_id: string | null
          puede_reprocesar: boolean
          responsable_id: string | null
          responsable_nombre: string | null
          tipo_cargo: string | null
          total_filas: number
          ultimo_disparo: string | null
          ultimo_intento_at: string | null
          unidad_id: string | null
          unidad_nombre: string | null
        }[]
      }
      conta_config_tipos_cargo_estado: {
        Args: {
          p_project_id?: string | null
        }
        Returns: {
          tipo_cargo: string
          etiqueta: string
          admite_impuesto: boolean
          config_id: string | null
          cuenta_cxc_id: string | null
          cuenta_ingreso_id: string | null
          cuenta_impuesto_id: string | null
          activa: boolean | null
          estado: string
          motivo: string | null
        }[]
      }
      conta_consolidado: {
        Args: { p_company_id: string; p_desde: string; p_hasta: string }
        Returns: {
          activo: number
          activo_origen: number
          capital: number
          capital_origen: number
          gastos: number
          gastos_origen: number
          ingresos: number
          ingresos_origen: number
          ledger_nombre: string
          ledger_project_id: string
          moneda: string
          pasivo: number
          pasivo_origen: number
          resultado: number
          resultado_origen: number
          tasa: number
        }[]
      }
      conta_cuenta_especial: {
        Args: { p_company_id: string; p_evento: string; p_project_id: string }
        Returns: string
      }
      conta_cuenta_para: {
        Args: { p_company_id: string; p_evento: string; p_project_id: string }
        Returns: string
      }
      conta_cuentas_en_uso: {
        Args: { p_ids: string[] }
        Returns: {
          cuenta_id: string
          referencia: string
          usos: number
        }[]
      }
      conta_cuentas_especiales_estado: {
        Args: { p_project_id: string }
        Returns: {
          bloqueante: boolean
          codigo: string
          cuenta_id: string
          estado: string
          etiqueta: string
          evento: string
          nombre: string
          proceso: string
        }[]
      }
      conta_cuota_saldo_favor_aplicado: {
        Args: { p_cuota_id: string }
        Returns: number
      }
      conta_destinos_imputacion: {
        Args: Record<string, never>
        Returns: {
          destino: string
          etiqueta: string
          descripcion: string
          evento_fallback: string
        }[]
      }
      conta_facturas_pendientes: {
        Args: {
          p_project_id?: string | null
          p_codigo?: string | null
          p_busqueda?: string | null
          p_limite?: number
          p_offset?: number
        }
        Returns: {
          factura_id: string
          numero_factura: string | null
          concepto: string
          proveedor_id: string
          proveedor_nombre: string | null
          fecha_emision: string
          monto_total: number
          moneda: string | null
          estado: string
          project_id: string | null
          codigo: string
          motivo: string
          linea_id: string | null
          linea_numero: number | null
          linea_descripcion: string | null
          ultimo_intento_at: string | null
          ultimo_disparo: string | null
          intentos: number
          puede_reprocesar: boolean
          total_filas: number
        }[]
      }
      conta_incidencia_resolver: {
        Args: { p_id: string; p_nota: string }
        Returns: { estado: string; incidencia_id: string; repetida: boolean }[]
      }
      conta_inicializar_catalogo: {
        Args: { p_plantilla: string; p_project_id: string | null }
        Returns: {
          cuentas_creadas: number
          mapeos_creados: number
        }[]
      }
      conta_registrar_anticipo: {
        Args: {
          p_cliente_id: string
          p_fecha: string
          p_metodo: string
          p_monto: number
          p_notas?: string | null
          p_pago_id?: string | null
          p_project_id: string
          p_referencia?: string | null
          p_unidad_id: string
        }
        Returns: {
          asiento_id: string | null
          asiento_numero: number | null
          codigo: string | null
          motivo: string | null
          pago_id: string
          repetido: boolean
          resultado: string
          saldo_a_favor: number
        }[]
      }
      conta_registrar_resolucion: {
        Args: {
          p_origen_tabla: string
          p_origen_id: string
          p_project_id: string | null
          p_destino?: string | null
          p_proveedor_id?: string | null
          p_cliente_id?: string | null
          p_unidad_id?: string | null
          p_categoria?: string | null
          p_evento?: string | null
          p_cuenta_explicita?: string | null
        }
        Returns: {
          resolucion_id: string
          cuenta_id: string | null
          origen_resolucion: string
          regla_tabla: string | null
          regla_id: string | null
          evento_usado: string | null
          motivo: string | null
        }[]
      }
      conta_registrar_cobro_cargo: {
        Args: {
          p_cargo_id: string
          p_fecha: string
          p_metodo: string
          p_monto: number
          p_notas?: string | null
          p_pago_id?: string | null
          p_referencia?: string | null
        }
        Returns: {
          asiento_id: string | null
          asiento_numero: number | null
          codigo: string | null
          estado_cargo: string
          motivo: string | null
          pago_id: string
          repetido: boolean
          resultado: string
        }[]
      }
      conta_reprocesar_cargo: {
        Args: { p_origen_id: string; p_origen_tabla: string }
        Returns: {
          asiento_estado: string | null
          asiento_id: string | null
          asiento_numero: number | null
          codigo: string | null
          evento: string | null
          intento_id: string | null
          motivo: string | null
          resultado: string
        }[]
      }
      conta_reprocesar_diferenciales_cambiarios: {
        Args: { p_project_id?: string | null }
        Returns: {
          orden_pago_id: string
          resultado: string
        }[]
      }
      conta_reprocesar_factura_proveedor: {
        Args: { p_factura_id: string }
        Returns: {
          resultado: string
          codigo: string | null
          motivo: string | null
          origen_linea_id: string | null
          asiento_id: string | null
          asiento_numero: number | null
          asiento_estado: string | null
          intento_id: string | null
        }[]
      }
      conta_resolver_imputacion: {
        Args: {
          p_project_id: string | null
          p_destino?: string | null
          p_proveedor_id?: string | null
          p_cliente_id?: string | null
          p_unidad_id?: string | null
          p_categoria?: string | null
          p_evento?: string | null
          p_cuenta_explicita?: string | null
        }
        Returns: {
          cuenta_id: string | null
          origen_resolucion: string
          regla_tabla: string | null
          regla_id: string | null
          evento_usado: string | null
          motivo: string | null
        }[]
      }
      conta_estado_cuenta: {
        Args: {
          p_cliente_id?: string | null
          p_desde?: string | null
          p_hasta?: string | null
          p_limite?: number
          p_offset?: number
          p_project_id: string | null
          p_unidad_id?: string | null
        }
        Returns: Json
      }
      conta_estado_cuenta_conciliacion: {
        Args: {
          p_cliente_id?: string | null
          p_corte?: string | null
          p_project_id: string | null
          p_unidad_id?: string | null
        }
        Returns: Json
      }
      conta_estado_cuenta_pendientes: {
        Args: {
          p_cliente_id?: string | null
          p_hasta?: string | null
          p_limite?: number
          p_offset?: number
          p_project_id: string | null
          p_unidad_id?: string | null
        }
        Returns: {
          asiento_id: string | null
          asiento_numero: number | null
          clase: string
          codigo: string | null
          asiento_fecha: string | null
          concepto: string
          estado_actual: string | null
          evento: string
          fecha: string
          limitacion: string | null
          monto: number
          motivo: string
          naturaleza: string
          origen_id: string
          origen_tabla: string
          responsable_id: string | null
          responsable_nombre: string | null
          tipo_cargo: string | null
          total_filas: number
          unidad_id: string | null
          unidad_nombre: string | null
        }[]
      }
      conta_estado_resultados: {
        Args: {
          p_company_id: string
          p_desde: string
          p_hasta: string
          p_project_id: string
        }
        Returns: {
          codigo: string
          cuenta_id: string
          monto: number
          nombre: string
          tipo: string
        }[]
      }
      conta_eventos_especiales: {
        Args: never
        Returns: {
          bloqueante: boolean
          etiqueta: string
          evento: string
          proceso: string
        }[]
      }
      conta_exigir_cuenta_especial: {
        Args: { p_company_id: string; p_evento: string; p_project_id: string }
        Returns: string
      }
      conta_flujo_efectivo: {
        Args: { p_company_id: string; p_periodo: string; p_project_id: string }
        Returns: {
          codigo: string
          cuenta_id: string
          entradas: number
          nombre: string
          saldo_final: number
          saldo_inicial: number
          salidas: number
        }[]
      }
      conta_gasto_duplicado_probable: {
        Args: {
          p_company_id: string
          p_comprobante?: string
          p_dias?: number
          p_fecha: string
          p_monto: number
          p_project_id: string
          p_proveedor_id: string
        }
        Returns: {
          factura_fecha: string
          factura_id: string
          factura_monto: number
          factura_numero: string
          proveedor: string
          razones: string
          saldo: number
        }[]
      }
      conta_gastos_duplicados: {
        Args: {
          p_company_id: string
          p_desde?: string
          p_dias?: number
          p_hasta?: string
          p_project_id: string
        }
        Returns: {
          dias_diferencia: number
          diferencia_monto: number
          factura_fecha: string
          factura_id: string
          factura_monto: number
          factura_numero: string
          gasto_concepto: string
          gasto_contabilizado: boolean
          gasto_estado: string
          gasto_fecha: string
          gasto_id: string
          gasto_monto: number
          mismo_comprobante: boolean
          mismo_proveedor: boolean
          proveedor: string
          puntaje: number
          razones: string
        }[]
      }
      conta_fondo_reserva_resumen: {
        Args: { p_project_id: string }
        Returns: {
          cuenta_contra_id: string | null
          cuenta_fondo_id: string | null
          movimientos: number
          movimientos_sin_poliza: number
          saldo_libros: number
          saldo_registro: number
        }[]
      }
      conta_fondo_reserva_traslado: {
        Args: {
          p_project_id: string
          p_tipo: string
          p_monto: number
          p_fecha: string
          p_concepto: string
          p_cuenta_fondo_id: string
          p_cuenta_contra_id: string
          p_referencia?: string | null
        }
        Returns: { asiento_id: string; movimiento_id: string; saldo_fondo: number }[]
      }
      conta_generar_asiento: {
        Args: {
          p_company_id: string
          p_concepto: string
          p_evento: string
          p_fecha: string
          p_lineas: Json
          p_moneda_doc: string
          p_origen_id: string
          p_origen_tabla: string
          p_project_id: string
          p_tipo: string
        }
        Returns: string
      }
      conta_libro_mayor: {
        Args: { p_cuenta_id: string; p_desde: string; p_hasta: string }
        Returns: {
          asiento_id: string
          concepto: string
          debe: number
          descripcion: string
          fecha: string
          haber: number
          linea_id: string
          numero: number
          saldo: number
        }[]
      }
      conta_moneda_base:
        | { Args: { p_company_id: string }; Returns: string }
        | {
            Args: { p_company_id: string; p_project_id: string }
            Returns: string
          }
      conta_normalizar_moneda: { Args: { p_moneda: string }; Returns: string }
      conta_normalizar_nombre: { Args: { p_nombre: string }; Returns: string }
      conta_periodo_cerrado: {
        Args: { p_periodo: string; p_project_id: string }
        Returns: boolean
      }
      conta_cxc_antiguedad: {
        Args: { p_project_id: string | null; p_corte?: string | null }
        Returns: {
          cliente_id: string | null
          cliente_nombre: string | null
          codigo_auxiliar: string | null
          d1_30: number
          d31_60: number
          d61_90: number
          d90_mas: number
          por_vencer: number
          sin_asignar: number
          total: number
          unidad_id: string | null
          unidad_nombre: string | null
          vencimiento_mas_antiguo: string | null
        }[]
      }
      conta_caja_chica_constituir: {
        Args: { p_caja_id: string; p_fecha: string; p_cuenta_caja_id: string; p_cuenta_banco_id: string }
        Returns: string
      }
      conta_caja_chica_reponer: {
        Args: {
          p_caja_id: string
          p_fecha: string
          p_cuenta_banco_id: string
          p_lineas?: Json
          p_aplicar?: boolean
        }
        Returns: {
          asiento_id: string | null
          comprobante: string | null
          concepto: string
          cuenta_codigo: string | null
          cuenta_gasto_id: string | null
          cuenta_nombre: string | null
          fecha: string
          monto: number
          motivo: string | null
          movimiento_id: string
          reposicion_id: string | null
          resultado: string
        }[]
      }
      conta_cajas_chicas: {
        Args: { p_project_id: string }
        Returns: {
          caja_id: string
          cuenta_caja_id: string | null
          estado: string
          fecha_apertura: string
          monto_fondo: number
          responsable: string
          total_pendiente: number
          vales_pendientes: number
        }[]
      }
      conta_cuotas_saldo_inicial: {
        Args: {
          p_project_id: string
          p_fecha: string
          p_filas: Json
          p_aplicar?: boolean
          p_contrapartida_cuenta_id?: string | null
        }
        Returns: {
          asiento_id: string | null
          cuota_id: string | null
          fecha_vencimiento: string | null
          fila: number
          monto: number | null
          mora: number
          motivo: string | null
          periodo: string | null
          responsable_cliente_id: string | null
          responsable_nombre: string | null
          resultado: string
          tipo_cargo: string | null
          unidad_id: string | null
          unidad_nombre: string | null
        }[]
      }
      conta_depreciar_activos: {
        Args: { p_periodo: string; p_aplicar?: boolean; p_project_id?: string | null }
        Returns: {
          activo_id: string
          acumulada_antes: number
          asiento_id: string | null
          codigo: string
          costo: number
          depreciacion: number
          fecha_alta: string
          meses_previos_sin_depreciar: number
          motivo: string | null
          nombre: string
          resultado: string
          valor_en_libros: number
          valor_residual: number
          vida_util_meses: number
        }[]
      }
      conta_omitido_reprocesar: {
        Args: { p_id: string }
        Returns: {
          asiento_id: string | null
          asiento_numero: number | null
          codigo: string | null
          motivo: string | null
          resultado: string
        }[]
      }
      conta_omitidos_pendientes: {
        Args: { p_project_id: string | null }
        Returns: {
          codigo: string
          concepto: string
          evento: string
          eventos_faltan: string[]
          fecha: string | null
          id: string
          importe: number
          intentos: number
          moneda_doc: string | null
          motivo: string
          origen_id: string
          origen_tabla: string
          primer_intento: string
          ultimo_intento: string
        }[]
      }
      conta_poliza_manual_guardar: {
        Args: {
          p_asiento_id: string | null
          p_project_id: string | null
          p_fecha: string
          p_tipo: string
          p_concepto: string
          p_tipo_cambio_motivo: string | null
          p_lineas: Json
          p_publicar?: boolean
        }
        Returns: Database["public"]["Tables"]["conta_asientos"]["Row"]
      }
      conta_publicar_asiento: {
        Args: { p_asiento_id: string }
        Returns: {
          anulado_por_id: string | null
          company_id: string
          concepto: string
          created_at: string
          created_by: string | null
          estado: string
          fecha: string
          id: string
          moneda_base: string
          numero: number | null
          origen: string
          origen_evento: string | null
          origen_id: string | null
          origen_tabla: string | null
          periodo: string | null
          project_id: string | null
          publicado_at: string | null
          reversa_de_id: string | null
          tipo: string
          total_debe: number
          total_haber: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "conta_asientos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      conta_puede_escribir: { Args: { p_action: string }; Returns: boolean }
      conta_revaluar_fx:
        | {
            Args: { p_aplicar?: boolean; p_fecha?: string }
            Returns: {
              ajuste: number
              asiento_id: string
              codigo: string
              cuenta_id: string
              moneda: string
              nombre: string
              resultado: string
              saldo_libro: number
              saldo_origen: number
              saldo_revaluado: number
              tasa: number
            }[]
          }
        | {
            Args: { p_aplicar: boolean; p_fecha: string; p_project_id: string }
            Returns: {
              ajuste: number
              asiento_id: string
              codigo: string
              cuenta_id: string
              moneda: string
              nombre: string
              resultado: string
              saldo_libro: number
              saldo_origen: number
              saldo_revaluado: number
              tasa: number
            }[]
          }
      conta_reversar_automatico: {
        Args: {
          p_company_id: string
          p_concepto: string
          p_evento_original: string
          p_origen_id: string
          p_origen_tabla: string
        }
        Returns: string
      }
      conta_revertir_aplicacion_saldo_favor: {
        Args: { p_aplicacion_id: string; p_motivo: string }
        Returns: {
          aplicacion_id: string
          disponible_restante: number
          estado_documento: string | null
          resultado: string
          reverso_id: string | null
          reverso_numero: number | null
        }[]
      }
      conta_saldo_favor_documentos: {
        Args: { p_origen_id: string }
        Returns: {
          concepto: string
          documento_id: string
          documento_tabla: string
          fecha: string
          moneda: string
          saldo: number
          saldo_mora: number
          saldo_principal: number
        }[]
      }
      conta_saldos_favor: {
        Args: {
          p_cliente_id?: string | null
          p_project_id: string
          p_unidad_id?: string | null
        }
        Returns: Json
      }
      conta_seed_catalogo: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: undefined
      }
      conta_seed_cuenta: {
        Args: {
          p_codigo: string
          p_company: string
          p_detalle: boolean
          p_naturaleza: string
          p_nivel: number
          p_nombre: string
          p_padre_codigo: string
          p_project: string
          p_tipo: string
        }
        Returns: string
      }
      conta_seed_mapeos_especiales: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: undefined
      }
      conta_siguiente_folio:
        | { Args: { p_company_id: string }; Returns: number }
        | {
            Args: { p_company_id: string; p_project_id: string }
            Returns: number
          }
      conta_tasa_entre: {
        Args: {
          p_a: string
          p_company_id: string
          p_de: string
          p_fecha: string
        }
        Returns: number
      }
      conta_tasa_vigente: {
        Args: { p_company_id: string; p_fecha: string; p_moneda: string }
        Returns: number
      }
      conta_tipos_cargo: {
        Args: Record<string, never>
        Returns: {
          tipo_cargo: string
          etiqueta: string
          documentos: string[]
          admite_impuesto: boolean
          descripcion: string
        }[]
      }
      correspondencia_registrar_acuse: {
        Args: {
          p_firma_path?: string
          p_nombre: string
          p_pieza_id: string
          p_via?: string
        }
        Returns: {
          autorizado_documento: string | null
          autorizado_nombre: string | null
          autorizado_telefono: string | null
          clase: string
          codigo_retiro: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          destinatario: string | null
          destinatario_tipo: string
          direccion: string
          empresa_mensajeria: string | null
          entrega_registrada_por: string | null
          entregado_a_nombre: string | null
          entregado_por: string | null
          entregado_via: string | null
          estado: string
          fecha_limite: string | null
          fecha_pieza: string | null
          firma_path: string | null
          fotos: string[] | null
          hora_entrega: string | null
          hora_recepcion: string
          id: string
          notas: string | null
          notificacion_claim_at: string | null
          notificacion_claim_id: string | null
          notificado_at: string | null
          num_guia: string | null
          prioridad: string
          project_id: string
          recibido_por: string | null
          remitente: string | null
          tipo: string
          unidad_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "paquetes_recibidos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_default_conversation_access_rules: {
        Args: { p_company_id: string }
        Returns: undefined
      }
      current_user_role: { Args: never; Returns: string }
      cxp_antiguedad_saldos: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: {
          corriente: number
          d1_30: number
          d31_60: number
          d61_90: number
          d90_mas: number
          proveedor: string
          proveedor_id: string
          total: number
        }[]
      }
      cxp_proyeccion_pagos: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: {
          d0_7: number
          d15_30: number
          d31_mas: number
          d8_14: number
          proveedor: string
          proveedor_id: string
          sin_fecha: number
          total: number
          vencido: number
        }[]
      }
      deactivate_expired_tarifas: { Args: never; Returns: undefined }
      despachar_in_app_pendientes: {
        Args: { p_lote?: number; p_retraso?: string }
        Returns: number
      }
      dispatch_scheduled_reports: {
        Args: { p_schedule_kind: string }
        Returns: number
      }
      enqueue_email: {
        Args: {
          p_company_id: string
          p_first_error: string
          p_is_superadmin: boolean
          p_payload: Json
          p_triggered_by: string
        }
        Returns: number
      }
      enqueue_notification: {
        Args: {
          p_channel: string
          p_company_id?: string
          p_payload?: Json
          p_recipient: string
          p_scheduled_at?: string
          p_template_key?: string
        }
        Returns: string
      }
      enqueue_recordatorios_agua: { Args: never; Returns: number }
      enqueue_recordatorios_cuotas: { Args: never; Returns: number }
      export_company_data: { Args: { p_company_id: string }; Returns: Json }
      export_my_data: { Args: never; Returns: Json }
      fiscal_pac_estatus: {
        Args: { p_company_id: string }
        Returns: {
          company_id: string
          created_at: string
          estado_conexion: string
          estado_mensaje: string
          estado_probado_en: string
          id: string
          project_id: string
          proveedor: string
          tiene_prod: boolean
          tiene_sandbox: boolean
          updated_at: string
        }[]
      }
      gasto_tiene_asiento: { Args: { p_gasto_id: string }; Returns: boolean }
      generar_bloques_turno: {
        Args: { p_desde?: string; p_hasta?: string; p_project_id: string }
        Returns: {
          generados: number
          omitidos_ausencia: number
          omitidos_existente: number
          omitidos_no_laborable: number
        }[]
      }
      generar_ocurrencias_rutas: {
        Args: { p_dias_adelante?: number }
        Returns: number
      }
      get_company_effective_limits: {
        Args: { p_company_id: string }
        Returns: {
          max_projects: number
          max_units: number
        }[]
      }
      get_company_usage: {
        Args: { p_company_id: string }
        Returns: {
          projects_count: number
          units_count: number
        }[]
      }
      get_kpis_tenant_mensual: {
        Args: { p_desde: string; p_hasta: string; p_project_id?: string }
        Returns: {
          agua_cobrado: number
          agua_consumo_m3: number
          agua_emitido: number
          agua_recibos: number
          cuotas_cobrado: number
          cuotas_count: number
          cuotas_emitido: number
          cuotas_morosas: number
          gastos_total: number
          mes: string
          project_id: string
          total_cobrado: number
          total_emitido: number
          unidades_con_deuda: number
        }[]
      }
      get_legal_status: {
        Args: { p_locale?: string }
        Returns: {
          accepted: boolean
          accepted_at: string
          audience: string
          doc_type: string
          summary: string
          title: string
          url: string
          version: string
        }[]
      }
      get_my_cliente_id: { Args: never; Returns: string }
      get_my_company_id: { Args: never; Returns: string }
      get_my_sessions: {
        Args: never
        Returns: {
          aal: string
          created_at: string
          id: string
          ip: string
          is_current: boolean
          not_after: string
          refreshed_at: string
          updated_at: string
          user_agent: string
        }[]
      }
      get_my_user_id: { Args: never; Returns: string }
      get_superadmin_empresas: {
        Args: {
          p_limit?: number
          p_module?: string
          p_offset?: number
          p_search?: string
          p_sort?: string
          p_status?: string
        }
        Returns: {
          activa: boolean
          created_at: string
          email: string
          id: string
          max_projects: number
          max_units: number
          monthly_total_cents: number
          nit: string
          nombre: string
          plan_code: string
          project_count: number
          servicio_agua: boolean
          servicio_condominios: boolean
          servicio_rentas: boolean
          subscription_status: string
          suspended_at: string
          suspended_reason: string
          telefono: string
          total_count: number
          unit_count: number
          user_count: number
        }[]
      }
      get_superadmin_mrr_trend: {
        Args: { p_days?: number }
        Returns: {
          day: string
          empresas_activas: number
          mrr_cents: number
          mrr_cobrable_cents: number
          mrr_potencial_cents: number
          suscripciones_trialing: number
          suscripciones_vigentes: number
        }[]
      }
      get_superadmin_plataforma_kpis: {
        Args: never
        Returns: {
          canceladas_30d: number
          empresas_activas: number
          empresas_grandfathered: number
          empresas_inactivas: number
          mrr_cents: number
          mrr_cobrable_cents: number
          mrr_potencial_cents: number
          plan_distribution: Json
          refreshed_at: string
          suscripciones_activas: number
          suscripciones_trialing: number
          suscripciones_vigentes: number
          total_empresas: number
          total_proyectos: number
          total_unidades: number
          total_usuarios: number
        }[]
      }
      get_superadmin_trends: {
        Args: { p_months?: number }
        Returns: {
          altas: number
          bajas: number
          mes: string
        }[]
      }
      get_superadmin_trial_cohortes: {
        Args: { p_months?: number }
        Returns: {
          activas_cobrables: number
          activas_sin_cobro: number
          canceladas: number
          en_trial: number
          mes: string
          pago_vencido: number
          trial_vencido: number
          trials: number
        }[]
      }
      get_user_permissions: {
        Args: { target_user_id: string }
        Returns: string[]
      }
      guardar_recorrido_rutina: {
        Args: { p_recorrido: Json; p_rutina_id: string }
        Returns: {
          paradas: number
          pasos: number
        }[]
      }
      has_admin_company_access: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      has_admin_or_owner_access_in_company: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      has_admin_project_access: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      has_company_owner_company_access: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      has_operator_project_access: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      has_super_admin_access: { Args: never; Returns: boolean }
      has_viewer_project_access: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      herramientas_del_turno: {
        Args: { p_bloque_id: string }
        Returns: {
          cantidad: number
          equipo_id: string | null
          estado: string | null
          inventario_id: string | null
          nombre: string | null
          obligatoria: boolean
          plantilla_tarea_id: string
        }[]
      }
      is_company_owner: { Args: never; Returns: boolean }
      is_conversation_assigned_to_me: {
        Args: { p_conversation_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: never; Returns: boolean }
      is_user_cliente_with_id: {
        Args: { p_cliente_id: string }
        Returns: boolean
      }
      limpieza_asignar_rutinas: {
        Args: { p_bloque_id: string; p_rutina_ids: string[] }
        Returns: {
          generadas: number
          omitidas_existente: number
        }[]
      }
      limpieza_calendario: {
        Args: { p_desde: string; p_hasta: string; p_project_id: string }
        Returns: {
          bloque_id: string
          cerrado_en: string | null
          estado: string
          fecha: string
          hora_fin: string | null
          hora_inicio: string | null
          horas_planificadas: number | null
          iniciado_en: string | null
          jornada_codigo: string | null
          jornada_color: string | null
          jornada_nombre: string | null
          otras_tareas: number
          personal_cargo: string | null
          personal_estado: string | null
          personal_id: string
          personal_nombre: string
          plantilla_horario_id: string | null
          rutinas: Json
          turno: string
        }[]
      }
      limpieza_quitar_rutina: {
        Args: { p_bloque_id: string; p_rutina_id: string }
        Returns: number
      }
      mark_email_open: { Args: { p_tracking_id: string }; Returns: undefined }
      mark_notification_delivery: {
        Args: { p_detail?: Json; p_event: string; p_outbox_id: string }
        Returns: undefined
      }
      mark_notification_result: {
        Args: {
          p_error?: string
          p_id: string
          p_ok: boolean
          p_retriable?: boolean
        }
        Returns: undefined
      }
      mark_notification_suppressed: {
        Args: { p_id: string; p_reason?: string }
        Returns: undefined
      }
      materializar_rutinas_turno: {
        Args: { p_desde?: string; p_hasta?: string; p_project_id: string }
        Returns: {
          generadas: number
          omitidas_bloque_cerrado: number
          omitidas_existente: number
          rutinas_sin_jornada: number
        }[]
      }
      mfa_requirement_met: { Args: never; Returns: boolean }
      migrate_custom_auth_to_supabase_unconfirmed: {
        Args: never
        Returns: Json
      }
      minutas_equipo_proyecto: {
        Args: { p_project_id: string }
        Returns: {
          full_name: string
          id: string
          role: string
        }[]
      }
      mis_broadcast_ids: { Args: never; Returns: string[] }
      mis_proyectos_ids: { Args: never; Returns: string[] }
      mis_unidad_roles: {
        Args: never
        Returns: {
          rol: string
          unidad: string
        }[]
      }
      mis_unidades_ids: { Args: never; Returns: string[] }
      mis_unidades_ids_con: { Args: { p_acceso: string }; Returns: string[] }
      mis_unidades_propietario_ids: { Args: never; Returns: string[] }
      mis_unidades_sin_acceso: { Args: { p_acceso: string }; Returns: string[] }
      notif_encolar_in_app: {
        Args: {
          p_company_id: string
          p_cuerpo: string
          p_extra?: Json
          p_seccion: string
          p_tipo: string
          p_titulo: string
          p_user_ids: string[]
        }
        Returns: number
      }
      notif_staff_de_proyecto: {
        Args: { p_company_id: string; p_project_id: string }
        Returns: {
          user_id: string
        }[]
      }
      notification_channel_enabled: {
        Args: { p_channel: string; p_user_id: string }
        Returns: boolean
      }
      notify_security_event: {
        Args: {
          p_event_at: string
          p_event_type: string
          p_ip: string
          p_log_id: string
          p_user_agent: string
          p_user_id: string
        }
        Returns: undefined
      }
      padron_doc_escribible: {
        Args: { p_name: string }
        Returns: boolean
      }
      padron_doc_legible: {
        Args: { p_name: string }
        Returns: boolean
      }
      paquete_autorizar_salida: {
        Args: {
          p_autorizado_documento?: string
          p_autorizado_nombre: string
          p_autorizado_telefono?: string
          p_descripcion: string
          p_fotos?: string[]
          p_notas?: string
          p_tipo: string
          p_unidad_id: string
        }
        Returns: {
          autorizado_documento: string | null
          autorizado_nombre: string | null
          autorizado_telefono: string | null
          clase: string
          codigo_retiro: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          destinatario: string | null
          destinatario_tipo: string
          direccion: string
          empresa_mensajeria: string | null
          entrega_registrada_por: string | null
          entregado_a_nombre: string | null
          entregado_por: string | null
          entregado_via: string | null
          estado: string
          fecha_limite: string | null
          fecha_pieza: string | null
          firma_path: string | null
          fotos: string[] | null
          hora_entrega: string | null
          hora_recepcion: string
          id: string
          notas: string | null
          notificacion_claim_at: string | null
          notificacion_claim_id: string | null
          notificado_at: string | null
          num_guia: string | null
          prioridad: string
          project_id: string
          recibido_por: string | null
          remitente: string | null
          tipo: string
          unidad_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "paquetes_recibidos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      paquete_finalizar_aviso: {
        Args: { p_claim_id: string; p_entregado: boolean; p_pieza_id: string }
        Returns: boolean
      }
      paquete_firmar_recepcion: {
        Args: { p_firma_path: string; p_nombre: string; p_paquete_id: string }
        Returns: {
          autorizado_documento: string | null
          autorizado_nombre: string | null
          autorizado_telefono: string | null
          clase: string
          codigo_retiro: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          destinatario: string | null
          destinatario_tipo: string
          direccion: string
          empresa_mensajeria: string | null
          entrega_registrada_por: string | null
          entregado_a_nombre: string | null
          entregado_por: string | null
          entregado_via: string | null
          estado: string
          fecha_limite: string | null
          fecha_pieza: string | null
          firma_path: string | null
          fotos: string[] | null
          hora_entrega: string | null
          hora_recepcion: string
          id: string
          notas: string | null
          notificacion_claim_at: string | null
          notificacion_claim_id: string | null
          notificado_at: string | null
          num_guia: string | null
          prioridad: string
          project_id: string
          recibido_por: string | null
          remitente: string | null
          tipo: string
          unidad_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "paquetes_recibidos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      paquete_reclamar_aviso: {
        Args: {
          p_claim_id: string
          p_lease_segundos?: number
          p_pieza_id: string
        }
        Returns: boolean
      }
      payfac_estatus: {
        Args: { p_company_id: string }
        Returns: {
          company_id: string
          created_at: string
          estado_conexion: string
          estado_mensaje: string
          estado_probado_en: string
          id: string
          project_id: string
          proveedor: string
          tiene_prod: boolean
          tiene_sandbox: boolean
          updated_at: string
        }[]
      }
      hk_responsables_elegibles: {
        Args: { p_project_id: string }
        Returns: {
          activo: boolean
          full_name: string
          id: string
          role: string
        }[]
      }
      hk_reservas_vinculables: {
        Args: { p_project_id: string; p_unidad_id?: string | null }
        Returns: {
          id: string
          codigo_confirmacion: string | null
          huesped_nombre: string
          fecha_entrada: string
          fecha_salida: string
          hora_llegada_estimada: string | null
          hora_salida_estimada: string | null
          estado: string
          unidad_id: string | null
          unidad_nombre: string | null
          plataforma: string
        }[]
      }
      hk_notificar_informe: {
        Args: { p_servicio_id: string; p_a_administradores?: boolean; p_email_extra?: string | null }
        Returns: Json
      }
      hk_recordatorios_previos: {
        Args: { p_ventana?: string; p_ahora?: string }
        Returns: number
      }
      portal_baja_mascota: {
        Args: { p_mascota_id: string; p_motivo?: string }
        Returns: string
      }
      portal_baja_vehiculo: {
        Args: { p_motivo?: string; p_vehiculo_id: string }
        Returns: string
      }
      portal_descartar_mascota: {
        Args: { p_mascota_id: string }
        Returns: undefined
      }
      portal_descartar_vehiculo: {
        Args: { p_vehiculo_id: string }
        Returns: undefined
      }
      portal_enviar_mascota: {
        Args: { p_datos: Json; p_documentos?: Json; p_mascota_id: string }
        Returns: string
      }
      portal_enviar_vehiculo: {
        Args: { p_datos: Json; p_documentos?: Json; p_vehiculo_id: string }
        Returns: string
      }
      portal_reservar_mascota: {
        Args: { p_unidad_id: string }
        Returns: string
      }
      portal_reservar_vehiculo: {
        Args: { p_unidad_id: string }
        Returns: string
      }
      resolver_mascota: {
        Args: { p_aprobar: boolean; p_comentario?: string; p_mascota_id: string }
        Returns: undefined
      }
      resolver_vehiculo: {
        Args: { p_aprobar: boolean; p_comentario?: string; p_tag_codigo?: string; p_tag_tipo?: string; p_vehiculo_id: string }
        Returns: undefined
      }
      plan_code_por_modulos: {
        Args: { p_agua: boolean; p_condominios: boolean; p_rentas: boolean }
        Returns: string
      }
      rentas_propiedad_accesible: {
        Args: { p_propiedad: string }
        Returns: boolean
      }
      rentas_servicio_activo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      rentas_contrato_doc_permitido: {
        Args: { p_accion: string; p_ruta: string }
        Returns: boolean
      }
      rentas_nota_lineas_validas: { Args: { p_lineas: Json }; Returns: boolean }
      rentas_nota_total: { Args: { p_lineas: Json }; Returns: number }
      rentas_fotos_en_carpeta: {
        Args: { p_company: string; p_fotos: string[]; p_propiedad: string }
        Returns: boolean
      }
      rentas_inventario_foto_permitida: {
        Args: { p_accion: string; p_ruta: string }
        Returns: boolean
      }
      rentas_tarifas_validas: {
        Args: { p_fin: string; p_inicio: string; p_tarifas: Json }
        Returns: boolean
      }
      str_import_puede_crear: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      str_reservas_importar_previsualizar: {
        Args: { p_project_id: string; p_filas: Json; p_archivo?: string | null }
        Returns: Json
      }
      str_reservas_importar_aplicar: {
        Args: { p_lote_id: string }
        Returns: Json
      }
      str_reservas_importar_descartar: {
        Args: { p_lote_id: string }
        Returns: Json
      }
      plantillas_import_puede_crear: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      plantillas_puede_editar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      plantillas_import_partir_recursos: {
        Args: { p_celda: string | null }
        Returns: Json
      }
      plantillas_importar_previsualizar: {
        Args: { p_project_id: string; p_filas: Json; p_archivo?: string | null }
        Returns: Json
      }
      plantillas_importar_aplicar: {
        Args: { p_lote_id: string }
        Returns: Json
      }
      plantillas_importar_descartar: {
        Args: { p_lote_id: string }
        Returns: Json
      }
      plantillas_recursos_en_bloque: {
        Args: { p_project_id: string; p_plantilla_ids: string[]; p_accion: string; p_suministros?: Json; p_equipos?: Json }
        Returns: Json
      }
      personal_usuarios_asignables: {
        Args: { p_project_id: string }
        Returns: {
          activo: boolean
          email: string
          nombre: string
          personal_id: string
          personal_nombre: string
          rol: string
          tiene_acceso_proyecto: boolean
          usuario_id: string
        }[]
      }
      plantilla_checklist_valido: {
        Args: { p_checklist: Json }
        Returns: boolean
      }
      pop_email_batch: {
        Args: { p_batch_size?: number }
        Returns: {
          attempts: number
          company_id: string
          id: number
          is_superadmin: boolean
          max_attempts: number
          payload: Json
          triggered_by: string
        }[]
      }
      portal_accesos_de_unidad: {
        Args: { p_unidad_id: string }
        Returns: {
          accesos: string[]
          activo: boolean
          cliente_email: string
          cliente_id: string
          cliente_nombre: string
          cliente_telefono: string
          created_at: string
          id: string
          nucleo_cliente_id: string
          suspendido_por_renta: boolean
          tiene_cuenta: boolean
          tipo: string
        }[]
      }
      portal_actualizar_accesos: {
        Args: { p_accesos: string[]; p_cliente_id: string; p_unidad_id: string }
        Returns: Json
      }
      portal_baja_renta: { Args: { p_unidad_id: string }; Returns: Json }
      portal_cancelar_reserva: { Args: { p_reserva_id: string }; Returns: Json }
      portal_descartar_solicitud_renta: {
        Args: { p_solicitud_id: string }
        Returns: undefined
      }
      portal_documentos_con_saldo: {
        Args: never
        Returns: {
          concepto: string
          documento_id: string
          documento_tabla: string
          estado: string
          fecha: string
          moneda: string
          project_id: string
          saldo: number
          unidad_id: string
        }[]
      }
      portal_enviar_solicitud_renta: {
        Args: {
          p_arrendatario_email?: string
          p_arrendatario_identificacion?: string
          p_arrendatario_nombre?: string
          p_arrendatario_telefono?: string
          p_deposito?: number
          p_dia_pago?: number
          p_documentos?: Json
          p_fecha_fin?: string
          p_fecha_inicio?: string
          p_monto_renta?: number
          p_motivo?: string
          p_notas?: string
          p_responsables?: Json
          p_solicitud_id: string
          p_tipo_renta: string
        }
        Returns: string
      }
      portal_inquilinos_de_unidad: {
        Args: { p_unidad_id: string }
        Returns: {
          activo: boolean
          cliente_email: string
          cliente_id: string
          cliente_nombre: string
          cliente_telefono: string
          created_at: string
          id: string
          tiene_cuenta: boolean
        }[]
      }
      portal_mis_solicitudes: {
        Args: never
        Returns: {
          documento_id: string
          documento_tabla: string
          ejecutado_at: string
          estado: string
          importe: number
          moneda: string
          motivo: string
          motivo_revision: string
          revisado_at: string
          saldo_origen_id: string
          solicitado_at: string
          solicitud_id: string
          tipo: string
        }[]
      }
      portal_mis_accesos_en_pausa: {
        Args: never
        Returns: {
          proyecto: string
          unidad: string
          unidad_id: string
        }[]
      }
      portal_mis_unidades: { Args: never; Returns: Json[] }
      portal_quitar_familiar: {
        Args: { p_cliente_id: string; p_unidad_id: string }
        Returns: undefined
      }
      portal_quitar_inquilino: {
        Args: { p_cliente_id: string; p_unidad_id: string }
        Returns: Json
      }
      portal_registrar_familiar:
        | {
            Args: {
              p_cui_dui: string
              p_email: string
              p_fecha_nacimiento: string
              p_nombre: string
              p_telefono?: string
              p_unidad_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_accesos: string[]
              p_cui_dui: string
              p_email: string
              p_fecha_nacimiento: string
              p_nombre: string
              p_telefono: string
              p_unidad_id: string
            }
            Returns: Json
          }
      portal_registrar_inquilino:
        | {
            Args: {
              p_cui_dui: string
              p_email: string
              p_fecha_nacimiento: string
              p_nombre: string
              p_telefono?: string
              p_unidad_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_accesos: string[]
              p_cui_dui: string
              p_email: string
              p_fecha_nacimiento: string
              p_nombre: string
              p_telefono: string
              p_unidad_id: string
            }
            Returns: Json
          }
      portal_reservar_amenidad: {
        Args: {
          p_amenidad_id: string
          p_equipos?: Json
          p_fecha: string
          p_hora_fin: string
          p_hora_inicio: string
          p_metodo_pago?: string
          p_notas?: string
          p_num_invitados?: number
          p_reglamento_aceptado?: boolean
          p_unidad_id: string
        }
        Returns: Json
      }
      portal_equipos_amenidad: {
        Args: { p_amenidad_id: string; p_fecha?: string }
        Returns: Json
      }
      reserva_equipos_solicitar: {
        Args: { p_equipos: Json; p_reserva_id: string; p_generar_cargo?: boolean }
        Returns: Json
      }
      reserva_equipos_renta: {
        Args: { p_amenidad_id: string; p_equipos: Json }
        Returns: number
      }
      reserva_equipos_registrar_solicitud: {
        Args: { p_equipos: Json; p_reserva_id: string }
        Returns: number
      }
      prestamo_equipo_disponible: {
        Args: { p_excluir_id?: string; p_fecha: string; p_inventario_id: string }
        Returns: number
      }
      prestamos_equipo_entregar: {
        Args: { p_entregado_por?: string; p_entregas: Json; p_observaciones?: string }
        Returns: Json
      }
      prestamos_equipo_recibir: {
        Args: { p_generar_cargo?: boolean; p_recepciones: Json; p_recibido_por?: string }
        Returns: Json
      }
      portal_reservar_solicitud_renta: {
        Args: { p_unidad_id: string }
        Returns: string
      }
      portal_saldos_favor: {
        Args: never
        Returns: {
          creado_at: string
          disponible: number
          monto: number
          moneda: string
          origen_id: string
          project_id: string
          tipo: string
          unidad_id: string
        }[]
      }
      portal_solicitar_aplicacion_saldo_favor: {
        Args: {
          p_documento_id: string
          p_documento_tabla: string
          p_id: string
          p_importe: number
          p_motivo?: string
          p_origen_id: string
        }
        Returns: { estado: string; repetida: boolean; solicitud_id: string }[]
      }
      portal_str_estado_mes: {
        Args: { p_mes: string; p_unidad_id: string }
        Returns: Json
      }
      presencia_anular: {
        Args: { p_motivo: string; p_registro_id: string }
        Returns: {
          anulado_en: string
          registro_id: string
        }[]
      }
      presencia_balance_dia: {
        Args: { p_desde: string; p_hasta: string; p_project_id: string }
        Returns: {
          bloque_id: string
          bloques: number
          cargo: string
          cumple: boolean
          extra_requiere_autorizacion: boolean
          fecha: string
          hallazgos: string[]
          hora_entrada: string
          hora_salida: string
          horas_descanso: number
          horas_estadia: number
          horas_laborales: number
          horas_planificadas: number
          horas_sobre_jornada: number
          minutos_exceso_descanso: number
          minutos_salida_temprana: number
          minutos_tarde: number
          nombre: string
          personal_id: string
          registro_id: string
          registro_ids: string[]
          registros: number
          tiene_vara: boolean
          tramo_demora: string
          turno_fin: string
          turno_inicio: string
        }[]
      }
      presencia_corregir: {
        Args: {
          p_estado: string
          p_hora_entrada: string
          p_hora_salida: string
          p_motivo: string
          p_registro_id: string
        }
        Returns: {
          estado: string
          hora_entrada: string
          hora_salida: string
          registro_id: string
        }[]
      }
      presencia_ficha_de_usuario: {
        Args: { p_project_id: string }
        Returns: string
      }
      presencia_ficha_es_propia: {
        Args: { p_personal: string; p_project: string }
        Returns: boolean
      }
      presencia_fila_editable: {
        Args: { p_permiso: string; p_registro_id: string }
        Returns: {
          anulado_en: string | null
          bloque_id: string | null
          cargo: string | null
          company_id: string
          corregido_en: string | null
          corregido_por: string | null
          corregido_por_nombre: string | null
          creado_por: string | null
          created_at: string
          entrada_marcada_en: string | null
          estado: string
          fecha: string
          foto_entrada: string | null
          foto_salida: string | null
          gps_entrada: Json | null
          gps_salida: Json | null
          hora_entrada: string | null
          hora_salida: string | null
          id: string
          motivo_correccion: string | null
          nombre: string
          observaciones: string | null
          origen: string
          personal_id: string | null
          project_id: string
          salida_marcada_en: string | null
        }
        SetofOptions: {
          from: "*"
          to: "presencia_personal"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      presencia_marcar: {
        Args: {
          p_foto?: string
          p_gps?: Json
          p_observaciones?: string
          p_project_id: string
          p_tipo: string
        }
        Returns: {
          estado: string
          fecha: string
          hora: string
          registro_id: string
          tipo: string
        }[]
      }
      presencia_mi_ficha: {
        Args: { p_project_id: string }
        Returns: {
          anulado_en: string
          bloque_id: string
          cargo: string
          corregido_en: string
          corregido_por_nombre: string
          estado: string
          fecha_operativa: string
          foto_url: string
          hora_entrada: string
          hora_salida: string
          hora_servidor: string
          minutos_pausa: number
          minutos_pausa_descontables: number
          motivo_correccion: string
          nombre: string
          origen: string
          pausa_abierta_desde: string
          pausa_abierta_etiqueta: string
          pausa_abierta_id: string
          pausa_abierta_tipo: string
          personal_id: string
          registro_fecha: string
          registro_id: string
          turno: string
          turno_fin: string
          turno_inicio: string
        }[]
      }
      presencia_minutos_pausa: {
        Args: { p_registro_id: string; p_tz?: string }
        Returns: {
          descontables: number
          descontables_noche: number
          total: number
        }[]
      }
      presencia_nombre_de_usuario: {
        Args: { p_user_id: string }
        Returns: string
      }
      presencia_pausa_agregar: {
        Args: {
          p_minutos: number
          p_motivo: string
          p_registro_id: string
          p_tipo: string
        }
        Returns: {
          minutos: number
          pausa_id: string
        }[]
      }
      presencia_pausa_ajustar: {
        Args: { p_minutos: number; p_motivo: string; p_pausa_id: string }
        Returns: {
          minutos: number
          pausa_id: string
        }[]
      }
      presencia_pausa_anular: {
        Args: { p_motivo: string; p_pausa_id: string }
        Returns: {
          anulado_en: string
          pausa_id: string
        }[]
      }
      presencia_pausa_editable: {
        Args: { p_pausa_id: string; p_permiso: string }
        Returns: {
          anulado_en: string | null
          cerrada_al_salir: boolean
          company_id: string
          corregido_en: string | null
          corregido_por: string | null
          corregido_por_nombre: string | null
          created_at: string
          descuenta: boolean
          etiqueta: string
          fin_en: string | null
          gps_fin: Json | null
          gps_inicio: Json | null
          id: string
          inicio_en: string | null
          minutos: number | null
          motivo_correccion: string | null
          origen: string
          personal_id: string | null
          project_id: string
          registrada_por: string | null
          registrada_por_nombre: string | null
          registro_id: string
          tipo: string
        }
        SetofOptions: {
          from: "*"
          to: "presencia_pausas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      presencia_pausar: {
        Args: {
          p_accion: string
          p_gps?: Json
          p_project_id: string
          p_tipo?: string
        }
        Returns: {
          accion: string
          descuenta: boolean
          etiqueta: string
          minutos: number
          pausa_id: string
          tipo: string
        }[]
      }
      presencia_tipos_pausa_efectivos: {
        Args: never
        Returns: {
          codigo: string
          configurado: boolean
          descuenta: boolean
          etiqueta: string
          minutos_max: number
          orden: number
        }[]
      }
      presencia_tipos_pausa_guardar: {
        Args: {
          p_activo?: boolean
          p_codigo: string
          p_descuenta: boolean
          p_etiqueta: string
          p_minutos_max?: number
        }
        Returns: string
      }
      presencia_zona_horaria: {
        Args: { p_company_id: string }
        Returns: string
      }
      presupuesto_estado_partida: {
        Args: { p_categoria: string; p_fecha: string; p_project_id: string }
        Returns: {
          cuenta_codigo: string
          cuenta_id: string
          cuenta_nombre: string
          disponible: number
          ejecutado: number
          periodo: string
          presupuestado: number
        }[]
      }
      presupuesto_partida_estado: {
        Args: {
          p_company_id: string
          p_cuenta_id: string
          p_periodo: string
          p_project_id: string
        }
        Returns: {
          ejecutado: number
          presupuestado: number
          presupuesto_id: string
        }[]
      }
      presupuesto_vs_real: {
        Args: { p_presupuesto_id: string }
        Returns: {
          codigo: string
          cuenta_id: string
          ejecutado: number
          naturaleza: string
          nombre: string
          periodo: string
          presupuestado: number
          variacion: number
        }[]
      }
      proveedor_habilitado: {
        Args: { p_proveedor_id: string }
        Returns: boolean
      }
      purgar_datos_expirados: {
        Args: {
          p_dias_fotos?: number
          p_dias_soft_del?: number
          p_meses_audit?: number
          p_meses_bitacora?: number
          p_meses_email?: number
          p_meses_notif?: number
        }
        Returns: Json
      }
      rate_limit_check: {
        Args: {
          p_action: string
          p_max_count: number
          p_user_id: string
          p_window?: string
        }
        Returns: boolean
      }
      rate_limit_hit: {
        Args: {
          p_action: string
          p_max_count: number
          p_subject: string
          p_window?: string
        }
        Returns: boolean
      }
      rbac_install_company_policies: {
        Args: { perm_key: string; tbl: string }
        Returns: undefined
      }
      recepcion_evidencia_referenciada: {
        Args: { p_name: string }
        Returns: boolean
      }
      recepcion_llamada_de_cliente: { Args: never; Returns: boolean }
      recepcion_pieza_es_ajena: {
        Args: { p_pieza: string; p_project: string }
        Returns: boolean
      }
      recepcion_pieza_existe: { Args: { p_pieza: string }; Returns: boolean }
      reconciliar_payment_requests_pendientes: { Args: never; Returns: number }
      record_legal_acceptance: {
        Args: { p_doc_type: string; p_locale?: string; p_user_agent?: string }
        Returns: string
      }
      refresh_kpis_tenant_mensual: { Args: never; Returns: undefined }
      refresh_superadmin_kpis: { Args: never; Returns: undefined }
      register_device_token: {
        Args: { p_platform: string; p_token: string }
        Returns: undefined
      }
      registrar_lectura: {
        Args: {
          p_contador_id: string
          p_fecha: string
          p_fecha_inicio_servicio?: string
          p_foto?: string
          p_gps?: Json
          p_idempotency_key: string
          p_lectura_actual: number
          p_lectura_final_retirada?: number
          p_notas?: string
          p_reset_medidor?: boolean
        }
        Returns: {
          anulada_at: string | null
          canon_aplicado: number | null
          cliente_id: string | null
          cliente_nombre: string | null
          consumo: number | null
          contador_id: string | null
          creado_por: string | null
          created_at: string | null
          deleted_at: string | null
          deleted_by: string | null
          dias_servicio: number | null
          emitida_at: string | null
          es_reset: boolean
          estado: string | null
          factura_estado: string | null
          fecha: string
          fecha_lectura_anterior: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          foto: string | null
          gps: Json | null
          id: string
          idempotency_key: string | null
          iva_monto: number | null
          iva_tasa: number | null
          lectura_actual: number | null
          lectura_anterior: number | null
          lectura_final_retirada: number | null
          mes: string | null
          monto_calculado: number | null
          monto_con_iva: number | null
          monto_pagado: number | null
          mora_aplicada_at: string | null
          mora_monto: number | null
          notas: string | null
          origen: string
          pagada_at: string | null
          project_id: string | null
          regla_mora_id: string | null
          secuencia: number | null
          tarifa_aplicada: number | null
          tarifa_exceso_aplicada: number | null
          tipo_cobro: string | null
          total_a_pagar: number | null
          vencida_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "registros"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      request_password_reset:
        | {
            Args: {
              email_input: string
              ip_address?: string
              user_agent?: string
            }
            Returns: Json
          }
        | {
            Args: {
              email_input: string
              ip_address?: string
              user_agent?: string
            }
            Returns: Json
          }
      revoke_my_session: { Args: { p_session_id: string }; Returns: boolean }
      revoke_other_my_sessions: { Args: never; Returns: number }
      run_billing_sync: { Args: never; Returns: undefined }
      run_chequear_salud_notificaciones: { Args: never; Returns: undefined }
      run_cierres_ciclo_automaticos: { Args: never; Returns: number }
      run_despachar_in_app_pendientes: { Args: never; Returns: undefined }
      run_email_queue_worker: { Args: never; Returns: undefined }
      run_notifications_dispatcher: { Args: never; Returns: undefined }
      run_purga_fotos_storage: { Args: never; Returns: undefined }
      run_route_reminders: { Args: never; Returns: undefined }
      rrhh_cargo_en_uso: {
        Args: { p_codigo: string; p_project: string }
        Returns: {
          actividades: number
          personal: number
          programaciones: number
        }[]
      }
      rrhh_cargo_valido: {
        Args: { p_codigo: string; p_project: string; p_solo_activos?: boolean }
        Returns: boolean
      }
      rrhh_llamada_acusar: {
        Args: { p_firma_path: string; p_id: string; p_nombre: string }
        Returns: {
          acuse_en: string | null
          acuse_modo: string | null
          acuse_nombre: string | null
          acuse_por: string | null
          anulada_en: string | null
          anulada_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          dias_suspension: number | null
          emitido_en: string
          emitido_por: string | null
          emitido_por_nombre: string
          empleado_cargo: string | null
          empleado_nombre: string
          estado: string
          fecha_hechos: string
          firma_acuse_path: string | null
          firma_emisor_path: string
          fundamento: string | null
          id: string
          motivo: string
          motivo_anulacion: string | null
          notificado_en: string | null
          personal_id: string | null
          project_id: string
          tipo: string
          updated_at: string
        }
      }
      rrhh_llamada_anular: {
        Args: { p_id: string; p_motivo: string }
        Returns: {
          acuse_en: string | null
          acuse_modo: string | null
          acuse_nombre: string | null
          acuse_por: string | null
          anulada_en: string | null
          anulada_por: string | null
          company_id: string
          creado_por: string | null
          created_at: string
          descripcion: string
          dias_suspension: number | null
          emitido_en: string
          emitido_por: string | null
          emitido_por_nombre: string
          empleado_cargo: string | null
          empleado_nombre: string
          estado: string
          fecha_hechos: string
          firma_acuse_path: string | null
          firma_emisor_path: string
          fundamento: string | null
          id: string
          motivo: string
          motivo_anulacion: string | null
          notificado_en: string | null
          personal_id: string | null
          project_id: string
          tipo: string
          updated_at: string
        }
      }
      rrhh_llamada_es_mia: { Args: { p_llamada: string }; Returns: boolean }
      rrhh_llamadas_mias: {
        Args: never
        Returns: {
          acuse_en: string
          acuse_modo: string
          acuse_nombre: string
          anulada_en: string
          descripcion: string
          dias_suspension: number
          emitido_en: string
          emitido_por_nombre: string
          empleado_cargo: string
          empleado_nombre: string
          estado: string
          fecha_hechos: string
          firma_acuse_path: string
          firma_emisor_path: string
          fundamento: string
          id: string
          motivo: string
          motivo_anulacion: string
          personal_id: string
          project_id: string
          proyecto_nombre: string
          tipo: string
        }[]
      }
      rrhh_turno_en_uso: {
        Args: { p_codigo: string; p_project: string }
        Returns: {
          ejecuciones: number
          personal: number
          programaciones: number
        }[]
      }
      rrhh_turno_valido: {
        Args: { p_codigo: string; p_project: string; p_solo_activos?: boolean }
        Returns: boolean
      }
      rutas_operadores_asignables: {
        Args: { p_project_id: string }
        Returns: {
          activo: boolean
          full_name: string
          id: string
          role: string
        }[]
      }
      sesion_api_sin_empresa: { Args: never; Returns: boolean }
      sesion_de_api: { Args: never; Returns: boolean }
      set_role_permissions: {
        Args: { p_keys: string[]; p_role_id: string }
        Returns: number
      }
      sincronizar_estado_personal: {
        Args: { p_personal_id: string }
        Returns: undefined
      }
      snapshot_platform_metrics: { Args: never; Returns: undefined }
      solicitar_ampliacion_limites: {
        Args: { p_max_projects: number; p_max_units: number }
        Returns: {
          max_projects: number
          max_units: number
        }[]
      }
      sso_lookup_domain: {
        Args: { p_domain: string }
        Returns: {
          enforced: boolean
          provider_id: string
          sso_available: boolean
        }[]
      }
      stripe_webhook_evento_cerrar: {
        Args: { p_error?: string; p_event_id: string; p_ok: boolean }
        Returns: undefined
      }
      stripe_webhook_evento_reclamar: {
        Args: {
          p_event_id: string
          p_event_type: string
          p_livemode: boolean
          p_payload: Json
        }
        Returns: Json
      }
      superadmin_comisiones_resumen: {
        Args: { p_company_id: string }
        Returns: {
          comision_total: number
          mes: string
          monto_total: number
          pagos: number
        }[]
      }
      superadmin_timbres_resumen: {
        Args: { p_company_id: string }
        Returns: {
          con_costo: number
          costo_total_cents: number
          mes: string
          timbres: number
        }[]
      }
      tarea_bloque_consumir_reclamado: {
        Args: {
          p_company: string
          p_consumos: Json
          p_fecha: string
          p_project: string
          p_tarea_id: string
          p_titulo: string
        }
        Returns: {
          consumidos: number
          no_usados: number
          sin_stock: Json
        }[]
      }
      turnos_asegurar_bloque_libre: {
        Args: {
          p_accion: string
          p_bloque_id: string
          p_cerrado_en: string
          p_company_id: string
          p_estado: string
          p_fecha: string
          p_iniciado_en: string
        }
        Returns: undefined
      }
      turnos_asegurar_dia_futuro: {
        Args: { p_company_id: string; p_fecha: string }
        Returns: undefined
      }
      turnos_asegurar_edicion_dia: {
        Args: {
          p_company_id: string
          p_personal_id: string
          p_project_id: string
        }
        Returns: undefined
      }
      turnos_dias_mes_validos: { Args: { p_dias: Json }; Returns: boolean }
      turnos_guardar_dia: {
        Args: {
          p_asignacion_id?: string
          p_fecha: string
          p_personal_id: string
          p_plantilla_horario_id: string
          p_project_id: string
        }
        Returns: string
      }
      turnos_guardar_jornada: {
        Args: {
          p_company_id: string
          p_cupos: Json
          p_datos: Json
          p_plantilla_id: string
          p_project_id: string
        }
        Returns: string
      }
      turnos_horas_jornada: {
        Args: {
          p_cruza: boolean
          p_descanso: number
          p_fin: string
          p_inicio: string
        }
        Returns: number
      }
      turnos_horas_nocturnas: {
        Args: { p_cruza: boolean; p_fin: string; p_inicio: string }
        Returns: number
      }
      turnos_instante_turno: {
        Args: {
          p_cruza: boolean
          p_exacto?: string
          p_fecha: string
          p_fin: string
          p_hora: string
          p_inicio: string
          p_tz?: string
        }
        Returns: string
      }
      turnos_minutos_desvio: {
        Args: { p_esperado: string; p_real: string }
        Returns: number
      }
      turnos_politica_efectiva: {
        Args: {
          p_company_id: string
          p_plantilla_id: string
          p_project_id: string
        }
        Returns: Json
      }
      turnos_puede_administrar_jornada: {
        Args: { p_plantilla_id: string }
        Returns: boolean
      }
      turnos_quitar_dia: {
        Args: {
          p_asignacion_id?: string
          p_fecha: string
          p_motivo?: string
          p_personal_id: string
          p_project_id: string
        }
        Returns: string
      }
      turnos_regla_aplica: {
        Args: {
          p_dia_mes: number
          p_dias_mes?: Json
          p_dias_semana: Json
          p_fecha: string
          p_fecha_inicio: string
          p_fechas_especificas: Json
          p_frecuencia: string
          p_intervalo_dias: number
          p_mes_ancla: number
        }
        Returns: boolean
      }
      turnos_restaurar_dia: {
        Args: { p_fecha: string; p_personal_id: string; p_project_id: string }
        Returns: number
      }
      unidad_designar_pagador: {
        Args: { p_residente_id: string | null; p_unidad_id: string }
        Returns: string | null
      }
      update_email_attempt: {
        Args: { p_error: string; p_id: number; p_ok: boolean }
        Returns: undefined
      }
      update_user_password: {
        Args: { email_input: string; new_password: string }
        Returns: Json
      }
      user_has_permission: { Args: { perm_key: string }; Returns: boolean }
      user_has_project_access: {
        Args: { p_project_id: string }
        Returns: boolean
      }
      user_is_project_exempt: { Args: never; Returns: boolean }
      usuario_acceso_a_proyecto: {
        Args: { p_project_id: string; p_user_id: string }
        Returns: boolean
      }
      validate_reset_token:
        | {
            Args: { token_input: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.validate_reset_token(token_input => text), public.validate_reset_token(token_input => varchar). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
        | {
            Args: { token_input: string }
            Returns: {
              error: true
            } & "Could not choose the best candidate function between: public.validate_reset_token(token_input => text), public.validate_reset_token(token_input => varchar). Try renaming the parameters or the function itself in the database so function overloading can be resolved"
          }
      whatsapp_estatus: {
        Args: { p_company_id: string }
        Returns: {
          company_id: string
          created_at: string
          estado_conexion: string
          estado_mensaje: string
          estado_probado_en: string
          id: string
          is_active: boolean
          phone_number_id: string
          provider: string
          template_default: string
          template_lang: string
          tiene_token: boolean
          updated_at: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
