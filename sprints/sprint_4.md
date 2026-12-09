**Sprint 4** (`orchestrator-service` en el puerto `8080` y `docker-compose.yml` en la raíz) siguiendo el mismo estilo, con lo que se hace, posibles preguntas de la profesora y cómo organizarlo y probarlo.

---

### Qué hay que saber y qué se hace en el Sprint 4

* **Rol del orquestador (`orchestrator-service`, puerto `8080`):**
* Coordina el flujo completo entre los microservicios sin que el cliente o el frontend tenga que llamar a cada uno por separado.
* Primero envía una petición `POST` a `acquisition-service` (`ACQUISITION_URL`, por defecto `http://acquisition-service:3001/samples` o `http://localhost:3001/samples`) para obtener la muestra de KUNNA y su vector de 7 `features`.
* Después envía `{ features, meta }` mediante `POST` a `prediction-service` (`PREDICTION_URL`, por defecto `http://prediction-service:3002/predictions` o `http://localhost:3002/predictions`) para obtener la predicción y devuelve una respuesta consolidada.


* **Estructura en capas de `orchestrator-service`:**
* `package.json` → dependencias (`express`, `dotenv`) y script de arranque (`npm start`).
* `server.js` → carga variables de entorno con `dotenv`, importa `src/app.js` y levanta el servidor en el puerto `8080` (`PORT` / `PORT_ORQ`).
* `src/app.js` → configura Express (`express.json()`) y expone `GET /health` y `POST /orchestrate`.
* `src/controllers/orchestrator.controller.js` → maneja `getHealth` (`200`) y `executeOrchestration` (llama al servicio, responde con el resultado o propaga el código de error HTTP adecuado).
* `src/services/orchestrator.service.js` → implementa `runPipeline()` con la secuencia de llamadas HTTP (`fetch`), validación de `features` y composición de la respuesta final (`sampleId`, `predictionDate`, `features` y `prediction`).
* `Dockerfile` y `.dockerignore` → empaquetan el microservicio en un contenedor Node.js limpio excluyendo `node_modules`, `.git`, `.env`, etc.


* **Orquestación conjunta con `docker-compose.yml` y `.env.example`:**
* En la raíz del repositorio se define `docker-compose.yml` con `mongodb` (`mongo:8.0`, volumen `mongo-data` y *healthcheck*), `acquisition-service`, `prediction-service` y `orchestrator-service`.
* Se usan `depends_on` con `condition: service_healthy` para que los servicios esperen a que `mongodb` (y el orquestador a adquisición y predicción) estén listos antes de arrancar.
* Se documentan las variables en `.env.example` (`MONGO_URI`, `PORT_ACQ`, `KUNNA_URL`, `TOKEN`, `KUNNA_ALIAS`, `PORT_PRE`, `PORT_ORQ`, `ACQUISITION_URL`, `PREDICTION_URL`) y se prueban los endpoints en Postman / `curl` (`GET /health` y `POST /orchestrate`).



---

### Posibles preguntas de la profesora en la defensa

* **Ventaja del orquestador:** ¿Por qué usar un `orchestrator-service` en lugar de que el cliente llame directamente primero a adquisición y luego a predicción? (Porque centraliza el flujo de negocio, simplifica el contrato de entrada para el cliente/UI y desacopla los pasos intermedios).
* **Orden de ejecución y dependencias:** ¿Qué ocurre si `acquisition-service` falla (por ejemplo por error de KUNNA o token inválido) antes de llamar a `prediction-service`? (El orquestador detiene el flujo, no lanza la inferencia sobre datos inválidos y devuelve el error correspondiente).
* **Red interna de Docker vs. puertos expuestos:** ¿Por qué en `docker-compose.yml` se usa `http://acquisition-service:3001/samples` y `http://prediction-service:3002/predictions` entre contenedores, y cómo funciona `depends_on` con `service_healthy`? (Porque en la red del *compose* los contenedores se resuelven por nombre de servicio y `service_healthy` espera a que pase el *healthcheck* real de la aplicación/base de datos, no solo a que el contenedor esté "iniciado").
* **Seguridad con variables de entorno:** ¿Por qué existe `.env.example` en el repositorio pero `.env` no debe subirse con credenciales reales? (Para documentar las variables necesarias sin exponer secretos como `TOKEN` en GitHub).

---

### Cómo crear y organizar el Sprint 4 en GitHub (sin instalar nada)

1. **Crea la carpeta `orchestrator-service` y sus archivos desde la web:** En github.com (navegador).
Usa **Add file > Create new file** escribiendo la ruta completa para que GitHub cree las subcarpetas automáticamente: `orchestrator-service/package.json`, `orchestrator-service/server.js`, `orchestrator-service/src/app.js`, `orchestrator-service/src/controllers/orchestrator.controller.js`, `orchestrator-service/src/services/orchestrator.service.js`, `orchestrator-service/Dockerfile` y `orchestrator-service/.dockerignore` (o edítalos cómodamente pulsando **`.`** para abrir `github.dev`).
*Verification:* En el repositorio ves `orchestrator-service/` con `src/app.js`, `src/controllers/`, `src/services/`, `server.js`, `package.json`, `Dockerfile` y `.dockerignore`.
2. **Añade `docker-compose.yml` y `.env.example` en la raíz:** En la raíz del repositorio.
Crea `docker-compose.yml` con los cuatro servicios (`mongodb`, `acquisition-service`, `prediction-service`, `orchestrator-service`) y `.env.example` con las variables sin secretos.
*Verification:* Ambos archivos aparecen en la raíz junto a `modelo/`, `acquisition-service/` y `prediction-service/`.
3. **Levanta el stack y prueba en Postman / terminal:** En tu entorno con Docker y `.env` configurado.
Arranca con `docker compose up --build -d`, comprueba `docker compose ps` y `GET /health` en `8080`, y lanza `POST /orchestrate` para verificar que encadena adquisición, inferencia ONNX y persistencia en MongoDB.
*Verification:* `POST /orchestrate` responde con `sampleId`, `predictionDate`, `features` y `prediction` (con `prediction` y `latencyMs`), y se crean registros en `prepared_samples` y `predictions`.

¿Quieres que repasemos algún punto de los cuatro sprints o que preparemos el `README.md` / preguntas de defensa?
