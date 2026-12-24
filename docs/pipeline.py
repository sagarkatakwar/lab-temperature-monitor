"""Draws docs/pipeline.svg.

Run from the repo root:  python docs/pipeline.py
Colours mean the same in all my repos: blue is input, grey is processing,
orange is the model or decision rule, green is output.
"""
import json
from html import escape
from pathlib import Path

DOCS = Path(__file__).resolve().parent
FONT = "Helvetica, Arial, sans-serif"
INK, QUIET, LINE = "#1f2328", "#57606a", "#6e7781"
FILL = {"input": "#dce9f9", "process": "#eceef1", "model": "#fde4cd", "output": "#d8efdd", "plain": "#ffffff"}
EDGE = {"input": "#2f6fbf", "process": "#6e7781", "model": "#c9621a", "output": "#2b8a4b", "plain": "#afb8c1"}


class Figure:
    def __init__(self, width, height):
        self.width, self.height, self.parts = width, height, []

    def box(self, x, y, w, h, kind, title=None, lines=(), dashed=False, top=None, sheets=0):
        """A block. Text is centred unless [top] gives the first baseline."""
        dash = ' stroke-dasharray="6 4"' if dashed else ""
        for i in range(sheets, -1, -1):
            self.parts.append(f'<rect class="box" x="{x + 5 * i}" y="{y - 5 * i}" width="{w}" height="{h}" rx="6" '
                              f'fill="{FILL[kind]}" stroke="{EDGE[kind]}" stroke-width="1.4"{dash}/>')
        rows = ([(title, 15.5, 700, INK)] if title else []) + [(s, 14, 400, INK) for s in lines]
        baseline = top if top is not None else y + h / 2 - (len(rows) - 1) * 9.5 + 5
        for text, size, weight, colour in rows:
            self.text(text, x + w / 2, baseline, size, weight, colour)
            baseline += 19

    def text(self, s, x, y, size=14, weight=400, colour=INK, anchor="middle"):
        self.parts.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{weight}" '
                          f'fill="{colour}" text-anchor="{anchor}">{escape(s)}</text>')

    def arrow(self, *points, dashed=False):
        dash = ' stroke-dasharray="6 4"' if dashed else ""
        path = "L".join(f"{x:.1f} {y:.1f}" for x, y in points)
        self.parts.append(f'<path d="M{path}" fill="none" stroke="{LINE}" stroke-width="1.4"{dash} marker-end="url(#tip)"/>')

    def frame(self, x, y, w, h):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#ffffff" stroke="#d0d7de"/>')

    def curve(self, values, x, y, w, h, colour, lo=None, hi=None, width=1.6, dash=None, start=0, count=None):
        """A small line plot. None leaves a gap."""
        known = [v for v in values if v is not None]
        lo, hi = min(known) if lo is None else lo, max(known) if hi is None else hi
        last = (count or len(values)) - 1
        runs, run = [], []
        for i, v in enumerate(values):
            if v is None:
                runs.append(run)
                run = []
            else:
                run.append(f"{x + (start + i) / last * w:.1f} {y + h - (v - lo) / (hi - lo) * h:.1f}")
        style = f' stroke-dasharray="{dash}"' if dash else ""
        for r in runs + [run]:
            if len(r) > 1:
                self.parts.append(f'<path d="M{"L".join(r)}" fill="none" stroke="{colour}" stroke-width="{width}" '
                                  f'stroke-linejoin="round"{style}/>')

    def stages(self, *names):
        for name, x in names:
            self.text(name, x, 24, 14, 700, QUIET)

    def legend(self, *names, y=None):
        y, x = y or self.height - 16, 16
        for kind, name in names:
            dash = ' stroke-dasharray="4 3"' if kind == "training" else ""
            fill, edge = (FILL["plain"], LINE) if kind == "training" else (FILL[kind], EDGE[kind])
            self.parts.append(f'<rect x="{x}" y="{y - 11}" width="20" height="13" rx="3" fill="{fill}" stroke="{edge}"{dash}/>')
            self.text(name, x + 27, y, 13.5, 400, QUIET, "start")
            x += 27 + len(name) * 7 + 26

    def save(self, title, description):
        body = "\n".join(self.parts)
        (DOCS / "pipeline.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.width} {self.height}" '
            f'width="{self.width}" height="{self.height}" role="img" font-family="{FONT}">\n'
            f"<title>{escape(title)}</title>\n<desc>{escape(description)}</desc>\n"
            '<defs><marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">'
            f'<path d="M0 0.8L7.4 4L0 7.2z" fill="{LINE}"/></marker></defs>\n'
            f'<rect width="{self.width}" height="{self.height}" fill="#ffffff"/>\n{body}\n</svg>\n',
            encoding="utf-8", newline="\n")


def main():
    sample = json.loads((DOCS / "pipeline-sample.json").read_text(encoding="utf-8"))
    values, limit = sample["temperature"], sample["limit"]
    green = EDGE["output"]

    f = Figure(960, 410)
    f.stages(("Simulated input", 96), ("Room and readings", 288), ("Decision rules", 516), ("Output", 806))
    for y, name, lines in ((40, "Outside air", ("25 to 35 °C,", "warmest at 3 PM")),
                           (132, "Equipment", ("adds 3 °C, or 12 °C", "with the oven on")),
                           (224, "Air conditioner", ("on above 24 °C,", "off below 22 °C"))):
        f.box(16, y, 160, 76, "input", name, lines)
    f.arrow((176, 78), (196, 78), (196, 110), (212, 110))
    f.arrow((176, 170), (187, 170), (187, 140), (212, 140))
    f.arrow((176, 246), (194, 246), (194, 162), (212, 162))
    # The thermostat reacts to the room, so this one goes back.
    f.arrow((214, 184), (204, 184), (204, 278), (178, 278))
    f.box(214, 84, 150, 112, "process", "Room", ("drifts to its target,", "1/90 each minute,", "1/60 when cooling"))
    f.arrow((289, 196), (289, 222))
    f.box(214, 224, 150, 76, "process", "Reading", ("one each minute,", "noise ±0.1 °C"))
    f.arrow((364, 262), (386, 262), (386, 110), (410, 110))
    f.arrow((386, 240), (410, 240))

    f.box(412, 48, 208, 124, "model", "Alert rule", ("alert once above 28 °C", "reset below 27.5 °C", "the limit can be changed"))
    f.box(412, 192, 208, 108, "model", "Time to the limit", ("rise over the last", "10 minutes, carried on", "in a straight line"))

    f.box(660, 40, 284, 74, "output", "Alerts on the page", ("app, SMS and buzzer cards, event log", "nothing is really sent"))
    f.arrow((620, 77), (658, 77))
    f.box(660, 130, 284, 226, "output", "Live chart and \u201chow long is left\u201d", top=151)
    f.arrow((620, 246), (658, 246))
    x, y, w, h, lo, hi = 672, 164, 260, 154, 20, 32
    level = lambda v: y + h - (v - lo) / (hi - lo) * h  # noqa: E731
    at = lambda i: x + i / (len(values) - 1) * w  # noqa: E731
    f.frame(x, y, w, h)
    f.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{level(limit) - y:.1f}" fill="#fbe3e1"/>'
                   f'<path d="M{x} {level(limit):.1f}h{w}" stroke="#c0392b" stroke-dasharray="5 4"/>')
    f.curve(values, x, y, w, h, green, lo, hi, width=2)
    f.text("28 °C", x + 6, level(limit) + 17, 13, 400, INK, "start")
    f.text("20 °C", x + 6, level(lo) - 6, 13, 400, INK, "start")
    for key, label, dy, dx in (("alert", "alert", -34, -26), ("clear", "reset", -6, 28)):
        i = sample[key]
        px, py = at(i), level(values[i])
        f.parts.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="4.5" fill="#ffffff" stroke="{INK}" stroke-width="1.8"/>')
        f.text(label, px + dx, py + dy + 18, 13, 700, INK)
    f.text("4 hours, AC off for 90 minutes", x + w / 2, 340, 13, 400, QUIET)

    f.box(16, 316, 348, 40, "plain", None, ("Original ESP32 and DHT node is not in this repo",))
    f.legend(("input", "Input"), ("process", "Processing"), ("model", "Decision rule"), ("output", "Output"))
    f.text("All data is simulated", 944, 394, 13.5, 400, QUIET, "end")
    f.save("Simulation pipeline", "Outside air, equipment and the air conditioner drive a simulated room. One reading a minute "
           "goes to an alert rule and a time-to-limit estimate, which drive the alert cards and the live chart.")


if __name__ == "__main__":
    main()
