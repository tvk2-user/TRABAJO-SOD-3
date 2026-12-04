El **Sprint 3** se centra en construir y completar el **`acquisition-service`** (puerto `3001`), que es el microservicio encargado de consultar la API de **KUNNA** para los últimos 3 días, construir el vector de **7 características** sin normalizar y guardar la muestra preparada en **MongoDB** (colección `prepared_samples`).

### Qué hace y qué se pide en el Sprint 3

* **Rango de fechas (`getTimeRange()`):** Si es antes de las 23:00 se predice hoy; si es a partir de las 23:00 se predice mañana (`predictionDate`), con `timeEnd` como `predictionDate - 1` día y `timeStart` como `timeEnd - 3` días.


* **Llamada a KUNNA con `fetch` y procesamiento (`processMeasurements()`):** Se hace `POST` a KUNNA con `x-token-open-api`, `time_range`, filtros (`electricityfacility` y `device_id` / alias) y `options.limit`. Se extraen los registros, se ordenan del más reciente al más antiguo y se comprueba que existan los 3 días necesarios.


* **Vector de 7 features (`buildFeatures()`):** Debe respetar exactamente este orden:


* `0`: `consumo_t` (consumo más reciente)


* `1`: `consumo_t-1` (segundo consumo)


* `2`: `consumo_t-2` (tercer consumo)


* `3`: `hora` (`0–23`)


* `4`: `dia_semana` — **Ojo en JavaScript:** `getDay()` devuelve **Domingo = `0**` (mientras que en Python/Pandas Lunes = `0`; revisa cómo lo calcula tu código o si se adapta a lo esperado por el modelo)


* `5`: `mes` — **Ojo en JavaScript:** `getMonth()` devuelve **`0–11`** (enero es `0`), a diferencia de `1–12` en Python/Pandas


* `6`: `dia_mes` (`1–31`)




* **Objeto completo y persistencia en MongoDB (`acquireSample()` y `saveSample()`):** En lugar de devolver solo el array de 7 números, `acquireSample()` devuelve un objeto con `source`, `deviceId`, `magnitude`, `metric`, `timeStart`, `timeEnd`, `predictionDate`, `measurements` (array de subdocumentos con `timestamp` y `consumption`, sin `_id`), `features` y `featureCount` (`7`), y `saveSample()` lo guarda en MongoDB con Mongoose.


* **Variables de entorno (`.env` y `dotenv`):** Usar `require('dotenv').config()` al inicio de `server.js` y leer `PORT`, `KUNNA_URL`, `KUNNA_ALIAS`, `TOKEN` y `MONGO_URI` desde `process.env` (sin subir credenciales sensibles si el repo es público).


* **Dockerización (`Dockerfile` y `.dockerignore`):** Prepara la imagen del servicio en el puerto `3001`. Como estás en un equipo de biblioteca sin instalar programas en local, primero crearemos los archivos en GitHub desde la web y dejaremos la ejecución en contenedor o entorno en la nube para cuando pruebes.



---

### Paso 1: Crear carpetas y archivos base de `acquisition-service` en GitHub

Como ya sabes hacer desde el navegador (escribiendo `carpeta/archivo.js` al crear un archivo nuevo):

* `acquisition-service/package.json`
* `acquisition-service/server.js`
* `acquisition-service/src/app.js`
* `acquisition-service/src/controllers/acquisition.controller.js`
* `acquisition-service/src/services/kunna.service.js`
* `acquisition-service/src/services/sample.service.js`
* `acquisition-service/src/models/sample.model.js`
* `acquisition-service/Dockerfile`
* `acquisition-service/.dockerignore`

(Nota: en el documento de persistencia aparece la estructura `src/models/sample.model.js`, `src/app.js` y `server.js` en la raíz de `acquisition-service` — mantén esa misma organización para que coincidan los `require(...)`).

¿Empezamos creando estos archivos en GitHub desde la web y vamos escribiendo `sample.model.js` y `kunna.service.js` paso a paso?
