"""Exercise the production build on a temporary loopback port in fresh Edge contexts."""
from pathlib import Path
from contextlib import contextmanager
import os
import socket
import subprocess
import time
import urllib.request

from PIL import Image, ImageChops
from playwright.sync_api import expect, sync_playwright
from stream_probe import probe

OUT = Path('work/ui')
OUT.mkdir(exist_ok=True, parents=True)
OUTLIERS = []


@contextmanager
def server():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = str(sock.getsockname()[1])
    origin = 'http://127.0.0.1:' + port
    env = dict(os.environ, ARENA_SOURCE='demo', NEXT_TELEMETRY_DISABLED='1')
    process = subprocess.Popen(['node', 'node_modules/next/dist/bin/next', 'start',
                                '-H', '127.0.0.1', '-p', port], env=env)
    try:
        for _ in range(120):
            if process.poll() is not None:
                raise RuntimeError('Next exited early')
            try:
                with urllib.request.urlopen(origin + '/ru', timeout=3) as response:
                    if response.status == 200:
                        break
            except OSError:
                time.sleep(.25)
        else:
            raise TimeoutError('Next did not start')
        yield origin
    finally:
        process.terminate()
        process.wait(timeout=10)


def compare(page, name):
    actual = OUT / (name + '.png')
    page.screenshot(path=actual, animations='disabled')
    baseline = Image.open('docs/reference/' + name + '.png').convert('RGB')
    diff = ImageChops.difference(baseline, Image.open(actual).convert('RGB'))
    diff.save(OUT / ('diff-' + name + '.png'))
    mask = ImageChops.lighter(ImageChops.lighter(*diff.split()[:2]), diff.split()[2])
    changed = sum(mask.histogram()[17:]) / (mask.width * mask.height)
    print(f'{name}  delta>16: {changed:.3%}', flush=True)
    if changed > .005:
        OUTLIERS.append(name)


def check_languages(page, origin, width):
    footer = page.locator('footer')
    for lang, name, home, title, tabs in [
        ('ru', 'Язык сайта', 'Главная', 'Франция — Сенегал', 1),
        ('kk', 'Сайт тілі', 'Басты бет', 'Франция — Сенегал', 2),
    ]:
        footer.locator('summary').focus()
        for _ in range(tabs):
            page.keyboard.press('Tab')
        link = footer.locator(f'a[hreflang="{lang}"]')
        expect(link).to_be_focused()
        assert link.evaluate('a => a.matches(":focus-visible")')
        page.keyboard.press('Enter')
        page.wait_for_url(origin + '/' + lang)
        expect(page.locator('html')).to_have_attribute('lang', lang)
        expect(page.locator('header nav')).to_contain_text(home)
        expect(page.locator('h1')).to_have_text(title)
        switch = footer.get_by_role('navigation', name=name)
        expect(switch.get_by_role('link')).to_have_count(2)
        expect(switch.locator('[aria-current]')).to_have_count(1)
        expect(link).to_have_attribute('aria-current', 'page')
        for code, label in [('ru', 'RU'), ('kk', 'ҚАЗ')]:
            item = switch.get_by_role('link', name=label, exact=True)
            expect(item).to_have_attribute('lang', code)
            expect(item).to_have_attribute('hreflang', code)
            expect(item).to_have_attribute('href', '/' + code)
            assert item.bounding_box()['height'] >= 44
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        footer.screenshot(path=OUT / f'footer-{lang}-{width}.png')


def check_reconnect(page):
    path = '**/api/playback*'
    dialog = page.locator('dialog')
    status = dialog.get_by_role('status')
    watch = page.locator('.actions button').first
    for scenario, expected in [('transient', 2), ('denied', 1), ('close', 1), ('network', 2)]:
        calls = []

        def respond(route):
            calls.append(route.request.method)
            if scenario == 'denied':
                route.fulfill(status=403)
            elif scenario == 'network' and len(calls) == 1:
                route.abort('internetdisconnected')
            elif scenario in ('transient', 'network') and len(calls) > 1:
                route.continue_()
            else:
                route.fulfill(status=503)

        page.route(path, respond)
        watch.click()
        if scenario == 'denied':
            expect(status).to_contain_text('Видео недоступно.')
        else:
            expect(status).to_have_text('Восстанавливаем эфир…')
            if scenario in ('transient', 'network'):
                expect(status).to_contain_text('Демо')
                page.wait_for_function('document.querySelector("video").currentTime > .2')
        page.keyboard.press('Escape')
        dialog.wait_for(state='detached')
        if scenario == 'close':
            page.wait_for_timeout(2500)
        page.unroute(path)
        print('playback', scenario, len(calls), flush=True)
        assert calls == ['GET'] * expected


def check(browser, origin, w, h):
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 700)
    page.set_default_timeout(12500)
    errors, manifests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: manifests.append(r.url) if 'live.m3u8' in r.url else None)
    page.goto(origin)
    page.wait_for_url(origin + '/ru')
    page.evaluate("Array.from(document.images).forEach(i=>i.loading='eager')")
    page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth)")
    page.wait_for_timeout(750)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if w != 320:
        compare(page, f'arena-{w}')
    page.locator('.actions button').last.click()
    page.locator('dialog[open] img').wait_for()
    page.wait_for_timeout(550)
    if w != 320:
        compare(page, f'details-{w}')
    page.keyboard.press('Escape')
    page.locator('dialog').wait_for(state='detached')
    page.locator('.dots button').nth(1).focus()
    page.keyboard.press('Enter')
    assert 'Рыбакина' in page.locator('h1').inner_text()
    page.locator('header nav button').nth(3).click()
    assert page.locator('section').first.locator('.card').count() == 2
    page.locator('.card').first.click()
    page.locator('dialog button').first.click()
    page.wait_for_function('document.querySelector("video")?.currentTime > .2')
    page.screenshot(path=OUT / f'player-{w}.png')
    if w == 1440:
        page.wait_for_function('document.querySelector("video").currentTime > 11', timeout=26000)
        assert len(manifests) >= 3
        print('HLS advanced past the initial 10s window', flush=True)
        page.locator('video').evaluate('v=>v.pause()')
        page.get_by_text('Пауза', exact=True).wait_for()
        page.locator('video').evaluate('v=>v.play()')
    page.keyboard.press('Escape')
    page.locator('video').wait_for(state='detached')
    if w == 1440:
        # No manifest requests from the closed dialog after a full refresh.
        count = len(manifests)
        for wait in (3200, 3000):
            page.wait_for_timeout(wait)
            assert len(manifests) == count, 'Manifest requests continued after close'
    if w in (390, 1440):
        dialog = page.locator('dialog')
        video = dialog.locator('video')
        cover = dialog.locator('.screen img')
        offline_calls = []

        def offline(route):
            offline_calls.append(route.request.method)
            route.fulfill(json={'mode': 'offline'})

        page.route('**/api/playback*', offline)
        page.locator('.actions button').first.click()
        page.get_by_text('Эфир сейчас недоступен.').wait_for()
        expect(cover).to_be_visible()
        expect(video).to_have_count(1)
        expect(video).to_be_hidden()
        assert dialog.bounding_box()['width'] <= 560
        cover.evaluate('image => image.decode()')
        page.screenshot(path=OUT / f'offline-{w}.png')
        assert offline_calls == ['GET']
        page.unroute('**/api/playback*')
        attempts = []

        def unavailable(route):
            attempts.append(route.request.method)
            route.fulfill(status=503)

        page.route('**/api/playback*', unavailable)
        page.get_by_text('Повторить').click()
        page.get_by_text('Восстанавливаем эфир…').wait_for()
        page.get_by_text('Видео недоступно.',exact=False).wait_for()
        assert attempts == ['GET', 'GET']
        expect(cover).to_be_visible()
        expect(video).to_be_hidden()
        assert 'http' not in dialog.inner_text()
        page.unroute('**/api/playback*')
        page.get_by_text('Повторить').click()
        page.wait_for_function('document.querySelector("video").currentTime > .2')
        expect(video).to_be_visible()
        expect(cover).to_have_count(0)
        video.dispatch_event('ended')
        expect(dialog.get_by_role('status')).to_have_text('Эфир завершён.')
        expect(video).to_be_hidden()
        expect(cover).to_be_visible()
        expect(dialog.get_by_role('button')).to_have_text('Закрыть')
        page.keyboard.press('Escape')
        dialog.wait_for(state='detached')
    if w == 1440:
        check_reconnect(page)
    page.goto(origin + '/kk')
    page.get_by_text('Басты бет').wait_for()
    assert page.locator('html').get_attribute('lang') == 'kk'
    check_languages(page, origin, w)
    page.locator('.card').first.click()
    page.locator('dialog[open]').wait_for()
    page.keyboard.press('Escape')
    page.locator('dialog').wait_for(state='detached')
    assert not errors, errors
    page.close()
    print(w, 'OK', flush=True)


with server() as base, sync_playwright() as p:
    probe(base)
    edge = p.chromium.launch(channel='msedge')
    for size in [(390, 844), (1440, 900), (320, 640)]:
        check(edge, base, *size)
    edge.close()
assert not OUTLIERS, 'Visual regression: ' + ', '.join(OUTLIERS)
