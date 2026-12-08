// Copyright (c) 2026, Omnexa and contributors
// License: MIT. See license.txt
// Top-navbar language switcher — all enabled languages + search.
// Saves User.language (desk authority for logged-in users) then reloads.

(function () {
	"use strict";

	const LI_ID = "erpgenex-lang-switcher-li";
	const STYLE_ID = "erpgenex-lang-switcher-style";
	const MAX_RENDER = 200;

	let languages = null;
	let currentLang = (typeof frappe !== "undefined" && frappe.boot && frappe.boot.lang) || "en";
	let currentName = "";

	function injectStyle() {
		if (document.getElementById(STYLE_ID)) return;
		const style = document.createElement("style");
		style.id = STYLE_ID;
		style.textContent = `
#${LI_ID} .erpgenex-lang-btn { display: inline-flex; align-items: center; gap: 6px; }
#${LI_ID} .erpgenex-lang-btn .erpgenex-lang-current {
	font-size: 12px; font-weight: 600; max-width: 110px;
	overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
#${LI_ID} .erpgenex-lang-menu {
	min-width: 260px; padding: 8px;
}
#${LI_ID} .erpgenex-lang-search {
	width: 100%; margin-bottom: 6px;
}
#${LI_ID} .erpgenex-lang-list {
	max-height: 320px; overflow-y: auto;
}
#${LI_ID} .erpgenex-lang-item {
	display: flex; align-items: center; justify-content: space-between;
	gap: 8px; width: 100%; padding: 7px 10px; border: 0; background: none;
	border-radius: 6px; text-align: start; cursor: pointer; font-size: 13px;
}
#${LI_ID} .erpgenex-lang-item:hover, #${LI_ID} .erpgenex-lang-item.is-active {
	background: var(--bg-light-gray, #f3f4f6);
}
#${LI_ID} .erpgenex-lang-item.is-current { font-weight: 700; }
#${LI_ID} .erpgenex-lang-code {
	font-size: 11px; color: var(--text-muted, #6b7280); direction: ltr;
}
#${LI_ID} .erpgenex-lang-empty { padding: 12px; text-align: center; color: var(--text-muted, #6b7280); font-size: 12px; }
`;
		document.head.appendChild(style);
	}

	function esc(s) {
		return frappe.utils.escape_html(s == null ? "" : String(s));
	}

	function normalizeLangs(list) {
		const out = [];
		const seen = new Set();
		(list || []).forEach((l) => {
			if (!l || typeof l !== "object") return;
			const code = l.name || l.language_code || l.code;
			if (!code || seen.has(code)) return;
			seen.add(code);
			out.push({
				name: code,
				language_name: l.language_name || l.label || code,
				language_code: l.language_code || code,
			});
		});
		return out;
	}

	function bootLanguages() {
		// boot.lang_dict: {language_name: code} — already contains every Language doc
		const out = [];
		$.each(frappe.boot.lang_dict || {}, function (language_name, code) {
			if (code) out.push({ name: code, language_name: language_name, language_code: code });
		});
		return out;
	}

	function finalizeLangs(list) {
		languages = normalizeLangs(list).sort((a, b) =>
			(a.language_name || "").localeCompare(b.language_name || "")
		);
		return languages;
	}

	function loadLanguages(cb) {
		if (languages && languages.length) return cb(languages);
		const done = (extra) => {
			finalizeLangs(bootLanguages().concat(normalizeLangs(extra)));
			const hit = (languages || []).find((l) => l.name === currentLang);
			if (hit) currentName = hit.language_name;
			cb(languages);
		};
		frappe.call({
			method: "frappe.client.get_list",
			args: {
				doctype: "Language",
				filters: JSON.stringify({ enabled: 1 }),
				fields: JSON.stringify(["name", "language_name", "language_code"]),
				limit_page_length: 500,
				order_by: "language_name asc",
			},
			callback: (r) => {
				let msg = r && r.message;
				if (typeof msg === "string") {
					try { msg = JSON.parse(msg); } catch (e) { msg = null; }
				}
				if (msg && !Array.isArray(msg) && typeof msg === "object") {
					msg = Object.values(msg);
				}
				done(Array.isArray(msg) ? msg : []);
			},
			error: () => done([]),
		});
	}

	function langLabel() {
		if (currentName) return currentName;
		const hit = (languages || []).find((l) => l.name === currentLang);
		return hit ? hit.language_name : currentLang;
	}

	function renderList($list, filter) {
		const q = (filter || "").trim().toLowerCase();
		const rows = (languages || []).filter((l) => {
			if (!q) return true;
			return (l.language_name || "").toLowerCase().includes(q)
				|| (l.name || "").toLowerCase().includes(q)
				|| (l.language_code || "").toLowerCase().includes(q);
		});
		if (!rows.length) {
			$list.html(`<div class="erpgenex-lang-empty">${esc(__("No languages found"))}</div>`);
			return;
		}
		const shown = rows.slice(0, MAX_RENDER);
		$list.html(shown.map((l) => `
			<button type="button" class="erpgenex-lang-item ${l.name === currentLang ? "is-current" : ""}" data-lang="${esc(l.name)}">
				<span>${esc(l.language_name)}</span>
				<span class="erpgenex-lang-code">${esc(l.name)}${l.name === currentLang ? " ✓" : ""}</span>
			</button>`).join(""));
	}

	function closeLangMenu() {
		const $menu = $(`#${LI_ID} .erpgenex-lang-menu`);
		$menu.hide();
		$(`#${LI_ID} .erpgenex-lang-btn`).attr("aria-expanded", "false");
	}

	function setLanguage(code) {
		if (!code || code === currentLang) { closeLangMenu(); return; }
		frappe.call({
			method: "erpgenex_theme_0426.language_switcher.switch_language",
			args: { lang: code },
			callback: () => {
				closeLangMenu();
				// also keep cookie for guest/public contexts
				document.cookie = `preferred_language=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=Lax`;
				frappe.show_alert({ message: __("Language updated — reloading"), indicator: "green" });
				setTimeout(() => window.location.reload(), 400);
			},
			error: (r) => {
				frappe.msgprint({
					title: __("Language"),
					message: (r && r.message) || __("Could not change language"),
					indicator: "red",
				});
			},
		});
	}

	function buildDropdown($li) {
		$li.empty();
		$li.attr("id", LI_ID);
		$li.addClass("nav-item dropdown");
		$li.html(`
			<button type="button" class="btn-reset nav-link erpgenex-lang-btn" aria-label="${esc(__("Language"))}" aria-haspopup="true" aria-expanded="false">
				<svg class="es-icon icon-sm" aria-hidden="true"><use href="#es-line-globe"></use></svg>
				<span class="erpgenex-lang-current d-none d-md-inline">${esc(langLabel())}</span>
			</button>
			<div class="dropdown-menu dropdown-menu-right erpgenex-lang-menu" style="display:none">
				<input type="text" class="form-control input-sm erpgenex-lang-search" placeholder="${esc(__("Search language..."))}">
				<div class="erpgenex-lang-list"></div>
			</div>`);

		const $btn = $li.find(".erpgenex-lang-btn");
		const $menu = $li.find(".erpgenex-lang-menu");
		const $search = $li.find(".erpgenex-lang-search");
		const $list = $li.find(".erpgenex-lang-list");

		function openMenu() {
			$(".erpgenex-lang-menu").not($menu).hide();
			$menu.show();
			$btn.attr("aria-expanded", "true");
			renderList($list, $search.val());
			setTimeout(() => $search.trigger("focus"), 50);
		}
		function closeMenu() {
			$menu.hide();
			$btn.attr("aria-expanded", "false");
		}
		function toggleMenu() {
			if ($menu.is(":visible")) closeMenu(); else openMenu();
		}

		$btn.on("click", (e) => { e.stopPropagation(); toggleMenu(); });
		$search.on("input", () => renderList($list, $search.val()));
		$search.on("click", (e) => e.stopPropagation());
		$list.on("click", ".erpgenex-lang-item", (e) => {
			e.stopPropagation();
			setLanguage($(e.currentTarget).data("lang"));
		});
		$(document).on("click.erpgenexLangSwitcher", (e) => {
			if (!$(e.target).closest(`#${LI_ID}`).length) closeMenu();
		});
	}

	function mount(tries) {
		if (document.getElementById(LI_ID)) return;
		const userLi = document.querySelector("li.dropdown-navbar-user");
		if (!userLi || !userLi.parentElement) {
			if ((tries || 0) < 60) setTimeout(() => mount((tries || 0) + 1), 250);
			return;
		}
		injectStyle();
		loadLanguages(() => {
			const $li = $("<li></li>");
			buildDropdown($li);
			$(userLi).before($li);
		});
	}

	if (typeof frappe !== "undefined" && frappe.ready) {
		frappe.ready(() => mount(0));
	} else {
		mount(0);
	}
})();
