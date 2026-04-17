// /volume1/web/public/js/script.js (if needed)

document.addEventListener('DOMContentLoaded', function() {
  const exploreButton = document.querySelector('.common-button computer-button');
  if (exploreButton) {
    exploreButton.addEventListener('click', function(event) {
      event.preventDefault();
      window.location.href = '/login';
    });
  }
});