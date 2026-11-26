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

  function init() {
    enhanceSidebarCounts();
    enhanceHeroSearch();
  }

  if (typeof document$ !== "undefined" && document$.subscribe) {
    document$.subscribe(init);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

