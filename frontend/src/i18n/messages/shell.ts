/** Navigation, the login screen, filters, loading and failure states. */
import { messages } from '@/i18n'

export const shell = messages({
  overview: { uk: 'Огляд', en: 'Overview', ru: 'Обзор' },
  debts: { uk: 'Заборгованість', en: 'Debts', ru: 'Задолженности' },
  debtsShort: { uk: 'Борги', en: 'Debts', ru: 'Долги' },
  home: { uk: 'LedgerLite, на головну', en: 'LedgerLite, home', ru: 'LedgerLite, на главную' },
  sections: { uk: 'Розділи', en: 'Sections', ru: 'Разделы' },
  overdueInvoices: {
    uk: 'Прострочені рахунки',
    en: 'Overdue invoices',
    ru: 'Просроченных счетов',
  },
  expandPanel: { uk: 'Розгорнути панель', en: 'Expand sidebar', ru: 'Развернуть панель' },
  collapsePanel: { uk: 'Згорнути панель', en: 'Collapse sidebar', ru: 'Свернуть панель' },
  collapse: { uk: 'Згорнути', en: 'Collapse', ru: 'Свернуть' },
  create: { uk: 'Створити', en: 'Create', ru: 'Создать' },

  owner: { uk: 'Власник', en: 'Owner', ru: 'Владелец' },
  profile: { uk: 'Профіль', en: 'Profile', ru: 'Профиль' },
  profileOf: { uk: 'Профіль: {name}', en: 'Profile: {name}', ru: 'Профиль: {name}' },
  language: { uk: 'Мова', en: 'Language', ru: 'Язык' },
  signOut: { uk: 'Вийти', en: 'Sign out', ru: 'Выйти' },

  signInTitle: { uk: 'Вхід', en: 'Sign in', ru: 'Вход' },
  signInNote: {
    uk: 'Рахунки, оплати та борги клієнтів в одному місці.',
    en: 'Client invoices, payments and debts in one place.',
    ru: 'Счета, оплаты и долги клиентов в одном месте.',
  },
  username: { uk: 'Логін', en: 'Username', ru: 'Логин' },
  password: { uk: 'Пароль', en: 'Password', ru: 'Пароль' },
  enterUsername: { uk: 'Введіть логін', en: 'Enter your username', ru: 'Введите логин' },
  enterPassword: { uk: 'Введіть пароль', en: 'Enter your password', ru: 'Введите пароль' },
  signIn: { uk: 'Увійти', en: 'Sign in', ru: 'Войти' },

  filters: { uk: 'Фільтри', en: 'Filters', ru: 'Фильтры' },
  filtersActive: {
    uk: 'Фільтри, вибрано: {count}',
    en: 'Filters, active: {count}',
    ru: 'Фильтры, выбрано: {count}',
  },
  resetFilters: { uk: 'Скинути фільтри', en: 'Reset filters', ru: 'Сбросить фильтры' },
  sorting: { uk: 'Сортування', en: 'Sort', ru: 'Сортировка' },
  sortingBy: { uk: 'Сортування: {order}', en: 'Sort: {order}', ru: 'Сортировка: {order}' },
  showMore: { uk: 'Показати ще', en: 'Show more', ru: 'Показать ещё' },
  loadingMore: { uk: 'Завантажуємо…', en: 'Loading…', ru: 'Загружаем…' },
  menu: { uk: 'Меню', en: 'Menu', ru: 'Меню' },
  actions: { uk: 'Дії', en: 'Actions', ru: 'Действия' },
  openPage: { uk: 'Відкрити сторінку', en: 'Open page', ru: 'Открыть страницу' },

  loadingApp: {
    uk: 'Завантаження LedgerLite',
    en: 'Loading LedgerLite',
    ru: 'Загрузка LedgerLite',
  },
  loadFailed: { uk: 'Не вдалося завантажити', en: 'Could not load', ru: 'Не удалось загрузить' },
  retry: { uk: 'Повторити', en: 'Try again', ru: 'Повторить' },
  tryAgain: { uk: 'Спробуйте ще раз.', en: 'Please try again.', ru: 'Повторите попытку.' },
  offline: {
    uk: 'Немає зв’язку із сервером. Перевірте інтернет і повторіть.',
    en: 'No connection to the server. Check your internet connection and try again.',
    ru: 'Нет связи с сервером. Проверьте интернет и повторите.',
  },
  badResponse: {
    uk: 'Сервер відповів не так, як очікувалося. Спробуйте ще раз.',
    en: 'The server gave an unexpected response. Please try again.',
    ru: 'Сервер не ответил как ожидалось. Повторите попытку.',
  },
  somethingWrong: {
    uk: 'Щось пішло не так. Спробуйте ще раз.',
    en: 'Something went wrong. Please try again.',
    ru: 'Что-то пошло не так. Повторите попытку.',
  },
  notFound: { uk: 'Тут нічого немає', en: 'Nothing here', ru: 'Здесь ничего нет' },
  notFoundNote: {
    uk: 'Запис видалено, переміщено або він недоступний вашому обліковому запису.',
    en: 'The record was deleted, moved, or is not available to your account.',
    ru: 'Запись удалена, перемещена или недоступна вашей учётной записи.',
  },
  toOverview: { uk: 'До огляду', en: 'Go to overview', ru: 'К обзору' },
  crashed: {
    uk: 'Екран не відкрився',
    en: 'This screen could not be opened',
    ru: 'Экран не открылся',
  },
  crashedNote: {
    uk: 'Дані в безпеці. Оновіть сторінку, щоб продовжити.',
    en: 'Your data is safe. Refresh the page to continue.',
    ru: 'Данные в сохранности. Обновите страницу, чтобы продолжить.',
  },
  reload: { uk: 'Оновити', en: 'Refresh', ru: 'Обновить' },
})
