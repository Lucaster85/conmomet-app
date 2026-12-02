## Qué muestra la pantalla de inicio

Arriba de todo hay una fila de **contadores**, bajo el título "Tus pendientes". Ahí está, de un
vistazo, cuántas cosas tenés esperándote de cada tipo: pedidos de cotización, vencimientos de
documentación, OCAs a presupuestar, EPP por vencer, herramientas en reparación. Cada contador es
clickeable y te lleva al listado completo de ese módulo. La excepción son los **vencimientos**: la
documentación no tiene un módulo propio (cada documento vive en la ficha de su empleado o
vehículo), así que ese contador es solo informativo. El detalle está en la tarjeta "Alertas de
Vencimientos", y desde ahí se llega a la ficha de cada documento con "Ver detalle".

Debajo aparecen los **avisos con detalle**: una tarjeta por tema, con la lista de los items
concretos y los botones para actuar sobre ellos. En una pantalla de computadora las tarjetas se acomodan **en dos columnas**, cada una
ocupando la mitad del ancho y apiladas sin dejar huecos; en el celular y en pantallas chicas van una debajo de otra.

Entre esos avisos está **Egresos pendientes de confirmar**: lista los egresos que quedaron en **borrador** con la fecha de egreso ya pasada, con el empleado y los días de atraso, y un botón **Ver egreso**. Lo ve quien tenga acceso a egresos (no lleva montos). Desaparece solo cuando se confirma o se anula el egreso.

También está **Cuotas de indemnización vencidas**: lista las cuotas de un acuerdo de pago de un egreso que ya pasaron su fecha de vencimiento sin pagarse, con el empleado, el monto y los días de atraso, y un botón **Ver egreso**. Solo lo ven quienes pueden ver egresos y sueldos. Desaparece solo cuando se paga la cuota.

Otro aviso es **Adicionales asignados a vos**: lista los adicionales **en curso** (borrador, activo o
pausado) de los que sos **responsable**, porque alguien te los asignó (botón **"Asignar"**, ver el tema
**Adicionales**). Cada item muestra el código, el nombre, el cliente, quién te lo asignó y cuándo, y el
**comentario** de la asignación si lo hubo; al tocarlo te lleva a la ficha del adicional. Desaparece cuando el
adicional se reasigna a otra persona, se finaliza o se cancela. Si te lo vuelven a asignar (por ejemplo con un
comentario nuevo), **reaparece** aunque ya lo hubieras marcado como visto.

Otro aviso es **Adicionales para presupuestar**: lista los adicionales cuya finalización alguien te
notificó (botón **"Notificar finalización"**, ver el tema **Adicionales**) y cuyo presupuesto sigue en
borrador. Cada item muestra el código, el nombre, el cliente y hace cuántos días se finalizó, y te lleva a la
ficha del adicional. **Solo lo ves si te eligieron como responsable** y tenés acceso a Adicionales. Desaparece
solo cuando el presupuesto se **envía** al cliente. Si alguien vuelve a notificar la finalización del mismo
adicional (por ejemplo para cambiar los responsables), **reaparece** aunque ya lo hubieras marcado como visto.

También está **Presupuestos esperando respuesta**: lista los presupuestos que **enviaste vos** al cliente y
que todavía no tienen aprobación ni rechazo (el que envía queda como responsable del seguimiento, ver el
tema **Presupuestos**). Cada item muestra el número, el título, el cliente, hace cuántos días se envió y,
si tiene días de vigencia, si **vence en N días** o ya está **vencida** (es solo un dato: aprobar uno
vencido sigue permitido). Los más viejos van primero y al tocar uno se abre el presupuesto, donde están
**Aprobar** y **Rechazar**. Lo ves si tenés acceso a Presupuestos, y desaparece solo cuando se carga la
aprobación o el rechazo, lo cargues vos u otra persona.

Otro aviso es **Consultas web sin atender**: lista lo que escribió un visitante en el formulario de contacto de
la página web y todavía nadie tomó (ver el tema **Consultas web**). Cada item muestra el nombre, el motivo, la
empresa, hace cuántos días llegó y el comienzo del mensaje, y al tocarlo se abre la consulta. Lo ve **todo el
equipo que tenga acceso a Consultas web**, no una sola persona. Desaparece solo cuando alguien la **toma** o la
**cierra**.

También está **Postulaciones nuevas**: lista las postulaciones que todavía nadie miró (etapa *Nueva*), tanto las que
llegaron por **"Trabajá con nosotros"** de la web como las cargadas a mano (ver el tema **Postulantes**). Cada item muestra
el nombre, el origen, el puesto y hace cuántos días llegó, y al tocarlo se abre la ficha. Lo ve **todo el equipo con acceso a
Postulantes**, y desaparece solo cuando la postulación pasa a otra etapa.

Otro aviso es **Entrevistas de hoy y mañana**: las entrevistas a postulantes agendadas para hoy y mañana **donde vos sos
entrevistador** (ver el tema **Postulantes**). A diferencia de las consultas y las postulaciones nuevas, **es personal**.
Incluye las de hoy que ya pasaron y siguen sin resultado, marcadas como *Sin resultado*. Si se reprograma una, reaparece;
desaparece sola al cargar el resultado, cancelarla o marcar que no vino.

Dos avisos más son de **Facturación** (ver el tema **Órdenes de compra y cauciones**): **Presupuestos aprobados sin OC**, con los presupuestos aprobados que no
tienen una OC del cliente vigente ni la marca "No lleva OC" (con botones **Cargar OC** y **No lleva OC**), y **Seguros de caución por vencer**, con las pólizas
vencidas o dentro de su plazo de aviso. Los ve **quien tenga acceso a Facturación**. El primero desaparece solo al cargar la OC o marcar que no lleva; el segundo,
al liberar la caución o renovar su vencimiento.

Otros dos avisos de **Facturación** vienen del seguimiento de las FCE con ARCA (ver el tema **Facturación**, sección "Seguimiento de FCE"):

- **FCE rechazadas por el cliente**: las Facturas de Crédito Electrónica que el cliente rechazó en ARCA y a las que **todavía no se les emitió la nota de crédito de anulación**. Cada item muestra el número, el cliente, el total y los motivos del rechazo, y te lleva a la pestaña **FCE**, donde está el botón para emitir la nota. Desaparece solo al emitirla.
- **FCE para informar al ADC**: las FCE **aceptadas** con la opción **ADC** que todavía no se informaron al agente de depósito colectivo. Es un **recordatorio**: la app no hace ese trámite, se hace por fuera. Desaparece solo cuando la sincronización con ARCA ve la factura como informada (o cancelada totalmente).

Los dos los ve **quien tenga acceso a Facturación** y se arman con lo que ARCA informó en la **última sincronización** (ver "Sincronización automática" en el tema Facturación). No hay aviso de "vence la aceptación": si el cliente no responde, ARCA la da por aceptada.

Solo ves los contadores y los avisos de los temas a los que tenés acceso. Si tu rol no maneja
documentación, por ejemplo, ese aviso no existe para vos.

## Marcar como visto

Antes, si tenías 10 pedidos de cotización asignados, la pantalla de inicio se volvía larguísima y
había que bajar scrolleando para encontrar la novedad. Ahora cada item tiene un **ícono de ojito**
a la derecha: al tocarlo, ese item se guarda como "ya lo vi" y sale del detalle.

Lo importante: **el contador de arriba no baja**. Si tenés 7 pedidos y marcás 6 como vistos, en el
detalle te queda solo el que no viste, pero el contador sigue diciendo **7**. Marcar como visto
ordena la pantalla; no resuelve ni cierra nada.

Si marcás todos, la tarjeta entera desaparece y queda únicamente el contador. La pantalla de
inicio te queda en una línea, y cuando llegue algo nuevo la tarjeta vuelve a aparecer sola con ese
item solo.

Hay dos atajos en cada tarjeta:

- **Marcar todos como vistos** — para limpiar de una.
- **Ver N más sin ver** — las tarjetas muestran hasta 5 items a la vez para no crecer sin
  control; con este botón ves el resto.

## Por qué un item puede volver a aparecer

Marcar como visto **no entierra las novedades**. Si algo importante cambia en un item que ya
habías marcado, vuelve solo al detalle. Por ejemplo:

- Te dejan un **comentario nuevo** en un pedido de cotización, o te lo **devuelven** para
  corregir.
- Un documento pasa de **"por vencer"** a **"vencido"**, o se renueva con otra fecha.
- Una OCA que ya habías visto vuelve a quedar **pendiente de presupuesto** después de un rechazo.

En cambio, un cambio menor (que alguien corrija el título de un pedido, por ejemplo) no lo hace
reaparecer: solo las novedades que te afectan.

## Volver a mostrar todo

En cualquier tarjeta donde hayas marcado cosas como vistas aparecen dos opciones al pie:

- **Mostrar los N vistos** — los despliega ahí mismo, en gris, sin desmarcarlos.
- **Volver a mostrar todo** — borra todas tus marcas de ese aviso y vuelve a mostrarte la lista
  completa como al principio.

## Lo que marcás es solo tuyo

Cada persona tiene sus propias marcas. Si marcás un aviso como visto, tus compañeros lo siguen
viendo en su pantalla de inicio hasta que ellos lo marquen. Nunca estás escondiéndole algo a otro.

## La campanita: qué pasó

Arriba a la derecha, al lado de tu avatar, hay una **campanita**. Es otra cosa distinta de los
avisos del inicio, y conviene tener clara la diferencia:

- Los **avisos del inicio** responden **"¿qué me falta hacer?"**. Se recalculan cada vez que
  entrás, y desaparecen cuando el pendiente se resuelve.
- La **campanita** responde **"¿qué pasó?"**. Es un historial: cada novedad queda ahí con su fecha,
  aunque ya la hayas resuelto.

El numerito rojo de la campanita cuenta las notificaciones **sin leer**. Al abrirla ves la lista,
las no leídas resaltadas con un punto rojo. Tocar una te lleva directo a lo que avisa y la marca
como leída; también podés usar **"Marcar todas"**.

Abrir la campanita **no** marca todo como leído: podés dejar algo sin leer a propósito, para
acordarte de volver.

La campanita registra:

- que te **asignaron** un pedido de cotización, que te **entregaron** un presupuesto para validar,
  que te **devolvieron** uno para corregir, y que se **envió** un presupuesto al cliente;
- que te quedó una **herramienta a cargo** para reparación;
- que hay una **OCA aprobada esperando presupuesto** (solo al usuario configurado para eso);
- que un **adicional se finalizó** y hay que cerrar su presupuesto (solo a quienes eligieron al notificarlo);
- que un **documento** o un **EPP** está por vencer o ya venció;
- que una **FCE fue aceptada o rechazada** por el cliente según ARCA (a quienes tienen acceso a Facturación; si fue rechazada, el aviso recuerda emitir la nota de crédito de anulación);
- que una **nota tuya** venció o es para hoy (ver el tema **Notas rápidas**);
- que **llegó una postulación por la web** ("Trabajá con nosotros"), o que alguien **volvió a enviar su CV** (a los que
  tienen acceso a Postulantes, con la misma salvedad de abajo);
- que te **asignaron o reprogramaron una entrevista** a un postulante (solo a los entrevistadores elegidos);
- que **llegó una consulta por la web** (a todos los que tienen acceso a Consultas web; ojo: les llega a quienes
  tenían el acceso **en ese momento**, quien lo reciba después no ve las anteriores en la campanita, pero sí el
  aviso del inicio mientras sigan sin atender).

Las notificaciones se guardan por **90 días**; las más viejas se borran solas.

### Cuándo aparecen los avisos de vencimiento

Hay una diferencia que conviene entender para no esperar algo que no va a pasar. Los avisos de
pedidos, presupuestos, herramientas y OCAs se generan **en el momento exacto** en que alguien hace
la acción, porque hay una persona del otro lado apretando un botón.

Los de **vencimientos, EPP y notas con vencimiento** son distintos: no los dispara nadie, los dispara el calendario. El
sistema los revisa **cuando alguien entra a la app** (como máximo una vez por hora), así que:

- la notificación te va a estar esperando en la campanita la próxima vez que entres;
- **no** te va a llegar al celular a una hora fija si nadie abrió el sistema ese día.

Si en algún momento hace falta que el aviso de vencimiento llegue al celular todos los días a una
hora puntual aunque nadie entre, eso se puede agregar — es una configuración del servidor, no un
cambio en la forma de usarlo.

## La campanita y el celular

Si activaste las notificaciones en tu celular o computadora (menú de tu usuario → **"Notificaciones
en este dispositivo"**), cada novedad de la campanita te llega además como notificación al momento,
aunque no tengas la app abierta.

La ventaja de que además quede en la campanita: **si el push no te llega, la novedad no se pierde**.
Antes, si tenías el celular apagado o nunca activaste las notificaciones, ese aviso no quedaba
registrado en ningún lado. Ahora siempre podés entrar a la campanita y verlo. Y como al celular le
llega un texto recortado, en la campanita los comentarios largos se leen completos.

## Las dos cosas son independientes

Marcar un aviso del inicio como visto **no** marca leída ninguna notificación de la campanita, ni al
revés. Son dos preguntas distintas, y está bien que una misma novedad aparezca en los dos lugares:
en la campanita como "esto pasó el martes", en el inicio como "esto todavía te falta hacer".

<!-- ref: conmomet-app/src/components/common/AdditionalAssignedAlert.tsx, conmomet-app/src/components/common/FceAlerts.tsx, conmomet-app/src/components/common/PurchaseOrderMissingAlert.tsx, conmomet-app/src/components/common/SuretyBondAlert.tsx, conmomet-app/src/components/common/EntrevistasProximasAlert.tsx, conmomet-app/src/components/common/PostulacionesNuevasAlert.tsx, conmomet-app/src/components/common/ContactInquiryAlert.tsx, conmomet-app/src/components/common/TerminationAgreementAlert.tsx, conmomet-app/src/components/common/TerminationPendingConfirmAlert.tsx, conmomet-app/src/components/common/AdditionalPendingBudgetAlert.tsx, conmomet-app/src/components/common/BudgetAwaitingResponseAlert.tsx, conmomet-app/src/components/common/AlertViewsProvider.tsx, conmomet-app/src/components/common/DashboardAlertCard.tsx, conmomet-app/src/components/common/DashboardAlertSummaryBar.tsx, conmomet-app/src/app/dashboard/page.tsx, api_conmomet/controllers/userAlertViewController.js, api_conmomet/models/userAlertView.js -->
