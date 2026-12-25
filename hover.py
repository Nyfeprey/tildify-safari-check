import json
import subprocess
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

URL = "https://cdn.tildify.app/diagnostics/d9f42a/compare.html"
out = Path("results")
out.mkdir(exist_ok=True)


def move(driver, x, y):
    actions = ActionChains(driver, duration=0)
    actions.w3c_actions.pointer_action.move_to_location(round(x), round(y))
    actions.perform()


def safari_window():
    script = """
        ObjC.import('CoreGraphics')
        const windows = ObjC.deepUnwrap($.CGWindowListCopyWindowInfo(1, 0))
        const win = windows.find(w => w.kCGWindowOwnerName === 'Safari'
            && w.kCGWindowLayer === 0 && w.kCGWindowBounds.Width >= 800)
        win ? String(win.kCGWindowNumber) : '0'
    """
    result = subprocess.run(["osascript", "-l", "JavaScript", "-e", script],
                            capture_output=True, text=True)
    if result.returncode:
        print(result.stderr)
    return int(result.stdout.strip() or 0)


def run(driver, slow):
    prefix = "slow" if slow else "normal"
    factor = 3 if slow else 1

    def capture(name):
        target = out / f"{prefix}-{name}.png"
        if window:
            subprocess.run(["screencapture", "-x", "-o", f"-l{window}", str(target)],
                           timeout=5)
        if not target.exists():
            driver.save_screenshot(str(target))

    def wait_until(ms):
        time.sleep(max(0, started + ms * factor / 1000 - time.monotonic()))

    driver.get("about:blank")
    move(driver, 10, 10)
    driver.get(URL)
    wait = WebDriverWait(driver, 12)
    wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, ".product")) == 5)
    if slow:
        driver.find_element(By.ID, "slow").click()
    info = driver.execute_script("""
        window.hoverEvents = [];
        for (const type of ['pointerenter','pointerleave','mouseenter','mouseleave']) {
            document.addEventListener(type, e => {
                if (!e.target.matches?.('.product,.buy,.land')) return;
                hoverEvents.push([Math.round(performance.now()), type, e.target.className,
                    Number(e.target.closest('article').dataset.mode)+1,
                    e.pointerType, e.isTrusted, e.clientX, e.clientY]);
            }, true);
        }
        const rect = document.querySelector('.product').getBoundingClientRect();
        const buy = document.querySelector('.buy');
        return {width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
                hover: matchMedia('(any-hover:hover)').matches,
                x: rect.left + rect.width/2, y: rect.top + rect.height/4,
                buttonY: rect.bottom - parseFloat(getComputedStyle(buy).bottom)
                         - buy.offsetHeight/2 - 3};
    """)
    print(prefix, info, flush=True)
    window = safari_window()
    print("Safari window", window, flush=True)
    capture("0-start")
    started = time.monotonic()
    try:
        move(driver, info["x"], info["y"])
        wait_until(90)
        capture("1-entry")
        wait_until(650)
        move(driver, info["x"], info["buttonY"])
        wait_until(850)
        capture("2-button")
        wait_until(1550)
        capture("3-cart")
        wait_until(2300)
        capture("4-end")
        if (out / f"{prefix}-0-start.png").read_bytes() == (out / f"{prefix}-4-end.png").read_bytes():
            print("Identical screenshots, trying element capture", flush=True)
            driver.find_element(By.ID, "grid").screenshot(str(out / f"{prefix}-grid.png"))
    finally:
        result = driver.execute_script("""
            return {events:hoverEvents, report:document.querySelector('#result').value,
                    states:[...document.querySelectorAll('.metric')].map(e=>e.textContent)};
        """)
        result["viewport"] = info
        (out / f"{prefix}.json").write_text(json.dumps(result, indent=2, ensure_ascii=False))
        (out / f"{prefix}.txt").write_text(result["report"])
        print(result["events"], result["report"], sep="\n", flush=True)
    return ("start=hover-1 cart=pointer-1" in result["report"]
            and result["report"].count("end@") == 5)


with webdriver.Safari() as browser:
    print("Safari", browser.capabilities.get("browserVersion"), flush=True)
    browser.maximize_window()
    try:
        outcomes = [run(browser, slow) for slow in (False, True)]
        if not all(outcomes):
            raise SystemExit("Missing hover or end measurements. Inspect the captured events.")
    except Exception:
        browser.save_screenshot(str(out / "error.png"))
        raise
