## ¿Qué es un adicional?

Un **adicional** es un **trabajo urgente** que arranca sin pedido de cotización y sin presupuesto
aprobado: no hay tiempo de armar y aprobar un presupuesto antes de empezar. Se empieza a trabajar y a
cargar horas ya, y el presupuesto se presenta después. Es un **proyecto propio**, que puede tener o no
un **proyecto padre**. Se gestiona desde **Gestión de Clientes → Adicionales**.

## Las pestañas del listado

El listado está separado según el punto en que está cada adicional. Cada pestaña muestra cuántos hay:

- **Activos**: el trabajo todavía está en curso. Se quedan acá **hasta que se completan**, aunque su
  presupuesto ya se haya enviado o aprobado (lo ves en la columna **Presupuesto**).
- **Para presupuestar**: el trabajo está **terminado** y falta enviar el presupuesto. También vuelven acá
  los terminados cuyo presupuesto fue **rechazado**.
- **Enviados**: terminados, con el presupuesto enviado y **esperando la respuesta del cliente**.
- **Aprobados**: terminados y con el presupuesto aprobado. Esté o no facturado: eso se ve en **Facturación**.
- **Cancelados**: los que se dieron de baja.

En la ficha de un adicional, el chip del presupuesto y los números de la lista de presupuestos abren la **vista del
presupuesto en una ventana**, sin salir de la ficha. Es de solo lectura; **«Abrir en Presupuestos»** lleva al módulo.

Un adicional **pasa solo** de una pestaña a otra: no hay que marcar nada. Cambia cuando se completa (con
**"Notificar finalización"** o desde **Datos generales**) y cuando su presupuesto se envía, se aprueba o se
rechaza.

La búsqueda y los filtros de **Cliente**, **Proyecto padre** y **Asignados a mí** valen para todas las
pestañas, y los números de cada una se ajustan a lo filtrado. La columna de fecha cambia según la pestaña:
inicio, fin, envío o aprobación.

## Crear un adicional

Con el botón **"Nuevo adicional"** del listado:

- **Nombre*** y **Cliente***.
- **Adicional de** (opcional): el proyecto padre. Viene **vacío**; si lo elegís, el cliente y la planta se
  toman del padre. Solo se ofrecen proyectos del cliente elegido.
- **Planta**, **Descripción**, **Fecha de inicio** (hoy por defecto) y **Moneda** del presupuesto.
- **Asignar a** (opcional): una o varias personas responsables del adicional (por ejemplo, quien va a
  armar su presupuesto o cargar los materiales), con un **comentario** opcional. Es lo mismo que el botón
  **"Asignar"** (ver **Asignar responsables** más abajo), hecho en el alta. Solo aparece si tenés el permiso
  de modificar adicionales.

Otro camino: desde la pestaña **Adicionales** de un proyecto, el botón **"Nuevo Adicional"** abre el
mismo alta con ese proyecto **ya puesto como padre** (es un atajo).

Al crearlo, el sistema genera **en el acto** el **proyecto** (activo, listo para cargar horas) y su
**presupuesto en borrador** (sin líneas, con el mismo nombre y descripción). Desde Presupuestos ya
**no** se crean adicionales: la opción "Es un adicional de…" no existe más para presupuestos nuevos.

## El código: A-AAAA-NNN

Todos los adicionales nuevos reciben un código **A-AAAA-NNN** (por ejemplo **A-2026-001**), con su
propia numeración por año, separada de la de los proyectos (P-…). Cuando tiene padre se ve así:
**A-2026-001 ↳ P-2026-063** — el código principal es el del adicional y, después de la flecha, el del
padre.

**El código no cambia nunca**, aunque después le asignes, cambies o quites el padre: lo que cambia es
solo la relación que se muestra. Los adicionales anteriores a esta función conservan su código
(**P-2026-063.1**) y aparecen igual en este listado.

## Asignar, cambiar o quitar el proyecto padre

En cualquier momento, desde **Datos generales** del adicional. El padre tiene que ser un proyecto
**normal** (no otro adicional), **raíz** y del **mismo cliente**. Las horas ya cargadas se
**consolidan** en el nuevo padre automáticamente (y dejan de sumar en el anterior).

## Cargar horas

Un adicional aparece en **Carga de Horas** como cualquier otro proyecto, con el formato
**A-2026-001 · nombre (adicional de P-2026-063)**. En su ficha, en la sección **Horas**, se ve una barra
**por rubro** con lo consumido (horas de empleados aprobadas + horas manuales, con el desglose debajo) y,
si tenés permiso para ver presupuestos, contra lo presupuestado. Hay accesos para ir a cargar horas o al
proyecto completo.

Las horas que no son de ningún empleado se cargan ahí mismo como **horas manuales**: botón **"Cargar horas
manuales"**, con rubro, horas, fecha y un detalle obligatorio. Descuentan de la bolsa del rubro, pero no
modifican el presupuesto, la liquidación ni las OCAs, y se anulan con motivo (no se editan ni se borran). Todo el
detalle está en el tema **Proyectos**, sección "Horas manuales".

### Vehículos utilizados

Si en esas horas se eligió una **grúa/vehículo**, la ficha del adicional muestra debajo de Horas el bloque **"Vehículos
utilizados"**: cada vehículo con sus horas de uso, días, y primer y último uso. Cuenta solo las horas aprobadas; si no hay
ninguna con vehículo, el bloque no aparece. Cómo se cuentan está explicado en el tema **Proyectos**.

## Cargar materiales

En la sección **Materiales** del adicional se cargan **material, cantidad, unidad, proveedor** y —con
permiso para ver costos— el **costo real** (por unidad). Los materiales **viven en el presupuesto** del adicional.

Con el permiso de costos, cada línea muestra además su **Total** (cantidad × costo real) y, debajo de la
lista, el **Total general** de los materiales. Si hay líneas en pesos y en dólares, el total general se
muestra separado por moneda. Una línea sin costo cargado no suma (se ve "—"). Los totales se recalculan
mientras se edita, antes de guardar.

**No se carga ni se ve el margen ni el precio al cliente**: eso lo define quien arma el presupuesto, y
si ya cargó un margen, **se conserva** al editar cantidades desde acá. Los materiales nuevos nacen con
margen 0.

Desde esa misma sección se puede **crear un material o un proveedor** nuevo al vuelo (con "Agregar…").

## Asignar responsables

Un adicional se puede **asignar** a una o varias personas para que se ocupen de él (armar el presupuesto,
cargar materiales, lo que haga falta). Se hace al crearlo o después, con el botón **"Asignar"** (o
**"Reasignar"** si ya tiene responsables): está en la columna **Acciones** del listado (ícono de persona con
tarjeta) y en el encabezado de la ficha.

- **Quién puede asignar**: quien tiene el permiso de **modificar adicionales**.
- **A quién**: a cualquiera que también pueda modificar adicionales. Así, el responsable se lo puede
  **pasar a otra persona** reasignándolo.
- **Comentario**: opcional, hasta 1000 caracteres. Va en el aviso y queda en el historial.
- **Al confirmar**, la lista nueva **reemplaza** a la anterior (no se suma). A cada responsable le llega una
  notificación (campanita y celular) y le aparece la tarjeta **"Adicionales asignados a vos"** en la
  pantalla de inicio. A quien asigna no le llega aviso aunque se elija a sí mismo.
- **No se puede** asignar un adicional **Completado** (ahí los responsables son gerencia, para cerrar el
  presupuesto: para cambiarlos se usa **"Notificar finalización"**) ni uno **Cancelado**. Para volver a
  asignar uno completado, primero hay que reabrirlo cambiando su estado en **Datos generales**.

Los responsables actuales se ven en la columna **Responsables** del listado (en el celular, una línea en
cada tarjeta) y en el encabezado de la ficha. El listado tiene el filtro **"Asignados a mí"**, que deja en
cada pestaña solo los adicionales de los que sos responsable.

## Historial de asignaciones

La ficha del adicional tiene una sección **Asignaciones** con el ida y vuelta completo, del más nuevo al más
viejo: cada **asignación** y **reasignación** (quién, a quién y con qué comentario), la **finalización
avisada a gerencia**, y los eventos de sus presupuestos (**enviado**, **aprobado**, **rechazado** con su
motivo). No se edita ni se borra: es un registro.

## Seguimiento del adicional

En la ficha del adicional hay una sección **Seguimiento** para ir dejando notas de seguimiento con fecha ("se compró
material para…", "se hizo…"), con fotos opcionales. Es el seguimiento del proyecto del adicional y se puede cargar
desde el celular. Ver el tema **Seguimiento de proyectos y adicionales**.

## Notificar la finalización

Cuando el trabajo del adicional terminó, hay que avisarle a **gerencia** para que cargue los márgenes y
envíe el presupuesto al cliente. Eso se hace con el botón **"Notificar finalización"**: está en la
columna **Acciones** del listado (ícono de bandera) y en el encabezado de la ficha del adicional.

Al confirmar:

- Elegís **a quién avisar**. Solo se ofrece **gerencia** (quienes pueden enviar presupuestos), podés
  elegir **varias personas** y tiene que haber **al menos una**.
- Podés sumar un **comentario** (opcional), por ejemplo "faltan cargar 2 caños". Va en el aviso.
- Gerencia pasa a ser la **responsable** del adicional (reemplaza a quienes lo tenían asignado) y la
  finalización queda en el **historial de asignaciones**, con el comentario y a quién se avisó.
- El adicional pasa a **Completado** y se le pone como fecha de fin la de **hoy** (si no tenía una). Desde
  ese momento **ya no se pueden cargar horas**, y la mano de obra del presupuesto deja de cambiar.
- A cada persona elegida le llega una notificación (campanita y celular) y le aparece la tarjeta
  **"Adicionales para presupuestar"** en la pantalla de inicio. Ver el tema **Avisos del inicio y campanita
  de notificaciones**.
- En la ficha queda escrita la línea **"Finalización notificada el dd/mm a …"**.

El botón se ve con el permiso de modificar adicionales, mientras el adicional **no esté cancelado** y su
presupuesto **siga en borrador**. Si el presupuesto ya se envió, no hay nada que presupuestar y el botón
desaparece.

**Se puede volver a usar** sobre un adicional que ya está Completado: sirve para **cambiar los
responsables**. La lista nueva **reemplaza** a la anterior (no se suma) y se vuelve a avisar a los elegidos.
Con responsables cargados, el ícono del listado cambia de color y su ayuda dice a quién se avisó.

**Cambiar el estado a Completado desde "Datos generales" no avisa a nadie.** Es válido, pero el adicional
queda sin responsables y no aparece en ninguna tarjeta: para avisar a gerencia hay que usar el botón
"Notificar finalización".

## Nombre y descripción compartidos con el presupuesto

Mientras el presupuesto esté en **borrador**, el **nombre** del adicional es el **título** del
presupuesto y la **descripción** es la misma en los dos lugares: editarlos desde cualquiera de los dos
actualiza el otro (también la planta). Cuando el presupuesto se **envía** al cliente queda congelado
—es lo que se le mandó— y el adicional puede seguir editándose sin tocarlo.

## Cuando se envía el presupuesto

Los materiales pasan a **solo lectura** en el adicional (un aviso lo indica). Además, el adicional sale de la
tarjeta **"Adicionales para presupuestar"** de las personas a las que se les había avisado: ya no hay nada
que presupuestar. Quien lo **envía** queda como responsable de conseguir la respuesta del cliente y lo ve
en su tarjeta **"Presupuestos esperando respuesta"** hasta que se carga la aprobación o el rechazo (ver el
tema **Presupuestos**).

## Si el cliente rechaza el presupuesto

- Si el trabajo sigue en curso, el adicional **sigue activo** y las horas continúan. Si ya estaba
  terminado, vuelve a la pestaña **Para presupuestar**.
- En su ficha aparece un aviso con el **número del presupuesto y el motivo** del rechazo.
- Con el botón **"Nuevo presupuesto"** se crea un **borrador nuevo vinculado al mismo adicional**, que
  parte del rechazado (con sus materiales y mano de obra). Los materiales vuelven a ser editables.
- Hay **un solo presupuesto en curso a la vez**: si ya hay uno que no fue rechazado, no se puede crear
  otro (ni duplicarlo desde Presupuestos).
- Los presupuestos rechazados quedan en el **Historial de presupuestos** del adicional, con su número,
  fecha y motivo.
- No se reabre el rechazado a borrador, para no perder la versión que rechazó el cliente.

Si se aprueba el presupuesto nuevo, **no se crea ningún proyecto nuevo**: el adicional ya es el proyecto.

## Eliminar un adicional

Solo se puede si **no tiene horas cargadas** (de empleados ni **horas manuales** activas) y su presupuesto
**sigue en borrador** (no fue enviado). En ese caso se eliminan el adicional y su presupuesto. Si ya tiene
horas o el presupuesto salió de borrador,
la forma de darlo de baja es cambiar su **estado** a "Cancelado".

## Permisos

El acceso al módulo se asigna con los permisos **additionals_***. Alcanza con ellos para crear
adicionales y cargar materiales, sin necesidad de acceso a Presupuestos ni a Proyectos (esos accesos
solo habilitan los enlaces a esas pantallas). Sin el permiso de costos no se ve el costo real ni los totales de materiales.

Los botones **"Notificar finalización"** y **"Asignar"** (y la asignación en el alta) requieren el permiso de
**modificar adicionales** (**additionals_update**). Las listas de personas para elegir no piden ningún permiso
extra. El historial de asignaciones lo ve cualquiera que pueda ver el adicional.

<!-- ref: conmomet-app/src/app/dashboard/additionals/page.tsx, conmomet-app/src/app/dashboard/additionals/[id]/page.tsx, conmomet-app/src/utils/projectCode.ts, conmomet-app/src/components/additionals/NotifyFinishDialog.tsx, conmomet-app/src/components/additionals/AssignAdditionalDialog.tsx, conmomet-app/src/components/common/AssignmentTimeline.tsx, conmomet-app/src/components/common/AdditionalPendingBudgetAlert.tsx, conmomet-app/src/components/common/AdditionalAssignedAlert.tsx, api_conmomet/services/additionalAssignmentService.js, api_conmomet/controllers/additionalController.js, api_conmomet/services/additionalBudgetService.js, api_conmomet/services/budgetMaterialService.js, api_conmomet/services/projectFactory.js, conmomet-app/src/components/projects/ManualHoursPanel.tsx, api_conmomet/controllers/manualHoursController.js, api_conmomet/services/projectHoursService.js, conmomet-app/src/components/projects/VehicleUsageList.tsx, api_conmomet/services/vehicleUsageService.js -->
