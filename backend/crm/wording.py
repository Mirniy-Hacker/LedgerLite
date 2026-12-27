"""Texts the system builds from values.

The history of an invoice is append-only and shared by everyone, so the description
of an edit is always stored in Russian, the source language. Only its output follows
the language of the reader.
"""

import re
from decimal import Decimal

from django.utils.formats import number_format
from django.utils.translation import gettext, gettext_noop

SEPARATOR = "; "
TITLE_UPDATED = gettext_noop("назначение обновлено")
FIELD_LABELS = {
    "amount": gettext_noop("сумма"),
    "issued_on": gettext_noop("дата счёта"),
    "due_on": gettext_noop("срок оплаты"),
}
FIELD_CHANGE = re.compile(rf"({'|'.join(FIELD_LABELS.values())}): (\S+) → (\S+)")
AMOUNT = re.compile(r"\d+(\.\d+)?", re.ASCII)


def format_amount(value):
    """1 234,50 or 1,234.50, depending on the active language."""
    return number_format(value, 2, force_grouping=True)


def describe_change(name, previous, value):
    if name == "title":
        return TITLE_UPDATED
    old, new = (
        v.strftime("%d.%m.%Y") if hasattr(v, "strftime") else str(v) for v in (previous, value)
    )
    return f"{FIELD_LABELS[name]}: {old} → {new}"


def _localize_change(text):
    if text == TITLE_UPDATED:
        return gettext(text)
    match = FIELD_CHANGE.fullmatch(text)
    if match is None:
        return text
    label, *values = match.groups()
    old, new = (format_amount(Decimal(v)) if AMOUNT.fullmatch(v) else v for v in values)
    return f"{gettext(label)}: {old} → {new}"


def localize_changes(comment):
    """What describe_change() stored, in the active language. Unknown parts stay as they are."""
    return SEPARATOR.join(_localize_change(part) for part in comment.split(SEPARATOR))
