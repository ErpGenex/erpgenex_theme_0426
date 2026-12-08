# Copyright (c) 2026, Omnexa and contributors
# License: MIT. See license.txt

app_name = "erpgenex_theme_0426"
app_title = "ERPGenEx Theme 0426"
app_publisher = "ErpGenEx"
app_description = "Enterprise Desk theme (ERPGenEx 0426) with optional business-theme-inspired polish."
app_email = "dev@erpgenex.com"
app_license = "mit"

# desk_theme_loader injects CSS + erpgenex_theme_0426.js only when site_config does NOT set
# disable_omnexa_desk_theme. Do not use app_include_css here — it would load ERPGenEx styles even
# when the runtime is disabled, so "Frappe default desk" would appear unchanged.
app_include_js = [
	"/assets/erpgenex_theme_0426/js/desk_theme_loader.js?v=2",
	# ?v= busts the year-long nginx cache on /assets (files here have no content hash)
	"/assets/erpgenex_theme_0426/js/language_switcher.js?v=2",
	"/assets/erpgenex_theme_0426/js/direction_toggle.js?v=1",
]

app_include_css = []

# Public website / login polish (Desk theme stays on desk_theme_loader only)
web_include_css = [
	"/assets/erpgenex_theme_0426/css/erpgenex_login.css",
]

web_include_js = [
	# language picker on the guest login page (self-guards to /login only)
	"/assets/erpgenex_theme_0426/js/login_language_switcher.js?v=2",
]

# Must be a list; boot.py iterates hooks.boot_session.
boot_session = [
	"erpgenex_theme_0426.boot.extend_boot_session",
]
