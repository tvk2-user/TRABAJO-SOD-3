# TRABAJO-SOD-3

## Comandos

# PARA UNA TERMINAL
```bash
ps aux | grep -E "node|3001|3002|8080" | grep -v grep
curl -i -s http://localhost:3001/health; echo ""
curl -i -s http://localhost:3002/health; echo ""
curl -i -s http://localhost:8080/health; echo ""
env | grep -E "^(ACQUISITION_URL|PREDICTION_URL|PORT|PORT_ACQ|PORT_PRE|PORT_ORQ)="
```

# PARA 4 TERMINLAES
Aquí tienes los comandos preparados para trabajar en **4 terminales** (tres para mantener los microservicios ejecutándose y una cuarta para comprobar salud y lanzar el flujo completo).

---

### Terminal 1 — `acquisition-service` (puerto `3001`)

```bash
cd /workspaces/TRABAJO-SOD-3/acquisition-service
set -a && . /workspaces/TRABAJO-SOD-3/.env && set +a
NODE_TLS_REJECT_UNAUTHORIZED=0 MONGO_URI="$(grep '^MONGO_URI=' /workspaces/TRABAJO-SOD-3/.env | cut -d '=' -f2-)" PORT="${PORT_ACQ:-3001}" npm start

```

### Terminal 2 — `prediction-service` (puerto `3002`)

```bash
cd /workspaces/TRABAJO-SOD-3/prediction-service
set -a && . /workspaces/TRABAJO-SOD-3/.env && set +a
MONGO_URI="$(grep '^MONGO_URI=' /workspaces/TRABAJO-SOD-3/.env | cut -d '=' -f2-)" PORT="${PORT_PRE:-3002}" npm start

```

### Terminal 3 — `orchestrator-service` (puerto `8080`)

```bash
cd /workspaces/TRABAJO-SOD-3/orchestrator-service
set -a && . /workspaces/TRABAJO-SOD-3/.env && set +a
PORT="${PORT_ORQ:-8080}" npm start

```

### Terminal 4 — Comprobaciones y ejecución del flujo

1. **Comprobar que los 3 servicios están activos y sanos:**

```bash
ps aux | grep "node server.js" | grep -v grep
curl -s http://localhost:3001/health && echo ""
curl -s http://localhost:3002/health && echo ""
curl -s http://localhost:8080/health && echo ""

```

2. **Lanzar la orquestación completa (`POST /orchestrate`):**

```bash
curl -i -X POST http://localhost:8080/orchestrate \
  -H "Content-Type: application/json" \
  -d '{}'

```

---

Si en algún momento prefieres usar **Docker Compose** en lugar de los procesos directos de Node.js, puedes levantarlo desde la raíz (`/workspaces/TRABAJO-SOD-3`) con `docker compose up --build -d` y comprobar su estado con `docker compose ps`.

¿Ya tienes arrancados los tres servicios en las terminales 1, 2 y 3 para lanzar la prueba en la 4?
