# Casablanca Vine Sea Trails

necesito que  uses ese proyecto de base y modeles  la parte grafica , hazla mas llamativa y le agreges imagenes  de vinedos , mar y naturaleza a la pagina rutas casa blanca , tambien que hagas funcional el mapa gps para los recorridos de la zona hazlo mas llamativo y que no se vea tan antigua la pagina

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0f34a7e3-abce-4225-a898-8732172a759c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Traducción por voz

El reconocimiento y la reproducción de voz usan Web Speech API en el navegador. La traducción
usa una instancia de LibreTranslate, basada en Argos Translate, configurada en el servidor mediante
`ARGOS_TRANSLATE_URL`.

Para usar la traducción localmente en Windows, instala [uv](https://docs.astral.sh/uv/) y ejecuta
LibreTranslate en una terminal:

```sh
uvx --python 3.11 --from libretranslate libretranslate --host 127.0.0.1 --port 5000 --load-only en,es,fr,pt --threads 2
```

La primera ejecución descarga los modelos de idioma. Configura
`ARGOS_TRANSLATE_URL=http://127.0.0.1:5000` en `.env.local` y reinicia `npm run dev`. Mantén
LibreTranslate ejecutándose mientras uses el traductor; si la terminal o el proceso se cierra, las
traducciones dejan de funcionar.

En producción, configura `ARGOS_TRANSLATE_URL` en el entorno del servidor con una instancia
Argos/LibreTranslate persistente, monitorizada y accesible por HTTPS desde el servidor de la app.
Esa instancia debe tener los modelos `en`, `es`, `fr` y `pt` instalados. No uses `localhost` ni
`127.0.0.1` en producción: apuntarían al propio contenedor de la app, no a tu computador. La
integración reintenta fallos temporales de red y del servidor hasta tres veces, con un límite de
10 segundos por intento; esto no sustituye mantener disponible la instancia de traducción.
