<?php
/**
 * Design Token Manager — Beaver Builder Integration
 *
 * @since 1.1.0
 */

defined( 'ABSPATH' ) || exit;

class DTM_BB_Integration {

	public static function init() {
		add_action( 'wp_enqueue_scripts',            [ __CLASS__, 'enqueue_assets'        ], 999 );
		add_action( 'fl_builder_ui_enqueue_scripts', [ __CLASS__, 'enqueue_js_assets'     ] );
		add_filter( 'fl_builder_color_presets',      [ __CLASS__, 'register_global_colors'] );
	}

	/* CSS — BB does not clear the style queue */
	public static function enqueue_assets() {
		if ( ! self::is_bb_active() ) { return; }
		wp_enqueue_style( 'dtm-bb-panel', DTM_URL . 'bb-integration/dtm-bb-panel.css', [], DTM_VERSION );
	}

	/* JS — in_footer=false: BB's shell page does not call wp_footer() */
	public static function enqueue_js_assets() {
		wp_enqueue_script(
			'dtm-bb-panel',
			DTM_URL . 'bb-integration/dtm-bb-panel.js',
			[ 'jquery' ],
			DTM_VERSION,
			false
		);
		wp_localize_script( 'dtm-bb-panel', 'DTMBBPanel', [
			'tokens'   => get_option( DTM_OPTION, [] ),
			'version'  => DTM_VERSION,
			'adminUrl' => admin_url( 'admin.php?page=design-token-manager' ),
			'siteUrl'  => home_url( '/' ),
		] );
	}

	/* Register DTM colors as BB global color presets */
	public static function register_global_colors( $presets ) {
		$tokens = get_option( DTM_OPTION, [] );
		$colors = $tokens['colors'] ?? [];
		if ( empty( $colors ) ) { return $presets; }
		if ( ! is_array( $presets ) ) { $presets = []; }
		foreach ( $colors as $token ) {
			if ( empty( $token['slug'] ) || empty( $token['value'] ) ) { continue; }
			$hex     = ltrim( $token['value'], '#' );
			$already = false;
			foreach ( $presets as $p ) {
				if ( isset( $p['color'] ) && strtolower( $p['color'] ) === strtolower( $hex ) ) {
					$already = true; break;
				}
			}
			if ( ! $already ) {
				$presets[] = [ 'color' => $hex, 'label' => $token['name'] ];
			}
		}
		return $presets;
	}

	private static function is_bb_active() {
		return class_exists( 'FLBuilderModel' ) && FLBuilderModel::is_builder_active();
	}
}