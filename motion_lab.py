import json
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

URL = "https://storage.yandexcloud.net/tildify-elements/diagnostics/d9f42a/motion.html?v=2"
out = Path("results")
out.mkdir(exist_ok=True)
with webdriver.Safari() as browser:
    browser.maximize_window()
    browser.get(URL)
    wait = WebDriverWait(browser, 100)
    wait.until(lambda d: d.execute_script("return !!window.motionLab"))
    browser.find_element(By.ID, "run").click()
    wait.until(lambda d: d.execute_script("return !motionLab.busy"))
    result = browser.execute_script("return motionLab.report")
    (out / "motion.json").write_text(json.dumps(result, ensure_ascii=False))
    text = browser.execute_script("return summary()")
    print(text, flush=True)
    (out / "motion.txt").write_text(text)
    if not result["complete"]:
        raise SystemExit("Incomplete motion comparison")
    failures = []
    for i, case in enumerate(result["results"]):
        for method in case["methods"]:
            if method.get("error") or method["px"] > 1 or method["opacity"] > .02:
                failures.append((case["id"], method["method"]))
        if case["id"] in {"mix", "mirror", "offset", "base", "nested", "gap"}:
            browser.execute_script("choose(arguments[0]);seek(state().duration)", i)
            browser.find_element(By.ID, "stages").screenshot(str(out / (case["id"] + ".png")))
    if failures:
        print("::warning::Outside tolerance: " + str(failures))
    browser.find_element(By.ID, "persist").click()
    browser.find_element(By.ID, "run").click()
    wait.until(lambda d: not d.execute_script("return motionLab.busy"))
    raw = browser.execute_script("return motionLab.report")
    (out / "no-persist.json").write_text(json.dumps(raw, ensure_ascii=False))
    raw_summary = browser.execute_script("return summary()")
    print(raw_summary, flush=True)
    (out / "no-persist.txt").write_text(raw_summary)
    if not raw["complete"] or raw["persist"] or not result["persist"]:
        raise SystemExit("Missing comparison with automatic removal enabled")
    if any(m in ("vars", "direct") for _, m in failures):
        raise SystemExit("Reference or direct transform exceeded tolerance")
