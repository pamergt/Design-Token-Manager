/**
 * Design Token Manager — Beaver Builder Panel
 *
 * Floating panel for the BB editor shell. Handles token browsing,
 * CSS variable copying, color picker injection, direct class application
 * to iframe elements, and a native DTM tab inside BB module settings.
 */
( function ( $ ) {
	'use strict';

	var DTM = window.DTMBBPanel;
	if ( ! DTM || ! DTM.tokens ) { return; }

	var panel, toggleBtn, activeTab = 'colors', lastIframeTarget = null;

	/* ── Init ───────────────────────────────────────────────────────── */

	$( document ).ready( function () {
		setTimeout( function () {
			buildPanelHTML();
			injectToggleButton();
			bindPanelEvents();
			setupIframeTracking();
			setupSettingsIntegration();
		}, 600 );
	} );

	/* ═══════════════════════════════════════════════════════════════════
	 * PANEL FLOTANTE
	 * ═══════════════════════════════════════════════════════════════════ */

	function buildPanelHTML() {
		panel = document.getElementById( 'dtm-bb-panel' );

		if ( ! panel ) {
			panel = document.createElement( 'div' );
			panel.id = 'dtm-bb-panel';
			panel.className = 'dtm-bb-panel';
			panel.setAttribute( 'aria-hidden', 'true' );
			panel.setAttribute( 'role', 'dialog' );
			panel.setAttribute( 'aria-label', 'Design Token Manager' );
			document.body.appendChild( panel );

			var toast = document.createElement( 'div' );
			toast.id = 'dtm-bb-toast';
			toast.className = 'dtm-bb-toast';
			toast.setAttribute( 'role', 'status' );
			toast.setAttribute( 'aria-live', 'polite' );
			document.body.appendChild( toast );
		}

		var t        = DTM.tokens;
		var colors   = t.colors      || [];
		var typo     = t.typography  || [];
		var spacing  = t.spacing     || [];
		var adminUrl = DTM.adminUrl  || '#';

		panel.innerHTML = [
			'<div class="dtm-bb-panel__header">',
			'  <div class="dtm-bb-panel__header-left">',
			'    <span class="dtm-bb-panel__header-dot"></span>',
			'    <span class="dtm-bb-panel__header-title">Design Tokens</span>',
			'  </div>',
			'  <button class="dtm-bb-panel__close" aria-label="Close panel">&times;</button>',
			'</div>',

			'<div class="dtm-bb-panel__tabs" role="tablist">',
			'  <button class="dtm-bb-panel__tab dtm-bb-panel__tab--active" data-tab="colors"    role="tab">🎨 Colors</button>',
			'  <button class="dtm-bb-panel__tab" data-tab="typography" role="tab">✏️ Fonts</button>',
			'  <button class="dtm-bb-panel__tab" data-tab="spacing"    role="tab">📐 Space</button>',
			'  <button class="dtm-bb-panel__tab" data-tab="classes"    role="tab">⚙️ Classes</button>',
			'</div>',

			'<div class="dtm-bb-panel__body">',

			'  <div class="dtm-bb-panel__section dtm-bb-panel__section--active" data-section="colors">',
			'    <p class="dtm-bb-panel__hint"><strong>Apply</strong> injects the color into the active BB picker.<br><strong>Copy</strong> copies the CSS variable to clipboard.</p>',
			'    <div class="dtm-bb-panel__colors">' + buildColorCards( colors ) + '</div>',
			'  </div>',

			'  <div class="dtm-bb-panel__section" data-section="typography">',
			'    <p class="dtm-bb-panel__hint">Copy any variable and paste it into BB\'s CSS fields or your stylesheet.</p>',
			'    <div class="dtm-bb-panel__tokens-list">' + buildTypoCards( typo ) + '</div>',
			'  </div>',

			'  <div class="dtm-bb-panel__section" data-section="spacing">',
			'    <p class="dtm-bb-panel__hint">Use in BB\'s padding/margin fields with <code style="font-family:monospace;font-size:10px">var(--dtm-space-md)</code> syntax.</p>',
			'    <div class="dtm-bb-panel__tokens-list">' + buildSpacingCards( spacing ) + '</div>',
			'  </div>',

			'  <div class="dtm-bb-panel__section" data-section="classes">',
			'    <p class="dtm-bb-panel__hint">DTM-generated utility classes. Copy the name and add it to any element\'s <code style="font-family:monospace;font-size:10px">class=""</code>.</p>',
			'    <div class="dtm-bb-panel__classes-list">' + buildClassCards( t ) + '</div>',
			'  </div>',

			'</div>',

			'<div class="dtm-bb-panel__footer">',
			'  <a class="dtm-bb-panel__footer-link" href="' + adminUrl + '" target="_blank">Edit Tokens ↗</a>',
			'  <span class="dtm-bb-panel__footer-ver">v' + ( DTM.version || '1.0' ) + '</span>',
			'</div>',
		].join( '' );
	}

	function buildColorCards( colors ) {
		if ( ! colors.length ) { return '<p class="dtm-bb-panel__empty">No color tokens yet.</p>'; }
		return colors.map( function ( t ) {
			var hex = t.value.replace( '#', '' );
			return [
				'<div class="dtm-bb-token-card dtm-bb-token-card--color"',
				'     data-slug="' + esc( t.slug ) + '" data-value="' + esc( t.value ) + '"',
				'     data-hex="' + esc( hex ) + '" data-var="var(--dtm-' + esc( t.slug ) + ')">',
				'  <div class="dtm-bb-token-card__swatch" style="background:' + esc( t.value ) + '"></div>',
				'  <div class="dtm-bb-token-card__info">',
				'    <div class="dtm-bb-token-card__name">' + esc( t.name ) + '</div>',
				'    <code class="dtm-bb-token-card__var">--dtm-' + esc( t.slug ) + '</code>',
				'  </div>',
				'  <div class="dtm-bb-token-card__actions">',
				'    <button class="dtm-bb-btn dtm-bb-btn--apply" data-action="apply-color">Apply</button>',
				'    <button class="dtm-bb-btn dtm-bb-btn--copy"  data-action="copy-var">Copy</button>',
				'  </div>',
				'</div>',
			].join( '' );
		} ).join( '' );
	}

	function buildTypoCards( typo ) {
		if ( ! typo.length ) { return '<p class="dtm-bb-panel__empty">No typography tokens yet.</p>'; }
		return typo.map( function ( t ) {
			var isFont   = t.slug.indexOf( 'font' ) !== -1 && t.slug.indexOf( 'size' ) === -1;
			var pStyle   = isFont ? 'font-family:' + t.value : '';
			var shortVal = t.value.length > 32 ? t.value.substr( 0, 32 ) + '…' : t.value;
			return [
				'<div class="dtm-bb-token-card" data-slug="' + esc( t.slug ) + '" data-var="var(--dtm-' + esc( t.slug ) + ')">',
				'  <div class="dtm-bb-token-card__preview" style="' + pStyle + '">Aa</div>',
				'  <div class="dtm-bb-token-card__info">',
				'    <div class="dtm-bb-token-card__name">' + esc( t.name ) + '</div>',
				'    <code class="dtm-bb-token-card__var">--dtm-' + esc( t.slug ) + '</code>',
				'    <div class="dtm-bb-token-card__value">' + esc( shortVal ) + '</div>',
				'  </div>',
				'  <button class="dtm-bb-btn dtm-bb-btn--copy" data-action="copy-var">Copy</button>',
				'</div>',
			].join( '' );
		} ).join( '' );
	}

	function buildSpacingCards( spacing ) {
		if ( ! spacing.length ) { return '<p class="dtm-bb-panel__empty">No spacing tokens yet.</p>'; }
		var maxPx = Math.max.apply( null, spacing.map( toPx ).concat( [ 1 ] ) );
		return spacing.map( function ( t ) {
			var pct = Math.max( ( toPx( t ) / maxPx ) * 100, 4 );
			return [
				'<div class="dtm-bb-token-card" data-slug="' + esc( t.slug ) + '" data-var="var(--dtm-' + esc( t.slug ) + ')">',
				'  <div class="dtm-bb-token-card__bar-wrap"><div class="dtm-bb-token-card__bar" style="width:' + pct.toFixed( 1 ) + '%"></div></div>',
				'  <div class="dtm-bb-token-card__info">',
				'    <div class="dtm-bb-token-card__name">' + esc( t.name ) + ' <span class="dtm-bb-token-card__val">' + esc( t.value ) + '</span></div>',
				'    <code class="dtm-bb-token-card__var">--dtm-' + esc( t.slug ) + '</code>',
				'  </div>',
				'  <button class="dtm-bb-btn dtm-bb-btn--copy" data-action="copy-var">Copy</button>',
				'</div>',
			].join( '' );
		} ).join( '' );
	}

	function buildClassCards( tokens ) {
		var colors  = tokens.colors     || [];
		var typo    = tokens.typography || [];
		var spacing = tokens.spacing    || [];
		var html    = '';

		if ( colors.length ) {
			html += '<div class="dtm-bb-class-group"><div class="dtm-bb-class-group__title">🎨 Colors</div>';
			colors.forEach( function ( t ) {
				html += buildClassRow( { cls: 'dtm-text-'   + t.slug, label: t.name + ' — Text',       swatch: t.value } );
				html += buildClassRow( { cls: 'dtm-bg-'     + t.slug, label: t.name + ' — Background', swatch: t.value } );
				html += buildClassRow( { cls: 'dtm-border-' + t.slug, label: t.name + ' — Border',     swatch: t.value } );
			} );
			html += '</div>';
		}
		if ( typo.length ) {
			html += '<div class="dtm-bb-class-group"><div class="dtm-bb-class-group__title">✏️ Typography</div>';
			typo.forEach( function ( t ) {
				var cls;
				if      ( t.slug.indexOf( 'size' ) !== -1 ) { cls = 'dtm-' + t.slug; }
				else if ( t.slug.indexOf( 'line' ) !== -1 ) { cls = 'dtm-' + t.slug; }
				else if ( t.slug.indexOf( 'font' ) !== -1 ) { cls = 'dtm-' + t.slug; }
				else { return; }
				html += buildClassRow( { cls: cls, label: t.name, value: t.value } );
			} );
			html += '</div>';
		}
		if ( spacing.length ) {
			html += '<div class="dtm-bb-class-group"><div class="dtm-bb-class-group__title">📐 Spacing</div>';
			spacing.forEach( function ( t ) {
				html += buildClassRow( { cls: 'dtm-p-'   + t.slug, label: t.name + ' — Padding',   value: t.value } );
				html += buildClassRow( { cls: 'dtm-px-'  + t.slug, label: t.name + ' — Padding X', value: t.value } );
				html += buildClassRow( { cls: 'dtm-py-'  + t.slug, label: t.name + ' — Padding Y', value: t.value } );
				html += buildClassRow( { cls: 'dtm-m-'   + t.slug, label: t.name + ' — Margin',    value: t.value } );
				html += buildClassRow( { cls: 'dtm-gap-' + t.slug, label: t.name + ' — Gap',       value: t.value } );
			} );
			html += '</div>';
		}
		return html || '<p class="dtm-bb-panel__empty">No tokens defined yet.</p>';
	}

	function buildClassRow( item ) {
		var preview = item.swatch
			? '<span class="dtm-bb-class-swatch" style="background:' + esc( item.swatch ) + '"></span>'
			: '<span class="dtm-bb-class-swatch dtm-bb-class-swatch--val">' + esc( ( item.value || '' ).substr( 0, 7 ) ) + '</span>';
		return [
			'<div class="dtm-bb-class-row">', preview,
			'  <div class="dtm-bb-class-row__info">',
			'    <div class="dtm-bb-class-row__label">' + esc( item.label ) + '</div>',
			'    <code class="dtm-bb-class-row__cls">.' + esc( item.cls ) + '</code>',
			'  </div>',
			'  <button class="dtm-bb-btn dtm-bb-btn--copy" data-action="copy-class" data-class="' + esc( item.cls ) + '">Copy</button>',
			'</div>',
		].join( '' );
	}

	/* ── Toggle button ──────────────────────────────────────────────── */

	function injectToggleButton() {
		var attempt = 0, maxAttempts = 10;
		function tryInject() {
			attempt++;
			var toolbar = document.querySelector( '.fl-builder-bar-actions' );
			if ( ! toolbar ) {
				if ( attempt < maxAttempts ) { setTimeout( tryInject, 300 ); }
				else { injectFABButton(); }
				return;
			}
			var anchor = toolbar.querySelector( '.fl-builder-bar-spacer' ) ||
			             toolbar.querySelector( '#fl-builder-toggle-notifications' ) || null;

			toggleBtn = document.createElement( 'button' );
			toggleBtn.id = 'dtm-bb-toggle';
			toggleBtn.className = 'fl-builder-done-button fl-builder-button';
			toggleBtn.innerHTML = '<span class="dtm-bb-toggle-icon">🎨</span><span class="dtm-bb-toggle-label">Tokens</span>';
			toggleBtn.setAttribute( 'title', 'Design Token Manager' );
			toggleBtn.addEventListener( 'click', function ( e ) { e.preventDefault(); e.stopPropagation(); togglePanel(); } );
			if ( anchor ) { toolbar.insertBefore( toggleBtn, anchor ); }
			else          { toolbar.appendChild( toggleBtn ); }
		}
		setTimeout( tryInject, 800 );
	}

	function injectFABButton() {
		toggleBtn = document.createElement( 'button' );
		toggleBtn.id = 'dtm-bb-toggle';
		toggleBtn.className = 'dtm-bb-toggle-btn';
		toggleBtn.innerHTML = '🎨';
		toggleBtn.title = 'Design Tokens';
		toggleBtn.style.cssText = [
			'position:fixed', 'top:8px', 'right:160px', 'width:36px', 'height:36px',
			'border-radius:6px', 'background:rgba(255,255,255,.15)', 'color:#fff',
			'border:1px solid rgba(255,255,255,.2)', 'cursor:pointer', 'z-index:999999',
			'font-size:16px', 'display:flex', 'align-items:center', 'justify-content:center',
		].join( ';' );
		toggleBtn.addEventListener( 'click', function ( e ) { e.preventDefault(); e.stopPropagation(); togglePanel(); } );
		document.body.appendChild( toggleBtn );
	}

	function togglePanel() { panel && ( panel.classList.contains( 'dtm-bb-panel--visible' ) ? hidePanel() : showPanel() ); }
	function showPanel() {
		if ( ! panel ) { return; }
		panel.classList.add( 'dtm-bb-panel--visible' );
		panel.setAttribute( 'aria-hidden', 'false' );
		if ( toggleBtn ) { toggleBtn.classList.add( 'dtm-bb-toggle-btn--active' ); }
	}
	function hidePanel() {
		if ( ! panel ) { return; }
		panel.classList.remove( 'dtm-bb-panel--visible' );
		panel.setAttribute( 'aria-hidden', 'true' );
		if ( toggleBtn ) { toggleBtn.classList.remove( 'dtm-bb-toggle-btn--active' ); }
	}

	function bindPanelEvents() {
		if ( ! panel ) { return; }
		panel.addEventListener( 'click', function ( e ) {
			var tab = e.target.closest( '[data-tab]' );
			if ( tab ) { switchTab( tab.getAttribute( 'data-tab' ) ); return; }

			if ( e.target.closest( '.dtm-bb-panel__close' ) ) { hidePanel(); return; }

			var applyBtn = e.target.closest( '[data-action="apply-color"]' );
			if ( applyBtn ) {
				var card = applyBtn.closest( '[data-hex]' );
				if ( card ) { applyColorToBB( card.getAttribute( 'data-hex' ), card.getAttribute( 'data-value' ), card.getAttribute( 'data-slug' ) ); }
				return;
			}
			var copyBtn = e.target.closest( '[data-action="copy-var"]' );
			if ( copyBtn ) {
				var card2 = copyBtn.closest( '[data-var]' );
				if ( card2 ) { copyToClipboard( card2.getAttribute( 'data-var' ) ); }
				return;
			}
			var copyClassBtn = e.target.closest( '[data-action="copy-class"]' );
			if ( copyClassBtn ) { copyToClipboard( copyClassBtn.getAttribute( 'data-class' ) ); return; }
		} );

		document.addEventListener( 'click', function ( e ) {
			if ( ! panel ) { return; }
			if ( panel.classList.contains( 'dtm-bb-panel--visible' ) &&
				! panel.contains( e.target ) &&
				! ( toggleBtn && toggleBtn.contains( e.target ) ) ) { hidePanel(); }
		} );
	}

	function switchTab( tabName ) {
		activeTab = tabName;
		panel.querySelectorAll( '.dtm-bb-panel__tab' ).forEach( function ( t ) {
			t.classList.toggle( 'dtm-bb-panel__tab--active', t.getAttribute( 'data-tab' ) === tabName );
		} );
		panel.querySelectorAll( '.dtm-bb-panel__section' ).forEach( function ( s ) {
			s.classList.toggle( 'dtm-bb-panel__section--active', s.getAttribute( 'data-section' ) === tabName );
		} );
	}

	function applyColorToBB( hex, fullValue, slug ) {
		var applied = false;
		[ '.fl-color-picker-hex', '.fl-color-picker input[type="text"]', '.fl-field-color .fl-color-picker-ui input[type="text"]' ]
			.some( function ( sel ) {
				var inputs = document.querySelectorAll( sel );
				if ( ! inputs.length ) { return false; }
				var t = inputs[ inputs.length - 1 ];
				t.value = hex;
				t.dispatchEvent( new Event( 'input',  { bubbles: true } ) );
				t.dispatchEvent( new Event( 'change', { bubbles: true } ) );
				$( t ).trigger( 'input' ).trigger( 'change' );
				var hs = t.parentNode && t.parentNode.querySelector( 'input[type="hidden"]' );
				if ( hs ) { hs.value = hex; $( hs ).trigger( 'change' ); }
				applied = true;
				return true;
			} );

		var elementClassApplied = lastIframeTarget ? applyClassToElement( lastIframeTarget, slug, hex ) : false;

		showToast(
			applied && elementClassApplied ? '✓ Color + class applied'
			: applied                      ? '✓ Color #' + hex + ' applied to picker'
			: elementClassApplied          ? '✓ Class applied to element'
			                               : '✓ Select an element in the editor first',
			( applied || elementClassApplied ) ? 'success' : 'info'
		);
	}

	/* ═══════════════════════════════════════════════════════════════════
	 * BB Module Settings Integration
	 *
	 * Injects a DTM tab into the BB settings panel for each module.
	 * 
	 * Clicking a chip toggles the class in the module's Extra Classes field.
	 * 
	 * ═══════════════════════════════════════════════════════════════════ */

	function setupSettingsIntegration() {
		var mo = new MutationObserver( debounce( function () {
			document.querySelectorAll( 'form.fl-builder-settings:not([data-dtm-injected])' )
				.forEach( function ( form ) { injectDTMTab( form ); } );
		}, 250 ) );
		mo.observe( document.body, { childList: true, subtree: true } );
	}

	function injectDTMTab( form ) {
		var tabsContainer = form.querySelector( '.fl-builder-settings-tabs' );
		var contentArea   = form.querySelector( '.fl-nanoscroller-content' );
		if ( ! tabsContainer || ! contentArea ) { return; }

		form.setAttribute( 'data-dtm-injected', '1' );

		/* ── Tab link ─────────────────────────────────────────────── */
		var tabLink = document.createElement( 'a' );
		tabLink.href      = '#fl-builder-settings-tab-dtm';
		tabLink.id        = 'dtm-settings-tab-link';
		tabLink.className = '';
		tabLink.innerHTML = '🎨&nbsp;DTM';
		tabLink.title     = 'Design Token Manager';

		var moreBtn = tabsContainer.querySelector( '.fl-builder-settings-tabs-more' );
		moreBtn ? tabsContainer.insertBefore( tabLink, moreBtn ) : tabsContainer.appendChild( tabLink );

		/* ── Tab content ──────────────────────────────────────────── */
		var tabContent = document.createElement( 'div' );
		tabContent.id        = 'fl-builder-settings-tab-dtm';
		tabContent.className = 'fl-builder-settings-tab dtm-settings-tab';
		tabContent.innerHTML  = buildSettingsTabHTML( form );
		contentArea.appendChild( tabContent );

		/* ── Activate DTM tab ───────────────────────────────────── */
		tabLink.addEventListener( 'click', function ( e ) {
			e.preventDefault();
			form.querySelectorAll( '.fl-builder-settings-tabs > a' ).forEach( function ( a ) { a.classList.remove( 'fl-active' ); } );
			form.querySelectorAll( '.fl-builder-settings-tab' ).forEach( function ( t ) { t.classList.remove( 'fl-active' ); } );
			tabLink.classList.add( 'fl-active' );
			tabContent.classList.add( 'fl-active' );
			refreshSettingsChips( form, tabContent );
		} );

		/* ── Click: volver a tab original de BB ───────────────────── */
		form.querySelectorAll( '.fl-builder-settings-tabs > a:not(#dtm-settings-tab-link)' ).forEach( function ( a ) {
			a.addEventListener( 'click', function () {
				tabLink.classList.remove( 'fl-active' );
				tabContent.classList.remove( 'fl-active' );
			} );
		} );

		/* ── Eventos dentro del tab DTM ───────────────────────────── */
		tabContent.addEventListener( 'click', function ( e ) {

			// Category pill switch
			var catBtn = e.target.closest( '[data-dtm-cat]' );
			if ( catBtn ) {
				tabContent.querySelectorAll( '[data-dtm-cat]' ).forEach( function ( b ) { b.classList.remove( 'dtm-st-cat--active' ); } );
				tabContent.querySelectorAll( '[data-dtm-section]' ).forEach( function ( s ) { s.style.display = 'none'; } );
				catBtn.classList.add( 'dtm-st-cat--active' );
				var sec = tabContent.querySelector( '[data-dtm-section="' + catBtn.getAttribute( 'data-dtm-cat' ) + '"]' );
				if ( sec ) { sec.style.display = ''; }
				return;
			}

			// Token chip — toggle in Extra Classes or apply directly to the iframe element
			var chip = e.target.closest( '[data-dtm-class]' );
			if ( chip ) {
				var cls   = chip.getAttribute( 'data-dtm-class' );
				var input = getExtraClassesInput( form );

				if ( input === null ) {
					// Sub-element form (no Extra Classes field) — apply directly to the tracked iframe element
					
					applyClassToIframeElement( chip );

					// Update chip states — mutual exclusion within prefix group
					var prefix = getDTMClassPrefix( cls );
					var wrap   = chip.closest( '.dtm-st-wrap' );
					if ( wrap && prefix ) {
						wrap.querySelectorAll( '[data-dtm-class]' ).forEach( function ( c ) {
							if ( c.getAttribute( 'data-dtm-class' ).indexOf( prefix ) === 0 ) {
								c.classList.remove( 'dtm-st-chip--active' );
							}
						} );
					}
					chip.classList.add( 'dtm-st-chip--active' );

				} else {
					// Module form with Extra Classes field
					var added = toggleModuleClass( form, cls );
					if ( added !== null ) {
						// refreshSettingsChips re-lee el input y actualiza todos los chips
						refreshSettingsChips( form, tabContent );
					}
					// Auto-contrast for button backgrounds
					var contrastCls = chip.getAttribute( 'data-dtm-contrast-class' );
					if ( added && contrastCls ) {
						removePrefixedFromInput( form, 'dtm-text-' );
						toggleModuleClass( form, contrastCls );
						refreshSettingsChips( form, tabContent );
					}
					refreshAppliedList( form, tabContent );
				}
				return;
			}

			// Remove applied class
			var removeBtn = e.target.closest( '[data-dtm-remove]' );
			if ( removeBtn ) {
				toggleModuleClass( form, removeBtn.getAttribute( 'data-dtm-remove' ), true );
				refreshSettingsChips( form, tabContent );
			}
		} );
	}

	/* ── HTML del tab DTM ────────────────────────────────────────────── */

	function buildSettingsTabHTML( form ) {
		var t       = DTM.tokens;
		var colors  = t.colors      || [];
		var typo    = t.typography  || [];
		var spacing = t.spacing     || [];
		var modType = getModuleType( form );
		var titleEl = form.querySelector( '.fl-lightbox-title' );
		var modName = titleEl ? titleEl.textContent.trim() : 'Module';

		var html = '<div class="dtm-st-wrap">';

		/* Header */
		html += '<div class="dtm-st-header">'
		     +  '<span class="dtm-st-header-dot"></span>'
		     +  '<span class="dtm-st-header-title">' + esc( modName ) + '</span>'
		     +  '<span class="dtm-st-header-badge">' + esc( modType ) + '</span>'
		     +  '</div>';

		/* Category pills */
		html += '<div class="dtm-st-cats">'
		     +  '<button type="button" class="dtm-st-cat-btn dtm-st-cat--active" data-dtm-cat="colors">🎨 Colors</button>'
		     +  '<button type="button" class="dtm-st-cat-btn" data-dtm-cat="typography">✏️ Typo</button>'
		     +  '<button type="button" class="dtm-st-cat-btn" data-dtm-cat="spacing">📐 Space</button>'
		     +  '</div>';

		/* Colors */
		html += '<div class="dtm-st-section" data-dtm-section="colors">';

		// Reorder groups based on module type
		var colorGroups = modType === 'button'
			? [
				{ label: 'Background',         prefix: 'dtm-bg-',     auto: true  },
				{ label: 'Text',         prefix: 'dtm-text-',   auto: false },
				{ label: 'Border',         prefix: 'dtm-border-', auto: false },
			] : [
				{ label: 'Text',         prefix: 'dtm-text-',   auto: false },
				{ label: 'Background',         prefix: 'dtm-bg-',     auto: false },
				{ label: 'Border',         prefix: 'dtm-border-', auto: false },
			];

		colorGroups.forEach( function ( group ) {
			html += '<div class="dtm-st-group"><div class="dtm-st-group-label">' + esc( group.label );
			if ( group.auto && modType === 'button' ) {
				html += ' <span class="dtm-st-group-hint">+ auto contrast</span>';
			}
			html += '</div><div class="dtm-st-chips">';

			if ( ! colors.length ) {
				html += '<span class="dtm-st-empty">Sin tokens</span>';
			} else {
				colors.forEach( function ( token ) {
					var cls = group.prefix + token.slug;
					var contrastAttr = '';
					if ( group.auto && modType === 'button' ) {
						var cc = getContrastTextClass( token.value.replace( '#', '' ), colors );
						if ( cc ) { contrastAttr = ' data-dtm-contrast-class="' + esc( cc ) + '"'; }
					}
					html += '<button type="button" class="dtm-st-chip dtm-st-chip--color"'
					     +  ' data-dtm-class="' + esc( cls ) + '"'
					     +  ' data-dtm-slug="'  + esc( token.slug ) + '"'
					     +  ' data-dtm-hex="'   + esc( token.value ) + '"'
					     +  contrastAttr
					     +  ' title="' + esc( token.name ) + '"'
					     +  ' style="background:' + esc( token.value ) + ';border-color:' + esc( token.value ) + '">'
					     +  '</button>';
				} );
			}
			html += '</div></div>';
		} );

		html += '</div>'; // end colors section

		/* Typography */
		html += '<div class="dtm-st-section" data-dtm-section="typography" style="display:none">';

		[
			{ label: 'Font family',       test: function ( s ) { return s.indexOf( 'font' ) !== -1 && s.indexOf( 'size' ) === -1; } },
			{ label: 'Font size',       test: function ( s ) { return s.indexOf( 'size' ) !== -1; } },
			{ label: 'Line height', test: function ( s ) { return s.indexOf( 'line' ) !== -1; } },
		].forEach( function ( group ) {
			var groupTokens = typo.filter( function ( t ) { return group.test( t.slug ); } );
			if ( ! groupTokens.length ) { return; }
			html += '<div class="dtm-st-group"><div class="dtm-st-group-label">' + esc( group.label ) + '</div>';
			html += '<div class="dtm-st-chips dtm-st-chips--text">';
			groupTokens.forEach( function ( token ) {
				html += '<button type="button" class="dtm-st-chip dtm-st-chip--text"'
				     +  ' data-dtm-class="' + esc( 'dtm-' + token.slug ) + '"'
				     +  ' title="' + esc( token.value ) + '">'
				     +  esc( token.name ) + '</button>';
			} );
			html += '</div></div>';
		} );

		if ( ! typo.length ) { html += '<p class="dtm-st-empty-msg">No typography tokens defined.</p>'; }
		html += '</div>';

		/* Spacing */
		html += '<div class="dtm-st-section" data-dtm-section="spacing" style="display:none">';

		[
			{ label: 'Padding',   prefix: 'dtm-p-'   },
			{ label: 'Padding X', prefix: 'dtm-px-'  },
			{ label: 'Padding Y', prefix: 'dtm-py-'  },
			{ label: 'Margin',    prefix: 'dtm-m-'   },
			{ label: 'Gap',       prefix: 'dtm-gap-' },
		].forEach( function ( sg ) {
			if ( ! spacing.length ) { return; }
			html += '<div class="dtm-st-group"><div class="dtm-st-group-label">' + esc( sg.label ) + '</div>';
			html += '<div class="dtm-st-chips dtm-st-chips--text">';
			spacing.forEach( function ( token ) {
				html += '<button type="button" class="dtm-st-chip dtm-st-chip--text"'
				     +  ' data-dtm-class="' + esc( sg.prefix + token.slug ) + '"'
				     +  ' title="' + esc( token.value ) + '">'
				     +  esc( token.name ) + '</button>';
			} );
			html += '</div></div>';
		} );

		if ( ! spacing.length ) { html += '<p class="dtm-st-empty-msg">No hay tokens de espaciado.</p>'; }
		html += '</div>';

		/* ── Clases aplicadas ────────────────────────────────────── */
		html += '<div class="dtm-st-applied">'
		     +  '<div class="dtm-st-applied-title">Applied classes</div>'
		     +  '<div class="dtm-st-applied-list" id="dtm-st-applied-list">'
		     +  '<span class="dtm-st-applied-empty">None yet</span>'
		     +  '</div></div>';

		html += '</div>'; // dtm-st-wrap
		return html;
	}

	/* ── Extra Classes field ─────────────────────────────────────────── */

	function getExtraClassesInput( form ) {
		return form.querySelector( 'input[name="class"]' )                    ||
		       form.querySelector( 'input[name="extra_class"]' )               ||
		       form.querySelector( 'input[name="extra_classes"]' )             ||
		       form.querySelector( '.fl-field-class input[type="text"]' )       ||
		       form.querySelector( '[data-field="class"] input' )               ||
		       null;
	}

	/**
	 * Returns the prefix group for a DTM class (used for mutual exclusion).
	 * e.g. 'dtm-bg-color-primary' → 'dtm-bg-'
	 *      'dtm-font-body'        → 'dtm-font-'
	 */
	function getDTMClassPrefix( cls ) {
		var exactPrefixes = [
			'dtm-bg-', 'dtm-text-', 'dtm-border-',
			'dtm-p-', 'dtm-px-', 'dtm-py-', 'dtm-m-', 'dtm-gap-',
		];
		for ( var i = 0; i < exactPrefixes.length; i++ ) {
			if ( cls.indexOf( exactPrefixes[ i ] ) === 0 ) { return exactPrefixes[ i ]; }
		}
		if ( cls.indexOf( 'dtm-' ) === 0 ) {
			var slug = cls.substr( 4 );
			if ( slug.indexOf( 'size' ) !== -1 )  { return 'dtm-size-'; }
			if ( slug.indexOf( 'line' ) !== -1 )  { return 'dtm-line-'; }
			if ( slug.indexOf( 'font' ) !== -1 )  { return 'dtm-font-'; }
		}
		return null;
	}

	/**
	 * Adds or removes a class from the module's Extra Classes input.
	 * Enforces mutual exclusion within the same prefix group.
	 * Returns null when no Extra Classes field is found (sub-element form).
	 * @returns {boolean|null}
	 */
	function toggleModuleClass( form, cls, forceRemove ) {
		var input = getExtraClassesInput( form );
		if ( ! input ) {
			return null; // Sub-element form — caller handles fallback via applyClassToIframeElement()
		}
		var classes = ( input.value || '' ).split( /\s+/ ).filter( Boolean );
		var idx     = classes.indexOf( cls );

		if ( forceRemove || idx !== -1 ) {
			// Remove
			classes = classes.filter( function ( c ) { return c !== cls; } );
		} else {
			// Mutual exclusion: remove same-prefix classes before adding
			var prefix = getDTMClassPrefix( cls );
			if ( prefix ) {
				classes = classes.filter( function ( c ) { return c.indexOf( prefix ) !== 0; } );
			}
			classes.push( cls );
		}

		input.value = classes.join( ' ' ).trim();
		input.dispatchEvent( new Event( 'input',  { bubbles: true } ) );
		input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		$( input ).trigger( 'change' );

		return ! forceRemove && idx === -1;
	}

	/** Remove all classes with a given prefix from the Extra Classes input */
	function removePrefixedFromInput( form, prefix ) {
		var input = getExtraClassesInput( form );
		if ( ! input ) { return; }
		var filtered = ( input.value || '' ).split( /\s+/ ).filter( function ( c ) { return c.indexOf( prefix ) !== 0; } );
		input.value = filtered.join( ' ' ).trim();
		input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		$( input ).trigger( 'change' );
	}

	/** Sync chip active states against the current Extra Classes value */
	function refreshSettingsChips( form, tabContent ) {
		var input   = getExtraClassesInput( form );
		var current = input ? ( input.value || '' ).split( /\s+/ ).filter( Boolean ) : [];
		tabContent.querySelectorAll( '[data-dtm-class]' ).forEach( function ( chip ) {
			chip.classList.toggle( 'dtm-st-chip--active', current.indexOf( chip.getAttribute( 'data-dtm-class' ) ) !== -1 );
		} );
		refreshAppliedList( form, tabContent );
	}

	/** Rebuild the applied-classes list from the current Extra Classes input */
	function refreshAppliedList( form, tabContent ) {
		var input    = getExtraClassesInput( form );
		var current  = input ? ( input.value || '' ).split( /\s+/ ).filter( Boolean ) : [];
		var list     = tabContent.querySelector( '#dtm-st-applied-list' );
		if ( ! list ) { return; }

		var dtmCls = current.filter( function ( c ) { return c.indexOf( 'dtm-' ) === 0; } );
		if ( ! dtmCls.length ) {
			list.innerHTML = '<span class="dtm-st-applied-empty">None yet</span>';
			return;
		}
		list.innerHTML = dtmCls.map( function ( cls ) {
			return '<span class="dtm-st-applied-tag">' + esc( cls )
			     + '<button class="dtm-st-applied-remove" data-dtm-remove="' + esc( cls ) + '" title="Remove">×</button>'
			     + '</span>';
		} ).join( '' );
	}

	/** Infer module type from the settings panel title */
	function getModuleType( form ) {
		var titleEl = form.querySelector( '.fl-lightbox-title' );
		if ( ! titleEl ) { return 'generic'; }
		var text = titleEl.textContent.toLowerCase().trim();
		if ( text.indexOf( 'button' ) !== -1 )                                { return 'button';  }
		if ( text.indexOf( 'heading' ) !== -1 )                               { return 'heading'; }
		if ( text.indexOf( 'text' ) !== -1 || text.indexOf( 'rich' ) !== -1 ) { return 'text';    }
		if ( text.indexOf( 'photo' ) !== -1 || text.indexOf( 'image' ) !== -1 ) { return 'image'; }
		if ( text.indexOf( 'video' ) !== -1 )                                 { return 'video';   }
		if ( text.indexOf( 'row' ) !== -1 )                                   { return 'row';     }
		return 'generic';
	}

	/* ═══════════════════════════════════════════════════════════════════
	 * Direct Class Application to Iframe Elements
	 * ═══════════════════════════════════════════════════════════════════ */

	function setupIframeTracking() {
		var iframe = document.querySelector( '#fl-builder-ui-iframe' );
		if ( ! iframe ) { setTimeout( setupIframeTracking, 600 ); return; }

		function attach() {
			try {
				if ( ! iframe.contentDocument || ! iframe.contentDocument.body ) { return; }
				iframe.contentDocument.addEventListener( 'click', function ( e ) {
					var t = e.target;
					lastIframeTarget = ( t && t.nodeType === 3 ) ? t.parentElement : t;
				}, true );
			} catch ( err ) {}
		}

		if ( iframe.contentDocument && iframe.contentDocument.body ) { attach(); }
		else { iframe.addEventListener( 'load', function onL() { iframe.removeEventListener( 'load', onL ); attach(); } ); }
	}

	function applyClassToElement( el, slug, hex ) {
		var res    = detectElType( el );
		if ( ! res.el ) { return false; }
		var target = res.el, type = res.type;
		var colors = ( DTM.tokens && DTM.tokens.colors ) || [];

		if ( type === 'button' ) {
			removeDTMColorClasses( target, 'dtm-bg-' );
			removeDTMColorClasses( target, 'dtm-text-' );
			target.classList.add( 'dtm-bg-' + slug );
			var cc = getContrastTextClass( hex, colors );
			if ( cc ) { target.classList.add( cc ); }
		} else if ( type === 'heading' || type === 'text' ) {
			removeDTMColorClasses( target, 'dtm-text-' );
			target.classList.add( 'dtm-text-' + slug );
		} else {
			removeDTMColorClasses( target, 'dtm-bg-' );
			target.classList.add( 'dtm-bg-' + slug );
		}
		return true;
	}

	function detectElType( el ) {
		if ( ! el ) { return { el: null, type: null }; }
		var c = el, d = 0;
		while ( c && d++ < 10 ) {
			var tag = c.tagName ? c.tagName.toLowerCase() : '';
			var cls = c.classList || { contains: function () { return false; } };
			if ( tag === 'button' || tag === 'a' || cls.contains( 'fl-button' ) || c.getAttribute( 'role' ) === 'button' ) { return { el: c, type: 'button' }; }
			if ( /^h[1-6]$/.test( tag ) ) { return { el: c, type: 'heading' }; }
			if ( [ 'p', 'span', 'strong', 'em', 'li', 'td', 'blockquote', 'label' ].indexOf( tag ) !== -1 ) { return { el: c, type: 'text' }; }
			if ( cls.contains( 'fl-module-content' ) ) { return { el: c, type: 'container' }; }
			if ( cls.contains( 'fl-module' ) || cls.contains( 'fl-row' ) || cls.contains( 'fl-col' ) ) { return { el: c, type: 'container' }; }
			c = c.parentElement;
		}
		return { el: el, type: 'generic' };
	}

	function getContrastTextClass( hex, colors ) {
		if ( ! colors || ! colors.length ) { return null; }
		var h = String( hex ).replace( '#', '' );
		if ( h.length !== 6 ) { return null; }
		var r = parseInt( h.substr( 0, 2 ), 16 ) / 255;
		var g = parseInt( h.substr( 2, 2 ), 16 ) / 255;
		var b = parseInt( h.substr( 4, 2 ), 16 ) / 255;
		var bgLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
		var needsDark = bgLum > 0.4;
		var best = null, bestScore = -1;
		colors.forEach( function ( token ) {
			if ( ! token.value || ! token.slug ) { return; }
			var h2 = token.value.replace( '#', '' );
			if ( h2.length !== 6 ) { return; }
			var lum = 0.2126 * parseInt( h2.substr( 0, 2 ), 16 ) / 255
			        + 0.7152 * parseInt( h2.substr( 2, 2 ), 16 ) / 255
			        + 0.0722 * parseInt( h2.substr( 4, 2 ), 16 ) / 255;
			var score = needsDark ? ( 1 - lum ) : lum;
			if ( score > bestScore ) { bestScore = score; best = token; }
		} );
		return best ? ( 'dtm-text-' + best.slug ) : null;
	}

	function removeDTMColorClasses( el, prefix ) {
		if ( ! el || ! el.className ) { return; }
		var filtered = [];
		el.className.split( /\s+/ ).forEach( function ( c ) { if ( c.indexOf( prefix ) !== 0 ) { filtered.push( c ); } } );
		el.className = filtered.join( ' ' ).trim();
	}

	/* ═══════════════════════════════════════════════════════════════════
	 * Utils
	 * ═══════════════════════════════════════════════════════════════════ */

	function copyToClipboard( text ) {
		var done = function () { showToast( '✓ Copied: ' + text, 'success' ); };
		if ( navigator.clipboard ) { navigator.clipboard.writeText( text ).then( done ).catch( fb ); }
		else { fb(); }
		function fb() {
			try {
				var el = document.createElement( 'textarea' );
				el.value = text; el.style.cssText = 'position:fixed;opacity:0';
				document.body.appendChild( el ); el.select();
				document.execCommand( 'copy' ); document.body.removeChild( el ); done();
			} catch ( e ) { showToast( 'Copy failed: ' + text, 'error' ); }
		}
	}

	function showToast( message, type ) {
		var toast = document.getElementById( 'dtm-bb-toast' );
		if ( ! toast ) { return; }
		toast.textContent = message;
		toast.className   = 'dtm-bb-toast dtm-bb-toast--' + ( type || 'info' ) + ' dtm-bb-toast--visible';
		clearTimeout( toast._timer );
		toast._timer = setTimeout( function () { toast.classList.remove( 'dtm-bb-toast--visible' ); }, 3000 );
	}

	function debounce( fn, delay ) {
		var t;
		return function () { clearTimeout( t ); t = setTimeout( fn, delay ); };
	}

	function toPx( t ) {
		var m = String( t.value ).match( /^([\d.]+)(px|rem|em)?$/ );
		if ( ! m ) { return 0; }
		return ( m[ 2 ] === 'rem' || m[ 2 ] === 'em' ) ? parseFloat( m[ 1 ] ) * 16 : parseFloat( m[ 1 ] );
	}

	function esc( str ) {
		return String( str ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
	}

	/* -----------------------------------------------------------------------
	 * Fallback para sub-elementos sin campo Extra Classes
	 * (e.g. individual button in Button Group, list item)
	 * Aplica la clase directamente al elemento rastreado en el iframe.
	 * El cambio es visual e inmediato; no persiste al guardar BB.
	 * For a persistent assignment, use Extra Classes on the parent module.
	 * --------------------------------------------------------------------- */

	function applyClassToIframeElement( chip ) {
		if ( ! lastIframeTarget ) {
			showToast( '⚠ Click an element in the editor first, then apply', 'info' );
			return;
		}

		var cls    = chip.getAttribute( 'data-dtm-class' );
		var hex    = chip.getAttribute( 'data-dtm-hex' )  || '';
		var colors = ( DTM.tokens && DTM.tokens.colors )  || [];

		var result = detectElType( lastIframeTarget );
		var target = result.el || lastIframeTarget;
		var type   = result.type;

		if ( cls.indexOf( 'dtm-bg-' ) === 0 ) {
			removeDTMColorClasses( target, 'dtm-bg-' );
			target.classList.add( cls );
			// Auto-contrast for buttons
			if ( type === 'button' && hex ) {
				var cc = getContrastTextClass( hex, colors );
				if ( cc ) {
					removeDTMColorClasses( target, 'dtm-text-' );
					target.classList.add( cc );
				}
			}
		} else if ( cls.indexOf( 'dtm-text-' ) === 0 ) {
			removeDTMColorClasses( target, 'dtm-text-' );
			target.classList.add( cls );
		} else if ( cls.indexOf( 'dtm-border-' ) === 0 ) {
			removeDTMColorClasses( target, 'dtm-border-' );
			target.classList.add( cls );
		} else {
			// Typography or spacing — additive, no prefix group to remove
			target.classList.add( cls );
		}

		showToast( '✓ Class applied — save the parent module to persist it', 'success' );
	}

} )( jQuery );