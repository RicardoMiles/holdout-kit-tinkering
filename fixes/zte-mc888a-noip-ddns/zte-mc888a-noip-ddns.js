/*
 * ZTE MC888A / Three UK: No-IP DDNS password validation workaround.
 * Version: 0.1.0
 *
 * Paste into the console on your own, logged-in Hub DDNS settings page.
 * Loading this file only inspects the page. To change the local form:
 *   zteDdnsWorkaround.apply()
 * To undo that change before submitting:
 *   zteDdnsWorkaround.restore()
 *
 * No credentials are read, no requests are sent, and Apply is not clicked.
 * This is a temporary form change, not a firmware or authentication bypass.
 */
(function () {
  "use strict";

  const VERSION = "0.1.0";
  const RULE = "password_check";
  const IDS = ["ddnsPassword", "ddnsPassShow"];
  let saved = [];

  if (window.zteDdnsWorkaround) {
    console.info("zteDdnsWorkaround is already loaded. Reload to replace it.");
    return;
  }

  function refuse(code) {
    const error = new Error(code);
    error.code = code;
    throw error;
  }

  function context() {
    if (window.location.hash !== "#ddns_settings") {
      refuse("open-the-hub-ddns-settings-page");
    }
    const $ = window.jQuery;
    if (!$ || !$.validator || typeof $.fn.rules !== "function") {
      refuse("jquery-validation-not-available");
    }
    const form = document.getElementById("frmDDNS");
    if (!form || !$(form).data("validator")) {
      refuse("ddns-form-not-ready");
    }
    const provider = document.getElementById("ddnsProvider");
    if (!provider || provider.value !== "no-ip.com") {
      refuse("select-no-ip-first");
    }
    const method = $.validator.methods[RULE];
    if (typeof method !== "function") {
      refuse("password-check-not-found");
    }
    const source = Function.prototype.toString.call(method);
    const signature = ["(?=.*[A-Z])", "(?=.*\\d)", "[0-9A-Z]*$"];
    if (!signature.every(function (part) { return source.includes(part); })) {
      refuse("unrecognized-password-check-do-not-apply");
    }
    const fields = IDS.map(function (id) {
      const field = document.getElementById(id);
      if (!field || field.form !== form) {
        refuse("unexpected-ddns-password-fields");
      }
      return field;
    });
    return { $: $, form: form, fields: fields };
  }

  function failure(error) {
    return {
      status: "refused",
      reason: error.code || "unexpected-page-state",
      version: VERSION
    };
  }

  function inspect() {
    try {
      const ctx = context();
      const fields = ctx.fields.map(function (field) {
        const rules = ctx.$(field).rules();
        return {
          id: field.id,
          passwordCheck: Object.prototype.hasOwnProperty.call(rules, RULE),
          required: rules.required === true,
          maxlength: typeof rules.maxlength === "number" ? rules.maxlength : null
        };
      });
      const count = fields.filter(function (field) {
        return field.passwordCheck;
      }).length;
      return {
        status: count === 2 ? "ready" : count === 0 ? "already-clear" : "mixed-rules",
        version: VERSION,
        fields: fields
      };
    } catch (error) {
      return failure(error);
    }
  }

  function apply() {
    const report = inspect();
    if (report.status !== "ready") {
      return report;
    }
    let ctx;
    try {
      ctx = context();
    } catch (error) {
      return failure(error);
    }
    const records = ctx.fields.map(function (field) {
      return { field: field, original: ctx.$(field).rules()[RULE] };
    });
    const touched = [];
    try {
      records.forEach(function (record) {
        touched.push(record);
        ctx.$(record.field).rules("remove", RULE);
        if (Object.prototype.hasOwnProperty.call(ctx.$(record.field).rules(), RULE)) {
          refuse("rule-removal-did-not-take-effect");
        }
      });
    } catch (error) {
      let rollbackComplete = true;
      touched.forEach(function (record) {
        try {
          ctx.$(record.field).rules("add", { password_check: record.original });
        } catch (_) {
          rollbackComplete = false;
        }
      });
      return {
        status: "failed",
        reason: "rule-update-failed",
        rollbackComplete: rollbackComplete,
        nextStep: rollbackComplete ? "No settings submitted." : "Reload this page.",
        version: VERSION
      };
    }
    saved = records;
    return {
      status: "applied",
      changed: IDS.slice(),
      nextStep: "Click the Hub's Apply button, then check DDNS Status and public DNS.",
      version: VERSION
    };
  }

  function restore() {
    if (saved.length === 0) {
      return { status: "nothing-to-restore", version: VERSION };
    }
    if (!saved.every(function (record) {
      return record.field.isConnected &&
        document.getElementById(record.field.id) === record.field;
    })) {
      saved = [];
      return { status: "page-changed-no-fields-modified", version: VERSION };
    }
    try {
      const $ = window.jQuery;
      saved.forEach(function (record) {
        $(record.field).rules("add", { password_check: record.original });
      });
      saved = [];
      return { status: "restored", version: VERSION };
    } catch (_) {
      return { status: "restore-failed-reload-this-page", version: VERSION };
    }
  }

  window.zteDdnsWorkaround = Object.freeze({
    version: VERSION,
    inspect: inspect,
    apply: apply,
    restore: restore
  });
  console.info("Loaded. Nothing changed. Run zteDdnsWorkaround.apply() when ready.");
  console.info(inspect());
})();
