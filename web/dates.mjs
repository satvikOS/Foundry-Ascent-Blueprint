// Foundry Ascent production module: packages/core/src/path/dates.ts
const DAY_MS = 86_400_000;
const at = (iso) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
export function addDays(iso, days) {
    return new Date(at(iso) + days * DAY_MS).toISOString().slice(0, 10);
}
export function daysBetween(from, to) {
    return Math.round((at(to) - at(from)) / DAY_MS);
}
const weekdayOf = (iso) => new Date(at(iso)).getUTCDay();
export function onWeekday(iso) {
    const day = weekdayOf(iso);
    return day === 6 ? addDays(iso, 2) : day === 0 ? addDays(iso, 1) : iso;
}
function backToWeekday(iso) {
    const day = weekdayOf(iso);
    return day === 6 ? addDays(iso, -1) : day === 0 ? addDays(iso, -2) : iso;
}
export function dueOnFor(today, days, deadline) {
    const due = onWeekday(addDays(today, days));
    if (deadline === null || deadline < today || due <= deadline)
        return due;
    const pulled = backToWeekday(deadline);
    return pulled < today ? today : pulled;
}
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
export function monthDay(iso) {
    const d = new Date(at(iso));
    return `${MONTHS[d.getUTCMonth()] ?? ''} ${String(d.getUTCDate())}`;
}
export function weekdayName(iso) {
    return WEEKDAYS[weekdayOf(iso)] ?? '';
}
export function sayComing(today, iso) {
    const days = daysBetween(today, iso);
    if (days === 0)
        return 'today';
    if (days === 1)
        return 'tomorrow';
    return days > 1 && days < 7 ? weekdayName(iso) : monthDay(iso);
}
export function sayDue(today, iso) {
    return iso < today ? sayPast(today, iso) : sayComing(today, iso);
}
export function sayPast(today, iso) {
    const days = daysBetween(iso, today);
    if (days <= 0)
        return 'today';
    if (days === 1)
        return 'yesterday';
    return days < 7 ? `last ${weekdayName(iso)}` : `on ${monthDay(iso)}`;
}
const COUNT_WORDS = {
    a: 1,
    an: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    ten: 10,
};
function comingWeekday(today, weekday) {
    const ahead = (weekday - weekdayOf(today) + 7) % 7;
    return addDays(today, ahead === 0 ? 7 : ahead);
}
export function daySaid(text, today) {
    const t = text.toLowerCase().replace(/\s+/g, ' ');
    if (/\b(?:today|tonight|this (?:afternoon|evening|morning))\b/.test(t))
        return today;
    if (/\btomorrow\b/.test(t))
        return addDays(today, 1);
    const month = new RegExp(`\\b(${MONTHS.join('|').toLowerCase()})\\.? (\\d{1,2})\\b`).exec(t);
    if (month !== null) {
        const index = MONTHS.findIndex((m) => m.toLowerCase() === month[1]);
        const year = Number(today.slice(0, 4));
        const iso = (y) => `${String(y)}-${String(index + 1).padStart(2, '0')}-${(month[2] ?? '').padStart(2, '0')}`;
        if (!Number.isNaN(at(iso(year))) && addDays(iso(year), 0) === iso(year))
            return iso(year) >= today ? iso(year) : iso(year + 1);
    }
    const inDays = /\b(?:in|within) (?:the next )?(an?|one|two|three|four|five|six|seven|ten|\d{1,2}) (days?|weeks?)\b/.exec(t);
    if (inDays !== null) {
        const n = COUNT_WORDS[inDays[1] ?? ''] ?? Number(inDays[1]);
        return addDays(today, (inDays[2] ?? '').startsWith('week') ? n * 7 : n);
    }
    const weekday = new RegExp(`\\b(next )?(${WEEKDAYS.join('|').toLowerCase()})\\b`).exec(t);
    if (weekday !== null) {
        const index = WEEKDAYS.findIndex((d) => d.toLowerCase() === weekday[2]);
        const coming = comingWeekday(today, index);
        return weekday[1] !== undefined && daysBetween(today, coming) < 4 ? addDays(coming, 7) : coming;
    }
    if (/\b(?:this week|end of (?:the|this) week|by the weekend)\b/.test(t)) {
        const day = weekdayOf(today);
        return day === 5 ? addDays(today, 2) : day === 6 ? addDays(today, 1) : comingWeekday(today, 5);
    }
    if (/\b(?:this|the) weekend\b/.test(t))
        return weekdayOf(today) === 0 ? today : comingWeekday(today, 0);
    if (/\bnext week\b/.test(t))
        return addDays(comingWeekday(today, 1), 4);
    return null;
}
