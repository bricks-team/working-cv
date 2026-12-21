import type { ServerBindings } from "~/platform/env";
import { OAUTH_STATE_WRITE_PREFIX, createRuntimeMediaWriteService } from "~/media/write-service";

export function createGuardedOAuthNamespace(
  bindings: ServerBindings,
  accountIsActive: (userId: string) => Promise<boolean>,
): KVNamespace {
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("OAuth storage is unavailable");
  return new Proxy(namespace, {
    get(target, property) {
      if (property === "put")
        return async (
          key: string,
          value: Parameters<KVNamespace["put"]>[1],
          options?: KVNamespacePutOptions,
        ) => {
          const owner = /^(?:grant|token):(?<owner>[^:]+):/.exec(key)?.groups?.owner;
          if (!owner) return target.put(key, value, options);
          if (!(await accountIsActive(owner))) throw new Error("Account is unavailable");
          await createRuntimeMediaWriteService(bindings, accountIsActive).write(
            owner,
            `${OAUTH_STATE_WRITE_PREFIX}${key}`,
            () => target.put(key, value, options),
          );
          if (!(await accountIsActive(owner))) throw new Error("Account is unavailable");
        };
      const value = Reflect.get(target, property);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
