export interface CardMeta {
  name: string;
  description: string;
}

export function defineCard(tag: string, ctor: CustomElementConstructor, meta: CardMeta): void {
  if (customElements.get(tag)) return;
  customElements.define(tag, ctor);
  const w = window as unknown as { customCards?: unknown[] };
  (w.customCards ??= []).push({ type: tag, name: meta.name, description: meta.description, preview: true });
}
