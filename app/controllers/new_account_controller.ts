import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'

/**
 * NewAccountController handles user registration.
 * It provides methods for displaying the signup page and creating
 * new user accounts.
 */
export default class NewAccountController {
  /**
   * Display the signup page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/signup')
  }

  /**
   * Create a new user account and authenticate the user
   */
  async store({ request, response, auth }: HttpContext) {
    const { displayName, email, password } = await request.validateUsing(signupValidator)

    // Neuen User per Lucid Query anlegen.
    // WICHTIG: Das Passwort muss selbst gehasht werden, nie im Klartext speichern!
    // created_at setzt die Datenbank selbst (Standardwert in der Migration).
    // SQLite gibt beim Insert die ID der neuen Zeile zurück.
    const [userId] = await db.table('users').insert({
      display_name: displayName,
      email,
      password: await hash.make(password),
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

    // Neu angelegten User laden und direkt anmelden
    const user = await db.from('users').where('id', userId).firstOrFail()
    await auth.use('web').login(user)

    return response.redirect().toRoute('dashboard')
  }
}
