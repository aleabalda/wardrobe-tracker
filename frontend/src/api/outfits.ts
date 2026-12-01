import type { Outfit, OutfitSeason } from "../types/Outfit";
import { API_ORIGIN } from "./config";

const API_BASE_URL = `${API_ORIGIN}/api/outfit`;

export const createOutfit = async (
  clothingItemIds: number[],
  name?: string,
  description?: string,
  season?: OutfitSeason[],
): Promise<{ id: number; message: string }> => {
  const res = await fetch(`${API_BASE_URL}/create`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      clothingItemIds,
      name,
      description,
      season,
    }),
  });

  if (!res.ok) {
    throw new Error("Failed to create outfit");
  }

  return res.json();
};

export const fetchOutfits = async (
  favouritesOnly = false,
): Promise<Outfit[]> => {
  const query = favouritesOnly ? "?favourite=true" : "";
  const res = await fetch(`${API_BASE_URL}/get${query}`, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch outfits");
  }

  return res.json();
};

export const fetchOutfitById = async (id: string): Promise<Outfit> => {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch outfit");
  }

  return res.json();
};

export const deleteOutfit = async (id: number): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to delete outfit");
  }
};

export const updateOutfitFavourite = async (
  id: number,
  isFavourite: boolean,
): Promise<boolean> => {
  const res = await fetch(`${API_BASE_URL}/favourite/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      is_favourite: isFavourite,
    }),
  });

  if (!res.ok) {
    throw new Error("Failed to update outfit favourite");
  }

  const data = await res.json();

  return data.is_favourite;
};
