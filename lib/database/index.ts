import "server-only";
import { toBuyer } from "../security/buyer";
import { fixture } from "./fixture";
import { preferences } from "./preferences";
export const demo = () => toBuyer(fixture);
export async function privateCollection(token: string) {
  try {
    const { status } = await preferences(false, token);
    if (status === 404) return null;
    if (status === 403) return "forbidden" as const;
    if (status !== 200) throw new Error();
    return demo();
  } catch {
    throw new Error("Private collection storage failed");
  }
}
