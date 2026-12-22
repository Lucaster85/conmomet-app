## ¿Qué es la Carga de Horas?

Es donde se registran las horas trabajadas de cada empleado, día a día. Se ubica en
**Personal → Carga de Horas**. Estas horas son la base de dos cosas importantes: la
**liquidación de sueldos** y la generación de **Remitos / OCAs** para facturarle al cliente.

## Carga Masiva vs Carga Individual

Al abrir **"Nuevo Registro"** hay dos modos:

- **Carga Masiva / Único Bloque**: un mismo horario (mismo ingreso, egreso, proyecto, etc.)
  para **varios empleados a la vez** — por ejemplo, toda una cuadrilla que trabajó de 08:00 a
  17:00 en el mismo proyecto. Se activa solo con elegir más de un trabajador.
- **Carga Individual / Multi-bloque**: para **un solo empleado** que tuvo **más de un bloque de
  horas en el mismo día** — por ejemplo, turno partido, o cambio de proyecto a mitad del día.
  Se pueden agregar tantos bloques como haga falta, cada uno con sus propios datos, y abajo se
  ve el total de horas acumuladas.

## Los datos de un registro

- **Trabajadores**: a quién corresponden las horas. Los empleados **mensualizados** y
  **quincenales** aparecen marcados aparte (ver más abajo).
- **Fecha**: el día trabajado. Determina en qué quincena de pago cae y si es feriado.
- **Ingreso / Egreso**: las horas **regulares se calculan solas** (egreso menos ingreso), no
  hace falta cargarlas a mano.
- **Recargo 50% / Recargo 100%**: a diferencia de las horas regulares, estos **sí se cargan a
  mano** — son la parte de lo trabajado que corresponde pagar con recargo. Para empleados por
  hora, no pueden sumar más que las horas regulares del bloque. **No son horas de más**: están
  *dentro* de lo trabajado. Por ejemplo, de 10:00 a 17:00 son **7 horas**; si cargás 1 hora con
  Recargo 50%, son **6 simples + 1 al 50%** (no 7 + 1). Así se ven en las listas de horas de los
  proyectos y de las OCAs, y así cuentan: **en el proyecto esas 7 horas consumen 7,5** (la hora al
  50% pesa 1,5 y la del 100% pesa 2), y en la liquidación se pagan las 7 horas a tarifa normal más
  el recargo de la que lo lleva.
- **Concepto** (opcional): si el empleado tiene una tarifa especial configurada para ese
  concepto, ese bloque se paga con esa tarifa en vez de la general. Si el concepto es de
  **horas de grúa**, se habilita (y se vuelve obligatorio) elegir la **Grúa / Vehículo**
  correspondiente. Si además elegís el **proyecto**, ese vehículo aparece en **Vehículos utilizados** del proyecto o
  adicional (ver el tema **Proyectos**).
- **Planta / Proyecto**: opcional. Al elegir un proyecto se habilita elegir el **Supervisor**
  del cliente que corresponde a esas horas, y un selector de **Rubro** (ver abajo). Los **adicionales**
  (ver el tema **Adicionales**) aparecen en este selector como cualquier proyecto, con el formato
  **A-2026-001 · nombre (adicional de P-2026-063)** —o "(adicional)" si no tienen proyecto padre—; las
  horas cargadas a un adicional se consolidan en su padre.
- **Rubro** (opcional, solo con proyecto elegido): a qué bolsa de horas presupuestadas del
  **proyecto** corresponden — Montaje, Construcción, etc. (ver el tema **Proyectos**). Es un
  concepto totalmente distinto del campo **Concepto** de arriba (que define cómo se le paga la
  hora al empleado): una misma hora puede tener concepto "General" para el sueldo y rubro
  "Montaje" para el consumo del proyecto. Si no se elige rubro, la hora cuenta para la bolsa
  "Generales" del proyecto. Los rubros **por días** (ver el tema **Presupuestos**) aparecen en
  esta lista igual que los demás y se cargan **en horas**: se descuentan de las horas cotizadas
  del rubro (cada día presupuestado vale 9 hs).
- **PEP OCA / PEP Regular / OCA sin PEP**: con el supervisor elegido, se puede marcar una de las
  tres. **PEP OCA** son horas en planta que sí se facturan al cliente — quedan disponibles más
  adelante para incluirse en un Remito/OCA. **PEP Regular** son horas en planta que no se
  facturan a ningún cliente, pero igual quedan registradas como tales (suman permanencia en
  planta del empleado). **OCA sin PEP** es la combinación inversa a PEP Regular: la hora **sí**
  queda disponible para un Remito/OCA, pero **no** suma permanencia en planta — para cargas que
  se facturan al cliente pero no deben contar como PEP del empleado.
- **Llegada tarde**: marca que la persona llegó tarde ese día. Qué hace depende de quién sea (ver
  abajo); en el listado queda visible como etiqueta.
- **Observaciones**: texto libre para cualquier aclaración.

## Llegadas tarde

Para un **mensualizado o quincenal**, cargando **de a una persona** (modo individual), aparece el
interruptor **"Llegó tarde"**. Al prenderlo:

1. Se indica **cuánto tarde** llegó, en horas y minutos (de a 15).
2. Si corresponde, se tilda **Justificada**. Sin ese tilde queda injustificada y **se descuenta** del
   sueldo.

Al guardar se cargan las horas y, además, queda la falta parcial en **Presentismo**: no hace falta
ir a cargarla. Por ejemplo, si Pérez llegó 2 horas tarde y trabajó en el taller en un proyecto, se
carga el bloque de ese proyecto, se prende "Llegó tarde" y se eligen 2 h.

- Si ese día ya tiene un registro en Presentismo, no se guarda nada y avisa: así no se descuenta dos
  veces la misma llegada tarde. Para sumar otra falta parcial (por ejemplo, además se fue antes), se
  carga desde Presentismo.
- **Anular o corregir las horas no toca la falta.** Si la llegada tarde estaba mal, se edita o se
  elimina en Presentismo.
- El interruptor lo ve quien tiene permiso para cargar en Presentismo.

Para los **jornalizados** y en la **carga masiva** el tilde es solo informativo: a un jornalizado ya se
le pagan las horas que trabajó, y para descontar a un mensualizado o quincenal hay que cargarlo de a
uno o desde Presentismo.

## Feriados trabajados

Si la fecha elegida es un **feriado** y el empleado es por hora, los campos de recargo
desaparecen y se reemplazan por un aviso ("Día feriado — recargo 100%"), quedando en 0
automáticamente. Esto es a propósito: un feriado trabajado ya se paga al doble por su cuenta,
así que sumarle además un recargo manual terminaría pagándolo triple.

## El ciclo de vida de un registro

Un registro puede estar en uno de estos tres estados: **Pendiente**, **Aprobado** o
**Anulado**. No existe un estado "Rechazado".

La forma en que arranca es automática y depende de quién carga las horas:

- Si un encargado o administrador carga horas **de otra persona**, el registro nace
  **Aprobado** directamente.
- Si alguien carga **sus propias horas**, el registro nace **Pendiente** y necesita que
  alguien con permiso lo apruebe (botón de tilde verde en el listado).

Desde Pendiente o Aprobado, un registro se puede pasar a **Anulado** en cualquier momento
(salvo las excepciones de abajo).

## Si hay un error: anular y corregir

No hay una forma de editar un registro ya cargado. Para corregir un dato mal cargado, hay que
**Anular** el registro (con un motivo opcional) — el sistema abre automáticamente un formulario
nuevo precargado con los mismos datos, para corregirlos y guardarlo de nuevo. Mismo criterio
que "Corregir y Duplicar" en las OCAs.

Dos cosas a tener en cuenta al anular:

- **No se puede anular** (ni cargar) un registro que caiga en una **quincena ya cerrada o
  pagada**.
- Si el registro ya estaba incluido en un **Remito/OCA**, anularlo lo **desvincula** de esa
  OCA — la OCA en sí queda como estaba, solo se libera esa línea de horas.

## Empleados mensualizados y quincenales

Los empleados con sueldo fijo (mensualizados o quincenales) se distinguen con la etiqueta
**"(Mensualizado)"** o **"(Quincenal)"** en el selector de trabajadores. Como su sueldo no
depende de las horas trabajadas, en el listado no se les muestra el detalle de
ingreso/egreso/horas regulares — solo lo demás (recargos, proyecto, PEP, etc.). El comportamiento
es el mismo para ambas figuras; la única diferencia entre ellas está en la liquidación (ver
**Liquidación de Sueldos**).

## Horas sin empleado: horas manuales

Esta pantalla es para horas **de un empleado**. Si necesitás registrar horas que no son de nadie en
particular (por ejemplo, "20 hs de Construcción: armado en taller") para ver cuánto llevó un proyecto o un
adicional, se cargan como **horas manuales** desde la ficha del proyecto o del adicional, no desde acá. No
afectan la liquidación ni las OCAs. Ver el tema **Proyectos**, sección "Horas manuales".

## Filtros del listado

- **Empleado**: ver todos o filtrar por uno en particular.
- **Período**: esta quincena (por defecto), quincena anterior, este mes, mes anterior, ver
  todos, o un rango de fechas personalizado.
- **Ver anuladas**: los registros anulados quedan ocultos por defecto — este switch los vuelve
  a mostrar.

<!-- ref: conmomet-app/src/components/projects/ManualHoursPanel.tsx, api_conmomet/controllers/manualHoursController.js, api_conmomet/services/projectHoursService.js -->
