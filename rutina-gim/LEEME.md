# Rutina Gim — descargas

App Android para anotar la rutina del gimnasio. Página para compartir: https://rutina-gim-cristian-ojeda.web.app
(Firebase Hosting, sitio `rutina-gim-cristian-ojeda` dentro del proyecto `anotador-cristian-2026-d776a`).
El APK se baja desde esta carpeta porque Firebase gratis no deja servirlo. Acá no va el código ni la clave de firma.

## Publicar (PC de casa)
1. `git fetch && git reset --hard origin/main` en el clon de clavija-descargas y `cd rutina-gim`
2. Comprobar: `sha256sum public/rutina-gim-*.apk` tiene que dar el `sha256` de `public/version.json`.
3. La primera vez: `firebase hosting:sites:create rutina-gim-cristian-ojeda --project anotador-cristian-2026-d776a`
4. `firebase deploy --only hosting:rutina-gim-cristian-ojeda --project anotador-cristian-2026-d776a`
5. Probar: `curl -s https://rutina-gim-cristian-ojeda.web.app/version.json`

Desarrollado por Cristian Ojeda.
