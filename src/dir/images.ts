// The old image host is gone; those links are treated as "no picture".
export const usableImage = (src: string | null | undefined) =>
  src && src.startsWith('https://') && !src.includes('jocawqsqflgplujcorcc') ? src : null;
