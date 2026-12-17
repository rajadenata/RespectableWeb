export type ApiErrorCode =
  | "VALIDASI_GAGAL"
  | "TIDAK_TERAUTENTIKASI"
  | "KREDENSIAL_TIDAK_VALID"
  | "AKUN_NONAKTIF"
  | "TOKEN_KEDALUWARSA"
  | "REFRESH_DIGUNAKAN_ULANG"
  | "TIDAK_DIIZINKAN"
  | "TIDAK_DITEMUKAN"
  | "ERROR_INTERNAL"
  | "SLUG_SUDAH_DIGUNAKAN"
  | "PENUGASAN_SUDAH_ADA"
  | "KONFLIK_STATUS"
  | "MEDIA_TIDAK_VALID"
  | "MEDIA_TERLALU_BESAR"
  | "MEDIA_MASIH_DIPAKAI"
  | "REDIRECT_LOOP";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const badRequest = (message = "Bad request", details?: unknown) => new ApiError(400, "VALIDASI_GAGAL", message, details);
export const unauthorized = (message = "Unauthorized", code: ApiErrorCode = "TIDAK_TERAUTENTIKASI") => new ApiError(401, code, message);
export const forbidden = (message = "Forbidden") => new ApiError(403, "TIDAK_DIIZINKAN", message);
export const notFound = (message = "Not found") => new ApiError(404, "TIDAK_DITEMUKAN", message);
export const conflict = (message = "Conflict", code: ApiErrorCode = "SLUG_SUDAH_DIGUNAKAN") => new ApiError(409, code, message);
export const unprocessable = (message = "Unprocessable", details?: unknown) => new ApiError(422, "VALIDASI_GAGAL", message, details);
export const tooLarge = (message = "File too large") => new ApiError(413, "MEDIA_TERLALU_BESAR", message);
export const unsupportedMedia = (message = "Unsupported media") => new ApiError(415, "MEDIA_TIDAK_VALID", message);
export const internal = (message = "Internal server error") => new ApiError(500, "ERROR_INTERNAL", message);
