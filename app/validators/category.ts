// Validator für die Themenbereiche (US-04)
// Prüft den Namen, bevor ein neues Thema gespeichert wird

import vine, { SimpleMessagesProvider } from '@vinejs/vine'

export const createCategoryValidator = vine.compile(
  vine.object({
    name: vine
      .string()
      .trim() // Leerzeichen am Anfang und Ende entfernen
      .minLength(2) // mindestens 2 Zeichen
      .maxLength(40) // höchstens 40 Zeichen, damit die Kacheln nicht kaputtgehen
      // unique: Es darf noch kein Thema mit diesem Namen in der Tabelle "categories" geben
      .unique({ table: 'categories', column: 'name' }),
  })
)

// Eigene, deutsche Fehlermeldungen statt der englischen Standardtexte
createCategoryValidator.messagesProvider = new SimpleMessagesProvider({
  'name.required': 'Bitte gib einen Namen für das Thema ein.',
  'name.minLength': 'Der Name muss mindestens 2 Zeichen lang sein.',
  'name.maxLength': 'Der Name darf höchstens 40 Zeichen lang sein.',
  'name.database.unique': 'Dieses Thema gibt es schon.',
})