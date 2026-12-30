// Controller für die Themenbereiche (US-04)
// Zeigt die Übersicht aller Themen an (später auch: Thema ansehen, anlegen, löschen)

import type { HttpContext } from '@adonisjs/core/http'
// "db" ist der Query Builder von Lucid. Damit schreiben wir Datenbank-Abfragen ohne Models
import db from '@adonisjs/lucid/services/db'
// Unser Validator, der den Namen eines neuen Themas prüft
import { createCategoryValidator } from '#validators/category'

export default class CategoriesController {
  /** Übersicht: alle Themen mit der Anzahl ihrer Beiträge */
  async index({ view }: HttpContext) {
    // Alle Themen holen und dazu zählen, wie viele Beiträge es pro Thema gibt.
    // - leftJoin verbindet "categories" mit der Verbindungstabelle "post_categories".
    //   "left" heißt: Themen ohne Beiträge werden trotzdem angezeigt (dann mit 0).
    // - count zählt die Beiträge pro Thema und nennt das Ergebnis "post_count".
    // - groupBy fasst alle Zeilen eines Themas zu einer Zeile zusammen, damit pro Thema gezählt wird.
    const categories = await db
      .from('categories')
      .leftJoin('post_categories', 'categories.id', 'post_categories.category_id')
      .select('categories.id', 'categories.name')
      .count('post_categories.post_id as post_count')
      .groupBy('categories.id', 'categories.name')
      .orderBy('categories.name', 'asc') // alphabetisch sortiert

    // Seite anzeigen und die Themen an das Template übergeben
    return view.render('pages/categories/index', { categories })
  }

  /** Ansicht eines Themas: alle Beiträge, die zu diesem Thema gehören */
  async show({ params, view }: HttpContext) {
    // params.id ist die Zahl aus der Adresse, z. B. bei /categories/2 ist params.id = 2
    // firstOrFail(): Gibt es das Thema nicht, zeigt AdonisJS automatisch die Seite "nicht gefunden" (404)
    const category = await db.from('categories').where('id', params.id).firstOrFail()

    // Alle Beiträge zu diesem Thema holen, mit dem Namen des Autors:
    // - join mit "post_categories": nur Beiträge, die diesem Thema zugeordnet sind
    // - join mit "users": damit wir den Anzeigenamen des Autors bekommen
    const posts = await db
      .from('posts')
      .join('post_categories', 'posts.id', 'post_categories.post_id')
      .join('users', 'posts.user_id', 'users.id')
      .where('post_categories.category_id', category.id)
      .select(
        'posts.id',
        'posts.title',
        'users.display_name',
        // Nur das Datum ohne Uhrzeit, in deutscher Zeit (wie beim Kalender)
        db.raw("date(posts.created_at, 'localtime') as day")
      )
      .orderBy('posts.created_at', 'desc') // neueste Beiträge zuerst

    // Seite anzeigen und Thema + Beiträge an das Template übergeben
    return view.render('pages/categories/show', { category, posts })
  }

  /** Neues Thema speichern (kommt vom Formular auf der Übersichtsseite) */
  async store({ auth, request, response, session }: HttpContext) {
    // Der angemeldete Nutzer, er wird als Ersteller gespeichert
    const user = auth.getUserOrFail()

    // Eingabe prüfen. Ist der Name ungültig, leitet AdonisJS automatisch
    // zurück zum Formular und zeigt die Fehlermeldung an. Der Code darunter läuft dann nicht.
    const { name } = await request.validateUsing(createCategoryValidator)

    // Neues Thema in die Tabelle "categories" schreiben
    await db.table('categories').insert({
      name,
      created_by: user.id, // wer das Thema angelegt hat, wichtig für die Rechteprüfung beim Löschen
      // Die Tabelle hat keinen Standardwert für die Zeitstempel, deshalb hier setzen (wie im Seeder)
      created_at: db.raw('CURRENT_TIMESTAMP'),
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

    // Erfolgsmeldung anzeigen und zurück zur Übersicht
    session.flash('success', 'Thema wurde angelegt.')
    return response.redirect().toRoute('categories.index')
  }

  /** Thema löschen, aber nur mit Rechteprüfung */
  async destroy({ auth, params, response, session }: HttpContext) {
    const user = auth.getUserOrFail()

    // Das Thema aus der Datenbank holen. Gibt es das nicht, kommt die 404-Seite
    const category = await db.from('categories').where('id', params.id).firstOrFail()

    // RECHTEPRÜFUNG: Nur der Ersteller darf löschen.
    // Diese Prüfung auf dem Server ist wichtig, auch wenn wir den Button später nur dem Ersteller zeigen:
    // Sonst könnte jemand die Anfrage selbst nachbauen und fremde Themen löschen.
    if (category.created_by !== user.id) {
      session.flash('error', 'Du darfst nur Themen löschen, die du selbst angelegt hast.')
      return response.redirect().back()
    }

    // Zählen, wie viele Beiträge zu diesem Thema gehören
    const rows = await db.from('post_categories').where('category_id', category.id).count('* as total')
    const postCount = Number(rows[0].total) // Number(), weil die Datenbank die Zahl manchmal als Text liefert

    // Themen mit Beiträgen nicht löschen, damit fremde Beiträge ihr Thema nicht verlieren
    if (postCount > 0) {
      session.flash('error', 'Dieses Thema hat noch Beiträge und kann nicht gelöscht werden.')
      return response.redirect().back()
    }

    // Alles in Ordnung: Thema löschen
    await db.from('categories').where('id', category.id).delete()

    session.flash('success', 'Thema wurde gelöscht.')
    return response.redirect().toRoute('categories.index')
  }
}