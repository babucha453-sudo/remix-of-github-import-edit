// Many imported listings carry a copied patient review as their "description".
// Those start with a quotation mark and are not the practice's own text.
export const ownDescription = (text?: string | null): string =>
  text && !/^\s*["“]/.test(text) ? text : '';
