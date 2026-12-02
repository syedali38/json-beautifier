(function () {
  var root = document.querySelector(".site-nav");
  var button = document.querySelector(".nav-all-toggle");
  var menu = document.getElementById("all-tools-menu");
  if (!root || !button || !menu) return;

  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
  }

  button.addEventListener("click", function (event) {
    event.stopPropagation();
    if (menu.hidden) openMenu();
    else closeMenu();
  });

  document.addEventListener("click", function (event) {
    if (menu.hidden || root.contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || menu.hidden) return;
    var inside = root.contains(document.activeElement);
    closeMenu();
    if (inside) button.focus();
  });
})();
