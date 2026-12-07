# Buñuelos Tech 🍩

Calendario responsivo para saber **a quién le toca traer buñuelos** los martes y viernes.

HTML, CSS y JavaScript puro. Sin dependencias, sin build, sin frameworks: abres `index.html` y ya.

## Estructura

```
.
├── index.html   → estructura y contenido
├── styles.css   → estilos, paleta y responsive
├── app.js       → CONFIG, cálculo de la rotación y render
└── README.md
```

## Cómo funciona

- La rotación es de 8 personas: **Alejandro → Mafe → Isaac → Bryan → Solano → Jorge → Frank → Emanuel**.
- Solo cuentan los **martes y viernes** (2 eventos por semana).
- La asignación no está escrita a mano: sale de una **fecha ancla** (viernes 13 de noviembre
  de 2026 → Mafe) y se calcula por semanas. Como son 8 personas y 2 días por semana,
  el patrón se va desfasando solo mes con mes.
- Arriba siempre se ve **“El próximo en traer es …”** con fecha y cuenta regresiva
  (`mañana`, `en 3 días`, `¡es hoy!`).
- Debajo va la **tira de turnos**: el orden empezando por quien sigue, con el chip de color
  relleno para el próximo turno y un `↺` al final que indica que el ciclo se repite.
  En móvil se desliza horizontalmente.
- El calendario resalta **hoy** (borde naranja) y marca el **próximo evento** con un punto.

## Cambiar nombres o la fecha de inicio

Todo vive en el objeto `CONFIG` al inicio de `app.js`:

```js
const CONFIG = {
  people: [
    { name: 'Alejandro', color: '#D9480F' },
    { name: 'Mafe',      color: '#B7791F' },
    { name: 'Isaac',     color: '#0C8599' },
    { name: 'Bryan',     color: '#5F3DC4' },
    { name: 'Solano',    color: '#C2255C' },
    { name: 'Jorge',     color: '#2F9E44' },
    { name: 'Frank',     color: '#1971C2' },
    { name: 'Emanuel',   color: '#495057' },
  ],
  anchor: { year: 2026, month: 11, day: 13 }, // viernes 13 nov 2026
  anchorPersonIndex: 1,                        // 0=Alejandro … 1=Mafe
  eventWeekdays: [2, 5],                       // 2=martes, 5=viernes
  upcomingCount: 6,                            // filas en "Próximas fechas"

  // Excepciones: un día suelto que se mueve de fecha
  overrides: {
    '2026-11-23': 'Solano',    // lunes 23 nov (en lugar del martes 24)
    '2026-11-25': 'Jorge',     // miércoles 25 nov (en lugar del viernes 27)
    '2026-11-30': 'Frank',     // lunes 30 nov (en lugar del martes 1 dic)
    '2026-12-09': 'Alejandro', // miércoles 9 dic (en lugar del martes 8 dic)
    '2026-12-15': 'Mafe',      // martes 15 dic (en lugar del viernes 11 dic)
    '2027-01-12': 'Isaac',     // martes 12 ene (su turno del 15 dic, dentro de la pausa)
  },
  // Días sin buñuelos (turno movido o cancelado)
  skipped: ['2026-11-03', '2026-11-24', '2026-11-27', '2026-12-01', '2026-12-08', '2026-12-11'],
  // Pausa (vacaciones): sin turnos del 16 dic al 14 ene; se retoma el 15 ene
  pause: { from: '2026-12-16', resumeOn: '2027-01-15' },
};
```

Si alguien entra o sale del equipo, actualiza `people` y ajusta `anchor` +
`anchorPersonIndex` a una fecha en la que sepas con certeza a quién le tocaba.
El número de integrantes puede cambiar: el ciclo se adapta solo.

## Fechas movidas

`overrides` sirve para días que no caen en martes/viernes o que se recorren por vacaciones,
puentes o eventos. Van con formato `'AAAA-MM-DD': 'Nombre'`.

- El día se pinta en el calendario con **borde punteado y la etiqueta “movido”**, y en
  “Próximas fechas” aparece con el badge **TURNO MOVIDO**.
- `skipped` quita los días originales para que nadie traiga dos veces esa semana.
  También sirve para dejar un día **vacío** (sin buñuelos), por ejemplo el martes 3 de
  noviembre de 2026.
- **La rotación no se altera**: el ciclo de martes y viernes sigue igual la semana
  siguiente. Los turnos movidos no consumen lugar en el ciclo, así que la persona que
  habría tocado ese martes/viernes simplemente no trae esa semana.

> Ejemplo: la semana del 23 de noviembre de 2026 le toca a Solano (martes 24) y
> Jorge (viernes 27), pero se recorre a lunes 23 y miércoles 25. Como son los
> mismos turnos, nadie trae dos veces y el ciclo sigue igual el 1 de diciembre (Alejandro).

## Pausa (vacaciones)

`pause` apaga todos los turnos (salvo los de `overrides`, que sí valen dentro de la pausa) entre `from` y el día anterior a `resumeOn`. Esos turnos
**no se consumen**: la rotación continúa con la persona a la que le habría tocado en
`resumeOn` si la pausa no existiera. Con la pausa configurada (16 dic → 15 ene), el último
turno es Isaac el 15 de diciembre y el 15 de enero retoma Bryan, seguido de Solano.
Para quitarla, borra la propiedad `pause`.

## Paleta

Base cálida tipo buñuelo (crema `#FDF6EC`, canela `#C2410C`) y un color por persona
para reconocerlos de un vistazo:

| Persona   | Color     | Hex       |
| --------- | --------- | --------- |
| Alejandro | naranja   | `#D9480F` |
| Mafe      | ocre      | `#B7791F` |
| Isaac     | teal      | `#0C8599` |
| Bryan     | violeta   | `#5F3DC4` |
| Solano    | frambuesa | `#C2255C` |
| Jorge     | verde     | `#2F9E44` |
| Frank     | azul      | `#1971C2` |
| Emanuel   | gris      | `#495057` |

## Responsive

- **Escritorio / tablet:** nombre completo en cada día del calendario.
- **Móvil:** el chip se vuelve un círculo con la inicial (A, M, I, B, S, J, F, E) para que
  quepan las 7 columnas; la lista de próximas fechas conserva el nombre completo.

## Publicar en GitHub Pages

`Settings → Pages → Source: Deploy from a branch → main / (root)`.

Queda en `https://bryanescobar638.github.io/BunuelosTechFLI/`.
