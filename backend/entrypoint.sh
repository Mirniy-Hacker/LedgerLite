#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py createcachetable
if [ "$DEMO_MODE" = "1" ]; then
    python manage.py seed_demo
fi

exec gunicorn config.wsgi \
    --bind "0.0.0.0:${PORT:-8000}" \
    --workers "${WEB_CONCURRENCY:-1}" --threads 4 \
    --access-logfile - --no-control-socket --worker-tmp-dir /dev/shm
