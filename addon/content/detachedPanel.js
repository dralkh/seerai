/* global document, window, Zotero */
var SeeraiDetached = {
  init: async function () {
    var container = document.getElementById("seerai-container");

    try {
      if (!container) return;

      this.showMessage(container, "Loading...", "Connecting to Zotero...");

      // Find Zotero instance
      var zoteroInstance = null;
      var mainWindow = null;

      // Try getting from opener
      if (window.opener && window.opener.Zotero) {
        zoteroInstance = window.opener.Zotero;
        mainWindow = window.opener;
      }
      // Try standard global if available (unlikely in detached)
      else if (typeof Zotero !== "undefined") {
        zoteroInstance = Zotero;
        mainWindow = Zotero.getMainWindow();
      }

      if (!zoteroInstance) {
        this.showMessage(
          container,
          "Connection Error",
          "Could not find Zotero instance. Please close and reopen this window.",
        );
        return;
      }

      // Check if SeerAI is loaded
      if (!zoteroInstance.SeerAI) {
        this.showMessage(
          container,
          "Error",
          "SeerAI plugin is not fully loaded. Please restart Zotero.",
        );
        return;
      }

      var addon = zoteroInstance.SeerAI;
      var api = addon.api;

      // Get current item
      var zp = mainWindow?.ZoteroPane || zoteroInstance.getActiveZoteroPane();
      var items = zp ? zp.getSelectedItems() : [];
      var item = items.length > 0 ? items[0] : null;

      if (item) {
        if (
          api &&
          api.Assistant &&
          typeof api.Assistant.renderToContainer === "function"
        ) {
          // Render the actual interface!
          try {
            await api.Assistant.renderToContainer(container, item);
          } catch (ex) {
            this.showMessage(
              container,
              "Render Error",
              ex.toString() + "\n" + (ex.stack || ""),
            );
          }
        } else {
          this.showMessage(
            container,
            "Loading...",
            "Initializing SeerAI components...",
          );
          // Retry in a moment if components aren't loaded yet
          window.setTimeout(() => this.init(), 1000);
        }
      } else {
        this.showMessage(
          container,
          "No Item Selected",
          "Select an item in Zotero to begin chatting",
        );
      }
    } catch (e) {
      // Robust error logging
      var errorMsg = e.toString();
      if (typeof Zotero !== "undefined")
        Zotero.debug("[seerai] Detached window error: " + errorMsg);
      else if (window.console) window.console.error(e);

      this.showMessage(container, "Error", errorMsg);
    }
  },
  showMessage: function (container, title, message) {
    // Clear everything
    container.innerHTML = "";

    var div = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
    div.setAttribute(
      "style",
      "padding: 40px; text-align: center; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    );

    var icon = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
    icon.setAttribute("style", "font-size: 48px; margin-bottom: 16px;");
    icon.textContent = "\u{1F4DA}";

    var titleEl = document.createElementNS(
      "http://www.w3.org/1999/xhtml",
      "div",
    );
    titleEl.setAttribute(
      "style",
      "font-size: 18px; font-weight: 600; margin-bottom: 8px;",
    );
    titleEl.textContent = title;

    var msgEl = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
    msgEl.setAttribute(
      "style",
      "font-size: 14px; color: gray; white-space: pre-wrap;",
    );
    msgEl.textContent = message;

    div.appendChild(icon);
    div.appendChild(titleEl);
    div.appendChild(msgEl);
    container.appendChild(div);
  },
};

window.addEventListener("load", () => SeeraiDetached.init(), { once: true });
