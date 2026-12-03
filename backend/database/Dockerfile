FROM postgres:17-alpine
LABEL org.opencontainers.image.source=https://github.com/Daniel-Sarrio/textora

# Se ejecuta solo la primera vez, cuando el volumen está vacío
COPY schema.sql /docker-entrypoint-initdb.d/01-schema.sql
