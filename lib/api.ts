export type ApiErrorPayload = {
  error?: { code?: string; message?: string; details?: unknown };
};

export type ApiResult<T> = {
  data: T;
  meta?: { page: number; pageSize: number; total: number };
};

export class ApiError extends Error {
  code?: string;
  details?: unknown;
  status: number;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const { body, token, headers, ...init } = options;
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);

  if (
    process.env.NEXT_PUBLIC_SEND_BRAND_DOMAIN === "true" &&
    typeof window !== "undefined"
  ) {
    requestHeaders.set("X-Brand-Domain", window.location.hostname);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.",
      0,
      "NETWORK_ERROR",
    );
  }

  let payload: ApiResult<T> | ApiErrorPayload;
  try {
    payload = (await response.json()) as ApiResult<T> | ApiErrorPayload;
  } catch {
    throw new ApiError(
      "Le serveur a renvoyé une réponse illisible.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  if (!response.ok) {
    const error = (payload as ApiErrorPayload).error;
    throw new ApiError(
      error?.message ?? `La requête a échoué (${response.status}).`,
      response.status,
      error?.code,
      error?.details,
    );
  }

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new ApiError(
      "La réponse du serveur ne contient pas les données attendues.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  return payload as ApiResult<T>;
}

export type PageRecord = {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED";
  seoTitle?: string;
  seoDescription?: string;
};

export type CourseRecord = {
  id: string;
  title: string;
  name?: string;
  description?: string;
  level?: string;
  audience?: string;
  status?: string;
};

export type LeadRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "NEW" | "IN_PROGRESS" | "WON" | "LOST";
  createdAt?: string;
};

export type CurrentUser = {
  id: string;
  name?: string;
  email: string;
  role: "SUPER_ADMIN" | "BRAND_MANAGER" | "EDITOR" | "STAFF" | "CUSTOMER";
  brandIds?: string[];
};

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Une erreur inattendue est survenue.";
}
