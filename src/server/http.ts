import { PaymentError } from "./payments/types";

export function ok<T>(data: T, status = 200) {
  return Response.json({ ok: true, data }, { status });
}

export function fail(err: unknown) {
  if (err instanceof PaymentError) {
    return Response.json({ ok: false, error: { code: err.code, message: err.message, data: err.data } }, { status: err.status });
  }
  console.error(err);
  return Response.json({ ok: false, error: { code: "SERVER_ERROR", message: "Something went wrong. Please try again." } }, { status: 500 });
}
