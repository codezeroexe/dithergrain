// ---- greetings: a line for the time of day, from the local clock only -------
// {n} is where your name goes, when you give one: "Good morning, Zero."
const GREET = {
  night: [
    'Still up{n}?',
    'The grain keeps you company.',
    'Quiet hours{n}.',
    'Nobody else is awake. Probably.',
    'Night shift{n}.',
    'The world is on mute.',
    'Just you and the stars{n}.',
    'Late thoughts, early ideas.',
    'Sleep is also a feature{n}.',
    'The night is long. Tabs are short.',
    'Owl mode{n}.',
    'Everything is quieter now.',
    'Low light, clear head.',
    'Burning the midnight oil{n}?',
    'The stars are on overtime.',
    'Midnight club{n}.',
    'Dark outside, bright idea inside?',
    'The clock says sleep. You say tab.',
    'Witching hour{n}.',
    'Even the fish are asleep.',
    'Moonlight mode{n}.',
    'Nothing but static and you.',
    'Small hours, big thoughts.',
    'The city sleeps. You scroll.',
    'One more thing, then bed{n}?',
    'Night owl spotted{n}.',
  ],
  early: [
    'Early start{n}.',
    'Before the noise.',
    'First light, first tab.',
    'Up before the field is.',
    'Rise and grind{n}. Gently.',
    'The day is still blank.',
    'Early bird{n}.',
    'Quiet before the rush.',
    'Sunrise mode.',
    'A head start{n}.',
    'Morning is loading.',
    'Dawn patrol{n}.',
    'The kettle is the only sound.',
    'Up with the birds{n}.',
    'Grey sky, clear plan.',
    'You beat the sun{n}.',
    'Morning, before morning.',
    'The inbox is still asleep.',
    'A slow start is still a start.',
  ],
  morning: [
    'Good morning{n}.',
    'Morning{n}. One thing at a time.',
    'Fresh field.',
    'Coffee, then tabs.',
    'Morning{n}. What is first?',
    'A clean slate.',
    'Hello again{n}.',
    'Start small{n}.',
    'The day is yours.',
    'Make it a good one{n}.',
    'Fresh start, fresh tab.',
    'Big things, small steps.',
    'Rise and shine{n}.',
    'Plenty of day left.',
    'Morning{n}. Pick one thing.',
    'New day, new grain.',
    'Good to see you{n}.',
    'Sun is up. So are you.',
    'Today has potential.',
    'Morning{n}. Breathe first.',
    'Small wins add up.',
    'Let us begin{n}.',
    'The page is blank. Good.',
  ],
  afternoon: [
    'Good afternoon{n}.',
    'Halfway there.',
    'Afternoon{n}. Keep it simple.',
    'Steady.',
    'Second wind{n}.',
    'Post-lunch focus.',
    'Still going{n}.',
    'The long middle of the day.',
    'Keep the momentum.',
    'One more push{n}.',
    'Water, then work.',
    'Afternoon light.',
    'Halfway through{n}.',
    'Afternoon{n}. Still on it?',
    'The sun is high. Focus is too.',
    'Snack break approved.',
    'Keep calm and close tabs.',
    'Halfway home{n}.',
    'The afternoon slump is optional.',
    'Stretch, then continue{n}.',
    'Deep work hours.',
    'Still plenty of daylight.',
  ],
  evening: [
    'Good evening{n}.',
    'Winding down.',
    'Evening{n}. Close a few tabs.',
    'Nearly done.',
    'Golden hour{n}.',
    'Time to slow down.',
    'The day is almost wrapped.',
    'Evening mode.',
    'Done is better than perfect{n}.',
    'Dim the lights.',
    'Good work today{n}.',
    'The field is settling.',
    'Evening{n}. Easy now.',
    'The sky is changing colour.',
    'Lights down, shoulders down.',
    'Evening{n}. You did enough.',
    'Time for the slow tabs.',
    'The day exhales.',
    'Sunset shift{n}.',
    'Put the hard stuff away.',
    'A quiet evening ahead.',
  ],
  late: [
    'Late again{n}.',
    'One more tab, then sleep.',
    'The day is done. Mostly.',
    'Wrap it up{n}.',
    'Tomorrow can wait.',
    'Bedtime soon{n}?',
    'Last call.',
    'Let the day go.',
    'Night is setting in{n}.',
    'Save it for tomorrow.',
    'Late hours{n}.',
    'The day has left the building.',
    'Tomorrow-you will thank you for sleeping.',
    'Almost midnight{n}.',
    'Final tab of the night?',
    'Lights out soon.',
    'Late, but still here{n}.',
    'The night shift begins.',
    'Rest is productive too{n}.',
  ],
  monday: ['Monday. Again.', 'New week, same grain.', 'Monday{n}. Fresh week.', 'A new week begins.'],
  tuesday: ['Tuesday{n}. Find the rhythm.', 'Tuesday. Getting going.'],
  wednesday: ['Midweek{n}.', 'Wednesday. Over the hill soon.'],
  thursday: ['Thursday{n}. Almost there.', 'Nearly Friday.'],
  friday: ['Friday{n}.', 'Almost the weekend.', 'Friday. Finish strong{n}.', 'Weekend is in sight.'],
  weekend: [
    'Weekend. No hurry.',
    'Slow day{n}.',
    'Weekend{n}. Rest counts too.',
    'No alarms today, hopefully.',
    'Lazy tab, lazy day.',
  ],
  newYear: ['Happy new year{n}.', 'A new year of tabs.', 'Fresh year, fresh field{n}.'],
  newYearsEve: ['Last day of the year{n}.', 'One more sunset this year.'],
  christmas: ['Merry Christmas{n}.', 'Quiet, cosy, Christmas.'],
  halloween: ['Happy Halloween{n}.', 'Something is moving in the grain.'],
  firstOfMonth: ['New month{n}.', 'A fresh page on the calendar.'],
  friday13: ['Friday the 13th{n}. Stay lucky.'],
};

function greetingFor(d, named) {
  const hr = d.getHours();
  const dow = d.getDay();
  const mo = d.getMonth();
  const day = d.getDate();
  let pools = [];
  pools.push(
    hr < 5 ? 'night' : hr < 8 ? 'early' : hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : hr < 22 ? 'evening' : 'late',
  );
  pools.push(pools[0]); // time of day comes up most often
  if (hr >= 5) {
    pools.push(['weekend', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'weekend'][dow]);
    if (day === 1) pools.push('firstOfMonth');
  }
  if (dow === 5 && day === 13) pools = ['friday13', pools[0]];
  if (mo === 9 && day === 31) pools = ['halloween', pools[0]];
  if (mo === 11 && (day === 24 || day === 25)) pools = ['christmas', pools[0]];
  if (mo === 11 && day === 31) pools = ['newYearsEve', pools[0]];
  if (mo === 0 && day === 1) pools = ['newYear'];
  let pool = GREET[pools[Math.floor(Math.random() * pools.length)]];
  // with a name, lines that can carry it come up more often
  if (named && Math.random() < 0.6) {
    const withName = pool.filter((l) => l.includes('{n}'));
    if (withName.length) pool = withName;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function greetSlot(d) {
  const hr = d.getHours();
  return d.toDateString() + (hr < 5 ? 0 : hr < 8 ? 1 : hr < 12 ? 2 : hr < 18 ? 3 : hr < 22 ? 4 : 5);
}

// a new line on every new tab, from the pool for the moment; a line is not shown again
// until every other line in reach has had its turn
function heldGreeting(named) {
  const d = new Date();
  let text = greetingFor(d, named);
  try {
    let seen = JSON.parse(localStorage.getItem('dt-greet-seen') || '[]');
    if (!Array.isArray(seen)) seen = [];
    for (let tries = 0; tries < 40 && seen.includes(text); tries++) text = greetingFor(d, named);
    if (seen.includes(text)) seen = [seen[seen.length - 1]]; // all used: start over, but not with the last one
    seen.push(text);
    if (seen.length > 120) seen = seen.slice(-120);
    localStorage.setItem('dt-greet-seen', JSON.stringify(seen));
  } catch {}
  return text;
}

function sayGreeting(t, name) {
  name = (name || '').trim();
  return t.replace('{n}', name ? `, ${name}` : '');
}

export { GREET, greetingFor, greetSlot, heldGreeting, sayGreeting };
