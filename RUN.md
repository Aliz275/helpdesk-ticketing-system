
# Running the Helpdesk locally

## Prerequisites

- Node.js 20 or later
- .NET 8 SDK
- Three terminal windows

## 1. The AI service

Open Terminal 1 and run:

```bash
cd ai
npm install
npm start
```

The AI service should start on port **5179**.

Check the terminal for:

```text
ai service on 5179
```

## 2. The API

Open Terminal 2 from the main helpdesk project folder and run:

```bash
cd api
dotnet run --urls http://localhost:5080
```

The API should start on port **5080**.

Check the terminal for a message showing:

```text
Now listening on: http://localhost:5080
```

## 3. The interface

Open Terminal 3 from the main helpdesk project folder and run:

```bash
cd ui
npm install
npm run dev
```

The React interface should start on port **5173**.

Open this address in your browser:

http://localhost:5173

Check that the Helpdesk interface loads.
