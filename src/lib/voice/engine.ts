/**
 * The voice logger's public face. The page loads this file with a dynamic
 * import, so compromise, chrono-node and fuse.js are only downloaded on /voice
 * (and only once the page has opened), never with the rest of the app.
 */
export { answerAll, fillAll, parseUtterance, questionsFor, type Draft, type Question } from "./parse";
export { rememberDoses, STANDARD } from "./doses";
export { medLine } from "./link";
