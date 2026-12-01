# Sistema de Control de Laboratorios de Cómputo — App Web (Proyecto C)

Aplicación web desarrollada en **React + Vite** para la gestión, asignación y administración TI de las computadoras y equipos periféricos de los laboratorios de cómputo de la Universidad Tecnológica El Retoño (`equipo-c2`). Funciona sincronizada en tiempo real con la aplicación móvil mediante la API REST compartida.

- **Aplicación en producción (Vercel):** `https://TU_URL_DE_VERCEL.vercel.app`

---

## Stack tecnológico

- **Frontend:** React + Vite
- **Enrutamiento y RBAC:** `react-router-dom` (`PublicRoute`, `PrivateRoute`, `UserOnlyRoute`, `AdminRoute`)
- **Estado y sesión:** Context API (`AuthContext`) + `localStorage`
- **Íconos y estilos:** `lucide-react` + CSS modular por vista (`src/index.css`)
- **Backend / API:** API REST desplegada en Render (`/api/auth/*`, `/api/labs/*`, `/api/users/*`)
- **Despliegue:** Vercel (SPA con `vercel.json`)

---

## Funcionalidades implementadas

### Autenticación y segregación de funciones (RBAC)
- Pantallas limpias de inicio de sesión y registro (`USER`), vista de perfil y cierre de sesión.
- **Segregación de roles:**
  - Un usuario `USER` no puede acceder a `/admin` (redirige automáticamente a `/labs`).
  - Un usuario `ADMIN` aterriza directamente en `/admin`, tiene bloqueado el acceso a `/assign/:id` y `/session` (`UserOnlyRoute`), no ve el enlace **Mi sesión** y visualiza `/labs` en modo **solo consulta** para evitar auto-asignaciones.
- Barra de navegación superior limpia (`TopHeader` oculta la barra de búsqueda dentro de `/admin`).

### Módulos operativos (USER)
- **C1 — Grid de Laboratorios (`LabsGridPage`):** Mapa de estaciones filtrable por laboratorio (`Lab-A`, `Lab-B`, `Redes`), KPIs de disponibilidad y buscador en tiempo real.
- **C2 — Asignación de Estación (`AssignPage`):** Selección de materia y duración estimada validada de **0.5 a 12 horas** (accesos rápidos `0.5 h`, `1 h`, `2 h`, `4 h`, controles `− / +` en saltos de `0.5` y entrada numérica) con cálculo automático de hora de fin.
- **C3 — Sesión Activa (`ActiveSessionPage`):** Seguimiento de la estación asignada con temporizador y liberación normal o con reporte de falla (pasa la PC automáticamente a `MANTENIMIENTO`).

### C4 — Panel de Administración TI (`AdminPage`, exclusivo `ADMIN`)
- Layout responsivo de 2 columnas con **4 KPIs en tiempo real** (Total equipos, Disponibles, Ocupadas, En mantenimiento).
- **01 / Computadoras:** Registro (`POST /api/labs/computers`), edición de datos mediante modal (`PATCH /api/labs/computers/:id`) y tabla con buscador, filtros y alternancia directa `MANTENIMIENTO` ↔ `DISPONIBLE`.
- **02 / Equipos periféricos:** Registro (`POST /api/labs/equipment`), listado con búsqueda instantánea (`GET /api/labs/equipment`) y edición mediante modal (`PATCH /api/labs/equipment/:id`).
- **03 / Monitor de asignaciones:** Tabla filtrable (`GET /api/labs/assignments`) y modal de **liberación forzada con motivo obligatorio** (`PATCH /api/labs/assignments/:id/release`).
- **Usuarios del laboratorio:** Panel lateral con buscador, filtro de estatus (`Todos` / `Activo` / `Inactivo`), actualización de roles por lote (`PATCH /api/users/:id/role`) y **alta/baja de cuentas** (`PATCH /api/users/:id/status`) con protección contra auto-modificación.

---

## Variables de entorno

El archivo `.env` está excluido en `.gitignore`. Crea uno en la raíz a partir de `.env.example`:

```env
VITE_API_URL=[https://proyecto-idgs9-v1.onrender.com](https://proyecto-idgs9-v1.onrender.com)
VITE_API_TOKEN=TU_API_TOKEN_AQUI
```

---

## Instalación y ejecución local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env` y configurar `VITE_API_URL` y `VITE_API_TOKEN`.
3. Levantar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Verificar compilación de producción:
   ```bash
   npm run build
   ```

---

## Despliegue en Vercel

El repositorio incluye `vercel.json` con reglas de `rewrites` hacia `/index.html` para evitar errores `404` al recargar rutas de React Router.

Configuración en Vercel:
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** definir `VITE_API_URL` y `VITE_API_TOKEN` en *Project Settings → Environment Variables*.

---

## Estructura del proyecto

```text
web/
├── src/
│   ├── components/
│   │   └── TopHeader.jsx          # Navegación condicional por rol y ruta
│   ├── context/
│   │   └── AuthContext.jsx        # Sesión JWT, datos de usuario y rol
│   ├── pages/
│   │   ├── LoginPage.jsx          # Inicio de sesión
│   │   ├── RegisterPage.jsx       # Registro de estudiantes
│   │   ├── LabsGridPage.jsx       # C1 - Mapa de estaciones (solo lectura para ADMIN)
│   │   ├── AssignPage.jsx         # C2 - Asignación (0.5 a 12 h, exclusivo USER)
│   │   ├── ActiveSessionPage.jsx  # C3 - Sesión activa y liberación (exclusivo USER)
│   │   ├── ProfilePage.jsx        # Perfil de usuario
│   │   └── AdminPage.jsx          # C4 - Panel de Administración TI (exclusivo ADMIN)
│   ├── services/
│   │   └── api.js                 # Cliente fetch con x-api-token y Bearer JWT
│   ├── App.jsx                    # Rutas públicas, privadas, UserOnlyRoute y AdminRoute
│   ├── index.css                  # Estilos globales y de vistas
│   └── main.jsx                   # Punto de entrada React
├── .env.example                   # Plantilla de variables de entorno
├── vercel.json                    # Rewrites SPA para Vercel
└── package.json
```

---

## Metodología GitFlow

- `main`: versión estable de entrega y despliegue en producción.
- `develop`: rama principal de integración de hitos.
- `feature/*`: desarrollo de funcionalidades integradas mediante Pull Requests hacia `develop`.