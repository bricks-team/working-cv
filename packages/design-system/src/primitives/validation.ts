interface RuntimeGlobal {
  process?: { env?: { NODE_ENV?: string } };
}

function getRuntimeEnvironment() {
  return (globalThis as typeof globalThis & RuntimeGlobal).process?.env?.NODE_ENV;
}

export function shouldValidate(environment = getRuntimeEnvironment()) {
  return environment !== "production";
}
