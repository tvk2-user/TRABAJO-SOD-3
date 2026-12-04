PRÁCTICA 3 SOD
SPRINT 1
¡Perfecto! Ya tengo los documentos (`contratos.pdf`, `Diagrama_de_componentes.png`, `Diagrama_de_secuencia.jpg`, `Material_complementario_CRUD.pdf`, `MLP.pdf` y `Pasos_Kaggle.pdf`) y claro que lo harás **100% en la web desde Windows 10** sin instalar apps en el PC volátil.

---

## 1. Qué hay que saber, qué se hace en el Sprint 1 y qué te puede preguntar la profesora

### Lo que necesitas tener claro antes de empezar

* **Arquitectura distribuida por microservicios REST:** El sistema no es un monolito; se divide en servicios independientes que cooperan mediante peticiones HTTP/JSON sobre TCP/IP (`orchestrator-service` en el puerto `8080`, `acquisition-service` en el `3001` y `prediction-service` en el `3002`), más un frontend `web-ui` y persistencia en MongoDB.


* **Regla de oro del frontend y del orquestador:** El frontend solo llama a `POST /executions` del orquestador; el orquestador coordina primero `POST /samples` en `acquisition-service` (que devuelve `dataId` y las 7 `features` sin normalizar) y luego `POST /predictions` en `prediction-service` (enviando esas `features` y `meta.dataId`), devolviendo una respuesta compacta al frontend.


* **Contrato exacto de las 7 features:** Siempre en este orden y cantidad (`featureCount: 7`): `[consumo_t, consumo_t-1, consumo_t-2, hora, dia_semana, mes, dia_mes]`.


* **Responsabilidad de normalización:** `acquisition-service` entrega las features **sin normalizar**; `prediction-service` es quien valida el vector, aplica la normalización con los **mismos parámetros (`mean` y `scale`) calculados exclusivamente en el conjunto de entrenamiento** (`StandardScaler`), ejecuta la inferencia en ONNX Runtime y guarda el resultado en MongoDB.


* **Separación entrenamiento offline vs. inferencia:** Entrenas el MLP en Python/Kaggle, lo exportas a `modelo.onnx` junto con `normalizacion.json` (y verificas que Keras y ONNX predicen lo mismo) para luego cargarlo en el microservicio de predicción.


* **Pila MEAN y estructura en capas:** Node.js + Express + MongoDB/Mongoose, organizando el código en capas (`controllers`, `services`, `models` y punto de entrada) en lugar de meterlo todo en un único archivo.



### Qué se hace exactamente en el Sprint 1

Según tu objetivo (*Definir arquitectura, contratos y entrenar el modelo predictivo*) y los materiales adjuntos, el Sprint 1 cubre tres bloques:

* **Definir la arquitectura:** Comprender el diagrama de componentes y el diagrama de secuencia (flujo desde pulsar "Predecir" en `web-ui` hasta obtener el resultado pasando por orquestador, adquisición, predicción, ONNX Runtime y MongoDB).


* **Definir y acordar los contratos:** Revisar los endpoints, puertos, métodos HTTP, cuerpos de petición/respuesta y códigos de estado de `orchestrator-service` (`GET /health`, `POST /executions`), `acquisition-service` (`GET /health`, `POST /samples`) y `prediction-service` (`GET /health`, `GET /ready`, `GET /features`, `POST /predictions`), así como el orden de las 7 features y los metadatos (`dataId`, `correlationId`, `latencyMs`).


* **Entrenar, validar y exportar el modelo MLP en Kaggle:** Subir `X_consumo.csv` y `y_consumo.csv` a Kaggle, dividir en train (70%), validación (15%) y test (15%), ajustar `StandardScaler` solo con `train`, entrenar el modelo secuencial MLP (`64` ReLU → `32` ReLU → `1` softplus con `adam`, `mse`, `mae` y `EarlyStopping`), evaluar con MSE, MAE, RMSE y R2, exportar `modelo.onnx` y `normalizacion.json`, y comprobar que Keras y ONNX dan resultados equivalentes.



### Posibles preguntas de la profesora en la defensa/presentación

* **Arquitectura y comunicación:** ¿Por qué el frontend no llama directamente a `acquisition-service` ni a `prediction-service`? ¿Qué ocurre si falla `acquisition-service` o si el modelo ONNX aún no ha terminado de cargarse (`GET /ready` en 503 vs. `GET /health` en 200)?


* **Contratos y trazabilidad:** ¿Para qué sirve `correlationId` en `POST /predictions` y qué representa `dataId`? ¿Qué pasa si llegan menos o más de 7 features o valores `NaN`?


* **Entrenamiento y normalización:** ¿Por qué se aplica `StandardScaler` (`fit_transform`) solo en `X_train` y luego `transform` en validación/test y en producción, y no sobre todo el dataset antes de dividir? ¿Por qué `prediction-service` normaliza y no `acquisition-service`?


* **Modelo y métricas:** ¿Qué hace una MLP, qué papel tienen las capas ocultas con ReLU y la salida con `softplus` (o lineal en regresión), qué significa `EarlyStopping` con `patience=10` y `restore_best_weights=True`, y cómo interpretas MAE, RMSE y R2?


* **Exportación a ONNX:** ¿Por qué entrenamos offline en Kaggle y exportamos a ONNX en vez de entrenar dentro del microservicio Node.js, y cómo comprobamos que `modelo.onnx` no pierde precisión frente a Keras?



---

## 2. Hagamos el Sprint 1 paso a paso (100% desde la web)

Como estás en un Windows 10 de biblioteca y quieres evitar instalar programas, partiremos el trabajo en dos frentes web: **Kaggle** (para entrenar y exportar el modelo) y **GitHub** (para documentar y guardar arquitectura/contratos en tu repositorio desde el navegador).

### Paso A: Preparar el repositorio en GitHub desde la web (sin instalar nada)

1. Entra en **github.com** e inicia sesión; crea un repositorio nuevo (por ejemplo `p3-sd-consumo-electrico`) marcando *Add a README file*.
2. Dentro del repo, pulsa la tecla **`.`** (punto) para abrir **github.dev** en el navegador (o crea archivos directamente con *Add file > Create new file*).
3. Crea al menos una carpeta `docs/` con `arquitectura-y-contratos.md` (o guarda ahí tus notas y esquemas del Sprint 1) y haz *Commit* directamente en GitHub. Así, aunque se apague el PC de biblioteca, todo queda en tu cuenta.

### Paso B: Entrenar, evaluar y exportar el MLP en Kaggle (100% web)

1. Entra en **kaggle.com**, ve a **Code / Notebooks** y haz clic en **+ New Notebook**.


2. En el panel derecho (**Input**), haz clic en **+ Add Input > Upload file** y sube `X_consumo.csv` y `y_consumo.csv` con el título `consumo-mlp` (fíjate en la ruta exacta que te muestre Kaggle en `/kaggle/input/datasets/...` y ajústala en `base = Path(...)` si difiere del ejemplo `irenlorenzofonseca/consumo-mlp-2026`).


3. Ejecuta las celdas de **carga y revisión de nulos/negativos** (`X.shape`, `y.shape`, `isna().sum()`, valores negativos en `consumo_t`, `consumo_t-1`, `consumo_t-2` e `y`).


4. Ejecuta la celda de **división (70% train / 15% val / 15% test) y normalización (`StandardScaler`)**, anotando los valores de `scaler.mean_` y `scaler.scale_`.


5. Define y entrena el modelo (`Input(shape=(7,))` → `Dense(64, activation="relu")` → `Dense(32, activation="relu")` → `Dense(1, activation="softplus")`, compilado con `adam`, `loss="mse"`, `metrics=["mae"]`, `epochs=100`, `batch_size=32` y `EarlyStopping(monitor="val_loss", patience=10, restore_best_weights=True)`).


6. Evalúa en test (gráficas de pérdida, `MSE`, `MAE`, `RMSE`, `R²` y predicciones vs. valores reales) y comprueba si las métricas están en rangos razonables según la tabla de referencia (por ejemplo MAE bajo y R2 alto; si no, revisa datos o hiperparámetros).


7. Instala `tf2onnx`, `onnx` y `onnxruntime`, exporta `/kaggle/working/modelo.onnx`, valida con `onnx.checker.check_model`, guarda `/kaggle/working/normalizacion.json` y ejecuta la comparativa `pred_keras` vs. `pred_onnx` (`assert_allclose`).


8. Al terminar, descarga desde el panel **Output** de Kaggle los archivos `modelo.onnx` y `normalizacion.json` (y guárdalos en tu nube personal o Drive/pendrive, además de guardar una copia de tu notebook de Kaggle) para tenerlos listos cuando toque el microservicio de predicción.



---

¿Ya tienes subidos `X_consumo.csv` y `y_consumo.csv` en Kaggle o estás empezando por crear el repositorio en GitHub y revisar algún punto concreto de los contratos antes de lanzar el entrenamiento?

