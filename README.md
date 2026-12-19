# Clavija — descargas

Solo la app para instalar (el APK se baja desde acá, porque Firebase gratis no deja servirlo) y la página del sitio https://clavija-cristian-ojeda.web.app
(Firebase Hosting, sitio `clavija-cristian-ojeda` dentro del proyecto `anotador-cristian-2026-d776a`).
Acá no va el código ni la clave de firma, ni ninguna letra de canciones.

## Publicar (PC de casa)
1. `git pull`
2. Comprobar: `sha256sum public/clavija-*.apk` tiene que dar el `sha256` de `public/version.json`.
3. La primera vez: `firebase hosting:sites:create clavija-cristian-ojeda --project anotador-cristian-2026-d776a`
4. `firebase deploy --only hosting:clavija-cristian-ojeda --project anotador-cristian-2026-d776a`
5. Probar: `curl -s https://clavija-cristian-ojeda.web.app/version.json`

Desarrollado por Cristian Ojeda.
