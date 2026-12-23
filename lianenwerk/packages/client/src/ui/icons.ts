// Symbole der Oberfläche. Die Zeichnungen stehen in kunst/symbole*.ts und werden als Bild eingebunden.
import { bildAdresse } from "../kunst/stil";
import { SYMBOLE, hatSymbol, symbol } from "../kunst/symbole";

export type IconName = string;
/** Alle Symbole (für ?ui-katalog). */
export const ICON_NAMES: string[] = SYMBOLE;

/** Gibt es ein Symbol mit diesem Namen? */
export const hasIcon = (name: string): boolean => hatSymbol(name);

/** Bildadresse eines Symbols. */
export const iconUrl = (name: IconName): string => bildAdresse("sym:" + name, () => symbol(name));

export function icon(name: IconName, cls = ""): string {
  return `<img class="ic ${cls}" src="${iconUrl(name)}" alt="" aria-hidden="true" draggable="false">`;
}
