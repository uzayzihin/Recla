FROM node:20-alpine

WORKDIR /app

# Baileys needs git for some deps
RUN apk add --no-cache git

COPY package.json ./
RUN npm install --omit=dev

COPY index.js ./

# Auth state persistence dir (mount volume for Fly.io)
RUN mkdir -p /data/wa-auth
ENV AUTH_DIR=/data/wa-auth

EXPOSE 3000

CMD ["node", "index.js"]
