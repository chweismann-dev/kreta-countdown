// Übersetzt Fehler beim Laden des Fotos in einen Hinweis, der sagt, was zu tun ist.

export const LINK_MESSAGE = "Bitte öffne den Link aus der Familiengruppe.";
export const LOAD_MESSAGE = "Das Foto konnte gerade nicht geladen werden. Bitte lade die Seite später neu.";

/** Schlüssel fehlt/kaputt (KeyError) oder passt nicht (OperationError) → Link-Problem; sonst Ladeproblem. */
export function photoErrorMessage(err) {
  return err?.name === "KeyError" || err?.name === "OperationError" ? LINK_MESSAGE : LOAD_MESSAGE;
}
