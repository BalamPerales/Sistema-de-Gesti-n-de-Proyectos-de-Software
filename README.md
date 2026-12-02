# Sistema de Gestión, Seguimiento y Control Económico de Proyectos de Software — Entorno Docker (Laravel + React + MariaDB)

Entorno de desarrollo contenedorizado para el **Sistema de Gestión, Seguimiento y Control Económico de Proyectos de Software**, utilizando **Laravel, PHP, React, Vite, Node.js y MariaDB** con Docker Compose en Linux.

El objetivo es que cualquier integrante del equipo pueda comenzar a desarrollar sin instalar PHP, Composer, Node.js ni MariaDB directamente en su sistema operativo.

Funciona en Linux mediante Docker Engine y Docker Compose v2.

## 1. Tecnologías incluidas

| Tecnología | Función |
|---|---|
| Docker Engine | Ejecuta los contenedores |
| Docker Compose | Administra los servicios del proyecto |
| PHP 8.3 | Lenguaje del backend (incluye `pdo_mysql`, `bcmath`, `gd`, `intl`, `zip`) |
| Laravel 13 + Sanctum | Framework del backend, API REST y autenticación por tokens |
| Composer 2 | Administración de dependencias PHP |
| Extensión PHP `pdo_mysql` | Permite conectar PHP y Laravel con MariaDB |
| React 19 + Vite | Librería y entorno de desarrollo del frontend |
| Node.js 22 | Entorno de ejecución de React y Vite |
| MariaDB 11.4 (LTS) | Base de datos relacional |
| DBeaver / cliente SQL | Opcional, administración gráfica de MariaDB |
| Visual Studio Code | Editor de código recomendado |
| Git | Control de versiones |

Las versiones de PHP, Node.js y MariaDB están definidas en los `Dockerfile` y en `compose.yaml`. Si modificas esos archivos, revisa también los requisitos de compatibilidad de las tecnologías correspondientes.

## 2. Arquitectura

El entorno utiliza tres servicios principales:

- **React (Vite):** interfaz web para los perfiles de Administrador, Project Manager, Colaborador y Cliente.
- **Laravel:** API REST, autenticación, autorización, reglas de negocio, cálculos económicos y reportes.
- **MariaDB:** persistencia relacional de usuarios, proyectos, actividades, entregables, presupuestos, versiones, evidencias y auditoría.

```text
Navegador web
     |
     v
React (Vite) :5173
     |
     | Peticiones HTTP (/api -> proxy a laravel:8000)
     v
Laravel :8000
     |
     | Red interna de Docker
     v
MariaDB :3306
```

Los archivos del proyecto se encuentran en el equipo anfitrión y se comparten con los contenedores mediante volúmenes.

Esto permite editar el código desde Visual Studio Code con recarga automática sin reconstruir las imágenes cada vez que modificas un archivo.

Además, `frontend/vite.config.js` incluye un proxy de `/api` hacia `http://laravel:8000`, de modo que el frontend puede consumir la API usando rutas relativas como `/api/health`.

## 3. Estructura del proyecto

```text
laravel-react-mariadb/
├── compose.yaml
├── README.md
├── .gitignore
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── artisan
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── composer.json
│   └── ...
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── src/
    └── ...
```

Los archivos `vendor/`, `node_modules/`, `dist/` y `.env` local no deben publicarse en GitHub.

## 4. Requisitos del equipo

### Hardware recomendado

| Recurso | Mínimo práctico | Recomendado |
|---|---|---|
| Procesador | 2 núcleos | 4 núcleos o más |
| RAM | 8 GB | 16 GB o más |
| Espacio libre | 15 GB | 25 GB o más |
| Conexión a Internet | Para descargar imágenes y paquetes | Banda ancha |

Los requisitos dependen del tamaño del proyecto, de las imágenes descargadas y de las demás aplicaciones que estén ejecutándose.

### Software requerido

- Una distribución Linux de 64 bits compatible con Docker Engine.
- Docker Engine.
- Plugin Docker Compose v2.
- Git.
- Visual Studio Code (opcional).

No es necesario instalar PHP, Composer, Node.js ni MariaDB directamente en Linux. Todas estas herramientas se ejecutan dentro de los contenedores.

## 5. Puertos utilizados

| Servicio | Puerto del equipo | Puerto del contenedor |
|---|---:|---:|
| React (Vite) | 5173 | 5173 |
| Laravel | 8000 | 8000 |
| MariaDB | 3307 | 3306 |

Direcciones locales:

- React: http://localhost:5173
- Laravel: http://localhost:8000
- Endpoint de verificación (directo): http://localhost:8000/api/health
- Endpoint de verificación (vía proxy React): http://localhost:5173/api/health
- MariaDB: `127.0.0.1:3307`, únicamente desde el equipo anfitrión.

MariaDB se publica en `127.0.0.1:3307` para evitar conflictos con un servicio local de MySQL/MariaDB en el puerto `3306` y para no exponer la base de datos directamente a otros equipos de la red.

Si algún puerto está ocupado, modifica el lado izquierdo de la asignación en `compose.yaml`. Por ejemplo:

```yaml
ports:
  - "5174:5173"
```

En este caso, React quedaría disponible en `http://localhost:5174`.

## 6. Instalación en Linux

### 6.1. Instalar Docker

Instala Docker Engine y el plugin Docker Compose siguiendo la documentación oficial:

https://docs.docker.com/engine/install/

Comprueba que estén disponibles:

```bash
docker --version
docker compose version
docker run --rm hello-world
```

Si tu usuario no tiene permisos para utilizar Docker, consulta la documentación oficial sobre permisos y grupos. Ten presente que pertenecer al grupo `docker` otorga privilegios equivalentes a los de administrador.

### 6.2. Clonar el repositorio

```bash
git clone git@github.com:<organizacion-o-usuario>/laravel-react-mariadb.git
cd laravel-react-mariadb
```

Si no tienes configurada una clave SSH en GitHub, puedes clonar usando la URL HTTPS:

```bash
git clone https://github.com/<organizacion-o-usuario>/laravel-react-mariadb.git
cd laravel-react-mariadb
```

### 6.3. Configurar Laravel

Comprueba que exista el archivo de ejemplo:

```bash
ls backend/.env.example
```

Crea el archivo local:

```bash
cp backend/.env.example backend/.env
```

Verifica que en `backend/.env` estén configuradas las variables de MariaDB:

```dotenv
DB_CONNECTION=mariadb
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=sgp_db
DB_USERNAME=sgp_user
DB_PASSWORD=sgp_pass
```

Conserva las demás variables de Laravel. No publiques el archivo `.env` real.

### 6.4. Preparar las dependencias

Construye las imágenes:

```bash
docker compose build
```

Instala las dependencias de Laravel:

```bash
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -e HOME=/tmp laravel composer install
```

Instala las dependencias de React:

```bash
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -e HOME=/tmp react npm install
```

Genera la clave de la aplicación Laravel:

```bash
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" laravel php artisan key:generate
```

### 6.5. Iniciar los servicios

```bash
docker compose up -d
```

Ejecuta las migraciones iniciales en MariaDB:

```bash
docker compose exec laravel php artisan migrate
```

Comprueba el estado de los contenedores:

```bash
docker compose ps
```

Consulta los registros si algún servicio no inicia:

```bash
docker compose logs --tail=100
```

Cuando los servicios estén activos, abre:

- http://localhost:5173
- http://localhost:8000
- http://localhost:5173/api/health

## 7. Trabajar con Visual Studio Code

Abre la carpeta raíz del proyecto desde la terminal:

```bash
code .
```

Extensiones recomendadas:

- PHP Intelephense.
- Laravel Official Extension (o Laravel Extra Intellisense).
- ES7+ React/Redux/React-Native snippets.
- Docker.
- EditorConfig for VS Code.

Los cambios que hagas en los archivos compartidos estarán disponibles de inmediato en los contenedores. No necesitas abrir un editor dentro de Docker.

## 8. Comandos frecuentes de Laravel

Ejecuta los comandos desde la raíz del proyecto.

Consultar comandos disponibles:

```bash
docker compose exec laravel php artisan list
```

Consultar rutas:

```bash
docker compose exec laravel php artisan route:list
```

Crear un modelo con su migración y factory:

```bash
docker compose exec laravel php artisan make:model Proyecto -mf
```

Crear un controlador API:

```bash
docker compose exec laravel php artisan make:controller Api/ProyectoController --api
```

Ejecutar migraciones:

```bash
docker compose exec laravel php artisan migrate
```

Reconstruir la base de datos y ejecutar seeders:

```bash
docker compose exec laravel php artisan migrate:fresh --seed
```

Ejecutar pruebas automatizadas:

```bash
docker compose exec laravel php artisan test
```

Limpiar la configuración cacheada:

```bash
docker compose exec laravel php artisan config:clear
```

Instalar un paquete PHP:

```bash
docker compose exec laravel composer require nombre/paquete
```

Instalar dependencias del proyecto:

```bash
docker compose exec laravel composer install
```

Generar la clave de Laravel:

```bash
docker compose exec laravel php artisan key:generate
```

Los comandos `exec` requieren que el contenedor esté en ejecución. Para ejecutar un comando sin mantener el servicio activo, utiliza `docker compose run --rm`.

## 9. Comandos frecuentes de React

Consultar las versiones de Node.js y npm:

```bash
docker compose exec react node -v
docker compose exec react npm -v
```

Instalar una dependencia (por ejemplo, `react-router-dom` o `axios`):

```bash
docker compose exec react npm install react-router-dom axios
```

Compilar la aplicación para producción:

```bash
docker compose exec react npm run build
```

Ejecutar el linter:

```bash
docker compose exec react npm run lint
```

Consultar los scripts definidos en `package.json`:

```bash
docker compose exec react npm run
```

Si agregas o modificas dependencias, conserva actualizado `package.json` junto con `package-lock.json` para mantener reproducibles las instalaciones del equipo.

## 10. Conexión y administración de MariaDB

### Credenciales de desarrollo

| Propiedad | Valor |
|---|---|
| Usuario de aplicación | `sgp_user` |
| Contraseña de aplicación | `sgp_pass` |
| Usuario root | `root` |
| Contraseña root | `rootpass` |
| Base de datos de aplicación | `sgp_db` |
| Host desde Laravel | `mariadb` |
| Puerto interno | `3306` |
| Puerto en el equipo anfitrión | `3307` (`127.0.0.1`) |

Estas credenciales son exclusivamente para desarrollo local. Deben cambiarse antes de desplegar la aplicación en un entorno real.

### Abrir la consola de MariaDB

```bash
docker compose exec mariadb mariadb -u sgp_user -psgp_pass sgp_db
```

Dentro de la consola de MariaDB:

```sql
SHOW TABLES;
SELECT DATABASE(), VERSION();
```

Salir:

```sql
EXIT;
```

### Conectar un cliente gráfico (DBeaver, DataGrip, etc.)

Configura una nueva conexión de tipo **MariaDB** con los siguientes datos:

- **Host:** `127.0.0.1`
- **Puerto:** `3307`
- **Base de datos:** `sgp_db`
- **Usuario:** `sgp_user`
- **Contraseña:** `sgp_pass`

### Comprobar la conexión desde Laravel

```bash
docker compose exec laravel php artisan tinker --execute="dump(DB::select('SELECT DATABASE() AS db, VERSION() AS version'));"
```

También puedes comprobar el endpoint HTTP de salud:

```bash
curl http://localhost:8000/api/health
```

Una respuesta como `{"status":"ok","database":"sgp_db"}` confirma que Laravel se conecta correctamente con MariaDB.

## 11. Administración de Docker Compose

Iniciar servicios:

```bash
docker compose up -d
```

Reconstruir imágenes y arrancar servicios:

```bash
docker compose up -d --build
```

Ver contenedores:

```bash
docker compose ps
```

Ver registros en tiempo real:

```bash
docker compose logs -f
```

Reiniciar un servicio:

```bash
docker compose restart laravel
```

Detener los servicios del proyecto:

```bash
docker compose down
```

El comando anterior detiene y elimina los contenedores y la red de este proyecto, pero conserva los volúmenes nombrados por defecto.

**No ejecutes `docker compose down -v` salvo que realmente quieras eliminar los volúmenes y todos los datos de MariaDB.** En este entorno, el volumen de MariaDB se llama `mariadb_data`.

## 12. Persistencia de MariaDB

La base de datos utiliza un volumen Docker:

```yaml
volumes:
  mariadb_data:
```

Los datos se conservan al recrear el contenedor mientras no elimines el volumen.

Para comprobar los volúmenes:

```bash
docker volume ls
```

El nombre habitual del volumen generado por Compose es:

```text
laravel-react-mariadb_mariadb_data
```

El nombre puede cambiar si se modifica el nombre de la carpeta del proyecto o se declara explícitamente otro nombre de volumen.

Para generar un respaldo lógico de la base de datos:

```bash
docker compose exec mariadb mariadb-dump -u sgp_user -psgp_pass sgp_db > respaldo_sgp_db.sql
```

No consideres el volumen Docker por sí solo como un respaldo definitivo.

## 13. Solución de problemas

### Un puerto está ocupado

Consulta qué proceso escucha en un puerto en Linux (por ejemplo, `5173`, `8000` o `3307`):

```bash
sudo ss -ltnp 'sport = :5173'
```

Cambia el puerto externo en `compose.yaml` y vuelve a crear el servicio afectado:

```bash
docker compose up -d react
```

### Laravel no inicia

Consulta los registros:

```bash
docker compose logs --tail=100 laravel
```

Comprueba que existan `backend/.env`, `backend/vendor/` y `backend/artisan`.

Si faltan las dependencias:

```bash
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -e HOME=/tmp laravel composer install
```

### React no inicia

Consulta los registros:

```bash
docker compose logs --tail=100 react
```

Si faltan dependencias:

```bash
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -e HOME=/tmp react npm install
```

### MariaDB no inicia

Consulta los registros:

```bash
docker compose logs --tail=100 mariadb
```

Verifica también el estado del `healthcheck`:

```bash
docker inspect --format='{{json .State.Health.Status}}' sgp_mariadb
```

### Verificar la extensión `pdo_mysql` en PHP

Comprueba que las extensiones necesarias (`pdo_mysql` y `bcmath`) estén habilitadas:

```bash
docker compose exec laravel php -m | grep -E "pdo_mysql|bcmath"
```

Si falta alguna extensión, revisa `backend/Dockerfile` y reconstruye la imagen con `docker compose up -d --build`.

### MariaDB funciona, pero Laravel no se conecta

Comprueba que en `backend/.env`:

- `DB_CONNECTION` sea `mariadb`.
- `DB_HOST` sea `mariadb` (el nombre del servicio en `compose.yaml`), **no** `localhost` ni `127.0.0.1`, cuando Laravel se ejecuta dentro de Docker.
- `DB_PORT` sea `3306` (el puerto interno del contenedor, no el `3307` del anfitrión).

Después limpia la configuración cacheada:

```bash
docker compose exec laravel php artisan config:clear
```

## 14. Seguridad

Esta configuración está pensada para desarrollo local, no para producción.

- No publiques archivos `.env` con secretos o credenciales.
- Cambia las contraseñas de desarrollo antes de desplegar.
- No expongas MariaDB directamente a Internet.
- No utilices la cuenta `root` de MariaDB desde la aplicación; utiliza un usuario con permisos restringidos a la base de datos del proyecto.
- No incluyas `vendor/`, `node_modules/`, respaldos `.sql`, datos de la base de datos ni archivos privados en Git.
- Mantén Docker, las imágenes y las dependencias actualizados.
- Configura HTTPS, autenticación, autorización por roles y permisos, validación de archivos y límites de recursos antes de pasar a producción.

## 15. Publicar cambios en GitHub

Desde la raíz del repositorio:

```bash
git status
git add .
git commit -m "Describe los cambios realizados"
git push
```

Revisa siempre `git status` antes de confirmar cambios para evitar publicar archivos sensibles como `backend/.env`.

## 16. Licencia y contribuciones

Añade una licencia al repositorio si deseas definir cómo otras personas pueden reutilizar, modificar y distribuir el proyecto.

Para colaborar con el equipo, crea una rama independiente por funcionalidad o módulo, realiza tus cambios y abre un pull request para revisión.

---

**Proyecto:** Sistema de Gestión, Seguimiento y Control Económico de Proyectos de Software

**Objetivo:** proporcionar un entorno reproducible de desarrollo en Linux para aplicaciones Laravel + React + MariaDB utilizando Docker Compose.
