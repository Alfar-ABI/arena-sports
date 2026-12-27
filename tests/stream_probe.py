"""Check the local live demo over HTTP, without following redirects."""
import json
import re
import time
from http.client import HTTPConnection


def probe(origin):
    match = re.fullmatch(r'http://127\.0\.0\.1:([1-9][0-9]{0,4})', origin)
    if not match or int(match[1]) > 65535:
        raise ValueError('Expected an explicit loopback port')
    port = int(match[1])

    def get(path, mime, status=200):
        conn = HTTPConnection('127.0.0.1', port, timeout=5)
        try:
            conn.request('GET', path)
            response = conn.getresponse()
            assert response.status == status, (path, response.status)
            assert response.headers.get_content_type() == mime, path
            if path.startswith('/api/'):
                assert 'no-store' in response.getheader('Cache-Control', ''), path
            return response.read()
        finally:
            conn.close()

    playlist = '/api/demo/live.m3u8'
    request = '/api/playback?event='
    assert json.loads(get(request + 'fr-sn', 'application/json')) == {
        'mode': 'demo', 'url': playlist,
    }
    assert json.loads(get(request + 'missing', 'application/json', 404)) == {
        'mode': 'offline',
    }

    def snapshot():
        lines = get(playlist, 'application/vnd.apple.mpegurl').decode().splitlines()
        assert lines[0] == '#EXTM3U' and '#EXT-X-ENDLIST' not in lines
        assert '#EXT-X-TARGETDURATION:2' in lines
        sequence, = [int(line.split(':')[1]) for line in lines
                     if line.startswith('#EXT-X-MEDIA-SEQUENCE:')]
        segments = [line for line in lines if line and not line.startswith('#')]
        expected = [f'/demo/feed{i % 6}.ts' for i in range(sequence, sequence + 5)]
        assert segments == expected, 'Unexpected URLs or ordering'
        assert lines.count('#EXTINF:2.000,') == 5
        return sequence, expected

    first, before = snapshot()
    time.sleep(2.2)
    last, after = snapshot()
    assert last > first, 'Playlist did not advance'
    for path in sorted(set(before + after)):
        data = get(path, 'video/mp2t')
        assert data and len(data) % 188 == 0 and all(b == 0x47 for b in data[::188]), path
    print('HLS HTTP probe OK, sequence advanced by', last - first, flush=True)
