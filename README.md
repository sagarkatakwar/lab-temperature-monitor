# Lab temperature monitor

An IoT node I designed around an ESP32 and a DHT temperature sensor, to watch the temperature in a lab and warn people when it gets too hot. It sent alerts by phone app and SMS, and sounded a buzzer in the room.

This repo is a **simulation** of that node, made later as a web page. The original code is not here.

**[Open the live demo](https://sagarkatakwar.github.io/lab-temperature-monitor/)**

> Demo mode: simulated data. No sensor is connected and no messages are sent.

![Pipeline: outside air, equipment and an air conditioner drive a simulated room. Its readings go to an alert rule and a time-to-limit estimate, which drive the alert cards and the live chart.](docs/pipeline.svg)

*Figure 1. What the simulation does. The gap between the 28 °C alert and the 27.5 °C reset stops a noisy reading from repeating the same alert.*

![Dashboard with the current temperature, a chart of the last 6 hours and three alert channels](docs/demo.png)

## Try this

1. Switch the air conditioner off. The lab passes the limit after about 40 simulated minutes, which is 8 seconds on the page.
2. Run the lab oven as well to heat it faster.
3. Drag the limit up or down.
4. Turn the sound on to hear the buzzer.

## How it works

| File | What it does |
|---|---|
| `src/simulator.js` | The pretend lab, the alert rule and the time-to-limit estimate |
| `src/app.js` | The chart, buttons and alert list |

The room drifts towards the outside temperature plus the heat from equipment. The air conditioner pulls it back down between 22 and 24 °C.

An alert goes out once, when the temperature passes the limit. It resets only after the lab is 0.5 °C below the limit again. Without that gap, a noisy reading near the limit would send the same SMS over and over.

## Run it

Open `index.html` in a browser. There is nothing to install.

## Limits

- The heating and cooling numbers are ones I picked to look realistic. They are not measured from a real lab.
- The 28 °C limit is for the demo, not the limit from the original node.
- The time-to-limit estimate assumes the temperature keeps rising at the same speed as the last 10 minutes.
