# Mis Finanzas
App web de finanzas personales. Sin servidor, sin registro; funciona sin conexión una vez instalada.

## Funciones
- Ingresos y gastos, también mensuales recurrentes
- Análisis con la regla 50/30/20 y presupuesto por categoría
- Metas de ahorro con cuota mensual
- Copia de seguridad (JSON) y exportación a CSV

## Usar
Abre `index.html`, o ejecuta `npm start`. Pruebas: `npm test`.

## Subir a GitHub
Crea un repositorio vacío y ejecuta:

    git init -b main
    git add .
    git commit -m "Primera versión"
    git remote add origin https://github.com/TU_USUARIO/mis-finanzas.git
    git push -u origin main

En el repositorio: Settings > Pages > Source: **GitHub Actions**. Si la primera ejecución falló, vuelve a lanzarla desde Actions.

## Notas
Los datos viven en el navegador (sin cifrar) y no se sincronizan entre equipos. Editar un movimiento mensual cambia todos sus meses.

## APK para Android (firmado)
1. Crea tu llave: `./keygen.sh` (necesita Java). Guarda `misfinanzas.jks` en un lugar seguro; no la subas al repositorio.
2. En GitHub: Settings > Secrets and variables > Actions, crea `KEYSTORE_B64` (lo que imprime el script), `KS_PASS`, `KEY_PASS` y `KEY_ALIAS` (`misfinanzas`).
3. En la pestaña Actions, ejecuta **APK firmado** (Run workflow). Descarga `MisFinanzas.apk` del resultado.
4. Pásalo al celular e instálalo, permitiendo "instalar apps desconocidas". Para versiones publicadas: `git tag v1.0.0 && git push --tags`.
