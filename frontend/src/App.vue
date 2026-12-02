<template>
  <div class="app-container">
    <nav class="navbar">
      <router-link to="/" class="brand">🏥 智慧醫療掛號與預診系統</router-link>
      <div class="nav-links">
        <router-link to="/">首頁</router-link>
      </div>
    </nav>
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<style>
body {
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f4f7f9;
  margin: 0;
  color: #1e293b;
}
.navbar {
  background-color: #1e3a8a;
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.brand {
  color: white;
  text-decoration: none;
  font-size: 1.2rem;
  font-weight: bold;
}
.nav-links a {
  color: #cbd5e1;
  text-decoration: none;
  margin-left: 1rem;
  font-weight: bold;
  padding: 0.45rem 0.9rem;
  border-radius: 6px;
}
.nav-links a.router-link-active {
  background-color: #3b82f6;
  color: white;
}
.main-content {
  max-width: 1040px;
  margin: 2rem auto;
  padding: 0 1rem;
}
</style>
