import { API_ORIGIN } from "./config";

export async function logout() {
  const response = await fetch(`${API_ORIGIN}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error ?? "Logout failed");
  }

  return response.json();
}
