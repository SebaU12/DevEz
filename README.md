# DevEz

### Del brief al contrato, sin vacíos

DevEz es una experiencia web para desarrolladores freelance y empresas que transforma una conversación inicial en un alcance técnico estructurado, una estimación por hitos y un borrador de contrato editable.

El producto reúne en un solo flujo la recopilación asistida de requisitos, generación contractual con IA, firma visual, revisión por ambas partes y seguimiento demostrativo de entregables.

> [!IMPORTANT]
> La interfaz implementa una experiencia demostrativa de autenticación y verificación de identidad. El repositorio también conserva el backend original con integración opcional a Arbitrum Sepolia. Usa los modos mock durante la demo y no emplees claves con fondos reales. Los documentos generados no reemplazan la revisión de un profesional legal.

## Experiencia del producto

```mermaid
flowchart LR
    A[Brief del proyecto] --> B[Asistente contractual]
    B --> C[Alcance y estimación]
    C --> D[Borrador editable]
    D --> E[Firma del freelancer]
    E --> F[Revisión de la empresa]
    F --> G[Contrato activo]
    G --> H[Entrega por hitos]
```

### Asistente contractual

El agente conversa en español y solicita una sola decisión relevante por turno. Distingue hechos confirmados, supuestos y recomendaciones, evita inventar datos y mantiene visibles los campos pendientes.

Mientras avanza la conversación:

- actualiza el expediente del proyecto;
- calcula el porcentaje de información completada;
- genera un contrato peruano con campos pendientes explícitos;
- permite editar el texto manualmente;
- prepara el documento para descarga en PDF.

### Estudio de contrato

La ruta `/crear` presenta un espacio de trabajo de tres paneles:

1. Chatbot contractual redimensionable.
2. Documento editable y descargable.
3. Expediente con los datos estructurados del acuerdo.

En escritorio, los paneles laterales inician con `490 px` para el chat y `360 px` para los datos. Los divisores aceptan arrastre, teclado y doble clic para restaurar sus medidas iniciales.

### Firma y revisión

La demostración incluye un flujo visual de tres pasos:

- firma manuscrita mediante `canvas`;
- captura o carga de imagen del rostro;
- captura o carga de imagen del DNI.

Las imágenes se mantienen en la sesión del navegador y no se incorporan al PDF, salvo la firma manuscrita aplicada por el usuario.

### Portales por rol

El portal de **Freelancer** permite crear contratos y consultar su estado. El portal de **Empresa** permite revisar el acuerdo, completar la firma demostrativa y acceder al seguimiento por hitos.

El tablero del proyecto simula:

- cuatro entregables consecutivos;
- aprobación y liberación por hito;
- montos expresados en ETH;
- trazabilidad y custodia blockchain visuales.

## Stack tecnológico

| Área | Tecnología |
|---|---|
| Framework | Next.js 15, App Router |
| Interfaz | React 19, TypeScript y CSS |
| IA | AI SDK, `@ai-sdk/openai` y OpenAI |
| Validación | Zod |
| PDF | jsPDF |
| Iconografía | Lucide React |
| Estado demo | `localStorage` |
| Backend | Node.js y Express |
| Blockchain | Solidity, Hardhat y Arbitrum Sepolia |
| Persistencia backend | JSON local |

## Arquitectura

```text
app/
├── api/
│   ├── chat/route.ts              # Streaming de la conversación con el agente
│   └── contract/route.ts          # Extracción estructurada y contrato actualizado
├── crear/page.tsx                 # Estudio contractual
├── empresa/
│   ├── page.tsx                   # Portal de empresa
│   └── proyectos/plataforma-web/  # Seguimiento de hitos
├── freelancer/page.tsx            # Portal del freelancer
├── login/page.tsx                 # Acceso demostrativo por rol
├── globals.css                    # Sistema visual y diseño responsive
├── layout.tsx                     # Metadatos y layout raíz
└── page.tsx                       # Página pública

components/
├── contract-chat.tsx              # Chat, expediente, editor y descarga
├── signature-flow.tsx             # Firma y verificación visual
├── company-dashboard.tsx          # Experiencia de empresa
├── freelancer-dashboard.tsx       # Experiencia del freelancer
├── milestone-dashboard.tsx        # Gestión demostrativa de entregables
└── ...                            # Cabecera, marca, navegación y tarjetas

lib/
├── contract-agent.ts              # Instrucciones del agente contractual
└── demo-state.ts                  # Estado persistente de la demostración

src/                               # Servicios del backend original
contracts/                         # Contrato Solidity
scripts/                           # Despliegue, seed y flujo demostrativo
server.js                          # API REST Express
```

### Flujo de IA

La aplicación separa la conversación de la generación estructurada:

| Endpoint | Responsabilidad |
|---|---|
| `POST /api/chat` | Ejecuta el agente y transmite su respuesta al chat. |
| `POST /api/contract` | Convierte la conversación en datos validados y actualiza el contrato. |

Ambos endpoints requieren `OPENAI_API_KEY`. El modelo configurado actualmente es `gpt-5.6-sol` y el tiempo máximo por solicitud es de 30 segundos.

El esquema contractual exige campos para partes, servicio, tecnología, alcance, entregables, plazo, hitos, revisiones, mantenimiento, precio y progreso. Los datos faltantes se conservan como `Por definir` en lugar de ser inferidos.

## Instalación local

### Requisitos

- Node.js 20 o superior recomendado.
- npm.
- Una clave de OpenAI con acceso al modelo configurado.

### Configuración

```bash
npm install
cp .env.example .env.local
```

Edita `.env.local`:

```dotenv
OPENAI_API_KEY=tu_clave_de_openai
```

Inicia el entorno de desarrollo:

```bash
npm run dev
```

En otra terminal, inicia el backend en el puerto `3001`:

```bash
npm run backend:dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia Next.js en modo desarrollo. |
| `npm run lint` | Ejecuta las reglas de ESLint. |
| `npm run build` | Valida tipos y genera una compilación optimizada. |
| `npm run start` | Sirve la compilación de producción. |
| `npm run backend:dev` | Inicia la API Express local en el puerto 3001. |
| `npm run backend:start` | Inicia la API Express usando `PORT`. |
| `npm run seed:demo` | Restablece los datos demostrativos del backend. |
| `npm run demo:flow` | Ejecuta el flujo integral del backend. |
| `npm run contract:compile` | Compila el contrato Solidity con Hardhat. |

Las compilaciones utilizan `.next-build` para no invalidar los manifiestos de un servidor de desarrollo activo.

## Backend y blockchain

El backend original permanece integrado en el mismo repositorio. Expone una API REST para usuarios, proyectos, acuerdos, contratos y entregables:

| Método y ruta | Función |
|---|---|
| `GET /api/health` | Estado de la API y sus integraciones. |
| `POST /api/users` | Registra un cliente o freelancer. |
| `POST /api/projects` | Crea un proyecto. |
| `POST /api/projects/:id/structure` | Estructura el acuerdo mediante IA. |
| `GET /api/agreements/:id` | Devuelve la vista agregada del acuerdo. |
| `POST /api/agreements/:id/generate-contract` | Genera el contrato. |
| `POST /api/agreements/:id/accept` | Registra la aceptación de una parte. |
| `POST /api/milestones/:id/submit` | Registra un entregable. |
| `POST /api/milestones/:id/review` | Ejecuta la revisión asistida. |
| `POST /api/milestones/:id/approve` | Aprueba un hito. |

Para una demo completamente local configura:

```dotenv
USE_AI_MOCK=true
USE_BLOCKCHAIN_MOCK=true
```

Next.js utiliza el puerto `3000` y Express el `3001`, evitando conflictos entre ambos procesos.

## Rutas

| Ruta | Acceso | Descripción |
|---|---|---|
| `/` | Público | Presentación del producto. |
| `/crear` | Público en la demo | Asistente y estudio contractual. |
| `/login` | Público | Selección de perfil y acceso demostrativo. |
| `/freelancer` | Demo | Panel de contratos del freelancer. |
| `/empresa` | Demo | Revisión y firma por parte de la empresa. |
| `/empresa/proyectos/plataforma-web` | Demo | Aprobación secuencial de hitos. |

## Credenciales de demostración

Las credenciales aparecen precargadas en `/login`:

| Perfil | Correo | Contraseña |
|---|---|---|
| Freelancer | `freelancer@izicontract.pe` | `IziFreelancer2026!` |
| Empresa | `empresa@izicontract.pe` | `IziEmpresa2026!` |

> [!CAUTION]
> Estas credenciales están escritas en el cliente y solo sirven para la demostración. No deben reutilizarse como mecanismo de autenticación real.

## Estado y persistencia

El avance del flujo se guarda en `localStorage` bajo la clave `izicontract-demo-state`. El estado contempla:

- borrador, pendiente de empresa o contrato activo;
- firma del freelancer y de la empresa;
- hito actual del proyecto.

Para reiniciar manualmente la demostración desde la consola del navegador:

```js
localStorage.removeItem("izicontract-demo-state");
localStorage.removeItem("izicontract-role");
localStorage.removeItem("izicontract-session");
location.reload();
```

## Diseño y accesibilidad

La interfaz es mobile-first y se adapta progresivamente a tablet y escritorio. Incluye:

- navegación semántica y enlace para saltar al contenido;
- etiquetas accesibles en formularios y botones con iconos;
- estados de foco visibles;
- objetivos táctiles amplios;
- soporte para `prefers-reduced-motion`;
- contenido largo con ajuste y scroll controlado;
- divisores operables mediante puntero y teclado;
- regiones `aria-live` para respuestas y estados asíncronos.

## Consideraciones para producción

Antes de publicar una versión real se debe implementar:

1. Autenticación y autorización en servidor.
2. Base de datos y aislamiento de información por organización.
3. Cifrado, políticas de retención y consentimiento para datos personales.
4. Verificación de identidad con un proveedor autorizado.
5. Firma electrónica conforme al marco legal aplicable.
6. Almacenamiento seguro y versionado de contratos.
7. Integración blockchain o de pagos real, con auditoría independiente.
8. Protección de APIs mediante validación, límites de uso y observabilidad.
9. Revisión legal de las plantillas contractuales.
10. Pruebas automatizadas de los flujos críticos.

## Principios del agente

El asistente está diseñado para:

- preguntar primero por aquello que más afecta alcance, tiempo, precio o riesgo;
- no volver a solicitar información ya confirmada;
- expresar estimaciones como rangos sujetos a dependencias;
- solicitar confirmación antes de convertir supuestos en obligaciones;
- mantener pendientes visibles mientras falten datos críticos;
- proteger de manera equilibrada al freelancer y al cliente.

---

**DevEz** · Contratos claros para proyectos de software mejor definidos.
