FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
COPY modelo /modelo
EXPOSE 3002
CMD ["node", "server.js"]
