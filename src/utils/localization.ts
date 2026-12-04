import { localizedValue } from "./lang";

/** Campo di un documento nella lingua attiva, con ripiego sull'inglese e poi sull'italiano. */
export const getLocalizedField = (data: any, field: string, lang: string): string => localizedValue(data, field, lang);
