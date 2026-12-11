# Comandos para Ejecutar la Práctica — Práctica 3 SOD

Este documento reúne los comandos necesarios para arrancar los microservicios, verificar su estado (`/health` y `/ready`), probar el flujo completo (`POST /orchestrate`) y gestionar tanto la ejecución directa con **Node.js** (conectado a **MongoDB Atlas**) como el despliegue con **Docker Compose**.

---

## 1. Ejecución directa con Node.js (entorno actual con MongoDB Atlas)

En este modo se levantan los **3 microservicios** en puertos distintos (`3001`, `3002` y `8080`) apuntando a tu base de datos en **MongoDB Atlas** (`predicciones_sd`).

### 1.1. Comprobar estado del repositorio y dependencias
```bash
cd /workspaces/TRABAJO-SOD-3
git status
```

Si en algún servicio necesitas instalar dependencias:
```bash
cd /workspaces/TRABAJO-SOD-3/acquisition-service && npm install
cd /workspaces/TRABAJO-SOD-3/prediction-service && npm install
cd /workspaces/TRABAJO-SOD-3/orchestrator-service && npm install
```

### 1.2. Arrancar los 3 microservicios (en 3 terminales separadas)

> **Nota:** asegúrate de tener cargadas las variables de entorno correspondientes (`PORT`, `MONGO_URI`, `TOKEN` / `KUNNA_TOKEN`, `KUNNA_ALIAS`, `ACQUISITION_URL`, `PREDICTION_URL`, etc., o tu `.env` configurado) antes de arrancar cada servicio.

**Terminal 1 — `acquisition-service` (puerto `3001`):**
```bash
cd /workspaces/TRABAJO-SOD-3/acquisition-service
NODE_TLS_REJECT_UNAUTHORIZED=0 PORT=3001 npm start
```

**Terminal 2 — `prediction-service` (puerto `3002`):**
```bash
cd /workspaces/TRABAJO-SOD-3/prediction-service
PORT=3002 npm start
```

**Terminal 3 — `orchestrator-service` (puerto `8080`):**
```bash
cd /workspaces/TRABAJO-SOD-3/orchestrator-service
PORT=8080 ACQUISITION_URL=http://localhost:3001 PREDICTION_URL=http://localhost:3002 npm start
```

### 1.3. Arrancar los 3 microservicios en segundo plano desde una sola terminal (opcional)
```bash
cd /workspaces/TRABAJO-SOD-3/acquisition-service && NODE_TLS_REJECT_UNAUTHORIZED=0 PORT=3001 npm start > /tmp/acquisition.log 2>&1 &
cd /workspaces/TRABAJO-SOD-3/prediction-service && PORT=3002 npm start > /tmp/prediction.log 2>&1 &
cd /workspaces/TRABAJO-SOD-3/orchestrator-service && PORT=8080 ACQUISITION_URL=http://localhost:3001 PREDICTION_URL=http://localhost:3002 npm start > /tmp/orchestrator.log 2>&1 &
```

Para ver los logs en tiempo real si los lanzaste en segundo plano:
```bash
tail -f /tmp/acquisition.log /tmp/prediction.log /tmp/orchestrator.log
```

Para detener los procesos lanzados en segundo plano:
```bash
pkill -f "node.*server.js|node.*app.js|nodemon"
```

---

## 2. Comprobación de salud (`/health`, `/ready`) y pruebas del flujo

### 2.1. Comprobar `/health` en los 3 servicios
```bash
curl -s http://localhost:3001/health ; echo ""
curl -s http://localhost:3002/health ; echo ""
curl -s http://localhost:8080/health ; echo ""
```

### 2.2. Comprobar que el modelo ONNX está listo (`/ready`) y ver `/features` en `prediction-service`
```bash
curl -s http://localhost:3002/ready ; echo ""
curl -s http://localhost:3002/features ; echo ""
```

### 2.3. Probar cada paso por separado (opcional)

Probar adquisición (`POST /samples` en el `3001`):
```bash
curl -i -X POST http://localhost:3001/samples \
  -H "Content-Type: application/json" \
  -d '{}'
```

### 2.4. Probar el flujo completo de punta a punta (`POST /orchestrate` en el `8080`)
```bash
curl -i -X POST http://localhost:8080/orchestrate \
  -H "Content-Type: application/json" \
  -d '{}'
```

Con formato JSON legible (si tienes `jq` instalado):
```bash
curl -s -X POST http://localhost:8080/orchestrate \
  -H "Content-Type: application/json" \
  -d '{}' | jq .
```

---

## 3. Despliegue con Docker Compose (4 contenedores)

Si deseas levantar el entorno completo contenedorizado definido en `docker-compose.yml` (`mongodb`, `acquisition-service`, `prediction-service` y `orchestrator-service`):

### 3.1. Construir y levantar los contenedores
```bash
cd /workspaces/TRABAJO-SOD-3
docker compose up -d --build
```

### 3.2. Ver estado y logs de los contenedores
```bash
cd /workspaces/TRABAJO-SOD-3
docker compose ps
docker compose logs -f
```

### 3.3. Probar el flujo con Docker Compose levantado
```bash
curl -s http://localhost:3001/health ; echo ""
curl -s http://localhost:3002/health ; echo ""
curl -s http://localhost:3002/ready ; echo ""
curl -s http://localhost:8080/health ; echo ""
curl -i -X POST http://localhost:8080/orchestrate \
  -H "Content-Type: application/json" \
  -d '{}'
```

### 3.4. Apagar y limpiar contenedores
```bash
cd /workspaces/TRABAJO-SOD-3
docker compose down
```

*(Si quieres borrar también el volumen de datos de MongoDB en Docker: `docker compose down -v`)*

---

## 4. Comandos útiles de diagnóstico rápido

Comprobar qué puertos están escuchando (`3001`, `3002`, `8080`):
```bash
ss -tulpn 2>/dev/null || netstat -tlpn 2>/dev/null || ps aux | grep node
```

Comprobar estado de Git antes de terminar:
```bash
cd /workspaces/TRABAJO-SOD-3
git status
git log -n 3 --oneline
```