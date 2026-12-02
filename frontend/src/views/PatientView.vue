<template>
  <div class="wizard-card">
    <div class="stepper">
      <div :class="['step-item', { active: step === 1, done: step > 1 }]">
        1. 選日期與醫師
      </div>
      <div :class="['step-item', { active: step === 2, done: step > 2 }]">
        2. 填寫個人資料
      </div>
      <div :class="['step-item', { active: step === 3, done: step > 3 }]">
        3. 描述病情
      </div>
      <div :class="['step-item', { active: step === 4 }]">4. 掛號結果</div>
    </div>

    <!-- 步驟 1：選擇看診日期與醫師 -->
    <div v-if="step === 1" class="step-panel">
      <h3>步驟一：選擇要掛號的日期與醫師</h3>
      <div class="form-group">
        <label>看診日期</label>
        <input v-model="appointmentDate" type="date" class="input-field" />
      </div>
      <div class="form-group">
        <label>看診醫師</label>
        <select v-model="practitionerId" class="input-field">
          <option v-for="doc in doctors" :key="doc.id" :value="doc.id">
            {{ doc.name }}（{{ doc.department }}）
          </option>
        </select>
      </div>
      <div class="actions right">
        <button
          class="btn-primary"
          :disabled="!appointmentDate || !practitionerId"
          @click="step = 2"
        >
          下一步：填寫個人資料
        </button>
      </div>
    </div>

    <!-- 步驟 2：填寫個人資料 -->
    <div v-if="step === 2" class="step-panel">
      <h3>步驟二：填寫個人資料</h3>
      <div class="form-group">
        <label>姓名</label>
        <input
          v-model="patient.name"
          type="text"
          placeholder="例如：陳小美"
          class="input-field"
        />
      </div>
      <div class="form-group">
        <label>出生年月日</label>
        <input v-model="patient.birthDate" type="date" class="input-field" />
      </div>
      <div class="form-group">
        <label>身分證字號</label>
        <input
          v-model="patient.nationalId"
          type="text"
          placeholder="例如：H223456789"
          class="input-field"
        />
      </div>
      <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
      <div class="actions between">
        <button class="btn-secondary" @click="step = 1">上一步</button>
        <button class="btn-primary" @click="goStep3">下一步：描述病情</button>
      </div>
    </div>

    <!-- 步驟 3：描述病情 -->
    <div v-if="step === 3" class="step-panel">
      <h3>步驟三：描述病情</h3>
      <p class="hint">
        預約資訊：<strong>{{ appointmentDate }}</strong
        >｜<strong>{{ selectedDoctorName }}</strong
        >｜病人：<strong>{{ patient.name }}</strong>
      </p>
      <div class="form-group">
        <label>請描述您目前哪裡不舒服或症狀細節</label>
        <textarea
          v-model="symptomText"
          rows="4"
          placeholder="例如：胸口悶痛並伴隨呼吸困難已持續兩小時"
          class="input-field"
        ></textarea>
      </div>
      <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
      <div class="actions between">
        <button class="btn-secondary" :disabled="submitting" @click="step = 2">
          上一步
        </button>
        <button
          class="btn-submit"
          :disabled="submitting"
          @click="submitRegistration"
        >
          {{ submitting ? "送出掛號中..." : "送出掛號" }}
        </button>
      </div>
    </div>

    <!-- 步驟 4：顯示是否掛號成功 -->
    <div v-if="step === 4" class="step-panel">
      <div v-if="resultSuccess" class="status-box success">
        <h3>✅ 掛號成功</h3>
        <p>
          <strong>看診日期：</strong
          >{{ resultData.registration.appointmentDate }}
        </p>
        <p>
          <strong>看診醫師：</strong
          >{{ resultData.registration.doctorName }}（{{
            resultData.registration.department
          }}）
        </p>
        <p>
          <strong>病人姓名：</strong>{{ resultData.registration.patientName }}
        </p>
        <p>
          <strong>掛號紀錄編號：</strong
          ><code>{{ resultData.registration.observationId }}</code>
        </p>
      </div>

      <div v-else class="status-box fail">
        <h3>❌ 掛號失敗</h3>
        <p>{{ errorMsg || "系統處理發生異常，請稍後再試。" }}</p>
      </div>

      <div class="actions between">
        <button class="btn-secondary" @click="resetWizard">重新掛號</button>
        <router-link to="/" class="btn-primary link-btn">回首頁</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import axios from "axios";

const API_BASE = "http://localhost:3000";

const step = ref(1);
const doctors = ref([]);
const appointmentDate = ref(new Date().toISOString().slice(0, 10));
const practitionerId = ref("practitioner-tw-001");

const patient = ref({
  name: "",
  birthDate: "",
  nationalId: "",
});

const symptomText = ref("");
const submitting = ref(false);
const errorMsg = ref("");
const resultSuccess = ref(false);
const resultData = ref(null);

const selectedDoctorName = computed(() => {
  return (
    doctors.value.find((d) => d.id === practitionerId.value)?.name ||
    practitionerId.value
  );
});

onMounted(async () => {
  try {
    const res = await axios.get(`${API_BASE}/api/triage/doctors`);
    doctors.value = res.data.doctors || [];
    if (
      doctors.value.length > 0 &&
      !doctors.value.some((d) => d.id === practitionerId.value)
    ) {
      practitionerId.value = doctors.value[0].id;
    }
  } catch (_) {
    doctors.value = [
      {
        id: "practitioner-tw-001",
        name: "王大明",
        department: "急診醫學科 / 心臟內科",
      },
      {
        id: "practitioner-tw-002",
        name: "林美玲",
        department: "家醫科 / 一般內科",
      },
    ];
  }
});

function goStep3() {
  errorMsg.value = "";
  if (
    !patient.value.name.trim() ||
    !patient.value.birthDate ||
    !patient.value.nationalId.trim()
  ) {
    errorMsg.value = "請完整填寫姓名、出生年月日與身分證字號。";
    return;
  }
  step.value = 3;
}

async function submitRegistration() {
  errorMsg.value = "";
  if (!symptomText.value.trim()) {
    errorMsg.value = "請輸入病情描述。";
    return;
  }

  submitting.value = true;
  try {
    const res = await axios.post(`${API_BASE}/api/triage/register`, {
      appointmentDate: appointmentDate.value,
      practitionerId: practitionerId.value,
      patient: patient.value,
      symptomText: symptomText.value,
    });
    resultSuccess.value = true;
    resultData.value = res.data;
    step.value = 4;
  } catch (err) {
    resultSuccess.value = false;
    errorMsg.value =
      err.response?.data?.message ||
      "送出掛號失敗，請確認後端服務是否正常運作。";
    step.value = 4;
  } finally {
    submitting.value = false;
  }
}

function resetWizard() {
  step.value = 1;
  patient.value = { name: "", birthDate: "", nationalId: "" };
  symptomText.value = "";
  errorMsg.value = "";
  resultData.value = null;
  resultSuccess.value = false;
}
</script>

<style scoped>
.wizard-card {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}
.stepper {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
  margin-bottom: 2rem;
}
.step-item {
  text-align: center;
  padding: 0.6rem;
  border-radius: 8px;
  background: #f1f5f9;
  color: #64748b;
  font-weight: bold;
  font-size: 0.9rem;
}
.step-item.active {
  background: #1e3a8a;
  color: white;
}
.step-item.done {
  background: #dcfce7;
  color: #166534;
}
.form-group {
  margin-bottom: 1.1rem;
}
.form-group label {
  display: block;
  font-weight: bold;
  margin-bottom: 0.4rem;
}
.input-field {
  width: 100%;
  padding: 0.7rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 1rem;
  box-sizing: border-box;
}
.hint {
  background: #f8fafc;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  border-left: 4px solid #2563eb;
  color: #334155;
}
.error-text {
  color: #dc2626;
  font-weight: bold;
}
.actions {
  display: flex;
  margin-top: 1.5rem;
  gap: 1rem;
}
.actions.right {
  justify-content: flex-end;
}
.actions.between {
  justify-content: space-between;
}
.btn-primary,
.btn-secondary,
.btn-submit,
.link-btn {
  border: none;
  padding: 0.75rem 1.4rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
}
.btn-primary,
.link-btn {
  background: #2563eb;
  color: white;
}
.btn-secondary {
  background: #e2e8f0;
  color: #334155;
}
.btn-submit {
  background: #059669;
  color: white;
}
.status-box {
  padding: 1.5rem;
  border-radius: 10px;
  border-left: 6px solid;
}
.status-box.success {
  background: #f0fdf4;
  border-color: #16a34a;
  color: #14532d;
}
.status-box.fail {
  background: #fef2f2;
  border-color: #dc2626;
  color: #7f1d1d;
}
</style>
