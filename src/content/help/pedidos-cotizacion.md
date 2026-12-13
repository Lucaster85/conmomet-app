## ¿Qué es un Pedido de Cotización?

Es el registro de que un cliente pidió que le cotizáramos algo, antes de que exista el
Presupuesto en sí. Se ubica en **Gestión de Clientes → Pedidos de Cotización**. Guarda el
documento que mandó el cliente (en cualquier formato — PDF, Word, lo que sea), el **número con
el que el cliente identifica su pedido**, el **vencimiento de presentación** y quién tiene que
armar la cotización. Es un paso previo opcional: un Presupuesto se puede seguir creando directo,
sin pasar por acá.

## Cargar un Pedido de Cotización

Con el botón **"Nuevo Pedido"** (solo visible para quien tiene permiso para asignar Pedidos de
Cotización):

- **Título*** y **Cliente*** (obligatorios), **Planta** (se filtra según el cliente elegido).
- **N° de Cotización del Cliente*** (obligatorio): el número con el que el cliente identifica
  su propio pedido, distinto del código interno nuestro (`PC-AAAA-NNN`) que el sistema genera
  solo. Es **texto libre** porque cada cliente usa su propia nomenclatura, así que no se le
  exige ningún formato. Se carga una sola vez acá: los Presupuestos que salgan de este pedido lo
  muestran tomándolo de acá, no hay que volver a escribirlo.
- **Descripción** y **Fecha de recepción** (cuándo lo mandó el cliente).
- **Vencimiento de presentación*** (obligatorio) — hasta cuándo hay tiempo de mandarle la
  cotización al cliente. Es el dato más importante del módulo: mientras el pedido está en curso
  se ve como un cartel de color que indica cuántos días quedan (o hace cuántos días que venció).
  Es solo una alerta visual — vencido igual se puede seguir trabajando con normalidad, no
  bloquea nada. **Cuando el presupuesto se envía al cliente, el vencimiento desaparece** y en su
  lugar aparece un cartel verde **"Enviado el dd/mm"**: ya no queda nada por vigilar. Pasada la
  fecha sigue diciendo "Enviado", no "Vencido". En un pedido **cancelado** no se muestra nada.
  Si el pedido se reabre para volver a cotizar (ver más abajo), el vencimiento vuelve a mostrarse.
- **Responsables**: una o más personas que van a armar el presupuesto. Se puede elegir más de
  una.
- **Adjuntar documento**: el o los archivos que mandó el cliente (el pliego), en cualquier formato.
  Quien tenga asignado el pedido los abre o descarga haciendo clic en el nombre del archivo, tanto
  desde **Ver** como desde **Editar**.

## El recorrido completo, de un vistazo

Desde que entra el pedido del cliente hasta que se genera el Proyecto:

```
       GERENCIA carga el Pedido de Cotización
       (documento del cliente, N° del cliente,
        vencimiento y responsables)
                    |
                    v
          +--------------------+
          |     PENDIENTE      |
          +--------------------+
                    |  el responsable aprieta
                    |  "Crear presupuesto"
                    v
          +--------------------+
          |    EN PROGRESO     | <-------------+
          +--------------------+               |
                    |                          |
                    |  el responsable carga    |  "Devolver al
                    |  rubros y materiales     |   responsable"
                    |  (presupuesto: BORRADOR) |
                    |                          |
                    |  "Entregar a gerencia"   |
                    v                          |
          +--------------------+               |
          |     A VALIDAR      | --------------+
          +--------------------+
                    |  gerencia carga los márgenes,
                    |  revisa y aprieta "Enviar"
                    v
          +--------------------+
          |      COTIZADO      |   presupuesto: ENVIADO
          +--------------------+
                    |
                    |  responde el cliente
            +-------+--------+
            v                v
        APROBADO         RECHAZADO
            |                |
            |                +--> "Duplicar" para rehacerlo:
            |                     el pedido vuelve a EN PROGRESO
            |
            |  "Generar Proyecto"
            v
     +--------------------+
     |      PROYECTO      |
     +--------------------+
```

**Cancelar** está disponible en cualquier punto antes de Cotizado, y un pedido cancelado se
puede reabrir después. Por eso el listado **no muestra** los cancelados por defecto (ver tema
**Filtros de los listados** para encontrarlos y reabrirlos).

## El ida y vuelta entre responsable y gerencia

Un Pedido de Cotización pasa por estos estados:

**Pendiente** → **En progreso** → **A validar** → **Cotizado**, con **Cancelado** disponible en
cualquier punto del camino.

- Apenas se crea queda **Pendiente**, con sus responsables ya avisados (ver más abajo).
- Desde el Pedido de Cotización se puede ir directo a **"Crear presupuesto"**: abre el alta de
  Presupuestos con el cliente y la planta ya precargados. Al guardarlo, el pedido pasa solo a
  **En progreso** — ya no hace falta tocar nada acá, se sigue cargando el presupuesto como
  siempre (ver el tema **Presupuestos**): rubros de mano de obra, materiales, cantidades.
- Cuando el presupuesto ya tiene todo lo operativo cargado, el responsable usa
  **"Entregar a gerencia"**. El botón está **en el módulo de Presupuestos**, en la fila del
  presupuesto — que es donde se estuvo trabajando — y también en el listado de Pedidos de
  Cotización, por si se prefiere entrar por ahí. Se elige quién de gerencia lo recibe (solo
  aparecen en la lista quienes pueden gestionar pedidos) y el pedido pasa a **A validar**. Es el
  momento en el que gerencia carga los márgenes de los materiales y, si hace falta, las horas de
  mano de obra, y revisa que el presupuesto esté bien antes de mandarlo al cliente (eso se sigue
  haciendo desde el Presupuesto en sí, con el permiso correspondiente para ver y cargar precios).
  **El responsable no puede enviar el presupuesto al cliente**: ese botón requiere un permiso
  aparte que normalmente solo tiene gerencia, así que su trabajo termina al entregarlo.
- Si gerencia necesita que se corrija algo, usa **"Devolver al responsable"**: vuelve a **En
  progreso**, con la posibilidad de reasignarlo a otra persona si hace falta. Viene propuesto
  quien armó el presupuesto, que es el caso normal; se puede cambiar o sumar gente. En ambos
  handoffs (entregar y devolver) el pedido **cambia de manos**: quien lo entrega deja de figurar
  como responsable, así que no hay que sacarse de la lista a mano.
  **Al devolver hay que dejar un comentario** — es obligatorio, porque devolver sin explicar por
  qué es justo el caso que hay que evitar. Al entregar o reasignar, el comentario es opcional.
- **Cotizado no se marca a mano**: el pedido pasa solo a ese estado en cuanto el presupuesto
  vinculado se manda al cliente (botón **"Enviar"** en Presupuestos, que normalmente solo puede
  usar gerencia). Así **Cotizado** siempre significa que la cotización efectivamente salió, y no
  puede quedar un pedido dado por cerrado con el presupuesto todavía en Borrador. Si al final se
  decide no cotizar, el camino es **Cancelar**.
  **Al enviar el presupuesto se avisa a todos los que participaron del pedido** (ver "Avisos"
  más abajo), no solo a quien lo armó.
- Si más adelante hay que **volver a cotizar sobre el mismo pedido** (por ejemplo, el cliente
  rechazó el presupuesto y se duplica para rehacerlo manteniendo el vínculo), el pedido **vuelve
  solo a En progreso** y reaparece en los avisos.
- **Cancelar** se puede hacer en cualquier momento antes de llegar a Cotizado, y un pedido
  cancelado se puede **reabrir** después si hace falta retomarlo.

Cada Pedido de Cotización lleva **un presupuesto a la vez**: apenas se crea el primero, el botón
**"Crear presupuesto"** desaparece y en su lugar queda el acceso directo al presupuesto ya
generado. Vuelve a aparecer en dos casos: si el presupuesto se **rechaza** (ahí se puede volver a
cotizar — lo más práctico suele ser **Duplicar** el rechazado, ver el tema **Presupuestos**) o si
se **elimina** mientras todavía estaba en Borrador. El presupuesto rechazado se sigue viendo en
la fila del pedido, marcado en rojo, para no perder el historial.

El mismo acceso directo (**"Ver Presupuesto"** o **"Crear Presupuesto"**, según corresponda)
está también como botón al pie del detalle del pedido (modo Ver o Editar), junto a Cerrar/Editar
o Guardar — no hace falta cerrarlo y buscarlo en el listado.

## Comentarios y línea de tiempo

Cada entrega, devolución o reasignación puede llevar un **comentario** — el mensaje a la
persona que lo recibe ("te lo devuelvo porque falta el detalle de materiales"). No se pisa
nunca: cada comentario queda guardado con quién lo escribió, cuándo y a quién fue dirigido, así
que devolver un pedido dos veces por motivos distintos deja las dos aclaraciones, no solo la
última.

Todo eso se lee en la **línea de tiempo**, dentro del detalle del pedido — mezclada con los
eventos del presupuesto (enviado, aprobado o rechazado con su motivo), para tener el ida y
vuelta completo en un solo lugar. **Todos** pueden abrir un pedido con el botón **Ver**: solo
lectura, incluida la línea de tiempo. Gerencia además tiene **Editar**, también disponible como
botón dentro del propio diálogo de Ver, para no tener que volver al listado.

El **último comentario dirigido a vos** también aparece directo en el aviso del tablero de
Inicio, para no tener que entrar al detalle solo para leerlo — y clickeando el pedido ahí mismo
se abre directo en modo lectura, sin tener que buscarlo en el listado. Distinto del campo
**Notas**, que es información general del pedido (no tiene autor ni fecha, y se puede editar).

Un presupuesto enviado al cliente con el chip "PC-..." en su detalle, o un push de pedido de
cotización, también abren el pedido directo en modo lectura.

## Después de cotizar: aprobación y Proyecto

Una vez que el presupuesto se envió, el pedido ya figura como **Cotizado** y la pelota pasa al
cliente. Lo que sigue se maneja desde el módulo de **Presupuestos** (ver ese tema para el
detalle):

- Si el cliente **aprueba**, se registra la aprobación en el presupuesto: se puede dejar
  asentado qué contacto del cliente lo aprobó y subir el documento firmado (se puede subir
  después también, no frena nada). Con el presupuesto en **Aprobado** aparece el botón
  **"Generar Proyecto"**, que crea el Proyecto real y lo deja vinculado. A partir de ahí se
  carga el trabajo contra ese proyecto: horas, materiales, OCAs.
- Si el cliente **rechaza**, hay que dejar el motivo. Rechazado es un estado final del
  presupuesto: para rehacerlo se usa **"Duplicar"**, y si el duplicado se mantiene vinculado al
  mismo pedido, ese pedido **vuelve solo a En progreso** para que el circuito arranque otra vez.

Hay una excepción conocida en el paso al Proyecto: si el presupuesto es **un adicional de** un
proyecto que ya existe, se puede generar el subproyecto **sin esperar la aprobación**, estando
todavía en Borrador. Sirve para cuando hay que empezar a trabajar antes de tener cerrado el
alcance. Está explicado en el tema **Presupuestos**.

## Avisos

Cargar un Pedido de Cotización nuevo, y cada vez que se reasigna en el ida y vuelta con
gerencia, genera un aviso en el **Inicio** de la persona asignada — cada pedido con una etiqueta
que dice si le toca armar el presupuesto o validarlo.

Si tenés muchos pedidos asignados, podés **marcarlos como vistos** con el ojito para sacarlos del
detalle sin perder la cuenta: el contador de arriba sigue mostrando el total. Si te dejan un
comentario nuevo o te devuelven un pedido que ya habías marcado, vuelve a aparecer solo. Está
explicado en el tema **Avisos del inicio y campanita de notificaciones**.

Esos cuatro momentos — te asignan un pedido, te entregan un presupuesto para validar, te lo
devuelven, o se envía un presupuesto al cliente — quedan además registrados en la **campanita** del
header, con estado leído / sin leer. Y si activaste las notificaciones en tu celular o computadora
(ver más abajo), te llega un **push** en el momento, aunque no tengas la app abierta. Tocar la
notificación (o la fila de la campanita) te lleva directo a la pantalla correspondiente.

La diferencia importa: el push puede no llegarte (celular apagado, notificaciones sin activar),
pero en la campanita **la novedad siempre queda**. Y como el push llega recortado, un comentario
largo se lee completo en la campanita. Ver el tema **Avisos del inicio y campanita de
notificaciones**.

**Cuando se envía el presupuesto al cliente**, el aviso (push y registro en la línea de tiempo
del pedido) le llega a **todos los que participaron del pedido**, sin repetir a nadie y sin
incluir a quien lo envió:

- los responsables actuales;
- quienes fueron responsables o recibieron el pedido en algún momento del ida y vuelta;
- quien cargó el Pedido de Cotización;
- quien armó el presupuesto.

Un presupuesto que no nació de un Pedido de Cotización avisa solo a quien lo armó.

### Activar las notificaciones en tu dispositivo

Se activan desde el ícono de tu usuario (arriba a la derecha) → **Notificaciones**. Hay que
activarlas **en cada dispositivo por separado** — si las activás en la computadora, el celular
sigue sin avisos hasta que entres ahí también y las actives. En iPhone hace falta un paso
previo: agregar la app a la pantalla de inicio desde **Compartir → Agregar a pantalla de
inicio** en Safari (el diálogo de Notificaciones te lo explica si hace falta). Al cerrar sesión,
las notificaciones de ese dispositivo se desactivan solas — si vuelve a entrar otra persona en
el mismo celular, no va a recibir avisos que eran para vos.

### Comprobar que funcionan

En el mismo diálogo de **Notificaciones**, una vez activadas, aparece el botón **Enviar
prueba**: manda un aviso a este dispositivo en el momento. Si llega, está todo bien. Si no
llega, el diálogo te dice el motivo concreto en vez de dejarte adivinando — por ejemplo que el
navegador dio de baja la suscripción (hay que desactivar y volver a activar) o que las
notificaciones de Conmomet están bloqueadas en los ajustes del celular.

Puede pasar que el navegador tenga la suscripción activa pero el servidor no la tenga
registrada; en ese caso no llega nada aunque "parezca" activado. El diálogo lo detecta y lo
avisa: se corrige desactivando y volviendo a activar.

## Buscar y filtrar

Arriba del listado hay una barra de búsqueda (por N° de pedido, título, N° de cotización del cliente
o **N° de presupuesto del cliente** de alguno de sus presupuestos) y cuatro filtros: **Cliente**, **Estado**, **Responsable** y **Vencimiento** (Vencidos / Vencen
esta semana). "Vencidos" solo considera pedidos en curso: un pedido ya cotizado no está
vencido, está **enviado** (ver más arriba "Vencimiento de presentación"), así que combinarlo
con Estado = Cotizado da un listado vacío a propósito. "Limpiar filtros" aparece una vez que
hay algún filtro aplicado.

Los presupuestos de cada pedido aparecen como chips en las acciones de la fila; si el presupuesto ya
tiene **N° de presupuesto del cliente** (el número con el que el cliente identifica ese presupuesto,
que se carga al enviarlo o después desde el listado de Presupuestos), el chip lo muestra junto al
código, por ejemplo `PRES-2026-012 · Cli 4500-77`. **No es el N° de Cotización del Cliente** de arriba:
ese identifica el pedido; el otro, cada presupuesto que sale de él.

Tocar un chip de presupuesto (o **«Ver Presupuesto»**, dentro del pedido) abre la **vista del presupuesto en una
ventana**, sin salir de Pedidos de Cotización. Es de solo lectura; el botón **«Abrir en Presupuestos»** lleva al módulo
para editarlo, enviarlo o seguir su ciclo.

## Quién puede hacer qué

- **Gerencia** (quien gestiona pedidos): carga el pedido, lo edita, elige y cambia
  responsables, lo devuelve al responsable, lo cancela o lo reabre. Es también quien **envía
  el presupuesto al cliente**, y es ese envío —no un botón— el que deja el pedido como
  Cotizado.
- **Responsable de cotizar**: ve los pedidos que tiene asignados, arma el presupuesto y lo
  **entrega a gerencia**. No puede editar el pedido (ni cambiarle el vencimiento ni
  reasignarlo), ni enviarle el presupuesto al cliente — su trabajo termina al entregarlo.

<!-- ref: FLOWS.md §79, conmomet-app/src/app/dashboard/quote-requests/page.tsx, conmomet-app/src/components/common/ListFilters.tsx, conmomet-app/src/components/common/QuoteRequestAlert.tsx, conmomet-app/src/components/common/DeliverToManagementDialog.tsx, conmomet-app/src/components/common/PushNotificationsDialog.tsx, conmomet-app/src/utils/push.ts, api_conmomet/helpers/pushService.js, api_conmomet/controllers/quoteRequestController.js, api_conmomet/controllers/budgetController.js, api_conmomet/services/quoteRequestLogService.js, api_conmomet/models/quoteRequestStatusLog.js, conmomet-app/src/utils/quoteRequestDue.ts, conmomet-app/src/components/quote-requests/QuoteRequestDueChip.tsx -->
