## ¿Qué es el módulo de Presupuestos?

Es donde se arman las cotizaciones para un cliente: mano de obra, materiales, y el ciclo de
aprobación. Se ubica en **Gestión de Clientes → Presupuestos**. Un Presupuesto aprobado puede
convertirse en un Proyecto real (ver más abajo).

Un presupuesto se puede crear suelto, como siempre, o nacer de un **Pedido de Cotización** (ver
el tema **Pedidos de Cotización**) — en ese caso llega con el cliente y la planta ya
precargados y **bloqueados** (no se pueden cambiar), y queda vinculado para siempre a ese
pedido. En el listado se ve un cartel con el número del pedido y su vencimiento de presentación;
**cuando el presupuesto se envía al cliente, el vencimiento desaparece** y el cartel pasa a decir
**"Enviado el dd/mm"** (ya no hay nada que vigilar). En el Ver/Imprimir sale el número del pedido
como un dato más, **sin el vencimiento** (esa fecha es interna, no tiene por qué salir en lo que
se le manda al cliente).

En el listado, si el presupuesto viene de un pedido que **tenés asignado**, aparece una etiqueta
de color: **"Asignado a vos"** mientras te toca armarlo, o **"A validar por vos"** si te lo
entregaron para que cargues los márgenes y lo revises. Así se encuentran de un vistazo los
presupuestos propios sin tener que ir al módulo de Pedidos de Cotización. La etiqueta desaparece
cuando el pedido ya se cotizó o se canceló, porque ya no hay nada pendiente de tu lado.

El recorrido completo, desde que entra el pedido del cliente hasta que se genera el Proyecto,
está graficado en el tema **Pedidos de Cotización**.

## Buscar y filtrar

Arriba del listado hay una barra de búsqueda (por N° de presupuesto, **N° de presupuesto del
cliente**, **N° de cotización del cliente**, título o N° de OT) y dos filtros: **Cliente** y
**Estado**. "Limpiar filtros" aparece una vez que hay algún filtro aplicado.

### N° de presupuesto del cliente

Es el número con el que **el cliente identifica nuestro presupuesto** — el que cita en sus OC — y
sirve para ubicar rápido a qué presupuesto corresponde una OC. Es **texto libre** (cada cliente usa su
nomenclatura) y **no es lo mismo** que el N° de Cotización del Cliente, que identifica el *pedido* y se
carga en el Pedido de Cotización: un mismo pedido puede tener varios presupuestos, cada uno con su número.

- **Se carga al enviar.** El diálogo de **Enviar** tiene el campo "N° de presupuesto del cliente",
  **opcional**: si todavía no lo tenés, enviás igual.
- **Columna "N° Pres. Cliente"** en el listado. Si el presupuesto no lo tiene (los anteriores a esta
  función y los enviados sin número), aparece un botón **"+"** para cargarlo sin tener que editar el
  presupuesto. En **Borrador** no hay botón: el número se pide al enviar.
- **Una vez cargado no se puede modificar** desde el sistema, así que conviene revisarlo antes de
  guardarlo. Queda anotado en el **Historial** con quién lo cargó.
- Se puede **buscar** por este número desde Presupuestos, Pedidos de Cotización y Facturación, y sale
  en la copia impresa. **Duplicar** no lo copia: el duplicado es otro presupuesto.

## Crear un presupuesto

Con el botón **"Nuevo Presupuesto"**:

- **Título*** y **Moneda** (ARS/USD).
- **Cliente*** (obligatorio) y **Planta** (se filtra según el cliente elegido). Si el
  presupuesto nació de un Pedido de Cotización, estos dos campos vienen completos y quedan
  bloqueados.
- **Relación con un proyecto** — está **debajo de Cliente y Planta** y solo ofrece los
  proyectos **del cliente elegido** (y de la planta, si elegiste una; sin planta se ven todos
  los del cliente). Hasta que no elegís un cliente, el campo está deshabilitado. Si después
  cambiás el cliente o la planta y el proyecto elegido ya no corresponde, se desvincula solo.
  Define qué pasa cuando se apruebe:
  - Vacío: es para un **proyecto totalmente nuevo**, que se crea al aprobar.
  - **"Vincular a un proyecto ya existente"**: a diferencia de los otros dos casos, el
    proyecto ya existe de antes — el vínculo queda firme **desde que se crea el presupuesto**,
    sin esperar a que se apruebe, y le actualiza las horas presupuestadas en cada guardado. Este
    presupuesto nunca tiene botón "Generar Proyecto" (no hay nada que generar). Un proyecto no
    se puede vincular a dos presupuestos a la vez. Mientras el presupuesto siga en Borrador, se
    puede cambiar o quitar este vínculo con normalidad.

  **Los adicionales ya no se crean desde acá.** La opción "Es un adicional de…" se quitó: un trabajo
  urgente se da de alta en **Gestión de Clientes → Adicionales**, que crea el proyecto y su presupuesto
  en el acto (ver el tema **Adicionales**). Los **borradores viejos** que ya estaban marcados como
  "adicional de…" siguen funcionando: el formulario muestra esa relación en solo lectura y conservan el
  botón "Generar Proyecto" de siempre.

### Guardar y seguir

Al pie del formulario, además de **Crear** / **Guardar** (que guardan y cierran), está **"Guardar y
seguir"**: guarda lo cargado hasta ahora **sin cerrar el formulario**. Sirve para ir guardando de a poco
cuando el presupuesto tiene muchos ítems, así un corte de luz o un cierre por error no se lleva todo.

- En un presupuesto **nuevo**, la primera vez que apretás "Guardar y seguir" se crea (aparece en el
  listado) y el formulario pasa a **"Editar Presupuesto"**, igual que si lo hubieras abierto con el lápiz.
- Se aplican las mismas reglas que al guardar normal: por ejemplo, todo material tiene que tener costo
  cargado en el catálogo. Si a la mitad de la carga hay uno sin costo, resolvelo (o sacá esa línea) para
  poder guardar.

### Cerrar sin guardar

El click fuera del formulario nunca lo cierra. **Escape** y **Cancelar** sí, pero si hay cambios sin
guardar primero aparece **"Hay cambios sin guardar. Si cerrás ahora se pierden. ¿Cerrar sin guardar?"**:

- **Volver** (o Escape de nuevo) te deja en el presupuesto con todo lo cargado.
- **Aceptar** cierra y descarta los cambios.

Si no tocaste nada, cierra directo sin preguntar. Lo mismo al cerrar la pestaña o recargar la página
(F5) con cambios sin guardar: el navegador pregunta antes de salir. El botón **Enviar** del formulario
tampoco guarda solo: si hay cambios sin guardar te pide que los guardes antes de enviar.

### Presupuesto de un adicional

Un presupuesto que pertenece a un adicional (se crea junto con él) muestra arriba un ícono
**"i"** (con la explicación en un tooltip) y, al lado, el código **"Adicional A-2026-001 ↳ P-2026-063"**,
que es un acceso directo a la ficha del adicional. El **cliente, la planta y el proyecto** quedan
bloqueados —se gestionan desde el adicional— y el **título y la descripción se sincronizan** con el
adicional mientras el presupuesto esté en borrador. No se puede eliminar por separado (se elimina junto
con el adicional) ni genera un proyecto nuevo al aprobarse: el proyecto es el adicional. Los materiales
los puede cargar quien arma el adicional, sin margen; el margen se completa acá.
- **Descripción** (con formato, ver más abajo), **Condiciones comerciales propuestas** (anticipo y
  actualización, ver más abajo), **Fecha de Inicio/Fin previstas**, **Vigencia (días)** (solo
  informativo, no bloquea nada), **N° de OT** (opcional).

Al **editar** un presupuesto que viene de un Pedido de Cotización, arriba del formulario aparece
el **pliego** adjunto al pedido, con un enlace para abrirlo o descargarlo — así quien arma el
presupuesto lo tiene a mano sin salir de acá. Lo ve quien tiene el pedido asignado o permiso
para ver Pedidos de Cotización. El título del formulario muestra además el N° de Cotización del
Cliente.

El **N° de Cotización del Cliente** no se carga acá: es un dato del Pedido de Cotización, se
carga una sola vez ahí y el presupuesto lo muestra a través de su PC (ver el tema **Pedidos de
Cotización**). Un presupuesto suelto, sin PC detrás, no tiene número de cotización del cliente.

## Condiciones comerciales: anticipo y actualización

En el formulario, debajo de la descripción, está el bloque **Condiciones comerciales propuestas** con dos datos:

- **Anticipo (%)**: el porcentaje del total que proponemos cobrar por adelantado (por ejemplo, 40). Vacío = **no definido**; **0** = **sin anticipo**.
- **Actualización de precios**: elegís **No definido**, **Sin actualización** o uno de los **tipos de actualización** (IPC INDEC, UOCRA, Otro y los que se
  hayan agregado en **Configuración General → Tipos de actualización**, ver el tema **Facturación**). Si elegís un tipo, aparece un campo **Detalle**
  (opcional) para aclarar, por ejemplo, "cada 3 meses" o el índice puntual cuando elegiste *Otro*.

Dos cosas importantes:

- **Es una propuesta, no es definitivo.** La palabra final la tiene el cliente con su **OC**, donde fija el anticipo y la actualización. Esos datos se cargan
  en **Facturación**, en la OC, y se pueden comparar con lo que propusimos acá. No bloquean nada: ni el envío, ni la aprobación, ni la facturación.
- **"No definido" no es lo mismo que "Sin actualización"** (ni que anticipo 0): *no definido* es que todavía no se habló del tema; *sin actualización* o
  *sin anticipo* es una condición propuesta. Los presupuestos que ya existían quedan como **No definido**.

Si dejás una condición sin definir, no sale en la copia impresa. Si está definida, la **vista, la impresión y el Excel** muestran una sección
**Condiciones comerciales** antes de las notas: "Anticipo: 40% del total" y "Actualización de precios: IPC INDEC — cada 3 meses". Si el tipo se desactiva
después, el presupuesto que ya lo tenía lo sigue mostrando. Los cambios quedan en el **Historial** ("Anticipo: 40% → 30%", "Actualización: IPC INDEC → UOCRA").
Se editan solo mientras el presupuesto está en **Borrador**, y **Duplicar** los copia.

## Descripción con formato

La **descripción** del presupuesto tiene un editor con una barra de herramientas: **negrita**, *cursiva*, subrayado, **color** y **tamaño** del texto,
**títulos** (grande y chico) y **listas** (con viñetas o numeradas). Los colores y tamaños se eligen de una lista (7 colores y 4 tamaños: pequeño, normal,
grande y muy grande); con **Automático** o **Normal** se vuelve al color o al tamaño de siempre. No admite imágenes, tablas ni links.

- **Ver e Imprimir** muestran la descripción con su formato.
- **Excel** la lleva como **texto plano**: sin formato (tampoco colores ni tamaños), con los saltos de línea, y las viñetas como "• ".
- Una descripción **de antes del editor** (texto simple) se ve igual que siempre. Se abre en el editor ya dividida en párrafos y recién se convierte cuando la
  guardás de nuevo.
- Si el presupuesto es de un **adicional**, el proyecto recibe la descripción **sin formato** (texto plano), y lo que se escribe en el adicional entra al
  presupuesto como párrafos simples. El título y la descripción siguen sincronizados mientras el presupuesto esté en borrador.
- En el **Historial** un cambio solo de formato (por ejemplo, poner un texto en negrita o pintarlo de rojo) no aparece como cambio: se comparan los textos. Si el
  texto cambiado es largo, la fila muestra solo el comienzo del antes y el después, con un botón **Ver detalle** que despliega el texto completo de cada uno
  (**Ocultar detalle** lo vuelve a plegar). Lo mismo vale para las notas y el detalle de la actualización.

## Líneas de Mano de Obra

Cada línea tiene **Rubro**, **Cantidad**, y — si tenés permiso para ver precios de
presupuestos — **Valor unitario** y **Moneda**. Al elegir un rubro, si la línea todavía no
tiene precio cargado, se **prellena automáticamente** con la Tarifa por Rubro vigente para ese
cliente (ver el tema **Clientes**) — es solo un punto de partida, se puede editar sin problema.

### Rubros repetidos

Un mismo rubro se puede cargar en **más de una línea**, cada una con su propio valor. Por ejemplo:
20 hs de Construcción para un ítem del pedido a un precio y otras 30 hs de Construcción para otro
ítem a otro precio. En el presupuesto se ven como dos líneas separadas (y cada una suma a su
propio total); en el **proyecto** las horas del rubro se agrupan en una sola bolsa (50 hs de
Construcción). La carga de horas de los empleados no cambia.

Con rubros repetidos la **Tarifa por Rubro del cliente no se actualiza**: se actualiza solo con
los rubros que aparecen en **una única línea** (con la repetición no habría una tarifa única para
guardar). Si el rubro tiene una sola línea, funciona como siempre. Un aviso en el formulario
recuerda esto. El texto "Ya cargado en el proyecto" se muestra solo en la primera línea de cada
rubro.

### Rubros por días

Un rubro puede estar configurado como **por días** (en **Configuración → Rubros de Presupuesto**,
tipo de unidad "Días"). En sus líneas se carga la cantidad de **días** y el valor es **por día**;
cada día equivale a **9 horas** en la bolsa de horas del proyecto: 2 días cargados se ven como
**18 hs** cotizadas. El formulario muestra la equivalencia ("= 18 hs") y en todas las vistas se ve
como "2 días (18 hs)". Los empleados cargan horas a ese rubro como siempre y se descuentan de esas
horas. Las 9 horas se guardan en cada línea: si más adelante cambia el tipo del rubro, los
presupuestos ya armados no se alteran. En un rubro por días la tarifa del cliente queda expresada
**por día**, sin conversión.

Un rubro también se puede configurar para que **no sume al total de horas del proyecto** (por ejemplo, las horas de
grúa): ver "Rubros que no suman al total" en el tema **Proyectos**. No cambia nada en el presupuesto: solo cómo se
cuentan las horas cargadas en el proyecto.

### Detalle de mano de obra

Al final del formulario (después del total y antes de las notas internas) hay un apartado
**"Detalle de mano de obra"** que lista cada línea numerada, con un campo para escribir su
**descripción**:

```
1 - Construcción - 20 hs: [descripción]
2 - Construcción - 30 hs: [descripción]
3 - Montaje - 20 hs: [descripción]
```

No es un texto aparte: se arma solo desde las líneas. Si agregás una línea aparece su fila; si
quitás una del medio, la numeración se reacomoda; cada línea conserva su propia descripción. Es
distinto de las **notas internas** del presupuesto. El detalle también aparece en la vista del
presupuesto, **debajo del total y sin precios** (las líneas sin descripción igual se listan). Todos
los que arman presupuestos pueden escribir las descripciones, tengan o no permiso de precios.

Si este presupuesto está vinculado a un proyecto que ya tiene horas reales cargadas — un
"vincular a un proyecto existente" (vinculado desde la creación, ver arriba) o un adicional que
ya generó su subproyecto estando en borrador (ver "Generar Proyecto" más abajo) — al lado de la
**Cantidad** de cada rubro aparece un texto informativo **"Ya cargado en el proyecto: X hs"** (suma las
horas de empleados y las **horas manuales** del proyecto) apenas se elige ese rubro, y si ya hay horas cargadas para algún rubro se ve además un aviso
arriba de toda la sección. Es solo para tener visibilidad — nunca autocompleta ni pisa lo que
estés escribiendo.

## Líneas de Materiales

Cada línea tiene **Material** (se puede buscar o crear uno nuevo al vuelo sin salir del
formulario), **Proveedor**, **Cantidad**, **Unidad**, y — con permiso para ver costos — el
**costo real** del material y un **margen %**, con los que se calcula solo el precio al cliente.
La **Cantidad** admite decimales y las flechitas suben y bajan de 0,1 en 0,1 (ej. 2,5 m).

En pantallas anchas (desde una laptop de 1024 px) las líneas se muestran como una **tabla alineada** bajo un encabezado
(Material, Proveedor, Cant., Unidad, Costo real, Margen %, Total): los textos largos se cortan con
"…" y el margen en pesos y el precio por unidad se ven en la columna Total (el precio por unidad
al pasar el mouse). En pantallas angostas (menos de unos 960 px: celular y tablet vertical) cada línea es una **tarjeta** (en tablet material y proveedor van lado a lado) con todos sus campos
apilados.

### Elegir y crear el material

El material es una lista con búsqueda: escribís para filtrar y, si no existe, aparece
**"Agregar «…»"** para crearlo ahí mismo (pide además su unidad y, con permiso de costos, el
proveedor y el costo). El material **siempre se elige del catálogo**: ya no se puede dejar
texto libre sin vincular.

### Proveedor de cada línea

El costo de un material **depende del proveedor** (ver el tema **Materiales**). Al elegir un
material de la lista, el proveedor queda en **"Sin especificar"** y el costo es el que tenga
cargado ese proveedor — elegir otro es opcional. El selector de proveedor muestra cada uno con
su precio (los que tienen precio primero, de menor a mayor) para poder compararlos, y también
permite crear uno nuevo escribiendo el nombre.

- **Cambiar de proveedor** cambia el costo de la línea al precio de ese proveedor.
- Si el proveedor elegido **no tiene precio** para ese material, el costo queda vacío: se carga
  a mano y queda guardado en el catálogo como el precio de ese proveedor.
- **Editar el costo** de una línea actualiza el precio de **ese proveedor** en el catálogo (y
  queda en el historial de costos). Guardar el presupuesto sin tocar el costo no genera nada.
- Sin permiso de costos se ve el nombre del proveedor, pero no su precio.

El proveedor es un dato interno: **no aparece** en la vista ni en la impresión para el cliente.

**Importante**: un material que todavía no tiene costo cargado para el proveedor elegido **no se
puede presupuestar** — hay que cargarlo en la línea o desde el catálogo de Materiales.

### Antigüedad del costo

Con permiso de costos, debajo del campo **Costo real** aparece un texto chico que dice desde
cuándo viene ese precio:

- **"Actualizado hace X"** (minutos, horas, días, meses o años): el costo de la línea es el mismo
  que tiene cargado ahora el proveedor en el catálogo, y esa es la antigüedad de ese precio.
- **"Actualizado en este presupuesto"**: editaste el costo recién, en esta misma edición.
- **"Precio desactualizado"** (en rojo, con un botón **"Actualizar a $X"**): el precio de ese
  proveedor cambió en el catálogo **después** de que esta línea se cargó o se guardó por última
  vez. El botón trae ese precio nuevo **a la línea** y recalcula el precio al cliente con el
  margen de esa línea — el catálogo no se modifica, ya está al día.

Esto se ve solo con permiso de costos y solo mientras el presupuesto está en **Borrador**.

### Importar materiales desde Excel

Botones **"Descargar plantilla modelo"** e **"Importar Excel"**. El sistema busca una hoja llamada
"Materiales" dentro del archivo (si no la encuentra, usa la primera hoja) y reconoce las
columnas aunque tengan nombres parecidos (ej. "cant" o "qty" para cantidad). Las columnas son:
**Descripción, Cantidad, Unidad, Kg x mL, Proveedor, Costo Unitario y Moneda**. El costo puede
quedar vacío, y si no hay moneda se usa la del presupuesto.

Al importar, los materiales, unidades y proveedores que todavía no existan **se crean en el
catálogo**, y el costo del Excel pasa a ser el precio de ese proveedor (nunca el precio al
cliente). Después las filas se agregan al formulario con margen 0%, para seguir editando y
guardando de la forma normal.

### Descargar los materiales a Excel

El botón **"Descargar Excel"** baja los materiales cargados en el presupuesto, con **las mismas
columnas que la plantilla**: se puede editar y volver a importar. Funciona también antes de
guardar el presupuesto. Sin permiso de costos, las columnas de costo y moneda salen vacías.

## Documentos del presupuesto

Todos los documentos de un presupuesto están **en un solo lugar**: el ícono del **clip** de cada fila del listado (con la cantidad de documentos) abre **"Documentos del presupuesto"**. Es la misma sección que aparece al pie de **Ver / Imprimir** y del formulario de edición, y en el detalle de **Facturación**. Se divide según **quién envió** el documento:

### Enviado al cliente

Si el documento que le mandás al cliente lo armás **por fuera de la aplicación** (en Word o Excel, por ejemplo), podés **guardarlo dentro del presupuesto** para que quede vinculado. El presupuesto se sigue cargando en la aplicación como siempre: el archivo es un agregado.

- **Subir:** botón **"Subir archivos"**. Podés elegir **varios a la vez** (con Cmd/Ctrl o Mayús en el selector) y **seguir sumando** después: no hay un límite de archivos por presupuesto, y los que ya estaban se conservan.
- **Qué se puede subir:** PDF, Word, Excel, JPG y PNG, de hasta **20 MB** cada uno y hasta 10 por vez (si tenés más, se suben en varias tandas).
- **Cuándo:** se puede **subir en cualquier estado**, pero solo se puede **borrar mientras está en Borrador**. Una vez enviado, lo que subiste queda como registro de lo que se le mandó al cliente.
- **Para verlo:** tocá el nombre; se abre en la aplicación y desde ahí se puede descargar.
- **Permisos:** como el archivo trae los precios, solo lo ve quien tiene permiso de ver precios de presupuestos. Para subir o borrar hace falta además el permiso de modificar presupuestos. Sin el permiso de precios, esta división no aparece.
- Cada archivo que se sube o se borra queda en el **Historial** del presupuesto. Al **duplicar** un presupuesto, los archivos **no** se copian.

### Firmado por el cliente

Son los documentos que el cliente **devuelve firmados** al aprobar el presupuesto (la aprobación en la que se apoya la facturación).

- **Cuándo se cargan:** al **aprobar** (ver "Aprobar" más abajo) o **después**, con el presupuesto **Aprobado**, desde **Subir archivos**. Antes de la aprobación esta división dice que se cargan cuando el cliente aprueba.
- **Varios:** igual que arriba, podés elegir varios a la vez y seguir sumando; hasta 10 por vez, de 20 MB cada uno (PDF, Word, Excel, JPG y PNG). Los documentos firmados que ya existían de antes se conservaron.
- **Borrar:** con el presupuesto aprobado se puede borrar uno cargado por error (pide confirmación y queda en el Historial, igual que cada documento que se sube).
- **Quién aprobó:** el botón **Cambiar quién aprobó** de esta división abre el contacto del cliente que aprobó (se puede completar o cambiar sin cambiar de estado).
- **Permisos:** los ve quien ve el presupuesto o Facturación, **sin** necesitar el permiso de precios. Para subir o borrar hace falta el permiso de modificar presupuestos.

## Ver, editar e imprimir

El ícono del ojo abre la **vista** del presupuesto, con los botones **Editar** (solo si está en
**Borrador**), **Enviar** (también solo en Borrador, y solo con permiso de enviar), **Cerrar**,
**Exportar Excel** e **Imprimir** (estos dos, solo con permiso de precios). **Editar** abre directo el formulario de
ese presupuesto, sin volver al listado: es útil cuando se llega por un acceso directo y lo que se
quiere es modificarlo. **Enviar** hace lo mismo que el ícono del listado: abre la confirmación de
envío al cliente, sin tener que cerrar la vista y buscarlo en la tabla.

**Exportar Excel** descarga un archivo `.xlsx` con el número del presupuesto como nombre. Tiene **lo mismo que
la copia impresa** y en el mismo orden: encabezado con el logo, datos, mano de obra, materiales, totales,
detalle de mano de obra, condiciones comerciales y notas. Los importes van como **números** (con formato de pesos o dólares), así se
pueden sumar o modificar en la planilla. Lo que cambies en el Excel **no** cambia el presupuesto en la
aplicación; si vas a mandar esa versión modificada, subila en **Archivos del presupuesto**.

**Unificar ítems** (interruptor abajo a la izquierda de la vista, solo con permiso de precios) muestra **toda la
mano de obra en un solo ítem** y **todos los materiales en otro**, cada uno con su total:

- En **Mano de obra** se listan debajo las descripciones de cada línea con su rubro adelante ("Soldadura: …"). Una
  línea sin descripción muestra solo el rubro. Por eso no se repite la sección **Detalle de mano de obra**.
- En **Materiales** va solo el total, sin la lista.
- Los totales del pie y las bonificaciones no cambian. El total de cada ítem es antes de la bonificación.
- Vale para **Imprimir** (guardar como PDF) y para **Exportar Excel**.
- La elección **se guarda en el presupuesto**: la próxima vez abre igual, en cualquier estado, y se conserva al
  duplicarlo. Si no tenés permiso para modificar presupuestos, podés usarlo pero vale solo para esa vez.

**Vista previa desde la edición:** el formulario tiene un botón **Vista previa** (junto a Guardar y seguir) que abre esa misma vista sin cerrar el formulario, para
ver cómo queda el presupuesto mientras lo armás. Si hay **cambios sin guardar** (o el presupuesto es nuevo) el botón dice **Guardar y ver vista previa**: guarda
primero, igual que **Guardar y seguir**, porque la vista muestra lo guardado. Sin cambios, solo abre la vista. Al cerrarla volvés al formulario, tal como lo dejaste;
en esa vista no están **Editar** ni **Enviar** (ya estás editando, y **Enviar** tiene su propio botón en el formulario).

El mismo botón **Enviar** está también en el propio formulario de edición del presupuesto (junto
a Cancelar y Guardar), con la misma condición: Borrador y permiso de enviar.

Si el presupuesto nació de un Pedido de Cotización, en las acciones de la fila hay un ícono de
**"Ver pedido de cotización"** que abre ese pedido directamente (también se llega tocando el chip
con el código del pedido, al lado del estado).

## Edición simultánea

Un presupuesto en borrador solo lo puede editar una persona a la vez. Si alguien ya lo tiene
abierto y vos también entrás a "Editar", lo vas a poder ver todo igual, pero con un aviso
("Fulano tiene este presupuesto en edición ahora mismo") y sin poder cambiar nada ni guardar —
los campos quedan atenuados y no responden al click. Apretando **Reintentar** volvés a chequear
si ya se liberó.

El presupuesto queda disponible de nuevo en cuanto la otra persona guarda o cierra el diálogo.
Por ahora no hay un tiempo límite: si alguien lo deja abierto y se va sin cerrarlo (se le cerró
la laptop, por ejemplo), el presupuesto queda tomado hasta que vuelva y lo cierre o guarde — no
hay todavía una forma de "forzar" la entrada. Si esto te genera un problema real en el uso
diario, avisá para priorizarlo.

## Historial

Al pie del formulario de edición, y también en **Ver / Imprimir**, hay una sección
**Historial** con todos los cambios que tuvo el presupuesto: quién agregó o quitó qué
material o rubro de mano de obra, quién cambió un dato general (título, cliente, notas, etc.)
y quién lo envió, aprobó o rechazó — con fecha y, si corresponde, el motivo. Se ve aunque no
tengas permiso para editar: si armaste un presupuesto y después alguien le borró materiales o
cambió un valor, lo vas a ver ahí.

Los montos respetan los mismos permisos que el resto del presupuesto: sin ver precios de mano
de obra no vas a ver esos valores en el historial, y sin ver costos de materiales tampoco vas
a ver esos. Lo que sí se ve siempre es **qué** cambió y **quién** lo hizo, aunque el valor en
sí quede oculto.

## El ciclo de estados

**Borrador** → **Enviado** → **Aprobado** o **Rechazado**.

- **"Enviar"**: pasa de Borrador a Enviado. **Requiere un permiso aparte** del de editar
  presupuestos: quien arma el presupuesto puede cargarlo y modificarlo todo lo que necesite,
  pero no necesariamente ponerlo en manos del cliente. Si no tenés ese permiso, el botón no
  aparece (ver el tema **Pedidos de Cotización**). La confirmación pide, de forma **opcional**, el
  **N° de presupuesto del cliente** (ver más arriba).
- **"Aprobar"**: opcionalmente se completa quién lo aprobó (un contacto/Supervisor del
  cliente) y se pueden subir los **documentos firmados** (uno o **varios a la vez**, o subirlos más adelante desde **Documentos del presupuesto**). El contacto se
  elige de una lista con búsqueda; si no está cargado, se escribe su nombre y se elige
  **"Agregar «nombre»"** para darlo de alta ahí mismo (pide nombre y apellido) sin salir del
  diálogo. Una vez aprobado, los documentos firmados se **suman, se ven y se borran** desde
  **Documentos del presupuesto** (el clip del listado), en la división **Firmado por el cliente**; ahí mismo, **Cambiar quién aprobó** vuelve a abrir este diálogo solo
  para el contacto del cliente.
- **"Rechazar"**: pide un **motivo obligatorio**.

### Quién sigue la respuesta del cliente

Quien **envía** el presupuesto queda como **responsable del seguimiento**: es quien tiene que conseguir
la respuesta del cliente. No hay que elegirlo ni hay diálogo extra, se guarda solo al apretar "Enviar".
Se ve como **"Seguimiento: Nombre"** al pasar el cursor (o tocar, en el celular) sobre el estado
**Enviado** del listado, y dentro de **Ver / Imprimir** (esa línea **no sale en la copia impresa**).

Mientras el presupuesto siga **Enviado**, el responsable lo ve en su pantalla de inicio, en la tarjeta
**"Presupuestos esperando respuesta"**. Sale de ahí cuando se carga la **aprobación** o el **rechazo**, y
**cualquier persona con permiso para modificar presupuestos puede cargarla**, no solo el responsable.
Aprobar o rechazar no cambia quién figura como responsable: queda como historial. Los presupuestos que
ya estaban enviados antes de esta función toman como responsable a quien los envió, si ese dato quedó
registrado; si no, no tienen responsable y no aparecen en ninguna tarjeta.

**Rechazado es un estado final**: a diferencia de las OCAs, un Presupuesto rechazado no tiene
un botón de "corregir" — la forma de arrancar de nuevo es **Duplicarlo** (ver abajo). Por eso el
listado **no muestra** los rechazados por defecto (ver tema **Filtros de los listados**).

Si el presupuesto nació de un Pedido de Cotización, antes de llegar a "Enviado" pasa por un
ida y vuelta interno entre quien lo arma y gerencia. Cuando el presupuesto ya tiene cargados los
rubros y los materiales, el responsable usa el botón **"Entregar a gerencia"** — está acá mismo,
en la fila del presupuesto — y elige quién lo recibe: el pedido pasa a **A validar** y gerencia
carga los márgenes y lo envía (ver el tema **Pedidos de Cotización**). Apenas el presupuesto se
envía al cliente, el Pedido de Cotización se marca automáticamente como cumplido y se **avisa a
todos los que participaron del pedido** (responsables actuales y anteriores, quien cargó el pedido
y quien armó el presupuesto, menos quien lo envió) — con una entrada en la **campanita** del
header, la notificación al celular si la tiene activada, y un registro en la línea de tiempo del
pedido. Si el presupuesto no nació de un pedido, el aviso le llega solo a quien lo armó.

## Bonificación

Botón **"Bonificación"** (solo con permiso para ver precios), disponible únicamente sobre
presupuestos **Enviados**. Dos porcentajes independientes — uno para mano de obra y otro para
materiales, entre 0 y 100 — que se aplican sobre los totales, sin tocar las líneas originales.

**Un presupuesto aprobado ya no admite bonificaciones**: el descuento se negocia mientras el
cliente decide, y una vez aprobado queda fijo. Es lo que permite facturar sobre un importe que
no cambia. Si hay que ajustar el descuento, hay que hacerlo antes de aprobar. Cada cambio de
bonificación queda registrado en la auditoría con el valor anterior y el nuevo.

## Los totales son "+ IVA"

Todos los importes de un presupuesto son **netos**: el total lleva la leyenda **"+ IVA"** al lado
(en el listado, el formulario, el Ver/Imprimir y la pestaña Presupuesto del proyecto). El IVA se
calcula recién al facturar (ver el tema **Facturación**).

Los presupuestos **aprobados** muestran en el listado un cartel con su **estado de facturación**
(*Sin facturar*, *Facturado parcial*, *Facturado* o *Facturado y cobrado*), visible para quien tiene
acceso a Facturación. Tocarlo lleva directo al detalle de facturación de ese presupuesto, donde se
ve cuánto queda por facturar y se registran las facturas.

## Generar Proyecto

Botón **"Generar Proyecto"**, disponible cuando el presupuesto está **Aprobado** y todavía no
generó ninguno. Crea el Proyecto real (nuevo o subproyecto, según lo elegido al crear el
presupuesto — ver arriba) y lo deja vinculado a este presupuesto. Solo se puede usar una vez
por presupuesto. **No aplica a "vincular a un proyecto existente"**: ese caso no tiene nada que
generar, ya quedó vinculado desde que se creó el presupuesto (ver arriba) — nunca muestra este
botón.

**Excepción para borradores viejos de "adicional de…"**: si el presupuesto quedó marcado así antes de
que existiera el módulo Adicionales, el botón aparece también estando todavía en **Borrador** — no hace falta esperar a aprobarlo. Sirve
para el caso típico de un adicional donde todavía no se sabe el alcance real (horas, materiales)
pero ya hay que empezar a trabajar: se genera el subproyecto de una, se van cargando horas ahí
(ver el tema **Proyectos**), y el presupuesto se sigue terminando de armar en paralelo — cada vez
que se guarda, las bolsas de horas por rubro del subproyecto se actualizan con lo que tenga el
presupuesto en ese momento. Una vez que el presupuesto ya generó su proyecto, no se puede
cambiar a qué proyecto está vinculado. Proyecto nuevo o vinculación a uno existente siguen
necesitando que el presupuesto esté aprobado.

## Duplicar

Botón **"Duplicar"**, disponible en cualquier estado. Crea un **Presupuesto nuevo en
Borrador** con el mismo cliente, planta, moneda, fechas y todas las líneas de mano de obra y
materiales — es la forma de volver a cotizar algo parecido, o de rearmar un presupuesto
rechazado desde cero. Las descripciones del Detalle de mano de obra y las líneas por días también
se copian, igual que la descripción con formato y las condiciones comerciales propuestas (anticipo y actualización).

Si el original venía de un **Pedido de Cotización**, al duplicar se pregunta una sola cosa: si
el duplicado **sigue vinculado al mismo PC** (hereda su N° de cotización del cliente, y cliente
y planta quedan bloqueados igual que en el original) o **nace libre, sin PC** (cliente y planta
se pueden editar, y no tiene N° de cotización del cliente hasta que se lo vincule a una PC).
Un presupuesto que no venía de un PC se duplica directo, sin preguntar nada. El **N° de presupuesto
del cliente** no se copia: el duplicado es otro presupuesto y el cliente le asignará su propio número.

**Presupuesto de un adicional:** el duplicado queda **vinculado al mismo adicional** (no huérfano), con
los materiales y la mano de obra como punto de partida; el diálogo lo aclara. Un adicional tiene **un
solo presupuesto en curso a la vez**: si ya hay uno que no fue rechazado, el botón Duplicar queda
deshabilitado ("El adicional ya tiene un presupuesto en curso"). Es la forma de rehacer un presupuesto
rechazado de un adicional (también se puede desde la ficha del adicional con "Nuevo presupuesto").

## Quién ve precios y costos, y quién puede enviar

El acceso al módulo lo da un permiso general, pero hay tres cosas que se gatean por separado:
**ver los costos**, **ver los precios de mano de obra** y **enviar el presupuesto al cliente**.

- Sin permiso de **costos**, no se ve el costo real de los materiales.
- Sin permiso de **precios**, no se ven los **valores de mano de obra** (valor unitario, moneda y
  total de cada rubro), ni el **total general** del presupuesto (porque incluye la mano de obra),
  ni la **Bonificación**, ni las Tarifas por Rubro del cliente. **Los precios y el margen de los
  materiales NO dependen de este permiso**: cualquiera con acceso a Presupuestos los ve y carga
  el margen. Quien no tiene este permiso ve, en lugar del total general, el **subtotal de
  Materiales** (la suma de las líneas que ve, sin bonificación).
  - **La mano de obra se puede cargar igual**: quien no tiene este permiso agrega, edita y quita líneas
    de mano de obra (rubro, cantidad y descripción), pero **no ve ni define los valores**. Al guardar,
    las líneas que ya existían **conservan su valor** (el total se recalcula con la cantidad nueva), y
    las líneas nuevas —o las que cambian de rubro— quedan **sin valor (0)** hasta que alguien con
    permiso de precios las complete. La Tarifa por Rubro del cliente no se actualiza con sus cargas.
  - **No puede enviar ni imprimir.** El botón "Enviar" no aparece (aunque tenga el permiso de
    enviar) y en "Ver" no hay botón "Imprimir": lo que saldría sería un presupuesto incompleto,
    sin la mano de obra.
- Sin permiso de **enviar**, no aparece el botón **"Enviar"**: se puede armar el presupuesto
  completo pero no presentarlo al cliente. Es el caso típico de quien cotiza a partir de un
  Pedido de Cotización y se lo entrega a gerencia para que lo revise y lo envíe.

Ojo con una combinación: el precio al cliente se calcula como costo + margen, así que quien ve el
precio y el margen de un material puede deducir su costo. Para cargar el margen hace falta ver el
costo real (permiso de **costos**), por eso el perfil que arma materiales necesita ese permiso.

Alguien sin permiso de precios igual puede armar el presupuesto — crear y editar, cargar la mano de
obra (rubro y cantidad) y los materiales con su margen, duplicarlo y generar el proyecto — pero no ve
ni define los valores de mano de obra, ni envía ni imprime.

<!-- ref: conmomet-app/src/utils/api.ts, conmomet-app/src/components/common/RichTextEditor.tsx, conmomet-app/src/components/common/RichTextView.tsx, conmomet-app/src/utils/richText.ts, api_conmomet/helpers/richText.js, api_conmomet/services/budgetCommercialTerms.js, FLOWS.md §110, conmomet-app/src/components/common/useDiscardGuard.tsx, FLOWS.md §89, FLOWS.md §79, conmomet-app/src/components/common/BudgetAwaitingResponseAlert.tsx, conmomet-app/src/app/dashboard/additionals/[id]/page.tsx, conmomet-app/src/app/dashboard/budgets/page.tsx, conmomet-app/src/components/budgets/BudgetPreviewDialog.tsx, conmomet-app/src/components/common/ListFilters.tsx, conmomet-app/src/utils/materialsExcel.ts, conmomet-app/src/components/common/CreatableSelect.tsx, api_conmomet/controllers/budgetController.js, api_conmomet/services/projectFactory.js, api_conmomet/controllers/quoteRequestController.js, api_conmomet/services/quoteRequestLogService.js, conmomet-app/src/components/budgets/TotalWithTax.tsx, conmomet-app/src/components/clients/ClientContactSelect.tsx, conmomet-app/src/components/quote-requests/QuoteRequestDueChip.tsx, conmomet-app/src/utils/billing.ts, api_conmomet/services/budgetMaterialService.js, api_conmomet/controllers/additionalController.js, conmomet-app/src/utils/apiErrors.ts, api_conmomet/services/auditLogService.js, api_conmomet/helpers/budgetAuditDiff.js, api_conmomet/helpers/budgetAuditDescribe.js, api_conmomet/helpers/budgetTotals.js, conmomet-app/src/components/budgets/BudgetHistoryPanel.tsx, conmomet-app/src/components/budgets/MaterialCostStatusLine.tsx, conmomet-app/src/utils/materialPrices.ts, conmomet-app/src/utils/dates.ts, FLOWS.md §35, FLOWS.md §19c, conmomet-app/src/components/projects/ManualHoursPanel.tsx, api_conmomet/controllers/manualHoursController.js, api_conmomet/services/projectHoursService.js , conmomet-app/src/components/budgets/BudgetAttachmentsSection.tsx, api_conmomet/controllers/budgetAttachmentController.js, conmomet-app/src/utils/budgetDocument.ts, conmomet-app/src/utils/budgetExcel.ts -->
