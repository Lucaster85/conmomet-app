## ¿Qué es el módulo de Proyectos?

Es donde vive cada obra/proyecto de la empresa. Se ubica en **Gestión de Clientes → Proyectos**.
Un proyecto puede crearse a mano acá, o nacer automáticamente al **generar el proyecto desde un
Presupuesto** (ver el tema **Presupuestos**) — en ese caso ya viene con cliente, planta y horas
presupuestadas precargadas, desglosadas por rubro (ver abajo).

## El listado arranca mostrando solo los proyectos vivos

Por defecto, el listado **no muestra** los proyectos **Completados** ni **Cancelados** (ver tema
**Filtros de los listados**).

## Horas por Rubro

En la pestaña **Resumen** de la ficha del proyecto, las horas presupuestadas ya no son un único
total: se muestran **desglosadas por rubro** (Montaje, Construcción, etc. — los mismos rubros
que se usan en Presupuestos), cada una con su propia barra de presupuestado vs. cargado. Las
horas que se cargan en **Carga de Horas** sin elegir rubro caen en una bolsa aparte llamada
**"Generales"**, que también se muestra ahí. Abajo de las bolsas por rubro se ve el total propio
y el total consolidado (propio + subproyectos).

### Cómo leer cada barra: simples, al 50% y al 100%

Dentro de cada barra, lo **cargado** se pinta en tres colores según el tipo de hora, sobre el fondo verde claro de lo
presupuestado:

- **Verde**: horas **simples** (también las horas manuales).
- **Ámbar**: horas con **recargo del 50%**.
- **Violeta**: horas con **recargo del 100%**.

Abajo de la barra, una leyenda cuenta las **horas reales** de cada tipo, por ejemplo "30 hs simples · 10 hs al 50% · 5 hs
al 100%". Ojo con el largo de cada tramo: en lo cargado del proyecto una hora al 50% **pesa 1,5** y una al 100% **pesa 2**,
así que ese ejemplo ocupa 30 + 15 + 10 = **55 hs** de la bolsa (es lo que dice el número de la barra). Si no hay horas con
recargo, la barra es toda verde y no hay leyenda. Si lo cargado supera lo presupuestado, el número se ve en rojo y la barra
queda con borde rojo. Los totales (propio y consolidado) se leen igual, sumando solo los rubros que cuentan.

### Rubros que no suman al total

Para el sistema una hora es una hora, sea del tipo que sea. Lo que se configura es si un rubro **cuenta o no en el
total de horas del proyecto**. En **Configuración → Rubros de Presupuesto**, al crear o editar un rubro de horas o de
días, el interruptor **"Suma al total de horas del proyecto"** viene prendido; apagalo para rubros que se miden aparte,
como las **horas de grúa**. Un rubro apagado:

- **conserva su propia barra** (presupuestado vs. cargado) en el Resumen del proyecto y del adicional, con la marca
  **"No suma al total"**;
- **no entra en los totales**: ni lo cargado ni lo presupuestado de ese rubro se suman al **total propio**, al
  **consolidado**, a las horas del listado de adicionales ni al **avance de horas** de Facturación (que compara lo
  cargado contra lo presupuestado: los dos lados dejan afuera ese rubro).

Todos los rubros existentes siguen sumando hasta que se apague el interruptor. Las horas tienen que cargarse en
**Carga de Horas** eligiendo ese rubro; las que se cargan sin rubro caen en **"Generales"**, que siempre suma.

Lo **cargado** de cada rubro es la suma de las **horas de los empleados** (aprobadas, con las horas con recargo
ponderadas: una hora al 50% cuenta 1,5 y una al 100% cuenta 2, así que 7 horas con 1 al 50% suman 7,5) y las **horas
manuales** (ver más abajo). Cuando un rubro tiene horas manuales, debajo de su barra se ve el
desglose, por ejemplo "20 hs empleados + 15 hs manuales".

La lista **Horas Cargadas** de la pestaña Horas muestra cada registro en **Simples / 50% / 100%**: las horas con
recargo están *dentro* de lo trabajado, así que 11 horas con 2 al 50% se ven como **9 simples + 2 al 50%** (la misma
lógica que la gestión de horas de las OCAs).

## Horas manuales

Sirven para registrar horas que **no son de ningún empleado** y verlas descontadas de la bolsa del
rubro: por ejemplo, "20 hs de Construcción: armado en taller". Es un registro para **estimar y
presupuestar mejor** después ("estimé 100 hs y me llevó 120"). Se cargan desde la pestaña **Horas** de
la ficha del proyecto (y desde la ficha de un adicional), arriba de la lista de horas de empleados.

- **Cargar**: botón **"Cargar horas manuales"**. Elegís el **rubro** (cada uno dice cuántas horas le
  quedan, o **Generales**), las **horas**, la **fecha** (por defecto hoy; no puede ser futura) y un
  **detalle** obligatorio. Si con esas horas el rubro se pasa de lo presupuestado, el formulario lo
  avisa, pero **deja guardar igual**. Solo se pueden cargar a rubros que tengan bolsa en el proyecto.
  No se pueden cargar en un proyecto **completado o cancelado**.
- **Anular**: una carga equivocada no se edita ni se borra: se **anula** con un **motivo** obligatorio.
  Deja de descontar de la bolsa y queda en la lista **tachada**, con quién la anuló, cuándo y por qué.
- **Qué NO tocan**: las horas manuales **no modifican el presupuesto** (ni las bolsas ni los precios),
  ni las horas de los empleados, ni la **liquidación**, ni las **OCAs**, ni el **costo de mano de obra**
  del proyecto (no tienen empleado ni tarifa). Solo se suman a lo consumido de cada rubro, también en el
  listado de proyectos y adicionales, en "Ya cargado en el proyecto" del presupuesto y en el avance de horas de
  Facturación.
- **Permisos**: son los mismos de la Carga de Horas — ver, cargar y anular horas.
- Un proyecto con horas manuales **activas** no se puede eliminar (las anuladas no cuentan); la forma de
  darlo de baja es cambiarlo a "Cancelado".

Si el presupuesto tenía un **rubro repetido** en varias líneas (ej. dos líneas de Construcción con
precios distintos), las horas de ese rubro se **suman en una sola bolsa**. Si el rubro es **por
días**, las horas cotizadas son **días × 9**: 2 días cotizados aparecen como 18 hs. En la pestaña
**Presupuesto** del proyecto cada línea se ve como "2 días (18 hs)" o "20 hs", con su descripción.
El total de esa pestaña lleva la leyenda **"+ IVA"**: los importes son netos.

## Adicionales y subproyectos

Los **adicionales** (trabajos urgentes que arrancan sin pedido de cotización ni presupuesto aprobado)
tienen su propio módulo: **Gestión de Clientes → Adicionales** (ver el tema **Adicionales**). Un
adicional es un proyecto más, con o sin proyecto padre, con código **A-AAAA-NNN**.

- El **listado de Proyectos ya no muestra adicionales**: ni los que tienen padre ni los sueltos. Se
  listan solo en Adicionales (los selectores de proyecto de Carga de Horas, OCAs y asignaciones sí
  los incluyen).
- En la ficha de un proyecto, la pestaña **Adicionales** lista los adicionales que dependen de él, como
  **A-2026-001 ↳ P-2026-063**, y su botón **"Nuevo Adicional"** es un **atajo**: abre el alta del módulo
  Adicionales con este proyecto ya puesto como padre. Un adicional no tiene esta pestaña (no se admiten
  más de 2 niveles).
- Si entrás a la ficha de un proyecto que **es un adicional**, arriba aparece un aviso con un enlace
  para ir a su ficha en Adicionales, donde se gestiona (materiales, descripción, padre, presupuesto).
  En un adicional no aparece "Vincular Presupuesto".

Los adicionales anteriores a esta función (**P-2026-063.1**, subproyectos que nacieron de un
Presupuesto "adicional de…") conservan su código y aparecen también en el módulo Adicionales. Si
quedó un **borrador viejo** de ese tipo, sigue generando su subproyecto con el botón "Generar Proyecto"
como antes (ver el tema **Presupuestos**); mientras el presupuesto esté en borrador, cada vez que se
guarde se actualizan las bolsas de horas por rubro del proyecto.

## Seguimiento

Cada proyecto tiene una pestaña **Seguimiento**, donde se van dejando notas de seguimiento con **fecha, hora y
autor** (y fotos opcionales): qué se compró, qué se hizo. Se carga igual desde el celular que desde la
computadora. Es un registro de solo agregar. Ver el tema **Seguimiento de proyectos y adicionales**.

## Vehículos utilizados

En la pestaña **Pañol** de la ficha del proyecto, el primer sector muestra **qué grúas y vehículos se usaron**. No hay que
cargar nada ahí: sale solo de la **Carga de Horas**, de los registros **aprobados** que tienen una grúa/vehículo elegido
(los de concepto de horas de grúa). Por cada vehículo se ven las **horas de uso**, la cantidad de **días** y el **primer y
último uso**.

- **Horas de uso** son las del vehículo, no las de las personas: si dos empleados cargan la misma grúa de 7 a 16, son
  **9 horas** de grúa, no 18. Son horas reales: el recargo del 50% o del 100% no las aumenta. Por eso pueden no coincidir
  con las barras del Resumen.
- Si el proyecto tiene **adicionales**, la lista los incluye y la columna **Dónde** dice en cuál se usó cada vehículo. El
  botón **"Ver solo los de este proyecto"** los saca.
- Un vehículo eliminado de la flota se sigue viendo, marcado como **"Eliminado"**.
- Es distinto de **Grúas y vehículos asignados**, más abajo: eso son las entregas y devoluciones registradas en
  **Asignaciones**.

Si falta un vehículo, revisá en Carga de Horas que el registro tenga elegidos el **proyecto** y la **grúa**, y que esté
aprobado. La pestaña Pañol se ve con el permiso de ver asignaciones.

## Asignar Supervisores del Cliente

Dentro de la ficha de un proyecto hay una sección **"Asignación de Supervisores"**: se eligen,
como chips, los Supervisores ya cargados para el cliente de ese proyecto (ver el tema
**Clientes**). Si el cliente todavía no tiene ningún supervisor cargado, el sistema lo avisa y
pide configurarlos primero desde la sección Clientes.

Esta asignación es la que habilita, más adelante, cargar horas **PEP OCA/PEP Regular** con ese
supervisor en **Carga de Horas** (ver ese tema para el detalle) — sin un supervisor asignado al
proyecto, esa opción no aparece.

## Buscar y filtrar

Arriba del listado hay una barra de búsqueda y tres filtros: **Cliente**, **Planta** (se acota según
el cliente elegido) y **Estado**. Como ya se dijo más arriba, los adicionales no aparecen acá aunque
tengan un proyecto padre.

La barra busca por:

- **código** o **nombre** del proyecto;
- **N° de cotización del cliente**: el número con el que el cliente identificó su pedido, cargado en
  el **Pedido de Cotización** (PC) del presupuesto del proyecto;
- **N° Pres. Cliente**: el número con el que el cliente identifica nuestro presupuesto (el que
  traen sus órdenes de compra). Se ve en la columna **Presupuesto** (ver abajo).

## Columna Presupuesto

El listado destaca el **N° de presupuesto del cliente**, igual que **Facturación**; debajo, más chico,
va nuestro número de presupuesto. Si el presupuesto no tiene el número del cliente cargado, dice
**«Sin N° de pres. cliente»** en gris. Tocando nuestro número se abre la vista **Ver / Imprimir** del
presupuesto **en una ventana, sin salir de Proyectos** (es de solo lectura; trae el botón **«Abrir en
Presupuestos»** para seguir en el módulo, donde se edita o se envía). Lo mismo en la ficha del proyecto,
pestaña **Presupuesto**, con el botón **«Ver presupuesto»**. Si el proyecto no tiene presupuesto, dice
«Sin presupuesto». La columna solo la ve quien puede ver **Presupuestos**.

## N° de cotización del cliente

El listado tiene una columna **«N° Cot. Cliente»** (en el celular, una línea más en cada tarjeta) y
la ficha del proyecto, en la pestaña **Resumen**, muestra **N° Cotización Cliente** junto con el
código de la PC. El número sale del **Pedido de Cotización** del presupuesto del proyecto: si el
proyecto no nació de un presupuesto con PC, se ve «—» en el listado y la línea no aparece en la ficha.
Si el proyecto tuvo más de un presupuesto, se toma el más reciente que no esté rechazado.

Lo ve cualquiera que tenga acceso a Proyectos (no es un precio, es el número con el que se habla con
el cliente en obra). El código de la PC es un **link** al pedido de cotización solo para quien puede
ver **Pedidos de Cotización**; para el resto es texto.

## Pliego del pedido de cotización

Si el Pedido de Cotización del proyecto tiene archivos cargados (el pliego, planos, cómputos…), se
pueden abrir sin salir de Proyectos:

- **En el listado**, al lado del N° de cotización del cliente hay un **ícono de documento** (en el
  celular, al lado de la línea «N° Cot. Cliente» de cada tarjeta).
- **En la ficha del proyecto**, arriba a la derecha, el botón **Pliego**. Se ve desde cualquier
  pestaña.

Si la PC tiene **un solo archivo**, se abre directo. Si tiene **varios**, el ícono muestra cuántos
son (y el botón dice, por ejemplo, «Pliego (3)»): al tocarlo aparece la lista y elegís cuál abrir.

El archivo se abre en la ventana de vista previa de la app (PDF e imágenes a la vista, Word y Excel
con el visor de Microsoft); **no se descarga**, salvo que toques **Descargar** en esa ventana (ver
**Ver documentos**). Si la PC no tiene archivos, o el proyecto no salió de un presupuesto con PC, el
ícono y el botón no aparecen. Lo ve cualquiera con acceso a Proyectos, igual que el N° de cotización;
para agregar o quitar archivos hay que ir a **Pedidos de Cotización**.

<!-- ref: conmomet-app/src/components/projects/QuoteRequestFilesButton.tsx, conmomet-app/src/app/dashboard/additionals/page.tsx, conmomet-app/src/app/dashboard/projects/page.tsx, conmomet-app/src/app/dashboard/projects/[id]/page.tsx, conmomet-app/src/components/common/ListFilters.tsx, api_conmomet/controllers/projectController.js, api_conmomet/services/projectFactory.js, conmomet-app/src/components/budgets/TotalWithTax.tsx, conmomet-app/src/components/budgets/ClientBudgetNumberLabel.tsx, conmomet-app/src/components/projects/ManualHoursPanel.tsx, api_conmomet/controllers/manualHoursController.js, api_conmomet/services/projectHoursService.js, conmomet-app/src/components/projects/VehicleUsageList.tsx, api_conmomet/services/vehicleUsageService.js -->
