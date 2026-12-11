# Guía Completa de Defensa — Práctica 3 SOD (Arquitectura de Microservicios)

Este documento reúne de forma estructurada y detallada todas las respuestas a las preguntas clave para defender la **Práctica 3 SOD**, cubriendo arquitectura, código, endpoints, controladores, base de datos, Docker vs. ejecución directa con Node.js, `/health`, Postman y el flujo completo de orquestación.

---

## Tabla de contenidos

1. [Pregunta 1: ¿Dónde está algún `fetch` y qué son?](#1-dónde-está-algún-fetch-y-qué-son)
2. [Pregunta 2: ¿Qué tienes que cambiar si te dan otro modelo?](#2-qué-tienes-que-cambiar-si-te-dan-otro-modelo)
3. [Pregunta 3: ¿Dónde están los endpoints?](#3-dónde-están-los-endpoints)
4. [Pregunta 4: ¿Dónde están los controladores y qué son?](#4-dónde-están-los-controladores-y-qué-son)
5. [Pregunta 5: MongoDB (Atlas, Docker y Local — diferencias entre despliegue contenedorizado y ejecución directa)](#5-mongodb-atlas-docker-y-local--diferencias-entre-despliegue-contenedorizado-y-ejecución-directa)
6. [Pregunta 6: ¿Qué es el `/health`?](#6-qué-es-el-health)
7. [Pregunta 7: ¿Cuántos contenedores hay?](#7-cuántos-contenedores-hay)
8. [Pregunta 8: ¿Para qué sirve el `/health`?](#8-para-qué-sirve-el-health)
9. [Pregunta 9: ¿Qué es Postman?](#9-qué-es-postman)
10. [Pregunta 10: Esquema general del flujo](#10-esquema-general-del-flujo)
11. [Chuleta exprés para responder en 1 frase a cada pregunta](#chuleta-exprés-para-responder-en-1-frase-a-cada-pregunta)

---

## 1. ¿Dónde está algún `fetch` y qué son?

### Qué es `fetch`
`fetch()` es una función estándar de JavaScript para realizar **peticiones HTTP/HTTPS asíncronas** hacia otros servicios, APIs externas o endpoints internos. Permite configurar:
* El **método HTTP** (`GET`, `POST`, etc.).
* Las **cabeceras (`headers`)**, por ejemplo `Content-Type: application/json` o tokens de autenticación (`x-token-open-api`).
* El **cuerpo (`body`)**, habitualmente serializado con `JSON.stringify(...)`.
* La respuesta (`res.ok`, `res.status`, `res.json()`, `res.text()`).

### Dónde está en el proyecto
1. **`acquisition-service/src/services/kunna.service.js` (función `fetchKunna`):**
   * Realiza una petición `POST` con `fetch(KUNNA_URL, ...)` a la API externa de **KUNNA**.
   * Envía la cabecera `x-token-open-api` con el `TOKEN` y un cuerpo JSON con `alias` (`KUNNA_ALIAS`), `time_start` y `time_end` para recuperar las mediciones históricas/recientes.
   * *Nota de entorno:* en este servicio se ha manejado `NODE_TLS_REJECT_UNAUTHORIZED=0` para evitar fallos de validación de certificado TLS en el entorno de trabajo al conectar con KUNNA.
2. **`orchestrator-service/src/services/orchestrator.service.js` (función `runPipeline`):**
   * **Primera llamada `fetch`:** envía un `POST` a `ACQUISITION_URL` (por defecto `http://localhost:3001/samples`) para solicitar la adquisición de datos, construcción de características y creación de la muestra.
   * **Segunda llamada `fetch`:** envía un `POST` a `PREDICTION_URL` (por defecto `http://localhost:3002/predictions`) enviando `{ features, meta }` para obtener la predicción del modelo.
3. **`docker-compose.yml` (sección `healthcheck`):**
   * Se utiliza `fetch('http://localhost:.../health')` dentro de un comando de Node para comprobar si cada contenedor responde correctamente por HTTP.

### Respuesta modelo para la defensa
> *"Uso `fetch()` para hacer peticiones HTTP: en `acquisition-service` (`kunna.service.js`) llama a la API de KUNNA, en el orquestador comunica con los servicios de adquisición y predicción, y en Docker sirve también para los healthchecks."*

---

## 2. ¿Qué tienes que cambiar si te dan otro modelo?

Si te entregan un **nuevo modelo** (por ejemplo, otro archivo `.onnx`, distinta normalización o cambios en cómo se preparan las variables de entrada), debes revisar y actualizar estos elementos:

1. **Archivos del modelo y normalización (`modelo.onnx` y `normalizacion.json`):**
   * Sustituir los archivos existentes en la carpeta `modelo/` del servicio de predicción por los del nuevo modelo.
   * Si se usa Docker, comprobar que el `Dockerfile` / contexto de construcción copia bien la carpeta `modelo/` y reconstruir/reiniciar el servicio (`docker compose up --build` o reiniciar el proceso Node) para que **ONNX Runtime** cargue el nuevo modelo al arrancar.
2. **Parámetros de normalización y versión (`prediction-service`):**
   * Verificar que `normalizacion.json` contiene los estadísticos (medias, desviaciones, escalas, mínimos/máximos, etc.) correspondientes al entrenamiento del nuevo modelo.
   * Revisar si se expone alguna metadato o versión del modelo (como `modelVersion` o rutas configuradas por entorno) para que quede trazabilidad.
3. **Construcción de características en `buildFeatures()` (`acquisition-service/src/services/kunna.service.js`):**
   * Comprobar que el **número de características** (actualmente un vector de **7 features**), su **orden exacto** y su **codificación** coinciden con los datos con los que se entrenó el nuevo modelo.
   * Prestar especial atención a variables temporales y derivadas: por ejemplo, si el mes se codifica como `getMonth() + 1` (`1..12`) o `getMonth()` (`0..11`), cómo se calcula el día de la semana, o si cambia alguna agregación temporal de las mediciones de KUNNA.
4. **Validaciones de entrada / esquema (`prediction-service` y MongoDB):**
   * Asegurar que las validaciones de longitud/tipo del array `features` en `prediction-service` siguen aceptando el formato esperado y que los documentos guardados en la colección `predictions` de MongoDB (`predicciones_sd`) reflejan correctamente la nueva salida.

### Respuesta modelo para la defensa
> *"Cambiaría los archivos `modelo.onnx` y `normalizacion.json` por los nuevos, reiniciaría el servicio de predicción para que cargue el modelo, y revisaría en `buildFeatures()` que las características y su codificación coincidan con las del entrenamiento del nuevo modelo."*

---

## 3. ¿Dónde están los endpoints?

Los endpoints (las rutas HTTP que exponen cada microservicio) están definidos con **Express** en los archivos principales de cada servicio:

### 1. `acquisition-service` (puerto `3001`) — `acquisition-service/src/app.js`
* `GET /health` → `acquisitionController.getHealth`
  * Comprueba el estado básico del servicio (`200 OK`).
* `POST /samples` → `acquisitionController.createSample`
  * Obtiene datos de KUNNA, genera las características (`features`), guarda la muestra en MongoDB Atlas (`predicciones_sd` → `prepared_samples`) y devuelve `201 Created` con los datos de la muestra y su `sampleId`.

### 2. `prediction-service` (puerto `3002`) — `prediction-service/server.js`
* `GET /health` → `predictionController.getHealth`
  * Indica que el servidor HTTP del servicio de predicción está activo (`200 OK`).
* `GET /ready` → `predictionController.getReady`
  * Indica si el modelo ONNX está cargado y listo para inferir (`200 OK` si está listo, o `503` si no lo está).
* `GET /features` → `predictionController.getFeatures`
  * Expone información/esquema de las características esperadas o configuradas.
* `POST /predictions` → `predictionController.predict`
  * Recibe `{ features, meta }`, normaliza las entradas con `normalizacion.json`, ejecuta la inferencia con `modelo.onnx`, guarda el resultado en MongoDB Atlas (`predicciones_sd` → `predictions`) y responde `201 Created` con la predicción, `predictionId` y `latencyMs`.

### 3. `orchestrator-service` (puerto `8080`) — `orchestrator-service/src/app.js`
* `GET /health` → `orchestratorController.getHealth`
  * Comprueba que el orquestador está vivo y respondiendo (`200 OK`).
* `POST /orchestrate` → `orchestratorController.executeOrchestration`
  * Ejecuta el flujo completo (`runPipeline()`) llamando a `acquisition-service` (`3001`) y luego a `prediction-service` (`3002`), devolviendo `201 Created` con el resultado consolidado (`sampleId`, `predictionDate`, `features`, `prediction`).

### Respuesta modelo para la defensa
> *"Están registrados con Express en `src/app.js` en `acquisition-service` (puerto `3001`) y `orchestrator-service` (puerto `8080`), y en `server.js` en `prediction-service` (puerto `3002`)."*

---

## 4. ¿Dónde están los controladores y qué son?

### Qué es un controlador
En una arquitectura en capas (rutas → controladores → servicios → datos/modelo), el **controlador** es la capa de **interfaz HTTP**:
* Recibe el objeto de petición (`req`) y respuesta (`res`) de Express.
* Extrae parámetros, cabeceras o cuerpo (`req.body`, `req.params`, `req.query`).
* Delega la lógica de negocio, llamadas externas, acceso a base de datos o inferencia a la **capa de servicios**.
* Formatea la respuesta HTTP final, asignando el código de estado adecuado (`200`, `201`, `400`, `500`, `503`, etc.) y el cuerpo JSON.

*Por qué separarlos de los servicios:* mantener los controladores ligeros evita mezclar detalles HTTP (`req`/`res`) con lógica de negocio o llamadas a KUNNA/MongoDB/ONNX, facilitando el mantenimiento y la lectura del código.

### Dónde están en el proyecto
* **`acquisition-service/src/controllers/acquisition.controller.js`**
  * Contiene `getHealth` y `createSample`. Coordina la obtención/construcción de datos con `kunna.service` y su persistencia con `sample.service`, devolviendo `201`.
* **`prediction-service/controllers/prediction.controller.js`**
  * Contiene `getHealth`, `getReady`, `getFeatures` y `predict`. Invoca a `prediction.service` para consultar el estado del modelo, devolver información de *features* o calcular la predicción y responder `201`.
* **`orchestrator-service/src/controllers/orchestrator.controller.js`**
  * Contiene `getHealth` y `executeOrchestration`. Llama a `orchestratorService.runPipeline()` y devuelve `201 Created` con el resultado o gestiona el error correspondiente.

### Respuesta modelo para la defensa
> *"Los controladores son los encargados de recibir la petición HTTP, llamar a la capa de servicios y devolver el código y JSON de respuesta; están en `src/controllers/` de `acquisition-service` y `orchestrator-service`, y en `controllers/` de `prediction-service`."*

---

## 5. MongoDB (Atlas, Docker y Local — diferencias entre despliegue contenedorizado y ejecución directa)

### Qué es y cómo se usa MongoDB en el proyecto
**MongoDB** es una base de datos NoSQL orientada a documentos (almacena registros tipo JSON/BSON).
* **Base de datos:** `predicciones_sd` (en el clúster de MongoDB Atlas `tvk2`).
* **Colecciones principales:**
  * `prepared_samples`: almacena las muestras procesadas con sus características (`features`), fecha/metadatos y referencia temporal.
  * `predictions`: almacena los resultados de las inferencias generadas por el modelo ONNX junto con metadatos/latencia.

### Diferencias entre MongoDB Atlas, MongoDB en Docker y MongoDB en Local
* **MongoDB Atlas (uso actual en vivo):** base de datos gestionada en la nube (`mongodb+srv://...` apuntando a `predicciones_sd`). Permite persistir datos sin instalar MongoDB en la máquina ni levantar un contenedor de base de datos.
* **MongoDB en Docker (`docker-compose.yml`):** el archivo `docker-compose.yml` define un servicio `mongodb` basado en `mongo:8.0`, con volumen persistente `mongo-data` y mapeo de puertos `127.0.0.1:27018:27017`.
* **MongoDB en Local:** tener el servidor de MongoDB instalado y ejecutándose directamente en el sistema operativo/máquina local (habitualmente en `localhost:27017`).

### Diferencias entre Docker (contenedorizado) y ejecución en Local / Node.js directo
1. **Aislamiento y empaquetado:**
   * **Docker (`Dockerfile` + `docker-compose.yml`):** cada servicio corre dentro de su contenedor aislado (`node:22-bookworm-slim`), con sus dependencias y archivos empaquetados dentro de la imagen, comunicándose por la red de Docker Compose.
   * **Local / Node.js directo (`npm start`):** cada microservicio se ejecuta directamente como un proceso de Node.js en el entorno (por ejemplo, en terminales separadas en GitHub Codespaces o en tu equipo), compartiendo el entorno del host y conectándose a la base de datos indicada por `MONGO_URI`.
2. **Orquestación, salud y dependencias:**
   * **Docker:** `docker-compose.yml` gestiona el arranque conjunto, las variables de entorno del compose, los volúmenes (`mongo-data`), los *healthchecks* y las condiciones de dependencia (`depends_on` con `service_healthy`).
   * **Node.js directo:** arrancas cada servicio en su puerto (`3001`, `3002`, `8080`) con sus variables de entorno configuradas (`.env` o variables exportadas en shell) y apuntando a MongoDB Atlas (`predicciones_sd`).

### Respuesta modelo para la defensa
> *"Uso MongoDB (`predicciones_sd`, con las colecciones `prepared_samples` y `predictions`) en MongoDB Atlas para persistir muestras y predicciones; en `docker-compose.yml` también está contemplado un contenedor MongoDB, y en local sería tener Mongo instalado en la propia máquina. En Docker los servicios corren empaquetados en contenedores gestionados por `docker-compose.yml` con su red y volúmenes, mientras que en ejecución directa con Node.js los lanzo como procesos con `npm start` en cada puerto conectándome a MongoDB Atlas."*

---

## 6. ¿Qué es el `/health`?

El endpoint **`GET /health`** es una ruta estándar de comprobación de estado (*health check*) de un servicio HTTP.
* Responde con código **`200 OK`** y un payload JSON sencillo indicando que el proceso/servidor está activo y respondiendo, por ejemplo:
  ```json
  {
    "status": "ok",
    "service": "orchestrator-service"
  }
  ```
* Está implementado en los tres microservicios:
  * `http://localhost:3001/health` (`acquisition-service`)
  * `http://localhost:3002/health` (`prediction-service`)
  * `http://localhost:8080/health` (`orchestrator-service`)
* En `prediction-service` coexiste con **`GET /ready`**, que va un paso más allá y comprueba si el modelo ONNX está cargado y preparado para hacer predicciones (`200 OK` si está listo o `503` si aún no lo está).

### Respuesta modelo para la defensa
> *"Es un endpoint `GET /health` que devuelve `200 OK` para comprobar rápidamente que el microservicio está vivo y respondiendo."*

---

## 7. ¿Cuántos contenedores hay?

En el archivo `docker-compose.yml` hay **4 contenedores** definidos:

1. **`mongodb`** (`mongo:8.0`, puerto interno `27017` expuesto en `127.0.0.1:27018:27017`, con volumen `mongo-data`).
2. **`acquisition-service`** (puerto `3001`).
3. **`prediction-service`** (puerto `3002`).
4. **`orchestrator-service`** (puerto `8080`).

### Matiz importante para tu defensa
* Si se levanta el entorno con **`docker compose`**, hay **4 contenedores** en total (1 de base de datos + 3 de microservicios).
* En tu ejecución directa con **Node.js** conectada a **MongoDB Atlas**, no están corriendo contenedores, sino **3 procesos de Node.js** (`3001`, `3002` y `8080`) usando la base de datos en la nube (`predicciones_sd`).

### Respuesta modelo para la defensa
> *"En `docker-compose.yml` hay 4 contenedores —`mongodb`, `acquisition-service`, `prediction-service` y `orchestrator-service`—, aunque en la sesión actual lo tengo corriendo con 3 procesos de Node.js contra MongoDB Atlas."*

---

## 8. ¿Para qué sirve el `/health`?

El endpoint `GET /health` sirve para **verificar la disponibilidad básica del servicio** por HTTP:

1. **Diagnóstico rápido durante pruebas y demos:** permite comprobar en segundos (con `curl`, navegador o Postman) si cada microservicio (`3001`, `3002`, `8080`) está levantado y responde antes de lanzar `POST /orchestrate`.
2. **Control de salud y orden de arranque en Docker Compose:** permite que el `healthcheck` de cada contenedor verifique periódicamente si el servicio está sano y que `orchestrator-service` espere (`condition: service_healthy`) a que `acquisition-service` y `prediction-service` estén listos antes de arrancar.
3. **Diferenciación entre "proceso vivo" (`/health`) y "listo para trabajar" (`/ready`):** un servidor Express puede estar levantado (`/health` → `200`) justo al arrancar, mientras que el modelo ONNX todavía se está cargando (`/ready` → `503` hasta terminar).

### Respuesta modelo para la defensa
> *"Sirve para verificar que el servicio está levantado y responde `200 OK`, tanto para comprobarlo a mano o en Postman como para que Docker controle si el contenedor está sano antes de depender de él."*

---

## 9. ¿Qué es Postman?

**Postman** es una aplicación/herramienta cliente diseñada para **construir, enviar, probar y organizar peticiones HTTP a APIs y servicios web** (como `GET`, `POST`, `PUT`, `DELETE`).

### Cómo se usa para probar esta práctica
* **Enviar peticiones a los endpoints:**
  * `GET http://localhost:3001/health`
  * `GET http://localhost:3002/health` y `GET http://localhost:3002/ready`
  * `GET http://localhost:8080/health`
  * `POST http://localhost:8080/orchestrate` (con cabecera `Content-Type: application/json` y cuerpo `{}` si no se envía payload específico).
* **Revisar códigos HTTP y respuestas JSON:** comprobar que devuelve `200 OK` o `201 Created` (o diagnosticar `400`/`401`/`500` si hay algún fallo de configuración, red o validación) y leer campos clave como `sampleId`, `features` y `prediction`.
* **Agrupar peticiones en una colección:** tener preparadas las llamadas de comprobación de salud y de ejecución del flujo para demostrarlas sin teclear comandos largos en vivo.

### Respuesta modelo para la defensa
> *"Postman es una herramienta para hacer y organizar peticiones HTTP —como `GET /health` o `POST /orchestrate`— y comprobar las respuestas JSON y códigos de estado de los microservicios."*

---

## 10. Esquema general del flujo

### Diagrama de arquitectura y secuencia (`POST /orchestrate`)

```text
  ┌─────────────────────┐
  │ Cliente             │
  │ (Postman / curl)    │
  └──────────┬──────────┘
             │ 1. POST /orchestrate
             ▼
  ┌─────────────────────┐
  │ orchestrator-service│  (Puerto 8080)
  │  src/app.js         │
  │  orchestrator.      │
  │  controller.js      │
  │  orchestrator.      │
  │  service.js         │
  │  (runPipeline)      │
  └─────┬─────────┬─────┘
        │         │
        │         │  3. fetch POST /predictions
        │         │     ({ features, meta })
        │         ▼
        │  ┌─────────────────────┐      ┌─────────────────────┐
        │  │ prediction-service  │─────▶│ modelo.onnx +       │
        │  │  (Puerto 3002)      │      │ normalizacion.json  │
        │  │  server.js          │      │ (ONNX Runtime)      │
        │  │  prediction.        │      └─────────────────────┘
        │  │  controller.js      │                 │
        │  │  prediction.        │◀────────────────┘
        │  │  service.js         │      (Inferencia)
        │  └──────────┬──────────┘
        │             │ 4. Guarda predicción
        │             ▼
        │  ┌─────────────────────┐
        │  │ MongoDB Atlas       │
        │  │ DB: predicciones_sd │
        │  │ - prepared_samples  │◀──── 2. Guarda muestra
        │  │ - predictions       │
        │  └─────────────────────┘
        │             ▲
        │ 2. fetch    │
        │ POST        │
        │ /samples    │
        ▼             │
  ┌─────────────────────┐
  │ acquisition-service │
  │  (Puerto 3001)      │
  │  src/app.js         │
  │  acquisition.       │
  │  controller.js      │
  │  kunna.service.js   │
  │  sample.service.js  │
  └──────────┬──────────┘
             │ fetch POST (x-token-open-api, alias, fechas)
             ▼
  ┌─────────────────────┐
  │ API externa KUNNA   │
  └─────────────────────┘
```

### Explicación paso a paso
1. **Entrada al orquestador (`8080`):** el cliente envía `POST /orchestrate` a `orchestrator-service`. Su controlador invoca `runPipeline()` en `orchestrator.service.js`.
2. **Adquisición y preparación de datos (`3001`):** el orquestador hace `fetch` (`POST /samples`) a `acquisition-service`. Este consulta la **API de KUNNA** (`fetchKunna`), construye el vector de **7 características** (`buildFeatures`) y persiste la muestra en **MongoDB Atlas** (`predicciones_sd` → colección `prepared_samples`), devolviendo los datos de la muestra y su `sampleId`.
3. **Inferencia con modelo ONNX (`3002`):** con las `features` obtenidas, el orquestador hace `fetch` (`POST /predictions`) a `prediction-service`. Este valida el vector, normaliza con `normalizacion.json`, ejecuta la inferencia con **ONNX Runtime** sobre `modelo.onnx` y guarda el resultado en **MongoDB Atlas** (`predicciones_sd` → colección `predictions`), devolviendo la predicción, `predictionId` y `latencyMs`.
4. **Respuesta final (`201 Created`):** `orchestrator-service` consolida la información y responde al cliente con estado **`201 Created`** incluyendo `sampleId`, `predictionDate`, `features` y `prediction`.

### Respuesta modelo para la defensa
> *"Llega un `POST /orchestrate` al orquestador en el `8080`, que primero llama a `acquisition-service` (`3001`) para traer datos de KUNNA, armar las 7 features y guardar la muestra en MongoDB, y luego llama a `prediction-service` (`3002`) para inferir con el modelo ONNX, guardar la predicción en MongoDB y devolver el resultado consolidado con `201 Created`."*

---

## Chuleta exprés para responder en 1 frase a cada pregunta

* **1. Fetch:** `fetch()` hace peticiones HTTP; en `acquisition-service` (`kunna.service.js`) llama a KUNNA y en `orchestrator-service` llama a `acquisition-service` y `prediction-service`.
* **2. Otro modelo:** cambio `modelo.onnx` y `normalizacion.json`, reinicio el servicio de predicción y reviso que `buildFeatures()` genere las características con el mismo orden y codificación del nuevo modelo.
* **3. Endpoints:** están en `src/app.js` en `acquisition-service` (`3001`) y `orchestrator-service` (`8080`), y en `server.js` en `prediction-service` (`3002`).
* **4. Controladores:** reciben la petición HTTP, llaman a la capa de servicios y devuelven el código y JSON; están en `src/controllers/` (`acquisition` y `orchestrator`) y `controllers/` (`prediction`).
* **5. MongoDB / Docker / Node directo:** uso MongoDB (`predicciones_sd`, colecciones `prepared_samples` y `predictions`) en MongoDB Atlas; Docker empaqueta servicios en contenedores con `docker-compose.yml` y la ejecución directa con Node.js corre procesos `npm start` en cada puerto conectándose a MongoDB Atlas.
* **6. Qué es `/health`:** un endpoint `GET /health` que responde `200 OK` para indicar que el servicio está levantado y respondiendo.
* **7. Contenedores:** son **4** en `docker-compose.yml` (`mongodb`, `acquisition-service`, `prediction-service` y `orchestrator-service`), aunque en ejecución directa con Node.js son **3 procesos** (`3001`, `3002`, `8080`) contra MongoDB Atlas.
* **8. Para qué sirve `/health`:** para comprobar rápidamente si el servicio está vivo (a mano o en Postman) y para que Docker verifique la salud del contenedor antes de que dependan de él otros servicios.
* **9. Postman:** herramienta para enviar y organizar peticiones HTTP (`GET`/`POST`) y revisar códigos de estado y respuestas JSON de los microservicios.
* **10. Flujo:** `POST /orchestrate` (`8080`) → `POST /samples` (`3001`, consulta KUNNA, arma 7 features y guarda en `prepared_samples`) → `POST /predictions` (`3002`, normaliza, infiere con `modelo.onnx` y guarda en `predictions`) → devuelve `201 Created`.