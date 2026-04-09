# BookIt — Sistema de Reservas de Citas

BookIt es una plataforma full-stack diseñada para la gestión automatizada de citas y servicios. Este proyecto está optimizado para un despliegue inmediato y automatizado utilizando Docker y contenedores pre-construidos.

## Imágenes en Docker Hub
Las imágenes utilizadas por este proyecto están disponibles públicamente:
- **Frontend**: `aldanal131/bookit-frontend:latest`
- **Backend**: `aldanal131/bookit-backend:latest`

## Requisitos Previos
- Docker y Docker Compose instalados en el sistema.

## Ejecución Rápida
Para levantar la aplicación completa (Frontend, Backend y Base de Datos), ejecute el siguiente comando en la raíz del proyecto:

```bash
docker compose up -d
```

Este comando descargará las imágenes necesarias, configurará la red, inicializará el volumen de persistencia para PostgreSQL y ejecutará los healthchecks funcionales.

## URLs de Acceso
Una vez levantados los servicios, puede acceder mediante:
- **Frontend (Interfaz de Usuario)**: [http://localhost:8080](http://localhost:8080)
- **Backend (Salud del Sistema)**: [http://localhost:3000/health](http://localhost:3000/health)

## Características Principales
- **Despliegue de un Solo Paso**: No requiere instalación de dependencias locales.
- **Persistencia de Datos**: Los datos de PostgreSQL se mantienen en un volumen dedicado.
- **Automatización de DB**: Creación de tablas e inserción de servicios iniciales al arrancar.
- **Reglas de Negocio**: Validación estricta de estados de cita (PENDING, DONE, CANCELLED).
- **Healthchecks**: Verificación de disponibilidad en todas las capas del stack.

## Estructura del Proyecto
```text
.
├── backend/             # Código fuente y Dockerfile del servidor Node.js
├── frontend/            # Código fuente y Dockerfile de la aplicación React
├── docker-compose.yml   # Orquestación de servicios
├── .env.example         # Plantilla de variables de entorno
└── README.md            # Documentación del proyecto
```
