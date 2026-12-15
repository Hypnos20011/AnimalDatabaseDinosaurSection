export const LOW_RESOLUTION_WIDTH = 800;

function decodedSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function wikimediaFileKey(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (host === 'upload.wikimedia.org' || host === 'thumb.wikimedia.org') {
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments[0]?.toLowerCase() !== 'wikipedia') return null;

    const language = segments[1]?.toLowerCase();
    if (!language || (language !== 'commons' && !/^[a-z]{2,3}$/.test(language))) return null;

    let fileSegments = segments.slice(2);
    if (fileSegments[0]?.toLowerCase() === 'thumb') fileSegments = fileSegments.slice(1);
    const fileName = fileSegments[2];
    return fileName ? fileKey(language, decodedSegment(fileName)) : null;
  }

  const language =
    host === 'commons.wikimedia.org' || host === 'www.commons.wikimedia.org'
      ? 'commons'
      : host.match(/^([a-z]{2,3})\.wikipedia\.org$/)?.[1];
  if (!language) return null;

  const path = decodedSegment(url.pathname);
  const pageTitle =
    path.match(/^\/wiki\/(File:.+)$/i)?.[1] ??
    (path.toLowerCase() === '/w/index.php' ? url.searchParams.get('title') : null);
  if (!pageTitle || !/^File:/i.test(pageTitle)) return null;
  return fileKey(language, pageTitle.slice(5));
}

function fileKey(language: string, value: string): string {
  const name = value.replaceAll('_', ' ');
  const [first, ...rest] = Array.from(name);
  const fileKey = first ? `${first.toLowerCase()}${rest.join('')}` : name;
  return language === 'commons' ? `commons:${fileKey}` : `wikipedia-${language}:${fileKey}`;
}

function openverseIdFromUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== 'https:' ||
      (host !== 'openverse.org' && host !== 'www.openverse.org') ||
      url.port ||
      url.username ||
      url.password ||
      url.hash
    ) {
      return null;
    }

    const match = url.pathname.match(
      /^\/(?:[a-z]{2,3}\/)?image\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i,
    );
    return match?.[1]?.toLowerCase() ?? null;
  } catch {
    return null;
  }
}

function inaturalistPhotoId(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      (url.hostname.toLowerCase() !== 'static.inaturalist.org' &&
        url.hostname.toLowerCase() !== 'inaturalist-open-data.s3.amazonaws.com')
    ) {
      return null;
    }

    const match = url.pathname.match(
      /^\/photos\/(\d+)\/(?:square|small|medium|large|original)\.(?:jpe?g|png)$/i,
    );
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

function normalizeWikimediaThumb(value: string): string {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      (host !== 'upload.wikimedia.org' && host !== 'thumb.wikimedia.org') ||
      !url.pathname.includes('/thumb/')
    ) {
      return value;
    }

    return `${url.protocol}//${url.hostname}${url.pathname.replace(/\/\d+px-/g, '/1280px-')}`;
  } catch {
    return value;
  }
}

function normalizeUrl(value: string): string {
  try {
    const url = new URL(value);
    if (!url.search) return normalizeWikimediaThumb(value);

    const queryParts = url.search.slice(1).split('&').filter(Boolean);
    const retainedParts = queryParts.filter((part) => {
      const separator = part.indexOf('=');
      const key = separator < 0 ? part : part.slice(0, separator);
      return !decodedSegment(key).toLowerCase().startsWith('utm_');
    });
    const queryStart = value.indexOf('?');
    const fragmentStart = value.indexOf('#', queryStart);
    const baseUrl =
      fragmentStart < 0
        ? value.slice(0, queryStart)
        : value.slice(0, queryStart) + value.slice(fragmentStart);
    const cleaned =
      retainedParts.length === 0
        ? baseUrl
        : value.slice(0, queryStart) +
          '?' +
          retainedParts.join('&') +
          (fragmentStart < 0 ? '' : value.slice(fragmentStart));
    return normalizeWikimediaThumb(cleaned);
  } catch {
    return value;
  }
}

export function photoKeys(url: string, openverseId?: string | null): ReadonlySet<string> {
  const keys = new Set<string>();
  const id = openverseId?.trim() || openverseIdFromUrl(url);
  if (id) keys.add(`openverse:${id.toLowerCase()}`);

  const inaturalistId = inaturalistPhotoId(url);
  if (inaturalistId) keys.add(`inaturalist:${inaturalistId}`);

  try {
    const fileKey = wikimediaFileKey(new URL(url));
    if (fileKey) keys.add(fileKey);
  } catch {}

  if (keys.size === 0) keys.add(`url:${normalizeUrl(url)}`);
  return keys;
}
