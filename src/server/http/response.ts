export function ok<T>(data: T, status = 200) {
  return Response.json({ success: true, message: "ok", data, errors: null }, { status });
}

export function fail(status: number, message: string, errors: unknown = null) {
  return Response.json({ success: false, message, data: null, errors }, { status });
}

/** CSRF: mutasi bersesi hanya dari origin aplikasi. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
  return origin === expected;
}
