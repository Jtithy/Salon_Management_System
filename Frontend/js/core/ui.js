import { t } from "./i18n.js";
import { $, esc } from "./utils.js";

export function toast(message, type = "success") {
  const node = document.createElement("div");
  node.className = `toast${type === "error" ? " error" : ""}`;
  node.textContent = message;
  $("#toastRegion").append(node);
  setTimeout(() => node.remove(), 3400);
}

/**
 * Generic form dialog.
 * fields: [{name, labelKey, type, required, min, value, placeholderKey, options:[{value,label}]}]
 * onSubmit(data) → return false to keep the dialog open.
 */
export function openForm({ eyebrowKey, titleKey, titleParams, submitKey = "common.save", fields, onSubmit }) {
  $("#formEyebrow").textContent = t(eyebrowKey);
  $("#formTitle").textContent = t(titleKey, titleParams);
  $("#formSubmit").textContent = t(submitKey);
  $("#formFields").innerHTML = fields.map(f => {
    const id = `ff-${f.name}`;
    const label = `<label class="field-label" for="${id}">${esc(t(f.labelKey))}${f.required ? " *" : ""}</label>`;
    if (f.type === "select") {
      return label + `<select class="form-control" id="${id}" name="${f.name}">${f.options.map(o => `<option value="${esc(o.value)}"${String(o.value) === String(f.value) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
    }
    return label + `<input class="form-control" id="${id}" name="${f.name}" type="${f.type || "text"}" ${f.min !== undefined ? `min="${f.min}"` : ""} value="${esc(f.value ?? "")}" placeholder="${esc(f.placeholderKey ? t(f.placeholderKey) : "")}" ${f.type === "tel" ? 'inputmode="tel"' : ""}>`;
  }).join("");

  const form = $("#formModalForm");
  form.onsubmit = async event => {
    event.preventDefault();
    let ok = true;
    fields.forEach(f => {
      const el = form.elements[f.name];
      const empty = !String(el.value).trim();
      const badNum = f.type === "number" && f.required && (empty || Number(el.value) < (f.min ?? -Infinity));
      el.classList.toggle("invalid", (f.required && empty) || badNum);
      if ((f.required && empty) || badNum) ok = false;
    });
    if (!ok) return toast(t("common.fillRequired"), "error");
    const data = Object.fromEntries(new FormData(form).entries());
    const submitButton = $("#formSubmit");
    submitButton.disabled = true;
    try {
      const result = await onSubmit(data);
      if (result !== false) $("#formModal").close();
    } catch (error) {
      toast(error?.message || "Could not save this record.", "error");
    } finally {
      submitButton.disabled = false;
    }
  };
  $("#formModal").showModal();
  form.querySelector("input,select")?.focus();
}

export function initDialogs() {
  document.querySelectorAll("dialog").forEach(d => {
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  });
}
