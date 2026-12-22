const EMPTY_VALUE = "—";

const pad = (value) => String(value).padStart(2, "0");

function parseDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

/** "19:30 04/01/2027"*/
export function formatDateTime(value, fallback = EMPTY_VALUE) {
    const date = parseDate(value);
    if (!date) return fallback;
    return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "04/01/2027" */
export function formatDate(value) {
    const date = parseDate(value);
    if (!date) return EMPTY_VALUE;
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "19:30" */
export function formatTime(value) {
    const date = parseDate(value);
    if (!date) return EMPTY_VALUE;
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "04/01/2027 · 19:30" */
export function formatDateWithTime(value) {
    const date = parseDate(value);
    if (!date) return EMPTY_VALUE;
    return `${formatDate(date)} · ${formatTime(date)}`;
}

/** "19:30 04/01/2027 - 21:30 04/01/2027" */
export function formatDateRange(start, end) {
    const startText = formatDateTime(start);
    const endText = formatDateTime(end);
    if (startText === EMPTY_VALUE && endText === EMPTY_VALUE) return EMPTY_VALUE;
    if (startText === EMPTY_VALUE) return endText;
    if (endText === EMPTY_VALUE) return startText;
    return `${startText} - ${endText}`;
}
