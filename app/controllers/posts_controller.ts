import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import { randomUUID } from 'node:crypto'
import { createPostValidator } from '#validators/post'

export default class PostsController {
  /** Formular "Neuer Beitrag" anzeigen */
  async create({ view }: HttpContext) {
    // Alle Kategorien für die Checkboxen im Formular, alphabetisch sortiert
    const categories = await db.from('categories').select('id', 'name').orderBy('name', 'asc')

    return view.render('pages/posts/create', { categories })
  }

  /** Neuen Beitrag speichern */
  async store({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()

    // Bei ungültigen Eingaben leitet AdonisJS hier automatisch zurück zum Formular
    const { title, caption, categoryIds, media } = await request.validateUsing(createPostValidator)

    // Merkt sich, welche Dateien schon gespeichert wurden (zum Aufräumen bei Fehlern).
    // Die Namen entsprechen schon den Spalten der Tabelle "post_medias".
    const savedFiles: { file_url: string; file_type: string }[] = []

    try {
      // 1. Bilder speichern – zufälliger Name statt Originalname (wie beim Avatar)
      for (const file of media) {
        const key = `posts/${randomUUID()}.${file.extname}`
        await file.moveToDisk(key)
        savedFiles.push({ file_url: key, file_type: `${file.type}/${file.subtype}` }) // z. B. "image/png"
      }

      // 2. Alles in die Datenbank – entweder komplett oder gar nicht.
      // WICHTIG: Innerhalb der Transaktion immer "trx" statt "db" verwenden,
      // sonst laufen die Abfragen außerhalb der Transaktion.
      await db.transaction(async (trx) => {
        // Beitrag anlegen. SQLite gibt die ID der neuen Zeile zurück.
        // created_at setzt die Datenbank selbst (Standardwert in der Migration).
        const [postId] = await trx.table('posts').insert({
          user_id: user.id,
          title,
          caption: caption ?? null,
          updated_at: db.raw('CURRENT_TIMESTAMP'),
        })

        // Kategorien in die Verbindungstabelle eintragen (eine Zeile pro Kategorie)
        await trx
          .table('post_categories')
          .multiInsert(
            categoryIds.map((categoryId) => ({ post_id: postId, category_id: categoryId }))
          )

        // Für jedes Bild eine Zeile in "post_medias"
        await trx
          .table('post_medias')
          .multiInsert(savedFiles.map((file) => ({ post_id: postId, ...file })))
      })
    } catch (error) {
      // Etwas ist schiefgegangen → bereits gespeicherte Bilder wieder löschen,
      // damit keine verwaisten Dateien im Ordner storage/posts/ liegen bleiben
      await Promise.allSettled(savedFiles.map((file) => drive.use().delete(file.file_url)))
      throw error
    }

    session.flash('success', 'Beitrag veröffentlicht.')

    // TODO (Schritt 5): auf die Detailseite des Beitrags weiterleiten, sobald es sie gibt
    return response.redirect().toRoute('profile.show')
  }
}
