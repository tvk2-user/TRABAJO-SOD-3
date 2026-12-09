# Guía de Preguntas y Respuestas — Práctica 3 SOD

## 1. Visión general, herramientas y arquitectura

### ¿Qué arquitectura sigue la práctica?

Sigue una arquitectura distribuida basada en **microservicios REST** coordinados por un **orquestador**, apoyada en **MongoDB** para persistencia y **ONNX Runtime** para la inferencia del modelo de predicción. El flujo de ejecución parte del cliente o `web-ui` hacia el orquestador (`8080`), que encadena el servicio de adquisición (`3001`) y el servicio de predicción (`3002`).

### ¿Qué herramientas, tecnologías y librerías se han utilizado en la práctica?

* **Contenedores y orquestación local:** Docker y Docker Compose (`docker-compose.yml`, `Dockerfile`, `.dockerignore` y *healthchecks*).

* **Entorno de ejecución y APIs REST:** Node.js, Express (`app.js` / `server.js`) y `fetch` para comunicación HTTP entre microservicios y con la API externa de KUNNA.

* **Base de datos y ODM:** MongoDB (`mongosh`) y Mongoose para modelar y persistir documentos en las colecciones `prepared_samples` y `predictions`.

* **Entrenamiento y ejecución del modelo:** Python/Kaggle para entrenar el MLP y ajustar `StandardScaler` (70% entrenamiento, 15% validación, 15% prueba), exportado a `modelo.onnx` y `normalizacion.json`, y ejecutado en producción con `onnxruntime-node`.

* **Control de versiones y pruebas:** Git y GitHub (con identidad `tvk2-user`, `tvk2@alu.ua.es` y autenticación mediante Personal Access Token) y `curl` / Postman para probar los endpoints.

### ¿Cuáles son los cuatro servicios principales y sus puertos?

* **`orchestrator-service` (puerto `8080`):** coordina el flujo completo mediante `POST /orchestrate` (y expone comprobaciones como `GET /health`).

* **`acquisition-service` (puerto `3001`):** consulta la API de KUNNA, procesa las medidas, construye el vector de 7 características y guarda la muestra en MongoDB (`prepared_samples`).

* **`prediction-service` (puerto `3002`):** carga `modelo.onnx` y `normalizacion.json`, normaliza las características, ejecuta la inferencia y guarda el resultado en MongoDB (`predictions`).

* **`mongodb` (puerto interno `27017`, mapeado al `27018` en el host):** almacena las muestras preparadas y las predicciones generadas.

### ¿Por qué existe un `orchestrator-service` en lugar de que el cliente llame directamente a adquisición y predicción?

Porque centraliza la secuencia del pipeline (`POST /samples` seguido de `POST /predictions`), desacopla al cliente de los detalles internos de cada microservicio y facilita manejar errores o respuestas consolidadas en un único punto de entrada (`http://localhost:8080/orchestrate`).

## 2. Estructura de carpetas, qué hace cada parte y qué se ha implementado

### ¿Para qué sirve la estructura por capas (`controllers/`, `models/`, `services/`) en los microservicios?

Separa responsabilidades para que el código sea modular y mantenible:

* **`controllers/`:** recibe las peticiones HTTP (`req`, `res`), valida parámetros básicos, invoca a la capa de servicio y formatea las respuestas o códigos de estado HTTP.

* **`services/`:** concentra la lógica de negocio (consulta a KUNNA, cálculo de características, normalización, inferencia ONNX, guardado en BD o encadenamiento de llamadas entre servicios).

* **`models/`:** define los esquemas y modelos de datos de Mongoose para validar y persistir documentos en MongoDB.

* **`app.js` y `server.js` (junto con `package.json`, `Dockerfile` y `.dockerignore`):** `app.js` configura Express, middlewares y rutas; `server.js` levanta el servidor HTTP y conecta con la base de datos o el modelo; `package.json` declara dependencias y scripts; `Dockerfile` y `.dockerignore` empaquetan la imagen del contenedor excluyendo archivos innecesarios.

### ¿Qué se completó en el Sprint 1 (`modelo/`)?

* **Para qué sirve `modelo/`:** almacena los artefactos del modelo entrenado offline (`modelo.onnx` y `normalizacion.json`) para poder realizar inferencias rápidas en Node.js sin depender de Python ni reentrenar.

* **Qué se implementó y qué herramientas se usaron:** entrenamiento de un MLP en Kaggle (70% train / 15% val / 15% test, `StandardScaler` ajustado en train, capas ocultas de 64 y 32 neuronas con ReLU y salida `softplus`), validación de métricas y exportación de `modelo.onnx` y `normalizacion.json`.

### ¿Qué se completó en el Sprint 2 (`prediction-service`)?

* **Para qué sirve:** expone los endpoints del servicio de predicción (`GET /ready`, `GET /features`, `POST /predictions`), normaliza las entradas y ejecuta la inferencia ONNX.

* **Qué se implementó y qué herramientas se usaron:** estructura con `controllers/prediction.controller.js`, `models/prediction.model.js`, `services/prediction.service.js`, `package.json`, `server.js`, `Dockerfile` y `.dockerignore`, usando Express, `onnxruntime-node` y Mongoose para guardar predicciones en MongoDB.

### ¿Qué se completó en el Sprint 3 (`acquisition-service`)?

* **Para qué sirve:** obtiene datos horarios/diarios de consumo desde la API de KUNNA, transforma los datos al formato de entrada del modelo y guarda la muestra preparada en MongoDB.

* **Qué se implementó y qué herramientas se usaron:** estructura en `src/` (`controllers/acquisition.controller.js`, `models/sample.model.js`, `services/kunna.service.js`, `services/sample.service.js`, `app.js`), `server.js`, `package.json`, `Dockerfile` y `.dockerignore`. Se implementaron `getTimeRange()`, `fetchKunna()` (con `fetch`, cabecera `x-token-open-api` y `KUNNA_ALIAS`), `processMeasurements()`, `buildFeatures()` para el vector `[consumo_t, consumo_t-1, consumo_t-2, hora, dia_semana, mes, dia_mes]`, `acquireSample()` y `saveSample()` con Mongoose en `prepared_samples`. Se corrigió el fallo de `sampleService.saveSample` (que estaba vacío), las rutas en `src/app.js` y el montaje de `modelo/` en el `Dockerfile`.

### ¿Qué se completó en el Sprint 4 (`orchestrator-service` y Docker Compose)?

* **Para qué sirve:** unifica la ejecución del flujo completo (`POST /orchestrate`) y levanta toda la infraestructura en red con un solo comando.

* **Qué se implementó y qué herramientas se usaron:** estructura en `src/` (`controllers/orchestrator.controller.js`, `services/orchestrator.service.js`, `app.js`), `server.js`, `package.json`, `Dockerfile` y `.dockerignore` con Express y `fetch` para llamar primero a `acquisition-service` (`POST /samples`) y luego a `prediction-service` (`POST /predictions`). En la raíz se configuró `docker-compose.yml` con `mongodb`, `acquisition-service`, `prediction-service` y `orchestrator-service`, sus *healthchecks* y `.env.example`.

### ¿Qué se ha hecho en el entorno real, pruebas y GitHub?

* Se configuró `.env` con el `TOKEN` real de KUNNA y `KUNNA_ALIAS` (`6339651`), se levantaron los cuatro contenedores con Docker Compose y se verificó su estado.

* Se ejecutó con éxito `POST http://localhost:8080/orchestrate` con `curl`, comprobando la obtención de datos desde KUNNA, el guardado en `prepared_samples`, la inferencia ONNX y el guardado en `predictions`.

* Se configuró la identidad de Git (`tvk2-user`, `tvk2@alu.ua.es`) y se subió el commit a `origin/main` en `tvk2-user/TRABAJO-SOD-3.git` mediante Personal Access Token.

## 3. Lo que queda por hacer

### ¿Qué verificaciones técnicas y de datos conviene revisar?

* Comprobar en `mongosh` el conteo exacto de documentos en `prepared_samples` y `predictions` usando `printjson` / `countDocuments()`.

* Revisar `buildFeatures()` en `acquisition-service/src/services/kunna.service.js` para verificar si `getDay()` (`0–6`) y `getMonth()` (`0–11`) de JavaScript coinciden con la codificación esperada por el modelo ONNX entrenado en Python/Pandas (por ejemplo, si el mes se esperaba en `1–12` o con otro criterio de día de la semana).

* Probar los endpoints individuales (`GET /health`, `POST /samples`, `GET /ready`, `GET /features`, `POST /predictions`) y tener listas las peticiones en Postman para la demostración.

### ¿Qué queda pendiente en limpieza del repositorio y documentación?

* Mantener `.env` fuera del repositorio (contiene el `TOKEN` de KUNNA) y revisar si conviene eliminar la copia duplicada `prediction-service/modelo/` si el `Dockerfile` ya utiliza `modelo/` desde la raíz.

* Completar y revisar `sprints/` y el `README.md` principal con la arquitectura, variables de `.env.example`, comandos de `docker compose` y ejemplos de peticiones.

### ¿Qué hay que preparar para la entrega y la defensa?

* Reunir los entregables solicitados (`README.md`, `sprints/`, código en GitHub y evidencias de ejecución).

* Repasar los puntos clave de defensa: funcionamiento del pipeline `POST /orchestrate`, por qué la normalización (`mean` y `scale` de entrenamiento) se aplica en `prediction-service` y no en `acquisition-service`, y separación entre entrenamiento offline y ejecución en producción.
