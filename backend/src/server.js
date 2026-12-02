import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number.parseInt(process.env.PORT || '5000', 10);
const app = createApp();

app.listen(PORT, () => {
  console.log(`Hospital AI backend running on http://localhost:${PORT}`);
});
