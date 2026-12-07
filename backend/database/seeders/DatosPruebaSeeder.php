<?php

namespace Database\Seeders;

use App\Models\BitacoraAuditoria;
use App\Models\CondicionPagoPresupuesto;
use App\Models\Entregable;
use App\Models\Evidencia;
use App\Models\GastoEjecutado;
use App\Models\InvitacionCliente;
use App\Models\MiembroProyecto;
use App\Models\PartidaCostoPresupuesto;
use App\Models\PartidaManoObraPresupuesto;
use App\Models\PerfilProfesional;
use App\Models\Presupuesto;
use App\Models\Proyecto;
use App\Models\RegistroHoras;
use App\Models\RevisionEntregable;
use App\Models\Rol;
use App\Models\SolicitudModificacion;
use App\Models\TarifaReferenciaPerfil;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatosPruebaSeeder extends Seeder
{
    public function run(): void
    {
        $roles = Rol::pluck('id', 'clave');
        $perfiles = PerfilProfesional::pluck('id', 'codigo');

        // 1. Usuarios de prueba (uno por cada rol del sistema)
        $admin = Usuario::updateOrCreate(
            ['email' => 'admin@sgp.local'],
            [
                'rol_id' => $roles[Rol::ADMINISTRADOR],
                'nombre' => 'Administrador General',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        $pm = Usuario::updateOrCreate(
            ['email' => 'pm@sgp.local'],
            [
                'rol_id' => $roles[Rol::PROJECT_MANAGER],
                'nombre' => 'Laura Martínez (PM)',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        $devBackend = Usuario::updateOrCreate(
            ['email' => 'backend@sgp.local'],
            [
                'rol_id' => $roles[Rol::COLABORADOR],
                'nombre' => 'Carlos Ramírez',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        $devFrontend = Usuario::updateOrCreate(
            ['email' => 'frontend@sgp.local'],
            [
                'rol_id' => $roles[Rol::COLABORADOR],
                'nombre' => 'Sofía Hernández',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        $qaTester = Usuario::updateOrCreate(
            ['email' => 'qa@sgp.local'],
            [
                'rol_id' => $roles[Rol::COLABORADOR],
                'nombre' => 'Diego Morales',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        $cliente = Usuario::updateOrCreate(
            ['email' => 'cliente@sgp.local'],
            [
                'rol_id' => $roles[Rol::CLIENTE],
                'nombre' => 'Cliente Demo ACME',
                'password' => Hash::make('password'),
                'estado' => 'activo',
                'email_verified_at' => now(),
            ]
        );

        // Especialidades profesionales de cada colaborador
        $devBackend->perfilesProfesionales()->syncWithoutDetaching([
            $perfiles['BACKEND'] => ['es_principal' => true],
            $perfiles['ARQUITECTO'] => ['es_principal' => false],
        ]);
        $devFrontend->perfilesProfesionales()->syncWithoutDetaching([
            $perfiles['FRONTEND'] => ['es_principal' => true],
            $perfiles['UI_UX'] => ['es_principal' => false],
        ]);
        $qaTester->perfilesProfesionales()->syncWithoutDetaching([
            $perfiles['QA'] => ['es_principal' => true],
        ]);

        // 2. Tarifas de referencia por perfil profesional (MXN / hora)
        $tarifasPorHora = [
            'ANALISTA' => 350.00,
            'ARQUITECTO' => 550.00,
            'UI_UX' => 380.00,
            'FRONTEND' => 400.00,
            'BACKEND' => 420.00,
            'MOVIL' => 430.00,
            'DEVOPS' => 480.00,
            'QA' => 320.00,
        ];

        $registrosTarifas = [];
        foreach ($tarifasPorHora as $codigo => $tarifaHora) {
            $registrosTarifas[$codigo] = TarifaReferenciaPerfil::firstOrCreate(
                [
                    'perfil_profesional_id' => $perfiles[$codigo],
                    'activa' => true,
                ],
                [
                    'tarifa' => $tarifaHora,
                    'unidad_tiempo' => 'hora',
                    'equivalente_por_hora' => $tarifaHora,
                    'moneda' => 'MXN',
                    'fuente' => 'Tabulador interno de referencia TI México 2026',
                    'fecha_consulta' => '2026-11-01',
                    'region' => 'México',
                    'modalidad' => 'remoto',
                    'vigente_desde' => '2026-11-01',
                    'vigente_hasta' => '2027-10-31',
                    'creado_por' => $pm->id,
                ]
            );
        }

        // 3. Proyecto de ejemplo
        $proyecto = Proyecto::firstOrCreate(
            ['codigo' => 'PRJ-2026-001'],
            [
                'nombre' => 'Portal de Gestión de Servicios Académicos',
                'descripcion' => 'Plataforma web para administración de solicitudes, seguimiento técnico y control presupuestal.',
                'objetivo' => 'Centralizar el seguimiento de entregables, horas y costos con trazabilidad completa.',
                'nombre_cliente' => 'Cliente Demo ACME',
                'organizacion_cliente' => 'ACME Soluciones S.A. de C.V.',
                'project_manager_id' => $pm->id,
                'alcance' => 'Diseño UI/UX, API REST en Laravel, interfaz en React, pruebas funcionales y despliegue en Docker.',
                'requerimientos' => 'Autenticación por roles, panel de entregables, ficha económica versionada y portal del cliente.',
                'supuestos' => 'El cliente entregará aprobaciones en un plazo máximo de 3 días hábiles.',
                'restricciones' => 'No incluye emisión de CFDI ni pasarela bancaria.',
                'criterios_aceptacion' => 'Cobertura de pruebas funcionales aprobadas y validación firmada de cada entregable.',
                'tecnologias' => ['React', 'Laravel', 'MariaDB', 'Docker', 'GitHub'],
                'url_repositorio' => 'https://github.com/ejemplo/portal-servicios',
                'fecha_inicio_programada' => '2026-11-15',
                'fecha_fin_programada' => '2027-02-15',
                'fecha_inicio_real' => '2026-11-16',
                'estado' => 'en_ejecucion',
                'prioridad' => 'alta',
                'creado_por' => $pm->id,
            ]
        );

        // Miembros del equipo asignados al proyecto
        $miembros = [
            [$devFrontend->id, $perfiles['UI_UX']],
            [$devFrontend->id, $perfiles['FRONTEND']],
            [$devBackend->id, $perfiles['BACKEND']],
            [$qaTester->id, $perfiles['QA']],
        ];
        foreach ($miembros as [$usuarioId, $perfilId]) {
            MiembroProyecto::firstOrCreate(
                [
                    'proyecto_id' => $proyecto->id,
                    'usuario_id' => $usuarioId,
                    'perfil_profesional_id' => $perfilId,
                ],
                [
                    'fecha_asignacion' => '2026-11-15',
                    'activo' => true,
                ]
            );
        }

        // Invitación activa y temporal del cliente al proyecto
        InvitacionCliente::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'email' => $cliente->email,
            ],
            [
                'usuario_id' => $cliente->id,
                'token' => hash('sha256', Str::uuid()->toString()),
                'vigente_desde' => now()->subDays(10),
                'vigente_hasta' => now()->addDays(90),
                'estado' => 'activo',
                'invitado_por' => $pm->id,
            ]
        );

        // 4. Entregables de ejemplo (tabla de la propuesta: 20% + 35% + 30% + 15% = 100%, avance validado total = 53%)
        $datosEntregables = [
            [
                'titulo' => 'Diseño UI/UX',
                'responsable_id' => $devFrontend->id,
                'perfil_profesional_id' => $perfiles['UI_UX'],
                'peso_porcentaje' => 20.00,
                'horas_estimadas' => 30.00,
                'avance_reportado' => 100.00,
                'avance_validado' => 100.00,
                'fecha_inicio_programada' => '2026-11-15',
                'fecha_fin_programada' => '2026-11-28',
                'fecha_inicio_real' => '2026-11-16',
                'fecha_fin_real' => '2026-11-27',
                'estado' => 'aprobado',
                'requiere_aprobacion_cliente' => true,
                'estado_aprobacion_cliente' => 'aprobada',
                'validado_pm_por' => $pm->id,
                'validado_pm_en' => now()->subDays(4),
                'revisado_cliente_por' => $cliente->id,
                'revisado_cliente_en' => now()->subDays(3),
                'resumen_reporte' => 'Prototipos navegables aprobados por PM y cliente sin observaciones pendientes.',
            ],
            [
                'titulo' => 'Desarrollo Backend (API Laravel)',
                'responsable_id' => $devBackend->id,
                'perfil_profesional_id' => $perfiles['BACKEND'],
                'peso_porcentaje' => 35.00,
                'horas_estimadas' => 50.00,
                'avance_reportado' => 70.00,
                'avance_validado' => 60.00,
                'fecha_inicio_programada' => '2026-11-25',
                'fecha_fin_programada' => '2027-01-10',
                'fecha_inicio_real' => '2026-11-26',
                'fecha_fin_real' => null,
                'estado' => 'en_proceso',
                'requiere_aprobacion_cliente' => true,
                'estado_aprobacion_cliente' => 'pendiente',
                'validado_pm_por' => $pm->id,
                'validado_pm_en' => now()->subDay(),
                'resumen_reporte' => 'Módulos de autenticación y proyectos completados; módulo económico en desarrollo.',
            ],
            [
                'titulo' => 'Desarrollo Frontend (React)',
                'responsable_id' => $devFrontend->id,
                'perfil_profesional_id' => $perfiles['FRONTEND'],
                'peso_porcentaje' => 30.00,
                'horas_estimadas' => 40.00,
                'avance_reportado' => 45.00,
                'avance_validado' => 40.00,
                'fecha_inicio_programada' => '2026-12-01',
                'fecha_fin_programada' => '2027-01-25',
                'fecha_inicio_real' => '2026-12-01',
                'fecha_fin_real' => null,
                'estado' => 'en_proceso',
                'requiere_aprobacion_cliente' => true,
                'estado_aprobacion_cliente' => 'pendiente',
                'validado_pm_por' => $pm->id,
                'validado_pm_en' => now()->subDay(),
                'resumen_reporte' => 'Vistas base y navegación listas; integración de formularios en curso.',
            ],
            [
                'titulo' => 'Pruebas y Aseguramiento de Calidad (QA)',
                'responsable_id' => $qaTester->id,
                'perfil_profesional_id' => $perfiles['QA'],
                'peso_porcentaje' => 15.00,
                'horas_estimadas' => 20.00,
                'avance_reportado' => 0.00,
                'avance_validado' => 0.00,
                'fecha_inicio_programada' => '2027-01-20',
                'fecha_fin_programada' => '2027-02-12',
                'fecha_inicio_real' => null,
                'fecha_fin_real' => null,
                'estado' => 'pendiente',
                'requiere_aprobacion_cliente' => true,
                'estado_aprobacion_cliente' => 'pendiente',
                'resumen_reporte' => null,
            ],
        ];

        $entregables = [];
        foreach ($datosEntregables as $datos) {
            $entregables[$datos['titulo']] = Entregable::firstOrCreate(
                [
                    'proyecto_id' => $proyecto->id,
                    'titulo' => $datos['titulo'],
                ],
                [
                    'tipo' => 'entregable',
                    'descripcion' => 'Entregable principal del proyecto: ' . $datos['titulo'],
                    'criterios_aceptacion' => 'Cumplir especificación técnica y contar con evidencia verificable.',
                    ...$datos,
                ]
            );
        }

        // Revisión y evidencia de ejemplo en UI/UX
        $entregableUiUx = $entregables['Diseño UI/UX'];
        RevisionEntregable::firstOrCreate(
            [
                'entregable_id' => $entregableUiUx->id,
                'revisor_id' => $pm->id,
                'etapa_revision' => 'validacion_interna',
            ],
            [
                'decision' => 'aprobado',
                'avance_validado_asignado' => 100.00,
                'comentarios' => 'Prototipos revisados y validados internamente.',
            ]
        );

        Evidencia::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'evidenciable_type' => Entregable::class,
                'evidenciable_id' => $entregableUiUx->id,
                'titulo' => 'Prototipos Figma v1.0',
            ],
            [
                'tipo_evidencia' => 'enlace',
                'descripcion' => 'Enlace de referencia al prototipo aprobado.',
                'url_externa' => 'https://example.com/prototipos/ui-ux-v1',
                'subido_por' => $devFrontend->id,
            ]
        );

        // Registro de horas trabajadas de ejemplo
        RegistroHoras::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'entregable_id' => $entregables['Desarrollo Backend (API Laravel)']->id,
                'usuario_id' => $devBackend->id,
                'fecha_trabajo' => '2026-12-01',
            ],
            [
                'perfil_profesional_id' => $perfiles['BACKEND'],
                'horas_trabajadas' => 6.50,
                'descripcion_actividad' => 'Implementación de migraciones base y modelos Eloquent.',
                'referencia_evidencia' => 'PR #12 - esquema-base-datos',
                'estado_aprobacion' => 'aprobado',
                'revisado_por' => $pm->id,
                'revisado_en' => now(),
                'comentarios_revision' => 'Horas validadas contra PR #12.',
            ]
        );

        // 5. Presupuesto v1 original autorizado ($80,000.00 MXN, ejemplo de la sección 10 del documento)
        $presupuestoV1 = Presupuesto::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'numero_version' => 1,
            ],
            [
                'es_original' => true,
                'es_vigente' => true,
                'estado' => 'autorizado',
                'moneda' => 'MXN',
                'total_mano_obra' => 54800.00,
                'total_costos_directos' => 59800.00,
                'total_costos_indirectos' => 3000.00,
                'total_cargos_adicionales' => 0.00,
                'monto_contingencias' => 1768.97,
                'costo_total_estimado' => 64568.97,
                'modo_precio' => 'recargo_sobre_costo',
                'porcentaje_margen' => 6.81,
                'monto_margen' => 4396.55,
                'subtotal_antes_impuestos' => 68965.52,
                'tratamiento_fiscal' => 'IVA 16%',
                'porcentaje_impuestos' => 16.00,
                'monto_impuestos' => 11034.48,
                'precio_total_propuesta' => 80000.00,
                'supuestos' => 'Presupuesto original autorizado. Precios expresados en MXN con IVA desglosado.',
                'desglose_formulas' => [
                    'mano_de_obra' => 'suma(horas_estimadas * tarifa_hora)',
                    'costo_total_estimado' => 'costos_directos + costos_indirectos + contingencias',
                    'precio_total' => 'subtotal_antes_impuestos + impuestos',
                ],
                'creado_por' => $pm->id,
                'autorizado_por' => $cliente->id,
                'autorizado_en' => now()->subDays(15),
            ]
        );

        // Partidas de mano de obra congeladas en v1 (total: $54,800.00)
        $partidasManoObra = [
            ['UI_UX', 30.00, 380.00, 11400.00],
            ['BACKEND', 50.00, 420.00, 21000.00],
            ['FRONTEND', 40.00, 400.00, 16000.00],
            ['QA', 20.00, 320.00, 6400.00],
        ];
        foreach ($partidasManoObra as [$codigo, $horas, $tarifa, $total]) {
            PartidaManoObraPresupuesto::firstOrCreate(
                [
                    'presupuesto_id' => $presupuestoV1->id,
                    'perfil_profesional_id' => $perfiles[$codigo],
                ],
                [
                    'tarifa_referencia_id' => $registrosTarifas[$codigo]->id,
                    'horas_estimadas' => $horas,
                    'tarifa_hora_aplicada' => $tarifa,
                    'moneda_original' => 'MXN',
                    'tipo_cambio' => 1.000000,
                    'fuente_tarifa_respaldo' => $registrosTarifas[$codigo]->fuente,
                    'fecha_consulta_tarifa_respaldo' => $registrosTarifas[$codigo]->fecha_consulta,
                    'total_convertido' => $total,
                ]
            );
        }

        // Partidas de infraestructura, licencias e indirectos en v1
        $partidaInfra = PartidaCostoPresupuesto::firstOrCreate(
            [
                'presupuesto_id' => $presupuestoV1->id,
                'concepto' => 'Servidor VPS y dominio (3 meses)',
            ],
            [
                'categoria' => 'infraestructura',
                'tipo_calculo' => 'fijo',
                'descripcion' => 'Entorno de pruebas y producción inicial.',
                'cantidad' => 1.00,
                'precio_unitario' => 3500.00,
                'moneda_original' => 'MXN',
                'importe_original' => 3500.00,
                'tipo_cambio' => 1.000000,
                'total_convertido' => 3500.00,
            ]
        );

        PartidaCostoPresupuesto::firstOrCreate(
            [
                'presupuesto_id' => $presupuestoV1->id,
                'concepto' => 'Licencias de herramientas de diseño y gestión',
            ],
            [
                'categoria' => 'licencias',
                'tipo_calculo' => 'fijo',
                'cantidad' => 1.00,
                'precio_unitario' => 1500.00,
                'moneda_original' => 'MXN',
                'importe_original' => 1500.00,
                'tipo_cambio' => 1.000000,
                'total_convertido' => 1500.00,
            ]
        );

        PartidaCostoPresupuesto::firstOrCreate(
            [
                'presupuesto_id' => $presupuestoV1->id,
                'concepto' => 'Soporte administrativo y servicios generales',
            ],
            [
                'categoria' => 'costo_indirecto',
                'tipo_calculo' => 'fijo',
                'criterio_asignacion' => 'Prorrateo fijo por duración de 3 meses del proyecto',
                'cantidad' => 3.00,
                'precio_unitario' => 1000.00,
                'moneda_original' => 'MXN',
                'importe_original' => 3000.00,
                'tipo_cambio' => 1.000000,
                'total_convertido' => 3000.00,
            ]
        );

        // Condiciones de pago del presupuesto v1
        CondicionPagoPresupuesto::firstOrCreate(
            [
                'presupuesto_id' => $presupuestoV1->id,
                'tipo_pago' => 'anticipo',
            ],
            [
                'descripcion' => 'Anticipo al inicio del proyecto (40%)',
                'porcentaje' => 40.00,
                'importe' => 32000.00,
                'fecha_vencimiento' => '2026-11-15',
                'condiciones' => 'Contra autorización del presupuesto inicial.',
                'estado' => 'pagado',
                'importe_facturado' => 32000.00,
                'importe_pagado' => 32000.00,
                'fecha_pago' => '2026-11-16',
            ]
        );

        CondicionPagoPresupuesto::firstOrCreate(
            [
                'presupuesto_id' => $presupuestoV1->id,
                'tipo_pago' => 'finiquito',
            ],
            [
                'descripcion' => 'Pago final contra cierre y aprobación de entregables (60%)',
                'porcentaje' => 60.00,
                'importe' => 48000.00,
                'fecha_vencimiento' => '2027-02-15',
                'condiciones' => 'Contra acta de cierre firmada por el cliente.',
                'estado' => 'pendiente',
            ]
        );

        // Gasto real ejecutado de ejemplo
        GastoEjecutado::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'concepto' => 'Contratación inicial de servidor VPS',
            ],
            [
                'partida_costo_presupuesto_id' => $partidaInfra->id,
                'categoria' => 'infraestructura',
                'etapa' => 'pagado',
                'proveedor' => 'Proveedor Cloud Demo',
                'moneda_original' => 'MXN',
                'importe_original' => 3200.00,
                'tipo_cambio' => 1.000000,
                'importe_convertido' => 3200.00,
                'fecha_gasto' => '2026-11-18',
                'registrado_por' => $pm->id,
                'notas' => 'Gasto ejecutado dentro del importe presupuestado.',
            ]
        );

        // 6. Solicitud de modificación de ejemplo (+$8,000 infraestructura adicional, pendiente de cliente)
        $solicitud = SolicitudModificacion::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'folio' => 'MOD-001',
            ],
            [
                'presupuesto_base_id' => $presupuestoV1->id,
                'tipo_cambio' => 'presupuesto',
                'titulo' => 'Contratación de infraestructura adicional de alta disponibilidad',
                'descripcion' => 'Durante la ejecución se identificó la necesidad de un nodo adicional de respaldo para continuar con el proyecto.',
                'justificacion' => 'Requisito operativo para pruebas de carga y continuidad del servicio.',
                'impacto_tecnico' => 'Requiere configurar replicación y almacenamiento dedicado.',
                'impacto_dias_calendario' => 3,
                'nueva_fecha_fin_propuesta' => '2027-02-18',
                'impacto_economico' => 8000.00,
                'cambios_propuestos' => [
                    'nueva_partida_costo' => [
                        'categoria' => 'infraestructura',
                        'concepto' => 'Infraestructura adicional de alta disponibilidad',
                        'importe' => 8000.00,
                    ],
                    'precio_total_proyectado' => 88000.00,
                ],
                'solicitado_por' => $pm->id,
                'responsable_id' => $pm->id,
                'requiere_aprobacion_cliente' => true,
                'estado' => 'pendiente_cliente',
                'revisado_pm_por' => $pm->id,
                'revisado_pm_en' => now()->subDay(),
                'comentarios_pm' => 'Validado técnicamente; se envía al cliente para autorización.',
            ]
        );

        // 7. Registros iniciales en bitácora de auditoría
        BitacoraAuditoria::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'accion' => 'presupuesto.autorizado',
                'auditable_type' => Presupuesto::class,
                'auditable_id' => $presupuestoV1->id,
            ],
            [
                'usuario_id' => $pm->id,
                'valores_anteriores' => ['estado' => 'borrador'],
                'valores_nuevos' => ['estado' => 'autorizado', 'numero_version' => 1, 'precio_total_propuesta' => 80000.00],
                'motivo' => 'Autorización del presupuesto original del proyecto.',
                'autorizado_por' => $cliente->id,
            ]
        );

        BitacoraAuditoria::firstOrCreate(
            [
                'proyecto_id' => $proyecto->id,
                'accion' => 'solicitud_modificacion.enviada',
                'auditable_type' => SolicitudModificacion::class,
                'auditable_id' => $solicitud->id,
            ],
            [
                'usuario_id' => $pm->id,
                'valores_nuevos' => ['folio' => 'MOD-001', 'impacto_economico' => 8000.00, 'estado' => 'pendiente_cliente'],
                'motivo' => 'Solicitud enviada a revisión del cliente; presupuesto v1 permanece vigente sin cambios.',
            ]
        );
    }
}
