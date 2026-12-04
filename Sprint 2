El **Sprint 2** se centra en construir y completar el **`prediction-service`** (puerto `3002`), que es el microservicio encargado de validar las 7 features, normalizarlas con `normalizacion.json`, ejecutar la inferencia sobre `modelo.onnx` usando `onnxruntime-node`, guardar la predicción en **MongoDB** y cumplir el contrato REST definido para la práctica.

### Qué hay que saber y qué se hace en el Sprint 2

* **Estructura en capas de `prediction-service`:** A partir de las plantillas de Trello (`prediction.service.js`, `prediction.controller.js` y `server_old.js`), el proyecto se organiza separando responsabilidades para que sea fácil de mantener:


* `modelo/` → `modelo.onnx` y `normalizacion.json` (generados en el Sprint 1).


* `models/` → Esquema de Mongoose para guardar las predicciones en MongoDB.


* `services/` → `prediction.service.js` (carga del modelo ONNX, normalización, tensor de entrada, inferencia, cálculo de `latencyMs` y guardado en BD).


* `controllers/` → `prediction.controller.js` (recibe `req`, llama al servicio y devuelve el JSON con el código HTTP adecuado).


* `routes/` (opcional si lo separas o directo en el servidor) y archivo principal (`server.js` o `index.js`) → configura Express (`app.use(express.json())`), conecta a MongoDB, inicializa `initModel()` y expone los endpoints en el puerto `3002`.




* **Ajustes clave que pide el Sprint 2 sobre las plantillas:**
* **Completar salida de `POST /predictions`:** En la plantilla del controlador aparecen `predictionId: 0` y `timestamp: 0` como marcadores temporales; hay que devolver el ID real generado en MongoDB (`predictionId`), el valor `prediction`, `timestamp` en formato ISO (`new Date().toISOString()`) y `latencyMs`.


* **Añadir endpoints que faltan:** Según el contrato, el servicio necesita `GET /health` (servicio levantado → `200`), `GET /ready` (modelo ONNX cargado y sesión inicializada → `200` si está listo o `503` si no) y `GET /features` (lista de las 7 características), además de `POST /predictions`.


* **Persistir en MongoDB:** Guardar cada predicción junto con `dataId` (`meta.dataId`), `features`, `prediction` y metadatos útiles como `featureCount`, `source` y `latencyMs`.


* **Probar con Postman:** Enviar peticiones `POST /predictions` siguiendo el contrato (con `features` y `meta`) y comprobar tanto la respuesta JSON como el documento guardado en MongoDB.





### Posibles preguntas de la profesora en la defensa

* **Diferencia entre `/health` y `/ready`:** ¿Por qué `GET /health` puede devolver `200` aunque `GET /ready` devuelva `503`? (Porque el servidor Express puede estar arrancado, pero `onnxruntime` aún no ha terminado de cargar `modelo.onnx` o falló al inicializar la sesión).


* **Normalización y tensor:** ¿Por qué se divide `(valor - mean[i]) / scale[i]` y qué significa crear un `ort.Tensor("float32", ..., [1, datos.length])`?


* **Trazabilidad y persistencia:** ¿Para qué guardamos `meta.dataId` y `latencyMs` en la predicción? (Para enlazar la predicción con la muestra de adquisición y medir el tiempo de inferencia).


* **Validación de errores:** ¿Qué código HTTP debe devolverse si `features` no tiene 7 números o contiene `NaN`? (`400 Bad Request`).



---

### Cómo crear carpetas y archivos desde la web en GitHub (sin instalar nada)

Como dices que tu repositorio está vacío y no sabes crear carpetas en la web, el truco en GitHub es muy sencillo: **en la web no creas carpetas vacías; creas un archivo y escribes `carpeta/archivo.js` en el nombre del archivo**. Al hacer *Commit*, GitHub crea la carpeta automáticamente.

1. **Crea la carpeta modelo y sube tus archivos del Sprint 1:** En github.com (navegador).
Entra en tu repositorio en GitHub, haz clic en **Add file > Upload files**, arrastra `modelo.onnx` y `normalizacion.json` (si aún no están dentro de `modelo/`, súbelos y muévelos o súbelos desde una carpeta llamada `modelo` comprimida/organizada). Si usas **Add file > Create new file**, al escribir `modelo/.gitkeep` y pulsar *Commit changes* se crea la carpeta `modelo/`.
*Verification:* En la raíz de tu repositorio ves la carpeta `modelo/` con `modelo.onnx` y `normalizacion.json` dentro.


2. **:** Con Add file.
Create new file" title="Crea las carpetas models, services y controllers">
Haz clic en **Add file > Create new file**. En el campo del nombre escribe `models/prediction.model.js` (o `models/prediccion.js`), pon un comentario inicial y haz **Commit changes**. Repite lo mismo creando `services/prediction.service.js`, `controllers/prediction.controller.js` y `server.js` (junto con tu `package.json`).
*Verification:* Al volver a la vista principal del repositorio en GitHub, ves creadas las carpetas `models/`, `services/` y `controllers/` y los archivos en su sitio.


3. **Edita y organiza varios archivos más rápido en el navegador:** Opcional: editor web github.dev.
Dentro de tu repositorio en GitHub, pulsa la tecla **`.`** (punto) para abrir **github.dev** en el navegador. Ahí tienes un explorador lateral con botones para crear carpetas y archivos y un panel de *Source Control* para hacer *commit* sin instalar nada en Windows 10.
*Verification:* Al hacer *commit* en `github.dev` y volver a `github.com`, los cambios aparecen guardados en el repositorio.


Ten en cuenta también un detalle importante de tu flujo 100% web: en GitHub puedes crear y editar todos los archivos y carpetas sin instalar nada en el PC volátil de biblioteca, pero para **ejecutar** el servidor Node.js (`node server.js`), instalar paquetes (`npm install express onnxruntime-node mongoose`) y lanzar pruebas con Postman necesitarás un entorno que ejecute Node y conecte con MongoDB (por ejemplo, un entorno web como GitHub Codespaces o un espacio de trabajo online, y una base de datos en la nube como MongoDB Atlas).
