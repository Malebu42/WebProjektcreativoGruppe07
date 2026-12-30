/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.on('/').render('pages/home').as('home')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.on('/dashboard').render('pages/dashboard').as('dashboard')
    router.post('logout', [controllers.Session, 'destroy'])

    // NEU: Profil
    router.get('profile', [controllers.Profile, 'show']).as('profile.show')
    router.get('profile/edit', [controllers.Profile, 'edit']).as('profile.edit')
    router.post('profile', [controllers.Profile, 'update']).as('profile.update')
    router.post('profile/password', [controllers.Profile, 'updatePassword']).as('profile.password')
    router.post('profile/avatar', [controllers.Profile, 'updateAvatar']).as('profile.avatar')

    // NEU: Beiträge
    router.get('posts/create', [controllers.Posts, 'create']).as('posts.create')
    router.post('posts', [controllers.Posts, 'store']).as('posts.store')

    // Kalender: zeigt, an welchen Tagen der Nutzer aktiv war (Zusatzfunktion US-07)
    // Steht in der auth-Gruppe, damit nur angemeldete Nutzer die Seite sehen können
        // Jetzt mit Controller: CalendarController.show holt vorher die eigenen Beiträge aus der Datenbank
    router.get('/calendar', [controllers.Calendar, 'show']).as('calendar')

    // Themenbereiche (US-04): Übersicht aller Themen
    // Englische Adresse /categories, passend zu /posts, /profile und /calendar
    router.get('/categories', [controllers.Categories, 'index']).as('categories.index')
        // Ansicht eines Themas, z. B. /categories/2. ":id" ist ein Platzhalter für die Nummer des Themas
    router.get('/categories/:id', [controllers.Categories, 'show']).as('categories.show')
        // Neues Thema speichern. POST statt GET, weil hier Daten an den Server geschickt werden (Formular)
    router.post('/categories', [controllers.Categories, 'store']).as('categories.store')
        // Thema löschen. POST, weil HTML-Formulare nur GET und POST können.
    // Die Rechteprüfung (nur der Ersteller darf löschen) steht im Controller in destroy()
    router.post('/categories/:id/delete', [controllers.Categories, 'destroy']).as('categories.destroy')
  })
  .use(middleware.auth())
