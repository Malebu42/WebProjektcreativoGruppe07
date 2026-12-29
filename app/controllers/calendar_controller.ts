// Controller für die Kalender-Seite (Zusatzfunktion US-07)
// Holt die eigenen Beiträge aus der Datenbank, damit der Kalender die Tage markieren kann

import type { HttpContext } from '@adonisjs/core/http'
// "db" ist der Query Builder von Lucid. Damit schreiben wir Datenbank-Abfragen ohne Models
import db from '@adonisjs/lucid/services/db'

export default class CalendarController {
  /** Kalender-Seite mit den eigenen Beiträgen anzeigen */
  async show({ auth, view }: HttpContext) {
    // Der angemeldete Nutzer (die Seite ist nur für angemeldete Nutzer, siehe routes.ts)
    const user = auth.getUserOrFail()

    // Alle eigenen Beiträge holen, aber nur das, was der Kalender braucht:
    // - id und title, damit wir den Titel anzeigen können
    // - "day": nur das Datum ohne Uhrzeit, z. B. "2026-12-29"
    //   date(...) ist eine SQLite-Funktion, die aus "2026-12-29 15:30:00" nur "2026-12-29" macht.
    //   'localtime' rechnet von der Datenbank-Zeit (UTC) in unsere deutsche Zeit um,
    //   sonst würde ein Beitrag von 0:30 Uhr nachts beim Vortag landen.
    const posts = await db
      .from('posts')
      .select('id', 'title', db.raw("date(created_at, 'localtime') as day"))
      .where('user_id', user.id) // nur die eigenen Beiträge, nicht die von anderen
      .orderBy('created_at', 'asc') // älteste zuerst

    // Seite anzeigen und die Beiträge an das Template übergeben
    return view.render('pages/calendar', { posts })
  }
}