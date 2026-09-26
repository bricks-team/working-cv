type Operation =
  | "cv.save"
  | "cv.publish"
  | "cv.sync"
  | "cv.restore"
  | "account.delete"
  | "cron.deletion_cleanup"
  | "cron.retention";
type Outcome = "success" | "pending";

export async function observeOperation<T>(
  operation: Operation,
  action: () => Promise<T>,
  outcome: (value: T) => Outcome = () => "success",
): Promise<T> {
  const started = performance.now();
  try {
    const result = await action();
    console.info({
      event: "operation",
      operation,
      outcome: outcome(result),
      durationMs: Math.round(performance.now() - started),
    });
    return result;
  } catch (error) {
    console.error({
      event: "operation",
      operation,
      outcome: "failure",
      durationMs: Math.round(performance.now() - started),
    });
    throw error;
  }
}
