import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import { errors as authErrors } from '@adonisjs/auth'
// Limiter für die Begrenzung der Login-Versuche
import limiter from '@adonisjs/limiter/services/main'
import { errors as limiterErrors } from '@adonisjs/limiter'

/**
 * SessionController handles user authentication and session management.
 * It provides methods for displaying the login page, authenticating users,
 * and logging out.
 */
export default class SessionController {
  /**
   * Display the login page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/login')
  }

  /**
   * Authenticate user credentials and create a new session
   */
  async store({ request, auth, response, session }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    // Regel festlegen: 5 Fehlversuche pro Minute, danach 15 Minuten gesperrt
    const loginLimiter = limiter.use({
      requests: 5,
      duration: '1 min',
      blockDuration: '15 mins',
    })

    // Der "Schlüssel" bestimmt, wer gezählt wird: diese IP + diese E-Mail
    const key = `login_${request.ip()}_${email}`

    // penalize führt die Prüfung aus und zählt nur FEHLVERSUCHE mit
    const [error, user] = await loginLimiter.penalize(key, () =>
      this.verifyCredentials(email, password)
    )

    // Wenn ein Fehler auftritt...
    if (error) {
      // ...und der Grund ist die Sperre: verständliche Meldung anzeigen
      if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) {
        session.flash('error', 'Zu viele Fehlversuche. Bitte warte 15 Minuten.')
        return response.redirect().back()
      }
      // ...sonst (z. B. falsches Passwort): normale Fehlermeldung von Adonis
      throw error
    }

    await auth.use('web').login(user!)
    return response.redirect().toRoute('dashboard')
  }

  /**
   * Log out the current user and destroy their session
   */
  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    return response.redirect().toRoute('session.create')
  }

  /**
   * Sucht den User per E-Mail und prüft das Passwort.
   * Wirft E_INVALID_CREDENTIALS, wenn E-Mail oder Passwort falsch sind.
   */
  private async verifyCredentials(email: string, password: string) {
    const user = await db.from('users').where('email', email).first()

    if (!user) {
      // Schutz vor "Timing-Angriffen": Auch bei unbekannter E-Mail einmal hashen.
      // So dauert die Antwort genauso lange wie bei einem falschen Passwort und
      // man kann an der Antwortzeit nicht erkennen, welche E-Mails registriert sind.
      await hash.make(password)
      throw new authErrors.E_INVALID_CREDENTIALS('Invalid user credentials')
    }

    // Eingegebenes Passwort mit dem gespeicherten Hash vergleichen
    const isValid = await hash.verify(user.password, password)
    if (!isValid) {
      throw new authErrors.E_INVALID_CREDENTIALS('Invalid user credentials')
    }

    return user
  }
}
