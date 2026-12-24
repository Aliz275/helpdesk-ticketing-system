// 3. Read the API base URL from the environment.
//    Default to the local API so a fresh clone runs with no setup.
//    TicketList.tsx from lesson 3.3 imports this and fetches from it.

// If no environment variable is provided, use the local API.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5080";

