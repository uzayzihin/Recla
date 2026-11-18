# İçerik üretim motoru · işçi kapsayıcısı (SUNUCU-PLANI 3.3 A, K4: başsız Claude CLI)
# Taslak: dağıtım The Reader'ın Terminal'inde betikle ve açık "evet"le (adım 10). Gelen port yok.
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
# Sürümler sabit (belge: -p için --bare ileride varsayılan olabilir; sürüm sabitlenir).
RUN npm install -g @anthropic-ai/claude-code@2.1.327 @higgsfield/cli@1.2.2 && npm cache clean --force
WORKDIR /motor
COPY *.mjs ./
COPY kaynak ./kaynak
COPY isci/mcp-bassiz.json ./mcp-bassiz.json
USER node
ENV PAYLASIM_VERI=/veri PAYLASIM_BASSIZ=1 HIGGSFIELD_KIP=sahte
# İşçi döngüsü (kuyruk → claude -p / takvimi_isle) adım 9'da yazılacak; şimdilik MCP sunucusunu sınamak için.
CMD ["node", "mcp-sunucu.mjs"]
