import { API_ORIGIN } from "./config";

interface RegisterRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  username: string;
  password: string;
}

export async function register(data: RegisterRequest) {
  const res = await fetch(`${API_ORIGIN}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include", // safe to include
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error ?? "Registration failed");
  }

  return res.json();
}
