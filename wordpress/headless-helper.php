<?php
/**
 * Plugin Name: Headless Helper
 * Description: REST API endpoints for headless WordPress: menus, settings, CORS, and ACF REST support.
 * Version: 1.0.0
 * Author: Astro WordPress Starter
 *
 * Installation: Copy this file to wp-content/mu-plugins/headless-helper.php
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// ---------------------------------------------------------------------------
// REST API: Menu endpoints
// ---------------------------------------------------------------------------

add_action( 'rest_api_init', function () {

	// List registered menu locations
	register_rest_route( 'headless-helper/v1', '/menus', [
		'methods'             => 'GET',
		'callback'            => function () {
			$locations = get_nav_menu_locations();
			$result    = [];

			foreach ( $locations as $location => $menu_id ) {
				$menu = wp_get_nav_menu_object( $menu_id );
				$result[ $location ] = $menu ? $menu->name : null;
			}

			return rest_ensure_response( $result );
		},
		'permission_callback' => '__return_true',
	] );

	// Get menu items for a specific location
	register_rest_route( 'headless-helper/v1', '/menus/(?P<location>[a-zA-Z0-9_-]+)', [
		'methods'             => 'GET',
		'callback'            => function ( WP_REST_Request $request ) {
			$location  = $request->get_param( 'location' );
			$locations = get_nav_menu_locations();

			if ( ! isset( $locations[ $location ] ) ) {
				return new WP_Error(
					'menu_not_found',
					"Menu location '{$location}' not found.",
					[ 'status' => 404 ]
				);
			}

			$menu_id = $locations[ $location ];
			$items   = wp_get_nav_menu_items( $menu_id );

			if ( ! $items ) {
				return rest_ensure_response( [] );
			}

			$result = [];
			foreach ( $items as $item ) {
				$result[] = [
					'id'         => (int) $item->ID,
					'title'      => [ 'rendered' => $item->title ],
					'url'        => $item->url,
					'menu_order' => (int) $item->menu_order,
					'parent'     => (int) $item->menu_item_parent,
					'object'     => $item->object,
					'object_id'  => (int) $item->object_id,
					'type'       => $item->type,
					'classes'    => array_filter( (array) $item->classes ),
				];
			}

			return rest_ensure_response( $result );
		},
		'permission_callback' => '__return_true',
	] );

	// Site settings (front page, blog page)
	register_rest_route( 'headless-helper/v1', '/settings', [
		'methods'             => 'GET',
		'callback'            => function () {
			return rest_ensure_response( [
				'show_on_front'  => get_option( 'show_on_front', 'posts' ),
				'page_on_front'  => (int) get_option( 'page_on_front', 0 ),
				'page_for_posts' => (int) get_option( 'page_for_posts', 0 ),
			] );
		},
		'permission_callback' => '__return_true',
	] );
} );

// ---------------------------------------------------------------------------
// CORS headers
// ---------------------------------------------------------------------------
// Localhost is always allowed for development.
// For production, define HEADLESS_FRONTEND_URL in wp-config.php:
//   define( 'HEADLESS_FRONTEND_URL', 'https://your-frontend.com' );

add_action( 'rest_api_init', function () {
	remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );

	add_filter( 'rest_pre_serve_request', function ( $value ) {
		$origin = get_http_origin();
		if ( ! $origin ) {
			return $value;
		}

		$allowed = false;

		// Always allow localhost for development
		if ( preg_match( '#^https?://localhost(:\d+)?$#', $origin ) ) {
			$allowed = true;
		}

		// Allow configured frontend URL in production
		if ( ! $allowed && defined( 'HEADLESS_FRONTEND_URL' ) && HEADLESS_FRONTEND_URL ) {
			$frontend = rtrim( HEADLESS_FRONTEND_URL, '/' );
			$allowed  = ( rtrim( $origin, '/' ) === $frontend );
		}

		if ( $allowed ) {
			header( 'Access-Control-Allow-Origin: ' . esc_url_raw( $origin ) );
			header( 'Access-Control-Allow-Methods: GET, OPTIONS' );
			header( 'Access-Control-Allow-Headers: Authorization, Content-Type' );
			header( 'Access-Control-Allow-Credentials: true' );
		}

		return $value;
	} );
}, 15 );

// ---------------------------------------------------------------------------
// Enable ACF fields in REST API
// ---------------------------------------------------------------------------

add_filter( 'acf/settings/show_admin', '__return_true' );

// Expose all ACF field groups to the REST API
add_filter( 'acf/rest_api/field_settings/show_in_rest', '__return_true' );

// Fallback: manually register ACF fields for the REST API
add_action( 'rest_api_init', function () {
	if ( ! function_exists( 'acf_get_field_groups' ) ) {
		return;
	}

	$post_types = get_post_types( [ 'public' => true ], 'names' );

	foreach ( $post_types as $post_type ) {
		register_rest_field( $post_type, 'acf', [
			'get_callback' => function ( $object ) {
				if ( ! function_exists( 'get_fields' ) ) {
					return null;
				}
				return get_fields( $object['id'] ) ?: null;
			},
			'schema'       => null,
		] );
	}
} );
