// Answers like the Carbon Intensity API: 48 h of forecast, an extra leading interval, and one
// clean stretch from 22:00 tomorrow to 02:00 the day after (UTC days).
import { createServer } from 'node:http';

const HALF_HOUR = 30 * 60_000;
const DAY = 24 * 3_600_000;
const FORECAST = 2.5 * DAY;
const stamp = (time) => `${new Date(time).toISOString().slice(0, 16)}Z`;

createServer((request, response) => {
  const match = request.url.match(/^\/generation\/([^/]+)\/([^/]+)$/);
  if (!match) {
    response.end('ok');
    return;
  }

  const [from, to] = match.slice(1).map((value) => Date.parse(value));
  const cleanFrom = from + 2 * DAY - 2 * 3_600_000;
  const end = Math.min(to, from + FORECAST);
  const data = [];
  for (let time = from - HALF_HOUR; time < end; time += HALF_HOUR) {
    const isClean = time >= cleanFrom && time < cleanFrom + 4 * 3_600_000;
    const wind = isClean ? 80 : 40;
    data.push({
      from: stamp(time),
      to: stamp(time + HALF_HOUR),
      generationmix: [
        { fuel: 'wind', perc: wind },
        { fuel: 'nuclear', perc: 10 },
        { fuel: 'gas', perc: 90 - wind },
      ],
    });
  }
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({ data }));
}).listen(Number(process.env.PORT));
