const newsContainer = document.getElementById("newsContainer");
const loading = document.getElementById("loading");
const categoryTitle = document.getElementById("categoryTitle");
const pageInfo = document.getElementById("pageInfo");
const chartContainer = document.getElementById("chartContainer");

let currentNews = [];
let filteredNews = [];
let currentPage = 1;
const itemsPerPage = 6;

// Ảnh mặc định, không phụ thuộc website bên ngoài
const DEFAULT_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="350">
      <rect width="100%" height="100%" fill="#0f172a"/>
      <text x="50%" y="50%" fill="white" font-size="32" font-family="Arial"
        text-anchor="middle" dominant-baseline="middle">
        Tech News
      </text>
    </svg>
  `);

function showLoading(isShow) {
  loading.style.display = isShow ? "block" : "none";
}

// Tải tin từ DEV.to
async function loadDevNews(tag = "technology") {
  try {
    showLoading(true);
    newsContainer.innerHTML = "";
    chartContainer.innerHTML = "";
    categoryTitle.innerText = `Tin chủ đề: ${tag}`;

    const response = await fetch(`https://dev.to/api/articles?tag=${tag}&per_page=30`);

    if (!response.ok) {
      throw new Error("Không thể gọi DEV.to API");
    }

    const data = await response.json();

    currentNews = data.map(article => ({
      title: article.title || "Không có tiêu đề",
      description: article.description || "Không có mô tả.",
      image: article.cover_image || article.social_image || DEFAULT_IMAGE,
      date: article.published_at || "",
      url: article.url || "#",
      source: "DEV.to",
      category: tag
    }));

    filteredNews = [...currentNews];
    currentPage = 1;

    displayNews();
    renderChart();
  } catch (error) {
    console.error(error);
    newsContainer.innerHTML = `
      <p style="text-align:center; color:red;">
        Không thể tải tin tức. Vui lòng kiểm tra kết nối mạng hoặc Console.
      </p>
    `;
  } finally {
    showLoading(false);
  }
}

// Tải tin từ Hacker News
async function loadHackerNews() {
  try {
    showLoading(true);
    newsContainer.innerHTML = "";
    chartContainer.innerHTML = "";
    categoryTitle.innerText = "Tin nổi bật từ Hacker News";

    const idsResponse = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json");

    if (!idsResponse.ok) {
      throw new Error("Không thể gọi Hacker News API");
    }

    const ids = await idsResponse.json();
    const first30Ids = ids.slice(0, 30);

    const newsPromises = first30Ids.map(id =>
      fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)
        .then(res => res.json())
    );

    const stories = await Promise.all(newsPromises);

    currentNews = stories.map(story => ({
      title: story.title || "Không có tiêu đề",
      description: `Điểm: ${story.score || 0} | Bình luận: ${story.descendants || 0}`,
      image: DEFAULT_IMAGE,
      date: story.time ? new Date(story.time * 1000).toISOString() : "",
      url: story.url || `https://news.ycombinator.com/item?id=${story.id}`,
      source: "Hacker News",
      category: "hacker-news"
    }));

    filteredNews = [...currentNews];
    currentPage = 1;

    displayNews();
    renderChart();
  } catch (error) {
    console.error(error);
    newsContainer.innerHTML = `
      <p style="text-align:center; color:red;">
        Không thể tải tin tức từ Hacker News.
      </p>
    `;
  } finally {
    showLoading(false);
  }
}

// Hiển thị tin có phân trang
function displayNews() {
  newsContainer.innerHTML = "";

  if (filteredNews.length === 0) {
    newsContainer.innerHTML = "<p style='text-align:center;'>Không tìm thấy tin tức phù hợp.</p>";
    pageInfo.innerText = "Trang 0 / 0";
    return;
  }

  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const pageNews = filteredNews.slice(start, end);

  pageNews.forEach((news, index) => {
    const realIndex = start + index;

    const card = document.createElement("div");
    card.className = "news-card";

    const dateText = news.date
      ? new Date(news.date).toLocaleDateString("vi-VN")
      : "Không rõ ngày";

    const isFavorite = checkFavorite(news.url);

    card.innerHTML = `
      <img 
        src="${news.image}" 
        alt="Ảnh tin tức"
        onerror="this.onerror=null; this.src='${DEFAULT_IMAGE}'"
      >

      <div class="news-content">
        <h3>${news.title}</h3>
        <p>${news.description}</p>
        <p class="date">Nguồn: ${news.source} | Ngày: ${dateText}</p>

        <div class="card-actions">
          <button onclick="openDetail(${realIndex})">Chi tiết</button>
          <a href="${news.url}" target="_blank">Đọc thêm</a>
          <button class="favorite-btn" onclick="toggleFavorite(${realIndex})">
            ${isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
          </button>
        </div>
      </div>
    `;

    newsContainer.appendChild(card);
  });

  const totalPages = Math.ceil(filteredNews.length / itemsPerPage);
  pageInfo.innerText = `Trang ${currentPage} / ${totalPages}`;
}

// Tìm kiếm
function searchNews() {
  const keyword = document.getElementById("searchInput").value.toLowerCase();

  filteredNews = currentNews.filter(news =>
    news.title.toLowerCase().includes(keyword) ||
    news.description.toLowerCase().includes(keyword)
  );

  currentPage = 1;
  displayNews();
  renderChart();
}

// Lọc ngày
function filterByDate() {
  const filterValue = document.getElementById("dateFilter").value;
  const now = new Date();

  if (filterValue === "all") {
    filteredNews = [...currentNews];
  } else {
    let days = 0;

    if (filterValue === "today") days = 1;
    if (filterValue === "7days") days = 7;
    if (filterValue === "30days") days = 30;

    filteredNews = currentNews.filter(news => {
      if (!news.date) return false;

      const newsDate = new Date(news.date);
      const diffDays = (now - newsDate) / (1000 * 60 * 60 * 24);

      return diffDays <= days;
    });
  }

  currentPage = 1;
  displayNews();
  renderChart();
}

// Trang trước
function prevPage() {
  if (currentPage > 1) {
    currentPage--;
    displayNews();
  }
}

// Trang sau
function nextPage() {
  const totalPages = Math.ceil(filteredNews.length / itemsPerPage);

  if (currentPage < totalPages) {
    currentPage++;
    displayNews();
  }
}

// Dark Mode
function toggleDarkMode() {
  document.body.classList.toggle("dark");

  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("darkMode", isDark);

  document.getElementById("darkModeBtn").innerText = isDark
    ? "☀️ Light Mode"
    : "🌙 Dark Mode";
}

function loadDarkMode() {
  const isDark = localStorage.getItem("darkMode") === "true";

  if (isDark) {
    document.body.classList.add("dark");
    document.getElementById("darkModeBtn").innerText = "☀️ Light Mode";
  }
}

// Yêu thích
function checkFavorite(url) {
  const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
  return favorites.some(item => item.url === url);
}

function toggleFavorite(index) {
  const news = filteredNews[index];
  let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

  const exists = favorites.some(item => item.url === news.url);

  if (exists) {
    favorites = favorites.filter(item => item.url !== news.url);
    alert("Đã bỏ khỏi danh sách yêu thích!");
  } else {
    favorites.push(news);
    alert("Đã lưu vào danh sách yêu thích!");
  }

  localStorage.setItem("favorites", JSON.stringify(favorites));
  displayNews();
}

function showFavorites() {
  const favorites = JSON.parse(localStorage.getItem("favorites")) || [];

  categoryTitle.innerText = "Danh sách tin yêu thích";
  currentNews = favorites;
  filteredNews = [...favorites];
  currentPage = 1;

  displayNews();
  renderChart();
}

// Chi tiết tin
function openDetail(index) {
  const news = filteredNews[index];

  document.getElementById("detailTitle").innerText = news.title;
  document.getElementById("detailSource").innerText = `Nguồn: ${news.source}`;

  document.getElementById("detailDate").innerText = news.date
    ? `Ngày đăng: ${new Date(news.date).toLocaleDateString("vi-VN")}`
    : "Ngày đăng: Không rõ";

  document.getElementById("detailDescription").innerText = news.description;
  document.getElementById("detailLink").href = news.url;

  document.getElementById("detailModal").style.display = "block";
}

function closeDetail() {
  document.getElementById("detailModal").style.display = "none";
}

// Biểu đồ đơn giản
function renderChart() {
  chartContainer.innerHTML = "";

  if (filteredNews.length === 0) {
    chartContainer.innerHTML = "<p>Không có dữ liệu để vẽ biểu đồ.</p>";
    return;
  }

  const countBySource = {};

  filteredNews.forEach(news => {
    countBySource[news.source] = (countBySource[news.source] || 0) + 1;
  });

  const maxValue = Math.max(...Object.values(countBySource));

  for (let source in countBySource) {
    const value = countBySource[source];
    const widthPercent = (value / maxValue) * 100;

    const row = document.createElement("div");
    row.className = "chart-row";

    row.innerHTML = `
      <div class="chart-label">${source}</div>
      <div class="chart-bar" style="width: ${widthPercent}%;">
        ${value} tin
      </div>
    `;

    chartContainer.appendChild(row);
  }
}

// Đóng popup khi bấm ra ngoài
window.onclick = function(event) {
  const modal = document.getElementById("detailModal");

  if (event.target === modal) {
    closeDetail();
  }
};

// Chạy khi mở trang
loadDarkMode();
loadDevNews("technology");