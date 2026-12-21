# Sistemobile Blue

Plataforma web y navegador inteligente desarrollado con React, Vite, Tailwind CSS y Express. Combina búsqueda web directa (URLs y DuckDuckGo/Google sin depender de IA), **Modo IA** opcional, **Google Lens**, traductor, **Studio Apps** y separación clara entre navegación **Privada** y sincronización de cuenta.

## Puertas principales y etiquetas

Cada función tiene una sola puerta canónica y muestra su tipo:

- **Interno**: herramientas integradas (*Buscar*, *Traductor*, *Seguridad*, *Hub IA y PDF*, *AIStudio Móvil*).
- **Externo**: enlaces verificados que abren en pestaña nueva (motores de búsqueda, código, nube de datos, Google Password Manager, Google Wallet y Google Pay).
- **Privado**: visor interno *WELFT* y sesión sin historial local ni sincronización.
- **IA**: *Modo IA* y *Agente AI OS* (siempre opcionales; la búsqueda web normal funciona aunque haya límite `429`).
- **Suscripción**: *Studio Minomus ★* (abre solo su ficha informativa, nunca redirige automáticamente a pagos).

El buscador interno de puertas acepta sinónimos como `Blue`, `estudio`, `privado` e `IA`.

## Modo Privado vs. Nube privada

- **Modo Privado (local)**: no guarda historial, memoria, caché de búsqueda ni sincronización dentro de Sistemobile Blue. **Aviso honesto**: el visor interno y el proxy **no garantizan anonimato total** ni sustituyen una VPN frente a sitios externos o tu proveedor de internet.
- **Nube privada y memoria (opcional)**: en modo normal se guardan datos localmente en tu navegador (*pestañas*, *memorias de IA* e *historial* si lo activas). Solo si inicias sesión con Google se sincronizan tus apps y preferencias en tu cuenta. Desde **Seguridad → Borrar historial y memoria** puedes limpiar esos datos locales cuando quieras.
- Sistemobile Blue **no** almacena ni muestra contraseñas, domicilios ni datos de tarjetas dentro de la app.

## Permisos solo al usar

- La cámara, el micrófono y la ubicación están **apagados por defecto** y **nunca** se solicitan al cargar la aplicación.
- `metadata.json` declara únicamente `["camera", "microphone"]` (sin ubicación) como permiso mínimo de marco requerido por AI Studio para que *Lens* y la *búsqueda por voz* puedan solicitar acceso únicamente cuando la persona los activa.
- Al tocar **Lens → Usar cámara** o el botón de **voz (micrófono)**, se muestra un aviso explicando para qué se necesita el permiso con opción de **Permitir** o **Cancelar**.

## Cómo ejecutar en local

```bash
npm install
npm run dev
```

Compilación de producción y verificación de tipos:

```bash
npm run lint
npm run build
```

El servidor Express sirve la aplicación y las rutas `/api/*` en el puerto `3000`.

## Variables de entorno necesarias

Copia `.env.example` a `.env` y define los valores localmente (nunca subas `.env` ni claves reales a GitHub):

- `GEMINI_API_KEY`: clave del servidor para las funciones opcionales de IA.
- `APP_URL`: URL base donde corre la aplicación.
- `GITHUB_TOKEN`: *(opcional)* token del servidor para sincronización de repositorio. Nunca pegues tokens PAT dentro de la interfaz de la app.

> **Nota sobre Firebase**: `firebase-applet-config.json` contiene únicamente configuración pública de cliente (no llaves privadas ni cuentas de servicio). El acceso a los datos se protege mediante `firestore.rules`; revisa y endurece dichas reglas antes de compartir la app ampliamente.

## Pendientes

- **ChaTLD SAI**: pendiente (sin enlace por el momento).
- **Mobile Store**: pendiente (sin enlace por el momento).
- Revalidar reglas de Firestore en producción antes de abrir acceso amplio a nuevos usuarios.
