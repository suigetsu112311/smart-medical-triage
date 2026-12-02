import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import triageRoutes from "./routes/triage.js";
import doctorRoutes from "./routes/doctor.js";
import cdsHooksRoutes from "./routes/cds-hooks.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use("/api/triage", triageRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/cds-services", cdsHooksRoutes);

app.listen(PORT, () => {
  console.log(`🏥 自動化醫療預診後端伺服器已啟動: http://localhost:${PORT}`);
  console.log(`🔗 連接 FHIR Server: ${process.env.FHIR_BASE_URL}`);
});
