import { Lifecycle } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import type { CancellableQuery } from "@titan/types";

export async function queryBeforeDeadline<T>(query: CancellableQuery<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(query),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          try {
            query.cancel();
          } catch (error) {
            reject(error);
            return;
          }
          reject(new Error(CatalogMessages.timeout));
        }, Lifecycle.timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
