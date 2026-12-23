/**
 * Avara website enquiries -> Google Sheet + email to core@avaraintelligence.com.
 * Setup steps: docs/launch.md. Needs one Script property, SECRET. NOTIFY is optional and
 * replaces the address below (comma-separated for several).
 */
var DEFAULT_NOTIFY = "core@avaraintelligence.com";
var FIELDS = { pilot: ["name", "group", "city", "brand", "whatsapp"], brief: ["email"] };

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "unreadable" });
  }
  if (!body.secret || body.secret !== props.getProperty("SECRET")) return reply({ ok: false, error: "forbidden" });
  var fields = FIELDS[body.kind];
  if (!fields) return reply({ ok: false, error: "unknown kind" });

  // The row and the email are independent: one failing must not lose the enquiry.
  var saved = attempt("sheet", function () { save(body, fields); });
  var emailed = attempt("email", function () { notify(props.getProperty("NOTIFY") || DEFAULT_NOTIFY, body, fields); });
  return reply({ ok: saved || emailed, saved: saved, emailed: emailed });
}

/** Run this once from the editor: it asks for permission and sends a test email and row. */
function sendTest() {
  var body = { kind: "pilot", name: "Test", group: "Test Motors", city: "Bengaluru", brand: "Test", whatsapp: "+910000000000" };
  save(body, FIELDS.pilot);
  notify(PropertiesService.getScriptProperties().getProperty("NOTIFY") || DEFAULT_NOTIFY, body, FIELDS.pilot);
}

function save(body, fields) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet();
    var tab = sheet.getSheetByName(body.kind) || sheet.insertSheet(body.kind);
    if (tab.getLastRow() === 0) tab.appendRow(["received"].concat(fields));
    tab.appendRow([new Date()].concat(fields.map(function (f) { return asText(body[f]); })));
  } finally {
    lock.releaseLock();
  }
}

function notify(to, body, fields) {
  var pilot = body.kind === "pilot";
  var lines = fields.map(function (f) { return f + ": " + (body[f] || ""); });
  if (pilot) lines.push("", "Reply on WhatsApp: https://wa.me/" + String(body.whatsapp || "").replace(/\D/g, ""));
  lines.push("", "All enquiries: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  var mail = {
    to: to,
    name: "Avara website",
    subject: oneLine(pilot ? "New floor pilot request: " + body.group + ", " + body.city : "Architecture brief request: " + body.email),
    body: lines.join("\n"),
  };
  if (!pilot) mail.replyTo = body.email;
  MailApp.sendEmail(mail);
}

/** Sheets reads "+91..." as a number and "=..." as a formula. A leading quote keeps both as typed. */
function asText(v) {
  var s = String(v || "");
  return /^[=+\-@']/.test(s) ? "'" + s : s;
}

function oneLine(s) {
  return String(s).replace(/[\r\n]+/g, " ").slice(0, 200);
}

function attempt(what, f) {
  try {
    f();
    return true;
  } catch (err) {
    console.error(what + " failed: " + err);
    return false;
  }
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
