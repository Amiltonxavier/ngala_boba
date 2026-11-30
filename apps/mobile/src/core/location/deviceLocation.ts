import * as Location from "expo-location";

export type LocationPermission = "granted" | "denied" | "prompt" | "unavailable";
export type Coordinates = { latitude: number; longitude: number };

export type CoordinatesResult =
  | { status: "granted"; coordinates: Coordinates }
  | { status: "denied" | "unavailable"; message: string };

function permissionFromStatus(status: string): LocationPermission {
  if (status === "granted") return "granted";
  if (status === "denied") return "denied";
  if (status === "undetermined") return "prompt";
  return "unavailable";
}

/** Checks the current permission without triggering the system prompt. */
export async function getLocationPermission(): Promise<LocationPermission> {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    return permissionFromStatus(permission.status);
  } catch {
    return "unavailable";
  }
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("location-timeout")), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function getCurrentCoordinates(): Promise<CoordinatesResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status === "denied") {
      return {
        status: "denied",
        message: "A permissão de localização foi negada. Define a zona manualmente.",
      };
    }
    if (permission.status !== "granted") {
      return {
        status: "unavailable",
        message: "Não foi possível obter permissão de localização. Define a zona manualmente.",
      };
    }

    const position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      10_000,
    );
    return {
      status: "granted",
      coordinates: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
    };
  } catch (error) {
    const timedOut = error instanceof Error && error.message === "location-timeout";
    return {
      status: "unavailable",
      message: timedOut
        ? "A localização demorou demasiado tempo. Tenta novamente ou define a zona manualmente."
        : "Não foi possível obter a tua localização. Define a zona manualmente.",
    };
  }
}
