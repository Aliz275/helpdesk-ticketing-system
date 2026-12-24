# Helpdesk, all three parts

What is in this tree:

- `ai/`   the TypeScript AI service from weeks 4 to 6, finished. `server.ts` is yours to write.
- `api/`  the C# API from weeks 1 to 3, finished. `Services/TriageClient.cs` is yours to write.
- `ui/`   the ticket list screen from lesson 3.3, ready to run. `src/config.ts` is yours to write.

Ports: AI service 5179, API 5080, interface 5173.

The API is started on 5080 rather than the .NET default of 5000 on purpose. On macOS
the AirPlay Receiver in Control Center listens on port 5000, so `dotnet run` cannot
bind to it and a curl to 5000 gets a 403 from AirPlay instead of your API.

Prerequisites on a clean machine: Node.js 20 or newer and the .NET 8 SDK.

## Run it outside the platform

Copy the tree to your machine, then one terminal per part:

```bash
cd ai && npm install && npm start
cd api && dotnet run --urls http://localhost:5080
cd ui && npm install && npm run dev
```

The interface is the ticket list from lesson 3.3 in a small Vite project. Every request
it makes starts from `API_BASE_URL` in `src/config.ts`, so write that file first.
Vite serves the page on 5173. Open http://localhost:5173 and you should see the tickets.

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

The page comes from port 5173 and the API listens on 5080. To a browser those are two
different sites, and by default it will not let a page read answers from another site.
CORS (cross-origin resource sharing) is how the API says which sites may call it.

`api/Program.cs` already allows http://localhost:5173. If you serve the interface from
anywhere else, start the API with `UI_ORIGIN` set to that address, for example
`UI_ORIGIN=https://helpdesk.example.com dotnet run --urls http://localhost:5080`.
Without it, the browser console shows a CORS error and the list never loads.

## Check the seam

```bash
curl -X POST http://localhost:5179/triage \
  -H "Content-Type: application/json" \
  -d '{"subject":"Cannot log in","body":"Reset email never arrives"}'

curl -X POST http://localhost:5080/api/tickets \
  -H "Content-Type: application/json" \
  -d '{"customerId":1,"subject":"Cannot log in","body":"Reset email never arrives"}'
```

The first returns `{ "urgency": ..., "topic": ..., "needsHuman": ... }`. The second
returns the created ticket with `suggestedUrgency` filled in.

To check that the API lets the page in, ask it the question the browser asks first:

```bash
curl -i -X OPTIONS http://localhost:5080/api/tickets \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

The reply should include `Access-Control-Allow-Origin: http://localhost:5173`.

Now stop the AI service and create a ticket again. It must still be created, with
`suggestedUrgency` null. That is the fallback from week 4 doing its job.

## RUN.md

`RUN.md` is the handover. Write the same steps there in order, with the port each
part uses and what you expect to see after each step. That file is what you give
the next person.
