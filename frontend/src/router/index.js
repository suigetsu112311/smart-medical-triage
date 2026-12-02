import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import PatientView from "../views/PatientView.vue";
import DoctorView from "../views/DoctorView.vue";

const routes = [
  { path: "/", component: HomeView },
  { path: "/patient", component: PatientView },
  { path: "/doctor", component: DoctorView },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
