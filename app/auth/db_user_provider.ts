import db from '@adonisjs/lucid/services/db'
import { symbols } from '@adonisjs/auth'
import type { SessionGuardUser, SessionUserProviderContract } from '@adonisjs/auth/types/session'

/**
 * So sieht der angemeldete User aus (auth.user / auth.getUserOrFail()).
 * Die Felder heißen wie die Spalten in der Tabelle "users" (snake_case),
 * weil sie direkt aus einer Lucid Query kommen.
 *
 * Das Passwort ist absichtlich NICHT dabei, damit der Hash nie
 * versehentlich in einer View oder einer Antwort landet.
 */
export type AuthUser = {
  id: number
  email: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  updated_at: string | null
}

/**
 * Spalten, die für den angemeldeten User geladen werden (ohne "password")
 */
const AUTH_USER_COLUMNS = [
  'id',
  'email',
  'display_name',
  'avatar_url',
  'bio',
  'created_at',
  'updated_at',
]

/**
 * Lädt den angemeldeten User bei jeder Anfrage per Lucid Query aus der
 * Tabelle "users". Ersetzt den Standard-Provider von AdonisJS, der dafür
 * ein User-Model braucht.
 *
 * Die Session speichert nur die ID des Users. Bei jeder Anfrage ruft der
 * Session-Guard findById(id) auf und bekommt so den User zurück.
 */
export class DbUserProvider implements SessionUserProviderContract<AuthUser> {
  /** Nur für TypeScript: sagt AdonisJS, welchen Typ auth.user hat */
  declare [symbols.PROVIDER_REAL_USER]: AuthUser

  /**
   * "Adapter" zwischen unserem User-Objekt und dem Session-Guard.
   * Der Guard muss nur wissen, wie er an die ID kommt.
   */
  async createUserForGuard(user: AuthUser): Promise<SessionGuardUser<AuthUser>> {
    return {
      getId: () => user.id,
      getOriginal: () => user,
    }
  }

  /** User anhand der ID aus der Session laden */
  async findById(identifier: string | number | bigint) {
    const user = await db
      .from('users')
      .select(AUTH_USER_COLUMNS)
      .where('id', Number(identifier))
      .first()

    if (!user) {
      return null
    }

    return this.createUserForGuard(user)
  }
}
