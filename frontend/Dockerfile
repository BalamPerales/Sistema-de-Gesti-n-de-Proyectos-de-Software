FROM node:22-bookworm-slim

WORKDIR /app

EXPOSE 5173

CMD ["sh", "-c", "if [ -f package.json ]; then npm run dev -- --host 0.0.0.0; else echo 'Inicializa React en /app antes de iniciar el servidor'; sleep infinity; fi"]
