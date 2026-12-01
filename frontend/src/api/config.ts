export const API_ORIGIN: string =
  import.meta.env.VITE_API_ORIGIN ??
  (import.meta.env.PROD ? "" : "http://localhost:3000");
