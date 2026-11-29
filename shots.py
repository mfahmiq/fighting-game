"""Take the four entry screenshots of Emberfall Duel with Playwright.

Serves game/ on localhost and captures the deterministic ?shot= scenes:
  1-cover.jpg   Pyra's heavy kick landing on Nessa (hit spark, -9 floater)
  2-special.jpg fireball vs ice shard crossing mid-screen
  3-block.jpg   Nessa blocking Pyra's jab (block spark, BLOCK! floater)
  4-win.jpg     K.O.! banner, Pyra wins the round, Nessa down
Also play-tests a live round (title -> start -> fight vs CPU) and logs any
console errors / failed requests, so the report can state the game is playable.
"""
import json
import os
import subprocess
import sys
import time

BASE = os.path.expanduser("~/workspace/makefun/fighting-game")
GAME_DIR = os.path.join(BASE, "game")
SHOTS_DIR = os.path.join(BASE, "screenshots")
PORT = 8123

SHOTS = [
    ("1-cover.jpg", "cover"),
    ("2-special.jpg", "special"),
    ("3-block.jpg", "block"),
    ("4-win.jpg", "win"),
]


def main():
    os.makedirs(SHOTS_DIR, exist_ok=True)
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--directory", GAME_DIR],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(1.0)
        from playwright.sync_api import sync_playwright

        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            errors = []
            failed = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("requestfailed", lambda r: failed.append(r.url))

            # Live play-test: title screen, start the fight, fight the CPU.
            page.goto(f"http://localhost:{PORT}/", wait_until="networkidle")
            page.wait_for_timeout(600)
            page.screenshot(path=os.path.join(SHOTS_DIR, "0-title-check.png"))
            page.keyboard.press("Enter")
            page.wait_for_timeout(2000)
            page.keyboard.down("KeyD")
            page.wait_for_timeout(400)
            page.keyboard.up("KeyD")
            page.keyboard.press("KeyF")
            page.wait_for_timeout(300)
            page.keyboard.press("KeyH")
            page.wait_for_timeout(1500)
            state = page.evaluate(
                "({phase: window.__game.phase, p1hp: window.__game.p1.hp, "
                "p2hp: window.__game.p2.hp, p1x: Math.round(window.__game.p1.x), "
                "p2cpu: window.__game.p2.cpu})"
            )
            print("LIVE PLAY-TEST:", json.dumps(state))

            for name, shot in SHOTS:
                page.goto(f"http://localhost:{PORT}/?shot={shot}", wait_until="networkidle")
                page.wait_for_timeout(700)
                path = os.path.join(SHOTS_DIR, name)
                page.screenshot(path=path, type="jpeg", quality=88)
                size = os.path.getsize(path)
                print(f"{name}: {size} bytes")
            print("CONSOLE ERRORS:", json.dumps(errors))
            print("FAILED REQUESTS:", json.dumps(failed))
            browser.close()
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
