import { loadEnv } from "../../lib/env";
import { prisma } from "../../lib/prisma";

export interface LorrigoApiResponse<T = Record<string, unknown>> {
  success: boolean;
  data: T | null;
  error: string | null;
  httpCode: number;
}

let cachedAuthToken: string | null = null;

export function isLorrigoConfigured(): boolean {
  const env = loadEnv();
  if (!env.LORRIGO_BASE_URL) {
    return false;
  }
  if (env.LORRIGO_API_TOKEN) {
    return true;
  }
  return Boolean(env.LORRIGO_API_EMAIL && env.LORRIGO_API_PASSWORD);
}

export async function logLorrigoApiCall(params: {
  orderId?: number | null;
  endpoint: string;
  method: string;
  httpStatus?: number | null;
  success: boolean;
  responseStatus?: string | null;
  errorMessage?: string | null;
  shipmentId?: string | null;
  awbNumber?: string | null;
}): Promise<void> {
  try {
    await prisma.lorrigo_api_logs.create({
      data: {
        order_id: params.orderId ?? null,
        endpoint: params.endpoint.slice(0, 255),
        method: params.method.toUpperCase().slice(0, 10),
        http_status: params.httpStatus ?? null,
        success: params.success,
        response_status: params.responseStatus ? params.responseStatus.slice(0, 50) : null,
        error_message: params.errorMessage ?? null,
        shipment_id: params.shipmentId ? params.shipmentId.slice(0, 100) : null,
        awb_number: params.awbNumber ? params.awbNumber.slice(0, 100) : null,
      },
    });
  } catch (err) {
    console.error("Failed to write lorrigo_api_logs:", err);
  }
}

async function rawRequest<T = Record<string, unknown>>(
  method: string,
  endpoint: string,
  data: Record<string, unknown> | null,
  token: string | null,
): Promise<LorrigoApiResponse<T>> {
  const env = loadEnv();
  const baseUrl = (env.LORRIGO_BASE_URL ?? "").replace(/\/+$/, "");
  if (!baseUrl) {
    return {
      success: false,
      data: null,
      error: "Lorrigo base URL is not configured.",
      httpCode: 0,
    };
  }

  let url = `${baseUrl}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const upperMethod = method.toUpperCase();
  const timeoutMs = (env.LORRIGO_REQUEST_TIMEOUT ?? 30) * 1000;
  let body: string | undefined;

  if (upperMethod === "GET" && data) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined && v !== null) {
        qs.set(k, String(v));
      }
    }
    const qsStr = qs.toString();
    if (qsStr) {
      url += `?${qsStr}`;
    }
  } else if (data !== null) {
    body = JSON.stringify(data);
  }

  try {
    const response = await fetch(url, {
      method: upperMethod,
      headers,
      body: body ?? null,
      signal: AbortSignal.timeout(timeoutMs),
    });

    const rawText = await response.text();
    let decoded: Record<string, unknown> | null = null;
    try {
      decoded = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        success: false,
        data: null,
        error: "Invalid JSON response from Lorrigo API",
        httpCode: response.status,
      };
    }

    const isSuccess = response.status >= 200 && response.status < 300;
    let errorMsg: string | null = null;
    if (!isSuccess) {
      errorMsg =
        (typeof decoded.message === "string" && decoded.message) ||
        (typeof decoded.error === "string" && decoded.error) ||
        (typeof decoded.msg === "string" && decoded.msg) ||
        (typeof decoded.error_description === "string" && decoded.error_description) ||
        `API request failed with HTTP ${response.status}`;
    }

    return {
      success: isSuccess,
      data: decoded as T,
      error: errorMsg,
      httpCode: response.status,
    };
  } catch (err) {
    const message =
      err instanceof Error && err.name === "TimeoutError"
        ? "Lorrigo API request timed out. Please try again."
        : "Network error communicating with Lorrigo API. Please try again.";
    return {
      success: false,
      data: null,
      error: message,
      httpCode: 0,
    };
  }
}

export async function authenticateLorrigo(): Promise<string> {
  const env = loadEnv();
  if (env.LORRIGO_API_TOKEN) {
    return env.LORRIGO_API_TOKEN;
  }
  if (cachedAuthToken) {
    return cachedAuthToken;
  }

  const email = env.LORRIGO_API_EMAIL;
  const password = env.LORRIGO_API_PASSWORD;
  if (!email || !password) {
    throw new Error("Lorrigo API credentials are not configured.");
  }

  const response = await rawRequest<Record<string, unknown>>(
    "POST",
    "/auth/login",
    { email, password },
    null,
  );

  const nestedData = response.data?.data as Record<string, unknown> | undefined;
  const token =
    (typeof response.data?.token === "string" && response.data.token) ||
    (typeof response.data?.access_token === "string" && response.data.access_token) ||
    (typeof nestedData?.token === "string" && nestedData.token) ||
    null;

  if (response.success && token) {
    cachedAuthToken = token;
    await logLorrigoApiCall({
      endpoint: "/auth/login",
      method: "POST",
      httpStatus: response.httpCode,
      success: true,
      responseStatus: "authenticated",
    });
    return token;
  }

  const errMsg = response.error ?? "Authentication failed - invalid response";
  await logLorrigoApiCall({
    endpoint: "/auth/login",
    method: "POST",
    httpStatus: response.httpCode,
    success: false,
    responseStatus: "auth_failed",
    errorMessage: errMsg,
  });
  throw new Error(`Lorrigo authentication failed: ${errMsg}`);
}

export async function lorrigoRequest<T = Record<string, unknown>>(
  method: string,
  endpoint: string,
  data: Record<string, unknown> | null = null,
  orderId: number | null = null,
): Promise<LorrigoApiResponse<T>> {
  let token: string;
  try {
    token = await authenticateLorrigo();
  } catch (err) {
    return {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Lorrigo authentication error",
      httpCode: 0,
    };
  }

  let response = await rawRequest<T>(method, endpoint, data, token);

  if (response.httpCode === 401 && !loadEnv().LORRIGO_API_TOKEN) {
    cachedAuthToken = null;
    try {
      token = await authenticateLorrigo();
      response = await rawRequest<T>(method, endpoint, data, token);
    } catch (err) {
      response.error = `Re-authentication failed: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  const resObj = (response.data ?? {}) as Record<string, unknown>;
  await logLorrigoApiCall({
    orderId,
    endpoint,
    method,
    httpStatus: response.httpCode,
    success: response.success,
    responseStatus: typeof resObj.status === "string" ? resObj.status : null,
    errorMessage: response.error,
    shipmentId:
      (typeof resObj.shipment_id === "string" && resObj.shipment_id) ||
      (typeof resObj.id === "string" && resObj.id) ||
      null,
    awbNumber:
      (typeof resObj.awb === "string" && resObj.awb) ||
      (typeof resObj.awb_number === "string" && resObj.awb_number) ||
      null,
  });

  return response;
}
