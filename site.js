const newsToggle = document.querySelector('#news-toggle');
const olderNews = [...document.querySelectorAll('.older-news')];

// Without JavaScript, the news archive stays visible and fully readable.
if (newsToggle && olderNews.length) {
  olderNews.forEach(item => { item.hidden = true; });
  newsToggle.hidden = false;
  newsToggle.addEventListener('click', () => {
    const expanded = newsToggle.getAttribute('aria-expanded') === 'true';
    olderNews.forEach(item => { item.hidden = expanded; });
    newsToggle.setAttribute('aria-expanded', String(!expanded));
    newsToggle.firstChild.textContent = expanded ? 'Show more ' : 'Show less ';
  });
}
