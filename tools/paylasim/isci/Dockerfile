# İçerik üretim motoru · işçi kapsayıcısı (SUNUCU-PLANI 3.3 A, K4: başsız Claude CLI)
# Taslak: dağıtım The Reader'ın Terminal'inde betikle ve açık "evet"le (adım 10). Gelen port yok.
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
# Sürümler sabit (belge: -p için --bare ileride varsayılan olabilir; sürüm sabitlenir).
RUN npm install -g @anthropic-ai/claude-code@2.1.327 @higgsfield/cli@1.2.2 && npm cache clean --force
WORKDIR /motor
# Yalnız çalışan dosyalar; sınama ve sahte sunucular imaja girmez (.dockerignore da veri, rapor ve .env'i dışarıda tutar).
COPY isci.mjs mcp-sunucu.mjs ortak.mjs meta.mjs higgsfield.mjs video.mjs bulucu.mjs youtube.mjs ./
COPY kaynak ./kaynak
COPY isci/mcp-bassiz.json ./mcp-bassiz.json
# Adlı birim ilk bağlandığında bu dizinin sahibini alır: node yazabilir (#245 denetimi, bulgu 2).
RUN mkdir -p /veri && chown node:node /veri
USER node
# claude oturumları birimde kalır (--resume kapsayıcı yenilense de sürer). Başsız kip yalnız claude'un açtığı köprüde (isci.mjs).
ENV PAYLASIM_VERI=/veri HIGGSFIELD_KIP=sahte CLAUDE_CONFIG_DIR=/veri/claude ICERIK_MCP_BASSIZ=/motor/mcp-bassiz.json
CMD ["node", "isci.mjs"]
