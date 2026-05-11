<?php
/**
 * Plugin Name:       Design Token Manager
 * Description:       Manage global CSS design tokens (colors, typography, spacing) from the WP admin. No external dependencies.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Pablo Mejía
 * License:           GPL-2.0-or-later
 * Text Domain:       dtm
 */

defined( 'ABSPATH' ) || exit;

define( 'DTM_VERSION', '1.0.0' );
define( 'DTM_DIR',     plugin_dir_path( __FILE__ ) );
define( 'DTM_URL',     plugin_dir_url( __FILE__ ) );
define( 'DTM_OPTION',  'dtm_design_tokens' );
define( 'DTM_NS',      'dtm/v1' );

/* -----------------------------------------------------------------------
 * Default tokens
 * --------------------------------------------------------------------- */

function dtm_defaults(): array {
	return [
		'colors' => [
			[ 'id' => 'c1', 'name' => 'Primary',    'value' => '#3B8BD4', 'slug' => 'color-primary' ],
			[ 'id' => 'c2', 'name' => 'Secondary',  'value' => '#1D9E75', 'slug' => 'color-secondary' ],
			[ 'id' => 'c3', 'name' => 'Accent',     'value' => '#7F77DD', 'slug' => 'color-accent' ],
			[ 'id' => 'c4', 'name' => 'Text',       'value' => '#1A1A1A', 'slug' => 'color-text' ],
			[ 'id' => 'c5', 'name' => 'Background', 'value' => '#FFFFFF', 'slug' => 'color-bg' ],
		],
		'typography' => [
			[ 'id' => 't1', 'name' => 'Font Body',    'value' => '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', 'slug' => 'font-body' ],
			[ 'id' => 't2', 'name' => 'Font Heading', 'value' => 'Georgia, "Times New Roman", serif',                        'slug' => 'font-heading' ],
			[ 'id' => 't3', 'name' => 'Font Mono',    'value' => '"Fira Code", "Courier New", monospace',                    'slug' => 'font-mono' ],
			[ 'id' => 't4', 'name' => 'Size Base',    'value' => '16px',                                                     'slug' => 'font-size-base' ],
			[ 'id' => 't5', 'name' => 'Size Large',   'value' => '20px',                                                     'slug' => 'font-size-lg' ],
			[ 'id' => 't6', 'name' => 'Size XLarge',  'value' => '28px',                                                     'slug' => 'font-size-xl' ],
			[ 'id' => 't7', 'name' => 'Line Height',  'value' => '1.6',                                                      'slug' => 'line-height' ],
		],
		'spacing' => [
			[ 'id' => 's1', 'name' => 'XSmall', 'value' => '4px',  'slug' => 'space-xs' ],
			[ 'id' => 's2', 'name' => 'Small',  'value' => '8px',  'slug' => 'space-sm' ],
			[ 'id' => 's3', 'name' => 'Medium', 'value' => '16px', 'slug' => 'space-md' ],
			[ 'id' => 's4', 'name' => 'Large',  'value' => '24px', 'slug' => 'space-lg' ],
			[ 'id' => 's5', 'name' => 'XLarge', 'value' => '48px', 'slug' => 'space-xl' ],
			[ 'id' => 's6', 'name' => 'XXL',    'value' => '64px', 'slug' => 'space-2xl' ],
		],
	];
}

/* -----------------------------------------------------------------------
 * REST API
 * --------------------------------------------------------------------- */

add_action( 'rest_api_init', function () {

	register_rest_route( DTM_NS, '/tokens', [
		[
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'dtm_get_tokens',
			'permission_callback' => '__return_true',
		],
		[
			'methods'             => WP_REST_Server::CREATABLE,
			'callback'            => 'dtm_save_tokens',
			'permission_callback' => function() {
				return current_user_can( 'manage_options' );
			},
		],
	] );

	register_rest_route( DTM_NS, '/tokens/reset', [
		'methods'             => WP_REST_Server::DELETABLE,
		'callback'            => 'dtm_reset_tokens',
		'permission_callback' => function() {
			return current_user_can( 'manage_options' );
		},
	] );
} );

function dtm_get_tokens() {
	return rest_ensure_response( get_option( DTM_OPTION, dtm_defaults() ) );
}

function dtm_save_tokens( WP_REST_Request $req ) {
	$data = $req->get_json_params();
	if ( empty( $data ) ) {
		return new WP_Error( 'no_data', 'No data received.', [ 'status' => 400 ] );
	}
	$clean = dtm_sanitize( $data );
	update_option( DTM_OPTION, $clean, false );
	return rest_ensure_response( [ 'success' => true, 'tokens' => $clean ] );
}

function dtm_reset_tokens() {
	$defaults = dtm_defaults();
	update_option( DTM_OPTION, $defaults, false );
	return rest_ensure_response( [ 'success' => true, 'tokens' => $defaults ] );
}

function dtm_sanitize( array $data ): array {
	$out = [];
	foreach ( [ 'colors', 'typography', 'spacing' ] as $group ) {
		$out[ $group ] = [];
		foreach ( (array) ( $data[ $group ] ?? [] ) as $t ) {
			$out[ $group ][] = [
				'id'    => sanitize_text_field( $t['id']    ?? uniqid( $group . '-' ) ),
				'name'  => sanitize_text_field( $t['name']  ?? '' ),
				'value' => sanitize_text_field( $t['value'] ?? '' ),
				'slug'  => sanitize_title(      $t['slug']  ?? '' ),
			];
		}
	}
	return $out;
}

/* -----------------------------------------------------------------------
 * Admin menu + page
 * --------------------------------------------------------------------- */

add_action( 'admin_menu', function () {
	add_menu_page(
		__( 'Design Tokens', 'dtm' ),
		__( 'Design Tokens', 'dtm' ),
		'manage_options',
		'design-token-manager',
		function() { echo '<div id="dtm-root"></div>'; },
		'dashicons-art',
		25
	);
} );

/* -----------------------------------------------------------------------
 * Enqueue scripts (admin page only)
 * --------------------------------------------------------------------- */

add_action( 'admin_enqueue_scripts', function ( string $hook ) {
	if ( 'toplevel_page_design-token-manager' !== $hook ) {
		return;
	}

	$asset_file = DTM_DIR . 'build/index.asset.php';
	$asset      = file_exists( $asset_file )
		? require $asset_file
		: [ 'dependencies' => [ 'wp-element', 'wp-components', 'wp-api-fetch' ], 'version' => DTM_VERSION ];

	wp_enqueue_style( 'wp-components' );

	wp_enqueue_style(
		'dtm-admin',
		DTM_URL . 'build/style-index.css',
		[ 'wp-components' ],
		$asset['version']
	);

	wp_enqueue_script(
		'dtm-admin',
		DTM_URL . 'build/index.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);

	wp_localize_script( 'dtm-admin', 'dtmConfig', [
		'restUrl'   => rest_url( 'dtm/v1/tokens' ),
		'resetUrl'  => rest_url( 'dtm/v1/tokens/reset' ),
		'nonce'     => wp_create_nonce( 'wp_rest' ),
		'version'   => DTM_VERSION,
	] );
} );



function dtm_generate_utility_classes(): string {
	$tokens = get_option( DTM_OPTION );
	if ( empty( $tokens ) ) {
		return '';
	}

	// Per-module rules: [ bg_selector, text_selector, [ border_selector, border_property ] ]
	// rich-text is handled separately — its module wrapper IS the content node.
	$modules = [
		'button'       => [ '.fl-button, .fl-button:hover',  '.fl-button-text',            [ '.fl-button, .fl-button:hover', 'border-color'     ] ],
		'button-group' => [ '.fl-button, .fl-button:hover',  '.fl-button-text',            [ '.fl-button, .fl-button:hover', 'border-color'     ] ],
		'heading'      => [ '.fl-heading',                   '.fl-heading-text',           [ '.fl-heading',                  'border-color'     ] ],
		'html'         => [ '.fl-html',                      '.fl-html',                   [ '.fl-html',                     'border-color'     ] ],
		'list'         => [ '.fl-list',                      '.fl-list-item-content-text', [ '.fl-list-item',                'border-color'     ] ],
		'photo'        => [ '.fl-photo-content',             null,                         [ '.fl-photo-img',                'border-color'     ] ],
		'separator'    => [ '.fl-separator',                 null,                         [ '.fl-separator',                'border-top-color' ] ],
		'audio'        => [ '.fl-audio',                     null,                         [ '.fl-audio',                    'border-color'     ] ],
		'video'        => [ '.fl-video',                     null,                         [ '.fl-video',                    'border-color'     ] ],
	];
 
	// Text-bearing elements inside a rich-text module
	$rich_text_targets = [
		'p', 'span', 'a', 'li', 'blockquote', 'cite', 'label',
		'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
		'strong', 'em', 'b', 'i', 'u', 's', 'code', 'pre',
	];
 
	$lines = [];
 
	/* Colors */
	foreach ( (array) ( $tokens['colors'] ?? [] ) as $t ) {
		if ( empty( $t['slug'] ) || empty( $t['value'] ) ) {
			continue;
		}
		$slug = esc_attr( $t['slug'] );
		$var  = "--dtm-{$slug}";
 
		// Generic utility classes — for direct HTML element use
		$lines[] = ".dtm-text-{$slug}   { color: var({$var}); }";
		$lines[] = ".dtm-bg-{$slug}     { background-color: var({$var}); }";
		$lines[] = ".dtm-border-{$slug} { border-color: var({$var}); }";
 
		// Per-module overrides: neutralise the generic rule on the wrapper, then
		// re-apply the property to the correct inner element with higher specificity.
		foreach ( $modules as $mod => [ $bg_inner, $text_inner, $border_rule ] ) {
			$w = ".fl-module-{$mod}";
 
			$lines[] = "{$w}.dtm-bg-{$slug}            { background-color: transparent; }";
			$lines[] = "{$w}.dtm-bg-{$slug} {$bg_inner} { background-color: var({$var}) !important; }";
 
			if ( $text_inner !== null ) {
				$lines[] = "{$w}.dtm-text-{$slug}               { color: inherit; }";
				$lines[] = "{$w}.dtm-text-{$slug} {$text_inner}  { color: var({$var}) !important; }";
			}
 
			if ( $border_rule !== null ) {
				[ $border_inner, $border_prop ] = $border_rule;
				$lines[] = "{$w}.dtm-border-{$slug}                { border-color: transparent; }";
				$lines[] = "{$w}.dtm-border-{$slug} {$border_inner} { {$border_prop}: var({$var}) !important; }";
			}
		}
 
		// rich-text: .fl-module-rich-text and .fl-rich-text are the same node —
		// no descendant selector to target, so rules apply directly to the wrapper.
 
		// Background on the wrapper itself (it IS the visual container — no reset needed)
		$lines[] = ".fl-module-rich-text.dtm-bg-{$slug} { background-color: var({$var}) !important; }";
 
		// Text colour: target the wrapper and all text-bearing child elements explicitly
		$text_selectors = array_map(
			function ( $tag ) use ( $slug ) {
				return ".fl-module-rich-text.dtm-text-{$slug} {$tag}";
			},
			$rich_text_targets
		);
		$lines[] = ".fl-module-rich-text.dtm-text-{$slug},";
		$lines[] = implode( ",\n", $text_selectors );
		$lines[] = "{ color: var({$var}) !important; }";
	}
 
	/* Typography */
	foreach ( (array) ( $tokens['typography'] ?? [] ) as $t ) {
		if ( empty( $t['slug'] ) || ! isset( $t['value'] ) ) {
			continue;
		}
		$slug = esc_attr( $t['slug'] );
		$var  = "--dtm-{$slug}";
 
		if ( false !== strpos( $slug, 'size' ) ) {
			$lines[] = ".dtm-{$slug} { font-size: var({$var}); }";
		} elseif ( false !== strpos( $slug, 'line' ) ) {
			$lines[] = ".dtm-{$slug} { line-height: var({$var}); }";
		} elseif ( false !== strpos( $slug, 'font' ) ) {
			$lines[] = ".dtm-{$slug} { font-family: var({$var}); }";
		}
	}
 
	/* Spacing */
	foreach ( (array) ( $tokens['spacing'] ?? [] ) as $t ) {
		if ( empty( $t['slug'] ) || ! isset( $t['value'] ) ) {
			continue;
		}
		$slug = esc_attr( $t['slug'] );
		$var  = "--dtm-{$slug}";
		$lines[] = ".dtm-p-{$slug}   { padding: var({$var}); }";
		$lines[] = ".dtm-px-{$slug}  { padding-left: var({$var}); padding-right: var({$var}); }";
		$lines[] = ".dtm-py-{$slug}  { padding-top: var({$var}); padding-bottom: var({$var}); }";
		$lines[] = ".dtm-m-{$slug}   { margin: var({$var}); }";
		$lines[] = ".dtm-gap-{$slug} { gap: var({$var}); }";
	}
 
	return implode( "\n", $lines );
}

/* -----------------------------------------------------------------------
 * Inject CSS variables into <head> (frontend + admin)
 * --------------------------------------------------------------------- */

function dtm_inject_css(): void {
	$tokens = get_option( DTM_OPTION );
	if ( empty( $tokens ) ) {
		return;
	}
 
	$var_lines = [];
	foreach ( [ 'colors', 'typography', 'spacing' ] as $group ) {
		foreach ( (array) ( $tokens[ $group ] ?? [] ) as $t ) {
			if ( ! empty( $t['slug'] ) && isset( $t['value'] ) ) {
				$var_lines[] = sprintf( '  --dtm-%s: %s;', esc_attr( $t['slug'] ), esc_attr( $t['value'] ) );
			}
		}
	}
 
	if ( empty( $var_lines ) ) {
		return;
	}
 
	$utility = dtm_generate_utility_classes();
 
	printf(
		"<style id=\"dtm-tokens\">\n:root {\n%s\n}\n%s\n</style>\n",
		implode( "\n", $var_lines ),
		$utility ? "\n" . $utility : ''
	);
}


add_action( 'wp_head',    'dtm_inject_css' );
add_action( 'admin_head', 'dtm_inject_css' );

/* -----------------------------------------------------------------------
 * Activation / deactivation
 * --------------------------------------------------------------------- */

register_activation_hook( __FILE__,   function() { flush_rewrite_rules(); } );
register_deactivation_hook( __FILE__, function() { flush_rewrite_rules(); } );

/* -----------------------------------------------------------------------
 * Beaver Builder integration — loads only when BB is active
 * --------------------------------------------------------------------- */
$_dtm_bb = __DIR__ . '/bb-integration/class-dtm-bb-integration.php';
if ( file_exists( $_dtm_bb ) ) {
    require_once $_dtm_bb;
    DTM_BB_Integration::init();
}