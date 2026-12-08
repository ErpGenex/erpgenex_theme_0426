// Copyright (c) 2026, Omnexa and contributors
// License: MIT. See license.txt
// Desk direction toggle (RTL <-> LTR) — flips layout direction only,
// without changing the UI language. Persists per browser via localStorage
// and re-applies on every desk page load before the desk UI renders.

(function () {
	"use strict";

	const STORAGE_KEY = "erpgenex_desk_dir";
	const LI_ID = "erpgenex-dir-toggle-li";
	const BTN_ID = "erpgenex-dir-toggle-btn";
	const STYLE_ID = "erpgenex-dir-toggle-style";

	function savedDir() {
		try {
			const v = window.localStorage.getItem(STORAGE_KEY);
			return v === "rtl" || v === "ltr" ? v : null;
		} catch (e) {
			return null;
		}
	}

	function currentDir() {
		return (document.documentElement.getAttribute("dir") || "ltr").toLowerCase();
	}

	function applySavedDir() {
		const saved = savedDir();
		if (saved && saved !== currentDir()) {
			document.documentElement.setAttribute("dir", saved);
		}
	}

	applySavedDir();

	function injectStyle() {
		if (document.getElementById(STYLE_ID)) return;
		const style = document.createElement("style");
		style.id = STYLE_ID;
		style.textContent = `
#${LI_ID} .erpgenex-dir-btn { display: inline-flex; align-items: center; gap: 6px; }
#${LI_ID} .erpgenex-dir-glyph { font-size: 14px; line-height: 1; }
#${LI_ID} .erpgenex-dir-label { font-size: 12px; font-weight: 600; letter-spacing: .02em; }
`;
		document.head.appendChild(style);
	}

	function mount(tries) {
		if (document.getElementById(LI_ID)) return;
		const userLi = document.querySelector("li.dropdown-navbar-user");
		if (!userLi || !userLi.parentElement) {
			if ((tries || 0) < 60) setTimeout(() => mount((tries || 0) + 1), 250);
			return;
		}
		injectStyle();

		const li = document.createElement("li");
		li.id = LI_ID;
		li.className = "nav-item dropdown-mobile d-none d-sm-flex align-items-center";

		const btn = document.createElement("button");
		btn.id = BTN_ID;
		btn.type = "button";
		btn.className = "btn-reset nav-link erpgenex-dir-btn";
		btn.setAttribute("aria-label", __("Toggle text direction (RTL / LTR)"));
		btn.title = __("Toggle text direction — layout only, language unchanged");
		btn.innerHTML =
			'<span class="erpgenex-dir-glyph" aria-hidden="true">⇄</span>' +
			`<span class="erpgenex-dir-label">${currentDir().toUpperCase()}</span>`;

		btn.addEventListener("click", () => {
			const next = currentDir() === "rtl" ? "ltr" : "rtl";
			try {
				window.localStorage.setItem(STORAGE_KEY, next);
			} catch (e) { /* private mode */ }
			document.documentElement.setAttribute("dir", next);
			if (window.frappe && frappe.show_alert) {
				frappe.show_alert({
					message: next === "rtl" ? __("Direction: RTL") : __("Direction: LTR"),
					indicator: "green",
				});
			}
			setTimeout(() => window.location.reload(), 500);
		});

		li.appendChild(btn);
		userLi.parentElement.insertBefore(li, userLi);
	}

	if (typeof frappe !== "undefined" && frappe.ready) {
		frappe.ready(() => mount(0));
	} else {
		mount(0);
	}
})();
