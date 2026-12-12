export function isCvLinkProtocol(protocol: string): boolean {
  return ["https:", "http:", "mailto:", "tel:"].includes(protocol);
}
