// A pretend lab. One step is one simulated minute.
//
// The room drifts towards the outside temperature plus the heat from equipment.
// The air conditioner switches on at 24 °C and off at 22 °C, like a normal thermostat.

function createLab(startMinute) {
  const lab = { minute: startMinute, temperature: 23, acWorks: true, oven: false, cooling: false };

  lab.step = function () {
    const hour = (lab.minute / 60) % 24;
    const outside = 30 + 5 * Math.sin(((hour - 9) / 24) * 2 * Math.PI); // warmest at 3 PM
    const heat = 3 + (lab.oven ? 9 : 0);

    if (lab.temperature > 24) lab.cooling = true;
    if (lab.temperature < 22) lab.cooling = false;
    const cooling = lab.acWorks && lab.cooling;

    const target = cooling ? 14 : outside + heat;
    lab.temperature += (target - lab.temperature) / (cooling ? 60 : 90);
    lab.minute += 1;

    const noise = (Math.random() - 0.5) * 0.2;
    return { minute: lab.minute, temperature: Math.round((lab.temperature + noise) * 10) / 10 };
  };
  return lab;
}

// Decides when to alert. It alerts once when the limit is passed, and resets only
// after the lab is half a degree below it, so noise around the limit doesn't repeat it.
function createMonitor(limit) {
  const monitor = { limit, tooHot: false };
  monitor.check = function (temperature) {
    if (!monitor.tooHot && temperature > monitor.limit) {
      monitor.tooHot = true;
      return "alert";
    }
    if (monitor.tooHot && temperature < monitor.limit - 0.5) {
      monitor.tooHot = false;
      return "clear";
    }
    return null;
  };
  return monitor;
}

// Minutes until the limit at the current rate, or null if it isn't heading there.
function minutesToLimit(readings, limit) {
  if (readings.length < 11) return null;
  const last = readings[readings.length - 1], before = readings[readings.length - 11];
  const perMinute = (last.temperature - before.temperature) / 10;
  if (perMinute < 0.03 || last.temperature >= limit) return null;
  return Math.max(1, Math.round((limit - last.temperature) / perMinute));
}
