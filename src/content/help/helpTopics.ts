export interface HelpTopic {
  id: string;
  category: string;
  title: string;
  keywords: string[];
  file: string;
}

// Índice de temas de la sección de Ayuda. Se va completando de a un flujo por vez.
// `category` reutiliza los mismos nombres de grupo que ya existen en el menú lateral
// (ver menuGroups en src/app/dashboard/layout.tsx) para que la Ayuda se organice igual
// que el resto de la app.
export const HELP_TOPICS: HelpTopic[] = [
  {
    // Categoría propia, mismo criterio que "Flota" y "Documentación": la pantalla de inicio es
    // transversal — junta avisos de Clientes, Personal, Pañol y Documentación — así que no cuelga
    // de ningún grupo del menú.
    id: 'tablero-avisos',
    category: 'Inicio',
    title: 'Avisos del inicio y campanita de notificaciones',
    keywords: [
      'aviso', 'avisos', 'tablero', 'inicio', 'pantalla principal', 'pantalla de inicio',
      'marcar como visto', 'visto', 'vistos', 'ojito', 'pendiente', 'pendientes', 'contador',
      'contadores', 'notificacion', 'notificación', 'notificaciones', 'campanita', 'campana',
      'alerta', 'alertas', 'ocultar', 'volver a mostrar', 'resumen', 'leido', 'leído', 'sin leer',
      'no leidas', 'no leídas', 'marcar todas', 'historial', 'push', 'celular', 'badge',
      'numerito', 'novedades', 'adicionales para presupuestar', 'adicional finalizado', 'presupuestos esperando respuesta',
    ],
    file: 'tablero-avisos.md',
  },
  {
    // Misma categoría que los avisos del inicio: las notas son personales y transversales, no
    // cuelgan de ningún grupo del menú.
    id: 'notas-rapidas',
    category: 'Inicio',
    title: 'Notas rápidas',
    keywords: [
      'nota', 'notas', 'nota rapida', 'nota rápida', 'notas rapidas', 'notas rápidas', 'pendiente',
      'pendientes', 'recordatorio', 'recordatorios', 'idea', 'ideas', 'anotar', 'apuntar',
      'vencimiento', 'tachar', 'completar', 'completada', 'completadas', 'deshacer', 'eliminar',
      'boton flotante', 'botón flotante', 'lapiz', 'lápiz', 'alt n', 'bloc de notas', 'to do',
    ],
    file: 'notas-rapidas.md',
  },
  {
    // Misma categoría que los avisos del inicio y las notas: el panel de filtros y el switch
    // "Ver terminados"/"Ver inactivos" son transversales a casi todos los listados, no cuelgan
    // de ningún grupo del menú (ver FLOWS.md §52).
    id: 'listados-filtros',
    category: 'Inicio',
    title: 'Filtros de los listados',
    keywords: [
      'filtro', 'filtros', 'panel de filtros', 'buscar', 'busqueda', 'búsqueda',
      'limpiar filtros', 'ver terminados', 'ver inactivos', 'ver anuladas', 'mostrar resueltos',
      'terminado', 'terminados', 'cancelado', 'rechazado', 'completado', 'inactivo', 'anulado',
      'no aparece', 'desapareció', 'desaparecio', 'donde esta', 'dónde está',
    ],
    file: 'listados-filtros.md',
  },
  {
    // Transversal igual que los filtros: lo usan casi todos los módulos que tienen archivos
    // adjuntos, no cuelga de ningún grupo del menú (ver FLOWS.md §54).
    id: 'ver-documentos',
    category: 'Inicio',
    title: 'Ver y descargar documentos',
    keywords: [
      'documento', 'documentos', 'archivo', 'archivos', 'adjunto', 'adjuntos', 'ver archivo',
      'abrir', 'abrir documento', 'visor', 'vista previa', 'previsualizar', 'descargar', 'descarga',
      'se descarga', 'pdf', 'word', 'doc', 'docx', 'excel', 'xls', 'xlsx', 'imagen', 'foto',
      'comprobante', 'carnet', 'btb', 'permiso de planta', 'pedido original', 'no se ve',
    ],
    file: 'ver-documentos.md',
  },
  {
    id: 'crear-oca',
    category: 'Gestión de Clientes',
    title: 'Creación de OCAs (Remitos)',
    keywords: [
      'oca', 'remito', 'remitos', 'presentar', 'aprobar', 'rechazar', 'anular',
      'corregir', 'horas hombre', 'horas grua', 'horas grúa', 'supervisor',
      'precio de materiales', 'margen materiales', 'materiales de la oca', 'presupuesto de oca',
    ],
    file: 'crear-oca.md',
  },
  {
    id: 'carga-horas',
    category: 'Personal',
    title: 'Carga de Horas',
    keywords: [
      'horas', 'carga de horas', 'jornada', 'ingreso', 'egreso', 'llegada tarde',
      'recargo', 'feriado', 'aprobar', 'anular', 'pep', 'concepto', 'mensualizado',
      'quincena', 'supervisor', 'grua', 'grúa',
      'cargar horas', 'horas manuales', 'carga manual', 'carga manual de horas', 'horas sin empleado',
      'bolsa de horas', 'proyecto', 'adicional', 'adicionales',
    ],
    file: 'carga-horas.md',
  },
  {
    id: 'presentismo',
    category: 'Personal',
    title: 'Presentismo, faltas y licencias',
    keywords: [
      'presentismo', 'asistencia', 'asistencias', 'falta', 'faltas', 'ausencia', 'ausente', 'injustificada',
      'justificada', 'certificado', 'justificativo', 'llegada tarde', 'llego tarde', 'llegó tarde', 'tardanza',
      'parcial', 'descuento', 'licencia', 'licencia especial', 'matrimonio', 'fallecimiento', 'nacimiento',
      'examen', 'quincena cerrada', 'eliminar falta', 'borrar falta',
    ],
    file: 'presentismo.md',
  },
  {
    id: 'vacaciones',
    category: 'Personal',
    title: 'Días de vacaciones y saldo',
    keywords: [
      'vacaciones', 'vacacion', 'vacación', 'saldo', 'saldo de vacaciones', 'dias de vacaciones',
      'días de vacaciones', 'correspondientes', 'corresponden', 'antiguedad', 'antigüedad',
      'proporcional', '14 dias', '14 días', '1 dia cada 20', 'empleado nuevo', 'ingreso',
      'semana laboral', 'lunes a sabado', 'lunes a sábado', 'lunes a viernes', 'sobre-escribir',
      'licencia', 'licencias', 'lct', 'art 150', 'art 151', 'art 153',
    ],
    file: 'vacaciones.md',
  },
  {
    id: 'postulantes',
    category: 'Personal',
    title: 'Postulantes: cargar a quien se presenta a trabajar',
    keywords: [
      'postulante', 'postulantes', 'postulacion', 'postulación', 'postulaciones', 'candidato',
      'candidatos', 'cv', 'curriculum', 'currículum', 'curriculum vitae', 'trabajar', 'trabaja con nosotros',
      'trabajá con nosotros', 'busqueda laboral', 'búsqueda laboral', 'selección', 'seleccion', 'reclutamiento',
      'entrevista', 'oferta', 'rechazar', 'rechazada', 'retirada', 'reabrir', 'etapa', 'etapas', 'duplicado',
      'duplicados', 'ex empleado', 'ex-empleado', 'exempleado', 'reingreso', 'dni', 'cuil', 'oficio', 'archivo',
      'archivos', 'pdf', 'carta de presentacion', 'texto de privacidad', 'politica de privacidad', 'política de privacidad', 'consentimiento', 'version', 'versión', 'configuracion', 'configuración', 'dar de alta', 'alta de empleado', 'contratar', 'contratada', 'contratacion', 'contratación', 'convertir', 'postulacion de origen', 'postulación de origen', 'agendar', 'agenda', 'reprogramar', 'puntaje', 'estrellas', 'recomendacion', 'recomendación', 'devolucion', 'devolución', 'no vino', 'whatsapp', 'entrevistador', 'entrevistadores', 'formulario', 'pagina web', 'página web', 'web', 'consentimiento', 'spam', 'reenvio', 'reenvío', 'privacidad', 'datos personales', 'eliminar', 'ver terminados',
    ],
    file: 'postulantes.md',
  },
  {
    id: 'epp',
    category: 'Personal',
    title: 'Entrega de EPP, vencimientos y talles',
    keywords: [
      'epp', 'elemento de proteccion', 'elemento de protección', 'entrega', 'vencimiento',
      'renovacion', 'renovación', 'talle', 'botin', 'botín', 'pantalon', 'pantalón', 'guantes',
      'catalogo', 'catálogo', 'vida util', 'vida útil', 'casco',
    ],
    file: 'epp.md',
  },
  {
    id: 'liquidaciones',
    category: 'Contabilidad',
    title: 'Liquidaciones',
    keywords: [
      'liquidacion', 'liquidación', 'quincena', 'sueldo', 'jornalizado', 'mensualizado',
      'confirmar', 'pagar', 'adelanto', 'prestamo', 'préstamo', 'retroactivo', 'pep',
      'cerrar', 'cerrar quincena', 'dolares', 'dólares', 'dolar', 'dólar', 'usd',
      'cotizacion', 'cotización', 'tipo de cambio', 'bna',
      'cancelado', 'rechazado', 'terminado', 'terminados', 'ver terminados', 'no aparece',
    ],
    file: 'liquidaciones.md',
  },
  {
    id: 'prestamos',
    category: 'Contabilidad',
    title: 'Préstamos y cuotas',
    keywords: [
      'prestamo', 'préstamo', 'prestamos', 'préstamos', 'cuota', 'cuotas', 'quincenal',
      'quincenales', 'mensual', 'mensuales', 'interes', 'interés', 'frecuencia', 'aprobar',
      'marcar como pagado', 'entrega', 'liquidar', 'baja', 'renuncia', 'despido', 'atrasada',
      'atrasadas', 'mensualizado', 'amortizacion', 'amortización', 'a discrecion', 'a discreción',
      'reprogramar', 'reprogramacion', 'reprogramación', 'cancelar', 'cancelacion', 'cancelación',
      'dolares', 'dólares', 'dolar', 'dólar', 'usd', 'cotizacion', 'cotización',
      'tipo de cambio', 'bna', 'cotizacion de entrega', 'cotización de entrega',
      'cancelado', 'terminado', 'terminados', 'ver terminados', 'no aparece', 'desapareció',
      'filtro', 'filtros',
    ],
    file: 'prestamos.md',
  },
  {
    id: 'egresos',
    category: 'Personal',
    title: 'Egresos de empleados (renuncia, despido, mutuo acuerdo)',
    keywords: [
      'baja', 'dar de baja', 'egreso', 'egresos', 'renuncia', 'despido', 'despedir', 'telegrama',
      'carta documento', 'indemnizacion', 'indemnización', 'preaviso', 'liquidacion final',
      'liquidación final', 'acuerdo', 'cuotas', 'seclo', 'art 80', 'art. 80', 'certificado de trabajo',
      'mutuo acuerdo', 'retiro voluntario', 'inactivo', 'legajo', 'anular',
    ],
    file: 'egresos.md',
  },
  {
    id: 'herramientas-reparacion',
    category: 'Pañol',
    title: 'Reparación de Herramientas',
    keywords: [
      'herramienta', 'herramientas', 'reparacion', 'reparación', 'responsable',
      'devolucion', 'devolución', 'pañol', 'aviso', 'notificacion', 'notificación',
    ],
    file: 'herramientas-reparacion.md',
  },
  {
    id: 'herramientas',
    category: 'Pañol',
    title: 'Herramientas',
    keywords: [
      'herramienta', 'herramientas', 'pañol', 'alta', 'tipo de herramienta', 'estado',
      'disponible', 'reservada', 'entregada', 'en reparacion', 'en reparación', 'de baja',
      'extraviada', 'qr', 'codigo', 'código', 'etiqueta',
      'terminado', 'terminados', 'ver terminados', 'no aparece',
    ],
    file: 'herramientas.md',
  },
  {
    id: 'asignaciones',
    category: 'Pañol',
    title: 'Asignación de Herramientas y Grúas',
    keywords: [
      'asignacion', 'asignación', 'asignaciones', 'entrega', 'entregar', 'devolucion',
      'devolución', 'devolver', 'reserva', 'reservar', 'responsable', 'condicion',
      'condición', 'completitud', 'grua', 'grúa', 'vehiculo', 'vehículo', 'pañol',
    ],
    file: 'asignaciones.md',
  },
  {
    // Categoría propia a propósito, no coincide con ningún grupo de menú actual: Vehículos hoy
    // vive dentro de "Gestión de Clientes" en el menú, pero va a crecer como módulo
    // independiente de gestión de flota, así que se documenta aparte desde ya.
    id: 'flota',
    category: 'Flota',
    title: 'Grúas y Flota',
    keywords: [
      'grua', 'grúa', 'vehiculo', 'vehículo', 'flota', 'camion', 'camión', 'patente',
      'dominio', 'vtv', 'seguro', 'legajo', 'habilitado para carga de horas',
      'de baja', 'terminado', 'terminados', 'ver terminados', 'no aparece',
    ],
    file: 'flota.md',
  },
  {
    id: 'clientes',
    category: 'Gestión de Clientes',
    title: 'Clientes',
    keywords: [
      'cliente', 'clientes', 'razon social', 'razón social', 'activar', 'desactivar',
      'supervisor', 'supervisores', 'tarifa', 'tarifas por rubro', 'contacto', 'obra',
      'administracion', 'administración',
    ],
    file: 'clientes.md',
  },
  {
    id: 'plantas',
    category: 'Gestión de Clientes',
    title: 'Plantas',
    keywords: [
      'planta', 'plantas', 'requisitos', 'habilitaciones', 'documentos', 'vencimiento',
      'direccion', 'dirección',
    ],
    file: 'plantas.md',
  },
  {
    id: 'proyectos',
    category: 'Gestión de Clientes',
    title: 'Proyectos',
    keywords: [
      'vehiculos utilizados', 'vehículos utilizados', 'grua utilizada', 'grúa utilizada', 'horas de grua', 'horas de grúa',
      'proyecto', 'proyectos', 'subproyecto', 'subproyectos', 'supervisor', 'supervisores',
      'presupuesto', 'obra', 'completado', 'cancelado', 'terminado', 'terminados',
      'ver terminados', 'no aparece',
      'horas', 'carga de horas', 'cargar horas', 'horas manuales', 'hora manual', 'carga manual',
      'carga manual de horas', 'horas sin empleado', 'horas por rubro', 'rubro', 'bolsa de horas', 'no suma al total', 'horas de grúa', 'horas de grua', 'barra de horas', 'horas al 50', 'horas al 100', 'simples',
      'horas consumidas', 'consumido', 'estimar horas', 'estimacion', 'estimación',
      'cuanto llevo', 'cuánto llevó', 'anular horas', 'adicionales',
    ],
    file: 'proyectos.md',
  },
  {
    id: 'consultas-web',
    category: 'Gestión de Clientes',
    title: 'Consultas web',
    keywords: [
      'consulta', 'consultas', 'consultas web', 'formulario', 'formulario de contacto', 'contacto',
      'contactanos', 'contactános', 'pagina web', 'página web', 'landing', 'sitio', 'web',
      'visitante', 'mensaje', 'mensajes', 'motivo', 'pedido de presupuesto', 'proveedores',
      'tomar consulta', 'cerrar consulta', 'nueva', 'en curso', 'cerrada', 'notas internas',
      'whatsapp', 'llamar', 'email', 'mail', 'correo', 'no llega', 'no me llega', 'aviso',
      'campanita', 'notificacion', 'notificación', 'spam', 'bot', 'limite', 'límite',
    ],
    file: 'consultas-web.md',
  },
  {
    // Categoría "Web": el grupo del menú donde vive esta pantalla (incluye la pestaña Artículos).
    id: 'sitio-web',
    category: 'Web',
    title: 'Sitio web público',
    keywords: [
      'sitio', 'sitio web', 'web', 'pagina web', 'página web', 'landing', 'pie', 'pie de pagina',
      'pie de página', 'footer', 'contacto', 'telefono', 'teléfono', 'telefonos', 'teléfonos', 'whatsapp',
      'instagram', 'facebook', 'redes', 'redes sociales', 'email', 'mail', 'direccion', 'dirección',
      'enlace', 'enlaces', 'link', 'links', 'servicios', 'clientes', 'logo', 'icono', 'ícono', 'iconos',
      'íconos', 'orden', 'ordenar', 'arrastrar', 'ocultar', 'activar', 'desactivar', 'textos', 'seccion',
      'sección', 'secciones', 'configuracion general', 'configuración general', 'cambiar telefono',
      'cambiar teléfono', 'datos de mi empresa', 'cargar para editar', 'valores originales',
      'articulo', 'artículo', 'articulos', 'artículos', 'obra', 'obras', 'nuestro trabajo', 'imagen', 'imagenes', 'imágenes', 'foto', 'fotos',
      'mapa', 'ubicacion', 'ubicación', 'como llegar', 'cómo llegar',
    ],
    file: 'sitio-web.md',
  },
  {
    id: 'pedidos-cotizacion',
    category: 'Gestión de Clientes',
    title: 'Pedidos de Cotización',
    keywords: [
      'pedido de cotizacion', 'pedido de cotización', 'pedidos de cotizacion',
      'pedidos de cotización', 'pc', 'cotizacion', 'cotización', 'vencimiento',
      'presentacion', 'presentación', 'asignar', 'asignacion', 'asignación', 'responsable',
      'responsables', 'reasignar', 'gerencia', 'gerente', 'margen', 'margenes', 'márgenes',
      'validar', 'validacion', 'validación', 'aviso', 'avisos', 'notificacion', 'notificación',
      'notificaciones', 'push', 'celular', 'telefono', 'teléfono', 'iphone', 'android',
      'pantalla de inicio', 'activar notificaciones',
      'cancelar', 'cancelado', 'flujo', 'circuito', 'diagrama', 'estados', 'proyecto',
      'entregar', 'aprobar', 'rechazar', 'cotizado',
      'comentario', 'comentarios', 'linea de tiempo', 'línea de tiempo', 'historial', 'ver',
      'terminado', 'terminados', 'ver terminados', 'no aparece',
    ],
    file: 'pedidos-cotizacion.md',
  },
  {
    id: 'adicionales',
    category: 'Gestión de Clientes',
    title: 'Adicionales',
    keywords: [
      'vehiculos utilizados', 'vehículos utilizados', 'grua utilizada', 'grúa utilizada', 'horas de grua', 'horas de grúa',
      'adicional', 'adicionales', 'urgente', 'urgencia', 'proyecto padre', 'padre', 'subproyecto',
      'codigo', 'código', 'a-2026', 'materiales', 'presupuesto rechazado', 'rechazo',
      'nuevo presupuesto', 'historial de presupuestos', 'sin pedido de cotizacion',
      'sin pedido de cotización', 'finalizar', 'finalización', 'finalizacion', 'terminado',
      'responsable', 'notificar', 'notificar finalización', 'completado', 'cancelado',
      'ver terminados', 'no aparece',
      'horas', 'carga de horas', 'cargar horas', 'horas adicionales', 'horas manuales', 'hora manual',
      'carga manual', 'carga manual de horas', 'horas sin empleado', 'bolsa de horas', 'rubro',
      'horas consumidas', 'consumido', 'estimar horas', 'estimacion', 'estimación', 'anular horas',
    ],
    file: 'adicionales.md',
  },
  {
    id: 'seguimiento',
    category: 'Gestión de Clientes',
    title: 'Seguimiento de proyectos y adicionales',
    keywords: [
      'seguimiento', 'nota', 'notas', 'bitacora', 'bitácora', 'registro', 'fotos', 'foto',
      'celular', 'obra', 'proyecto', 'adicional', 'se compro', 'se compró', 'trabajo realizado',
    ],
    file: 'seguimiento.md',
  },
  {
    id: 'presupuestos',
    category: 'Gestión de Clientes',
    title: 'Presupuestos',
    keywords: [
      'presupuesto', 'presupuestos', 'cotizacion', 'cotización', 'mano de obra', 'materiales',
      'importar excel', 'bonificacion', 'bonificación', 'descuento', 'aprobar', 'rechazar',
      'enviar', 'duplicar', 'generar proyecto', 'rubro', 'margen', 'costo', 'proveedor',
      'descargar excel', 'exportar', 'edicion simultanea', 'edición simultánea', 'conflicto',
      'esta editando', 'guardó cambios', 'recargar', 'historial', 'quien modifico',
      'quién modificó', 'cambios', 'auditoria', 'auditoría', 'precio desactualizado',
      'antigüedad del precio', 'antiguedad del precio', 'precio viejo', 'seguimiento',
      'respuesta del cliente', 'esperando aprobación', 'esperando aprobacion', 'esperando respuesta',
      'terminado', 'terminados', 'ver terminados', 'no aparece',
      'documento firmado', 'documentos firmados', 'subir documento firmado', 'aprobar', 'varios documentos', 'documentos del presupuesto', 'enviado al cliente', 'firmado por el cliente', 'subir archivos', 'clip',
      'anticipo', 'porcentaje de anticipo', 'actualizacion', 'actualización', 'actualizacion de precios', 'actualización de precios', 'ipc', 'uocra', 'dolar', 'dólar',
      'condiciones comerciales', 'condiciones comerciales propuestas', 'sin actualizacion', 'sin actualización', 'no definido',
      'descripcion', 'descripción', 'descripcion con formato', 'descripción con formato', 'editor', 'negrita', 'cursiva', 'listas', 'viñetas', 'titulos', 'títulos',
    ],
    file: 'presupuestos.md',
  },
  {
    id: 'facturacion',
    category: 'Facturación',
    title: 'Facturación',
    keywords: [
      'factura', 'facturas', 'facturar', 'facturacion', 'facturación', 'iva', 'alicuota', 'alícuota',
      'saldo', 'por facturar', 'cobro', 'cobrada', 'cobranza', 'anular', 'corregir', 'sin factura',
      'factura libre', 'cuit', 'arca', 'afip', 'anticipo', 'avance', 'mano de obra', 'materiales',
      'punto de venta', 'comprobante', 'pdf', 'anulada', 'ver terminados', 'no aparece',
      'emitir', 'emitir factura', 'emitir por arca', 'borrador', 'cae', 'autorizando', 'verificar en arca',
      'rechazada', 'descartar', 'homologacion', 'homologación', 'prueba', 'factura a', 'fce', 'cotizacion',
      'cotización', 'dolares', 'dólares', 'concepto', 'periodo facturado', 'período facturado', 'observaciones',
      'condicion de iva', 'condición de iva', 'nota de credito', 'nota de crédito', 'cargar una ya emitida',
      'nota de debito', 'nota de débito', 'nc', 'nd', 'acreditar', 'acreditada', 'anulacion total', 'anulación total', 'devolucion', 'devolución',
      'comprobante asociado', 'diferencia de cambio', 'intereses',
      'varios presupuestos', 'varias oc', 'nueva factura', 'factura compartida', 'referencia comercial',
      'factura libre arca', 'cliente ocasional', 'venta de vehiculo', 'venta de vehículo', 'comprador ocasional',
      'facturar oca', 'facturar ocas', 'ocas por facturar', 'oca facturada', 'hora hombre', 'remito de horas', 'horas de grua', 'horas de grúa',
      'diferencia de cambio', 'nota por diferencia de cambio', 'dolar', 'dólar', 'cotizacion nueva', 'cotización nueva', 'ipc indec', 'calcular ipc',
      'avance real', 'avance real de obra', 'certificado', 'certificado de avance', 'facturado mayor al avance', 'avance de obra',
      'ajuste', 'ajustes', 'ajuste de precio', 'crear ajuste', 'ipc', 'uocra', 'tipos de actualizacion', 'tipos de actualización', 'tipo de actualizacion', 'tipo de actualización',
      'agregar tipo de actualizacion', 'agregar tipo de actualización', 'actualizacion', 'actualización', 'indice de ajuste', 'índice de ajuste', 'configuracion general', 'configuración general', 'factura de ajuste', 'actualizacion de precio', 'actualización de precio',
      'seguimiento de fce', 'aceptación', 'aceptacion', 'aceptada', 'aceptada tácitamente', 'tácita', 'tacita', 'rechazada por el cliente', 'wsfecred', 'sincronizar', 'sincronizar con arca',
      'condiciones distintas a la oc', 'condiciones distintas', 'anticipo', 'cotejo',
      'documentos del presupuesto', 'enviado al cliente', 'firmado por el cliente', 'archivos del presupuesto', 'archivos adjuntos', 'documento firmado', 'documentos firmados', 'firmado por el cliente', 'aprobacion firmada', 'aprobación firmada', 'documento del presupuesto', 'ver archivos del presupuesto', 'total del presupuesto', 'facturar porcentaje del total', 'porcentaje del total', '% del total', 'facturar % del total', 'repartir primero materiales', 'facturar anticipo', 'anticipo del total',
      'adc', 'sca', 'cuenta corriente', 'saldo', 'pestaña fce', 'vence la aceptación', 'nota de crédito de anulación', 'informada al adc',
    ],
    file: 'facturacion.md',
  },
  {
    // Cuelga de "Facturación": OC del cliente, cauciones y documentos del presupuesto (ver FLOWS.md §69).
    id: 'ordenes-de-compra',
    category: 'Facturación',
    title: 'Órdenes de compra y cauciones',
    keywords: [
      'oc', 'orden de compra', 'ordenes de compra', 'órdenes de compra', 'oc del cliente', 'sin oc', 'no lleva oc',
      'presupuesto sin oc', 'posiciones', 'reemplazar oc', 'rechazar oc', 'ajuste de precios', 'ipc', 'uocra',
      'tipos de actualizacion', 'tipos de actualización', 'actualizacion de precios', 'actualización de precios', 'indice de ajuste', 'índice de ajuste', 'dolar', 'dólar',
      'caucion', 'caución', 'seguro de caucion', 'seguro de caución', 'poliza', 'póliza', 'aseguradora',
      'vencimiento de caucion', 'vencimiento de caución', 'anticipo', 'liberada', 'documentos para facturar',
      'adjuntar', 'contrato',
      'anticipo', 'porcentaje de anticipo', 'cotejar', 'cotejo', 'propuesto', 'coincide', 'difiere', 'la oc no lo indica', 'no propuesto', 'condiciones comerciales',
    ],
    file: 'ordenes-de-compra.md',
  },
  {
    // Cuelga de "Facturación": es el emisor de las facturas y la conexión con ARCA (ver FLOWS.md §64).
    id: 'datos-de-mi-empresa',
    category: 'Facturación',
    title: 'Datos de mi empresa y conexión con ARCA',
    keywords: [
      'datos de mi empresa', 'empresa', 'emisor', 'razon social', 'razón social', 'cuit', 'iibb',
      'ingresos brutos', 'inicio de actividades', 'domicilio', 'punto de venta', 'puntos de venta',
      'web service', 'web services', 'comprobantes en linea', 'comprobantes en línea', 'cuenta bancaria',
      'cuentas bancarias', 'cbu', 'alias', 'fce', 'sca', 'adc', 'arca', 'afip', 'homologacion',
      'homologación', 'produccion', 'producción', 'certificado', 'vencimiento del certificado',
      'probar conexion', 'probar conexión', 'validar con arca', 'ticket', 'wsaa', 'configuracion',
      'configuración',
    ],
    file: 'datos-de-mi-empresa.md',
  },
  {
    id: 'materiales',
    category: 'Pañol',
    title: 'Materiales y Proveedores',
    keywords: [
      'material', 'materiales', 'catalogo', 'catálogo', 'proveedor', 'proveedores', 'precio',
      'precios', 'costo', 'costos', 'sin especificar', 'kg x ml', 'kg por metro', 'unidad',
      'importar excel', 'plantilla', 'historial de costos',
    ],
    file: 'materiales.md',
  },
  {
    // Categoría propia a propósito, mismo criterio que "Flota": el sistema de documentos es
    // transversal (Empleados, Vehículos, Inicio), no vive en un único grupo de menú.
    id: 'documentacion',
    category: 'Documentación',
    title: 'Documentación y Vencimientos',
    keywords: [
      'documento', 'documentos', 'vencimiento', 'vencimientos', 'renovar', 'renovacion',
      'renovación', 'resolver', 'categoria de documento', 'categoría de documento', 'legajo',
      'alerta', 'alertas', 'vence', 'vencido', 'habilitacion', 'habilitación',
    ],
    file: 'documentacion.md',
  },
];
