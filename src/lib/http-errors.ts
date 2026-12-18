export function isClientDisconnectError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("aborted") ||
      msg.includes("connection reset") ||
      msg.includes("broken pipe") ||
      msg.includes("closed")
    );
  }
  return false;
}
