# Copyright (c) 2026, Omnexa and contributors
# License: MIT. See license.txt

"""Language switcher backend for the desk top navbar (erpgenex_theme_0426)."""

import frappe
from frappe import _


@frappe.whitelist(methods=["POST"])
def switch_language(lang: str) -> None:
	"""Persist the desk language for the current user.

	Mirrors ``frappe.core.doctype.user.user.switch_theme`` — a narrow,
	self-service field write that does not require full User doc perms.
	"""
	lang = (lang or "").strip()
	if not lang or not frappe.db.exists("Language", lang):
		frappe.throw(_("Invalid language: {0}").format(lang), title=_("Language"))
	frappe.db.set_value("User", frappe.session.user, "language", lang)
