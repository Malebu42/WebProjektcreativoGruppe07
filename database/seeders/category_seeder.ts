import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'

export default class CategorySeeder extends BaseSeeder {
  async run() {
    // Die Tabelle hat keinen Standardwert für die Zeitstempel, deshalb hier setzen
    const now = db.raw('CURRENT_TIMESTAMP')

    await db.table('categories').multiInsert([
      { name: 'Fotografie', created_at: now, updated_at: now },
      { name: 'Illustration', created_at: now, updated_at: now },
      { name: 'Design', created_at: now, updated_at: now },
    ])
  }
}
