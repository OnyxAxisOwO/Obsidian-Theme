/*!
 * Obsidian Settings (Control Center)
 * Personalization engine for the Obsidian LuCI theme:
 * appearance (auto/light/dark), Material-You accent, wallpaper, blur, dim,
 * content width. Plain vanilla JS — also runs in the standalone preview.
 * Licensed under the Apache License 2.0.
 */
(function () {
	"use strict";

	if (window.__obsidianControlCenter) return;
	window.__obsidianControlCenter = true;

	var VERSION = "1.3.0";
	var GITHUB = "https://github.com/OnyxAxisOwO/Obsidian-Theme";

	var root = document.documentElement;

	/* ---- persistence helpers -------------------------------------------- */
	var KEY = {
		appearance: "obsidian.appearance",
		sidebar: "obsidian.sidebarCollapsed",
		accent: "obsidian.accent",          /* stores a seed colour ("" = monochrome) */
		wallpaper: "obsidian.wallpaper",
		wpfit: "obsidian.wpfit",
		blur: "obsidian.blur",
		dim: "obsidian.dim",
		width: "obsidian.width",
		themeGlobal: "obsidian.themeGlobal",   /* 1 = apply seed colour to ALL surfaces */
		reduceTransparency: "obsidian.reduceTransparency",
		reduceMotion: "obsidian.reduceMotion"
	};
	function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
	function lsSet(k, v) {
		try {
			if (v === null) localStorage.removeItem(k);
			else localStorage.setItem(k, v);
			return true;
		} catch (e) { return false; }
	}

	/* ---- Material-You tonal engine -------------------------------------- *
	 * From one seed colour, derive a mode-appropriate accent always, and a
	 * full Material-3 surface scheme when "global" is on. Tone values follow
	 * the M3 reference spec (TonalSpot); we approximate HCT with HSL where a
	 * tone T maps to lightness T% and the neutral palettes use low saturation.
	 * Refs: m3.material.io/styles/color, material-color-utilities color_spec. */
	function parseSeed(seed) {
		var m = /^#?([0-9a-fA-F]{6})$/.exec((seed || "").trim());
		if (!m) return null;
		var n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
		var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0, s = 0, l = (mx + mn) / 2;
		if (d) {
			s = d / (1 - Math.abs(2 * l - 1));
			h = (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
			if (h < 0) h += 360;
		}
		return { h: h, s: s };
	}
	function hslToRgb(h, s, l) {
		var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r, g, b;
		if (h < 60) { r = c; g = x; b = 0; } else if (h < 120) { r = x; g = c; b = 0; }
		else if (h < 180) { r = 0; g = c; b = x; } else if (h < 240) { r = 0; g = x; b = c; }
		else if (h < 300) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
		return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
	}
	function hslc(h, s, l) { return "hsl(" + Math.round(h) + ", " + Math.round(s * 100) + "%, " + Math.round(l * 100) + "%)"; }

	function obScheme(seed, dark, global) {
		var p = parseSeed(seed);
		if (!p) return null;
		/* Achromatic seed (grey/white/black) → stay neutral; otherwise the
		   0.32 saturation floor would turn a grey pick into a red tint. */
		var achroma = p.s < 0.08;
		var h = p.h, s = achroma ? 0 : Math.max(0.32, Math.min(0.85, p.s));
		var sN = achroma ? 0 : 0.06, sV = achroma ? 0 : 0.12;
		/* Bright greens and yellows need a lower lightness for white labels. */
		var lightness = dark ? 0.80 : 0.42;
		var rgb = hslToRgb(h, s, lightness);
		function luminance(c) {
			var v = c / 255;
			return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
		}
		while (!dark && 0.2126 * luminance(rgb[0]) + 0.7152 * luminance(rgb[1]) + 0.0722 * luminance(rgb[2]) > 0.175) {
			lightness -= 0.01;
			rgb = hslToRgb(h, s, lightness);
		}
		var v = {
			"--ob-accent": "rgb(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ")",
			"--ob-accent-rgb": rgb[0] + ", " + rgb[1] + ", " + rgb[2],
			"--ob-accent-press": hslc(h, s, dark ? 0.70 : lightness * 0.8),
			"--ob-accent-soft": hslc(h, Math.min(s, 0.55), dark ? 0.26 : 0.90),
			"--ob-on-accent": dark ? "#0a0a0a" : "#ffffff"
		};
		if (global) {
			/* Preserve the page / panel / raised card contrast when tinted. */
			v["--ob-bg"] = hslc(h, sN, dark ? 0.11 : 0.975);
			v["--ob-card"] = hslc(h, sN, dark ? 0.18 : 1.00);
			v["--ob-card-2"] = hslc(h, sN, dark ? 0.14 : 0.93);
			v["--ob-card-strong"] = hslc(h, sN, dark ? 0.205 : 1.00);
			v["--ob-bar"] = "hsla(" + Math.round(h) + ", " + Math.round(sN * 100) + "%, " + (dark ? 11 : 98) + "%, 0.86)";
			v["--ob-elevated"] = hslc(h, sN, dark ? 0.19 : 1.00);
			v["--ob-hairline"] = hslc(h, sV, dark ? 0.22 : 0.90);
			v["--ob-hairline-strong"] = hslc(h, sV, dark ? 0.31 : 0.80);
			v["--ob-fill"] = hslc(h, sN, dark ? 0.23 : 0.915);
			v["--ob-fill-hover"] = hslc(h, sN, dark ? 0.25 : 0.88);
			v["--ob-text"] = hslc(h, sN, dark ? 0.92 : 0.10);
			v["--ob-text-2"] = hslc(h, sV, dark ? 0.80 : 0.30);
			v["--ob-text-3"] = hslc(h, sV, dark ? 0.69 : 0.40);
		}
		return v;
	}

	/* ---- presets -------------------------------------------------------- */
	/* Accent seeds (run through the tonal engine). "" = monochrome. */
	var ACCENTS = [
		{ id: "mono",   name: "单色", value: "" },
		{ id: "blue",   name: "蓝",   value: "#3b6ef0" },
		{ id: "indigo", name: "靛蓝", value: "#5b5ce0" },
		{ id: "violet", name: "紫",   value: "#7c5cdb" },
		{ id: "pink",   name: "粉",   value: "#d9569b" },
		{ id: "red",    name: "红",   value: "#d65151" },
		{ id: "orange", name: "橙",   value: "#cf7a2e" },
		{ id: "amber",  name: "琥珀", value: "#bd9418" },
		{ id: "green",  name: "绿",   value: "#3a9e63" },
		{ id: "teal",   name: "青",   value: "#2a9d9d" }
	];

	var WALLPAPERS = [
		{ id: "auto", name: "无", value: "",
		  thumb: "linear-gradient(145deg,#eef2f1,#fafbfa)" },
		/* Wallpaper presets are intentionally low-saturation ambient surfaces.
		   They support long-form administration rather than competing with it. */
		{ id: "aurora", name: "晨雾",
		  value: "radial-gradient(at 10% 15%,#e7eeea 0,transparent 48%),radial-gradient(at 88% 18%,#e9edf3 0,transparent 46%),radial-gradient(at 72% 88%,#e5eeec 0,transparent 52%),linear-gradient(135deg,#f4f6f4,#e9edec)" },
		{ id: "midnight", name: "夜幕",
		  value: "radial-gradient(at 18% 16%,#273842 0,transparent 50%),radial-gradient(at 82% 82%,#1b3338 0,transparent 52%),linear-gradient(135deg,#10181c,#1b2428)" },
		{ id: "sky", name: "雾蓝",
		  value: "radial-gradient(at 78% 12%,#dce7eb 0,transparent 48%),linear-gradient(160deg,#e8eff0,#d7e2e4 58%,#eff2f1)" },
		{ id: "sunset", name: "陶土",
		  value: "radial-gradient(at 16% 88%,#dec9bd 0,transparent 50%),linear-gradient(160deg,#eee4dd,#dfcfc4 56%,#f1ebe6)" },
		{ id: "grape", name: "灰紫",
		  value: "radial-gradient(at 82% 14%,#d8d2e0 0,transparent 48%),linear-gradient(160deg,#ebe9ee,#d8d4de 58%,#e6e5e9)" },
		{ id: "mint", name: "苔藓",
		  value: "radial-gradient(at 18% 20%,#dbe7dd 0,transparent 52%),linear-gradient(160deg,#edf2ed,#d8e2da 58%,#e8efea)" },
		{ id: "ocean", name: "深湾",
		  value: "radial-gradient(at 84% 10%,#315966 0,transparent 48%),linear-gradient(160deg,#172a30,#29424a 58%,#20363c)" },
		{ id: "sand", name: "砂岩",
		  value: "radial-gradient(at 14% 14%,#eee4d5 0,transparent 48%),linear-gradient(160deg,#e5d8c6,#cdbca8 58%,#e6ddd1)" },
		{ id: "graphite", name: "石墨",
		  value: "radial-gradient(at 78% 12%,#41494a 0,transparent 46%),linear-gradient(160deg,#2b3031,#171b1c)" }
	];
	/* Presets used to be stored as their complete CSS value. Keep existing
	   installations on the matching new ambient preset after an upgrade. */
	var LEGACY_WALLPAPERS = {
		"radial-gradient(at 12% 18%,#e9efff 0,transparent 55%),radial-gradient(at 86% 12%,#ffe7f1 0,transparent 50%),radial-gradient(at 78% 86%,#e4fbff 0,transparent 52%),radial-gradient(at 22% 82%,#efe9ff 0,transparent 55%),linear-gradient(135deg,#f5f7fb,#eef1f8)": WALLPAPERS[1].value,
		"radial-gradient(at 20% 20%,#26365f 0,transparent 55%),radial-gradient(at 82% 26%,#3d2360 0,transparent 52%),radial-gradient(at 78% 88%,#0e3340 0,transparent 50%),linear-gradient(135deg,#0b0d14,#151a2c)": WALLPAPERS[2].value,
		"linear-gradient(160deg,#9ec9ff,#d7e9ff 55%,#eef5ff)": WALLPAPERS[3].value,
		"linear-gradient(160deg,#ff9a8b 0,#ff6a88 48%,#ff99ac 100%)": WALLPAPERS[4].value,
		"linear-gradient(160deg,#6d6cff,#9a6bff 50%,#d18bff)": WALLPAPERS[5].value,
		"radial-gradient(at 18% 20%,#c6ffe6 0,transparent 60%),linear-gradient(160deg,#9ff5cf,#c8ffe6 55%,#e6fff4)": WALLPAPERS[6].value,
		"linear-gradient(160deg,#1a5276 0,#2193b0 50%,#6dd5ed 100%)": WALLPAPERS[7].value,
		"linear-gradient(160deg,#f6d365 0,#fda085 100%)": WALLPAPERS[8].value,
		"linear-gradient(160deg,#3a3a3f,#1c1c20)": WALLPAPERS[9].value
	};
	function migrateWallpaper(v) {
		var migrated = Object.prototype.hasOwnProperty.call(LEGACY_WALLPAPERS, v) && LEGACY_WALLPAPERS[v];
		if (migrated) { lsSet(KEY.wallpaper, migrated); return migrated; }
		return v;
	}

	var WIDTHS = [["760px", "极窄"], ["1040px", "窄"], ["1320px", "标准"], ["1600px", "宽"], ["100%", "全宽"]];
	var DEFAULT_WIDTH = "1040px";
	var WPFITS = [["cover", "填充"], ["contain", "适应"], ["stretch", "拉伸"], ["tile", "平铺"], ["center", "居中"]];
	var DEFAULT_FIT = "cover";

	var mq = window.matchMedia("(prefers-color-scheme: dark)");
	function isDark() { return root.getAttribute("data-darkmode") === "true"; }

	/* ---- apply state to the DOM ----------------------------------------- */
	function isGlobal() { return lsGet(KEY.themeGlobal, "1") === "1"; }   /* 全局着色 default ON */

	function applyAppearance(mode) {
		mode = root.getAttribute("data-force-appearance") || mode;
		var dark = mode === "dark" ? true : mode === "light" ? false : mq.matches;
		root.setAttribute("data-darkmode", dark ? "true" : "false");
		root.setAttribute("data-appearance", mode);
		var seed = lsGet(KEY.accent, "");
		applyTheme(seed, isGlobal());   /* re-tone for the new mode */
	}
	function onSystemChange() { if (lsGet(KEY.appearance, "auto") === "auto") applyAppearance("auto"); }
	try { mq.addEventListener("change", onSystemChange); } catch (e) { try { mq.addListener(onSystemChange); } catch (e2) {} }

	var ACCENT_VARS = ["--ob-accent", "--ob-accent-rgb", "--ob-accent-press", "--ob-accent-soft", "--ob-on-accent"];
	var SURFACE_VARS = ["--ob-bg", "--ob-card", "--ob-card-2", "--ob-card-strong", "--ob-bar", "--ob-elevated",
		"--ob-hairline", "--ob-hairline-strong", "--ob-fill", "--ob-fill-hover", "--ob-text", "--ob-text-2", "--ob-text-3"];
	function applyTheme(seed, global) {
		if (!seed) { ACCENT_VARS.concat(SURFACE_VARS).forEach(function (p) { root.style.removeProperty(p); }); return; }
		var v = obScheme(seed, isDark(), global);
		if (!v) return;
		ACCENT_VARS.forEach(function (p) { if (v[p] != null) root.style.setProperty(p, v[p]); });
		if (global) SURFACE_VARS.forEach(function (p) { if (v[p] != null) root.style.setProperty(p, v[p]); });
		else SURFACE_VARS.forEach(function (p) { root.style.removeProperty(p); });
	}
	function applyWallpaper(v) {
		if (v) { root.style.setProperty("--ob-wallpaper", v); root.setAttribute("data-has-wallpaper", ""); }
		else { root.style.removeProperty("--ob-wallpaper"); root.removeAttribute("data-has-wallpaper"); }
	}
	function applyBlur(px) { root.style.setProperty("--ob-wallpaper-blur", (px || 0) + "px"); }
	function applyDim(v) { root.style.setProperty("--ob-wallpaper-dim", v || 0); }
	/* Wallpaper fit: maps a key to background-size + background-repeat. */
	var WP_FIT = {
		cover:   { size: "cover",      repeat: "no-repeat" },   /* 填充 */
		contain: { size: "contain",    repeat: "no-repeat" },   /* 适应 */
		stretch: { size: "100% 100%",  repeat: "no-repeat" },   /* 拉伸 */
		tile:    { size: "auto",       repeat: "repeat" },      /* 平铺 */
		center:  { size: "auto",       repeat: "no-repeat" }    /* 居中 */
	};
	function applyWpFit(key) {
		var f = WP_FIT[key];
		if (!f) { root.style.removeProperty("--ob-wallpaper-size"); root.style.removeProperty("--ob-wallpaper-repeat"); return; }
		root.style.setProperty("--ob-wallpaper-size", f.size);
		root.style.setProperty("--ob-wallpaper-repeat", f.repeat);
	}
	function applyWidth(v) { if (v) root.style.setProperty("--ob-content-width", v); else root.style.removeProperty("--ob-content-width"); }
	function applyToggle(attr, on) { if (on) root.setAttribute(attr, ""); else root.removeAttribute(attr); }

	function applySettings() {
		applyAppearance(lsGet(KEY.appearance, "auto"));
		applyWallpaper(migrateWallpaper(lsGet(KEY.wallpaper, "")));
		applyBlur(lsGet(KEY.blur, "0"));
		applyDim(lsGet(KEY.dim, "0"));
		applyWidth(lsGet(KEY.width, DEFAULT_WIDTH));
		applyWpFit(lsGet(KEY.wpfit, DEFAULT_FIT));
		applyToggle("data-reduce-transparency", lsGet(KEY.reduceTransparency, "0") === "1");
		applyToggle("data-reduce-motion", lsGet(KEY.reduceMotion, "0") === "1");
		applyToggle("data-sidebar-collapsed", lsGet(KEY.sidebar, "0") === "1");
	}

	/* Validate the entire backup before changing any stored preference. */
	function validSettings(data) {
		if (!data || typeof data !== "object" || Array.isArray(data)) return false;
		return Object.keys(data).every(function (k) {
			var v = data[k];
			if (typeof v !== "string") return false;
			switch (k) {
			case KEY.appearance: return /^(auto|light|dark)$/.test(v);
			case KEY.width: return WIDTHS.some(function (w) { return w[0] === v; });
			case KEY.wpfit: return WPFITS.some(function (w) { return w[0] === v; });
			case KEY.accent: return !v || !!parseSeed(v);
			case KEY.blur: return /^([0-9]|[1-3][0-9]|40)$/.test(v);
			case KEY.dim: return /^0(?:\.\d+)?$/.test(v) && Number(v) <= 0.7;
			case KEY.wallpaper:
				return !v || WALLPAPERS.some(function (w) { return w.value === v; }) ||
					Object.prototype.hasOwnProperty.call(LEGACY_WALLPAPERS, v) ||
					/^url\("(?:https?:\/\/|data:image\/)[^"\\\r\n]+"\)$/i.test(v);
			case KEY.themeGlobal: case KEY.reduceMotion: case KEY.reduceTransparency: case KEY.sidebar:
				return v === "0" || v === "1";
			default: return false;
			}
		});
	}

	/* ---- wallpaper image re-encoder ------------------------------------- *
	 * Uploads are downscaled + re-encoded so even big PNGs fit the localStorage
	 * budget (the real reason "PNG didn't work" — base64 quota, not format).   */
	var WP_BUDGET = 3.8 * 1024 * 1024;                 /* keep dataURL under ~3.8MB */
	var WP_STEPS = [[2560, 0.82], [2048, 0.80], [1600, 0.78], [1280, 0.74], [1024, 0.70]];
	function canvasSupportsWebp() {
		try {
			var c = document.createElement("canvas"); c.width = c.height = 1;
			return c.toDataURL("image/webp").indexOf("data:image/webp") === 0;
		} catch (e) { return false; }
	}
	function encodeWallpaper(img, mayHaveAlpha) {
		var webp = mayHaveAlpha && canvasSupportsWebp();
		var mime = webp ? "image/webp" : (mayHaveAlpha ? "image/png" : "image/jpeg");
		var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
		if (!iw || !ih) return "";
		for (var i = 0; i < WP_STEPS.length; i++) {
			var maxSide = WP_STEPS[i][0], q = WP_STEPS[i][1];
			var scale = Math.min(1, maxSide / Math.max(iw, ih));
			var w = Math.max(1, Math.round(iw * scale)), h = Math.max(1, Math.round(ih * scale));
			var canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
			var ctx = canvas.getContext("2d");
			if (!ctx) return "";
			if (mime === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
			ctx.drawImage(img, 0, 0, w, h);
			var url;
			try { url = (mime === "image/png") ? canvas.toDataURL(mime) : canvas.toDataURL(mime, q); }
			catch (e) { return ""; }
			if (url && url.length <= WP_BUDGET) return url;
		}
		return "";
	}

	/* ---- icons ---------------------------------------------------------- */
	var ICON_FAB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="7" r="2.2"/><circle cx="16" cy="17" r="2.2"/><line x1="3" y1="7" x2="6" y2="7"/><line x1="10" y1="7" x2="21" y2="7"/><line x1="3" y1="17" x2="14" y2="17"/><line x1="18" y1="17" x2="21" y2="17"/></svg>';

	/*! Lucide v1.94.0, https://lucide.dev
	 * ISC License
	 *
	 * Copyright (c) 2026 Lucide Icons and Contributors
	 *
	 * Permission to use, copy, modify, and/or distribute this software for any
	 * purpose with or without fee is hereby granted, provided that the above
	 * copyright notice and this permission notice appear in all copies.
	 *
	 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
	 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
	 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
	 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
	 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
	 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
	 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
	 *
	 * ---
	 *
	 * The following icons are derived from Feather: chevron-down, log-out, menu, search, x.
	 *
	 * The MIT License (MIT) (for the icons listed above)
	 *
	 * Copyright (c) 2013-present Cole Bemis
	 *
	 * Permission is hereby granted, free of charge, to any person obtaining a copy
	 * of this software and associated documentation files (the "Software"), to deal
	 * in the Software without restriction, including without limitation the rights
	 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
	 * copies of the Software, and to permit persons to whom the Software is
	 * furnished to do so, subject to the following conditions:
	 *
	 * The above copyright notice and this permission notice shall be included in all
	 * copies or substantial portions of the Software.
	 *
	 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
	 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
	 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
	 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
	 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
	 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
	 * SOFTWARE.
	 */
	var ICONS = {
		search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		panel: '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" />',
		menu: '<path d="M4 5h16" /><path d="M4 12h16" /><path d="M4 19h16" />',
		close: '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
		status: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />',
		system: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />',
		network: '<rect x="16" y="16" width="6" height="6" rx="1" /><rect x="2" y="16" width="6" height="6" rx="1" /><rect x="9" y="2" width="6" height="6" rx="1" /><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /><path d="M12 12V8" />',
		services: '<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" /><rect x="14" y="2" width="8" height="8" rx="1" />',
		logout: '<path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />',
		statistics: '<path d="M12 16v5" /><path d="M16 14.639V21" /><path d="M20 10.656V21" /><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" /><path d="M4 18.463V21" /><path d="M8 14.656V21" />',
		vpn: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />',
		other: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
		chevron: '<path d="m6 9 6 6 6-6" />'
	};

	function icon(key) {
		var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("aria-hidden", "true");
		svg.setAttribute("class", "ob-icon");
		svg.innerHTML = Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : ICONS.other;
		return svg;
	}

	function closeButton(dialog) {
		var button = el("button", { "class": "ob-panel-close", type: "button", "aria-label": "关闭" }, [icon("close")]);
		button.addEventListener("click", function () { dialog.close(); });
		return button;
	}

	/* Modal dialogs provide focus containment, Escape and focus restoration.
	   Only dismiss a backdrop click if the gesture also started outside. */
	function bindDialog(dialog, onClose) {
		function outside(event) {
			var r = dialog.getBoundingClientRect();
			return event.clientX < r.left || event.clientX > r.right ||
				event.clientY < r.top || event.clientY > r.bottom;
		}
		var backdrop = false;
		dialog.addEventListener("pointerdown", function (e) { backdrop = outside(e); });
		dialog.addEventListener("click", function (e) {
			if (backdrop && e.target === dialog && outside(e)) dialog.close();
			backdrop = false;
		});
		dialog.addEventListener("close", function () {
			if (!dialog.open) onClose();
		});
	}

	/* ---- build helpers -------------------------------------------------- */
	function el(tag, attrs, children) {
		var n = document.createElement(tag);
		if (attrs) for (var k in attrs) {
			if (k === "html") n.innerHTML = attrs[k];
			else if (k === "text") n.textContent = attrs[k];
			else if (k === "style") n.setAttribute("style", attrs[k]);
			else n.setAttribute(k, attrs[k]);
		}
		(children || []).forEach(function (c) { if (c) n.appendChild(c); });
		return n;
	}
	function group(label, body) {
		var g = el("div", { "class": "ob-group" });
		if (label) g.appendChild(el("div", { "class": "ob-group-label", text: label }));
		body.forEach(function (b) { g.appendChild(b); });
		return g;
	}
	function segment(items, onPick) {
		var seg = el("div", { "class": "ob-seg", role: "group" });
		var btns = Object.create(null);
		items.forEach(function (it) {
			var b = el("button", { type: "button", text: it[1], "aria-pressed": "false" });
			b.addEventListener("click", function () { onPick(it[0]); });
			btns[it[0]] = b;
			seg.appendChild(b);
		});
		return { seg: seg, reflect: function (k) { for (var x in btns) btns[x].setAttribute("aria-pressed", x === k ? "true" : "false"); } };
	}

	/* ---- build the Settings panel --------------------------------------- */
	function build() {
		if (document.getElementById("ob-fab")) return;

		var fab = el("button", { id: "ob-fab", type: "button", "aria-label": "主题设置", title: "主题设置",
			"aria-controls": "ob-panel", "aria-expanded": "false", html: ICON_FAB });
		var panel = el("dialog", { id: "ob-panel", "aria-label": "主题设置" });
		bindDialog(panel, function () { fab.setAttribute("aria-expanded", "false"); });
		panel.appendChild(el("div", { "class": "ob-panel-head" }, [
			el("div", { "class": "ob-panel-title", text: "主题设置" }),
			closeButton(panel)
		]));

		var body = el("div", { "class": "ob-panel-body" });
		panel.appendChild(body);

		/* --- Appearance --- */
		var appSeg = segment([["auto", "自动"], ["light", "浅色"], ["dark", "深色"]], function (m) { setAppearance(m); });
		if (!root.hasAttribute("data-force-appearance")) body.appendChild(group("外观", [appSeg.seg]));

		/* --- Accent (Material You) --- */
		var swatches = el("div", { "class": "ob-swatches" });
		var swatchEls = Object.create(null);
		ACCENTS.forEach(function (a) {
			var isMono = !a.value;
			/* Keep the neutral preset a complete, solid swatch like the other
			   colours. The former diagonal black/white split read as a clipped
			   half-circle in the compact control panel. */
			var bg = isMono ? "#1d1d1f" : a.value;
			var ring = isMono ? "var(--ob-text-3)" : a.value;
			var s = el("button", { type: "button", "class": "ob-swatch", title: a.name, "aria-label": a.name, "aria-pressed": "false",
				style: "background:" + bg + ";color:" + ring });
			s.addEventListener("click", function () { setAccent(a.value); });
			swatchEls[a.value || "mono"] = s;
			swatches.appendChild(s);
		});
		var colorInput = el("input", { type: "color", value: "#3b6ef0", "aria-label": "自定义主题色" });
		var custom = el("label", { "class": "ob-swatch ob-swatch-custom", title: "自定义", html: "+" }, [colorInput]);
		colorInput.addEventListener("input", function () { setAccent(colorInput.value); });
		swatches.appendChild(custom);
		var globalSw = switchRow("全局着色 · 背景 / 容器 / 标签栏一起变色", function (on) { setGlobal(on); });
		body.appendChild(group("主题色 · Material You", [swatches, globalSw.row]));

		/* --- Wallpaper --- */
		var grid = el("div", { "class": "ob-wp-grid" });
		var wpEls = Object.create(null);
		WALLPAPERS.forEach(function (w) {
			var t = el("button", { type: "button", "class": "ob-wp", title: w.name, "aria-label": w.name, "aria-pressed": "false",
				style: "background-image:" + (w.thumb || w.value) });
			t.addEventListener("click", function () { setWallpaper(w.value); });
			wpEls[w.value || "auto"] = t;
			grid.appendChild(t);
		});
		var urlField = el("input", { type: "url", "aria-label": "壁纸链接", "class": "ob-field", placeholder: "粘贴图片链接 (https://…)" });
		var urlBtn = el("button", { type: "button", "class": "ob-btn ob-btn-accent", text: "应用" });
		urlBtn.addEventListener("click", function () {
			var u = urlField.value.trim();
			if (!/^https?:\/\//i.test(u) || !urlField.checkValidity()) {
				uploadHint.textContent = "请输入有效的 HTTP 或 HTTPS 图片链接。";
				return;
			}
			try {
				setWallpaper('url("' + new URL(u).href + '")');
			} catch (e) {
				uploadHint.textContent = "图片链接无效。";
			}
		});
		urlField.addEventListener("keydown", function (e) { if (e.key === "Enter") urlBtn.click(); });

		var fileInput = el("input", { type: "file", accept: "image/*", style: "display:none" });
		var uploadBtn = el("button", { type: "button", "class": "ob-btn", text: "上传图片" });
		uploadBtn.addEventListener("click", function () { fileInput.click(); });
		var uploadHint = el("div", { "class": "ob-hint", role: "status" });
		fileInput.addEventListener("change", function () {
			var f = fileInput.files && fileInput.files[0];
			fileInput.value = "";                 /* allow re-picking the same file */
			if (!f) return;
			if (!/^image\//.test(f.type || "")) { uploadHint.textContent = "请选择图片文件。"; return; }
			if (f.size > 25 * 1024 * 1024) { uploadHint.textContent = "图片过大，请选择小于 25MB 的图片。"; return; }
			uploadHint.textContent = "正在处理图片…";
			var mayHaveAlpha = !/jpe?g$/i.test(f.type || "");
			var r = new FileReader();
			r.onload = function () {
				var img = new Image();
				img.onload = function () {
					var url = encodeWallpaper(img, mayHaveAlpha);
					if (!url) { uploadHint.textContent = "图片太大，无法保存（受浏览器本地存储限制），请改用图片链接。"; return; }
					var css = 'url("' + url + '")';
					if (setWallpaper(css)) uploadHint.textContent = "已设置自定义壁纸。";
				};
				img.onerror = function () { uploadHint.textContent = "无法解码该图片。"; };
				img.src = r.result;
			};
			r.onerror = function () { uploadHint.textContent = "读取图片失败。"; };
			r.readAsDataURL(f);
		});
		var fitSeg = segment(WPFITS, function (k) { setWpFit(k); });
		body.appendChild(group("壁纸", [
			grid,
			el("div", { "class": "ob-wp-actions" }, [urlField, urlBtn]),
			el("div", { "class": "ob-wp-actions" }, [uploadBtn, fileInput]),
			uploadHint,
			el("div", { "class": "ob-group-label", style: "margin-top:4px", text: "适应方式" }),
			fitSeg.seg
		]));

		/* --- Blur & Dim --- */
		var blurRange = el("input", { type: "range", "aria-label": "模糊", "class": "ob-range", min: "0", max: "40", step: "1" });
		var blurVal = el("span", { "class": "ob-range-val" });
		blurRange.addEventListener("input", function () { setBlur(blurRange.value, blurVal); });
		var dimRange = el("input", { type: "range", "aria-label": "暗化", "class": "ob-range", min: "0", max: "70", step: "1" });
		var dimVal = el("span", { "class": "ob-range-val" });
		dimRange.addEventListener("input", function () { setDim(dimRange.value, dimVal); });
		body.appendChild(group("壁纸调整", [
			el("div", { "class": "ob-slider-row" }, [el("label", { text: "模糊" }), blurRange, blurVal]),
			el("div", { "class": "ob-slider-row" }, [el("label", { text: "暗化" }), dimRange, dimVal])
		]));

		/* --- Content width --- */
		var widthSeg = segment(WIDTHS, function (w) { setWidth(w); });
		body.appendChild(group("内容宽度", [widthSeg.seg]));

		/* --- Accessibility toggles --- */
		var rt = switchRow("减少透明度", function (on) {
			applyToggle("data-reduce-transparency", on); lsSet(KEY.reduceTransparency, on ? "1" : "0");
		});
		var rm = switchRow("减少动效", function (on) {
			applyToggle("data-reduce-motion", on); lsSet(KEY.reduceMotion, on ? "1" : "0");
		});
		body.appendChild(group("辅助功能", [rt.row, rm.row]));

		/* --- Backup & Restore --- */
		var exportBtn = el("button", { type: "button", "class": "ob-btn ob-btn-accent", text: "导出设置" });
		var importFileInput = el("input", { type: "file", accept: "application/json", style: "display:none" });
		var importBtn = el("button", { type: "button", "class": "ob-btn", text: "导入设置" });
		var backupHint = el("div", { "class": "ob-hint", role: "status", style: "margin-top:6px" });
		exportBtn.addEventListener("click", function () {
			var data = {};
			for (var k in KEY) {
				var val = lsGet(KEY[k], null);
				if (val !== null) data[KEY[k]] = val;
			}
			try {
				var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
				var url = URL.createObjectURL(blob);
				var a = el("a", { href: url, download: "obsidian-settings.json" });
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				URL.revokeObjectURL(url);
				backupHint.textContent = "设置已成功导出。";
			} catch (e) {
				backupHint.textContent = "导出失败: " + e.message;
			}
		});
		importBtn.addEventListener("click", function () { importFileInput.click(); });
		importFileInput.addEventListener("change", function () {
			var f = importFileInput.files && importFileInput.files[0];
			importFileInput.value = "";
			if (!f) return;
			var r = new FileReader();
			r.onload = function () {
				try {
					var data = JSON.parse(r.result);
					if (!validSettings(data)) throw new Error("Invalid settings");
					var previous = {};
					Object.values(KEY).forEach(function (key) { previous[key] = lsGet(key, null); });
					if (!Object.values(KEY).every(function (key) {
						return lsSet(key, data[key] === undefined ? null : data[key]);
					})) {
						Object.values(KEY).forEach(function (key) { lsSet(key, previous[key]); });
						backupHint.textContent = "本地存储空间不足，未导入设置。";
						return;
					}
					applySettings();
					hydrate();
					backupHint.textContent = "设置已成功导入！";
				} catch (e) {
					backupHint.textContent = "导入失败，文件格式不正确。";
				}
			};
			r.onerror = function () {
				backupHint.textContent = "读取文件失败。";
			};
			r.readAsText(f);
		});
		var backupRow = el("div", { "class": "ob-wp-actions" }, [exportBtn, importBtn, importFileInput]);
		body.appendChild(group("配置备份", [backupRow, backupHint]));

		/* --- About --- */
		var ver = el("div", { "class": "ob-about-ver", text: "Obsidian 主题 · v" + VERSION });
		var gh = el("a", { "class": "ob-about-link", href: GITHUB, target: "_blank", rel: "noreferrer", text: "GitHub 仓库 ↗" });
		body.appendChild(group("关于", [ver, gh]));

		/* --- Reset --- */
		var resetBtn = el("button", { type: "button", "class": "ob-btn", text: "恢复默认" });
		resetBtn.addEventListener("click", resetAll);
		body.appendChild(el("div", { "class": "ob-panel-foot" }, [resetBtn]));

		document.querySelector("body > header").appendChild(fab);
		document.body.appendChild(panel);

		/* ---- reflect helpers ---- */
		function reflectAccent(val) {
			for (var k in swatchEls) swatchEls[k].setAttribute("aria-pressed", "false");
			var key = val || "mono";
			if (swatchEls[key]) swatchEls[key].setAttribute("aria-pressed", "true");
			custom.classList.toggle("ob-selected", !swatchEls[key]);
			if (val && /^#([0-9a-f]{6})$/i.test(val)) colorInput.value = val;
		}
		function reflectWallpaper(val) {
			for (var k in wpEls) wpEls[k].setAttribute("aria-pressed", "false");
			var key = val || "auto";
			if (wpEls[key]) wpEls[key].setAttribute("aria-pressed", "true");
		}

		/* ---- setters ---- */
		function setAppearance(mode) { applyAppearance(mode); lsSet(KEY.appearance, mode); appSeg.reflect(mode); }
		function setAccent(val) { applyTheme(val, isGlobal()); lsSet(KEY.accent, val || null); reflectAccent(val); }
		function setGlobal(on) { lsSet(KEY.themeGlobal, on ? "1" : "0"); applyTheme(lsGet(KEY.accent, ""), on); }
		function setWallpaper(val) {
			if (!lsSet(KEY.wallpaper, val || null)) {
				uploadHint.textContent = "本地存储空间不足或不可用，未更改壁纸。";
				return false;
			}
			uploadHint.textContent = "";
			applyWallpaper(val);
			reflectWallpaper(val);
			return true;
		}
		function setBlur(px, label) { applyBlur(px); lsSet(KEY.blur, String(px)); if (label) label.textContent = px + "px"; }
		function setDim(v, label) { var f = (v / 100).toFixed(2); applyDim(f); lsSet(KEY.dim, f); if (label) label.textContent = v + "%"; }
		function setWidth(v) { applyWidth(v); lsSet(KEY.width, v); widthSeg.reflect(v); }
		function setWpFit(k) { applyWpFit(k); lsSet(KEY.wpfit, k); fitSeg.reflect(k); }

		function resetAll() {
			for (var k in KEY) lsSet(KEY[k], null);
			applySettings();
			uploadHint.textContent = "";
			backupHint.textContent = "";
			urlField.value = "";
			hydrate();
		}

		fab.addEventListener("click", function () {
			panel.showModal();
			fab.setAttribute("aria-expanded", "true");
		});

		/* ---- hydrate UI from stored state ---- */
		function hydrate() {
			appSeg.reflect(lsGet(KEY.appearance, "auto"));
			reflectAccent(lsGet(KEY.accent, ""));
			reflectWallpaper(lsGet(KEY.wallpaper, ""));
			document.dispatchEvent(new Event("obsidian-settings-change"));
			var blur = parseInt(lsGet(KEY.blur, "0"), 10) || 0; blurRange.value = blur; blurVal.textContent = blur + "px";
			var dim = Math.round((parseFloat(lsGet(KEY.dim, "0")) || 0) * 100); dimRange.value = dim; dimVal.textContent = dim + "%";
			widthSeg.reflect(lsGet(KEY.width, DEFAULT_WIDTH));
			fitSeg.reflect(lsGet(KEY.wpfit, DEFAULT_FIT));
			globalSw.set(lsGet(KEY.themeGlobal, "1") === "1");
			rt.set(lsGet(KEY.reduceTransparency, "0") === "1");
			rm.set(lsGet(KEY.reduceMotion, "0") === "1");
		}
		hydrate();
	}

	/* small iOS switch builder */
	function switchRow(label, onChange) {
		var input = el("input", { type: "checkbox", "aria-label": label });
		var track = el("span", { "class": "ob-switch-track" });
		var sw = el("label", { "class": "ob-switch" }, [input, track]);
		input.addEventListener("change", function () { onChange(input.checked); });
		var row = el("div", { "class": "ob-switch-row" }, [el("span", { text: label }), sw]);
		return { row: row, set: function (on) { input.checked = !!on; } };
	}

	/* The desktop sidebar and phone drawer share one list and one expansion state. */
	function setupNavigation() {
		var menu = document.getElementById("topmenu");
		var sidebar = document.getElementById("ob-sidebar");
		var header = document.querySelector("body > header");
		if (!menu || !sidebar || !header) return;
		if (!menu.children.length) {
			menu.addEventListener("obsidian-menu-ready", setupNavigation, { once: true });
			return;
		}

		var compact = window.matchMedia("(max-width: 920px), (max-width: 1024px) and (max-height: 500px)");
		var toggle = el("button", { id: "ob-nav-toggle", type: "button", "aria-controls": "ob-sidebar" });
		var current = el("span", { "class": "ob-current" });
		header.prepend(toggle);
		header.querySelector(".brand").after(current);

		var name = sidebar.getAttribute("aria-label");
		var drawer = el("dialog", { id: "ob-drawer", "aria-label": name });
		var dismiss = closeButton(drawer);
		// Keep the on-screen keyboard closed until the search field is tapped.
		dismiss.setAttribute("autofocus", "");
		var search = el("input", { type: "search", placeholder: "搜索菜单", "aria-label": "搜索菜单",
			autocomplete: "off", spellcheck: "false", "aria-controls": "topmenu" });
		var empty = el("div", { "class": "ob-nav-empty", role: "status", hidden: "", text: "未找到匹配的菜单" });
		drawer.appendChild(el("div", { "class": "ob-panel-head" }, [
			el("label", { "class": "ob-nav-search" }, [icon("search"), search]), dismiss
		]));
		drawer.appendChild(empty);
		sidebar.after(drawer);

		var groups = menu.querySelectorAll(":scope > li > button");
		var beforeSearch;
		function filterMenu() {
			var query = search.value.trim().toLowerCase();
			// undefined means no filter. null means the user had closed every group.
			if (!query && beforeSearch === undefined) return;
			if (beforeSearch === undefined)
				beforeSearch = menu.querySelector('button[aria-expanded="true"]');

			var found = false;
			Array.from(menu.children).forEach(function (item) {
				var control = item.firstElementChild;
				var match = control.textContent.toLowerCase().includes(query);
				var visible = match;
				item.querySelectorAll("ul > li").forEach(function (row) {
					row.hidden = !match && !row.textContent.toLowerCase().includes(query);
					if (!row.hidden) visible = true;
				});
				item.hidden = !visible;
				if (visible) found = true;
			});
			empty.hidden = found;
			expand(query ? null : beforeSearch, false, !!query);
			if (!query) beforeSearch = undefined;
			sidebar.scrollTop = 0;
		}
		function clearSearch() {
			search.value = "";
			if (beforeSearch !== undefined) filterMenu();
		}
		search.addEventListener("input", filterMenu);
		// Keep the results in place during the exit, then reset on next open.
		bindDialog(drawer, renderSidebar);

		var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
		function expand(group, animate, matches) {
			var motion = animate && !reducedMotion.matches && !root.hasAttribute("data-reduce-motion");
			groups.forEach(function (button) {
				var list = button.nextElementSibling;
				var open = matches ? !button.parentElement.hidden : button === group;
				if (button.getAttribute("aria-expanded") === String(open)) return;

				// Retarget from the current frame, not the previous destination.
				var start = motion && { height: list.getBoundingClientRect().height + "px", opacity: getComputedStyle(list).opacity };
				list.getAnimations().forEach(function (animation) { animation.cancel(); });
				button.setAttribute("aria-expanded", String(open));
				list.hidden = list.inert = !open;
				if (motion) {
					list.animate([start, { height: (open ? list.scrollHeight : 0) + "px", opacity: open ? 1 : 0 }],
						{ duration: 300, easing: getComputedStyle(root).getPropertyValue("--ob-spring").trim() });
				}
			});
		}
		function reflectPage() {
			var item = menu.querySelector(":scope > li.active");
			var link = menu.querySelector("li.active > a");
			current.textContent = link ? link.textContent : "";
			expand(item && item.querySelector("button"));
		}

		menu.querySelectorAll(":scope > li").forEach(function (item, index) {
			var control = item.firstElementChild;
			control.prepend(icon(item.dataset.section));
			if (control.tagName !== "BUTTON") return;
			var list = control.nextElementSibling;
			list.id = "ob-group-" + index;
			control.setAttribute("aria-controls", list.id);
			control.appendChild(icon("chevron"));
			control.addEventListener("click", function () {
				var filtering = beforeSearch !== undefined;
				clearSearch();
				expand(filtering || list.hidden ? control : null, true);
				control.scrollIntoView({ block: "nearest" });
			});
		});
		reflectPage();
		menu.addEventListener("obsidian-page-change", function () {
			if (drawer.open) drawer.close();
			clearSearch();
			reflectPage();
		});
		menu.addEventListener("click", function (event) {
			if (drawer.open && event.target.closest("a")) drawer.close();
		});
		menu.addEventListener("keydown", function (event) {
			if (event.key !== "Escape" || drawer.open) return;
			var button = menu.querySelector('button[aria-expanded="true"]');
			if (button) { expand(null, true); button.focus(); }
		});

		function renderSidebar() {
			var collapsed = root.hasAttribute("data-sidebar-collapsed");
			// A queued dialog close may be the first notification of a resize.
			if (compact.matches && sidebar.parentNode !== drawer) drawer.appendChild(sidebar);
			if (!compact.matches && sidebar.parentNode === drawer) drawer.before(sidebar);
			document.body.classList.toggle("ob-desktop-nav", !compact.matches);
			sidebar.inert = !compact.matches && collapsed;
			toggle.setAttribute("aria-controls", compact.matches ? drawer.id : sidebar.id);
			toggle.setAttribute("aria-haspopup", compact.matches ? "dialog" : "false");
			toggle.setAttribute("aria-expanded", String(compact.matches ? drawer.open : !collapsed));
			toggle.title = compact.matches ? name : collapsed ? "展开侧栏" : "收起侧栏";
			toggle.setAttribute("aria-label", toggle.title);
			toggle.replaceChildren(icon(compact.matches ? "menu" : "panel"));
		}
		function changeLayout() {
			document.body.classList.remove("ob-nav-motion");
			if (drawer.open) drawer.close();
			clearSearch();
			renderSidebar();
		}
		toggle.addEventListener("click", function () {
			if (compact.matches) {
				clearSearch();
				drawer.showModal();
				toggle.setAttribute("aria-expanded", "true");
				return;
			}
			document.body.classList.add("ob-nav-motion");
			var collapsed = root.toggleAttribute("data-sidebar-collapsed");
			lsSet(KEY.sidebar, collapsed ? "1" : null);
			renderSidebar();
		});
		document.addEventListener("obsidian-settings-change", renderSidebar);
		compact.addEventListener("change", changeLayout);
		changeLayout();
	}

	/* LuCI appends #modal_overlay after the theme loads. Unlike the theme's
	   native dialogs it is a div, so Tab can otherwise reach the page behind it.
	   Leave Escape, saving and stacked editor navigation to LuCI. */
	function setupLuCIOverlays() {
		/* createHandlerFn can disable a trigger before showModal(), then disable
		   Dismiss before hideModal(). Neither focusout alone identifies a close. */
		var lastControl = null;
		var closeObserver = new MutationObserver(function () {
			if (document.body.classList.contains("modal-overlay-active")) return;
			closeObserver.disconnect();
			var previous = lastControl;
			lastControl = null;
			requestAnimationFrame(function () {
				if (previous && previous.isConnected && !document.body.classList.contains("modal-overlay-active") &&
				    (document.activeElement === document.body || document.activeElement.closest("#modal_overlay")))
					previous.focus({ preventScroll: true });
			});
		});
		document.addEventListener("focusin", function (event) {
			if (event.target.id === "modal_overlay") {
				closeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
			}
			else if (!document.body.classList.contains("modal-overlay-active")) {
				lastControl = event.target;
			}
		});
		document.addEventListener("keydown", function (event) {
			if (event.key !== "Tab" || event.defaultPrevented) return;
			var overlay = event.target.closest("body.modal-overlay-active > #modal_overlay");
			if (!overlay) return;
			var controls = Array.from(overlay.querySelectorAll(
				'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]'
			)).filter(function (item) {
				return item.tabIndex >= 0 && !item.matches(":disabled") && !item.closest("[inert]") &&
					item.getClientRects().length && getComputedStyle(item).visibility === "visible";
			});
			var first = controls[0], last = controls[controls.length - 1];
			if (!first || event.target === overlay || event.target === (event.shiftKey ? first : last)) {
				event.preventDefault();
				((event.shiftKey ? last : first) || overlay).focus();
			}
		});

		/* The validation tooltip is attached to body, even inside a dialog.
		   LuCI aligns it to the field's left edge, which may be off to the right
		   of a horizontally scrolled table. */
		document.addEventListener("tooltip-open", function (event) {
			var tip = event.target;
			if (!tip.matches("body > .cbi-tooltip")) return;
			var bounds = tip.getBoundingClientRect();
			var left = Math.max(8, Math.min(bounds.left, root.clientWidth - bounds.width - 8));
			tip.style.left = (left + window.scrollX) + "px";
		});
	}

	function init() {
		if (!document.querySelector("body > header")) return;
		build();
		setupNavigation();
		setupLuCIOverlays();
	}

	/* This script loads in the head of both LuCI and the standalone preview. */
	applySettings();
	if (document.readyState === "loading")
		document.addEventListener("DOMContentLoaded", init);
	else
		init();
})();
