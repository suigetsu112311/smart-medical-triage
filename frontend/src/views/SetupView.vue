<template>
  <div class="card">
    <h3>步驟一：建立符合 TW Core IG 的基礎 FHIR 資源</h3>
    <p>
      系統將依序建立：<strong
        >Organization (醫療機構) ➔ Practitioner (醫師) ➔ Patient (病人)</strong
      >
    </p>

    <button @click="initFhirResources" :disabled="loading" class="btn-primary">
      {{ loading ? "正在寫入 HAPI FHIR Server..." : "一鍵初始化 TW Core 資源" }}
    </button>

    <div v-if="results" class="results-grid">
      <div class="res-box">
        <h4>1. Organization (醫療機構)</h4>
        <p>
          <strong>Resource ID:</strong>
          <code>{{ results.organization.id }}</code>
        </p>
        <p><strong>名稱:</strong> {{ results.organization.name }}</p>
        <p>
          <strong>Status:</strong>
          <span class="badge">{{ results.organization.status }}</span>
        </p>
        <small>Profile: {{ results.organization.profile }}</small>
      </div>

      <div class="res-box">
        <h4>2. Practitioner (主治醫師)</h4>
        <p>
          <strong>Resource ID:</strong>
          <code>{{ results.practitioner.id }}</code>
        </p>
        <p><strong>姓名:</strong> {{ results.practitioner.name }}</p>
        <p>
          <strong>Status:</strong>
          <span class="badge">{{ results.practitioner.status }}</span>
        </p>
        <small>Profile: {{ results.practitioner.profile }}</small>
      </div>

      <div class="res-box">
        <h4>3. Patient (病人)</h4>
        <p>
          <strong>Resource ID:</strong> <code>{{ results.patient.id }}</code>
        </p>
        <p><strong>姓名:</strong> {{ results.patient.name }}</p>
        <p>
          <strong>Status:</strong>
          <span class="badge">{{ results.patient.status }}</span>
        </p>
        <small>Profile: {{ results.patient.profile }}</small>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import axios from "axios";

const loading = ref(false);
const results = ref(null);

async function initFhirResources() {
  loading.value = true;
  try {
    const res = await axios.post("http://localhost:3000/api/setup/init-all");
    results.value = res.data.results;
  } catch (err) {
    alert("建立失敗，請檢查後端 Console Log");
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.card {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}
.btn-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.8rem 1.5rem;
  font-size: 1rem;
  border-radius: 6px;
  cursor: pointer;
}
.btn-primary:disabled {
  background: #94a3b8;
}
.results-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-top: 2rem;
}
.res-box {
  border: 1px solid #e2e8f0;
  padding: 1rem;
  border-radius: 8px;
  background: #f8fafc;
  word-break: break-all;
}
.badge {
  background: #dcfce7;
  color: #166534;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-weight: bold;
}
</style>
