/**
 * Avara website enquiries -> Google Sheet + email to core@avaraintelligence.com.
 * Setup steps: docs/launch.md. Needs one Script property, SECRET. NOTIFY is optional and
 * replaces the address below (comma-separated for several).
 */
var DEFAULT_NOTIFY = "core@avaraintelligence.com";
/** The website promises this on /privacy. Change both together. */
var KEEP_DAYS = 90;
var SENDER = "Avara website";
var SUBJECTS = ["New floor pilot request", "Architecture brief request"];
var FIELDS = { pilot: ["name", "group", "city", "brand", "whatsapp"], brief: ["email"] };

/** What the form calls each field. The sheet keeps the short names. */
var LABELS = { group: "company", brand: "sells" };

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

/**
 * Run this once from the editor. Every night after that, enquiries older than KEEP_DAYS are deleted
 * from the sheet and their notification emails go to the bin (Gmail empties it after 30 days, so
 * it bins them 30 days early). Other emails, and your own replies, are never touched.
 */
function startCleanup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "cleanUp") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("cleanUp").timeBased().everyDays(1).atHour(3).create();
  cleanUp();
}

function cleanUp() {
  attempt("sheet cleanup", function () {
    var before = Date.now() - KEEP_DAYS * 86400000;
    Object.keys(FIELDS).forEach(function (kind) {
      var tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(kind);
      if (!tab) return;
      var rows = tab.getDataRange().getValues();
      // From the bottom up, so deleting a row doesn't move the ones still to check.
      for (var i = rows.length - 1; i > 0; i--) {
        if (rows[i][0] instanceof Date && rows[i][0].getTime() < before) tab.deleteRow(i + 1);
      }
    });
  });
  attempt("email cleanup", function () {
    var days = KEEP_DAYS - 30;
    var before = Date.now() - days * 86400000;
    SUBJECTS.forEach(function (subject) {
      GmailApp.search('subject:"' + subject + '" older_than:' + days + "d", 0, 100).forEach(function (thread) {
        thread.getMessages().forEach(function (m) {
          var ours = m.getFrom().indexOf(SENDER) === 0 || m.getFrom().indexOf('"' + SENDER + '"') === 0;
          if (ours && m.getSubject().indexOf(subject) === 0 && m.getDate().getTime() < before) m.moveToTrash();
        });
      });
    });
  });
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
  var lines = fields.map(function (f) { return (LABELS[f] || f) + ": " + (body[f] || ""); });
  if (pilot) lines.push("", "Reply on WhatsApp: https://wa.me/" + String(body.whatsapp || "").replace(/\D/g, ""));
  lines.push("", "All enquiries: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  var mail = {
    to: to,
    name: SENDER,
    subject: oneLine(pilot ? SUBJECTS[0] + ": " + body.group + ", " + body.city : SUBJECTS[1] + ": " + body.email),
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
