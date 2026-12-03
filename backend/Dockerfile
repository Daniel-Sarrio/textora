# Imagen base: Linux Alpine con Node.js
FROM node:26-alpine
LABEL org.opencontainers.image.source=https://github.com/Daniel-Sarrio/textora
WORKDIR /app

# Primero las dependencias, para aprovechar la caché de capas
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Después el código
COPY . .

# Usuario sin privilegios
USER node
EXPOSE 3000

# Sin "npm start": ese script lee un .env que no está en la imagen
CMD ["node", "server.js"]
