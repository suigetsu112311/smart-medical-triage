<template>
  <div>
    <!-- 登入提示視窗 (Modal) -->
    <div v-if="loginModal.show" class="modal-backdrop">
      <div class="modal-box">
        <h3>{{ loginModal.success ? "✅ 登入成功" : "❌ 登入失敗" }}</h3>
        <p>{{ loginModal.message }}</p>
        <button class="btn-primary" @click="confirmLoginModal">確定</button>
      </div>
    </div>

    <!-- 階段一：醫師登入畫面 -->
    <div v-if="!loggedInDoctor" class="login-card">
      <h3>🩺 醫師端登入</h3>
      <p class="hint">
        測試帳號：姓名 <strong>王大明</strong> 或
        <strong>林美玲</strong>，密碼皆為 <strong>123</strong>
      </p>

      <div class="form-group">
        <label>醫師姓名</label>
        <input
          v-model="loginForm.name"
          type="text"
          placeholder="請輸入醫師姓名"
          class="input-field"
        />
      </div>

      <div class="form-group">
        <label>密碼</label>
        <input
          v-model="loginForm.password"
          type="password"
          placeholder="請輸入密碼"
          class="input-field"
        />
      </div>

      <button class="btn-primary" :disabled="loggingIn" @click="handleLogin">
        {{ loggingIn ? "驗證中..." : "登入診間系統" }}
      </button>
    </div>

    <!-- 階段二：醫師看診畫面 -->
    <div v-else class="doctor-workspace">
      <div class="workspace-header">
        <div>
          <h3>
            👨‍⚕️ {{ loggedInDoctor.name }} 醫師（{{ loggedInDoctor.department }}）
          </h3>
        </div>
        <div class="header-controls">
          <select
            v-model="sortOrder"
            class="sort-select"
            @change="fetchPatients"
          >
            <option value="asc">看診日期：由近到遠（升冪）</option>
            <option value="desc">看診日期：由遠到近（降冪）</option>
          </select>
          <button class="btn-secondary" @click="fetchPatients">重新整理</button>
          <button class="btn-outline" @click="logout">登出</button>
        </div>
      </div>

      <div class="workspace-grid">
        <!-- 左側：依看診日期排序的病人清單 -->
        <div class="panel patient-list-panel">
          <h4>掛號病人清單</h4>
          <p v-if="loadingPatients" class="muted">載入病人清單中...</p>
          <p v-else-if="patients.length === 0" class="muted">
            目前尚無掛號病人紀錄。
          </p>

          <ul v-else class="patient-list">
            <li
              v-for="item in patients"
              :key="item.observationId"
              :class="[
                'patient-item',
                {
                  active: selectedPatient?.observationId === item.observationId,
                },
              ]"
              @click="selectPatient(item)"
            >
              <div class="patient-name">{{ item.patient.name }}</div>
              <div class="patient-meta">
                <span>看診日期：{{ item.appointmentDate || "未指定" }}</span>
                <span
                  v-if="item.aiAnalyzed && item.aiAnalysis"
                  :class="[
                    'score-tag',
                    item.aiAnalysis.urgency_score >= 5 ? 'high' : 'normal',
                  ]"
                >
                  緊急度 {{ item.aiAnalysis.urgency_score }}/10
                </span>
                <span v-else class="score-tag pending">尚未 AI 評估</span>
              </div>
            </li>
          </ul>
        </div>

        <!-- 右側：病人個人資料、病情描述與 AI 輔助判斷 -->
        <div class="panel detail-panel">
          <h4>病人病歷與 AI 輔助判斷</h4>

          <div v-if="!selectedPatient" class="muted empty-detail">
            請點選左側病人姓名以查看個人資料、病情描述與 AI 輔助判斷。
          </div>

          <div v-else>
            <div class="section-block section-left">
              <h5>一、 病人個人資料</h5>
              <p><strong>姓名：</strong>{{ selectedPatient.patient.name }}</p>
              <p>
                <strong>看診日期：</strong>{{ selectedPatient.appointmentDate }}
              </p>
              <p>
                <strong>出生年月日：</strong
                >{{ selectedPatient.patient.birthDate }}
              </p>
              <p>
                <strong>身分證字號：</strong
                >{{ selectedPatient.patient.nationalId }}
              </p>
              <p>
                <strong>FHIR Patient ID：</strong
                ><code>{{ selectedPatient.patient.id }}</code>
              </p>
            </div>

            <div class="section-block section-left">
              <h5>二、 病情描述</h5>
              <p class="symptom-box">{{ selectedPatient.symptomText }}</p>
            </div>

            <div v-if="analyzingAi" class="section-block ai-box section-left">
              <h5>三、 AI 輔助判斷</h5>
              <p class="muted">正在呼叫 Gemini 分析病人病情描述...</p>
            </div>

            <div
              v-else-if="selectedPatient.aiAnalysis"
              :class="[
                'section-block ai-box section-left',
                selectedPatient.aiAnalysis.urgency_score >= 5
                  ? 'alert-high'
                  : 'alert-normal',
              ]"
            >
              <h5>三、 AI 輔助判斷</h5>
              <p>
                <strong>緊急程度分數：</strong
                >{{ selectedPatient.aiAnalysis.urgency_score }} / 10 分
              </p>
              <p>
                <strong>情緒狀態分析：</strong
                >{{ selectedPatient.aiAnalysis.emotion }}
              </p>
              <p>
                <strong>臨床重點摘要：</strong
                >{{ selectedPatient.aiAnalysis.summary }}
              </p>
              <p>
                <strong>可能風險提示：</strong
                >{{ selectedPatient.aiAnalysis.possible_condition }}
              </p>
              <button
                class="btn-reanalyze"
                @click="runAiAssist(selectedPatient, true)"
              >
                重新分析
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import axios from "axios";

const API_BASE = "http://localhost:3000";

const loginForm = ref({ name: "", password: "" });
const loggingIn = ref(false);
const loggedInDoctor = ref(null);
const pendingDoctor = ref(null);

const loginModal = ref({
  show: false,
  success: false,
  message: "",
});

const sortOrder = ref("asc");
const loadingPatients = ref(false);
const patients = ref([]);
const selectedPatient = ref(null);
const analyzingAi = ref(false);

async function handleLogin() {
  loggingIn.value = true;
  pendingDoctor.value = null;

  try {
    const res = await axios.post(
      `${API_BASE}/api/doctor/login`,
      loginForm.value,
    );
    pendingDoctor.value = res.data.doctor;
    loginModal.value = {
      show: true,
      success: true,
      message: res.data.message || "登入成功",
    };
  } catch (err) {
    loginModal.value = {
      show: true,
      success: false,
      message: err.response?.data?.message || "登入失敗，請檢查姓名與密碼",
    };
  } finally {
    loggingIn.value = false;
  }
}

async function confirmLoginModal() {
  const wasSuccess = loginModal.value.success;
  loginModal.value.show = false;

  if (wasSuccess && pendingDoctor.value) {
    loggedInDoctor.value = pendingDoctor.value;
    pendingDoctor.value = null;
    await fetchPatients();
  }
}

async function fetchPatients() {
  if (!loggedInDoctor.value) return;
  loadingPatients.value = true;
  selectedPatient.value = null;

  try {
    const res = await axios.get(
      `${API_BASE}/api/doctor/${loggedInDoctor.value.id}/patients`,
      {
        params: { order: sortOrder.value },
      },
    );
    patients.value = res.data.patients || [];
  } catch (_) {
    patients.value = [];
  } finally {
    loadingPatients.value = false;
  }
}

async function selectPatient(item) {
  selectedPatient.value = item;
  await runAiAssist(item, false);
}

async function runAiAssist(item, force = false) {
  analyzingAi.value = true;
  try {
    const aiRes = await axios.post(
      `${API_BASE}/api/doctor/observations/${item.observationId}/ai-assist`,
      { force },
    );
    item.aiAnalyzed = true;
    item.aiAnalysis = aiRes.data.aiAnalysis;
  } catch (_) {
    // 維持目前狀態
  } finally {
    analyzingAi.value = false;
  }
}

function logout() {
  loggedInDoctor.value = null;
  patients.value = [];
  selectedPatient.value = null;
  loginForm.value = { name: "", password: "" };
}
</script>

<style scoped>
.login-card {
  max-width: 440px;
  margin: 0 auto;
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}
.hint {
  background: #f1f5f9;
  padding: 0.65rem 0.9rem;
  border-radius: 8px;
  font-size: 0.9rem;
  color: #334155;
}
.form-group {
  margin-bottom: 1rem;
}
.form-group label {
  display: block;
  font-weight: bold;
  margin-bottom: 0.35rem;
}
.input-field {
  width: 100%;
  padding: 0.7rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 1rem;
  box-sizing: border-box;
}
.workspace-header {
  background: white;
  padding: 1.2rem 1.5rem;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.25rem;
}
.header-controls {
  display: flex;
  gap: 0.6rem;
  align-items: center;
}
.sort-select {
  padding: 0.55rem 0.8rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
}
.workspace-grid {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 1.25rem;
}
.panel {
  background: white;
  padding: 1.5rem;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}
.patient-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.patient-item {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.85rem 1rem;
  margin-bottom: 0.65rem;
  cursor: pointer;
  transition:
    background-color 0.15s,
    border-color 0.15s;
}
.patient-item:hover {
  background: #f8fafc;
}
.patient-item.active {
  border-color: #2563eb;
  background: #eff6ff;
}
.patient-name {
  font-weight: bold;
  font-size: 1.05rem;
  margin-bottom: 0.3rem;
}
.patient-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #475569;
}
.score-tag {
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
  font-weight: bold;
}
.score-tag.high {
  background: #fee2e2;
  color: #991b1b;
}
.score-tag.normal {
  background: #dcfce7;
  color: #166534;
}
.score-tag.pending {
  background: #e2e8f0;
  color: #475569;
}
.section-block {
  margin-bottom: 1.25rem;
  padding: 1rem;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}
.section-block h5 {
  margin-top: 0;
  margin-bottom: 0.6rem;
}
.section-left {
  text-align: left;
}
.btn-reanalyze {
  margin-top: 0.5rem;
  background: white;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 0.35rem 0.8rem;
  font-size: 0.85rem;
  cursor: pointer;
}
.symptom-box {
  background: white;
  padding: 0.75rem;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  margin: 0;
}
.ai-box.alert-high {
  background: #fef2f2;
  border-color: #fca5a5;
}
.ai-box.alert-normal {
  background: #f0fdf4;
  border-color: #86efac;
}
.muted {
  color: #64748b;
}
.empty-detail {
  text-align: center;
  padding: 2.5rem 1rem;
}
.btn-primary,
.btn-secondary,
.btn-outline {
  border: none;
  padding: 0.65rem 1.1rem;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
}
.btn-primary {
  background: #1e3a8a;
  color: white;
}
.btn-secondary {
  background: #e2e8f0;
  color: #1e293b;
}
.btn-outline {
  background: white;
  color: #dc2626;
  border: 1px solid #fca5a5;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal-box {
  background: white;
  padding: 1.75rem 2rem;
  border-radius: 12px;
  max-width: 360px;
  width: 90%;
  text-align: center;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
}
</style>
