import "server-only";
import { database } from "./postgres";
import { published, feed } from "./feed";
import { preferences } from "./preferences";
export async function demo() {
  try {
    return await (
      await database()
    ).transaction(async (tx) => {
      const scope = await published(tx);
      return scope ? feed(tx, scope) : null;
    });
  } catch {
    throw new Error("Demo storage failed");
  }
}
export async function privateCollection(token: string) {
  try {
    const { status, collection } = await preferences(
      false,
      token,
      undefined,
      true,
    );
    if (status === 404) return null;
    if (status === 403) return "forbidden" as const;
    if (!collection) throw new Error();
    return collection;
  } catch {
    throw new Error("Private collection storage failed");
  }
}
