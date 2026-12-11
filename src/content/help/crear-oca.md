## ¿Qué es una OCA?

Una **OCA** (también llamada **Remito**) es el documento que le presentamos a un cliente para
que apruebe las horas trabajadas o el uso de una grúa/equipo, antes de facturarlas. Se ubica en
**Gestión de Clientes → Remitos / OCAs**.

Hay dos tipos, y cada uno agrupa la información de forma distinta:

- **Horas Hombre**: agrupa horas de un mismo **Supervisor** del cliente.
- **Horas Grúa / Equipos**: agrupa horas de un mismo **Proyecto**.

## Buscar OCAs en el listado

Arriba del listado, en las dos pestañas, se puede filtrar por **Cliente**, **Supervisor** y
**Estado** (y, en Horas Hombre, también por estado del **Presupuesto**).

- El filtro de **Supervisor** depende del cliente: mientras no haya un cliente elegido aparece
  deshabilitado con el texto "Seleccioná un cliente primero". Al elegir un cliente, lista solo
  los supervisores de ese cliente (los inactivos aparecen marcados como "(inactivo)", para poder
  encontrar OCAs viejas). Si se cambia de cliente, el supervisor elegido se borra.
- Cada OCA muestra su **supervisor** en las dos pestañas. En **Horas Grúa / Equipos** también
  muestra el **proyecto**: si el nombre es largo se corta con "…" y, al pasar el mouse por
  encima, se ve completo. Si tenés acceso a **Proyectos**, el nombre es un link que abre el
  detalle del proyecto.

## El ciclo de vida de una OCA

Una OCA siempre pasa por estos estados, en este orden:

1. **Pendiente** — recién creada. Todavía se puede editar: agregar o quitar horas, agregar
   líneas manuales, o borrar líneas.
2. **Presentado** — ya se envió al cliente para su revisión. No se puede editar hasta que el
   cliente responda.
3. **Aprobado** o **Rechazado** — el cliente dio su conformidad, o la rechazó con un motivo.

Desde **Rechazado** se puede **corregir**, y desde **Pendiente** o **Presentado** se puede
**anular**. Un remito **Aprobado** no se puede anular ni corregir.

## Paso a paso: crear una OCA nueva

1. Entrar a **Remitos / OCAs**, elegir la pestaña **Horas Hombre** o **Horas Grúa / Equipos**
   según corresponda, y tocar **"Generar Remito / OCA"**.
2. Elegir el **Cliente**. El sistema muestra automáticamente las horas ya aprobadas de ese
   cliente que todavía no fueron incluidas en ningún remito.
   - Para **Horas Hombre**, además hay que elegir/filtrar por **Supervisor**: todas las horas
     de la OCA tienen que pertenecer al mismo supervisor.
   - Para **Horas Grúa / Equipos**, hay que elegir el **Proyecto**: todas las horas de la OCA
     tienen que pertenecer al mismo proyecto.
   - Solo aparecen horas que estén **aprobadas**, con **generación de OCA habilitada** (tildadas
     como "PEP OCA" u "OCA sin PEP" al cargarlas — "PEP Regular" nunca aparece acá), con
     supervisor asignado, y que **no estén ya asignadas a otra OCA**.
3. Tildar las horas que se quieren incluir (o dejar la selección vacía si el remito va a
   armarse solo con líneas manuales, algo permitido únicamente en Horas Grúa).
4. Guardar. La OCA queda creada en estado **Pendiente**, con un número único autogenerado
   (por ejemplo `OCA-2026-014`).

### Mientras está en Pendiente

Con la OCA todavía en **Pendiente** se puede seguir ajustando antes de mandarla al cliente:

- **"Agregar Línea Manual"**: suma una línea que no viene de un registro de horas cargado
  (por ejemplo, un ítem adicional a facturar).
- Agregar o quitar horas ya cargadas con los botones correspondientes del listado.
- Si una línea viene de un registro de horas real, solo se le puede editar la tarea/nota — no
  las horas ni la fecha (eso evita descuadres contra lo que el empleado cargó). Las líneas
  manuales o las que vienen de una corrección sí se pueden editar libremente.

## Materiales del remito (solo Horas Hombre)

En una OCA de **Horas Hombre** en estado **Pendiente**, el botón **"Agregar Material"** permite
sumar materiales entregados junto con las horas — por ejemplo, insumos que se le dejaron al
cliente en la obra. Cada material es un dato **sin precio propio**: solo material, cantidad y
unidad (más una nota opcional), igual que un remito de materiales común. Se puede elegir un
material ya cargado en el catálogo (autocompleta descripción y unidad) o escribir uno libre.

Los materiales cargados aparecen como una **sección nueva al final del documento**, después de
la tabla de horas, tanto en la ficha de la OCA como en **"Imprimir Remito"** (sin precio). En
**"Imprimir Presupuesto"** también se listan, con **un precio general** para todos ellos (ver
"Precio de materiales" más abajo). No existen en las OCAs de **Horas Grúa / Equipos**. Mientras la
OCA siga Pendiente se pueden seguir agregando o quitando.

## Presentar, aprobar o rechazar

- **"Presentar a Cliente"**: pasa la OCA a **Presentado**. A partir de acá ya no se puede
  editar el contenido.
- **"Aprobar / Cargar Remito"**: pasa la OCA a **Aprobado**. Opcionalmente se puede adjuntar
  una foto o escaneo del remito firmado por el cliente — se puede volver a este paso más
  adelante para subir o reemplazar el comprobante aunque ya esté aprobado.
- **"Rechazar Remito"**: pasa la OCA a **Rechazado**. El motivo del rechazo es obligatorio y
  queda guardado para consultarlo después.

## Si el cliente rechaza la OCA

Tocar **"Corregir y Duplicar"**. Esto **no reabre** la OCA rechazada (que queda como está, con
una nota indicando que fue corregida): crea una **OCA nueva en Pendiente**, con las mismas
líneas pero ya **desvinculadas** de sus registros de horas originales. Gracias a eso, en la
nueva OCA sí se pueden editar libremente las horas, fechas y tareas antes de volver a
presentarla.

## Presupuesto de OCA (con precio)

Además del Remito, en **cualquier tipo de OCA** (Horas Hombre o Grúa) hay dos botones extra
—visibles solo para quien tenga permiso de precios de Presupuestos— para armarle al cliente el
mismo detalle pero con costo. El valor de referencia se guarda por cliente **y por tipo de
OCA** (y, en Grúa, también por vehículo — ver abajo): un mismo cliente puede tener una tarifa de
horas hombre y otra de horas de grúa al mismo tiempo, sin pisarse.

- **"Cargar Precio"**: define el **valor de referencia de la hora**.
  - **Horas Hombre**: un único valor para toda la OCA. Se sugiere automáticamente el último
    valor cargado para ese cliente, pero se puede cambiar libremente.
  - **Grúa**: como una OCA puede tener **varios vehículos con precios distintos**, el diálogo
    pide un valor por cada vehículo que aparezca en la OCA (sugerido desde el último precio
    cargado para ese cliente **y ese vehículo puntual**). Hay que completar todos para poder
    guardar.
  - En ambos casos cada cambio queda guardado en un historial (por cliente, o por cliente +
    vehículo en Grúa — botón "Ver historial"/"Historial" en el mismo diálogo). Es opcional — si
    no se carga, el remito común sigue funcionando igual. **Importante**: este valor es
    independiente del que se usa en el módulo de Presupuestos de obra — son dos conceptos de
    precio distintos que no se mezclan.
- **"Cargar Precio de Materiales"** (solo **Horas Hombre**, y solo si la OCA tiene materiales
  cargados): define **un solo precio para todos los materiales** de la OCA, que se carga a mano
  (no sale del catálogo), más un **margen**. El margen se puede cargar como **porcentaje** (igual
  que el margen de los materiales de Presupuestos) o como **monto en pesos**; el diálogo muestra
  el equivalente (el monto de un % o el % de un monto) y el **total con margen**. Cada uno puede
  ser 0. Si la OCA tiene materiales, **este precio es obligatorio** para presentar el
  presupuesto, y mientras falte el botón "Imprimir Presupuesto" queda deshabilitado. Una vez que
  el presupuesto está **presentado o aprobado** ya no se puede cambiar (hay que rechazarlo
  primero).
- **"Imprimir Presupuesto"**: genera el mismo tipo de documento que el Remito, pero **agrupado
  por día**. Queda deshabilitado hasta que se cargue el precio (en Grúa, hasta que **todos** los
  vehículos de la OCA tengan su valor; en Horas Hombre con materiales, también el precio de los
  materiales). El cálculo difiere según el tipo:
  - **Horas Hombre**: una fila por **fecha y horario**: se juntan en una misma fila solo los
    empleados que ese día **entraron y salieron a la misma hora**, con sus horas
    simples/50%/100% sumadas y la cantidad de personas. Si en un mismo día hay horarios distintos
    — por ejemplo, 3 empleados de 7:30 a 17:00 y 1 de 9:30 a 17:00 — salen **dos filas** para ese
    día, cada una con su entrada y salida. El valor de la hora (y sus derivados al 50%/100%) se
    muestra aparte. Si la OCA tiene materiales, debajo de las horas se listan (material,
    cantidad y unidad) con el **total de materiales con el margen ya aplicado** — el costo y el
    margen por separado **no se muestran** al cliente — y el costo total suma mano de obra más
    materiales.
  - **Grúa**: una fila por **día y por vehículo** (no se mezclan vehículos distintos en una
    misma fila, porque cada uno puede tener su propio precio), con el detalle de la tarea
    realizada, las horas totales de ese día (sin distinguir simples/extra — la grúa no tiene
    recargo por hora extra), el valor hora de ese vehículo y el subtotal.
  - En ambos casos, al final se calcula el costo total.

El precio de una OCA queda **congelado** en el momento de cargarlo — si más adelante se actualiza
el valor de referencia del cliente (o de un vehículo puntual, en Grúa), los presupuestos ya
generados no cambian. El precio de los materiales es siempre el de esa OCA puntual: no se guarda
por cliente ni se sugiere.

Al **"Corregir y Duplicar"** una OCA rechazada, la OCA nueva no copia los materiales ni su precio
(tampoco el valor de la hora): hay que volver a cargarlos.

## Presentar el presupuesto a administración del cliente

No todas las OCAs llevan presupuesto. Al aprobar una OCA (de cualquier tipo) se puede tildar
**"Requiere presupuesto"** — por defecto viene destildado. Si te olvidaste o te equivocaste, se
puede corregir después con el botón "Requiere Presupuesto: Sí/No" en la ficha de la OCA.

Una vez marcada, el ciclo es:

1. **Cargar Precio** (ver arriba) — obligatorio antes de poder presentar.
2. **Presentar Presupuesto** — lo manda a administración del cliente (un contacto distinto del
   supervisor de obra que aprobó el remito).
3. Administración lo **aprueba** o lo **rechaza**. Al aprobarlo se puede indicar, de forma opcional,
   qué **contacto de administración** del cliente lo aprobó: se elige de una lista con búsqueda, y
   si no está cargado se escribe su nombre y se elige **"Agregar «nombre»"** para darlo de alta ahí
   mismo (pide nombre y apellido).

**Si administración rechaza el presupuesto** (por ejemplo, porque no está de acuerdo con la
cantidad de horas declaradas), se rechaza **toda la OCA** — aunque ya estuviera aprobada por el
supervisor de obra. El sistema usa el mismo mecanismo de "Corregir y Duplicar" que ya conocés
para remitos rechazados: se genera una OCA nueva con las horas desvinculadas para poder editarlas,
y hay que volver a presentarla al supervisor **y** volver a presentar su presupuesto desde cero.
El presupuesto rechazado queda guardado como historial en la OCA vieja.

### Aviso de presupuestos pendientes

Un usuario configurado en **Configuración General → OCAs — Presupuestos** ve, arriba de todo en su
dashboard, un aviso con las OCAs aprobadas que requieren presupuesto y todavía no se presentaron a
administración: cada una con su número, su tipo (Horas Hombre / Grúa) y el cliente. El aviso no
desaparece con solo cargar el precio, hace falta presentarlo.

Las OCAs ya revisadas se pueden **marcar como vistas** con el ojito, sin que baje el contador del
total. Si una vuelve a quedar pendiente de presupuesto después de un rechazo, reaparece sola.

Además, al aprobar una OCA marcándola como "requiere presupuesto", a ese usuario le llega una
**notificación en la campanita** (y al celular, si lo tiene activado) en el momento. Lo mismo si se
tilda el flag después, corrigiendo un olvido. Ver el tema **Avisos del inicio y campanita de
notificaciones**.

## Anular una OCA

**"Anular OCA"** solo está disponible mientras el remito está en **Pendiente** o
**Presentado**. Al anular, todas las horas que tenía cargadas quedan liberadas y vuelven a
estar disponibles para incluirse en otra OCA. Un motivo de anulación es opcional pero
recomendado.

## Facturar una OCA

Una OCA **aprobada** (con su presupuesto aprobado, si lo pidió, y el valor hora cargado) se factura desde **Facturación → OCAs por facturar** (botón **Facturar** en su fila) o desde **Nueva factura**: el importe sale de sus horas y de su valor hora, **más el total de sus materiales con margen** si los tiene (por eso, con materiales cargados, también hace falta su precio), y se cobra **entera** (ver el tema **Facturación**, "Facturar OCAs"). Una OCA ya facturada muestra el cartel **Facturada** con el número de la factura y **no se puede anular, rechazar ni modificar** (ni sus horas ni su valor hora) hasta que se anule esa factura en Facturación: así la OCA y la factura no quedan diciendo cosas distintas ni se factura dos veces lo mismo.

