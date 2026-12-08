## Qué es un préstamo

Un préstamo es plata que la empresa le adelanta a un empleado y que se le va descontando **en cuotas fijas** de cada liquidación. Se pide desde el portal del empleado (necesita al menos 1 año de antigüedad) o lo carga directamente administración desde **Contabilidad → Préstamos**. Un empleado solo puede tener un préstamo activo a la vez.

## Pedido y aprobación

1. El empleado pide un **monto** y, si quiere, una **cantidad de cuotas** deseada. Las cuotas son **quincenales**: se descuentan de cada liquidación.
2. Administración revisa el pedido y lo **aprueba** definiendo los términos finales: monto, cantidad de cuotas, **interés mensual**, **frecuencia de cuotas** y fecha de entrega. También puede **rechazarlo**.
3. Al aprobar se puede indicar que **ya se le entregó** el dinero (con comprobante y/o firma opcionales), o dejarlo "Aprobado — pend. de pago" y marcarlo como pagado cuando se entregue.

**El plan de cuotas se arma cuando el préstamo se entrega.** Un préstamo aprobado pero sin entregar no descuenta nada. Al marcarlo como pagado, el plan se arma con la **fecha de ese día** como fecha de entrega.

## Cuotas quincenales o mensuales

Al aprobar o cargar un préstamo se elige la **Frecuencia de cuotas**: **Quincenal** (viene seleccionada por defecto) o **Mensual**.

- **Quincenal:** la 1ª cuota vence la **quincena siguiente** a la de la entrega y después se alternan 1ª y 2ª quincena. Ejemplo: entregado el 10/11 → la 1ª cuota es la 2ª quincena de noviembre, la 2ª es la 1ª quincena de diciembre, y así. Entregado el 20/11 → la 1ª cuota es la 1ª quincena de diciembre.
- **Mensual:** una cuota por mes, empezando el **mes siguiente** a la entrega, en la quincena del día en que se entregó.

### Interés

El interés siempre se carga como **"Interés mensual %"**. En cuotas **mensuales** cada cuota cobra ese porcentaje sobre el saldo; en cuotas **quincenales** cada cuota cobra **la mitad**. El formulario muestra la cuota estimada y el interés por cuota antes de confirmar. Las cuotas se calculan con amortización francesa (cuota fija, el interés va sobre el saldo que queda).

### Mensualizados

Los empleados **mensualizados** se liquidan una sola vez al mes, en la 2ª quincena. Para ellos la frecuencia queda **fija en Mensual** (el selector aparece deshabilitado) y la cuota vence siempre en la **2ª quincena**, sin importar el día de entrega. Los jornalizados y los quincenales fijos usan quincenal por defecto.

## Préstamos en dólares

Además de pesos, un préstamo se puede otorgar en **dólares**. El capital, el interés y todas las cuotas quedan en USD — lo único que se convierte a pesos es el descuento de cada quincena.

- Al otorgar o aprobar un préstamo, el selector **Pesos / Dólares** define la moneda. En dólares hay que cargar la **cotización de entrega** (precargada con la cotización del día, editable) — se usa para calcular el equivalente en pesos de origen, un dato informativo, y para comparar contra el tope máximo.
- El empleado siempre pide el préstamo **en pesos** desde el portal; la moneda la define administración al aprobar. Si se cambia a dólares un pedido hecho en pesos, el monto se reingresa (el que puso el empleado estaba en pesos y no tiene sentido precargarlo).
- **Cada cuota se descuenta a la cotización de SU quincena**, no a la de entrega: es la cotización del día siguiente al cierre de esa quincena (ejemplo: la 1ª quincena de octubre, del 1 al 15, se descuenta con la cotización del **16/10**). Si una cuota quedó atrasada, usa la cotización de la quincena donde efectivamente se descuenta, no la de su vencimiento original.
- El valor se **congela al cerrar la quincena** y queda visible en el recibo, junto a la fecha a la que corresponde, para que el empleado pueda verificarlo.
- La fuente de la cotización (oficial, blue, mayorista o bolsa; compra o venta) se configura en **Configuración General**, con la cotización del día como default.
- Una vez entregado el préstamo, **la moneda no se puede cambiar** al reprogramarlo — el selector queda deshabilitado.

## Descuento automático en la liquidación

Al generar la liquidación de una quincena se descuentan solas las cuotas que vencen en ella. Algunas cosas a tener en cuenta:

- Si una cuota **quedó atrasada** (su quincena pasó sin descontarse), se **suma a la próxima liquidación** que se genere. Si hubo varias atrasadas, entran todas juntas.
- A un mensualizado, en su liquidación de 2ª quincena, se le suman todas las cuotas del mes.
- Un préstamo **aprobado pero no entregado** no se descuenta.
- Regenerar una liquidación no duplica el descuento y **respeta** los cambios que le hayas hecho a la cuota.
- El préstamo pasa a **Completado** cuando no le quedan cuotas pendientes (incluidos los saldos postergados).

## Postergar una cuota o pagar menos

La cuota se descuenta sola, pero en cada liquidación se puede **cambiar cuánto se descuenta** (por ejemplo, si el empleado no llega a fin de quincena).

1. En la quincena, abrí **Ajustes** del empleado. En **Cuota de Préstamo** tocá **Cambiar**. Si la liquidación ya está confirmada, usá el botón **Cambiar cuota de préstamo** de la fila.
2. Poné el monto a descontar, o usá **Postergar cuota** ($0) o **Descontar completa**.
3. Si es menos que la cuota, escribí el **motivo**. Antes de guardar se ve cómo queda el préstamo.
4. Guardá. Se puede avisar al empleado con **Avisar por WhatsApp**.

**Qué pasa con la diferencia:** no se pierde ni se reparte entre las próximas cuotas. Va a los **saldos postergados**, que se cobran **al final del préstamo** en cuotas del mismo valor que la regular. Dos medias cuotas son **una** cuota más, no dos.

- Postergar **no genera interés** solo.
- Para **deshacer**, volvé a entrar y tocá **Descontar completa**.
- Si hay varias cuotas atrasadas, el monto se aplica primero a la más vieja.
- De lo que se paga, primero se cubre el interés de la cuota y después el capital.
- Se puede cambiar mientras la quincena esté **abierta** y la liquidación **sin pagar**.
- Si parte de lo postergado ya se cobró en una quincena posterior, primero hay que deshacer esa.
- En un préstamo en dólares, el monto se carga **en dólares**.

En la grilla de la quincena, esas liquidaciones se marcan como **Parcial** o **Postergada**, y el recibo (también el del portal) lo explica.

## Aplicar interés por postergación

Si corresponde cobrar por la demora, se hace desde **Contabilidad → Préstamos**, con el botón **Aplicar interés** (en el listado o en el detalle del préstamo).

- **% sobre lo postergado:** se calcula sobre los saldos postergados que faltan cobrar (incluidos intereses anteriores), **no** sobre todo el préstamo: las cuotas pactadas ya tienen su interés. Viene sugerida la tasa mensual del préstamo.
- **Monto fijo:** un recargo acordado.

El interés se cobra **al final**, junto con los saldos postergados; las cuotas pactadas no cambian. El **motivo** es obligatorio.

Desde el detalle se puede **Anular** (con motivo) mientras no se haya empezado a cobrar. No se borra: queda como anulado. Mientras un préstamo tenga un interés vigente no se puede reprogramar ni cancelar.

## Liquidación por baja

Si el empleado renuncia o lo despiden, el botón **Liquidar** cancela lo que queda del préstamo: la cuota que está corriendo en la quincena actual (o vencida) se cobra **completa**, y todas las siguientes se cobran **solo el capital**, sin interés. En cuotas mensuales la cuota del mes en curso cuenta como corriendo. Los **saldos postergados** se cobran **completos**, aunque les toque más adelante. El cálculo del **egreso** del empleado (tema **Egresos de empleados**) muestra de antemano cuánto se cobraría por cada préstamo activo con esta misma regla. Un empleado con egreso confirmado no puede recibir préstamos nuevos ni se pueden aprobar los pendientes. Con la **liquidación final**, los préstamos se cobran al **confirmarla**: si el neto no alcanza para todo, se cobran solo las cuotas que entran, el préstamo sigue activo con el resto y esa diferencia queda como **deuda pendiente** del empleado, que se resuelve registrando el pago o condonándola (tema **Egresos de empleados**). Si se condona, las cuotas que quedaban pasan a canceladas y el préstamo a completado.

## Reprogramar un préstamo

Si un préstamo activo (o aprobado y todavía sin entregar) necesita otros términos — por ejemplo, pasar las cuotas de mensuales a quincenales, o corregir el monto — se puede **reprogramar** desde el botón con el ícono de calendario, en la tabla o en las cards de **Contabilidad → Préstamos**. Solo está disponible mientras **ninguna cuota se haya descontado todavía**, ni siquiera en una liquidación que está en borrador sin confirmar.

Al reprogramar se pueden cambiar el monto (respetando el tope configurado), la cantidad de cuotas, el interés, la frecuencia y la fecha de inicio del plan. El comprobante de pago y la firma **no se tocan** — siguen siendo los de la entrega original. Si la fecha de inicio queda en el pasado, un aviso recuerda que las cuotas atrasadas se van a descontar todas juntas en la próxima liquidación. Hay que indicar un **motivo** obligatorio.

## Cancelar un préstamo

Si un préstamo se cargó por error, se puede **cancelar** (mismo botón de arriba, con el ícono de bloqueado), con la misma condición: ninguna cuota descontada todavía. El préstamo no se elimina — queda con estado **Cancelado**, y en su detalle se puede ver quién lo canceló, cuándo y por qué motivo. Después de cancelarlo, el empleado puede pedir otro préstamo normalmente.

### Aviso a Socios Gerentes

Cada vez que se reprograma o cancela un préstamo, queda un aviso en el tablero de inicio para los Socios Gerentes (igual que con la anulación de un adelanto pagado), con los términos antes/después (o el monto, si fue una cancelación) y el motivo.

## Préstamos viejos "a discreción"

Los préstamos anteriores a este formato (marcados "a discreción", en pesos o dólares) no tienen cuotas: se cobran con pagos manuales y el interés se suma con el botón **Aplicar interés**, sobre todo el saldo. Siguen funcionando igual. En los préstamos de cuota fija ese botón es el del **interés por postergación** (ver arriba).

## Ver el plan de cuotas

En el detalle de un préstamo de cuota fija se ve:

- un **resumen**: lo pactado, lo pagado, lo pendiente, los saldos postergados y en qué quincena termina;
- cada cuota con cuándo vence, capital, interés, importe, **descontado**, **postergado** y estado (Pendiente, En liquidación, Pagada, Parcial, Postergada, Liquidada o Cancelada). El motivo se ve al pasar el mouse por el estado;
- las cuotas de **saldo postergado**, al final;
- los **intereses por postergación** aplicados.

**En liquidación** quiere decir que la cuota ya entró en una quincena que todavía **no se pagó** (en borrador o confirmada; debajo dice cuál). El saldo del préstamo ya la descuenta, pero todavía puede cambiar: si se descarta el borrador, vuelve a Pendiente. Pasa a **Pagada** al marcar como pagada la liquidación o la quincena entera. Cerrar la quincena no alcanza.

El empleado ve en su portal, en el préstamo activo, **Mi plan de cuotas**: cuánto le falta, cuándo termina y cada cuota (sin los motivos internos).

## El listado arranca mostrando solo los préstamos vivos

Por defecto, el listado **no muestra** los rechazados, completados ni cancelados (ver tema
**Filtros de los listados** para el switch "Ver terminados" y cómo combinarlo con el Estado).

<!-- ref: api_conmomet/services/loanSettlement.js, conmomet-app/src/app/dashboard/loans/page.tsx, conmomet-app/src/utils/loanAmortization.ts, conmomet-app/src/components/PaymentReceiptDialog.tsx, conmomet-app/src/components/common/LoanChangeAlert.tsx, conmomet-app/src/app/portal/requests/page.tsx, api_conmomet/controllers/loanController.js, api_conmomet/controllers/loanChangeAlertController.js, api_conmomet/helpers/loanValidations.js, api_conmomet/services/loanAmortizationService.js, api_conmomet/services/loanInstallmentDue.js, api_conmomet/controllers/payrollController.js, api_conmomet/services/exchangeRateService.js, api_conmomet/helpers/systemSettings.js, api_conmomet/controllers/exchangeRateController.js, api_conmomet/controllers/payPeriodController.js, conmomet-app/src/app/dashboard/system-settings/page.tsx, conmomet-app/src/components/common/ListFilters.tsx, conmomet-app/src/components/loans, api_conmomet/services/loanCarryover.js -->
