// Copyright (c) 2026, Omnexa and contributors
// License: MIT. See license.txt
// Language picker for the guest login page — sets preferred_language
// cookie (guest lang resolution order: cookie -> Accept-Language -> default)
// then reloads so the page re-renders in the chosen language.

(function () {
	"use strict";

	const STYLE_ID = "erpgenex-login-lang-style";
	const SEL_ID = "erpgenex-login-lang";

	function currentLang() {
		const m = document.cookie.match(/(?:^|;\s*)preferred_language=([^;]+)/);
		if (m) return decodeURIComponent(m[1]);
		return (typeof frappe !== "undefined" && frappe.boot && frappe.boot.lang) || "en";
	}

	function injectStyle() {
		if (document.getElementById(STYLE_ID)) return;
		const style = document.createElement("style");
		style.id = STYLE_ID;
		style.textContent = `
#${SEL_ID} {
	display: flex; align-items: center; gap: 8px;
	margin: 0 0 14px; justify-content: flex-start;
	direction: ltr;
	font-size: 13px; color: var(--text-muted, #6b7280);
}
#${SEL_ID} select {
	max-width: 190px; padding: 4px 8px; font-size: 12.5px;
	border: 1px solid var(--border-color, #d1d5db); border-radius: 6px;
	background: var(--control-bg, #fff); color: inherit;
}
#${SEL_ID} svg {
	width: 15px; height: 15px; flex: none;
	color: var(--text-muted, #6b7280);
}
#${SEL_ID} svg * { fill: currentColor !important; stroke: none !important; }
`;
		document.head.appendChild(style);
	}

	function build(langs) {
		const host = document.querySelector(".login-content.page-card")
			|| document.querySelector(".form-login")
			|| document.querySelector(".page-card");
		if (!host || document.getElementById(SEL_ID)) return;
		injectStyle();

		const cur = currentLang();
		const $wrap = $(`<div id="${SEL_ID}"></div>`);
		const $sel = $(`<select class="form-control" aria-label="Language"></select>`);
		(langs || []).forEach((l) => {
			$sel.append(`<option value="${l.name}" ${l.name === cur ? "selected" : ""}>${l.language_name || l.name}</option>`);
		});
		if (!$sel.children().length) return;
		$sel.on("change", () => {
			const code = $sel.val();
			document.cookie = `preferred_language=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=Lax`;
			window.location.reload();
		});
		// explicit size — desk icon classes are not loaded on the login page;
		// symbol viewBox is 0 0 16 16 and paths are fill-based
		$wrap.append(
			'<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><use href="#es-line-globe"></use></svg>'
		).append($sel);
		host.prepend($wrap[0]);
	}

	function mount() {
		const isLogin = document.body && document.body.dataset
			&& document.body.dataset.path === "login";
		const hasForm = !!document.querySelector(".form-login, #login_email");
		if (!isLogin && !hasForm) return;
		if (typeof frappe === "undefined" || !frappe.call) {
			setTimeout(mount, 300);
			return;
		}
		frappe.call({
			method: "erpgenex_theme_0426.language_switcher.get_languages",
			callback: (r) => build((r && r.message) || []),
			error: () => {},
		});
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", mount);
	} else {
		mount();
	}
})();
