# Lab temperature monitor

An IoT node I designed around an ESP32 and a DHT temperature sensor, to warn people when a lab gets too hot. It sent alerts by phone app and SMS, and sounded a buzzer in the room. This repo is a **simulation** of that node, made later as a web page.

**[Open the live demo](https://sagarkatakwar.github.io/lab-temperature-monitor/)** or see [my other projects](https://sagarkatakwar.github.io).

> Demo mode: simulated data. No sensor is connected and no messages are sent.

![Pipeline: outside air, equipment and an air conditioner drive a simulated room. Its readings go to an alert rule and a time-to-limit estimate, which drive the alert cards and the live chart.](docs/pipeline.svg)

*Figure 1. What the simulation does. The gap between the 28 °C alert and the 27.5 °C reset stops a noisy reading from repeating the same alert.*

![Dashboard with the current temperature, a chart of the last 6 hours and three alert channels](docs/demo.png)

## Results

Over 2,000 simulated days with an air conditioner failure, the alert came 42 minutes after the failure (median) and was never repeated. These numbers describe the simulation, not a real lab.

| | With the 0.5 °C gap | Without it |
|---|---|---|
| Days with a repeated alert | **0%** | 9.2% |

On 90% of the days the wait was between 32 and 75 minutes. [The test page](https://sagarkatakwar.github.io/lab-temperature-monitor/docs/alert-test.html) runs all of this again in your browser.

To see it yourself, switch the air conditioner off in the demo. Run the oven as well to heat the lab faster, drag the limit up and down, or turn the sound on to hear the buzzer.

## How it works

The room drifts towards the outside temperature plus the heat from equipment. The air conditioner pulls it back down between 22 and 24 °C.

An alert goes out once, when the temperature passes the limit. It resets only after the lab is 0.5 °C below the limit again. The page also carries the last 10 minutes forward in a straight line, to say how long is left before the limit.

## Run it

Open `index.html` in a browser. There is nothing to install.

## Files

| File | What it does |
|---|---|
| `src/simulator.js` | The pretend lab, the alert rule and the time-to-limit estimate |
| `src/app.js` | The chart, buttons and alert list |
| `docs/alert-test.html` | The test behind the results above |
| `docs/alert-test.html` | The test behind the results above |
| `docs/pipeline.py` | Draws Figure 1 |

## Limits

- The original code is not here, and the simulation has not been compared with the real node.
- The heating and cooling numbers are ones I picked to look realistic. They are not measured from a real lab.
- The 28 °C limit is for the demo, not the limit from the original node.
- The time-to-limit estimate assumes the temperature keeps rising at the same speed.

## Credits and license

The code is under the [MIT license](LICENSE).
