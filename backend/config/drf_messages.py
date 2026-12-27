"""Texts of Django REST framework that its own Ukrainian or Russian catalogue lacks or
words poorly. Nothing imports this file: it keeps them in backend/locale, where they
are translated, whenever makemessages is run."""

from django.utils.translation import gettext_noop

gettext_noop("This field is required.")
gettext_noop("This field may not be null.")
gettext_noop("Not a valid string.")
gettext_noop("Must be a valid UUID.")
gettext_noop("Must be a valid boolean.")
gettext_noop("Date has wrong format. Use one of these formats instead: {format}.")
gettext_noop("Request was throttled.")
gettext_noop("Expected available in {wait} second.")
gettext_noop("Expected available in {wait} seconds.")
