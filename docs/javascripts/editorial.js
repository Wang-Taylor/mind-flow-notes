/* MindFlowIO Editorial Enhancements
 * 1. 为左侧目录栏各分类自动标注篇数
 * 2. 首页搜索框直接联动 MkDocs Material 原生搜索
 */
(function () {
  function enhanceSidebarCounts() {
    var topItems = document.querySelectorAll(
      ".md-nav--primary > .md-nav__list > .md-nav__item--nested"
    );
    topItems.forEach(function (item) {
      var label = item.querySelector(":scope > label.md-nav__link");
      if (!label || label.querySelector(".mf-nav-count")) return;

      var leafLinks = item.querySelectorAll(".md-nav__list a.md-nav__link");
      if (!leafLinks.length) return;

      var countEl = document.createElement("span");
      countEl.className = "mf-nav-count";
      countEl.textContent = String(leafLinks.length);

      var icon = label.querySelector(".md-nav__icon");
      if (icon) {
        label.insertBefore(countEl, icon);
      } else {
        label.appendChild(countEl);
      }
    });
  }

  function enhanceHeroSearch() {
    var form = document.querySelector("[data-mf-search]");
    if (!form || form.dataset.mfBound === "1") return;
    form.dataset.mfBound = "1";

    var heroInput = form.querySelector(".mf-search__input");

    function openNativeSearch(query) {
      var toggle = document.querySelector("[data-md-toggle='search']");
      var nativeInput = document.querySelector(".md-search__input");
      if (toggle) {
        toggle.checked = true;
      }
      if (nativeInput) {
        nativeInput.focus();
        if (typeof query === "string" && query.trim()) {
          nativeInput.value = query.trim();
          nativeInput.dispatchEvent(new Event("input", { bubbles: true }));
          nativeInput.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
        }
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      openNativeSearch(heroInput ? heroInput.value : "");
    });
  }

  function enhanceJingfangEmbed() {
    var frame = document.getElementById("jingfang-model-frame");
    if (!frame || frame.dataset.mfBound === "1") return;
    frame.dataset.mfBound = "1";

    function pushTheme() {
      var scheme = document.body.getAttribute("data-md-color-scheme") || "default";
      try {
        frame.contentWindow.postMessage({ type: "mindflow-theme", scheme: scheme }, "*");
      } catch (_) {}
    }

    frame.addEventListener("load", pushTheme);
    pushTheme();

    if (!window.__mfJingfangListenersBound) {
      window.__mfJingfangListenersBound = true;
      var obs = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          if (mutations[i].attributeName === "data-md-color-scheme") {
            var cur = document.getElementById("jingfang-model-frame");
            if (cur && cur.contentWindow) {
              var scheme = document.body.getAttribute("data-md-color-scheme") || "default";
              try {
                cur.contentWindow.postMessage({ type: "mindflow-theme", scheme: scheme }, "*");
              } catch (_) {}
            }
            break;
          }
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });

      window.addEventListener("message", function (ev) {
        if (ev.data && ev.data.type === "jingfang-resize" && typeof ev.data.height === "number") {
          var cur = document.getElementById("jingfang-model-frame");
          if (cur) {
            cur.style.height = Math.max(ev.data.height + 24, 920) + "px";
          }
        }
      });
    }
  }

  function init() {
    enhanceSidebarCounts();
    enhanceHeroSearch();
    enhanceJingfangEmbed();
  }

  if (typeof document$ !== "undefined" && document$.subscribe) {
    document$.subscribe(init);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

