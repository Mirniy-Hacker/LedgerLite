# --- SPA -------------------------------------------------------------------
FROM node:24-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# --- Django serving the API and the SPA ------------------------------------
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 FRONTEND_DIST=/app/spa
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=frontend /app/dist /app/spa
RUN python -m whitenoise.compress --quiet /app/spa \
    && SECRET_KEY=build DATABASE_URL=postgres://build/build python manage.py collectstatic --noinput -v 0 \
    && useradd --system --no-create-home app
USER app
EXPOSE 8000
CMD ["sh", "entrypoint.sh"]
