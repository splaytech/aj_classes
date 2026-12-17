/** Words separated by spaces or line breaks. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
