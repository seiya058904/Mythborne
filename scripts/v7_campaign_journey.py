"""Desktop acceptance. Uses physical Playwright input in empty, ephemeral Chrome contexts.
Run against a local Vite instance: python -B -X utf8 scripts/v7_campaign_journey.py TAG [1440 1280] [--probe]
Set MYTHBORNE_URL to override the local server. TAG creates a new evidence directory.
"""
import copy
import json
import os
import sys
import time
import traceback
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("MYTHBORNE_URL","http://127.0.0.1:5177")
OUT = Path(__file__).resolve().parents[1] / "output/playwright/v7/campaign-journey" / sys.argv[1]
OUT.mkdir(parents=True, exist_ok=False)
WIDTHS = [int(v) for v in sys.argv[2:] if v != "--probe"] or [1440, 1280]
BOOT = "window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open"
LINEUP = ("formation", "equippedTreasures", "deckScrolls")


class Journey:
    def __init__(self, page, width):
        self.p, self.w = page, width
        self.path = OUT / str(width)
        self.path.mkdir()
        self.t = time.monotonic()
        self.seq, self.problems = [], []
        page.set_default_timeout(9200)
        page.on("pageerror", lambda err: self.issue("pageerror", str(err)))
        page.on("response", lambda r: self.issue("HTTP", [r.status, r.url]) if r.status >= 400 else None)
        page.route_web_socket("ws://127.0.0.1:5177/**", lambda ws: None)  # isolate concurrent Vite edits

    def log(self, event, payload=None):
        self.seq.append([round(time.monotonic()-self.t, 3), event, payload])
        (self.path / "events.json").write_text(json.dumps(
            dict(problems=self.problems, events=self.seq), ensure_ascii=False, indent=1), encoding="utf8")

    def issue(self, name, payload):
        self.problems.append([name, payload])
        self.log("ERROR " + name, payload)
        print(self.w, "ERROR", name, str(payload)[:440], flush=True)

    def check(self, label, want, actual):
        if want != actual:
            self.issue(label, {"want": want, "actual": actual})
        else:
            self.log("ok " + label, actual)

    def read(self, expr):
        return self.p.evaluate("(a => (" + expr + "))(window.__MYTHBORNE__)")

    def save(self):
        return self.read("(({updatedAt, ...save})=>save)(a.save)")

    def lineup(self):
        s = self.save()
        return [s[k] for k in LINEUP]

    def photo(self, name, delay=150):
        self.p.wait_for_timeout(delay)
        self.p.screenshot(path=self.path / (name+".jpg"), quality=93,timeout=18000)
        self.log("photo", name)
        print(self.w, name, flush=True)

    def el(self, q):
        return self.p.locator(q + ":visible").first

    def tap(self, q, delay=55, double=False):
        self.log("double" if double else "click", q)
        button = self.el(q)
        if double:
            button.dblclick(delay=35)
        else:
            button.click()
        self.p.wait_for_timeout(delay)

    def point(self, q):
        point = self.el(q).evaluate("""b => {
           const r=b.getBoundingClientRect();
           for(const fy of [.5,.3,.7,.15,.85]) {
             const x=r.x+r.width*.5, y=r.y+r.height*fy;
             if(b.contains(document.elementFromPoint(x,y))) return [x,y]
           }
           return null
        }""")
        if not point:
            raise RuntimeError("No visible point in " + q)
        return point

    def drag(self, q, dest, name, steps=8):
        start, end = self.point(q), (self.point(dest) if dest else [9,9])
        self.log("drag", [q, dest, start, end])
        m = self.p.mouse
        m.move(*start)
        m.down()
        m.move(*end, steps=steps)
        if name:
            self.photo(name, 110)
        self.check("drop target", 1 if dest else 0, self.p.locator(".aimed").count())
        m.up()
        self.p.wait_for_timeout(365)
        self.check("no ghost", 0, self.p.locator(".moving-card,.aimed").count())

    def tab(self, tab, delay=60):
        self.tap(".book-tabs [data-camp-tab="+tab+"]", delay)
        self.check("tab "+tab, tab, self.el(".squad-content").get_attribute("data-tab"))

    def reload(self, label):
        before = self.save()
        pref = self.read("[a.settings.autoPlayCards,a.settings.battleSpeed]")
        self.p.reload(wait_until="domcontentloaded")
        self.p.wait_for_function(BOOT, timeout=30000)
        self.check("save "+label, before, self.save())
        self.check("settings "+label, pref, self.read("[a.settings.autoPlayCards,a.settings.battleSpeed]"))

    def manual(self, label):
        self.p.wait_for_function("""() => {
          const a=window.__MYTHBORNE__;
          return a.battleState?.phase==='player_planning' && !a.choreo.isBusy() &&
          !a.handFan.isCardInFlight() && !document.querySelector('#btn-execute-arena')?.disabled
        }""", timeout=24000)
        self.p.wait_for_timeout(480)
        hand = "a.battleState.hand.map(c=>c.uid)"
        ids = self.read(hand)
        self.check("opening hand", 4, len(ids))
        self.tap(".hand-card", 240)
        self.tap("[data-card-order=cancel]", 280)
        self.check("cancel", ids, self.read(hand))
        self.tap(".hand-card", 160)
        self.photo(label+"-replace")
        self.tap("[data-card-order=tuck]", 720)
        self.check("one tuck", [True, 0], self.read("[a.battleState.tuckUsedThisRound,a.battleState.cardsPlayedThisRound]"))
        current = self.read(hand)
        self.check("replace exactly one", [4,3], [len(current),len(set(current)&set(ids))])
        for i in range(len(current)):
            self.p.locator(".hand-card").nth(i).click()
            self.p.wait_for_timeout(180)
            self.check("no second free tuck", 0, self.p.locator("[data-card-order=tuck]").count())
            if self.el("[data-card-order=play]").is_enabled():
                self.tap("[data-card-order=play]", 720, double=True)
                self.check("double click play", 1, self.read("a.battleState.cardsPlayedThisRound"))
                self.photo(label+"-played")
                break
            self.tap("[data-card-order=cancel]", 250)
        else:
            self.log("no playable card", current)
        self.tap("#btn-toggle-auto", 100)
        self.check("manual to auto", True, self.read("a.settings.autoPlayCards"))

    def battle(self, name, stage, manual=False, retry=False):
        before = self.save()
        if not retry:
            self.tap('[data-select-stage="'+stage+'"]', 95)
            if self.read("a.settings.autoPlayCards") == manual:
                self.tap("[data-plan=mode]", 170)
            self.check("mode", not manual, self.read("a.settings.autoPlayCards"))
        launch = "#btn-retry-battle" if retry else "#btn-launch-battle"
        point = self.point(launch)
        double = name != "19-manual"
        started = time.monotonic()
        self.tap(launch, 375 if double else 0, double=double)
        dialog = self.el("dialog[open]")
        if not double and name=="19-manual":
            self.p.wait_for_selector("#btn-open-draw-pile")
            self.p.mouse.click(*self.point("#btn-open-draw-pile"))
            self.log("launch to deliberate other button ms",round(1000*(time.monotonic()-started)))
            dialog.wait_for(state="visible", timeout=2200)
            self.check("deliberate pile button",1,dialog.count())
            if dialog.count():
                self.tap("[data-close-modal]", 170)
        if dialog.count():
            self.issue("launch opened modal "+name, [point, dialog.get_attribute("aria-label")])
            self.photo(name+"-intrusion")
            self.tap("[data-close-modal]", 180)
        under = self.p.evaluate("xy=>document.elementFromPoint(...xy)?.closest('button')?.id",point)
        self.log("launch position", [point,under])
        if name=="17-manual" and under=="btn-open-exhaust-pile":
            self.p.mouse.click(*point)
            dialog.wait_for(state="visible", timeout=2200)
            self.check("same position after cooldown",1,dialog.count())
            if dialog.count():
                self.tap("[data-close-modal]",180)
        if manual:
            self.manual(name)
        self.p.wait_for_selector(".settlement",timeout=37000)
        self.photo(name+"-end", 1100)
        result = self.read("({id:a.battleStage.id,winner:a.battleResult.winner,rounds:a.battleResult.rounds,reward:a.battleResult.reward})")
        self.log("battle", result)
        self.check("stage", stage, result["id"])
        s = self.save()
        reward = result.get("reward") or {}
        expected = copy.deepcopy(before)
        expected["totalBattles"] += 1
        if reward:
            self.check("first clear", stage not in before["clearedStages"], reward["firstClear"])
            expected["totalWins"] += 1
            for k in ("gold","jade"):
                expected[k] += reward[k]
            expected["daoSource"] += reward.get("source",0)
            if reward["firstClear"]:
                expected["clearedStages"].append(stage)
            for bonus,key in (("bonusPack","freePacks"),("bonusTreasurePack","freeTreasurePacks")):
                if reward.get(bonus):
                    expected[key][reward[bonus]] += 1
            expected["unlockedScrolls"].extend(reward.get("unlockedScrollIds",[]))
            self.check("unique reward", len(before["claimedRewards"])+1, len(set(s["claimedRewards"])))
            if reward.get("companion"):
                self.check("companion",True,reward["companion"] in s["roster"])
        fields = ("totalBattles","totalWins","gold","jade","daoSource","freePacks","freeTreasurePacks","clearedStages","unlockedScrolls", *LINEUP, "presets")
        self.check("account "+name, {k:expected[k] for k in fields}, {k:s[k] for k in fields})

    def tabs(self):
        for ms in [12, 120, 25]:
            for name in ["deck","presets","synergy","formation"]:
                self.tab(name, ms)

    def recommend(self, full):
        old = self.lineup()
        self.tap("#btn-auto-form")
        self.check("no launch during preview", True, self.el("#btn-launch-battle").is_disabled())
        for mode in ["stage_counter","best_owned","meta_top"]:
            self.tap("[data-rec-mode="+mode+"]", 40)
        if self.el('[data-rec-idx="1"]').count():
            self.tap('[data-rec-idx="1"]')
        if self.el("[data-rec-view=ideal]").count():
            self.tap("[data-rec-view=ideal]")
            if not full:
                self.photo("14-recommend-ideal")
            self.tap("[data-rec-view=playable]")
        self.tap("[data-rec-scope=formation_only]")
        if full:
            self.tap("[data-rec-scope=full]")
            self.tap("[data-rec-mode=stage_counter]")
        else:
            self.tap("[data-plan=cancel]")
            self.check("cancel recommendation",old,self.lineup())
            self.tap("[data-plan=suggest-counter]")
            self.tap("[data-rec-scope=formation_only]")
        if self.el("[data-plan=adopt]").is_disabled():
            self.tap("[data-rec-mode=best_owned]")
        if self.el("[data-plan=adopt]").is_disabled():
            self.tap("[data-plan=cancel]")
            self.log("identical recommendation")
            return
        self.photo("15-recommend-"+("all" if full else "heroes"))
        self.tap("[data-plan=adopt]", 220)
        new = self.lineup()
        self.check("adopt change",True, old != new)
        if not full:
            self.check("only heroes",old[1:],new[1:])
        self.tap("[data-plan=undo]")
        self.check("undo adopt",old,self.lineup())

    def commit(self,name,selector):
        self.photo(name+"-before",150)
        xy = self.point(selector)
        battles = self.save()["totalBattles"]
        self.log("confirmation", [xy,self.el(selector).inner_text()])
        self.tap(selector,660,double=True)
        screen = self.read("a.screen")
        self.log("after confirmation", [screen,self.p.evaluate("xy=>document.elementFromPoint(...xy)?.closest('button')?.outerHTML.slice(0,180)",xy)])
        if screen != "campaign":
            self.issue(name+" double click", screen)
            self.photo(name+"-intrusion")
            if screen=="battle":
                if self.el("dialog[open]").count():
                    self.tap("[data-close-modal]")
                self.p.wait_for_selector(".settlement",timeout=38000)
                self.photo(name+"-accidental-battle", 1030)
                self.tap("button[data-result-tab=formation]",250)
            else:
                self.tap(".ledger-buttons [data-book=cancel]",300)
        self.photo(name+"-after",180)
        self.check("no extra launch "+name,battles,self.save()["totalBattles"])

    def probe(self):
        self.p.goto(BASE,wait_until="domcontentloaded")
        self.p.wait_for_function(BOOT,timeout=30000)
        self.tap("[data-open-modal=settings]")
        self.tap('[data-pref-speed="3"]')
        self.tap("[data-close-modal]")
        self.tap("[data-nav=campaign]", 300)
        self.tap('[data-form-slot="0"]',230)
        self.tap(".ledger-buttons [data-book=remove]")
        self.commit("hero",".ledger-buttons [data-book=commit]")
        self.tap('[data-pick=treasure][data-pick-slot="0"]',220)
        self.tap(".ledger-buttons [data-book=remove]")
        self.commit("treasure",".ledger-buttons [data-book=commit]")
        self.tap("[data-plan=reserves]")
        self.tap("[data-reserve=nezha]")
        self.commit("reserve",'[data-form-slot="0"]')
        self.tab("presets")
        self.tap("[data-load-preset]")
        self.commit("preset","[data-plan=preset]")

    def extra(self):
        self.tap("[data-nav=campaign]", 240)
        self.tab("formation")
        start = self.save()
        for chapter in [5,4,3,2,1]:
            self.tap(f'[data-select-ch="{chapter}"]', 60)
        self.check("locked endless", True, self.el('[data-select-ch="6"]').is_disabled())
        self.tap('[data-form-slot="2"]',250)
        self.tap(".ledger-buttons [data-book=remove]")
        self.commit("22-remove",".ledger-buttons [data-book=commit]")
        self.check("hero blank",None,self.save()["formation"][2])
        self.tap('[data-pick=treasure][data-pick-slot="0"]',220)
        self.tap(".ledger-buttons [data-book=remove]")
        self.commit("23-treasure",".ledger-buttons [data-book=commit]")
        self.check("treasure blank",None,self.save()["equippedTreasures"][0])
        self.tab("deck")
        self.tap(".card-row [data-edit-scroll]")
        self.tap("[data-plan=remove-scroll]",180)
        self.check("scroll queue", start["deckScrolls"][1:],self.save()["deckScrolls"])
        self.photo("24-blank")
        self.tap("[data-nav=title]")
        self.reload("blanks")
        old = self.save()
        self.tap("[data-open-modal=slots]")
        self.photo("25-slots")
        assert self.el('.profile[aria-label="存档 2"] .empty-slot').count()
        self.tap('[data-switch-slot="1"]',220)
        self.check("new slot", [1,0], self.read("[a.save.slotIndex,a.save.totalBattles]"))
        self.tap("[data-open-modal=slots]")
        self.tap('[data-switch-slot="0"]',220)
        self.check("slot restore blank",old,self.save())
        for nav in ["packs","roster","treasures"]:
            self.tap(".home-links [data-nav="+nav+"]",120)
            self.p.wait_for_function("a=>window.__MYTHBORNE__.screen===a",arg=nav)
            self.tap("[data-nav=title]", 210)
        self.check("no accidental purchases",old,self.save())
        self.tap("[data-nav=campaign]",180)
        self.tab("formation")
        self.photo("26-blank-return", 450)
        self.tap("[data-plan=reserves]")
        self.tap("[data-reserve=sun_wukong]")
        self.commit("27-reserve",'[data-form-slot="2"]')
        self.tap('[data-form-slot="2"]',230)
        self.check("same position deliberately reopened","roster",self.read("a.screen"))
        self.tap(".ledger-buttons [data-book=cancel]",210)
        self.tab("presets")
        ordinary='[data-load-preset="'+start["presets"][0]["id"]+'"]'
        self.tap(ordinary)
        self.tap("[data-plan=preset]", 280)
        self.check("load empty slot",None,self.save()["formation"][2])
        self.tap("[data-plan=undo]")
        self.check("undo load", start["formation"], self.save()["formation"])
        self.tab("presets")
        recent='[data-load-preset="'+start["presets"][-1]["id"]+'"]'
        self.tap(recent)
        self.tap("[data-plan=preset]", 210)
        self.check("full preset load",start,self.save())
        self.battle("28-auto-warm", "1-2")
        self.tap("button[data-result-tab=formation]", 240)
        self.tap("[data-nav=title]", 220)
        self.reload("post-retry")
        self.photo("29-complete", 660)

    def run(self):
        self.p.goto(BASE,wait_until="domcontentloaded")
        self.p.wait_for_function(BOOT,timeout=30000)
        self.photo("00-title", 800)
        self.log("url", self.p.url)
        self.log("initial", self.save())
        self.check("fresh slot",0,self.save()["totalBattles"])
        self.tap("[data-open-modal=settings]")
        self.tap('[data-pref-speed="3"]')
        self.tap("[data-close-modal]")
        for delay in [130, 20]:
            self.tap("[data-nav=campaign]",delay)
            self.tap("[data-nav=title]",delay)
        self.tap("[data-nav=campaign]", 320)
        self.photo("01-formation")
        self.tab("presets")
        self.el("#preset-name").fill("试炼初阵")
        presets = self.save()["presets"]
        self.photo("02-preset-before")
        other = self.point("#preset-name")
        started = time.monotonic()
        self.tap("#btn-save-preset", 0, double=True)
        self.p.mouse.click(*other)
        self.log("preset to input ms",round(1000*(time.monotonic()-started)))
        self.check("immediate preset input", "preset-name", self.p.evaluate("document.activeElement?.id"))
        self.photo("03-preset-after")
        self.check("double click save", [v["name"] for v in presets]+["试炼初阵"], [v["name"] for v in self.save()["presets"]])
        self.tab("formation")
        self.battle("04-auto", "1-1")
        self.tap("button[data-result-tab=formation]", 240)
        self.p.wait_for_selector("#btn-launch-battle")
        start = self.save()
        self.tabs()
        self.tap('[data-scout]:not([data-scout="-1"])', 280)
        self.photo("05-scout")
        self.tap('[data-scout="-1"]', 150)
        self.tap("[data-plan=reserves]")
        self.photo("06-reserve")
        old = self.lineup()
        hero = "[data-reserve=sun_wukong]"
        a,b,c = ('[data-form-slot="'+str(i)+'"]' for i in range(3))
        self.tap(hero)
        self.tap(c,250)
        expected = copy.deepcopy(old)
        expected[0][2] = "sun_wukong"
        self.check("select reserve",expected,self.lineup())
        self.tap("[data-plan=undo]",180)
        self.check("undo reserve",old,self.lineup())
        self.drag(hero,c,"07-drag-reserve")
        self.check("drag reserve",expected,self.lineup())
        if self.el("[data-plan=reserves]").get_attribute("aria-expanded")=="true":
            self.tap("[data-plan=reserves]",240)
        self.drag(a,None,"08-cancel")
        self.check("cancel drag",expected,self.lineup())
        self.drag(a,b,"09-swap")
        swapped = copy.deepcopy(expected)
        swapped[0][:2]=swapped[0][:2][::-1]
        self.check("swap",swapped,self.lineup())
        self.drag(b,a,None,3)
        self.check("swap back",expected,self.lineup())
        self.tap("[data-bonds]", 260)
        self.photo("10-bonds")
        self.log("bonds",self.p.locator(".character-bond[data-lit=true]").all_inner_texts())
        self.tab("presets")
        self.el("#preset-name").fill("齐天试阵")
        self.tap("#btn-save-preset")
        self.check("save another preset","齐天试阵",self.save()["presets"][-1]["name"])
        preset = self.save()["presets"][-1]["id"]
        self.tab("formation")
        pick = '[data-pick=treasure][data-pick-slot="0"]'
        self.tap(pick,300)
        self.tap("[data-candidate="+expected[1][1]+"]")
        self.tap(".ledger-buttons [data-book=cancel]",200)
        self.check("cancel treasure",expected,self.lineup())
        self.tap(pick,300)
        self.tap("[data-candidate="+expected[1][1]+"]")
        self.photo("11-treasure", 300)
        self.tap("[data-book=commit]",220)
        changed=copy.deepcopy(expected)
        changed[1][:2]=changed[1][:2][::-1]
        self.check("treasure swapped",changed,self.lineup())
        self.tab("deck")
        edit=".card-row [data-edit-scroll]"
        self.tap(edit)
        self.tap("[data-school=guardian]")
        self.tap("[data-learn=guard_jinguang]")
        self.photo("12-scroll-compare")
        self.tap("[data-plan=close-scroll]")
        self.check("cancel scroll",changed,self.lineup())
        self.tap(edit)
        self.tap("[data-school=guardian]")
        self.tap("[data-learn=guard_jinguang]")
        self.tap("[data-plan=commit-scroll]")
        changed[2][0]="guard_jinguang"
        self.check("scroll change",changed,self.lineup())
        self.tap(edit,150)
        self.drag('.scroll-slots [data-edit-scroll="0"]','.scroll-slots [data-edit-scroll="1"]',"13-scroll-drag")
        changed[2][:2]=changed[2][:2][::-1]
        self.check("scroll swap",changed,self.lineup())
        self.tab("formation")
        self.recommend(False)
        self.recommend(True)
        self.tab("presets")
        load='[data-load-preset="'+preset+'"]'
        self.tap(load)
        self.tap("[data-plan=cancel]")
        self.check("cancel preset",changed,self.lineup())
        self.tap(load)
        self.photo("16-preset")
        self.tap("[data-plan=preset]")
        self.check("restore preset",expected,self.lineup())
        keys = set(start)-set((*LINEUP,"presets"))
        self.check("no spending", {k:start[k] for k in keys}, {k:self.save()[k] for k in keys})
        self.tap("[data-nav=title]")
        self.reload("lineup")
        self.tap("[data-nav=campaign]")
        self.battle("17-manual","1-2",manual=True)
        self.battle("18-retry","1-2",retry=True)
        self.tap("button[data-result-tab=formation]", 270)
        self.tabs()
        self.battle("19-manual","1-1",manual=True)
        self.tap("button[data-result-tab=formation]", 200)
        self.tap("[data-nav=title]",240)
        self.reload("results")
        self.photo("20-readback",680)
        self.tap("[data-nav=campaign]",320)
        self.tab("formation",180)
        self.photo("21-restored")
        self.check("saved formation",expected,self.lineup())
        self.tap("[data-nav=title]")
        self.extra()
        self.log("completed", self.save())


with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",headless=True,args=["--enable-unsafe-swiftshader"])
    failures = []
    for width in WIDTHS:
        context=browser.new_context(viewport={"width":width,"height":width*9//16},device_scale_factor=1,locale="zh-CN")
        task=Journey(context.new_page(),width)
        try:
            if "--probe" in sys.argv:
                task.probe()
            else:
                task.run()
        except Exception:
            task.issue("interrupt",traceback.format_exc())
            task.photo("error")
        finally:
            failures.extend(task.problems)
            context.close()
    browser.close()
    print("findings",len(failures))
    sys.exit(bool(failures))
