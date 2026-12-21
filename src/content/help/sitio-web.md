## ¿Qué es el Sitio web público?

Es la pantalla donde se editan los **textos, servicios, clientes, datos de contacto, imágenes de la portada y obras** de
la página web de la empresa (la que ve cualquier visitante, sin usuario). Se ubica en el menú **Web → Sitio web público**.

Cada pestaña se muestra según tus permisos: las cuatro primeras las ven quienes tienen el permiso de **Configuración
General**, y **Portada** y **Artículos** quienes pueden ver Artículos. Quien tiene solo uno de los dos ve solo esas pestañas. No hace
falta ningún permiso nuevo.

> **Qué no se edita desde acá:** la estructura de la página (qué secciones tiene y en qué orden), los colores, el
> y el diseño del fondo. Eso lo define quien administra el sitio y se cambia
> con un pedido, no desde esta pantalla.

Los cambios se ven **al recargar la página** de la web. Si alguna vez no se ven, esperá unos minutos: el sitio se
regenera solo cada 5 minutos por las dudas.

## Las pestañas

### Textos de las secciones

Una tarjeta por sección (Inicio, Nosotros, Servicios, Nuestro trabajo, Clientes, Contacto) con sus textos: el
texto chico de arriba, el título, el subtítulo, los botones, los párrafos de «Nosotros», etc.

- **Cada campo arranca con el texto actual del sitio.** Si lo cambiás y guardás, la web muestra el tuyo.
- **Si borrás un campo y guardás, vuelve al texto original.** No hay forma de dejar un campo en blanco.
- **«Volver a los textos originales»** deja todos los campos como estaban; después hay que **Guardar**.
- **«Mostrar esta sección en el sitio»**: si lo apagás, la sección desaparece de la página y también del menú de arriba.
- En el subtítulo de Inicio, lo que escribas entre dos asteriscos sale en **negrita** (`**así**`). En la **frase destacada** de «Nosotros» se resalta además en el color de la marca.

### Servicios

Las tarjetas de la sección «Servicios».

- **Nuevo servicio** para agregar. Cada servicio lleva un **título**, un **ícono** (se elige de una grilla: es exactamente
  el que se ve en la web) y, si querés, un texto y/o una lista de puntos (uno por línea).
- **Imagen de fondo (opcional).** En el diálogo de edición, el bloque *Imagen de fondo* tiene **Subir**, **Cambiar** y
  **Quitar**. Se guarda en el momento, sin tocar «Guardar». En la web la foto se ve **aclarada y en gris a propósito**,
  para que el texto se siga leyendo; al pasar el mouse recupera un poco de color. Conviene una foto **horizontal y sin
  texto propio** (JPG, PNG o WebP). En un servicio nuevo, primero guardalo: el diálogo queda abierto y ya podés subirla.
  Se pueden mezclar tarjetas con y sin imagen.
- Mientras la lista muestre los servicios originales, primero hay que tocar **«Cargar para editar»** (ver más abajo):
  la imagen solo se puede cargar a un servicio de la lista.
- **Ordenar**: se arrastran las filas y se guarda el orden.
- **El interruptor** de cada fila lo oculta del sitio **sin borrarlo**. Conviene usarlo en vez de eliminar si es algo
  temporal.
- **Eliminar** lo saca del sitio definitivamente (y borra su imagen de fondo).

### Clientes

La sección «Clientes» del sitio **sale del listado real de Clientes** del sistema (*Gestión de Clientes → Clientes*). No
se cargan clientes a mano: acá se elige **cuáles se muestran**, con qué nombre y con qué logo.

- **Todos arrancan ocultos**, también los clientes nuevos que se den de alta después. Prendé **«Visible»** en los que
  quieras mostrar. **Sin ninguno visible, la sección no aparece** en la web ni en el menú de arriba.
- **Nombre para la web** (ícono de lápiz): cómo se lo llama en la web, por ejemplo «Bunge» en vez de «Bunge Argentina
  S.A.». Si lo dejás vacío, se usa la razón social.
- **Logo** (ícono de subir): ideal **PNG con fondo transparente y horizontal**; también JPG o WebP, hasta 2 MB. El ícono
  de tacho lo quita. **Sin logo, la web muestra las iniciales** en un círculo: las arma el sistema con las dos primeras
  palabras del nombre, sin «S.A.», «S.R.L.», etc. («Bunge Argentina S.A.» → «BA»).
- **Ordenar visibles** define el orden en la web; solo se ordenan los que se ven.
- El buscador encuentra por razón social o por nombre para la web, y **«Solo visibles»** deja solo los que se muestran.
- Un cliente **inactivo** en el módulo Clientes tiene un aviso «Inactivo», pero **igual se puede mostrar**: un cliente
  viejo puede seguir siendo una buena referencia. Lo decide el interruptor.

### Contacto y enlaces

Dos listas:

- **Datos de contacto**: WhatsApp, teléfonos, email y dirección. Aparecen en la sección «Contacto» y en la columna *Contacto*
  del pie. **Un cambio acá se ve en los dos lugares.** La excepción es la dirección: en la sección «Contacto» **la primera
  dirección de la lista se muestra en un mapa al final de la sección** (con la tarjeta de Google para abrirlo o ver cómo
  llegar), y todas las direcciones siguen en el pie. Si borrás o ocultás esa dirección, el mapa desaparece.
- **Enlaces rápidos del pie**: redes sociales, «Trabajá con nosotros», «Vení a conocernos», etc.

Al cargar un enlace se elige el **tipo** (WhatsApp, teléfono, email, dirección, enlace externo o página del sitio) y se
escribe solo el dato:

| Tipo | Qué se escribe | Ejemplo |
|---|---|---|
| WhatsApp | El número con código de país | `5492262679570` |
| Teléfono | El número, como se escribe normalmente | `(2262) 679570` |
| Email | La dirección | `ventas@miempresa.com` |
| Dirección | La dirección completa (abre Google Maps) | `578 N°1682, Quequén` |
| Enlace externo | La dirección web, **con `https://`** | `https://www.instagram.com/miempresa` |
| Página del sitio | La ruta | `/trabaja-con-nosotros` |

El sistema arma el enlace solo y **rechaza** valores que no correspondan al tipo (un email sin arroba, una web sin `https://`).

El botón **«Traer de Datos de mi empresa»** copia el teléfono, el email y la dirección que figuran en *Datos de mi empresa* y los
agrega como datos de contacto. Se copian una vez y se pueden editar: **si después cambiás esos datos en *Datos de mi empresa*, el
sitio no se entera**. Necesita el permiso de *Datos de mi empresa*.

### Portada

Las **imágenes del carrusel del inicio** de la web, al lado del nombre de la empresa. Se pasan solas cada 5 segundos (se
frenan si el visitante pone el mouse encima) y abajo tienen unos puntos para saltar a cualquiera. En el celular se ven
debajo del texto.

- **Nueva imagen** sube una foto. Conviene que sea **vertical o cuadrada**: en la computadora la tarjeta es más alta que
  ancha (4:5) y una foto apaisada se recorta de los costados. Se aceptan JPG, PNG y WebP.
- La **descripción de la imagen es obligatoria**: no se muestra en la web, pero la lee el lector de pantalla de quien no ve
  bien y la usa Google para entender la página. Escribí qué se ve («Montaje de un silo de 18 m en Quequén»).
- **Ordenar** define en qué orden se pasan; la primera es la que se ve al entrar.
- **El interruptor Visible** la saca del carrusel sin borrarla. El ícono de tacho la elimina (también del almacenamiento).
- **Mientras no haya ninguna imagen visible, la web muestra la foto original** de siempre. Con una sola imagen no hay
  puntos ni cambio automático.

### Artículos

Las **imágenes de la sección «Nuestro trabajo»** de la web, cada una con su título y descripción. Es la misma pantalla de
Artículos de siempre, ahora como una pestaña más de esta pantalla.

- **Nuevo artículo** sube una imagen; el ícono de lápiz la edita y el de tacho la elimina (también la borra del almacenamiento).
- **El interruptor Visible** la saca de la web sin borrarla.
- **Ordenar** abre una ventana para arrastrar las imágenes en el orden en que se muestran en la web.
- En la web se ven como un **carrusel**, en ese orden: en la computadora entran tres y asoma la siguiente, y se pasa con
  las flechas de la derecha del título (si entran todas, no hay flechas). En el celular se desliza con el dedo.
- Si no hay ningún artículo, la web muestra el mensaje de «Nuestro trabajo» que se edita en la pestaña **Textos de las secciones**.

## La primera vez: «Cargar para editar»

Vale para **Servicios** y **Contacto y enlaces** (Clientes sale del listado real y no lo necesita). Mientras no hayas
cargado nada en una lista, **el sitio muestra los valores originales** y aparece un aviso azul con
la lista de lo que se está mostrando. Tocá **«Cargar para editar»** para copiarlos a la pantalla y poder editarlos,
reordenarlos o ocultarlos.

Hasta que lo hagas, **«Nuevo» está deshabilitado**: si agregaras uno solo, reemplazaría a todos los originales y el resto
desaparecería de la web.

Una vez que cargaste una lista, **manda la tuya**: si ocultás todos los elementos, la sección desaparece de la web en vez
de volver a los originales.

## Preguntas frecuentes

**Cambié un texto y la web sigue igual.** Recargá la página. Si todavía no se ve, esperá unos minutos y volvé a
recargar: el sitio se regenera solo cada 5 minutos por las dudas.

**Quiero mostrar un cliente en la web.** Pestaña *Clientes* → buscalo y prendé «Visible». Si querés, poné un nombre más
corto y subí su logo.

**Desapareció la sección «Clientes» de la web.** No hay ningún cliente visible: prendé al menos uno en la pestaña *Clientes*.

**Quiero cambiar el teléfono.** *Contacto y enlaces* → editá el dato: se actualiza en la sección «Contacto» y en el pie.

**Quiero cambiar el lugar del mapa.** *Contacto y enlaces* → editá la **primera dirección** de los datos de contacto: el mapa
busca ese texto. Si el pin no cae justo en el lugar, escribí la dirección más simple y completa (por ejemplo
`Calle 578 1682, Quequén, Buenos Aires`) o, si hace falta, las coordenadas (`-38.56,-58.71`).

**Quiero sacar el mapa.** Borrá u ocultá la dirección de los datos de contacto (el pie la pierde también). Para dejar la
dirección en el pie sin mapa, pedíselo a quien administra el sitio.

**Quiero sacar una sección entera.** *Textos de las secciones* → apagá «Mostrar esta sección en el sitio» en esa tarjeta.

**Quiero agregar una obra a la web.** Pestaña *Artículos* → *Nuevo artículo*.

**Quiero cambiar la foto grande del inicio.** Pestaña *Portada* → *Nueva imagen*. Si cargás varias, se van pasando.

**Quiero cambiar un color, el dibujo del fondo o el orden de las secciones.** No se hace desde esta pantalla: pedíselo a quien administra el sitio.

**Dice que este ambiente no tiene un sitio web público.** Ese ambiente (por ejemplo, el de demostración) está configurado para
entrar directo al login, sin página web.

<!-- ref: conmomet-app/src/app/dashboard/public-site/page.tsx, conmomet-app/src/components/settings/site/BlockTextsTab.tsx, conmomet-app/src/components/settings/site/ServicesTab.tsx, conmomet-app/src/components/settings/site/ClientsTab.tsx, conmomet-app/src/components/public/blocks/ClientsBlock.tsx, conmomet-app/src/components/public/blocks/ContactBlock.tsx, conmomet-app/src/components/public/blocks/LocationMap.tsx, conmomet-app/src/components/settings/site/LinksTab.tsx, conmomet-app/src/components/settings/site/ArticlesTab.tsx, conmomet-app/src/components/settings/site/ArticleForm.tsx, conmomet-app/src/components/settings/site/ArticleSortModal.tsx, conmomet-app/src/components/settings/site/mediaTabTexts.ts, conmomet-app/src/components/public/blocks/HeroCarousel.tsx, conmomet-app/src/components/settings/site/SiteListSection.tsx, conmomet-app/src/components/settings/IconSelect.tsx, conmomet-app/src/app/site-defaults/route.ts, conmomet-app/src/app/site-revalidate/route.ts, conmomet-app/src/utils/siteContent.ts, conmomet-app/src/components/public/blocks/resolve.ts, conmomet-app/src/components/public/blocks/WorksSlider.tsx, conmomet-app/src/config/landing.ts, conmomet-app/public/brands/conmomet/landing.json, api_conmomet/controllers/siteContentController.js, api_conmomet/controllers/mediaController.js, api_conmomet/models/siteBlockText.js, api_conmomet/models/siteService.js, api_conmomet/models/siteClient.js, api_conmomet/models/siteLink.js -->
