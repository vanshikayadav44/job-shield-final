import { createApp } from './app';
import { features } from './services';

const port = Number(process.env.PORT || 8787);
const app = await createApp();
app.listen(port, () => console.log(`JobShield API on http://localhost:${port}`, features()));
