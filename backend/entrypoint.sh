#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py createcachetable
if [ "$DEMO_MODE" = "1" ]; then
    python manage.py seed_demo
fi

# Browsers open spare connections in advance and each one holds a thread for a few
# seconds, so a handful of threads would let a few visitors stall everyone else.
exec gunicorn config.wsgi \
    --bind "0.0.0.0:${PORT:-8000}" \
    --workers "${WEB_CONCURRENCY:-1}" --threads "${GUNICORN_THREADS:-32}" \
    --access-logfile - --no-control-socket --worker-tmp-dir /dev/shm
