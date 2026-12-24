# Helpdesk Ticketing System

A full-stack helpdesk ticketing application built with React, TypeScript, C# and ASP.NET Core. The application provides ticket management, status filtering, ticket creation and AI-assisted ticket triage.

The project consists of three independently running services that communicate through REST APIs.

## Live Demo

The application is deployed on Render.

| Component | URL |
|---|---|
| Frontend | https://helpdesk-ui-aca7.onrender.com |
| Backend API | https://helpdesk-api-cm0h.onrender.com |
| AI Service | https://helpdesk-ai-whuw.onrender.com |

The frontend provides an interface for viewing tickets, filtering by status and closing open tickets.

The backend manages ticket operations and communicates with the AI service to obtain suggested urgency levels.

## Features

- View all support tickets.
- Filter tickets by All, Open and Closed status.
- Close open tickets.
- Create tickets through the API.
- AI-assisted ticket urgency classification.
- Automatic fallback when the AI service is unavailable.
- REST API communication between services.
- Environment-based configuration.
- CORS configuration for frontend and backend communication.

## Technologies Used

**Frontend**
- React
- TypeScript
- Vite
- JavaScript
- HTML and CSS

**Backend**
- C#
- ASP.NET Core Web API
- REST APIs

**AI Service**
- TypeScript
- Node.js
- HTTP endpoints
- Simulated AI triage logic

**Deployment and Tools**
- Docker
- Render
- Git
- GitHub
- npm

## Project Structure

```text
helpdesk-ticketing-system/
│
├── ai/
│   ├── server.ts
│   ├── package.json
│   └── ...
│
├── api/
│   ├── Controllers/
│   ├── Models/
│   ├── Services/
│   ├── Program.cs
│   ├── Dockerfile
│   └── ...
│
├── ui/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── render.yaml
├── RUN.md
└── README.md
```

## Running the Project Locally

### Prerequisites

Install the following before running the application:

- Node.js 20 or newer
- .NET 8 SDK
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Aliz275/helpdesk-ticketing-system.git
cd helpdesk-ticketing-system
```

### 2. Start the AI service

Open a terminal:

```bash
cd ai
npm install
npm start
```

The AI service runs on:

```text
http://localhost:5179
```

### 3. Start the backend API

Open a second terminal from the project root:

```bash
cd api
dotnet run --urls http://localhost:5080
```

The ASP.NET Core API runs on:

## Deploy to Render

The root `render.yaml` defines the free Static Site UI and free Web Services for
the API and AI as one Render Blueprint. Push this repository to GitHub, then in Render choose **New**
> **Blueprint**, connect the repository, and apply the Blueprint. Render builds
and deploys all three services; the UI is the public entry point, and the API
calls the AI service through its public HTTPS URL. The AI `/triage` endpoint is
public and does not have authentication.

The Blueprint uses the service names `helpdesk-ui`, `helpdesk-api`, and
`helpdesk-ai`. If you change a name, update the matching service references in
`render.yaml`. The API's Dockerfile listens on port 10000; the AI service uses
Render's assigned `PORT`.

This is a demo deployment, not persistent ticket storage: the API keeps tickets
in memory, so changes disappear when the API restarts or redeploys. The AI
service also uses the repository's fake LLM client rather than a hosted model.

## Why the API lets the page in (CORS)
```text
http://localhost:5080
```

The API uses port 5080 instead of the default port 5000 because macOS AirPlay Receiver can use port 5000, potentially preventing the API from binding to that port.

### 4. Start the frontend

Open a third terminal from the project root:

```bash
cd ui
npm install
npm run dev
```

The React frontend runs on:

```text
http://localhost:5173
```

Open the following address in your browser:

http://localhost:5173

You should see the Helpdesk ticket list.

## API Endpoints

The backend exposes endpoints for ticket management.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tickets` | Retrieve all tickets |
| POST | `/api/tickets` | Create a new ticket |
| Other ticket actions | See API controllers | Additional ticket operations |

The API returns ticket information in JSON format.

### Example: Retrieve all tickets

```http
GET /api/tickets
```

### Example: Create a ticket

```http
POST /api/tickets
Content-Type: application/json
```

Request body:

```json
{
  "customerId": 1,
  "subject": "Cannot log in",
  "body": "Password reset email never arrives."
}
```

The API creates the ticket and attempts to obtain an AI-generated urgency suggestion.

## AI Triage Integration

The AI service provides a `/triage` endpoint.

It accepts a POST request containing a ticket subject and description.

Example request:

```http
POST /triage
Content-Type: application/json
```

Request body:

```json
{
  "subject": "Cannot log in",
  "body": "Password reset email never arrives."
}
```

Example response:

```json
{
  "urgency": "high",
  "topic": "account_access",
  "needsHuman": true
}
```

The API communicates with the AI service through the `TRIAGE_URL` environment variable.

When a ticket is created, the API requests an urgency suggestion and returns it as part of the ticket response through `suggestedUrgency`.

**Note:** The current implementation uses simulated AI triage logic rather than a real external LLM.

### Fallback handling

The application includes fallback handling when the AI service is unavailable.

If the AI service fails or does not respond, the API can still create the ticket without an AI suggestion.

In this situation, `suggestedUrgency` can be `null`.

## CORS Configuration

The frontend and backend run on different origins, so Cross-Origin Resource Sharing (CORS) is required.

For local development, the API allows:

```text
http://localhost:5173
```

For deployment, the API uses the `UI_ORIGIN` environment variable to allow requests from the deployed frontend.

This allows the browser-based frontend to communicate with the backend API.

## Testing

### Test the AI service locally

```bash
curl -X POST http://localhost:5179/triage \
  -H "Content-Type: application/json" \
  -d '{"subject":"Cannot log in","body":"Reset email never arrives"}'
```

### Test the backend API locally

```bash
curl http://localhost:5080/api/tickets
```

### Create a ticket locally

```bash
curl -X POST http://localhost:5080/api/tickets \
  -H "Content-Type: application/json" \
  -d '{"customerId":1,"subject":"Cannot log in","body":"Reset email never arrives"}'
```

### Test CORS locally

```bash
curl -i -X OPTIONS http://localhost:5080/api/tickets \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

The response should include:

```text
Access-Control-Allow-Origin: http://localhost:5173
```

### Test AI fallback

Stop the AI service and create another ticket through the API.

The ticket should still be created successfully, with `suggestedUrgency` set to `null` if AI triage is unavailable.

## Deployment

The application is deployed using [Render](https://render.com/) and configured through a Render Blueprint.

The deployment configuration is defined in:

```text
render.yaml
```

The Blueprint creates three services:

| Service | Render Type | Purpose |
|---|---|---|
| `helpdesk-ui` | Static Site | React frontend |
| `helpdesk-api` | Docker Web Service | ASP.NET Core API |
| `helpdesk-ai` | Node Web Service | AI triage service |

### Deployment branch

```text
aliz275-online-deployment
```

The deployment configuration uses environment variables to connect the services:

- `VITE_API_BASE_URL` – Backend API URL used by the frontend.
- `UI_ORIGIN` – Frontend origin allowed by the API.
- `TRIAGE_URL` – AI service URL used by the API.

### Deployment limitations

The application currently uses Render's free services.

Some limitations include:

- Free web services can sleep after periods of inactivity.
- The first request after inactivity may take longer while a service starts.
- Tickets are stored in memory and may be lost when the API restarts or spins down.
- The AI service uses simulated triage logic rather than an external AI model.
- Authentication, persistent database storage and production-level security features are not currently implemented.

This deployment is intended as a portfolio demonstration and learning project, rather than a production-ready ticketing platform.

## Additional Documentation

See [`RUN.md`](RUN.md) for the local setup and handover instructions, including the commands needed to start all three services.

## Author

Developed as a full-stack software development project using React, TypeScript, C#, ASP.NET Core and Node.js.
