// Migration für die Themenbereiche (US-04):
// Neue Spalte "created_by" in der Tabelle "categories".
// Darin steht, welcher Nutzer das Thema angelegt hat. Nur dieser Nutzer darf es löschen (Rechteprüfung).

import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  // Die Tabelle, die geändert wird
  protected tableName = 'categories'

  // up() wird bei "node ace migration:run" ausgeführt: Spalte hinzufügen
  async up() {
    // alterTable = bestehende Tabelle ändern (nicht neu anlegen)
    this.schema.alterTable(this.tableName, (table) => {
      // Zahl (die id des Nutzers), darf leer sein, z. B. bei den Standard-Themen aus dem Seeder.
      // WICHTIG: bewusst OHNE Fremdschlüssel (references). Bei SQLite würde ein Fremdschlüssel
      // die Tabelle intern neu aufbauen und dabei alle Einträge in "post_categories" löschen (CASCADE).
      // Die Rechteprüfung passiert stattdessen im CategoriesController (destroy).
      table.integer('created_by').unsigned().nullable()
    })
  }

  // down() wird bei "node ace migration:rollback" ausgeführt: Änderung rückgängig machen
  async down() {
    // Direkter SQL-Befehl statt dropColumn(), weil dropColumn() bei SQLite die Tabelle
    // ebenfalls neu aufbauen würde (und dabei wieder die Zuordnungen löschen würde)
    this.schema.raw('ALTER TABLE categories DROP COLUMN created_by')
  }
}