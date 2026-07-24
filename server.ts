import app from './src/index.ts'
import { connectDB } from "./src/config/database";


const PORT = process.env.PORT || 300;
connectDB();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});