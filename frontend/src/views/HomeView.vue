<template>
  <div class="home-card">
    <h2>請選擇您的身分</h2>
    <p class="subtitle">
      依您的身分進入對應流程：病人可完成四步驟掛號與 AI
      預診；醫師可登入查看排程病人與 AI 輔助判斷。
    </p>

    <div class="role-grid">
      <div class="role-box patient" @click="router.push('/patient')">
        <div class="icon">🧑‍🤝‍🧑</div>
        <h3>我是病人</h3>
        <p>選擇看診日期與醫師 → 填寫個人資料 → 描述病情 → 確認掛號結果</p>
        <button class="btn-patient">進入病人端</button>
      </div>

      <div class="role-box doctor" @click="router.push('/doctor')">
        <div class="icon">🩺</div>
        <h3>我是醫師</h3>
        <p>
          輸入姓名與密碼登入 → 查看依看診日期排序的病人清單 → 檢視 AI 輔助判斷
        </p>
        <button class="btn-doctor">進入醫師端</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from "vue-router";

const router = useRouter();
</script>

<style scoped>
.home-card {
  background: white;
  padding: 2.5rem;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  text-align: center;
}
.subtitle {
  color: #64748b;
  margin-bottom: 2rem;
}
.role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}
.role-box {
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  padding: 2rem 1.5rem;
  cursor: pointer;
  transition:
    transform 0.15s,
    border-color 0.15s,
    box-shadow 0.15s;
}
.role-box:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
}
.role-box.patient:hover {
  border-color: #059669;
}
.role-box.doctor:hover {
  border-color: #1e3a8a;
}
.icon {
  font-size: 2.5rem;
  margin-bottom: 0.75rem;
}
.role-box p {
  color: #475569;
  font-size: 0.95rem;
  line-height: 1.5;
  min-height: 3.5rem;
}
.btn-patient,
.btn-doctor {
  margin-top: 1rem;
  border: none;
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
}
.btn-patient {
  background: #059669;
}
.btn-doctor {
  background: #1e3a8a;
}
</style>
