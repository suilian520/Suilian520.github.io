/* ==========================================================================
   suilian520 · VER. 01.1 蛀梦 Interactive Engine
   - Arknights-inspired diagonal shutter arrival & chapter wipe transitions
   - Accessible drawer focus-trap & focus-return + Escape / touch dropdowns
   - Hero video play/pause control + visibilitychange tab-pause
   - Canvas 2D fluttering moths with dynamic pointer cursor only on moth hover
   - Click-to-shatter moth easter egg (+1 / rare +3 / combo / 10pt story line)
   - Zero-dependency WebAudio pentatonic music-box synthesizer (♪ toggle)
   - IntersectionObserver pauses offscreen loop; respects prefers-reduced-motion
   ========================================================================== */
(function () {
	'use strict';

	var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ------------------------------------------------------------------
	   1. WebAudio Music-Box Synth (gentle, zero external audio files)
	   ------------------------------------------------------------------ */
	var AudioFX = (function () {
		var ctx = null;
		var enabled = true;
		var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

		function ensure() {
			if (!enabled) return null;
			if (!ctx) {
				var AC = window.AudioContext || window.webkitAudioContext;
				if (!AC) return null;
				ctx = new AC();
			}
			if (ctx.state === 'suspended') {
				ctx.resume().catch(function () {});
			}
			return ctx;
		}

		function chime(combo, isRare) {
			var c = ensure();
			if (!c) return;
			var now = c.currentTime;
			var freq = SCALE[Math.min(combo, SCALE.length - 1)] * (isRare ? 1.25 : 1);

			var osc = c.createOscillator();
			var gain = c.createGain();
			osc.type = isRare ? 'triangle' : 'sine';
			osc.frequency.setValueAtTime(freq, now);
			osc.frequency.exponentialRampToValueAtTime(freq * 1.006, now + 0.32);

			gain.gain.setValueAtTime(0.0001, now);
			gain.gain.linearRampToValueAtTime(isRare ? 0.14 : 0.09, now + 0.012);
			gain.gain.exponentialRampToValueAtTime(0.0001, now + (isRare ? 0.65 : 0.45));

			osc.connect(gain);
			gain.connect(c.destination);
			osc.start(now);
			osc.stop(now + 0.7);

			if (isRare) {
				var harm = c.createOscillator();
				var hGain = c.createGain();
				harm.type = 'sine';
				harm.frequency.setValueAtTime(freq * 1.5, now + 0.05);
				hGain.gain.setValueAtTime(0.0001, now + 0.05);
				hGain.gain.linearRampToValueAtTime(0.06, now + 0.07);
				hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
				harm.connect(hGain);
				hGain.connect(c.destination);
				harm.start(now + 0.05);
				harm.stop(now + 0.7);
			}
		}

		function unlockTick() {
			var c = ensure();
			if (!c) return;
			var now = c.currentTime;
			var osc = c.createOscillator();
			var gain = c.createGain();
			osc.type = 'sine';
			osc.frequency.setValueAtTime(659.25, now);
			gain.gain.setValueAtTime(0.0001, now);
			gain.gain.linearRampToValueAtTime(0.04, now + 0.01);
			gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
			osc.connect(gain);
			gain.connect(c.destination);
			osc.start(now);
			osc.stop(now + 0.24);
		}

		return {
			chime: chime,
			tick: unlockTick,
			isOn: function () { return enabled; },
			toggle: function () {
				enabled = !enabled;
				if (enabled) unlockTick();
				return enabled;
			}
		};
	})();

	/* ------------------------------------------------------------------
	   2. Arknights-inspired Arrival Curtain & Chapter Transition Wipe
	   ------------------------------------------------------------------ */
	function initCurtain() {
		var curtain = document.getElementById('zm-curtain');
		if (!curtain) return;
		if (prefersReduced) {
			curtain.classList.add('is-done');
			return;
		}
		var seen = false;
		try { seen = sessionStorage.getItem('zm_intro_seen') === '1'; } catch (e) {}
		var delay = seen ? 140 : 480;
		try { sessionStorage.setItem('zm_intro_seen', '1'); } catch (e) {}

		setTimeout(function () {
			curtain.classList.add('is-opening');
			setTimeout(function () { curtain.classList.add('is-done'); }, 680);
		}, delay);
	}

	function initChapterWipe() {
		var wipe = document.getElementById('zm-wipe');
		if (!wipe || prefersReduced) return;
		var codeEl = wipe.querySelector('.zm-wipe-code');
		var nameEl = wipe.querySelector('.zm-wipe-name');

		function metaFor(href) {
			if (href.indexOf('moth-eaten-dream') !== -1) return ['概念策划', '蛀梦 · Moth-Eaten Dream'];
			if (href.indexOf('fish-zaoshijie') !== -1) return ['项目案例', '我的鱼会打人 · 造世界版'];
			if (href.indexOf('fish-slap-defense') !== -1) return ['项目案例', '我的鱼会打人 · 像素版'];
			if (href.indexOf('imposter-hero') !== -1) return ['项目案例', '王国发钱啦 · 勇者快出发'];
			if (href.indexOf('chuanwaishan') !== -1) return ['项目案例', '川外山上'];
			if (href.indexOf('play/fish-slap') !== -1) return ['在线试玩', '我的鱼会打人 · 像素版'];
			if (href.indexOf('projects.html') !== -1) return ['作品集', '项目集 · PROJECTS'];
			if (href.indexOf('skills.html') !== -1) return ['能力索引', '能力索引 · SKILLS'];
			return ['VER. 01', 'SUILIAN520'];
		}

		document.addEventListener('click', function (e) {
			var a = e.target.closest('a[href]');
			if (!a) return;
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
			var href = a.getAttribute('href') || '';
			if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 || href.indexOf('http') === 0) return;
			if (href.indexOf('.pdf') !== -1 || a.hasAttribute('download')) return;
			if (a.target === '_blank') return;

			// If link targets an anchor on the current page, let browser smooth-scroll naturally
			try {
				var targetUrl = new URL(href, window.location.href);
				if (targetUrl.origin === window.location.origin && targetUrl.pathname === window.location.pathname && targetUrl.hash) {
					return;
				}
			} catch (err) {}

			e.preventDefault();
			var info = metaFor(href);
			if (codeEl) codeEl.textContent = info[0];
			if (nameEl) nameEl.textContent = info[1];
			wipe.classList.add('is-active');
			setTimeout(function () { window.location.href = href; }, 240);
		});

		window.addEventListener('pageshow', function (ev) {
			if (ev.persisted) wipe.classList.remove('is-active');
		});
	}

	/* ------------------------------------------------------------------
	   3. Topbar scroll state, dropdowns, accessible drawer & sound toggle
	   ------------------------------------------------------------------ */
	function initChrome() {
		var topbar = document.querySelector('.zm-topbar');
		var hasHero = !!document.getElementById('hero');
		if (topbar && hasHero) {
			function onScroll() {
				topbar.classList.toggle('is-scrolled', window.scrollY > 40);
			}
			window.addEventListener('scroll', onScroll, { passive: true });
			onScroll();
		} else if (topbar) {
			topbar.classList.add('is-solid');
		}

		// Sound toggle
		var soundBtn = document.getElementById('zm-sound-toggle');
		if (soundBtn) {
			soundBtn.classList.toggle('is-on', AudioFX.isOn());
			soundBtn.addEventListener('click', function () {
				var on = AudioFX.toggle();
				soundBtn.classList.toggle('is-on', on);
				soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
				soundBtn.setAttribute('aria-label', on ? '静音互动音效' : '开启互动音效');
			});
		}

		// Touch-friendly dropdowns
		document.querySelectorAll('.zm-has-sub > a').forEach(function (a) {
			a.addEventListener('click', function (e) {
				if (window.matchMedia('(hover: none)').matches) {
					var li = a.parentElement;
					if (!li.classList.contains('is-open')) {
						e.preventDefault();
						document.querySelectorAll('.zm-has-sub.is-open').forEach(function (x) {
							if (x !== li) x.classList.remove('is-open');
						});
						li.classList.add('is-open');
					}
				}
			});
		});

		document.addEventListener('click', function (e) {
			if (!e.target.closest('.zm-has-sub')) {
				document.querySelectorAll('.zm-has-sub.is-open').forEach(function (x) { x.classList.remove('is-open'); });
			}
		});

		// Accessible Mobile Drawer (focus management + focus trap + focus return)
		var menuBtn = document.getElementById('zm-menu-btn');
		var drawer = document.getElementById('zm-drawer');
		var closeBtn = document.getElementById('zm-drawer-close');
		var backdrop = document.getElementById('zm-drawer-backdrop');
		var lastFocused = null;

		function getFocusable(root) {
			return Array.prototype.slice.call(
				root.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
			);
		}

		function setDrawer(open) {
			if (!drawer) return;
			var wasOpen = drawer.classList.contains('is-open');
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
			document.body.style.overflow = open ? 'hidden' : '';

			if (open && !wasOpen) {
				lastFocused = document.activeElement;
				if (closeBtn) {
					setTimeout(function () { closeBtn.focus(); }, 30);
				}
			} else if (!open && wasOpen) {
				if (menuBtn) {
					menuBtn.focus();
				} else if (lastFocused && typeof lastFocused.focus === 'function') {
					lastFocused.focus();
				}
			}
		}

		if (menuBtn) menuBtn.addEventListener('click', function () { setDrawer(true); });
		if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false); });
		if (backdrop) backdrop.addEventListener('click', function () { setDrawer(false); });

		if (drawer) {
			drawer.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
				anchor.addEventListener('click', function () { setDrawer(false); });
			});
		}

		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') {
				setDrawer(false);
				document.querySelectorAll('.zm-has-sub.is-open').forEach(function (x) { x.classList.remove('is-open'); });
				return;
			}
			if (e.key === 'Tab' && drawer && drawer.classList.contains('is-open')) {
				var focusables = getFocusable(drawer);
				if (!focusables.length) return;
				var first = focusables[0];
				var last = focusables[focusables.length - 1];
				if (e.shiftKey && document.activeElement === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault();
					first.focus();
				}
			}
		});
	}

	/* ------------------------------------------------------------------
	   4. Scroll Reveal & Auto-Open #archive <details> on hash navigation
	   ------------------------------------------------------------------ */
	function initArchiveHash() {
		var archiveEl = document.getElementById('archive');
		if (!archiveEl || archiveEl.tagName !== 'DETAILS') return;
		function checkHash() {
			if (window.location.hash === '#archive') {
				archiveEl.open = true;
			}
		}
		checkHash();
		window.addEventListener('hashchange', checkHash);
	}

	function initReveal() {
		var items = document.querySelectorAll('.zm-reveal');
		if (!items.length) return;
		if (prefersReduced || !('IntersectionObserver' in window)) {
			items.forEach(function (el) { el.classList.add('is-in'); });
			return;
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-in');
					io.unobserve(entry.target);
				}
			});
		}, { threshold: 0.12 });
		items.forEach(function (el) { io.observe(el); });
	}

	/* ------------------------------------------------------------------
	   5. Hero Parallax + Video Toggle + Canvas 2D Luminous Moths
	   ------------------------------------------------------------------ */
	function initHero() {
		var hero = document.getElementById('hero');
		var stage = document.getElementById('zm-hero-stage');
		var canvas = document.getElementById('zm-moth-canvas');
		var video = document.getElementById('zm-hero-video');
		var videoBtn = document.getElementById('zm-video-toggle');
		if (!hero || !canvas) return;

		var scorePill = document.getElementById('zm-score-pill');
		var scoreVal = document.getElementById('zm-score-val');
		var comboEl = document.getElementById('zm-combo-val');
		var eggToast = document.getElementById('zm-egg-toast');
		var eggClose = document.getElementById('zm-egg-close');

		if (eggClose && eggToast) {
			eggClose.addEventListener('click', function () {
				eggToast.classList.remove('is-visible');
			});
		}

		// Accessible background video play/pause toggle
		var userPaused = prefersReduced;
		var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7V5Zm6.5 0H17v14h-3.5V5Z"/></svg>';
		var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72L19 12 8 5.14Z"/></svg>';

		function syncVideoBtn() {
			if (!videoBtn) return;
			var playing = !userPaused;
			videoBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
			videoBtn.classList.toggle('is-on', !playing);
			videoBtn.setAttribute('aria-pressed', playing ? 'false' : 'true');
			videoBtn.setAttribute('aria-label', playing ? '暂停动态背景' : '播放动态背景');
			videoBtn.setAttribute('title', playing ? '暂停动态背景' : '播放动态背景');
		}

		if (videoBtn && video) {
			syncVideoBtn();
			videoBtn.addEventListener('click', function () {
				userPaused = !userPaused;
				if (userPaused) {
					video.pause();
				} else {
					video.play().catch(function () {});
				}
				syncVideoBtn();
				syncLoop();
			});
		}

		// Subtle mouse parallax on video stage
		var targetPX = 0, targetPY = 0, px = 0, py = 0;
		var isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
		if (!prefersReduced && !isCoarse && stage) {
			hero.addEventListener('pointermove', function (e) {
				var r = hero.getBoundingClientRect();
				targetPX = ((e.clientX - r.left) / r.width - 0.5) * -16;
				targetPY = ((e.clientY - r.top) / r.height - 0.5) * -10;
			});
			hero.addEventListener('pointerleave', function () {
				targetPX = 0;
				targetPY = 0;
			});
		}

		if (prefersReduced && video) {
			video.pause();
		}

		// Canvas setup
		var ctx = canvas.getContext('2d');
		var W = 1, H = 1, dpr = 1;
		var moths = [];
		var dust = [];
		var particles = [];
		var floats = [];
		var ripples = [];
		var score = 0;
		var combo = 0;
		var lastHit = 0;
		var eggShown = false;
		var visible = true;
		var tabHidden = document.hidden;
		var rafId = null;
		var pointerX = -999, pointerY = -999;

		function resize() {
			var rect = hero.getBoundingClientRect();
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = Math.max(1, rect.width);
			H = Math.max(1, rect.height);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		resize();
		window.addEventListener('resize', resize);

		function lightTarget(i) {
			if (i % 3 === 0) return { x: W * 0.475, y: H * 0.84 }; // cyan phone glow
			if (i % 3 === 1) return { x: W * 0.605, y: H * 0.56 }; // warm amber shoulder rim
			return { x: W * (0.14 + Math.random() * 0.28), y: H * (0.18 + Math.random() * 0.55) };
		}

		function spawnMoth(index, edge) {
			var isRare = Math.random() < 0.18;
			var t = lightTarget(index);
			var x = edge ? (Math.random() < 0.7 ? -20 : W * Math.random()) : W * (0.06 + Math.random() * 0.56);
			var y = edge ? H * (0.12 + Math.random() * 0.72) : H * (0.12 + Math.random() * 0.72);
			var hue = isRare ? 'rose' : (Math.random() < 0.55 ? 'amber' : 'cyan');
			return {
				x: x,
				y: y,
				vx: (Math.random() - 0.5) * 0.8,
				vy: (Math.random() - 0.5) * 0.8,
				size: isRare ? 12 : (8 + Math.random() * 4.5),
				phase: Math.random() * Math.PI * 2,
				flapSpeed: isRare ? 0.26 : (0.18 + Math.random() * 0.1),
				tx: t.x,
				ty: t.y,
				retarget: 180 + Math.random() * 240,
				hue: hue,
				rare: isRare,
				points: isRare ? 3 : 1,
				alive: true
			};
		}

		function initEntities() {
			moths = [];
			var mothCount = W < 640 ? 6 : 9;
			for (var i = 0; i < mothCount; i++) moths.push(spawnMoth(i, false));

			dust = [];
			var dustCount = W < 640 ? 22 : 40;
			for (var j = 0; j < dustCount; j++) {
				dust.push({
					x: Math.random() * W,
					y: Math.random() * H,
					r: 0.7 + Math.random() * 1.5,
					vy: -0.14 - Math.random() * 0.26,
					vx: (Math.random() - 0.5) * 0.12,
					a: 0.18 + Math.random() * 0.4,
					color: Math.random() < 0.42 ? '89,200,232' : '232,188,142',
					twinkle: Math.random() * Math.PI * 2
				});
			}
		}
		initEntities();

		function colorRGB(hue) {
			if (hue === 'rose') return '239,144,180';
			if (hue === 'cyan') return '116,216,245';
			return '242,196,144';
		}

		function shatterMoth(m) {
			var now = performance.now();
			combo = (now - lastHit < 1600) ? combo + 1 : 1;
			lastHit = now;
			var gained = m.points * (combo >= 4 ? 2 : 1);
			score += gained;

			if (scorePill && scoreVal) {
				scorePill.classList.add('is-visible');
				scoreVal.textContent = String(score);
				if (comboEl) comboEl.textContent = combo >= 2 ? ('×' + combo) : '';
			}

			if (!eggShown && score >= 10 && eggToast) {
				eggShown = true;
				eggToast.classList.add('is-visible');
			}

			AudioFX.chime(combo - 1, m.rare);

			if (stage && !prefersReduced && !userPaused) {
				stage.classList.remove('is-shaking');
				void stage.offsetWidth;
				stage.classList.add('is-shaking');
			}

			var rgb = colorRGB(m.hue);
			ripples.push({ x: m.x, y: m.y, r: 4, max: m.rare ? 68 : 48, alpha: 0.85, rgb: rgb });

			var count = m.rare ? 28 : 18;
			for (var i = 0; i < count; i++) {
				var ang = Math.random() * Math.PI * 2;
				var spd = 1.2 + Math.random() * (m.rare ? 4.4 : 3.2);
				particles.push({
					x: m.x,
					y: m.y,
					vx: Math.cos(ang) * spd,
					vy: Math.sin(ang) * spd - 0.8,
					size: 1.5 + Math.random() * 2.8,
					alpha: 1,
					decay: 0.016 + Math.random() * 0.018,
					rgb: (i % 4 === 0) ? '255,248,236' : rgb
				});
			}

			floats.push({
				x: m.x,
				y: m.y - 10,
				text: '+' + gained + (m.rare ? ' 梦蛾' : ''),
				alpha: 1,
				rgb: rgb,
				rare: m.rare
			});

			m.alive = false;
			setTimeout(function () {
				var idx = moths.indexOf(m);
				if (idx !== -1) moths[idx] = spawnMoth(idx, true);
			}, 750 + Math.random() * 650);
		}

		canvas.addEventListener('pointermove', function (e) {
			var r = canvas.getBoundingClientRect();
			pointerX = e.clientX - r.left;
			pointerY = e.clientY - r.top;
		});

		canvas.addEventListener('pointerleave', function () {
			pointerX = -999;
			pointerY = -999;
			canvas.classList.remove('is-hover-moth');
		});

		canvas.addEventListener('pointerdown', function (e) {
			var r = canvas.getBoundingClientRect();
			var x = e.clientX - r.left;
			var y = e.clientY - r.top;
			var hitRadius = isCoarse ? 44 : 36;

			var best = null;
			var bestDist = hitRadius;
			for (var i = 0; i < moths.length; i++) {
				var m = moths[i];
				if (!m.alive) continue;
				var dx = m.x - x;
				var dy = m.y - y;
				var d = Math.sqrt(dx * dx + dy * dy);
				if (d < bestDist) {
					bestDist = d;
					best = m;
				}
			}
			if (best) {
				shatterMoth(best);
			} else {
				ripples.push({ x: x, y: y, r: 2, max: 30, alpha: 0.36, rgb: '232,168,124' });
				for (var k = 0; k < 5; k++) {
					var a = Math.random() * Math.PI * 2;
					particles.push({
						x: x, y: y,
						vx: Math.cos(a) * (0.5 + Math.random() * 1.1),
						vy: Math.sin(a) * (0.5 + Math.random() * 1.1) - 0.3,
						size: 1.2 + Math.random() * 1.2,
						alpha: 0.6,
						decay: 0.03,
						rgb: '242,196,144'
					});
				}
			}
		});

		function drawMoth(m) {
			var rgb = colorRGB(m.hue);
			var wing = Math.sin(m.phase);
			var span = m.size * (0.38 + Math.abs(wing) * 0.72);
			var angle = Math.atan2(m.vy, m.vx) + Math.PI / 2;

			ctx.save();
			ctx.translate(m.x, m.y);
			ctx.rotate(angle);

			var g = ctx.createRadialGradient(0, 0, 1, 0, 0, m.size * 2.1);
			g.addColorStop(0, 'rgba(' + rgb + ',' + (m.rare ? 0.55 : 0.34) + ')');
			g.addColorStop(1, 'rgba(' + rgb + ',0)');
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(0, 0, m.size * 2.1, 0, Math.PI * 2);
			ctx.fill();

			ctx.fillStyle = 'rgba(' + rgb + ',0.9)';
			ctx.beginPath();
			ctx.moveTo(0, -1);
			ctx.quadraticCurveTo(-span * 1.15, -m.size * 0.95, -span, m.size * 0.28);
			ctx.quadraticCurveTo(-span * 0.35, m.size * 0.25, 0, 1);
			ctx.fill();

			ctx.beginPath();
			ctx.moveTo(0, -1);
			ctx.quadraticCurveTo(span * 1.15, -m.size * 0.95, span, m.size * 0.28);
			ctx.quadraticCurveTo(span * 0.35, m.size * 0.25, 0, 1);
			ctx.fill();

			ctx.fillStyle = 'rgba(255,248,240,0.68)';
			ctx.beginPath();
			ctx.ellipse(-span * 0.38, m.size * 0.45, span * 0.34, m.size * 0.4, -0.35, 0, Math.PI * 2);
			ctx.ellipse(span * 0.38, m.size * 0.45, span * 0.34, m.size * 0.4, 0.35, 0, Math.PI * 2);
			ctx.fill();

			ctx.fillStyle = '#fffaf2';
			ctx.beginPath();
			ctx.ellipse(0, m.size * 0.12, 1.3, m.size * 0.42, 0, 0, Math.PI * 2);
			ctx.fill();

			ctx.restore();
		}

		function drawStaticDust() {
			ctx.clearRect(0, 0, W, H);
			for (var s = 0; s < dust.length; s++) {
				var sd = dust[s];
				ctx.fillStyle = 'rgba(' + sd.color + ',' + (sd.a * 0.6).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		function shouldRun() {
			return !prefersReduced && !userPaused && visible && !tabHidden;
		}

		function syncLoop() {
			if (shouldRun()) {
				if (video && video.paused) video.play().catch(function () {});
				if (!rafId) tick();
			} else {
				if (video && !video.paused) video.pause();
				if (rafId) {
					cancelAnimationFrame(rafId);
					rafId = null;
				}
				if (prefersReduced || userPaused) {
					canvas.classList.remove('is-hover-moth');
					drawStaticDust();
				}
			}
		}

		function tick() {
			if (!shouldRun()) { rafId = null; return; }

			if (stage && !isCoarse) {
				px += (targetPX - px) * 0.06;
				py += (targetPY - py) * 0.06;
				if (!stage.classList.contains('is-shaking')) {
					stage.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0)';
				}
			}

			ctx.clearRect(0, 0, W, H);

			for (var j = 0; j < dust.length; j++) {
				var d = dust[j];
				d.y += d.vy;
				d.x += d.vx + Math.sin(d.twinkle) * 0.06;
				d.twinkle += 0.02;
				if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
				var a = d.a * (0.65 + 0.35 * Math.sin(d.twinkle));
				ctx.fillStyle = 'rgba(' + d.color + ',' + a.toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
				ctx.fill();
			}

			var hoveringMoth = false;
			for (var i = 0; i < moths.length; i++) {
				var m = moths[i];
				if (!m.alive) continue;
				m.phase += m.flapSpeed;
				m.retarget -= 1;
				if (m.retarget <= 0) {
					var nt = lightTarget(i + Math.floor(Math.random() * 3));
					m.tx = nt.x + (Math.random() - 0.5) * 140;
					m.ty = nt.y + (Math.random() - 0.5) * 120;
					m.retarget = 160 + Math.random() * 240;
				}
				var dx = m.tx - m.x;
				var dy = m.ty - m.y;
				var dist = Math.sqrt(dx * dx + dy * dy) || 1;
				m.vx += (dx / dist) * 0.025 + Math.sin(m.phase * 0.35) * 0.035;
				m.vy += (dy / dist) * 0.025 + Math.cos(m.phase * 0.28) * 0.03;

				var spd = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
				var maxSpd = m.rare ? 1.55 : 1.15;
				if (spd > maxSpd) {
					m.vx = (m.vx / spd) * maxSpd;
					m.vy = (m.vy / spd) * maxSpd;
				}
				m.x += m.vx;
				m.y += m.vy;

				if (Math.hypot(m.x - pointerX, m.y - pointerY) < 36) {
					hoveringMoth = true;
					ctx.strokeStyle = 'rgba(' + colorRGB(m.hue) + ',0.42)';
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.arc(m.x, m.y, m.size + 10, 0, Math.PI * 2);
					ctx.stroke();
				}

				drawMoth(m);
			}

			canvas.classList.toggle('is-hover-moth', hoveringMoth);

			for (var r = ripples.length - 1; r >= 0; r--) {
				var rp = ripples[r];
				rp.r += (rp.max - rp.r) * 0.14;
				rp.alpha *= 0.91;
				ctx.strokeStyle = 'rgba(' + rp.rgb + ',' + rp.alpha.toFixed(3) + ')';
				ctx.lineWidth = 1.25;
				ctx.beginPath();
				ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
				ctx.stroke();
				if (rp.alpha < 0.03) ripples.splice(r, 1);
			}

			for (var p = particles.length - 1; p >= 0; p--) {
				var pt = particles[p];
				pt.x += pt.vx;
				pt.y += pt.vy;
				pt.vy += 0.055;
				pt.vx *= 0.975;
				pt.alpha -= pt.decay;
				if (pt.alpha <= 0) { particles.splice(p, 1); continue; }
				ctx.fillStyle = 'rgba(' + pt.rgb + ',' + pt.alpha.toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
				ctx.fill();
			}

			for (var f = floats.length - 1; f >= 0; f--) {
				var fl = floats[f];
				fl.y -= 0.75;
				fl.alpha -= 0.018;
				if (fl.alpha <= 0) { floats.splice(f, 1); continue; }
				ctx.font = (fl.rare ? '700 15px ' : '700 13px ') + '"PingFang SC", "Microsoft YaHei", sans-serif';
				ctx.textAlign = 'center';
				ctx.fillStyle = 'rgba(' + fl.rgb + ',' + fl.alpha.toFixed(3) + ')';
				ctx.fillText(fl.text, fl.x, fl.y);
			}

			rafId = requestAnimationFrame(tick);
		}

		// Pause when hero scrolls offscreen
		if ('IntersectionObserver' in window) {
			var io = new IntersectionObserver(function (entries) {
				visible = entries[0].isIntersecting;
				syncLoop();
			}, { threshold: 0.05 });
			io.observe(hero);
		}

		// Pause when browser tab becomes hidden
		document.addEventListener('visibilitychange', function () {
			tabHidden = document.hidden;
			syncLoop();
		});

		syncLoop();
	}

	/* ------------------------------------------------------------------
	   6. One-Click Copy Email Toast (eliminates broken mailto popups)
	   ------------------------------------------------------------------ */
	function initCopyEmail() {
		var links = document.querySelectorAll('a[href^="mailto:"]');
		if (!links.length) return;

		links.forEach(function (el) {
			var addr = (el.getAttribute('href') || '').replace(/^mailto:/i, '').split('?')[0];
			if (addr && !el.getAttribute('title')) {
				el.setAttribute('title', '点击复制邮箱 ' + addr);
			}
		});

		var toast = null;
		var hideTimer = null;

		function ensureToast() {
			if (toast) return toast;
			toast = document.createElement('div');
			toast.className = 'zm-toast';
			toast.setAttribute('role', 'status');
			toast.setAttribute('aria-live', 'polite');
			toast.innerHTML =
				'<span class="zm-toast-check" aria-hidden="true">✓</span>' +
				'<span class="zm-toast-msg"></span>' +
				'<a class="zm-toast-link" data-direct-mailto="1" href="#">打开邮件客户端 →</a>' +
				'<button class="zm-toast-close" type="button" aria-label="关闭提示">×</button>';
			document.body.appendChild(toast);

			toast.querySelector('.zm-toast-close').addEventListener('click', hideToast);
			toast.addEventListener('pointerenter', function () {
				if (hideTimer) clearTimeout(hideTimer);
			});
			toast.addEventListener('pointerleave', scheduleHide);
			document.addEventListener('keydown', function (ev) {
				if (ev.key === 'Escape') hideToast();
			});
			return toast;
		}

		function hideToast() {
			if (hideTimer) clearTimeout(hideTimer);
			if (toast) toast.classList.remove('is-visible');
		}

		function scheduleHide() {
			if (hideTimer) clearTimeout(hideTimer);
			hideTimer = setTimeout(hideToast, 4500);
		}

		function showToast(email, copied) {
			var el = ensureToast();
			el.querySelector('.zm-toast-msg').textContent = copied
				? ('已复制邮箱 ' + email)
				: ('联系邮箱：' + email);
			var mailLink = el.querySelector('.zm-toast-link');
			mailLink.setAttribute('href', 'mailto:' + email);
			el.classList.add('is-visible');
			scheduleHide();
		}

		function fallbackCopy(text) {
			try {
				var ta = document.createElement('textarea');
				ta.value = text;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.opacity = '0';
				document.body.appendChild(ta);
				ta.select();
				var ok = document.execCommand('copy');
				document.body.removeChild(ta);
				return ok;
			} catch (err) {
				return false;
			}
		}

		document.addEventListener('click', function (e) {
			var a = e.target.closest('a[href^="mailto:"]');
			if (!a || a.getAttribute('data-direct-mailto') === '1') return;
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

			var email = (a.getAttribute('href') || '').replace(/^mailto:/i, '').split('?')[0];
			if (!email) return;
			e.preventDefault();

			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(email).then(
					function () { showToast(email, true); },
					function () { showToast(email, fallbackCopy(email)); }
				);
			} else {
				showToast(email, fallbackCopy(email));
			}
		});
	}

	document.addEventListener('DOMContentLoaded', function () {
		initCurtain();
		initChapterWipe();
		initChrome();
		initArchiveHash();
		initReveal();
		initHero();
		initCopyEmail();
	});
})();
