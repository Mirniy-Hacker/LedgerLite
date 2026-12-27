/**
 * Every text of the interface in three languages. The texts live in ./messages, the three
 * versions of one text side by side, so a missing translation does not compile.
 *
 * Whatever people type in (names, titles, comments) is shown exactly as entered.
 */
import { Fragment, type ReactNode, useSyncExternalStore } from 'react'

export const LANGUAGES = [
  { id: 'uk', name: 'Українська', locale: 'uk-UA' },
  { id: 'en', name: 'English', locale: 'en-GB' },
  { id: 'ru', name: 'Русский', locale: 'ru-RU' },
] as const

export type Language = (typeof LANGUAGES)[number]['id']

/** A text; `{name}` marks the place of a value. */
export type Message = Readonly<Record<Language, string>>

/** A noun after a number: 1 / 2–4 / 5 and more in Ukrainian and Russian, 1 / other in English. */
export interface Plural {
  readonly uk: readonly [one: string, few: string, many: string]
  readonly en: readonly [one: string, other: string]
  readonly ru: readonly [one: string, few: string, many: string]
}

/** Checks a group of texts and keeps their exact types, so that t() knows the slots. */
export const messages = <const T extends Record<string, Message>>(group: T) => group
export const plurals = <const T extends Record<string, Plural>>(group: T) => group

// --- The chosen language ---------------------------------------------------

const STORAGE_KEY = 'language'
const DEFAULT: Language = 'uk'

const isLanguage = (value: string | null): value is Language =>
  LANGUAGES.some(({ id }) => id === value)

const saved = localStorage.getItem(STORAGE_KEY)
let language: Language = isLanguage(saved) ? saved : DEFAULT
document.documentElement.lang = language

const listeners = new Set<() => void>()

export function setLanguage(next: Language) {
  if (next === language) return
  language = next
  localStorage.setItem(STORAGE_KEY, next)
  document.documentElement.lang = next
  listeners.forEach((notify) => notify())
}

export const getLanguage = () => language
export const getLocale = () => LANGUAGES.find(({ id }) => id === language)!.locale

/** Redraws the component when the language changes. The app shell and every route have it
 *  (see App.tsx), and everything below is drawn again together with them. */
export const useLanguage = () =>
  useSyncExternalStore((notify) => {
    listeners.add(notify)
    return () => listeners.delete(notify)
  }, getLanguage)

/** A formatter made once per language. */
export function perLanguage<T>(make: (locale: string) => T): () => T {
  const made = new Map<Language, T>()
  return () => {
    let value = made.get(language)
    if (value === undefined) made.set(language, (value = make(getLocale())))
    return value
  }
}

// --- Texts -----------------------------------------------------------------

type Slots<Text> = Text extends `${string}{${infer Name}}${infer Rest}` ? Name | Slots<Rest> : never
type Values<M extends Message, Value> = Record<Slots<M[Language]>, Value>
type Params<M extends Message> = [Slots<M[Language]>] extends [never]
  ? []
  : [values: Values<M, string | number>]

const SLOT = /\{(\w+)\}/

export function t<const M extends Message>(message: M, ...[values]: Params<M>): string {
  const text: string = message[language]
  if (!values) return text
  const all = values as Record<string, string | number>
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(all[name]))
}

/** Like t(), for a text with elements inside: `rich(m.paidOf, { paid: <Money … /> })`. */
export function rich<const M extends Message>(message: M, values: Values<M, ReactNode>): ReactNode {
  const all = values as Record<string, ReactNode>
  // split() with a group puts the names of the slots at the odd places.
  return message[language]
    .split(SLOT)
    .map((part, index) => <Fragment key={index}>{index % 2 ? all[part] : part}</Fragment>)
}

const pluralRules = perLanguage((locale) => new Intl.PluralRules(locale))

/** "5 invoices" */
export function count(value: number, unit: Plural): string {
  const form = pluralRules().select(value)
  const forms: readonly string[] = unit[language]
  return `${value} ${form === 'one' ? forms[0] : form === 'few' ? forms[1] : forms[forms.length - 1]}`
}
