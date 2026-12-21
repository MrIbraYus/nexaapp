import { endSession } from "@/server/auth";
import { fail, ok } from "@/server/http";

export async function POST() {
  try {
    await endSession();
    return ok({});
  } catch (e) {
    return fail(e);
  }
}
