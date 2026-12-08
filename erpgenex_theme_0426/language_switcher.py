# Copyright (c) 2026, Omnexa and contributors
# License: MIT. See license.txt

"""Language switcher backend for the desk top navbar (erpgenex_theme_0426)."""

import frappe
from frappe import _


@frappe.whitelist(allow_guest=True)
def get_languages() -> list:
	"""All enabled languages — safe for guests (login page picker)."""
	return frappe.get_all(
		"Language",
		filters={"enabled": 1},
		fields=["name", "language_name", "language_code"],
		order_by="language_name asc",
		limit_page_length=500,
	)


@frappe.whitelist(methods=["POST"])
def switch_language(lang: str) -> None:
	"""Persist the desk language for the current user.

	Mirrors ``frappe.core.doctype.user.user.switch_theme`` — a narrow,
	self-service field write that does not require full User doc perms.
	Also clears the per-user cache: ``sessions.get()`` serves a cached
	``bootinfo`` (lang + ``__messages``) keyed only by username, so without
	this the desk keeps rendering the previous language until the cache
	expires or is cleared elsewhere.
	"""
	lang = (lang or "").strip()
	if not lang or not frappe.db.exists("Language", lang):
		frappe.throw(_("Invalid language: {0}").format(lang), title=_("Language"))
	frappe.db.set_value("User", frappe.session.user, "language", lang)
	frappe.clear_cache(user=frappe.session.user)
