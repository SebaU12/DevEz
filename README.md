# DevEz Backend MVP

Backend MVP para hackathon que transforma acuerdos informales entre cliente y freelancer en acuerdos estructurados, genera contratos demo con IA y registra hitos verificables en `Arbitrum Sepolia`.

## Stack

- `Node.js` + `Express`
- `Solidity` + `Hardhat`
- `Arbitrum Sepolia`
- `OpenAI API` o fixtures mock
- Persistencia local en JSON para velocidad de iteracion

## Flujo principal

```text
Create users
  -> Create project
  -> Structure agreement with AI
  -> Generate markdown contract
  -> Client accepts
  -> Freelancer accepts
  -> Register contract hash on Arbitrum Sepolia
  -> Submit deliverable
  -> AI review
  -> Client approves milestone
```

## Endpoints principales

- `GET /api/health`
- `POST /api/users`
- `GET /api/users/:id`
- `POST /api/projects`
- `GET /api/projects/:id`
- `POST /api/projects/:id/structure`
- `GET /api/agreements/:id`
- `GET /api/agreements/:id/blockchain`
- `GET /api/agreements/:id/contracts`
- `GET /api/agreements/:id/milestones`
- `POST /api/agreements/:id/generate-contract`
- `POST /api/agreements/:id/accept`
- `POST /api/milestones/:id/submit`
- `POST /api/milestones/:id/review`
- `POST /api/milestones/:id/approve`

## Integracion con frontend

El backend esta pensado para que el frontend trate a `GET /api/agreements/:id` como la vista principal del producto.

### Base URL

En local:

```text
http://localhost:3000/api
```

### Flujo recomendado desde frontend

```text
1. Crear client user
2. Crear freelancer user
3. Crear project
4. Estructurar project con IA
5. Generar contrato
6. Aceptar contrato por ambas partes
7. Leer agreement agregado
8. Subir deliverable
9. Ejecutar review
10. Aprobar milestone
11. Refrescar agreement agregado
```

### Mapa de pantallas -> endpoints

- Pantalla de alta de usuarios
  - `POST /api/users`
  - `GET /api/users/:id`
- Pantalla de creacion de proyecto
  - `POST /api/projects`
  - `GET /api/projects/:id`
- Pantalla de estructuracion del acuerdo
  - `POST /api/projects/:id/structure`
- Pantalla de contrato
  - `POST /api/agreements/:id/generate-contract`
  - `POST /api/agreements/:id/accept`
  - `GET /api/agreements/:id/contracts`
- Pantalla principal del proyecto/acuerdo
  - `GET /api/agreements/:id`
  - `GET /api/agreements/:id/blockchain`
  - `GET /api/agreements/:id/milestones`
- Pantalla de entregables
  - `POST /api/milestones/:id/submit`
  - `POST /api/milestones/:id/review`
  - `POST /api/milestones/:id/approve`

### Endpoints clave con payloads

Crear usuario:

```http
POST /api/users
Content-Type: application/json
```

```json
{
  "name": "Demo Client",
  "email": "client@example.com",
  "role": "CLIENT",
  "walletAddress": "0x1111111111111111111111111111111111111111"
}
```

Crear proyecto:

```http
POST /api/projects
Content-Type: application/json
```

```json
{
  "title": "Ecommerce MVP",
  "description": "Need an ecommerce app with login, catalog, cart, and checkout.",
  "clientId": "client-uuid",
  "freelancerId": "freelancer-uuid"
}
```

Estructurar proyecto con IA:

```http
POST /api/projects/:id/structure
```

Generar contrato:

```http
POST /api/agreements/:id/generate-contract
```

Aceptar contrato:

```http
POST /api/agreements/:id/accept
Content-Type: application/json
```

```json
{
  "userId": "client-or-freelancer-uuid"
}
```

Subir deliverable:

```http
POST /api/milestones/:id/submit
Content-Type: application/json
```

```json
{
  "description": "Frontend completed and deployed.",
  "repositoryUrl": "https://github.com/example/project",
  "deploymentUrl": "https://demo.example.com"
}
```

Ejecutar review:

```http
POST /api/milestones/:id/review
```

Aprobar milestone:

```http
POST /api/milestones/:id/approve
Content-Type: application/json
```

```json
{
  "userId": "client-uuid"
}
```

### Respuesta mas importante para UI

Usa `GET /api/agreements/:id` para poblar la mayor parte del frontend.

Ese endpoint devuelve:

- `project`
- `client`
- `freelancer`
- `specification`
- `contract`
- `contracts`
- `acceptances`
- `blockchain`
- `milestones`

Con eso puedes construir una vista tipo timeline o dashboard sin hacer demasiadas llamadas separadas.

### Ejemplo simple con fetch

```js
const API_BASE_URL = 'http://localhost:3000/api';

async function createUser(payload) {
  const response = await fetch(`${API_BASE_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw await response.json();
  }

  return response.json();
}

async function getAgreement(agreementId) {
  const response = await fetch(`${API_BASE_URL}/agreements/${agreementId}`);

  if (!response.ok) {
    throw await response.json();
  }

  return response.json();
}
```

### Recomendaciones de frontend

- Refresca `GET /api/agreements/:id` despues de cada accion importante.
- Trata `AI review` como recomendacion, no como aprobacion automatica.
- Muestra `blockchainStatus` y `transactionHash` para dar trazabilidad.
- Si usas React o Next.js, guarda `agreementId` como la llave principal de navegacion.
- Para demo, es suficiente un polling simple despues de `accept` y `approve`.

### Errores comunes esperables

- `400`: faltan campos requeridos o el estado del acuerdo no permite la accion
- `403`: el usuario no puede aprobar o aceptar ese recurso
- `404`: no existe el recurso
- `503`: fallo temporal de OpenAI o blockchain

## Setup

1. Instala dependencias:

```bash
npm install
```

2. Crea `.env` desde `.env.example`

3. Compila el contrato:

```bash
npx hardhat compile
```

4. Inicia el backend:

```bash
npm start
```

## Demo local rapida

Con `USE_AI_MOCK=true` puedes correr:

```bash
npm run demo:flow
```

## Deploy a Arbitrum Sepolia

```bash
npx hardhat run scripts/deploy-dev-ez.js --network arbitrumSepolia
```

Guarda luego `DEV_EZ_CONTRACT_ADDRESS` en `.env`.

## Documentacion relacionada

- `docs/demo-commands.md`
- `openspec/specs/`
