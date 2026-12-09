import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import spawn from 'cross-spawn';
import { ensureCorrectCwd } from './utils.mjs';

ensureCorrectCwd();

// WP-CLI 2.x removes extracted strings from its input PO files.
const sourceDir = mkdtempSync( join( tmpdir(), 'fau-i18n-' ) );
try {
	for ( const name of readdirSync( 'languages' ) ) {
		if ( name.endsWith( '.po' ) ) {
			copyFileSync( join( 'languages', name ), join( sourceDir, name ) );
		}
	}

	const result = spawn.sync(
		'wp',
		[
			'i18n',
			'make-json',
			sourceDir,
			'languages/',
			'--use-map=build/map.json',
		],
		{ stdio: 'inherit' }
	);
	if ( result.error ) {
		throw result.error;
	}
	process.exitCode = result.status ?? 1;
} finally {
	rmSync( sourceDir, { recursive: true, force: true } );
}
