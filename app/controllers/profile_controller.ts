import type { HttpContext } from '@adonisjs/core/http'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
import { randomUUID } from 'node:crypto'
import type { AuthUser } from '#auth/db_user_provider'
import {
  avatarValidator,
  changePasswordValidator,
  updateProfileValidator,
} from '#validators/profile'

/**
 * Anfangsbuchstaben für den Ersatz-Avatar, wenn es kein Profilbild gibt.
 * "Ada Lovelace" → "AL", "Ada" → "AD". Ohne Namen: Teil vor dem @ der E-Mail.
 */
function getInitials(user: AuthUser) {
  const [first, last] = user.display_name ? user.display_name.split(' ') : user.email.split('@')
  if (first && last) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
  }
  return `${first.slice(0, 2)}`.toUpperCase()
}

export default class ProfileController {
  /** Eigene Profilseite anzeigen */
  async show({ auth, view }: HttpContext) {
    // Nur angemeldete Nutzer kommen hierher (auth-Middleware in den Routen)
    const user = auth.getUserOrFail()

    // Eigene Beiträge, neueste zuerst. Pro Beitrag wird nur das erste Bild
    // als Vorschau ("cover_url") mitgeladen, per Unterabfrage auf "post_medias".
    const posts = await db
      .from('posts')
      .select(
        'posts.id',
        'posts.title',
        db
          .from('post_medias')
          .select('file_url')
          .whereColumn('post_medias.post_id', 'posts.id')
          .orderBy('post_medias.id', 'asc')
          .limit(1)
          .as('cover_url')
      )
      .where('posts.user_id', user.id)
      .orderBy('posts.created_at', 'desc')
      .orderBy('posts.id', 'desc')

    // Follower = wer mir folgt, Gefolgt = wem ich folge
    const followers = await db
      .from('follows')
      .where('followed_id', user.id)
      .count('* as total')
      .first()
    const following = await db
      .from('follows')
      .where('follower_id', user.id)
      .count('* as total')
      .first()

    return view.render('pages/profile/show', {
      user,
      initials: getInitials(user),
      posts,
      followerCount: Number(followers?.total ?? 0),
      followingCount: Number(following?.total ?? 0),
    })
  }

  /** Formular "Profil bearbeiten" anzeigen */
  async edit({ auth, view }: HttpContext) {
    return view.render('pages/profile/edit', { user: auth.getUserOrFail() })
  }

  /** Name, Bio und E-Mail ändern */
  async update({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()

    // Die ID wird mitgegeben, damit die eigene E-Mail nicht als "schon vergeben" gilt
    const data = await request.validateUsing(updateProfileValidator, {
      meta: { userId: user.id },
    })

    // Nur diese drei Felder werden übernommen, sonst nichts aus dem Request
    await db
      .from('users')
      .where('id', user.id)
      .update({
        display_name: data.displayName,
        bio: data.bio ?? null,
        email: data.email,
        updated_at: db.raw('CURRENT_TIMESTAMP'),
      })

    session.flash('success', 'Profil gespeichert.')
    return response.redirect().toRoute('profile.show')
  }

  /** Passwort ändern */
  async updatePassword({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { currentPassword, password } = await request.validateUsing(changePasswordValidator)

    // Den Passwort-Hash gibt es nicht in auth.user (Absicht), deshalb hier extra laden
    const row = await db.from('users').select('password').where('id', user.id).firstOrFail()

    // Aktuelles Passwort muss stimmen
    const isValid = await hash.verify(row.password, currentPassword)
    if (!isValid) {
      session.flashErrors({ currentPassword: 'Das aktuelle Passwort ist falsch.' })
      return response.redirect().back()
    }

    // WICHTIG: Neues Passwort selbst hashen, nie im Klartext speichern!
    await db
      .from('users')
      .where('id', user.id)
      .update({
        password: await hash.make(password),
        updated_at: db.raw('CURRENT_TIMESTAMP'),
      })

    session.flash('success', 'Passwort geändert.')
    return response.redirect().toRoute('profile.show')
  }

  /** Profilfoto hochladen */
  async updateAvatar({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { avatar } = await request.validateUsing(avatarValidator)

    // Zufälliger Dateiname statt Originalname (sicherer). randomUUID ist in Node eingebaut.
    const key = `avatars/${randomUUID()}.${avatar.extname}`
    await avatar.moveToDisk(key)

    // Altes Bild löschen
    if (user.avatar_url) {
      await drive.use().delete(user.avatar_url)
    }

    // In der DB steht nur der Pfad
    await db
      .from('users')
      .where('id', user.id)
      .update({
        avatar_url: key,
        updated_at: db.raw('CURRENT_TIMESTAMP'),
      })

    session.flash('success', 'Profilfoto aktualisiert.')
    return response.redirect().back()
  }
}
