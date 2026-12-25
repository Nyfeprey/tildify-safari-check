import json
import time
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

URL = "https://cdn.tildify.app/diagnostics/d9f42a/hover.html?test=3"
out = Path("results")
out.mkdir(exist_ok=True)


def move(driver, x, y):
    actions = ActionChains(driver, duration=0)
    actions.w3c_actions.pointer_action.move_to_location(round(x), round(y))
    actions.perform()


def run(driver, test):
    move(driver, 5, 5)
    driver.find_elements(By.CSS_SELECTOR, "#steps button")[test - 1].click()
    panel = driver.find_element(By.CLASS_NAME, "tests")
    info = driver.execute_script("""
        const box = id => document.getElementById(id).getBoundingClientRect();
        const p=box('product'), l=box('land');
        window.trace = [];
        window.phase = 'start';
        const start = performance.now();
        function frame() {
            if (start !== window.traceStart) return;
            const y = box('buy').bottom - p.bottom + 23;
            const x = box('prev').left - l.left - parseFloat(getComputedStyle(document.getElementById('prev')).left);
            const right = box('next').right - l.right + parseFloat(getComputedStyle(document.getElementById('next')).right);
            trace.push([phase, Math.round(performance.now()-start), y, x, right]);
            requestAnimationFrame(frame);
        }
        window.traceStart = start;
        frame();
        return [p.x+p.width/2,p.y+p.height/4,p.bottom-50,l.x+l.width/2,l.y+l.height/2];
    """)
    px, py, by, lx, ly = info

    def phase(name, x, y, delay, capture=False):
        driver.execute_script("window.phase=arguments[0]", name)
        move(driver, x, y)
        time.sleep(delay)
        if capture:
            panel.screenshot(str(out / f"test-{test}-{name}.png"))

    phase("product", px, py, .8)
    phase("cart", px, by, 1, True)
    cart = driver.execute_script("""
        const b = document.getElementById('buy');
        return b.matches(':hover') && getComputedStyle(b.querySelector('svg')).opacity === '1';
    """)
    phase("slider", lx, ly, 1, True)
    phase("leave", 5, 5, .04, True)
    phase("rest", 5, 5, .65, True)
    phase("in", lx, ly, .12)
    phase("interrupt", 5, 5, .05)
    phase("return", lx, ly, .9, True)
    phase("exit", 5, 5, .65)
    data = driver.execute_script("""
        window.traceStart=null;
        return {trace, report:document.getElementById('result').value};
    """)
    rows = data["trace"]

    def near(name, target):
        return any(row[0] == name and all(abs(x-y) < 1 for x, y in zip(row[2:], target))
                   for row in rows)

    checks = {
        "cart": cart and near("cart", [3, -90, 101]),
        "slider": near("slider", [103, 0, 0]),
        "button_moved_out": any(r[0] == "slider" and 6 < r[2] < 100 for r in rows),
        "arrows_moved_out": any(r[0] == "leave" and -88 < r[3] < -2 and 2 < r[4] < 99 for r in rows),
        "reentry": near("return", [103, 0, 0]),
        "rest": near("rest", [103, -90, 101]) and near("exit", [103, -90, 101]),
    }
    data["checks"] = checks
    (out / f"test-{test}.json").write_text(json.dumps(data, indent=2))
    print(test, checks, flush=True)
    return all(checks.values())


with webdriver.Safari() as browser:
    print("Safari", browser.capabilities.get("browserVersion"), flush=True)
    browser.maximize_window()
    browser.get(URL)
    WebDriverWait(browser, 12).until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "#steps button")) == 8)
    outcomes = [run(browser, test) for test in (3, 7, 8)]
    if not all(outcomes):
        raise SystemExit("Check hover traces and screenshots.")
