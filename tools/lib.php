<?php
// lib - what the library's tools share: fetching over HTTPS within a budget, one file out of a gzipped tar, a file of
// an npm package checked against its sha512, and every class of the library's stylesheets.

/** The body at $url over HTTPS within two minutes, or an exception naming the address. */
function TOOL__Fetch(string $url): string
{
	$ch = curl_init($url);
	curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 120, CURLOPT_USERAGENT => 'REDZ.UI tools', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
	$body = curl_exec($ch);
	$status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
	if (!is_string($body) || $status !== 200) {
		throw new RuntimeException('cannot fetch ' . $url . ': ' . ($status ?: curl_error($ch)));
	}
	return $body;
}

/** Writes the body at $url into $file over HTTPS within ten minutes, through a part file renamed at the end. */
function TOOL__Download(string $url, string $file): void
{
	$part = $file . '.part';
	$out = fopen($part, 'wb');
	$ch = curl_init($url);
	curl_setopt_array($ch, [CURLOPT_FILE => $out, CURLOPT_FOLLOWLOCATION => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 600, CURLOPT_USERAGENT => 'REDZ.UI tools', CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
	$ok = curl_exec($ch);
	$status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
	fclose($out);
	if ($ok !== true || $status !== 200) {
		@unlink($part);
		throw new RuntimeException('cannot download ' . $url . ': ' . ($status ?: curl_error($ch)));
	}
	rename($part, $file);
}

/** The file $name inside a gzipped tar archive. */
function TOOL__TarFile(string $tgz, string $name): string
{
	$tar = gzdecode($tgz);
	if ($tar === false) {
		throw new RuntimeException('the package is not gzip');
	}
	$at = 0;
	$long = '';
	while ($at + 512 <= strlen($tar)) {
		$head = substr($tar, $at, 512);
		if (trim($head, "\0") === '') {
			break;
		}
		$size = (int)octdec(trim(substr($head, 124, 12), " \0"));
		$prefix = rtrim(substr($head, 345, 155), "\0");
		$path = $long !== '' ? $long : ($prefix === '' ? '' : $prefix . '/') . rtrim(substr($head, 0, 100), "\0");
		$long = '';
		$body = substr($tar, $at + 512, $size);
		if ($head[156] === 'x' && preg_match('~\d+ path=([^\n]+)\n~', $body, $m) === 1) {
			$long = $m[1];
		} elseif ($path === $name) {
			return $body;
		}
		$at += 512 + (int)ceil($size / 512) * 512;
	}
	throw new RuntimeException('the package has no ' . $name);
}

/** The file $name of npm package $package at $version (a version or a tag), checked against the registry's sha512 -
 *  and against $integrity when given; answers the version, the integrity and the file. */
function TOOL__NpmFile(string $package, string $version, string $name, string $integrity = ''): array
{
	$meta = json_decode(TOOL__Fetch('https://registry.npmjs.org/' . $package . '/' . rawurlencode($version)), true, 512, JSON_THROW_ON_ERROR);
	$published = (string)($meta['dist']['integrity'] ?? '');
	if ($integrity !== '' && $published !== $integrity) {
		throw new RuntimeException($package . ' ' . $version . ' is published as ' . $published . ', not the pinned ' . $integrity);
	}
	$tgz = TOOL__Fetch((string)$meta['dist']['tarball']);
	if (!str_starts_with($published, 'sha512-') || !hash_equals(substr($published, 7), base64_encode(hash('sha512', $tgz, true)))) {
		throw new RuntimeException($package . ' ' . $version . ' does not match its sha512 ' . $published);
	}
	return ['version' => (string)$meta['version'], 'integrity' => $published, 'body' => TOOL__TarFile($tgz, $name)];
}

/**
 * The classes a stylesheet's selectors name, unescaped, in their order; at-rules' preludes and url()s left out.
 * @return list<string>
 */
function TOOL__CssClasses(string $css): array
{
	$css = (string)preg_replace(['~/\*.*?\*/~s', '~url\([^)]*\)~'], '', $css);
	preg_match_all('~([^{}]+)\{~', $css, $selectors);
	$classes = [];
	foreach ($selectors[1] as $selector) {
		if (str_starts_with(trim($selector), '@')) {
			continue;
		}
		preg_match_all('~\.((?:\\\\[0-9a-f]{1,6} ?|\\\\.|[\w-])+)~', $selector, $found);
		foreach ($found[1] as $class) {
			$classes[] = (string)preg_replace_callback('~\\\\([0-9a-f]{1,6}) ?|\\\\(.)~', fn(array $m): string => ($m[2] ?? '') !== '' ? $m[2] : mb_chr((int)hexdec($m[1])), $class);
		}
	}
	return $classes;
}

// Each package file of dist/ by its source, which tools/build.php builds it from.
const TOOL_PACKAGE_SOURCES =['css/redz-ui-charts.min.css' => 'charts/charts.css', 'js/redz-ui-charts.min.js' => 'charts/charts.js', 'css/redz-ui-calendar.min.css' => 'calendar/calendar.css', 'js/redz-ui-calendar.min.js' => 'calendar/calendar.js', 'css/redz-ui-frame.min.css' => 'frame/frame.css', 'js/redz-ui-frame.min.js' => 'frame/frame.js', 'css/redz-ui-document.min.css' => 'document/document.css', 'js/redz-ui-document.min.js' => 'document/document.js', 'css/redz-ui-media.min.css' => 'media/media.css', 'css/redz-ui-crop.min.css' => 'crop/crop.css', 'js/redz-ui-crop.min.js' => 'crop/crop.js', 'js/redz-ui-qr.min.js' => 'qr/qr.js', 'css/redz-ui-qr-scan.min.css' => 'qr/scan.css', 'js/redz-ui-qr-scan.min.js' => 'qr/scan.js', 'css/redz-ui-message.min.css' => 'message/message.css', 'js/redz-ui-message.min.js' => 'message/message.js', 'css/redz-ui-translation.min.css' => 'translation/translation.css', 'js/redz-ui-translation.min.js' => 'translation/translation.js', 'css/redz-ui-signin.min.css' => 'signin/signin.css', 'js/redz-ui-signin.min.js' => 'signin/signin.js', 'js/redz-ui-proof.min.js' => 'proof/proof.js', 'css/redz-ui-editor.min.css' => 'editor/editor.css', 'js/redz-ui-editor.min.js' => 'editor/editor.js', 'css/redz-ui-editor-surface.min.css' => 'editor/surface.css'];

/**
 * Every class of the library's stylesheets, unescaped - components, utilities with their prefixes, icons, and the
 * packages' as the docs link them (tools/docs.json's "packages"), read from their sources, and the classes a consumer
 * writes that only a script reads - with the docs page of its stylesheet ('' for the base layers).
 * @return array<string, string>
 */
function TOOL__Classes(): array
{
	$sheets = [];
	foreach ([...glob(dirname(__DIR__) . '/css/*.css'), ...glob(dirname(__DIR__) . '/css/components/*.css')] as $file) {
		$page = basename($file, '.css');
		$sheets[$file] = in_array($page, ['base', 'reset', 'tokens', 'scales', 'layers', 'index'], true) ? '' : $page;
	}
	foreach (json_decode((string)file_get_contents(__DIR__ . '/docs.json'), true, 512, JSON_THROW_ON_ERROR)['packages'] ?? [] as $page => $files) {
		foreach (array_filter($files, fn(string $file): bool => str_ends_with($file, '.css')) as $file) {
			$sheets[dirname(__DIR__) . '/' . (TOOL_PACKAGE_SOURCES[substr($file, strlen('dist/'))] ?? $file)] = $page;
		}
	}
	$classes = ['nav-overflow-keep' => ['nav']];
	foreach ($sheets as $file => $page) {
		foreach (TOOL__CssClasses((string)file_get_contents($file)) as $class) {
			$classes[$class][] = $page;
		}
	}
	ksort($classes, SORT_STRING);
	foreach ($classes as $class => $pages) {
		$named = array_filter($pages, fn(string $page): bool => $page !== '' && ($class === $page || str_starts_with($class, $page . '-')));
		$classes[$class] = $named === [] ? $pages[0] : reset($named);
	}
	return $classes;
}
