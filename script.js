document.addEventListener("DOMContentLoaded", () => {
  let reviews = {};
  let users = [];
  let loggedInUser = null;

  const homeView = document.getElementById("home-view");
  const bookListView = document.getElementById("book-list-view");
  const bookDetailView = document.getElementById("book-detail-view");
  const bookGrid = document.getElementById("book-grid");
  const bookListTitle = document.getElementById("book-list-title");
  const loadingSpinner = document.getElementById("loading-spinner");
  const categoryPillsContainer = document.getElementById("category-pills");
  const backToHomeBtn = document.getElementById("back-to-home-btn");

  const homeLink = document.getElementById("home-link");
  const browseAllLink = document.getElementById("browse-all-link");
  const loginNav = document.getElementById("login-nav");
  const registerNav = document.getElementById("register-nav");
  const logoutNav = document.getElementById("logout-nav");
  const logoutBtn = document.getElementById("logout-btn");
  const loginModal = document.getElementById("login-modal");
  const registerModal = document.getElementById("register-modal");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  const API_BASE_URL = "https://www.googleapis.com/books/v1/volumes";

  const fetchBooks = async (query) => {
    showView(bookListView);
    loadingSpinner.classList.remove("hidden");
    bookGrid.innerHTML = "";
    try {
      const response = await fetch(`${API_BASE_URL}?q=${query}&maxResults=20`);
      if (!response.ok) throw new Error("Network response was not ok.");
      const data = await response.json();
      return data.items || [];
    } catch (error) {
      console.error("Fetch error:", error);
      bookGrid.innerHTML =
        "<p>Failed to fetch books. Please try again later.</p>";
      return [];
    } finally {
      loadingSpinner.classList.add("hidden");
    }
  };

  const fetchBookById = async (bookId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${bookId}`);
      if (!response.ok) throw new Error("Network response was not ok.");
      return await response.json();
    } catch (error) {
      console.error("Fetch error:", error);
      return null;
    }
  };

  const showToast = (message) => {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3000);
  };

  const updateNav = () => {
    if (loggedInUser) {
      loginNav.classList.add("hidden");
      registerNav.classList.add("hidden");
      logoutNav.classList.remove("hidden");
    } else {
      loginNav.classList.remove("hidden");
      registerNav.classList.remove("hidden");
      logoutNav.classList.add("hidden");
    }
  };

  const showView = (viewToShow) => {
    [homeView, bookListView, bookDetailView].forEach((view) =>
      view.classList.add("hidden")
    );
    viewToShow.classList.remove("hidden");
  };

  const renderCategoryPills = () => {
    const categories = [
      "Fantasy",
      "Science Fiction",
      "Mystery",
      "Horror",
      "Thriller",
      "History",
      "Biography",
      "Classic",
      "Dystopian",
    ];
    categoryPillsContainer.innerHTML = categories
      .map(
        (cat) =>
          `<a href="#" class="category-pill" data-category="${cat}">${cat}</a>`
      )
      .join("");
  };

  const renderBookList = (books, title) => {
    bookListTitle.textContent = title;
    bookGrid.innerHTML = "";
    if (!books || books.length === 0) {
      bookGrid.innerHTML = "<p>No books found.</p>";
      return;
    }
    books.forEach((book) => {
      const card = document.createElement("div");
      card.className = "book-card";
      card.dataset.bookId = book.id;
      const thumbnail =
        book.volumeInfo.imageLinks?.thumbnail ||
        "https://via.placeholder.com/128x192.png?text=No+Cover";
      card.innerHTML = `
          <img src="${thumbnail}" alt="${
        book.volumeInfo.title
      }" class="book-cover">
          <div class="book-card-content">
              <h3>${book.volumeInfo.title}</h3>
              <p>by ${
                book.volumeInfo.authors?.join(", ") || "Unknown Author"
              }</p>
          </div>
      `;
      card.addEventListener("click", () => renderBookDetail(book.id));
      bookGrid.appendChild(card);
    });
    showView(bookListView);
  };

  const renderBookDetail = async (bookId) => {
    bookDetailView.innerHTML = "";
    loadingSpinner.classList.remove("hidden");
    showView(bookDetailView);
    const book = await fetchBookById(bookId);
    loadingSpinner.classList.add("hidden");
    if (!book) {
      bookDetailView.innerHTML =
        "<p>Could not fetch book details. Please try again.</p>";
      return;
    }
    const bookReviews = reviews[bookId] || {};
    let reviewsHTML =
      Object.keys(bookReviews).length > 0
        ? Object.entries(bookReviews)
            .map(
              ([user, text]) => `
        <div class="review-card">
            <strong>${user}:</strong>
            <p>${text}</p>
            ${
              user === loggedInUser
                ? `<button class="delete-review-btn" data-book-id="${bookId}">&times;</button>`
                : ""
            }
        </div>`
            )
            .join("")
        : "<p>No reviews yet.</p>";
    const reviewFormHTML = loggedInUser
      ? `<form id="review-form" data-book-id="${bookId}">
          <h3>Add or Update Your Review</h3>
          <textarea id="review-text" placeholder="Share your thoughts..." required>${
            bookReviews[loggedInUser] || ""
          }</textarea>
          <button type="submit" class="btn btn-primary">Submit Review</button>
      </form>`
      : `<p>Please <a href="#" id="login-from-detail">login</a> to leave a review.</p>`;
    const thumbnail =
      book.volumeInfo.imageLinks?.thumbnail ||
      "https://via.placeholder.com/150x220.png?text=No+Cover";
    bookDetailView.innerHTML = `
      <button class="btn btn-secondary" id="back-to-list-btn">&larr; Back to List</button>
      <div class="book-detail-layout">
          <div class="book-cover-container">
              <img src="${thumbnail.replace("&zoom=1", "&zoom=0")}" alt="${
      book.volumeInfo.title
    }">
          </div>
          <div class="book-info">
              <h1>${book.volumeInfo.title}</h1>
              <span>by ${
                book.volumeInfo.authors?.join(", ") || "Unknown Author"
              }</span>
              <p><strong>Published:</strong> ${
                book.volumeInfo.publishedDate || "N/A"
              }</p>
              <div class="book-description">
                  ${book.volumeInfo.description || "No description available."}
              </div>
          </div>
          <div class="reviews-section">
              <h2>Reviews</h2>
              <div id="review-list">${reviewsHTML}</div>
              ${reviewFormHTML}
          </div>
      </div>
    `;
    document
      .getElementById("back-to-list-btn")
      .addEventListener("click", () => showView(bookListView));
    if (loggedInUser) {
      document
        .getElementById("review-form")
        .addEventListener("submit", handleReviewSubmit);
      document
        .querySelectorAll(".delete-review-btn")
        .forEach((btn) => btn.addEventListener("click", handleReviewDelete));
    } else {
      document
        .getElementById("login-from-detail")
        .addEventListener("click", (e) => {
          e.preventDefault();
          loginModal.style.display = "flex";
        });
    }
  };

  homeLink.addEventListener("click", (e) => {
    e.preventDefault();
    showView(homeView);
  });

  backToHomeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    showView(homeView);
  });

  browseAllLink.addEventListener("click", async (e) => {
    e.preventDefault();
    const allBooks = await fetchBooks("popular books");
    renderBookList(allBooks, "Popular Books");
  });

  const handleSearch = async () => {
    const query = document.getElementById("home-search-input").value.trim();
    if (query) {
      const results = await fetchBooks(query);
      renderBookList(results, `Search Results for "${query}"`);
    }
  };

  document
    .getElementById("home-search-btn")
    .addEventListener("click", handleSearch);
  document
    .getElementById("home-search-input")
    .addEventListener("keypress", (e) => {
      if (e.key === "Enter") handleSearch();
    });

  categoryPillsContainer.addEventListener("click", async (e) => {
    e.preventDefault();
    const target = e.target;
    if (target.classList.contains("category-pill")) {
      const category = target.dataset.category;
      const results = await fetchBooks(category);
      renderBookList(results, `Results for "${category}"`);
    }
  });

  const setupModals = () => {
    const modals = document.querySelectorAll(".modal");
    const closeBtns = document.querySelectorAll(".close-btn");
    document
      .getElementById("login-btn")
      .addEventListener("click", () => (loginModal.style.display = "flex"));
    document
      .getElementById("register-btn")
      .addEventListener("click", () => (registerModal.style.display = "flex"));
    closeBtns.forEach(
      (btn) =>
        (btn.onclick = () => modals.forEach((m) => (m.style.display = "none")))
    );
    window.onclick = (e) => {
      if (e.target.classList.contains("modal")) {
        modals.forEach((m) => (m.style.display = "none"));
      }
    };
  };

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("register-username").value;
    const password = document.getElementById("register-password").value;
    const errorEl = document.getElementById("register-error");
    if (users.find((u) => u.username === username)) {
      errorEl.textContent = "Username already exists!";
    } else {
      users.push({ username, password });
      errorEl.textContent = "";
      registerModal.style.display = "none";
      showToast("Registration successful! Please login.");
    }
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("login-username").value;
    const password = document.getElementById("login-password").value;
    const errorEl = document.getElementById("login-error");
    const user = users.find(
      (u) => u.username === username && u.password === password
    );
    if (user) {
      loggedInUser = username;
      errorEl.textContent = "";
      loginModal.style.display = "none";
      showToast(`Welcome back, ${username}!`);
      updateNav();
      if (!bookDetailView.classList.contains("hidden")) {
        const bookId =
          bookDetailView.querySelector("[data-book-id]")?.dataset.bookId;
        if (bookId) renderBookDetail(bookId);
      }
    } else {
      errorEl.textContent = "Invalid username or password.";
    }
  });

  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const user = loggedInUser;
    loggedInUser = null;
    updateNav();
    showView(homeView);
    showToast(`Goodbye, ${user}!`);
  });

  function handleReviewSubmit(e) {
    e.preventDefault();
    const bookId = e.target.dataset.bookId;
    const reviewText = document.getElementById("review-text").value.trim();
    if (!reviews[bookId]) reviews[bookId] = {};
    reviews[bookId][loggedInUser] = reviewText;
    showToast("Your review has been submitted!");
    renderBookDetail(bookId);
  }

  function handleReviewDelete(e) {
    const bookId = e.target.dataset.bookId;
    delete reviews[bookId][loggedInUser];
    showToast("Your review has been deleted.");
    renderBookDetail(bookId);
  }

  const initialize = () => {
    updateNav();
    setupModals();
    renderCategoryPills();
    showView(homeView);
  };

  initialize();
});
